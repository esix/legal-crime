// Replay harness: boots the game headless on a virtual clock, plays a scripted input scenario and compares the
// sequence of presented frames (hashes), the audio events and game-state checkpoints with the recorded golden run.
// The state checkpoints (one per second of virtual time, src runs only) hash every game object reachable from the
// globals, so they stay comparable when the rendering changes.
// "The reference" below is the earlier address-named port (sub_XXXXXX functions, data_XXXXXX globals) that this code
// was converted from; it is not in this repo. The goldens come from it, some re-recorded from this port after
// equivalence was checked.
//
//   node test/replay.mjs                    run every scenario in test/scenarios, compare with test/golden
//   node test/replay.mjs --record           (re)write the golden files
//   node test/replay.mjs menu --record      (re)write one golden only (npm run test:record -- menu)
//   node test/replay.mjs menu --shots out/  one scenario; also write PNGs for its "shot" steps to out/
//   node test/replay.mjs menu --every 1000 --shots out/   PNG every 1000 virtual ms (exploring a scenario)
//   node test/replay.mjs --dist             run the production bundle (dist/, after npm run build) instead of src/
//   node test/replay.mjs --logic            compare everything except the frame pictures (state, audio, cursor and
//                                           the number of frames), for rendering changes
// Adding a scenario: write test/scenarios/<name>.json (the steps are described above buildInputs), look at it with
// `node test/replay.mjs <name> --every 1000 --shots out/`, record that name alone, then run all scenarios: the others
// must still pass. The new golden is whatever the current code does: the harness cannot assert a value (the state is a
// hash, and steps have no expectations), so it only detects a later change. Check the shots before recording.
import { mkdirSync, readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { inflateSync } from 'node:zlib';
import { createHash } from 'node:crypto';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..');
const args = process.argv.slice(2);
const opt = (name) => { const i = args.indexOf(name); return i < 0 ? null : (args.splice(i, 2)[1] ?? ''); };
const flag = (name) => { const i = args.indexOf(name); if (i < 0) return false; args.splice(i, 1); return true; };

// Each scenario runs in its own process (module state is global). The child mode is --child <name>.
const child = opt('--child');
if (child !== null) {
    await runChild(child, { shots: opt('--shots'), every: Number(opt('--every') || 0), dist: flag('--dist') });
} else {
    const record = flag('--record');
    const shots = opt('--shots');
    const every = opt('--every');
    const dist = flag('--dist');
    const logic = flag('--logic');
    const names = args.length ? args : readdirSync(join(HERE, 'scenarios')).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)).sort();
    let failed = 0;
    for (const name of names) {
        const extra = [...(shots !== null ? ['--shots', shots] : []), ...(every !== null ? ['--every', every] : []), ...(dist ? ['--dist'] : [])];
        const r = spawnSync(process.execPath, [fileURLToPath(import.meta.url), '--child', name, ...extra], { encoding: 'utf8', maxBuffer: 1 << 28 });
        if (r.status !== 0) { console.log(`${name}: CRASH\n${r.stderr}`); failed++; continue; }
        const run = JSON.parse(r.stdout);
        const goldenPath = join(HERE, 'golden', name + '.json');
        if (record) {
            mkdirSync(dirname(goldenPath), { recursive: true });
            writeFileSync(goldenPath, JSON.stringify(run, null, 0).replace(/\],\[/g, '],\n['));
            console.log(`${name}: recorded ${run.frames.length} frame runs, ${run.audio.length} audio events${run.error ? ', error: ' + run.error : ''}`);
            continue;
        }
        if (!existsSync(goldenPath)) { console.log(`${name}: no golden (run with --record)`); failed++; continue; }
        const diff = compare(JSON.parse(readFileSync(goldenPath, 'utf8')), run, logic);
        if (diff) { console.log(`${name}: FAIL ${diff}`); failed++; }
        else console.log(`${name}: ok (${run.frames.length} frame runs, ${run.audio.length} audio events)`);
    }
    process.exit(failed ? 1 : 0);
}

function compare(g, r, logic) {
    if ((g.error || null) !== (r.error || null)) return `error differs: golden ${g.error || 'none'}, now ${r.error || 'none'}`;
    const count = (fs) => fs.reduce((a, f) => a + f[2], 0);
    if (logic && count(g.frames) !== count(r.frames)) return `frame count: golden ${count(g.frames)}, now ${count(r.frames)}`;
    const n = logic ? 0 : Math.min(g.frames.length, r.frames.length);
    for (let i = 0; i < n; i++) {
        const [gt, gh, gc] = g.frames[i], [rt, rh, rc] = r.frames[i];
        if (gt !== rt || gh !== rh || gc !== rc) return `at frame run ${i}: golden [t=${gt} ${gh} x${gc}], now [t=${rt} ${rh} x${rc}]`;
    }
    if (!logic && g.frames.length !== r.frames.length) return `frame run count: golden ${g.frames.length}, now ${r.frames.length}`;
    if (g.cursor !== r.cursor) return 'cursor changes differ';
    if (g.state && r.state) {
        for (let i = 0; i < Math.max(g.state.length, r.state.length); i++) {
            const a = JSON.stringify(g.state[i]), b = JSON.stringify(r.state[i]);
            if (a !== b) return `state checkpoint ${i}: golden ${a}, now ${b}`;
        }
    }
    for (let i = 0; i < Math.max(g.audio.length, r.audio.length); i++) {
        const a = JSON.stringify(g.audio[i]), b = JSON.stringify(r.audio[i]);
        if (a !== b) return `audio event ${i}: golden ${a}, now ${b}`;
    }
    return null;
}

async function runChild(name, { shots, every, dist }) {
    console.log = console.info = console.error;     // stdout carries only the result JSON
    console.table = () => {};
    const env = await import('./env.mjs');
    env.setRoot(ROOT);
    const sc = JSON.parse(readFileSync(join(HERE, 'scenarios', name + '.json'), 'utf8'));
    const { inputs, shotAt } = buildInputs(sc, env);
    if (every) for (let t = every; t <= sc.duration; t += every) shotAt.push({ t, label: String(t).padStart(7, '0') });
    shotAt.sort((a, b) => a.t - b.t);
    const cursor = [];
    let lastCursor;
    const watchCursor = () => { const c = env.screen.style.cursor; if (c !== lastCursor) { lastCursor = c; cursor.push([env.clock.now, cursorKey(String(c))]); } };

    const out = { name, frames: [], cursor: '', audio: [], state: dist ? null : [], error: null };
    try {
        const entry = dist ? join(ROOT, 'dist', readFileSync(join(ROOT, 'dist', 'index.html'), 'utf8').match(/<script type="module"[^>]* src="\.?\/?([^"]+)"/)[1]) : join(ROOT, 'src', 'port_main.ts');
        await import(pathToFileURL(entry).href);
        const G = dist ? null : (await import(pathToFileURL(join(ROOT, 'src', 'runtime', 'globals.ts')).href)).G;
        const H = dist ? null : (await import(pathToFileURL(join(ROOT, 'src', 'host', 'state.ts')).href)).H;
        const gamePrototypes = dist ? null : gameClassPrototypes(await import(pathToFileURL(join(ROOT, 'src', 'port', 'classes.ts')).href));
        const stops = [...shotAt, { t: sc.duration, label: null }];
        if (G) for (let t = 1000; t < sc.duration; t += 1000) stops.push({ t, label: null, state: true });
        stops.sort((a, b) => a.t - b.t);
        for (const s of stops) {
            await env.runUntil(s.t, inputs, watchCursor);
            watchCursor();
            if (s.state) out.state.push([s.t, stateDigest(G, gamePrototypes), filesDigest(H.files)]);
            if (s.label !== null && shots !== null) {
                mkdirSync(shots, { recursive: true });
                const png = env.snapshotPng();
                if (png) writeFileSync(join(shots, `${name}-${s.label}.png`), png);
            }
        }
    } catch (e) {
        out.error = String(e && e.message || e);
        process.stderr.write(String(e && e.stack || e) + '\n');
    }
    // Consecutive identical frames are collapsed into [t of first, hash, count].
    for (const f of env.frames) {
        const last = out.frames[out.frames.length - 1];
        if (last && last[1] === f.hash) last[2]++;
        else out.frames.push([f.t, f.hash, 1]);
    }
    out.cursor = hashStr(JSON.stringify(cursor));
    out.audio = env.audio;
    process.stdout.write(JSON.stringify(out));
    process.exit(0);
}

// Digest of the game state: a walk from the globals over game objects (instances of a class that src/port/classes.ts
// exports) and arrays, in property order, collecting numbers, strings and booleans. Host objects (surfaces, DCs, audio,
// plain objects) and the Windows SDK structs (Rect, Point, WinMsg, WndClass) are skipped, so the digest does not depend
// on how the game is drawn.
// Globals that only held Windows plumbing (the DirectSound format, buffer description and primary buffer), the
// constant string table and the globals no game code uses are left out, so the port can drop them. The name sets
// list both the reference's address names (data_XXXXXX) and the port's names.
// A code pointer held as a function (tagged with codePointer) hashes as the original code address it stands for.
// Text is compared as text, so C strings can become JS strings: a char array (Int8Array, or a Uint8Array in one of
// the text globals) hashes as its C string (cp1251, up to the NUL), the same as the equal JS string; in the
// string-pointer globals a number is an address of a string in the exe image and hashes as that string.
function stateDigest(G, gamePrototypes) {
    const SKIP_GLOBALS = new Set(['data_4a0f78', 'data_4a0f8c', 'data_4a0f90', 'data_4a0cc0', 'stringTable']);
    // Globals the port dropped because no game code uses them (the reference still has them).
    const UNUSED_GLOBALS = new Set(['data_47ca94', 'data_48d6f8', 'data_48d8cc', 'data_491738', 'data_4919f0', 'data_49f11c', 'data_49f560',
        'data_49f564', 'data_49f9f8', 'data_49f9fc', 'data_49fa00', 'data_49fa04', 'data_49fa58', 'data_4a03fc',
        'data_4a0400', 'data_4a0404', 'data_4a042c', 'data_4a0434', 'data_4a0478', 'data_4a0488', 'data_4a048c',
        'data_4a0492', 'data_4a0496', 'data_4a049a', 'data_4a04c9', 'data_4a04cd', 'data_4a04d1', 'data_4a04f7',
        'data_4a0527', 'data_4a0570', 'data_4a062c', 'data_4a0660', 'data_4a0664', 'data_4a0ab0', 'data_4a0ab4',
        'data_4a0ab8', 'data_4a0bbc', 'data_4e46e0', 'data_4e48ac', 'data_4e48b4', 'data_4e48b8', 'data_4e48bc',
        'data_4e48c0', 'data_4e49d4', 'data_4e49d8', 'data_4e49dc', 'data_4e49e0', 'data_4e4a6c', 'data_4e4b84',
        'data_4e4c9c', 'data_4e4db5', 'data_4e4db8', 'data_4e4dbc', 'data_4e4dc0', 'data_4e4dc4', 'data_4e4dea']);
    const TEXT_GLOBALS = new Set(['commandLinePlayerName', 'data_4a0dec', 'data_4a0e78', 'data_4a13b4', 'data_4e341c', 'data_4e3a2c',
        'data_4e4068', 'data_4e4dcc', 'helpTipLines', 'infoTipLines', 'lastFormattedNumber', 'netTickerText',
        'scenarioTexts', 'selectedMapPath']);
    const STRING_POINTER_GLOBALS = new Set(['illegalKindNames', 'commandLabelAskCopsToArrest', 'commandLabelAttack', 'commandLabelDisguise',
        'commandLabelEmpty', 'commandLabelExtort', 'commandLabelForceAttack', 'commandLabelForceGoTo',
        'commandLabelFrenzy', 'commandLabelGoTo', 'commandLabelPatrol', 'commandLabelPaySnitch',
        'commandLabelStandGround', 'commandLabelUnload', 'creditLines', 'data_476744', 'data_488c10', 'data_4a1368',
        'data_4a136c', 'data_4a1370', 'data_4a1374', 'data_4a1378', 'data_4a137c', 'data_4a1380', 'data_4a1384',
        'data_4a1388', 'data_4a138c', 'data_4a1390', 'data_4a1394', 'data_4a1398', 'data_4a139c', 'data_4e3a08',
        'gameTypeNames', 'tickerMessages']);
    let h = 0x811c9dc5;
    const mix = (v) => { const s = String(v); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193); h = Math.imul(h ^ 0x7c, 0x01000193); };
    const HOST_CLASSES = new Set(['Object', 'Display', 'Surface', 'AudioSystem', 'Sound', 'Rect', 'Point', 'WinMsg', 'WndClass']);
    const seen = new Map();
    const visit = (v, text, pointers) => {
        const t = typeof v;
        if (t === 'string') { mix('"' + v); return; }
        if (t === 'number' && pointers && v !== 0) { mix('"' + imageString(v)); return; }
        if (t === 'number' || t === 'boolean') { mix(v); return; }
        if (t === 'function' && typeof v.codeAddress === 'number') { mix(v.codeAddress); return; }   // a code pointer
        if (v === null || v === undefined || t !== 'object') { mix(t); return; }
        if (ArrayBuffer.isView(v)) {
            if (v instanceof Int8Array || (text && v instanceof Uint8Array)) { mix('"' + cString(v)); return; }
            if (v.length > 0x10000) { mix('big'); return; }
            mix(Array.prototype.join.call(v, ',')); return;
        }
        const isGame = Array.isArray(v) || gamePrototypes.has(Object.getPrototypeOf(v));
        if (!isGame) {
            const className = Object.getPrototypeOf(v)?.constructor?.name;
            if (!HOST_CLASSES.has(className)) throw new Error('state digest: ' + className + ' is neither a port/classes.ts export nor a known host class');
            mix('host');
            return;
        }
        if (seen.has(v)) { mix('#' + seen.get(v)); return; }
        seen.set(v, seen.size);
        if (Array.isArray(v)) { mix('[' + v.length); for (const x of v) visit(x, text, pointers); return; }
        for (const k of Object.keys(v)) { if (k === 'vtable') continue; visit(v[k], text, pointers); }
    };
    for (const k of Object.keys(G)) if (!SKIP_GLOBALS.has(k) && !UNUSED_GLOBALS.has(k)) visit(G[k], TEXT_GLOBALS.has(k), STRING_POINTER_GLOBALS.has(k));
    return (h >>> 0).toString(16);
}

// (Function declarations only: the child run starts before the module's top-level bindings are initialized.)
// The prototypes of the classes the digest walks: everything port/classes.ts exports, without the Windows SDK structs.
// Any other object is hashed only as "host", and must be of a class stateDigest lists in HOST_CLASSES: otherwise a game
// class missing from classes.ts would silently drop out of the digest.
function gameClassPrototypes(classes) {
    const prototypes = new Set(Object.values(classes).filter((v) => typeof v === 'function').map((c) => c.prototype));
    for (const c of [classes.Rect, classes.Point, classes.WinMsg, classes.WndClass]) prototypes.delete(c.prototype);
    return prototypes;
}

function cString(bytes) {
    const b = new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const end = b.indexOf(0);
    return new TextDecoder('windows-1251').decode(end < 0 ? b : b.subarray(0, end));
}

// The NUL-terminated string at an address in the exe's data sections. Only the reference tree keeps string pointers
// as numbers; it ships the sections as assets/Capone.data.
function imageString(va) {
    const imageBytes = imageString.bytes ??= readFileSync(join(ROOT, 'assets', 'Capone.data'));
    const SECTIONS = [[0x401000, 0x1000, 0x0, 0x1000], [0x473000, 0x72000, 0x1000, 0x2dc00], [0x4e5000, 0xc00, 0x2ec00, 0xc00]];
    for (const [base, vsize, off, rsize] of SECTIONS) {
        if (va < base || va >= base + vsize || va - base >= rsize) continue;
        const start = off + va - base;
        return cString(imageBytes.subarray(start, imageBytes.indexOf(0, start)));
    }
    throw new Error('state digest: string pointer outside the image: ' + va);
}

// Digest of the files in the game directory itself (Capone.config, lc.err, LCData.bin, Chicago.tile): the ones
// the game writes. Names are compared case-insensitively; Capone.data (only in the reference tree) is skipped.
function filesDigest(files) {
    const h = createHash('sha1');
    const entries = Object.entries(files || {}).filter(([k]) => !k.includes('\\') && k.toLowerCase() !== 'capone.data')
        .map(([k, v]) => [k.toLowerCase(), v]).sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
    for (const [k, v] of entries) { h.update(k + ':' + v.length + ':'); h.update(v); }
    return h.digest('hex').slice(0, 16);
}

// A CSS cursor value reduced to the hash of its picture's pixels plus the hotspot, so a data URL (reference tree) and
// a file under assets/ (now) compare equal when they show the same cursor.
function cursorKey(css) {
    const keys = cursorKey.keys ??= new Map();
    if (!keys.has(css)) {
        const m = /^url\((.*)\) (\d+ \d+), auto$/.exec(css);
        if (!m) keys.set(css, hashStr(css));
        else {
            const src = m[1];
            const png = src.startsWith('data:') ? Buffer.from(src.slice(src.indexOf(',') + 1), 'base64') : readFileSync(join(ROOT, src));
            keys.set(css, hashStr(pngPixels(png).toString('base64')) + ' ' + m[2]);
        }
    }
    return keys.get(css);
}

// RGBA pixels of an 8-bit, non-interlaced RGB or RGBA PNG (synchronous; the canvas library decodes asynchronously).
function pngPixels(png) {
    let w = 0, h = 0, type = 0;
    const idat = [];
    for (let o = 8; o < png.length;) {
        const len = png.readUInt32BE(o), kind = png.toString('latin1', o + 4, o + 8), data = png.subarray(o + 8, o + 8 + len);
        if (kind === 'IHDR') {
            w = data.readUInt32BE(0); h = data.readUInt32BE(4); type = data[9];
            if (data[8] !== 8 || (type !== 2 && type !== 6) || data[12] !== 0) throw new Error('cursor PNG format not supported');
        } else if (kind === 'IDAT') idat.push(data);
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
// A scenario is { duration, steps }. Other keys, at the top or in a step with an action, are not read: the scenarios
// use "description" and "note".
// Most scenarios start a game with the same clicks: [400,170] main menu Single player (CMainMenuScreen, row 0);
// [750,110] / [750,440] the scenario screen's episode index up / down (CScenarioScreen, SCEN_INDEX_UP / DOWN: next /
// previous episode; the up arrow stops at config.highestEpisode, which the unlockEpisodes cheat raises); [250,543] its
// Start (SCEN_BUTTONS[0]); [400,430] OK of the "Tip of the Lesson" window the game opens with (CInfoWindow).
function buildInputs(sc, env) {
    const inputs = [], shotAt = [];
    let x = 0, y = 0;
    const held = { shiftKey: false, ctrlKey: false, altKey: false };
    const MODS = { ShiftLeft: 'shiftKey', ShiftRight: 'shiftKey', ControlLeft: 'ctrlKey', ControlRight: 'ctrlKey', AltLeft: 'altKey', AltRight: 'altKey' };
    const KEY_NAMES = { shiftKey: 'Shift', ctrlKey: 'Control', altKey: 'Alt' };
    const mods = () => ({ shiftKey: held.shiftKey, ctrlKey: held.ctrlKey, altKey: held.altKey });
    const mouse = (t, target, type, extra) => inputs.push({ t, fire: () => target.dispatch(type, { clientX: x, clientY: y, ...mods(), ...extra }) });
    const keyEvent = (type, code, key, extra = {}) => env.win.dispatch(type, { code, key, ...mods(), repeat: false, ...extra });
    for (const s of sc.steps) {
        const t = s.t;
        if (s.move || s.click || s.rclick) {
            const p = s.move || s.click || s.rclick;
            inputs.push({ t, fire: () => { x = p[0]; y = p[1]; env.win.dispatch('mousemove', { clientX: x, clientY: y, buttons: 0, ...mods() }); } });
            if (s.click || s.rclick) {
                const button = s.click ? 0 : 2;
                mouse(t + 1, env.win, 'mousedown', { button, buttons: button === 0 ? 1 : 2 });      // capture phase (audio unlock)
                mouse(t + 1, env.screen, 'mousedown', { button, buttons: button === 0 ? 1 : 2 });
                mouse(t + 50, env.win, 'mouseup', { button, buttons: 0 });
            }
        } else if (s.drag) {
            const [x1, y1, x2, y2] = s.drag;
            inputs.push({ t, fire: () => { x = x1; y = y1; env.win.dispatch('mousemove', { clientX: x, clientY: y, buttons: 0, ...mods() }); } });
            mouse(t + 1, env.win, 'mousedown', { button: 0, buttons: 1 });
            mouse(t + 1, env.screen, 'mousedown', { button: 0, buttons: 1 });
            for (let k = 1; k <= 5; k++) {
                inputs.push({ t: t + 1 + k * 40, fire: () => { x = Math.round(x1 + (x2 - x1) * k / 5); y = Math.round(y1 + (y2 - y1) * k / 5); env.win.dispatch('mousemove', { clientX: x, clientY: y, buttons: 1, ...mods() }); } });
            }
            mouse(t + 260, env.win, 'mouseup', { button: 0, buttons: 0 });
        } else if (s.key) {
            const flags = () => ({ shiftKey: !!s.shift || held.shiftKey, ctrlKey: !!s.ctrl || held.ctrlKey, altKey: !!s.alt || held.altKey });
            if (s.ctrl) inputs.push({ t, fire: () => keyEvent('keydown', 'ControlLeft', 'Control', { ctrlKey: true }) });
            inputs.push({ t, fire: () => keyEvent('keydown', s.key, s.char ?? s.key, flags()) });
            inputs.push({ t: t + 50, fire: () => keyEvent('keyup', s.key, s.char ?? s.key, flags()) });
            if (s.ctrl) inputs.push({ t: t + 50, fire: () => keyEvent('keyup', 'ControlLeft', 'Control', { ctrlKey: held.ctrlKey }) });
        } else if (s.down || s.up) {
            const code = s.down || s.up, mod = MODS[code];
            inputs.push({ t, fire: () => {
                if (mod) held[mod] = !!s.down;       // a modifier's keydown reports it held, its keyup released
                keyEvent(s.down ? 'keydown' : 'keyup', code, s.char ?? (mod ? KEY_NAMES[mod] : code));
            } });
        } else if (s.cheat) {
            inputs.push({ t, fire: () => { globalThis.window.cheat[s.cheat](...(s.args || [])); } });
        } else if (s.shot) {
            shotAt.push({ t, label: s.shot });
        } else throw new Error('scenario step: ' + JSON.stringify(s));
    }
    inputs.sort((a, b) => a.t - b.t);
    return { inputs, shotAt };
}
