// CSoundSlot.js — CSoundSlot (non-polymorphic, size 0x108; Audio.md §5). 205 (0xcd) of them are embedded
// in CApp+0xe8 (CApp.md; vector ctor sub_46b8e8 @0x41935d, vector dtor sub_46b7c4 @0x41ee29).
// Strict port of: sub_408550, sub_408570, sub_4085b3, sub_4085f6, sub_408780, sub_408810, sub_408980,
// sub_4089a0, sub_408a40, sub_41ee10, sub_41ee40.
//
// Fields: wavePath (+0x0) (+0x0, i8[0x100] wave path, C string),
// waveFormat (+0x100) (+0x100, ptr → WAVEFORMATEX HGLOBAL block from sub_439fa0), soundBuffer (+0x104) (+0x104, ptr →
// IDirectSoundBuffer COM host object).
//
// Representations used in this file:
//  - `this` used as a char* (sprintf destination @0x40861f, filename arg of sub_439fa0 @0x40863b/@0x40886f)
//    is the slot object itself (§12b: a pointer to offset 0 of a struct is the object itself; it resolves
//    to the char[] member wavePath (+0x0)).
//  - `&this->waveFormat (+0x100)` / `&this->soundBuffer (+0x104)` out-params are `ref(this, 'waveFormat (+0x100)'/'soundBuffer (+0x104)')`
//    (§4, Audio.md §5 "Pointer-to-field uses").
//  - Stack-local DWORD out-params ([ebp-N]) are `localRef(0)`.
//  - The stack-local DSBUFFERDESC ([ebp-0x1c], 0x14 bytes) is `zeroInit({}, 'DSBUFFERDESC')`
//    (_layouts.json "DSBUFFERDESC": dwSize +0x0, dwFlags +0x4, dwBufferBytes +0x8, dwReserved +0xc,
//    lpwfxFormat +0x10), then memset by the original exactly as written.
//  - COM slot names (DirectX 5 SDK order). IDirectSound: +0xc CreateSoundBuffer. IDirectSoundBuffer:
//    +0x8 Release, +0x24 GetStatus, +0x2c Lock, +0x30 Play, +0x34 SetCurrentPosition, +0x3c SetVolume,
//    +0x48 Stop, +0x4c Unlock, +0x50 Restore.
// <imports>
import { ro_u32 } from "../runtime/image.js";
import { initLayout, zeroInit } from "../runtime/layouts.js";
import { localRef, rd16u, ref, wr16 } from "../runtime/mem.js";
import { GlobalAlloc, GlobalFree, mmioAscend, mmioClose, mmioDescend, mmioOpenA, mmioRead } from "../runtime/win32.js";
import { crtOperatorDelete, crtVecDtor, memmove, memset, sprintf } from "./crt.js";
import { waveStartDataRead } from "./free_433b20.js";
import { waveReadFile } from "./free_4399f3.js";
// </imports>

// CSoundSlot has no vtable; its member functions are methods of this class (create one with new CSoundSlot()).
export class CSoundSlot {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }


    // Original: sub_408550 at 0x408550
    // CSoundSlot ctor (vector-ctor callback, pushed @0x419347). ecx = this, plain `ret`. Returns this.
    /** Constructor: clears the wave path and nulls the format block and sound buffer; returns this. */
    initSoundSlot(): any {
        this.wavePath[0] = 0;
        this.waveFormat = 0;
        this.soundBuffer = 0;
        return this;
    }

    // Original: sub_408570 at 0x408570
    // Release: Stop, Release the buffer, free the format block. Byte-identical body to sub_4085b3
    // (Audio.md §5). ecx = this, plain `ret`.
    /** Stops and releases the DirectSound buffer and frees the WAVEFORMATEX block. */
    releaseSound(): any {
        this.stopSound();
        let result: any = this.soundBuffer;
        if (result) {
            result.release();
        }
        result = 0;
        this.soundBuffer = result;
        const formatPtr = this.waveFormat;
        if (formatPtr) {
            result = GlobalFree(formatPtr);
            this.waveFormat = 0;
        }
        return result;
    }

    // Original: sub_4085b3 at 0x4085b3
    // Second copy of the Release body (Audio.md §5). ecx = this, plain `ret`.
    /** Duplicate of releaseSound: stops/releases the buffer and frees the format block. */
    unloadSound(): any {
        this.stopSound();
        let result: any = this.soundBuffer;
        if (result) {
            result.release();
        }
        result = 0;
        this.soundBuffer = result;
        const formatPtr = this.waveFormat;
        if (formatPtr) {
            result = GlobalFree(formatPtr);
            this.waveFormat = 0;
        }
        return result;
    }

    // Original: sub_4085f6 at 0x4085f6
    // Load(name, IDirectSound*). ecx = this, s0 = name (char*), s1 = IDirectSound*; `ret 8`.
    // Returns 0 on success, 1..5 on error (Audio.md §5 notes).
    /** Loads Sound\<name> wave into a new DirectSound buffer; returns 0 or error code 1..5. */
    loadSound(fileName: any, directSound: any): any {
        if (fileName === 0 || directSound === 0) {
            return 1;
        }
        // add esp,0xc.
        sprintf(this.wavePath, 0x4768f8, fileName);
        const waveData = localRef(0);              // [ebp-0x2c] wave data HGLOBAL (out, s4 of sub_439fa0)
        const unusedArg = localRef(0);              // [ebp-0x20] s2 of sub_439fa0: forwarded @0x43a0db to sub_439cc0, which only takes its slot address (lea [ebp+0x18] @0x439d6d); the pointee is never accessed
        const dataSize = localRef(0);              // [ebp-0x24] data size (out, s1 of sub_439fa0)
        let result: any = this.loadWaveFile(dataSize, unusedArg, ref(this, 'field_0x100'), waveData);
        if (result !== 0) {
            return 2;
        }
        const bufBytes = localRef(dataSize.get());
        const desc = zeroInit({}, 'DSBUFFERDESC'); // [ebp-0x1c] stack DSBUFFERDESC (0x14 bytes)
        memset(desc, 0, 0x14);               // memset(&desc, 0, 0x14)
        desc.field_0x0 = 0x14;
        desc.field_0x4 = 0xe2;
        desc.field_0x8 = bufBytes.get() >>> 0;
        desc.field_0x10 = this.waveFormat;
        const bufferSlot = ref(this, 'field_0x104');
        result = directSound.createSoundBuffer(desc, bufferSlot, 0);
        if (result !== 0) {
            GlobalFree(this.waveFormat);
            this.waveFormat = 0;
            GlobalFree(waveData.get());
            return 3;
        }
        const lockedPtr = localRef(0);               // [ebp-0x8] locked audio pointer 1 (out of Lock)
        let buf: any = bufferSlot.get();
        result = buf.lock(0, bufBytes.get(), lockedPtr, bufBytes, 0, 0, 0);
        if (result !== 0) {
            GlobalFree(this.waveFormat);
            this.waveFormat = 0;
            GlobalFree(waveData.get());
            return 4;
        }
        memmove(lockedPtr.get(), waveData.get(), bufBytes.get()); // memcpy([ebp-0x8], [ebp-0x2c], [ebp-0x28])
        GlobalFree(waveData.get());
        buf = bufferSlot.get();
        result = buf.unlock(lockedPtr.get(), bufBytes.get(), 0, 0);
        if (result !== 0) {
            GlobalFree(this.waveFormat);
            this.waveFormat = 0;
            return 5;
        }
        return 0;
    }

    // Original: sub_408780 at 0x408780
    // Play(loop). ecx = this, s0 = loop flag; `ret 4`. Returns 0 only for DSERR_BUFFERLOST (0x88780096),
    // otherwise 1 (Audio.md §5 notes; PseudoC's `arg2 @ eax` is the frame-slot push @0x408783).
    /** Rewinds if playing, then plays the buffer (looping optional); returns 0 only on buffer lost. */
    playSound(loop: any): any {
        // reserves [ebp-0x4]; its initial value is the caller's stale eax. It is only read
        // (0x4087a2) after GetStatus returned 0, i.e. after GetStatus wrote it, so the initial value never matters.
        const status = localRef(0);               // [ebp-0x4] DWORD status (out of GetStatus)
        const buffer = this.soundBuffer;
        let hr: any;
        if (buffer === 0) {
            return 1;
        }
        hr = buffer.getStatus(status);
        if (hr === 0) {
            if ((status.get() & 0x1) !== 0) {
                this.stopSound();
                this.setPlayPosition(0);
            }
            if (loop !== 0) {
                const loopBuffer = this.soundBuffer;
                hr = loopBuffer.play(0, 0, 1);
            } else {
                const onceBuffer = this.soundBuffer;
                hr = onceBuffer.play(0, 0, 0);
            }
            if (hr === 0) {
                return 1;
            }
        }
        if ((hr >>> 0) !== 0x88780096) {
            return 1;
        }
        return 0;
    }

    // Original: sub_408980 at 0x408980
    // SetCurrentPosition(pos). ecx = this, s0 = position; `ret 4`. eax = 0 (no buffer) or the HRESULT.
    /** Sets the buffer's current play position; returns the HRESULT or 0 when no buffer. */
    setPlayPosition(position: any): any {
        let result: any = this.soundBuffer;
        if (result) {
            result = result.setCurrentPosition(position);
        }
        return result;
    }

    // Original: sub_4089a0 at 0x4089a0
    // SetVolume(level). ecx = this, s0 = level 0..14; `ret 4`. Jump table at 0x476904 (15 dwords,
    // reko Capone_CRT_XIA_0000.asm l.910..924: 0x4089c5, 0x4089cc, ..., 0x408a27); any other level (unsigned > 0xe) → 0.
    /** Maps volume level 0..14 to a DirectSound attenuation and applies it to the buffer. */
    setVolumeLevel(level: any): any {
        let volume: any = 0;
        if (this.soundBuffer === volume) {
            return; // eax not set: original returns caller's stale eax
        }
        if (!((level >>> 0) > 0xe)) {
            switch (ro_u32(0x476904 + Math.imul(level, 4))) {
                case 0x4089c5: volume = 0xffffd8f0 | 0; break;
                case 0x4089cc: volume = 0xffffdae4 | 0; break;
                case 0x4089d3: volume = 0xffffdcd8 | 0; break;
                case 0x4089da: volume = 0xffffdecc | 0; break;
                case 0x4089e1: volume = 0xffffe0c0 | 0; break;
                case 0x4089e8: volume = 0xffffe4a8 | 0; break;
                case 0x4089ef: volume = 0xffffe890 | 0; break;
                case 0x4089f6: volume = 0xffffec78 | 0; break;
                case 0x4089fd: volume = 0xfffff060 | 0; break;
                case 0x408a04: volume = 0xfffff448 | 0; break;
                case 0x408a0b: volume = 0xfffff830 | 0; break;
                case 0x408a12: volume = 0xfffffa24 | 0; break;
                case 0x408a19: volume = 0xfffffc18 | 0; break;
                case 0x408a20: volume = 0xfffffe0c | 0; break;
                case 0x408a27: volume = 0xffffff06 | 0; break;
                // Unreachable: the image table 0x476904..0x47693f (Capone.EXE bytes) holds exactly the 15 targets above and is
                // never written (its only reference in the image is this jmp operand @0x4089be; index > 0xe is excluded above).
                default: throw new Error('sub_4089a0: unreachable jump-table target');
            }
        }
        const buffer = this.soundBuffer;
        buffer.setVolume(volume);
        // UNVERIFIED: on this path the original's eax is SetVolume's HRESULT; _abi.json says returns "none".
        return; // eax not set: original returns caller's stale eax
    }

    // Original: sub_408a40 at 0x408a40
    // Stop. ecx = this, plain `ret`. eax = 0 (no buffer) or the HRESULT.
    /** Stops the sound buffer if present; returns the HRESULT or 0. */
    stopSound(): any {
        let result: any = this.soundBuffer;
        if (result) {
            result = result.stop();
        }
        return result;
    }

    // Original: sub_41ee40 at 0x41ee40
    // CSoundSlot scalar-deleting dtor (vector-dtor callback, pushed @0x41ee17). ecx = this, s0 = flags; `ret 4`.
    /** Scalar-deleting destructor: releases the sound and frees memory when flag bit 0 is set. */
    destroySoundSlot(deleteFlags: any): any {
        this.releaseSound();
        if ((deleteFlags & 0x1) !== 0) {
            crtOperatorDelete(this);
        }
        return this;
    }

    // Original: sub_439830 at 0x439830
    // cdecl (plain ret): s0 = file name, s1 = HMMIO* (ref, out), s2 = WAVEFORMATEX** (ref, out), s3 = MMCKINFO* (RIFF
    // parent chunk, filled by mmioDescend). WaveOpenFile: opens the file, checks RIFF/WAVE, reads the 'fmt ' chunk
    // into a GlobalAlloc'd WAVEFORMATEX (cbExtra + 0x12 bytes) and ascends out of it.
    // Returns 0 on success, an MMIO error, or 0xe100 (open failed) / 0xe101 (bad format) / 0xe102 (short read) /
    // 0xe000 (alloc failed). On failure the block is freed and *s2 = 0, the file closed and *s1 = 0.
    /** Opens a RIFF/WAVE file and reads its 'fmt ' chunk into a new WAVEFORMATEX; returns error code. */
    openWaveFile(outMmio: any, outWaveFormat: any, riffChunk: any): any {
        const fmtChunk = zeroInit({}, 'MMCKINFO');            // [ebp-0x28] ckIn MMCKINFO (0x14 bytes, -0x28..-0x15)
        const pcmFormat = new Uint8Array(0x10);                // [ebp-0x14] PCMWAVEFORMAT (0x10 bytes, filled by mmioRead)
        const extraSize = new Uint8Array(2);                    // [ebp-0x4] word cbExtraAlloc (filled by mmioRead @0x43998d)
        outWaveFormat.set(0);
        let hmmio: any = mmioOpenA(this, 0, 0x10000);
        let result: any;
        // `fail` selects the 0x43985a error tail; otherwise control reaches 0x43987c directly.
        let fail: any = true;
        if (hmmio === 0) {
            result = 0xe100;
        } else {
            result = mmioDescend(hmmio, riffChunk, 0, 0);
            if (result === 0) {
                if ((riffChunk.field_0x0 >>> 0) !== 0x46464952 || (riffChunk.field_0x8 >>> 0) !== 0x45564157) {
                    result = 0xe101;
                } else {
                    fmtChunk.field_0x0 = 0x20746d66;
                    result = mmioDescend(hmmio, fmtChunk, riffChunk, 0x10);
                    if (result === 0) {
                        if ((fmtChunk.field_0x4 >>> 0) < 0x10) {
                            result = 0xe101;
                        } else {
                            let value: any = mmioRead(hmmio, pcmFormat, 0x10);
                            let haveExtra: any = false;
                            if (value !== 0x10) {
                                result = 0xe102;
                            } else if (rd16u(pcmFormat, 0) !== 0x1) {
                                value = mmioRead(hmmio, extraSize, 2);
                                if (value === 0x2) {
                                    haveExtra = true;
                                } else {
                                    result = 0xe102;
                                }
                            } else {
                                wr16(extraSize, 0, 0);
                                haveExtra = true;
                            }
                            if (haveExtra) {
                                // GlobalAlloc host shim (src/host/kernel32.js): GMEM_FIXED (uFlags 0) returns a raw byte
                                // buffer (Uint8Array, §12c), accessed by byte offset by the WAVEFORMATEX readers. On the success
                                // path every byte is written (memmove 0x10 @0x439923, cbSize @0x43992e, mmioRead of the cbSize
                                // extra bytes @0x439948, checked at 0x43994e), so the zero fill is never observed.
                                value = GlobalAlloc(0, (rd16u(extraSize, 0) + 0x12) | 0);
                                outWaveFormat.set(value);
                                if (!value) {
                                    result = 0xe000;
                                } else {
                                    memmove(value, pcmFormat, 0x10);
                                    wr16(outWaveFormat.get(), 0x10, rd16u(extraSize, 0));
                                    let ok: any = true;
                                    if (rd16u(extraSize, 0) !== 0) {
                                        value = mmioRead(hmmio, outWaveFormat.get().subarray(0x12), rd16u(extraSize, 0));
                                        if (value !== rd16u(extraSize, 0)) {
                                            result = 0xe101;
                                            ok = false;
                                        }
                                    }
                                    if (ok) {
                                        result = mmioAscend(hmmio, fmtChunk, 0);
                                        if (result === 0) {
                                            fail = false;
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
        if (fail) {
            const waveFormat = outWaveFormat.get();
            if (waveFormat) {
                GlobalFree(waveFormat);
                outWaveFormat.set(0);
            }
            if (hmmio) {
                mmioClose(hmmio, 0);
                hmmio = 0;
            }
        }
        outMmio.set(hmmio);
        return result;
    }

    // Original: sub_439fa0 at 0x439fa0
    // cdecl (plain ret): s0 = file name, s1 = UINT* cbSize (ref, out), s2 = not read (callers pass a ref, CSoundSlot.js),
    // s3 = WAVEFORMATEX** (ref, out), s4 = BYTE** (ref, out; GlobalAlloc'd wave data). WaveLoadFile: opens the file
    // (sub_439830), descends into 'data' (sub_4399b0), allocates cksize bytes and reads them (sub_4399f3).
    // Returns 0, or an error code; on error both out blocks are freed and cleared. The file is always closed.
    /** Loads a whole WAVE file: format block plus allocated sample data; returns 0 or error code. */
    loadWaveFile(outDataSize: any, unused1: any, outWaveFormat: any, outWaveData: any): any {
        const hmmio = localRef(0);                         // [ebp-0x34] HMMIO (set by sub_439830 in every path)
        const riffChunk = zeroInit({}, 'MMCKINFO');            // [ebp-0x30] ckInRiff (0x14 bytes, -0x30..-0x1d)
        const dataChunk = zeroInit({}, 'MMCKINFO');            // [ebp-0x1c] ckIn (0x14 bytes, -0x1c..-0x9)
        const bytesRead = localRef(0);                          // [ebp-0x4] cbActualRead (out of sub_4399f3)
        let result: any;                                          // [ebp-0x8] result
        outWaveData.set(0);
        outWaveFormat.set(0);
        outDataSize.set(0);
        let failed: any = true;
        err: {
            let value: any = this.openWaveFile(hmmio, outWaveFormat, riffChunk);
            result = value;
            if (value !== 0) break err;                       // 0x439fce test eax, eax; 0x439fd3: je 0x43a016 (else 0x439fd5)
            value = waveStartDataRead(hmmio, dataChunk, riffChunk);
            result = value;
            if (value !== 0) break err;
            value = GlobalAlloc(0, dataChunk.field_0x4);
            outWaveData.set(value);
            if (!value) {
                result = 0xe000;
                break err;
            }
            value = waveReadFile(hmmio.get(), dataChunk.field_0x4, value, dataChunk, bytesRead);
            result = value;
            if (value !== 0) break err;
            outDataSize.set(bytesRead.get());
            failed = false;
        }
        if (failed) {
            const waveData = outWaveData.get();
            if (waveData) {
                GlobalFree(waveData);
                outWaveData.set(0);
            }
            const value = outWaveFormat.get();
            if (value) {
                GlobalFree(value);
                outWaveFormat.set(0);
            }
        }
        if (hmmio.get() !== 0) {
            mmioClose(hmmio.get(), 0);
        }
        return result;
    }

    // Original: sub_408810 at 0x408810
    // Restore/reload(IDirectSound*). ecx = this, s0 = IDirectSound* (only tested for 0); `ret 4`.
    // Returns 1 when s0 == 0, 0 on success or when path/buffer is missing, 2..5 on error (Audio.md §5 notes).
    /** Reloads the wave file and refills the restored DirectSound buffer; returns 0 or an error code. */
    restoreSoundBuffer(directSound: any): any {
        if (directSound === 0) {
            return 1;
        }
        if (this.wavePath[0] === 0) {
            return 0;
        }
        if (this.soundBuffer === 0) {
            return 0;
        }
        let result: any = this.waveFormat;
        if (result) {
            GlobalFree(result);
            this.waveFormat = 0;
        }
        const waveData = localRef(0);              // [ebp-0x1c] wave data HGLOBAL (out, s4 of sub_439fa0)
        const unusedArg = localRef(0);              // [ebp-0x10] s2 of sub_439fa0: forwarded @0x43a0db to sub_439cc0, which only takes its slot address (lea [ebp+0x18] @0x439d6d); the pointee is never accessed
        const dataSize = localRef(0);              // [ebp-0x18] data size (out, s1 of sub_439fa0)
        result = this.loadWaveFile(dataSize, unusedArg, ref(this, 'field_0x100'), waveData);
        if (result !== 0) {
            return 2;
        }
        const bufBytes = localRef(dataSize.get());
        const bufferSlot = ref(this, 'field_0x104');
        let buf: any = bufferSlot.get();
        result = buf.restore();
        if (result !== 0) {
            GlobalFree(this.waveFormat);
            this.waveFormat = 0;
            GlobalFree(waveData.get());
            return 3;
        }
        const lockedPtr = localRef(0);               // [ebp-0xc] locked audio pointer 1 (out of Lock)
        buf = bufferSlot.get();
        result = buf.lock(0, bufBytes.get(), lockedPtr, bufBytes, 0, 0, 0);
        if (result !== 0) {
            GlobalFree(this.waveFormat);
            this.waveFormat = 0;
            GlobalFree(waveData.get());
            return 4;
        }

        memmove(lockedPtr.get(), waveData.get(), bufBytes.get()); // memcpy([ebp-0xc], [ebp-0x1c], [ebp-0x14])
        GlobalFree(waveData.get());
        buf = bufferSlot.get();
        result = buf.unlock(lockedPtr.get(), bufBytes.get(), 0, 0);
        if (result !== 0) {
            GlobalFree(this.waveFormat);
            this.waveFormat = 0;
            return 5;
        }
        return 0;
    }
}

// Original: sub_41ee10 at 0x41ee10
// CSoundSlot[0xcd] array destructor (called from sub_4194f5 @0x41988e with ecx = &CApp+0xe8).
/** Destroys the application's 0xcd sound slots. */
export function destroySoundSlotArray(slots: any) {
    crtVecDtor(slots, 0x108, 0xcd, 0x41ee40);
    return; // eax not set: original returns caller's stale eax
}

