// Headless browser stand-in for the replay harness: a virtual clock and event loop plus the few DOM pieces the
// game touches (canvas, window/document listeners, fetch of assets/, ImageData). Install before importing src/.
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { resolve } from "node:path";
import { createCanvas, ImageData, loadImage } from "@napi-rs/canvas";

export const SCREEN_W = 800;
export const SCREEN_H = 600;

// ---- virtual time and macrotasks ----
const realSetImmediate = setImmediate;
const realSetTimeout = setTimeout;
const tasks = [];               // ready macrotasks (MessageChannel messages), FIFO
let timers = [];                // { id, due, seq, fn, period } (period: setInterval only)
let timerSeq = 0;
let vnow = 0;
let spin = 0;                   // clock reads inside the current task

export const clock = {
    get now() { return vnow; },
};

// A busy-wait (Sleep) polls the clock until it moves: after 1000 reads inside one task, each read advances
// the clock by 1 ms. Ordinary code reads it a handful of times per task, so its time stays frozen.
// Past 1000 reads the number of reads is observable: CWorld.runSchedulerTick reads the clock once per event it
// dispatches and stops at its deadline, and the game draws from the clock (src/port/random.ts' header). So adding or
// removing a GetTickCount / clock() call can fail the goldens for that reason alone.
globalThis.performance = { now() { if (++spin > 1000) vnow += 1; return vnow; } };
Date.now = () => Math.floor(vnow);

globalThis.setTimeout = (fn, d = 0, ...args) => {
    const id = ++timerSeq;
    timers.push({ id, due: vnow + Math.max(0, +d || 0), seq: id, fn: () => fn(...args) });
    return id;
};
globalThis.clearTimeout = (id) => { timers = timers.filter((t) => t.id !== id); };
// An interval is a timer that re-arms itself (same id, now + period) just before its callback runs, so a
// clearInterval from inside the callback stops it. A period under 4 ms repeats every 4 ms (HTML timer clamping).
globalThis.setInterval = (fn, d = 0, ...args) => {
    const id = ++timerSeq;
    const delay = Math.max(0, +d || 0);
    timers.push({ id, due: vnow + delay, seq: id, fn: () => fn(...args), period: Math.max(4, delay) });
    return id;
};
globalThis.clearInterval = globalThis.clearTimeout;

globalThis.MessageChannel = class {
    constructor() {
        const port1 = { onmessage: null };
        this.port1 = port1;
        this.port2 = { postMessage: (data) => tasks.push(() => port1.onmessage && port1.onmessage({ data })) };
    }
};

// ---- DOM ----
class Target {
    constructor() { this.listeners = new Map(); }
    addEventListener(type, fn) {
        if (!this.listeners.has(type)) this.listeners.set(type, []);
        this.listeners.get(type).push(fn);
    }
    removeEventListener(type, fn) {
        const l = this.listeners.get(type);
        if (l) this.listeners.set(type, l.filter((f) => f !== fn));
    }
    dispatch(type, e) {
        for (const fn of this.listeners.get(type) || []) fn({ type, preventDefault() {}, ...e });
    }
}

export const frames = [];       // { t, hash } per frame shown on the screen canvas
let lastFrame = null;           // RGBA bytes of the latest screen frame

// The HTML layer over the canvas (#ui, src/host/overlay.ts): plain elements with the few members the game's ui
// modules use. Its visible content is hashed with each frame, so a change of the HTML text shows up like a change
// of the picture.
class Element {
    constructor(tag) { this.tagName = tag.toUpperCase(); this.className = ""; this.hidden = false; this.children = []; this.text = ""; this.style = {}; this.parent = null; }
    get textContent() { return this.text + this.children.map((c) => c.textContent).join(""); }
    set textContent(v) { this.text = String(v); for (const c of this.children) c.parent = null; this.children = []; }
    appendChild(c) {   // like the DOM, moves c from its current parent
        if (c.parent) c.parent.children.splice(c.parent.children.indexOf(c), 1);
        c.parent = this;
        this.children.push(c);
        return c;
    }
    removeChild(c) {
        this.children.splice(this.children.indexOf(c), 1);
        c.parent = null;
        return c;
    }
}
const uiEl = new Element("div");
// The visible part of the layer as text: tag.class, the inline style if any (position, clip), then [text] and the
// children, hidden elements left out. With indent, the same text one element per line (for --shots), the children
// below their parent and indented further, instead of in (...); there a line break or backslash in the head (text,
// style) is written as \n, \r or \\, so each element stays on one line (the hashed form is not escaped).
function describe(el, indent = null) {
    if (el.hidden) return "";
    const style = Object.entries(el.style).filter(([, v]) => v !== "").sort().map(([k, v]) => `${k}:${v}`).join(";");
    const head = `${el.tagName}.${el.className}${style ? `{${style}}` : ""}[${el.text}]`;
    if (indent === null) return `${head}(${el.children.map((c) => describe(c)).join("")})`;
    const line = head.replace(/[\\\n\r]/g, (ch) => (ch === "\n" ? "\\n" : ch === "\r" ? "\\r" : "\\\\"));
    return `${indent}${line}\n${el.children.map((c) => describe(c, indent + "  ")).join("")}`;
}
// The visible parts of the layer ('' when it shows nothing, so such frames hash as the picture alone).
const describeLayer = () => uiEl.children.map((c) => describe(c)).join("");
let keepLayerText = false;      // set by keepLayerTexts()
let lastLayerText = "";         // with keepLayerText: the layer of the latest screen frame, one element per line
// Keeps the HTML layer of each frame as text for snapshotLayer (the replay's --shots).
export function keepLayerTexts() { keepLayerText = true; }

// The page canvas: a real canvas whose drawImage (the game's Flip) records a frame.
const screenCanvas = createCanvas(SCREEN_W, SCREEN_H);
const screenRealCtx = screenCanvas.getContext("2d");
function recordFrame() {
    const data = screenRealCtx.getImageData(0, 0, SCREEN_W, SCREEN_H).data;
    lastFrame = data;
    if (keepLayerText) lastLayerText = uiEl.children.map((c) => describe(c, "")).join("");
    frames.push({ t: vnow, hash: createHash("sha1").update(data).update(describeLayer()).digest("hex").slice(0, 16) });
}
const screenCtx = new Proxy(screenRealCtx, {
    get(t, k) {
        if (k === "drawImage" || k === "putImageData") return (...a) => { t[k](...a); recordFrame(); };
        const v = t[k];
        return typeof v === "function" ? v.bind(t) : v;
    },
    set(t, k, v) { t[k] = v; return true; },
});

export const screen = Object.assign(new Target(), {
    width: SCREEN_W, height: SCREEN_H, style: {},
    getContext: () => screenCtx,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: SCREEN_W, height: SCREEN_H }),
});
const errEl = { textContent: "", hidden: true };

export const win = new Target();
Object.assign(win, { innerWidth: SCREEN_W, innerHeight: SCREEN_H, alert: (s) => { throw new Error("alert: " + s); } });
globalThis.window = win;
globalThis.document = {
    fullscreenElement: null,      // never fullscreen: Alt+Enter's request is refused (host/input.ts)
    documentElement: { requestFullscreen: () => Promise.reject(new Error("env: no fullscreen")) },
    exitFullscreen: () => Promise.resolve(),
    addEventListener() {},        // fullscreenchange
    getElementById: (id) => (id === "screen" ? screen : id === "err" ? errEl : id === "ui" ? uiEl : null),
    createElement: (tag) => {
        if (tag === "link") return { relList: { supports: () => true } };   // dist: Vite's modulepreload check
        if (tag === "div" || tag === "span") return new Element(tag);
        if (tag === "audio" || tag === "video") return new MediaElement(tag);
        if (tag !== "canvas") throw new Error("env: createElement " + tag);
        return createCanvas(1, 1);
    },
};
globalThis.ImageData = ImageData;
globalThis.OffscreenCanvas = class { constructor(w, h) { return createCanvas(w, h); } };
globalThis.createImageBitmap = (blob) => track((async () => {
    const img = await loadImage(Buffer.from(await blob.arrayBuffer()));
    img.close = () => {};
    return img;
})());

// WebAudio stand-in: records what would be heard. Each started source logs
// ['start', t, buffer hash, offset s, loop, gain chain]; stops log ['stop', t, buffer hash].
export const audio = [];
const round = (v) => Math.round(v * 1e6) / 1e6;
const bufHash = new WeakMap();
function hashBuffer(ab) {
    if (ab && ab.label) return ab.label;                  // sounds from the audio sprite carry their name
    let h = bufHash.get(ab);
    if (!h) {
        const sha = createHash("sha1").update(`${ab.numberOfChannels}/${ab.length}/${ab.sampleRate}`);
        for (const c of ab.channels) sha.update(new Uint8Array(c.buffer));
        h = sha.digest("hex").slice(0, 12);
        bufHash.set(ab, h);
    }
    return h;
}
function node(extra) {
    return { out: null, connect(n) { this.out = n; return n; }, disconnect() { this.out = null; }, ...extra };
}
function gainChain(n) {
    const g = [];
    for (let x = n.out; x && x.gain; x = x.out) g.push(round(x.gain.value));
    return g.join("*");
}
// Decoding an audio file is not emulated: the decoded buffer is silent. Sounds are told apart by their label.
class FakeAudioBuffer {
    constructor({ numberOfChannels = 1, length = 1, sampleRate = 22050 } = {}) {
        this.numberOfChannels = numberOfChannels; this.length = length; this.sampleRate = sampleRate;
        this.channels = Array.from({ length: numberOfChannels }, () => new Float32Array(length));
    }
    get duration() { return this.length / this.sampleRate; }
    getChannelData(c) { return this.channels[c]; }
    copyToChannel(src, c, start = 0) { this.channels[c].set(src.subarray(0, this.length - start), start); }
}
globalThis.AudioBuffer = win.AudioBuffer = FakeAudioBuffer;
globalThis.OfflineAudioContext = win.OfflineAudioContext = class {
    constructor(ch, length, sampleRate) { this.sampleRate = sampleRate; }
    decodeAudioData(data) { return track(Promise.resolve(new FakeAudioBuffer({ length: 0, sampleRate: this.sampleRate }))); }
};
win.AudioContext = class {
    constructor() { this.state = "suspended"; this.destination = node({}); }
    get currentTime() { return vnow / 1000; }
    resume() { this.state = "running"; return Promise.resolve(); }
    createGain() { return node({ gain: { value: 1 } }); }
    createBuffer(ch, length, sampleRate) {
        const channels = Array.from({ length: ch }, () => new Float32Array(length));
        return { numberOfChannels: ch, length, sampleRate, channels, getChannelData: (c) => channels[c] };
    }
    createBufferSource() {
        return node({
            buffer: null, loop: false,
            start(when = 0, offset = 0) { audio.push(["start", vnow, hashBuffer(this.buffer), round(offset), this.loop ? 1 : 0, gainChain(this)]); },
            stop() { audio.push(["stop", vnow, hashBuffer(this.buffer)]); },
        });
    }
    createOscillator() {
        return node({
            frequency: { value: 440 }, type: "sine",
            start(t) { audio.push(["osc", vnow, this.frequency.value, round(t)]); },
            stop(t) { audio.push(["oscstop", vnow, round(t)]); },
        });
    }
};

// Media elements (src/host/media.ts: the CD music's <audio>, the MCIWnd video window's <video>): nothing is loaded or
// played and no element event fires. What would change the sound or the picture is logged into the audio channel as
// ['media', t, what, tag, src, value]: what = 'src' (src set or removed), 'play' (value: currentTime; a video's play
// is followed by 'rect', value: its inline left, top, width and height), 'pause', 'seek' (currentTime set; value: the
// new time), 'muted' (a change; value 1 or 0), 'volume' (a change; value the new volume). A video in the HTML layer is also hashed with the frames like any
// element (tag, class, inline style), but the game presents no frame while a video plays (CApp.flipPrimarySurface).
class MediaElement extends Element {
    constructor(tag) {
        super(tag);
        this.mSrc = ""; this.mTime = 0; this.mMuted = false; this.mVolume = 1;
        this.paused = true; this.preload = ""; this.playsInline = false;
    }
    log(what, value) { audio.push(["media", vnow, what, this.tagName.toLowerCase(), this.mSrc, value]); }
    get src() { return this.mSrc; }
    set src(v) { this.mSrc = String(v); this.log("src", ""); }
    get currentTime() { return this.mTime; }
    set currentTime(v) { this.mTime = +v; this.log("seek", round(this.mTime)); }
    get volume() { return this.mVolume; }
    set volume(v) { if (+v !== this.mVolume) { this.mVolume = +v; this.log("volume", round(this.mVolume)); } }
    get muted() { return this.mMuted; }
    set muted(v) { if (!!v !== this.mMuted) { this.mMuted = !!v; this.log("muted", this.mMuted ? 1 : 0); } }
    play() {
        this.paused = false;
        this.log("play", round(this.mTime));
        if (this.tagName === "VIDEO") this.log("rect", [this.style.left, this.style.top, this.style.width, this.style.height].join(" "));
        return Promise.resolve();
    }
    pause() { if (!this.paused) { this.paused = true; this.log("pause", round(this.mTime)); } }
    load() { this.paused = true; this.mTime = 0; }
    removeAttribute(name) { if (name === "src" && this.mSrc !== "") { this.mSrc = ""; this.log("src", ""); } }
    addEventListener() {}
}

// fetch: page-relative URLs resolve against the repo root (assets/...), or dist/ with --dist.
// Except assets/Capone.config: the replays read test/Capone.config, the settings they were recorded with (sound and
// music volume 12). The shipped one holds the new players' defaults (sound 9, music 5), which the replays do not fix.
const TEST_CONFIG = resolve(import.meta.dirname, "Capone.config");
export function setRoot(root) { globalThis.fetch = makeFetch(root); }
function makeFetch(root) {
    return async (url) => {
        let bytes;
        let path = resolve(root, decodeURIComponent(String(url)));
        if (path === resolve(root, "assets/Capone.config")) path = TEST_CONFIG;
        try { bytes = readFileSync(path); }
        catch { return { ok: false, status: 404 }; }
        const buf = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
        return { ok: true, status: 200, arrayBuffer: async () => buf, blob: async () => new Blob([buf]) };
    };
}

// ---- event loop driver ----
let asyncError = null;
process.on("unhandledRejection", (e) => { asyncError = e; });
// Real asynchronous work (image decoding) in flight: virtual time must not advance until it settles.
let pending = 0;
function track(promise) {
    pending++;
    return promise.finally(() => { pending--; });
}
const flushMicrotasks = () => new Promise((r) => realSetImmediate(r));

let afterTaskHook = () => {};
function runTask(fn) {
    spin = 0;
    fn();
    afterTaskHook();
}

// Run until virtual time `until`. `inputs` are { t, fire() } sorted by t; each fires once when the clock reaches it.
export async function runUntil(until, inputs, afterTask = () => {}) {
    afterTaskHook = afterTask;
    for (;;) {
        await flushMicrotasks();
        if (asyncError) { const e = asyncError; asyncError = null; throw e; }
        if (tasks.length) { runTask(tasks.shift()); continue; }
        if (pending) { await new Promise((r) => realSetTimeout(r, 1)); continue; }
        const nextTimer = timers.reduce((m, t) => (m === null || t.due < m.due || (t.due === m.due && t.seq < m.seq) ? t : m), null);
        const nextInput = inputs.length ? inputs[0] : null;
        let t = until;
        if (nextTimer && nextTimer.due < t) t = nextTimer.due;
        if (nextInput && nextInput.t < t) t = nextInput.t;
        if (t > vnow) vnow = t;
        if (nextInput && nextInput.t <= vnow) { inputs.shift(); runTask(nextInput.fire); continue; }
        if (nextTimer && nextTimer.due <= vnow) {
            timers = timers.filter((x) => x !== nextTimer);
            if (nextTimer.period) timers.push({ ...nextTimer, due: vnow + nextTimer.period, seq: ++timerSeq });
            runTask(nextTimer.fn);
            continue;
        }
        if (vnow >= until) return;
    }
}

// PNG of the latest screen frame (the canvas only: the HTML layer is not in it, see snapshotLayer).
export function snapshotPng() {
    if (!lastFrame) return null;
    const c = createCanvas(SCREEN_W, SCREEN_H);
    c.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(lastFrame), SCREEN_W, SCREEN_H), 0, 0);
    return c.toBuffer("image/png");
}

// The HTML layer of the latest screen frame as text, one element per line (after keepLayerTexts; null before the
// first frame). With the PNG it is what that frame's hash covers.
export function snapshotLayer() {
    return lastFrame ? lastLayerText : null;
}
