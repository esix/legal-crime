// DirectSound emulation on top of WebAudio: DirectSoundCreate and Beep, plus the IDirectSound /
// IDirectSoundBuffer methods the game calls.
//
// Each buffer keeps a small state machine (position, playing, looping, volume) that is authoritative for every
// return value; WebAudio only renders it.
//
// COM objects are built with comObject() from slot tables keyed by vtable byte offset (DirectX 5 SDK dsound.h
// order); each slot function takes the interface object first. Slots the game never calls throw.
//
// Audio unlock: H.audioCtx is created lazily inside the first user gesture (or later, when the page already has
// user activation) and resumed there; until it runs, play requests are dropped while the state machine behaves
// as if they played. Nothing here ever blocks. This module owns H.audioCtx.
import { comObject } from './com.ts';
import { H } from './state.js';
import { hostTickMs } from '../runtime/hosttime.js';
import { rd16u, rd32 } from '../runtime/mem.js';

// ---- HRESULTs (dsound.h) ----
const DS_OK = 0;
const DSERR_INVALIDPARAM = 0x80070057 | 0;   // dsound.h DSERR_INVALIDPARAM = E_INVALIDARG

// ---- constants used by the game ----
const DSBCAPS_PRIMARYBUFFER = 0x1;           // DSBUFFERDESC.dwFlags bit tested by CreateSoundBuffer
const DSBPLAY_LOOPING = 0x1;                 // Play dwFlags (CSoundSlot.playSound)
const DSBSTATUS_PLAYING = 0x1;               // GetStatus bit tested by CSoundSlot.playSound
const DSBSTATUS_LOOPING = 0x4;               // GetStatus bit
const WAVE_FORMAT_PCM = 1;                   // WAVEFORMATEX.wFormatTag

// ---------------------------------------------------------------------------------------------
// AudioContext management
// ---------------------------------------------------------------------------------------------

let masterGain = null;      // GainNode: primary buffer volume
let masterVolume = 0;       // primary IDirectSoundBuffer::SetVolume value (hundredths of dB); 0 = full

// DirectSound volume (hundredths of a dB, -10000 = silence) → linear gain 10^(v/2000).
function dbToGain(v) {
    return Math.pow(10, (v | 0) / 2000);
}

function hasWebAudio() {
    return typeof window !== 'undefined' && (typeof window.AudioContext === 'function' ||
        typeof window.webkitAudioContext === 'function');
}

// Create H.audioCtx (once). Called only from a user gesture or when the page already has user activation,
// so the context starts running (no added start screen).
function createAudioContext() {
    if (H.audioCtx || !hasWebAudio()) return;
    const Ctor = window.AudioContext || window.webkitAudioContext;
    H.audioCtx = new Ctor();
    masterGain = H.audioCtx.createGain();
    masterGain.gain.value = dbToGain(masterVolume);
    masterGain.connect(H.audioCtx.destination);
}

// Returns the AudioContext only when it is running; null means "silent" (drop play requests).
export function audioContextIfRunning() {
    if (!H.audioCtx && typeof navigator !== 'undefined' && navigator.userActivation &&
        navigator.userActivation.hasBeenActive) {
        createAudioContext();                // a gesture already happened before this module saw one
    }
    const ctx = H.audioCtx;
    return (ctx && ctx.state === 'running') ? ctx : null;
}

// First-gesture hook. Installed at module load so a gesture made before DirectSoundCreate (e.g. the key that
// skips the intro video) also unlocks audio. Passive: it never consumes the event.
const GESTURES = ['pointerdown', 'mousedown', 'keydown', 'touchend'];
function onGesture() {
    createAudioContext();
    const ctx = H.audioCtx;
    if (!ctx) return;
    if (ctx.state !== 'running') ctx.resume();
    for (const t of GESTURES) window.removeEventListener(t, onGesture, true);
}
if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    for (const t of GESTURES) window.addEventListener(t, onGesture, { capture: true, passive: true });
}

// ---------------------------------------------------------------------------------------------
// WAVEFORMATEX: a struct (primary SetFormat, G.data_4a0f78 'WAVEFORMATEX' layout) or raw bytes (secondary
// DSBUFFERDESC.lpwfxFormat = the GlobalAlloc'd Uint8Array from the WAV loader). Both are accepted.
// ---------------------------------------------------------------------------------------------
function parseWaveFormat(w) {
    if (w instanceof Uint8Array || w instanceof Int8Array) {
        // SDK mmreg.h offsets: +0 wFormatTag, +2 nChannels, +4 nSamplesPerSec, +8 nAvgBytesPerSec,
        // +0xc nBlockAlign, +0xe wBitsPerSample (the WAV loader copies a 0x10-byte PCMWAVEFORMAT).
        return {
            tag: rd16u(w, 0x0), channels: rd16u(w, 0x2), rate: rd32(w, 0x4) >>> 0,
            avgBytes: rd32(w, 0x8) >>> 0, blockAlign: rd16u(w, 0xc), bits: rd16u(w, 0xe),
        };
    }
    if (w && typeof w === 'object' && !ArrayBuffer.isView(w)) {
        // 'WAVEFORMATEX' layout: field_0x0 wFormatTag, field_0x2 nChannels, field_0x4
        // nSamplesPerSec, field_0x8 nAvgBytesPerSec, field_0xc nBlockAlign, field_0xe wBitsPerSample.
        return {
            tag: w.field_0x0 & 0xffff, channels: w.field_0x2 & 0xffff, rate: w.field_0x4 >>> 0,
            avgBytes: w.field_0x8 >>> 0, blockAlign: w.field_0xc & 0xffff, bits: w.field_0xe & 0xffff,
        };
    }
    throw new Error('dsound: WAVEFORMATEX operand is neither a struct nor a byte buffer');
}

// ---------------------------------------------------------------------------------------------
// Throwing stubs for slots the game never calls.
// ---------------------------------------------------------------------------------------------
function slotStub(iface, name) {
    return function () { throw new Error('unported ' + iface + '::' + name + ' (no game call site, host-layer.md §1)'); };
}

// ---------------------------------------------------------------------------------------------
// IDirectSoundBuffer — secondary (static) buffers, used by CSoundSlot.
// ---------------------------------------------------------------------------------------------

// Byte rate of the buffer's format (frequency is never changed: SetFrequency has no call site).
function byteRate(b) {
    return b.fmt.rate * b.fmt.blockAlign;
}

// Advance the state machine to `now`: a non-looping buffer stops at startTick + (len - pos) / byteRate; at that
// moment pos resets to 0 (UNVERIFIED: real DirectSound leaves the play cursor at the end of a static buffer).
function currentPos(b, now) {
    if (!b.playing) return b.pos;
    const rate = byteRate(b);
    const align = b.fmt.blockAlign || 1;
    const elapsed = (now - b.startTick) >>> 0;
    let adv = Math.floor(elapsed * rate / 1000);
    adv -= adv % align;
    if (b.looping) {
        return b.len > 0 ? (b.pos + adv) % b.len : 0;
    }
    if (b.pos + adv >= b.len) {
        b.playing = false;                   // reached the end: stopped
        b.pos = 0;
        b.src = null;                        // the WebAudio source ended on its own
        return 0;
    }
    return b.pos + adv;
}

// Commit the current play position into b.pos and restart the timing reference at `now`.
function rebase(b, now) {
    const p = currentPos(b, now);
    b.pos = p;
    b.startTick = now;
    return p;
}

// Build (or rebuild after Unlock) the AudioBuffer from the PCM bytes: 8-bit unsigned / 16-bit signed LE.
function audioBufferFor(b, ctx) {
    if (b.abuf && !b.dirty) return b.abuf;
    const f = b.fmt;
    const ch = f.channels;
    const bps = f.bits >> 3;                  // bytes per sample
    const frames = Math.floor(b.len / (f.blockAlign || 1));
    const ab = ctx.createBuffer(ch, Math.max(frames, 1), f.rate);
    const pcm = b.pcm;
    for (let c = 0; c < ch; c++) {
        const out = ab.getChannelData(c);
        for (let i = 0; i < frames; i++) {
            const o = i * f.blockAlign + c * bps;
            if (bps === 1) {
                out[i] = (pcm[o] - 128) / 128;
            } else {
                out[i] = (((pcm[o] | (pcm[o + 1] << 8)) << 16) >> 16) / 32768;
            }
        }
    }
    b.abuf = ab;
    b.dirty = false;
    return ab;
}

function stopSource(b) {
    if (b.src) {
        b.src.stop();
        b.src.disconnect();
        b.src = null;
    }
}

// Render the state machine: start a source at b.pos when the context runs; otherwise drop.
function startSource(b) {
    stopSource(b);
    if (b.released || b.len === 0) return;
    const ctx = audioContextIfRunning();
    if (!ctx) return;
    if (!b.gain) {
        b.gain = ctx.createGain();
        b.gain.connect(masterGain);
    }
    b.gain.gain.value = dbToGain(b.volume);
    const src = ctx.createBufferSource();
    src.buffer = audioBufferFor(b, ctx);
    src.loop = b.looping;
    src.connect(b.gain);
    src.start(0, b.pos / byteRate(b));
    b.src = src;
}

// IDirectSoundBuffer::Release (0x8) — CSoundSlot.releaseSound / unloadSound.
// Stops rendering and returns 0; the object stays callable, like a dangling pointer in C.
function DSB_Release(self) {
    stopSource(self);
    self.released = true;
    return 0;
}

// IDirectSoundBuffer::GetStatus (0x24) — CSoundSlot.playSound.
function DSB_GetStatus(self, pdwStatus) {
    currentPos(self, hostTickMs());
    pdwStatus.set(self.playing ? (DSBSTATUS_PLAYING | (self.looping ? DSBSTATUS_LOOPING : 0)) : 0);
    return DS_OK;
}

// IDirectSoundBuffer::Lock (0x2c) — CSoundSlot.loadSound / restoreSoundBuffer:
// Lock(buf, 0, n, &p1, &b1, 0, 0, 0). p1 receives a byte view of the buffer memory which the game fills
// with memcpy and passes back to Unlock.
function DSB_Lock(self, dwWriteCursor, dwWriteBytes, ppvAudioPtr1, pdwAudioBytes1, ppvAudioPtr2, pdwAudioBytes2, dwFlags) {
    // UNVERIFIED: DSBLOCK_FROMWRITECURSOR / DSBLOCK_ENTIREBUFFER have no call site (every site passes 0).
    if (dwFlags !== 0) throw new Error('dsound Lock: flags 0x' + (dwFlags >>> 0).toString(16) + ' not used by the game');
    const off = dwWriteCursor >>> 0;
    const n = dwWriteBytes >>> 0;
    if (off >= self.len || n > self.len) return DSERR_INVALIDPARAM;   // dsound.h Lock: region outside the buffer
    const first = Math.min(n, self.len - off);
    ppvAudioPtr1.set(self.pcm.subarray(off, off + first));
    pdwAudioBytes1.set(first);
    if (ppvAudioPtr2 !== 0) {                 // wrap-around part (SDK semantics; NULL at every game site)
        ppvAudioPtr2.set(n > first ? self.pcm.subarray(0, n - first) : 0);
        if (pdwAudioBytes2 !== 0) pdwAudioBytes2.set(n - first);
    }
    self.dirty = true;
    return DS_OK;
}

// IDirectSoundBuffer::Unlock (0x4c) — CSoundSlot.loadSound / restoreSoundBuffer: Unlock(buf, p1, n, 0, 0).
// The PCM view aliases self.pcm, so the data is already in place; the AudioBuffer is rebuilt at the next Play.
function DSB_Unlock(self, pvAudioPtr1, dwAudioBytes1, pvAudioPtr2, dwAudioBytes2) {
    self.dirty = true;
    return DS_OK;
}

// IDirectSoundBuffer::Play (0x30) — CSoundSlot.playSound: Play(buf, 0, 0, flags).
// Starts from the current pos; looping = flags & DSBPLAY_LOOPING.
function DSB_Play(self, dwReserved1, dwPriority, dwFlags) {
    const now = hostTickMs();
    rebase(self, now);                        // a playing buffer keeps its cursor (SDK); a stopped one has pos
    self.looping = (dwFlags & DSBPLAY_LOOPING) !== 0;
    self.playing = true;
    self.startTick = now;
    startSource(self);
    return DS_OK;
}

// IDirectSoundBuffer::SetCurrentPosition (0x34) — CSoundSlot.setPlayPosition (called with 0 from playSound).
// pos = p (if playing: restart at p).
function DSB_SetCurrentPosition(self, dwNewPosition) {
    const now = hostTickMs();
    currentPos(self, now);
    self.pos = dwNewPosition >>> 0;
    if (self.playing) {
        self.startTick = now;
        startSource(self);
    }
    return DS_OK;
}

// IDirectSoundBuffer::SetVolume (0x3c) — CSoundSlot.setVolumeLevel (table 0x476904: -10000..-250, or 0).
// gain = 10^(v/2000).
function DSB_SetVolume(self, lVolume) {
    self.volume = lVolume | 0;
    if (self.gain) self.gain.gain.value = dbToGain(self.volume);
    return DS_OK;
}

// IDirectSoundBuffer::Stop (0x48) — CSoundSlot.stopSound. pos = current play position (cursor kept).
function DSB_Stop(self) {
    const now = hostTickMs();
    if (self.playing) {
        self.pos = currentPos(self, now);
        self.playing = false;
    }
    stopSource(self);
    return DS_OK;
}

// IDirectSoundBuffer::Restore (0x50) — CSoundSlot.restoreSoundBuffer. Buffers are never lost; return 0.
function DSB_Restore(self) {
    return DS_OK;
}

// IDirectSoundBuffer / IDirectSound method order (DirectX SDK dsound.h).
const DSBUFFER_SLOTS = [
    'QueryInterface', 'AddRef', 'Release', 'GetCaps', 'GetCurrentPosition', 'GetFormat', 'GetVolume', 'GetPan',
    'GetFrequency', 'GetStatus', 'Initialize', 'Lock', 'Play', 'SetCurrentPosition', 'SetFormat', 'SetVolume',
    'SetPan', 'SetFrequency', 'Stop', 'Unlock', 'Restore',
];
const DSOUND_SLOTS = [
    'QueryInterface', 'AddRef', 'Release', 'CreateSoundBuffer', 'GetCaps', 'DuplicateSoundBuffer',
    'SetCooperativeLevel', 'Compact', 'GetSpeakerConfig', 'SetSpeakerConfig', 'Initialize',
];

const VT_DSBUFFER_SECONDARY = Object.freeze({
    0x0: slotStub('IDirectSoundBuffer', 'QueryInterface'),
    0x4: slotStub('IDirectSoundBuffer', 'AddRef'),
    0x8: DSB_Release,
    0xc: slotStub('IDirectSoundBuffer', 'GetCaps'),
    0x10: slotStub('IDirectSoundBuffer', 'GetCurrentPosition'),   // only called from dead code (CDSoundStream)
    0x14: slotStub('IDirectSoundBuffer', 'GetFormat'),
    0x18: slotStub('IDirectSoundBuffer', 'GetVolume'),
    0x1c: slotStub('IDirectSoundBuffer', 'GetPan'),
    0x20: slotStub('IDirectSoundBuffer', 'GetFrequency'),
    0x24: DSB_GetStatus,
    0x28: slotStub('IDirectSoundBuffer', 'Initialize'),
    0x2c: DSB_Lock,
    0x30: DSB_Play,
    0x34: DSB_SetCurrentPosition,
    0x38: slotStub('IDirectSoundBuffer', 'SetFormat(secondary)'), // only called on the primary buffer
    0x3c: DSB_SetVolume,
    0x40: slotStub('IDirectSoundBuffer', 'SetPan'),
    0x44: slotStub('IDirectSoundBuffer', 'SetFrequency'),
    0x48: DSB_Stop,
    0x4c: DSB_Unlock,
    0x50: DSB_Restore,
});

// ---------------------------------------------------------------------------------------------
// IDirectSoundBuffer — primary buffer (CApp.initDirectSound): SetFormat / SetVolume / Release only.
// ---------------------------------------------------------------------------------------------

// IDirectSoundBuffer::SetFormat (0x38) — CApp.initDirectSound with the WAVEFORMATEX struct G.data_4a0f78
// (PCM, 2 ch, 22050 Hz, 16 bit). Only stored (the mixer rate is the AudioContext's); returns 0.
function DSP_SetFormat(self, pcfxFormat) {
    self.fmt = parseWaveFormat(pcfxFormat);
    return DS_OK;
}

// IDirectSoundBuffer::SetVolume (0x3c) on the primary — CApp.initDirectSound (SetVolume(0)). Master gain.
function DSP_SetVolume(self, lVolume) {
    masterVolume = lVolume | 0;
    if (masterGain) masterGain.gain.value = dbToGain(masterVolume);
    return DS_OK;
}

// IDirectSoundBuffer::Release (0x8) on the primary — no game call site.
function DSP_Release(self) {
    return 0;
}

const VT_DSBUFFER_PRIMARY = Object.freeze({
    0x0: slotStub('IDirectSoundBuffer(primary)', 'QueryInterface'),
    0x4: slotStub('IDirectSoundBuffer(primary)', 'AddRef'),
    0x8: DSP_Release,
    0xc: slotStub('IDirectSoundBuffer(primary)', 'GetCaps'),
    0x10: slotStub('IDirectSoundBuffer(primary)', 'GetCurrentPosition'),
    0x14: slotStub('IDirectSoundBuffer(primary)', 'GetFormat'),
    0x18: slotStub('IDirectSoundBuffer(primary)', 'GetVolume'),
    0x1c: slotStub('IDirectSoundBuffer(primary)', 'GetPan'),
    0x20: slotStub('IDirectSoundBuffer(primary)', 'GetFrequency'),
    0x24: slotStub('IDirectSoundBuffer(primary)', 'GetStatus'),
    0x28: slotStub('IDirectSoundBuffer(primary)', 'Initialize'),
    0x2c: slotStub('IDirectSoundBuffer(primary)', 'Lock'),
    0x30: slotStub('IDirectSoundBuffer(primary)', 'Play'),
    0x34: slotStub('IDirectSoundBuffer(primary)', 'SetCurrentPosition'),
    0x38: DSP_SetFormat,
    0x3c: DSP_SetVolume,
    0x40: slotStub('IDirectSoundBuffer(primary)', 'SetPan'),
    0x44: slotStub('IDirectSoundBuffer(primary)', 'SetFrequency'),
    0x48: slotStub('IDirectSoundBuffer(primary)', 'Stop'),
    0x4c: slotStub('IDirectSoundBuffer(primary)', 'Unlock'),
    0x50: slotStub('IDirectSoundBuffer(primary)', 'Restore'),
});

// ---------------------------------------------------------------------------------------------
// IDirectSound
// ---------------------------------------------------------------------------------------------

// IDirectSound::Release (0x8) — CApp.destroyApp / releaseDirectSound (which returns the result).
// UNVERIFIED: the real Release returns the new reference count; 0 (= last reference) is returned.
// The game holds the only reference, so this is the final Release. DirectSound SDK: the final Release of the
// IDirectSound object also releases every buffer created through it, so playing buffers fall silent. This matters
// before Final.avi plays: no Stop is issued to the slots there, so anything still playing must stop with the
// device. The buffers are stopped and marked released (no rendering).
// UNVERIFIED: in C, any later call on such a buffer is a use of freed memory; here the host object stays callable
// and silent, and its state machine reports "not playing".
function DS_Release(self) {
    self.released = true;
    for (const b of self.buffers) {
        stopSource(b);
        b.playing = false;
        b.released = true;
    }
    self.buffers.length = 0;
    return 0;
}

// IDirectSound::CreateSoundBuffer (0xc) — CApp.initDirectSound (primary: DSBUFFERDESC G.data_4a0f90, flags 1) and
// CSoundSlot.loadSound (secondary: zeroInit 'DSBUFFERDESC', flags 0xe2, lpwfxFormat = Uint8Array).
// DSBUFFERDESC layout: field_0x0 dwSize, field_0x4 dwFlags, field_0x8 dwBufferBytes, field_0xc dwReserved,
// field_0x10 lpwfxFormat. The out-param is a ref.
function DS_CreateSoundBuffer(self, lpcDSBufferDesc, lplpDirectSoundBuffer, pUnkOuter) {
    const desc = lpcDSBufferDesc;
    const flags = desc.field_0x4 >>> 0;
    if (flags & DSBCAPS_PRIMARYBUFFER) {
        lplpDirectSoundBuffer.set(comObject(VT_DSBUFFER_PRIMARY, DSBUFFER_SLOTS, { primary: true, fmt: null }));
        return DS_OK;
    }
    const lpwfx = desc.field_0x10;
    if (lpwfx === 0) return DSERR_INVALIDPARAM;     // dsound.h: a secondary buffer needs a format
    const fmt = parseWaveFormat(lpwfx);
    // UNVERIFIED: non-PCM formats (DSERR_BADFORMAT in DirectSound 5) do not occur — all 161 Sound\*.wav files of
    // the game are PCM 8/16-bit, 1/2 ch, 22050 Hz; any other format is not modelled.
    if (fmt.tag !== WAVE_FORMAT_PCM || (fmt.bits !== 8 && fmt.bits !== 16) || fmt.blockAlign === 0) {
        throw new Error('dsound CreateSoundBuffer: wave format not modelled (tag ' + fmt.tag + ', ' + fmt.bits + ' bit)');
    }
    const len = desc.field_0x8 >>> 0;               // dwBufferBytes (= wave data size)
    if (len < 4 || len > 0x0fffffff) return DSERR_INVALIDPARAM;   // dsound.h DSBSIZE_MIN 4 / DSBSIZE_MAX 0x0FFFFFFF
    const buf = comObject(VT_DSBUFFER_SECONDARY, DSBUFFER_SLOTS, {
        primary: false,
        flags,                                      // 0xe2 STATIC|CTRLFREQUENCY|CTRLPAN|CTRLVOLUME
        fmt,
        len,
        pcm: new Uint8Array(len),                   // buffer memory (Lock hands out subarray views of it)
        pos: 0,                                     // play cursor (bytes)
        playing: false,
        looping: false,
        volume: 0,                                  // DSBVOLUME_MAX (DirectSound default)
        startTick: 0,                               // hostTickMs() when pos was last committed while playing
        released: false,
        // WebAudio rendering state (null until the context runs)
        abuf: null, dirty: true, gain: null, src: null,
    });
    self.buffers.push(buf);                         // released with the IDirectSound object (DS_Release)
    lplpDirectSoundBuffer.set(buf);
    return DS_OK;
}

// IDirectSound::SetCooperativeLevel (0x18) — CApp.initDirectSound: SetCooperativeLevel(ds, hwnd, 2 = DSSCL_PRIORITY).
function DS_SetCooperativeLevel(self, hwnd, dwLevel) {
    self.hwnd = hwnd;
    self.level = dwLevel;
    return DS_OK;
}

const VT_DIRECTSOUND = Object.freeze({
    0x0: slotStub('IDirectSound', 'QueryInterface'),
    0x4: slotStub('IDirectSound', 'AddRef'),
    0x8: DS_Release,
    0xc: DS_CreateSoundBuffer,
    0x10: slotStub('IDirectSound', 'GetCaps'),
    0x14: slotStub('IDirectSound', 'DuplicateSoundBuffer'),
    0x18: DS_SetCooperativeLevel,
    0x1c: slotStub('IDirectSound', 'Compact'),
    0x20: slotStub('IDirectSound', 'GetSpeakerConfig'),
    0x24: slotStub('IDirectSound', 'SetSpeakerConfig'),
    0x28: slotStub('IDirectSound', 'Initialize'),
});

// ---------------------------------------------------------------------------------------------
// Win32 imports
// ---------------------------------------------------------------------------------------------

// DirectSoundCreate — called once by CApp.initDirectSound: DirectSoundCreate(0, ref(app, 'field_0xe4'), 0).
// Creates the IDirectSound host object. No WebAudio call happens here (the context is created by the first gesture).
export function DirectSoundCreate(lpGuid, lplpDS, pUnkOuter) {
    lplpDS.set(comObject(VT_DIRECTSOUND, DSOUND_SLOTS, { hwnd: 0, level: 0, released: false, buffers: [] }));
    return DS_OK;
}

// Beep — called by CGameList (Beep(0x3e8, 0xfa)) and CLobbyPlayerList (Beep(1500, 250)). Plays an asynchronous
// square-wave WebAudio tone and returns TRUE immediately (UNVERIFIED: NT plays a synchronous PC-speaker tone).
// Silent until the AudioContext runs.
export function Beep(dwFreq, dwDuration) {
    const ctx = audioContextIfRunning();
    if (ctx) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'square';
        osc.frequency.value = dwFreq >>> 0;
        // UNVERIFIED: the PC-speaker loudness has no equivalent; 0.25 linear gain is a placeholder level.
        g.gain.value = 0.25;
        osc.connect(g);
        g.connect(ctx.destination);
        const t0 = ctx.currentTime;
        osc.start(t0);
        osc.stop(t0 + (dwDuration >>> 0) / 1000);
    }
    return 1;                                       // TRUE
}
