// Replay harness: boots the game headless on a virtual clock, plays a scripted input scenario and compares the
// sequence of presented frames (hashes of the canvas picture and the HTML layer), the cursor changes, the audio events
// and game-state checkpoints with the recorded golden run. The state checkpoints (one per second of virtual time, src
// runs only) hash every game object reachable from the globals, so they stay comparable when the rendering changes.
// Needs Node 22.18+ or 23.6+: it imports src/*.ts directly, with the type stripping those versions do by default
// (older ones report: error differs ... Unknown file extension ".ts").
// The goldens come from the reference, the earlier address-named port (sub_XXXXXX functions, data_XXXXXX globals) that
// this code was converted from (not in this repo), some re-recorded from this port after equivalence was checked.
//
//   node test/replay.mjs                    run every scenario in test/scenarios, compare with test/golden (npm test)
//   node test/replay.mjs menu crime         run only these scenarios (names of test/scenarios/*.json)
//   node test/replay.mjs --dist             run the production bundle (dist/, after npm run build) instead of src/;
//                                           npm run test:dist builds and runs it
//   node test/replay.mjs --logic            compare everything except the frame hashes (picture and HTML layer):
//                                           state, audio, cursor and the number of frames, for rendering changes
//   node test/replay.mjs menu --verbose     also print each scenario's console output (a FAIL prints it anyway)
//   node test/replay.mjs menu --shots out/  also write a PNG and the HTML layer as text (.txt) for its "shot" steps
//   node test/replay.mjs menu --every 1000 --shots out/   the same every 1000 virtual ms (exploring a scenario)
//   node test/replay.mjs menu --dump-state out/ --dump-at 6000,7000
//                                           write the state walk of the checkpoints at t=6000 and 7000 (without
//                                           --dump-at: of every checkpoint) to out/menu.state.txt; src runs only
//   node test/replay.mjs --record           (re)write the golden files
//   node test/replay.mjs menu --record      (re)write one golden only (npm run test:record -- menu)
//
// Reading a failure. A scenario prints "ok", "CRASH" (the harness failed, e.g. on a bad step or an unknown cheat) or
// "FAIL" with the first difference of each channel, earliest first, as "t=<virtual ms> <what>"; the game's console
// output and the stack of an error follow, prefixed "| ". The earliest one is usually the cause, the rest its effects.
//   error differs       the run stopped with an exception (see the stack); the golden keeps no time for its error.
//   at frame run i      a presented frame differs ([t hash xcount]: equal consecutive frames are one run). Write
//                       --shots (or --every) at both commits: identical PNGs mean the HTML layer differs (diff the
//                       .txt files). When the two frame runs differ only in their count (xN), t is the first frame
//                       that differs, or only a lower bound (the run's start) when the shorter run ends its list.
//   frame run count     the frame runs agree as far as both lists go, but one is longer: t is its first extra run.
//   frame count         (--logic) the number of presented frames differs; the time is unknown (t=?).
//   cursor changes      the cursor shapes differ (only their hash is recorded, so the time is unknown: t=?).
//   state checkpoint i  [t, state hash, files hash]: game state (or a top-level file) changed in the second before t.
//                       Dump that checkpoint at both commits and diff, e.g. with the change stashed:
//                         node test/replay.mjs crime --dump-state /tmp/a --dump-at 3000   (base)
//                         node test/replay.mjs crime --dump-state /tmp/b --dump-at 3000   (changed)
//                         diff /tmp/a/crime.state.txt /tmp/b/crime.state.txt | head
//                       Lines are "path = value" in the digest's order; an object is listed under the first path that
//                       reaches it, later ones print "#n, see <that path>". A mission checkpoint is about 20 MB.
//   audio event i       a sound started or stopped differently (["start", t, sound, offset, loop, gains] etc.).
// Re-recording: a golden is whatever the code did when it was recorded, so --record only when behaviour is meant to
// change (a gameplay fix, a new scenario) and every failure is an expected one; record those scenarios by name, then
// run all of them. Never re-record to make a refactor pass: a refactor keeps every golden. Never record with --dist
// (its runs have no state checkpoints, so the golden would lose them).
// Adding a scenario: write test/scenarios/<name>.json (the steps are described above buildInputs), look at it with
// `node test/replay.mjs <name> --every 1000 --shots out/`, record that name alone, then run all scenarios: the others
// must still pass. The new golden is whatever the current code does: the harness cannot assert a value (the state is a
// hash, and steps have no expectations), so it only detects a later change. Check the shots before recording.
import { appendFileSync, mkdirSync, readdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";
import { inflateSync } from "node:zlib";
import { createHash } from "node:crypto";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, "..");
const args = process.argv.slice(2);
const opt = (name) => { const i = args.indexOf(name); return i < 0 ? null : (args.splice(i, 2)[1] ?? ""); };
const flag = (name) => { const i = args.indexOf(name); if (i < 0) return false; args.splice(i, 1); return true; };

// Each scenario runs in its own process (module state is global). The child mode is --child <name>.
const child = opt("--child");
if (child !== null) {
    await runChild(child, { shots: opt("--shots"), every: Number(opt("--every") || 0), dist: flag("--dist"), dumpState: opt("--dump-state"), dumpAt: opt("--dump-at") });
} else {
    const record = flag("--record");
    const shots = opt("--shots");
    const every = opt("--every");
    const dist = flag("--dist");
    const logic = flag("--logic");
    const verbose = flag("--verbose");
    const dumpState = opt("--dump-state");
    const dumpAt = opt("--dump-at");
    if (dumpState !== null && dist) { console.log("--dump-state needs the src run (the --dist run has no state checkpoints)"); process.exit(1); }
    const names = args.length ? args : readdirSync(join(HERE, "scenarios")).filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5)).sort();
    let failed = 0;
    for (const name of names) {
        const extra = [...(shots !== null ? ["--shots", shots] : []), ...(every !== null ? ["--every", every] : []), ...(dist ? ["--dist"] : []),
            ...(dumpState !== null ? ["--dump-state", dumpState] : []), ...(dumpAt !== null ? ["--dump-at", dumpAt] : [])];
        const r = spawnSync(process.execPath, [fileURLToPath(import.meta.url), "--child", name, ...extra], { encoding: "utf8", maxBuffer: 1 << 28 });
        if (r.status !== 0) { console.log(`${name}: CRASH`); printStderr(r.stderr); failed++; continue; }
        const { run, errorAt } = JSON.parse(r.stdout);
        const goldenPath = join(HERE, "golden", name + ".json");
        if (record) {
            mkdirSync(dirname(goldenPath), { recursive: true });
            writeFileSync(goldenPath, JSON.stringify(run, null, 0).replace(/\],\[/g, "],\n["));
            console.log(`${name}: recorded ${run.frames.length} frame runs, ${run.audio.length} audio events${run.error ? `, error at t=${errorAt}: ${run.error}` : ""}`);
            if (verbose) printStderr(r.stderr);
            continue;
        }
        if (!existsSync(goldenPath)) { console.log(`${name}: no golden (run with --record)`); failed++; continue; }
        const diff = compare(JSON.parse(readFileSync(goldenPath, "utf8")), run, logic, errorAt);
        if (diff) { console.log(`${name}: FAIL ${diff}`); failed++; }
        else console.log(`${name}: ok (${run.frames.length} frame runs, ${run.audio.length} audio events)`);
        if (diff || verbose) printStderr(r.stderr);
    }
    process.exit(failed ? 1 : 0);
}

// The child's stderr: the game's console output (console.log and friends are redirected there) and the stack of an
// error that stopped the run.
function printStderr(text) {
    if (text) for (const line of text.replace(/\n$/, "").split("\n")) console.log("    | " + line);
}

// The first difference of each channel (error, frames, cursor, state, audio), earliest first: a change shows up first
// where it happens (often a state checkpoint), later in the other channels. Each line starts with the virtual time the
// difference shows at; a state checkpoint at t=T covers the second before T, and t=? is a channel without times (the
// cursor and, with --logic, the frame count). null when the runs match.
function compare(g, r, logic, errorAt) {
    const diffs = [];
    const add = (t, what) => diffs.push({ t, what });
    if ((g.error || null) !== (r.error || null)) {
        // The golden keeps no time for its error: its run stopped after the last event it recorded.
        const gLast = Math.max(0, ...g.frames.map((f) => f[0]), ...(g.state || []).map((s) => s[0]), ...g.audio.map((a) => a[1]));
        add(r.error ? errorAt : gLast, `error differs: golden ${g.error ? `${g.error} (after t=${gLast})` : "none"}, now ${r.error ? `${r.error} (at t=${errorAt})` : "none"}`);
    }
    const count = (fs) => fs.reduce((a, f) => a + f[2], 0);
    if (logic && count(g.frames) !== count(r.frames)) add(null, `frame count: golden ${count(g.frames)}, now ${count(r.frames)}`);
    const n = logic ? 0 : Math.min(g.frames.length, r.frames.length);
    let framesDiffer = false;
    for (let i = 0; i < n; i++) {
        const [gt, gh, gc] = g.frames[i], [rt, rh, rc] = r.frames[i];
        if (gt !== rt || gh !== rh || gc !== rc) {
            // Same start and picture but another length: the first different frame starts the run after the shorter one;
            // when the shorter run is the last of its list, the time is only a lower bound (the start of that run).
            const t = gt !== rt || gh !== rh ? Math.min(gt, rt) : ((gc < rc ? g : r).frames[i + 1] || [gt])[0];
            add(t, `at frame run ${i}: golden [t=${gt} ${gh} x${gc}], now [t=${rt} ${rh} x${rc}]`);
            framesDiffer = true;
            break;
        }
    }
    if (!framesDiffer && !logic && g.frames.length !== r.frames.length) {
        add((g.frames[n] || r.frames[n])[0], `frame run count: golden ${g.frames.length}, now ${r.frames.length}`);
    }
    if (g.cursor !== r.cursor) add(null, "cursor changes differ (only their hash is recorded)");
    if (g.state && r.state) {
        for (let i = 0; i < Math.max(g.state.length, r.state.length); i++) {
            const a = JSON.stringify(g.state[i]), b = JSON.stringify(r.state[i]);
            if (a !== b) { add((g.state[i] || r.state[i])[0], `state checkpoint ${i}: golden ${a}, now ${b}`); break; }
        }
    }
    for (let i = 0; i < Math.max(g.audio.length, r.audio.length); i++) {
        const a = JSON.stringify(g.audio[i]), b = JSON.stringify(r.audio[i]);
        if (a !== b) { add(Math.min(...[g.audio[i], r.audio[i]].filter(Boolean).map((e) => e[1])), `audio event ${i}: golden ${a}, now ${b}`); break; }
    }
    if (!diffs.length) return null;
    const key = (d) => (d.t === null ? Infinity : d.t);
    diffs.sort((a, b) => key(a) - key(b));      // stable: on a tie the order above
    return diffs.map((d) => `t=${d.t === null ? "?" : d.t} ${d.what}`).join("\n    then ");
}

async function runChild(name, { shots, every, dist, dumpState, dumpAt }) {
    console.log = console.info = console.error;     // stdout carries only the result JSON
    console.table = () => {};
    const env = await import("./env.mjs");
    env.setRoot(ROOT);
    if (shots !== null) env.keepLayerTexts();
    const sc = JSON.parse(readFileSync(join(HERE, "scenarios", name + ".json"), "utf8"));
    // The host media switch (src/host/state.ts H.media): off unless the scenario says "media": true.
    globalThis.window.hostMedia = sc.media === true;
    const { inputs, shotAt } = buildInputs(sc, env);
    if (every) for (let t = every; t <= sc.duration; t += every) shotAt.push({ t, label: String(t).padStart(7, "0") });
    shotAt.sort((a, b) => a.t - b.t);
    const cursor = [];
    let lastCursor;
    const watchCursor = () => { const c = env.screen.style.cursor; if (c !== lastCursor) { lastCursor = c; cursor.push([env.clock.now, cursorKey(String(c))]); } };

    const out = { name, frames: [], cursor: "", audio: [], state: dist ? null : [], error: null };
    let errorAt = null;     // the virtual time of the error (not recorded: the goldens hold only its message)
    const dumpPath = dumpState !== null ? join(dumpState, name + ".state.txt") : null;
    if (dumpPath) { mkdirSync(dumpState, { recursive: true }); writeFileSync(dumpPath, ""); }
    const dumpTimes = dumpAt !== null ? new Set(dumpAt.split(",").map(Number)) : null;     // null: every checkpoint
    // The checkpoints are at t = 1000, 2000, ... below the duration (the loop over stops below).
    const notCheckpoint = [...(dumpTimes || [])].filter((t) => !(Number.isInteger(t) && t % 1000 === 0 && t >= 1000 && t < sc.duration));
    if (dumpPath && notCheckpoint.length) {
        process.stderr.write(`--dump-at ${notCheckpoint.join(",")}: not a checkpoint of ${name} (one every 1000 ms, t=1000..${Math.ceil(sc.duration / 1000) * 1000 - 1000})\n`);
        process.exit(1);
    }
    try {
        const entry = dist ? join(ROOT, "dist", readFileSync(join(ROOT, "dist", "index.html"), "utf8").match(/<script type="module"[^>]* src="\.?\/?([^"]+)"/)[1]) : join(ROOT, "src", "port_main.ts");
        await import(pathToFileURL(entry).href);
        // The game attaches window.cheat while it loads; a cheat step it lacks is a scenario error, not a game error.
        const cheats = globalThis.window.cheat || {};
        const badCheat = sc.steps.find((s) => s.cheat && !(Object.hasOwn(cheats, s.cheat) && typeof cheats[s.cheat] === "function"));
        if (badCheat) {
            process.stderr.write(`scenario step: unknown cheat ${badCheat.cheat} (src/dev/cheat.ts has ${Object.keys(cheats).join(", ")})\n`);
            process.exit(1);
        }
        const G = dist ? null : (await import(pathToFileURL(join(ROOT, "src", "runtime", "globals.ts")).href)).G;
        const H = dist ? null : (await import(pathToFileURL(join(ROOT, "src", "host", "state.ts")).href)).H;
        const gamePrototypes = dist ? null : gameClassPrototypes(await import(pathToFileURL(join(ROOT, "src", "port", "classes.ts")).href));
        const stops = [...shotAt, { t: sc.duration, label: null }];
        if (G) for (let t = 1000; t < sc.duration; t += 1000) stops.push({ t, label: null, state: true });
        stops.sort((a, b) => a.t - b.t);
        for (const s of stops) {
            await env.runUntil(s.t, inputs, watchCursor);
            watchCursor();
            if (s.state) {
                const lines = dumpPath && (!dumpTimes || dumpTimes.has(s.t)) ? [] : null;
                const checkpoint = [s.t, stateDigest(G, gamePrototypes, lines), filesDigest(H.files, lines)];
                out.state.push(checkpoint);
                if (lines) appendFileSync(dumpPath, `== checkpoint ${out.state.length - 1}: ${JSON.stringify(checkpoint)}\n${lines.join("\n")}\n`);
            }
            if (s.label !== null && shots !== null) {
                mkdirSync(shots, { recursive: true });
                const png = env.snapshotPng();
                if (png) writeFileSync(join(shots, `${name}-${s.label}.png`), png);
                if (png) writeFileSync(join(shots, `${name}-${s.label}.txt`), env.snapshotLayer());
            }
        }
    } catch (e) {
        out.error = String(e && e.message || e);
        errorAt = env.clock.now;
        process.stderr.write(`error at t=${errorAt}: ${String(e && e.stack || e)}\n`);
    }
    // Consecutive identical frames are collapsed into [t of first, hash, count].
    for (const f of env.frames) {
        const last = out.frames[out.frames.length - 1];
        if (last && last[1] === f.hash) last[2]++;
        else out.frames.push([f.t, f.hash, 1]);
    }
    out.cursor = hashStr(JSON.stringify(cursor));
    out.audio = env.audio;
    process.stdout.write(JSON.stringify({ run: out, errorAt }));
    process.exit(0);
}

// Digest of the game state: a walk from the globals over game objects (instances of a class that src/port/classes.ts
// exports) and arrays, in property order, collecting numbers, strings and booleans. Host objects (surfaces, audio,
// plain objects) and the Windows SDK structs (Rect, Point, WinMsg, WndClass) are not walked (each hashes as "host"),
// so the digest does not depend on how the game is drawn.
// The constant string table (G.stringTable) is left out.
// A code pointer held as a function (tagged with codePointer) hashes as the original code address it stands for.
// Text is compared as text, so C strings can become JS strings: a char array (Int8Array) hashes as its C string
// (cp1251, up to the NUL), the same as the equal JS string.
// With dump (an array, --dump-state), each hashed value is also pushed as a line `path = value` (strings in JSON
// quotes, an object seen before as `#n, see <its first path>`); the hash does not change.
function stateDigest(G, gamePrototypes, dump = null) {
    const SKIP_GLOBALS = new Set(["stringTable"]);
    let h = 0x811c9dc5;
    let path = "";      // with dump: the path of the value being visited
    const mix = (v, shown = v) => {
        const s = String(v); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193); h = Math.imul(h ^ 0x7c, 0x01000193);
        if (dump) dump.push(path + " = " + shown);
    };
    const HOST_CLASSES = new Set(["Object", "Display", "Surface", "AudioSystem", "Sound", "Rect", "Point", "WinMsg", "WndClass"]);
    const seen = new Map();
    const firstPath = dump ? new Map() : null;
    const field = (base, k) => (/^[A-Za-z_$][\w$]*$/.test(k) ? base + "." + k : base + "[" + JSON.stringify(k) + "]");
    const visit = (v, p) => {
        if (dump) path = p;
        const t = typeof v;
        if (t === "string") { mix('"' + v, JSON.stringify(v)); return; }
        if (t === "number" || t === "boolean") { mix(v); return; }
        if (t === "function" && typeof v.codeAddress === "number") { mix(v.codeAddress, "code 0x" + v.codeAddress.toString(16)); return; }   // a code pointer
        if (v === null || v === undefined || t !== "object") { mix(t); return; }
        if (ArrayBuffer.isView(v)) {
            if (v instanceof Int8Array) { const c = cString(v); mix('"' + c, JSON.stringify(c)); return; }
            if (v.length > 0x10000) { mix("big"); return; }
            mix(Array.prototype.join.call(v, ",")); return;
        }
        const isGame = Array.isArray(v) || gamePrototypes.has(Object.getPrototypeOf(v));
        if (!isGame) {
            const className = Object.getPrototypeOf(v)?.constructor?.name;
            if (!HOST_CLASSES.has(className)) throw new Error("state digest: " + className + " is neither a port/classes.ts export nor a known host class");
            mix("host", "host " + className);
            return;
        }
        if (seen.has(v)) { mix("#" + seen.get(v), "#" + seen.get(v) + ", see " + firstPath?.get(v)); return; }
        seen.set(v, seen.size);
        if (dump) firstPath.set(v, p);
        if (Array.isArray(v)) {
            mix("[" + v.length, "[" + v.length + "]");
            let i = 0;
            for (const x of v) visit(x, dump ? p + "[" + i++ + "]" : null);
            return;
        }
        for (const k of Object.keys(v)) { if (k === "vtable") continue; visit(v[k], dump ? field(p, k) : null); }
    };
    for (const k of Object.keys(G)) if (!SKIP_GLOBALS.has(k)) visit(G[k], dump ? "G." + k : null);
    return (h >>> 0).toString(16);
}

// (Function declarations only: the child run starts before the module's top-level bindings are initialized.)
// The prototypes of the classes the digest walks: everything port/classes.ts exports, without the Windows SDK structs.
// Any other object is hashed only as "host", and must be of a class stateDigest lists in HOST_CLASSES: otherwise a game
// class missing from classes.ts would silently drop out of the digest.
function gameClassPrototypes(classes) {
    const prototypes = new Set(Object.values(classes).filter((v) => typeof v === "function").map((c) => c.prototype));
    for (const c of [classes.Rect, classes.Point, classes.WinMsg, classes.WndClass]) prototypes.delete(c.prototype);
    return prototypes;
}

function cString(bytes) {
    const b = new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const end = b.indexOf(0);
    return new TextDecoder("windows-1251").decode(end < 0 ? b : b.subarray(0, end));
}

// Digest of the top-level files of the game directory, not those in subdirectories (the game writes Capone.config,
// lc.err and LCData.bin). Names are compared case-insensitively.
// With dump, each file is also pushed as a line `H.files["name"] = length bytes, sha1 ...`.
function filesDigest(files, dump = null) {
    const h = createHash("sha1");
    const entries = Object.entries(files || {}).filter(([k]) => !k.includes("\\"))
        .map(([k, v]) => [k.toLowerCase(), v]).sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
    for (const [k, v] of entries) {
        h.update(k + ":" + v.length + ":"); h.update(v);
        if (dump) dump.push(`H.files[${JSON.stringify(k)}] = ${v.length} bytes, sha1 ${createHash("sha1").update(v).digest("hex").slice(0, 16)}`);
    }
    return h.digest("hex").slice(0, 16);
}

// A CSS cursor value (url(assets/cursors/....png) x y, auto, from host/cursor.ts) reduced to the hash of its picture's
// pixels plus the hotspot: the reference showed its cursors as data URLs, so the goldens identify a cursor by its
// pixels, not by its file name.
function cursorKey(css) {
    const keys = cursorKey.keys ??= new Map();
    if (!keys.has(css)) {
        const m = /^url\((.*)\) (\d+ \d+), auto$/.exec(css);
        if (!m) keys.set(css, hashStr(css));
        else {
            keys.set(css, hashStr(pngPixels(readFileSync(join(ROOT, m[1]))).toString("base64")) + " " + m[2]);
        }
    }
    return keys.get(css);
}

// RGBA pixels of an 8-bit, non-interlaced RGB or RGBA PNG (synchronous; the canvas library decodes asynchronously).
function pngPixels(png) {
    let w = 0, h = 0, type = 0;
    const idat = [];
    for (let o = 8; o < png.length;) {
        const len = png.readUInt32BE(o), kind = png.toString("latin1", o + 4, o + 8), data = png.subarray(o + 8, o + 8 + len);
        if (kind === "IHDR") {
            w = data.readUInt32BE(0); h = data.readUInt32BE(4); type = data[9];
            if (data[8] !== 8 || (type !== 2 && type !== 6) || data[12] !== 0) throw new Error("cursor PNG format not supported");
        } else if (kind === "IDAT") idat.push(data);
        o += 12 + len;
    }
    const raw = inflateSync(Buffer.concat(idat)), bpp = type === 6 ? 4 : 3, stride = w * bpp;
    const px = Buffer.alloc(h * stride), out = Buffer.alloc(w * h * 4);
    for (let y = 0; y < h; y++) {
        const f = raw[y * (stride + 1)];
        for (let x = 0; x < stride; x++) {
            const v = raw[y * (stride + 1) + 1 + x];
            const a = x >= bpp ? px[y * stride + x - bpp] : 0, b = y ? px[(y - 1) * stride + x] : 0;
            const c = x >= bpp && y ? px[(y - 1) * stride + x - bpp] : 0;
            const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c);
            const pred = f === 0 ? 0 : f === 1 ? a : f === 2 ? b : f === 3 ? (a + b) >> 1 : (pa <= pb && pa <= pc ? a : pb <= pc ? b : c);
            px[y * stride + x] = (v + pred) & 0xff;
        }
    }
    for (let i = 0; i < w * h; i++) {
        const al = type === 6 ? px[i * 4 + 3] : 255;
        if (al) for (let k = 0; k < 3; k++) out[i * 4 + k] = px[i * bpp + k];   // RGB of transparent pixels is ignored
        out[i * 4 + 3] = al;
    }
    return out;
}

function hashStr(s) {
    let h = 0x811c9dc5;
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193);
    return (h >>> 0).toString(16);
}

// Scenario steps: { t, move:[x,y] } | { t, click:[x,y] } | { t, rclick:[x,y] } | { t, drag:[x1,y1,x2,y2] } | { t, key:"KeyA", char?:"a",
// shift?:true, ctrl?:true, alt?:true } | { t, down:"ControlLeft" } | { t, up:"ControlLeft" } | { t, cheat:"addMoney", args?:[...] }
// (developer console, src/dev/cheat.ts) | { t, shot:"label" }. Clicks are move, down, and up 50 ms later; keys are down and up 50 ms later.
// Modifiers: shift/ctrl/alt on a key step set that flag on its two events. ctrl also presses ControlLeft around the key
// (down at t just before it, up at t + 50 just after it), since the game reads Ctrl with GetKeyState and every event
// reporting Ctrl released clears its key state (src/host/input.ts). down/up press or release one key on its own; a
// modifier held that way (Shift/Control/Alt, Left or Right) is reported by every later mouse and key event until its up.
// A scenario is { duration, steps }, with "media": true for a host with the CD in its drive and the videos (CD music and
// Welcome.avi / Final.avi play; their events go to the audio channel, test/env.mjs MediaElement); without it the host
// has no CD drive and the .avi files cannot be opened (src/host/mm.ts). Other keys, at the top or in a step with an
// action, are not read: the scenarios use "description" and "note".
// Most scenarios start a game with the same clicks: [400,170] main menu Single player (CMainMenuScreen, row 0);
// [750,110] / [750,440] the scenario screen's episode index up / down (CScenarioScreen, SCEN_INDEX_UP / DOWN: next /
// previous episode; the up arrow stops at config.highestEpisode, which the unlockEpisodes cheat raises); [250,543] its
// Start (SCEN_BUTTONS[0]); [400,430] OK of the "Tip of the Lesson" window the game opens with (CInfoWindow).
function buildInputs(sc, env) {
    const inputs = [], shotAt = [];
    let x = 0, y = 0;
    const held = { shiftKey: false, ctrlKey: false, altKey: false };
    const MODS = { ShiftLeft: "shiftKey", ShiftRight: "shiftKey", ControlLeft: "ctrlKey", ControlRight: "ctrlKey", AltLeft: "altKey", AltRight: "altKey" };
    const KEY_NAMES = { shiftKey: "Shift", ctrlKey: "Control", altKey: "Alt" };
    const mods = () => ({ shiftKey: held.shiftKey, ctrlKey: held.ctrlKey, altKey: held.altKey });
    const mouse = (t, target, type, extra) => inputs.push({ t, fire: () => target.dispatch(type, { clientX: x, clientY: y, ...mods(), ...extra }) });
    const keyEvent = (type, code, key, extra = {}) => env.win.dispatch(type, { code, key, ...mods(), repeat: false, ...extra });
    for (const s of sc.steps) {
        const t = s.t;
        if (s.move || s.click || s.rclick) {
            const p = s.move || s.click || s.rclick;
            inputs.push({ t, fire: () => { x = p[0]; y = p[1]; env.win.dispatch("mousemove", { clientX: x, clientY: y, buttons: 0, ...mods() }); } });
            if (s.click || s.rclick) {
                const button = s.click ? 0 : 2;
                mouse(t + 1, env.win, "mousedown", { button, buttons: button === 0 ? 1 : 2 });      // capture phase (audio unlock)
                mouse(t + 1, env.screen, "mousedown", { button, buttons: button === 0 ? 1 : 2 });
                mouse(t + 50, env.win, "mouseup", { button, buttons: 0 });
            }
        } else if (s.drag) {
            const [x1, y1, x2, y2] = s.drag;
            inputs.push({ t, fire: () => { x = x1; y = y1; env.win.dispatch("mousemove", { clientX: x, clientY: y, buttons: 0, ...mods() }); } });
            mouse(t + 1, env.win, "mousedown", { button: 0, buttons: 1 });
            mouse(t + 1, env.screen, "mousedown", { button: 0, buttons: 1 });
            for (let k = 1; k <= 5; k++) {
                inputs.push({ t: t + 1 + k * 40, fire: () => { x = Math.round(x1 + (x2 - x1) * k / 5); y = Math.round(y1 + (y2 - y1) * k / 5); env.win.dispatch("mousemove", { clientX: x, clientY: y, buttons: 1, ...mods() }); } });
            }
            mouse(t + 260, env.win, "mouseup", { button: 0, buttons: 0 });
        } else if (s.key) {
            const flags = () => ({ shiftKey: !!s.shift || held.shiftKey, ctrlKey: !!s.ctrl || held.ctrlKey, altKey: !!s.alt || held.altKey });
            if (s.ctrl) inputs.push({ t, fire: () => keyEvent("keydown", "ControlLeft", "Control", { ctrlKey: true }) });
            inputs.push({ t, fire: () => keyEvent("keydown", s.key, s.char ?? s.key, flags()) });
            inputs.push({ t: t + 50, fire: () => keyEvent("keyup", s.key, s.char ?? s.key, flags()) });
            if (s.ctrl) inputs.push({ t: t + 50, fire: () => keyEvent("keyup", "ControlLeft", "Control", { ctrlKey: held.ctrlKey }) });
        } else if (s.down || s.up) {
            const code = s.down || s.up, mod = MODS[code];
            inputs.push({ t, fire: () => {
                if (mod) held[mod] = !!s.down;       // a modifier's keydown reports it held, its keyup released
                keyEvent(s.down ? "keydown" : "keyup", code, s.char ?? (mod ? KEY_NAMES[mod] : code));
            } });
        } else if (s.cheat) {
            inputs.push({ t, fire: () => { globalThis.window.cheat[s.cheat](...(s.args || [])); } });
        } else if (s.shot) {
            shotAt.push({ t, label: s.shot });
        } else throw new Error("scenario step: " + JSON.stringify(s));
    }
    inputs.sort((a, b) => a.t - b.t);
    return { inputs, shotAt };
}
