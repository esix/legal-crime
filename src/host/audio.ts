// Sound effects on WebAudio (DirectSound in the original).
//
// All game sounds ship in one Ogg/Opus file, assets/sounds.ogg (an "audio sprite"); ./sound_index.ts says where
// each original wave file sits in it. preloadSounds() decodes the file once at startup and cuts it into one
// AudioBuffer per sound.
//
// A Sound keeps a small state machine (position, playing, looping, volume) that answers isPlaying(); its timing
// comes from the original wave data (byte length and byte rate), so the game sees the same durations as with the
// original files. WebAudio only renders it.
//
// Audio unlock: H.audioCtx is created lazily inside the first user gesture (or later, when the page already has
// user activation) and resumed there; until it runs, play requests are dropped while the state machine behaves as
// if they played. This module owns H.audioCtx. The CD music and the videos (media.ts) wait for the same gesture
// (userGestureSeen, onFirstGesture).
import { H } from "./state.ts";
import { hostTickMs } from "../runtime/hosttime.ts";
import { SOUNDS, SOUND_SPRITE, SOUND_SPRITE_RATE } from "./sound_index.ts";

// ---------------------------------------------------------------------------------------------
// AudioContext and master volume
// ---------------------------------------------------------------------------------------------

let masterGain: GainNode | null = null;      // GainNode for the master volume
let masterVolume = 0;       // hundredths of a dB; 0 = full

// Older Safari's prefixed AudioContext constructor (missing elsewhere: hasWebAudio tests it before use).
type WebkitWindow = Window & { webkitAudioContext?: typeof AudioContext };
// A decoded sound with its name attached, which the replay harness logs.
type LabelledAudioBuffer = AudioBuffer & { label?: string };

/** Volume in hundredths of a dB (-10000 = silence, as DirectSound) → linear gain 10^(v/2000). */
export function dbToGain(v: number): number {
    return Math.pow(10, (v | 0) / 2000);
}

function hasWebAudio(): boolean {
    return typeof window !== "undefined" && (typeof window.AudioContext === "function" ||
        typeof (window as WebkitWindow).webkitAudioContext === "function");
}

/**
 * Creates H.audioCtx (once).
 *
 * Called only from a user gesture or when the page already has user activation, so the context starts running.
 */
function createAudioContext(): void {
    if (H.audioCtx || !hasWebAudio()) return;
    const Ctor: typeof AudioContext = window.AudioContext || (window as WebkitWindow).webkitAudioContext!;
    const ctx = new Ctor();
    H.audioCtx = ctx;
    masterGain = ctx.createGain();
    masterGain.gain.value = dbToGain(masterVolume);
    masterGain.connect(ctx.destination);
}

/** Returns the AudioContext only when it is running; null means "silent" (drop play requests). */
function audioContextIfRunning(): AudioContext | null {
    if (!H.audioCtx && typeof navigator !== "undefined" && navigator.userActivation &&
        navigator.userActivation.hasBeenActive) {
        createAudioContext();                // a gesture already happened before this module saw one
    }
    const ctx = H.audioCtx;
    return (ctx && ctx.state === "running") ? ctx : null;
}

// First-gesture hook, installed at module load so a gesture made before the game starts its sound (e.g. the key
// that skips the intro) also unlocks audio. Passive: it never consumes the event.
const GESTURES = ["pointerdown", "mousedown", "keydown", "touchend"];
let gestureSeen = false;                        // a first-gesture event arrived
const gestureHooks: (() => void)[] = [];        // onFirstGesture callbacks not run yet
function onGesture(): void {
    gestureSeen = true;
    for (const fn of gestureHooks.splice(0)) fn();
    createAudioContext();
    const ctx = H.audioCtx;
    if (!ctx) return;
    if (ctx.state !== "running") ctx.resume();
    for (const t of GESTURES) window.removeEventListener(t, onGesture, true);
}
if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
    for (const t of GESTURES) window.addEventListener(t, onGesture, { capture: true, passive: true });
}

/**
 * Whether the page may start sound: a user gesture arrived (or the page had user activation before this module saw
 * one). Media elements (media.ts) that start later need no gesture of their own.
 */
export function userGestureSeen(): boolean {
    return gestureSeen || (typeof navigator !== "undefined" && !!navigator.userActivation &&
        navigator.userActivation.hasBeenActive);
}

/**
 * Runs fn inside the first user gesture (in its capture listener, before the game sees the event), where the browser
 * lets a page start sound. Call it only while userGestureSeen() is false.
 */
export function onFirstGesture(fn: () => void): void {
    gestureHooks.push(fn);
}

// The game's sound system (its DirectSound object): master volume and shutdown.
export class AudioSystem {
    /** Master volume in hundredths of a dB. */
    setMasterVolume(volume: number): void {
        masterVolume = volume | 0;
        if (masterGain) masterGain.gain.value = dbToGain(masterVolume);
    }

    /** Stops every sound and silences them for good. */
    shutdown(): void {
        stopAllSounds();
    }
}

// ---------------------------------------------------------------------------------------------
// The sound sprite
// ---------------------------------------------------------------------------------------------

const buffers = new Map<string, AudioBuffer>();  // lower-case file name ("hitmanclick.wav") → AudioBuffer

/** Fetches and decodes the sound sprite and cuts it into one AudioBuffer per sound (before the game starts). */
export async function preloadSounds(): Promise<void> {
    const resp = await fetch("assets/" + SOUND_SPRITE);
    if (!resp.ok) throw new Error(`audio: assets/${SOUND_SPRITE} -> HTTP ${resp.status}`);
    // Decoded once, at the sprite's own rate; AudioBuffers are not tied to a context.
    const sprite = await new OfflineAudioContext(1, 1, SOUND_SPRITE_RATE).decodeAudioData(await resp.arrayBuffer());
    const pcm = sprite.getChannelData(0);
    for (const [name, s] of Object.entries(SOUNDS)) {
        const buf = new AudioBuffer({ numberOfChannels: 1, length: Math.max(s.frames, 1), sampleRate: SOUND_SPRITE_RATE });
        buf.copyToChannel(pcm.subarray(s.start, s.start + s.frames), 0);
        (buf as LabelledAudioBuffer).label = name;           // the replay harness logs sounds by name
        buffers.set(name.toLowerCase(), buf);
    }
}

// ---------------------------------------------------------------------------------------------
// Sounds
// ---------------------------------------------------------------------------------------------

const live = new Set<Sound>();     // sounds that have not been released (stopAllSounds)

export class Sound {
    name: string;
    format: Uint8Array;
    blockAlign: number;
    byteRate: number;
    len: number;
    pos: number;
    playing: boolean;
    looping: boolean;
    volume: number;
    startTick: number;
    released: boolean;
    gain: GainNode | null;
    src: AudioBufferSourceNode | null;

    constructor(name: string, info: { fmt: Uint8Array; bytes: number }) {
        this.name = name;
        const fmt = info.fmt;               // the original 16-byte 'fmt ' chunk (PCMWAVEFORMAT)
        this.format = fmt;
        this.blockAlign = fmt[12] | (fmt[13] << 8);
        this.byteRate = ((fmt[4] | (fmt[5] << 8) | (fmt[6] << 16) | (fmt[7] << 24)) >>> 0) * this.blockAlign;
        this.len = info.bytes;              // byte length of the original wave data
        this.pos = 0;                       // play cursor (bytes)
        this.playing = false;
        this.looping = false;
        this.volume = 0;                    // hundredths of a dB
        this.startTick = 0;                 // hostTickMs() when pos was last committed while playing
        this.released = false;
        this.gain = null;
        this.src = null;
        live.add(this);
    }

    /**
     * Advances the state machine to `now`: a non-looping sound stops at startTick + (len - pos) / byteRate; at that
     * moment pos resets to 0.
     */
    private currentPos(now: number): number {
        if (!this.playing) return this.pos;
        const align = this.blockAlign || 1;
        const elapsed = (now - this.startTick) >>> 0;
        let advanced = Math.floor(elapsed * this.byteRate / 1000);   // bytes played since startTick, whole blocks
        advanced -= advanced % align;
        if (this.looping) {
            return this.len > 0 ? (this.pos + advanced) % this.len : 0;
        }
        if (this.pos + advanced >= this.len) {
            this.playing = false;            // reached the end: stopped
            this.pos = 0;
            this.src = null;                 // the WebAudio source ended on its own
            return 0;
        }
        return this.pos + advanced;
    }

    /** The WAVEFORMATEX the original loader kept for the sound: the 'fmt ' chunk plus a zero cbSize. */
    formatBlock(): Uint8Array {
        const block = new Uint8Array(0x12);
        block.set(this.format);
        return block;
    }

    /** Advances the state machine to the current tick and returns whether the sound is playing. */
    isPlaying(): boolean {
        this.currentPos(hostTickMs());
        return this.playing;
    }

    /** Starts from the current position (a playing sound keeps its cursor); loop repeats it. */
    play(loop: number | boolean): void {
        const now = hostTickMs();
        this.pos = this.currentPos(now);
        this.looping = !!loop;
        this.playing = true;
        this.startTick = now;
        this.render();
    }

    /** Moves the play cursor back to the start (restarting the sound if it plays). */
    rewind(): void {
        const now = hostTickMs();
        this.currentPos(now);
        this.pos = 0;
        if (this.playing) {
            this.startTick = now;
            this.render();
        }
    }

    /** Stops and keeps the cursor where it was. */
    stop(): void {
        const now = hostTickMs();
        if (this.playing) {
            this.pos = this.currentPos(now);
            this.playing = false;
        }
        this.stopSource();
    }

    /** Volume in hundredths of a dB. */
    setVolume(volume: number): void {
        this.volume = volume | 0;
        if (this.gain) this.gain.gain.value = dbToGain(this.volume);
    }

    /** Stops the sound for good; it is not rendered again. */
    release(): void {
        this.stopSource();
        this.released = true;
        live.delete(this);
    }

    /** Stops and drops the WebAudio source node, if any (the state machine is not touched). */
    stopSource(): void {
        if (this.src) {
            this.src.stop();
            this.src.disconnect();
            this.src = null;
        }
    }

    /** Renders the state machine: starts a source at pos when the context runs; otherwise drops. */
    private render(): void {
        this.stopSource();
        if (this.released || this.len === 0) return;
        const ctx = audioContextIfRunning();
        const buffer = buffers.get(this.name.toLowerCase());
        if (!ctx || !buffer) return;
        if (!this.gain) {
            this.gain = ctx.createGain();
            this.gain.connect(masterGain!);
        }
        this.gain.gain.value = dbToGain(this.volume);
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        src.loop = this.looping;
        src.connect(this.gain);
        src.start(0, this.pos / this.byteRate);
        this.src = src;
    }
}

/**
 * The sound for a wave file path ("Sound\HitmanClick.wav"; folder and case ignored), or null when the game has no
 * such sound.
 */
export function loadSound(path: string): Sound | null {
    const file = path.slice(Math.max(path.lastIndexOf("\\"), path.lastIndexOf("/")) + 1).toLowerCase();
    const entry = Object.entries(SOUNDS).find(([name]) => name.toLowerCase() === file);
    if (!entry) return null;
    const [name, s] = entry;
    return new Sound(name, { fmt: hexBytes(s.fmt), bytes: s.bytes });
}

function hexBytes(hex: string): Uint8Array {
    const out = new Uint8Array(hex.length / 2);
    for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.substr(i * 2, 2), 16);
    return out;
}

function stopAllSounds(): void {
    for (const s of live) {
        s.stopSource();
        s.playing = false;
        s.released = true;
    }
    live.clear();
}

/** KERNEL32 Beep: a square wave on the speakers. */
export function Beep(dwFreq: number, dwDuration: number): number {
    const ctx = audioContextIfRunning();
    if (ctx) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "square";
        osc.frequency.value = dwFreq >>> 0;
        // Assumption: the PC-speaker loudness has no equivalent; 0.25 linear gain is a placeholder level.
        g.gain.value = 0.25;
        osc.connect(g);
        g.connect(ctx.destination);
        const t0 = ctx.currentTime;
        osc.start(t0);
        osc.stop(t0 + (dwDuration >>> 0) / 1000);
    }
    return 1;                                       // TRUE
}
