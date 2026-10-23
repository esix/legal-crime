// One loaded sound effect: a wave file (wavePath, waveFormat) loaded into a DirectSound buffer (soundBuffer).
// The application holds an array of 205 (0xcd) of them. Also contains the WAVE file readers.
// Where the original passes the slot itself as a file name (openWaveFile's mmioOpenA), it stands for wavePath,
// which sits at offset 0.
// Original: size 0x108, no vtable.
// <imports>
import { initLayout, zeroInit } from "../runtime/layouts.js";
import { localRef, rd16u, ref, wr16 } from "../runtime/mem.js";
import { GlobalAlloc, GlobalFree, mmioAscend, mmioClose, mmioDescend, mmioOpenA, mmioRead } from "../runtime/win32.js";
import { crtOperatorDelete, crtVecDtor, memmove, memset, sprintf } from "./crt.js";
import { waveReadFile, waveStartDataRead } from "./wave.js";
// </imports>
import type { Ref } from "../runtime/types.ts";

// Jump table of setVolumeLevel's switch (code addresses of the case blocks), indexed by level 0..14.
const VOLUME_JUMP_TABLE = [
    0x4089c5, 0x4089cc, 0x4089d3, 0x4089da, 0x4089e1, 0x4089e8, 0x4089ef, 0x4089f6, 0x4089fd, 0x408a04, 0x408a0b,
    0x408a12, 0x408a19, 0x408a20, 0x408a27,
];

export class CSoundSlot {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_408550 at 0x408550
    // Used as the vector-constructor callback for the application's slot array.
    /** Constructor: clears the wave path and nulls the format block and sound buffer; returns this. */
    initSoundSlot(): any {
        this.wavePath[0] = 0;
        this.waveFormat = 0;
        this.soundBuffer = 0;
        return this;
    }

    // Original: sub_408570 at 0x408570
    // Identical body to unloadSound.
    /** Stops and releases the DirectSound buffer and frees the WAVEFORMATEX block. */
    releaseSound() {
        this.stopSound();
        let result = this.soundBuffer;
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
    /** Duplicate of releaseSound: stops/releases the buffer and frees the format block. */
    unloadSound() {
        this.stopSound();
        let result = this.soundBuffer;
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
    /** Loads Sound\<name> wave into a new DirectSound buffer; returns 0 or error code 1..5. */
    loadSound(fileName: number, directSound: any) {
        if (fileName === 0 || directSound === 0) {
            return 1;
        }
        sprintf(this.wavePath, 0x4768f8, fileName);
        const waveData = localRef(0);              // out: wave data HGLOBAL
        const unusedArg = localRef(0);              // never accessed by loadWaveFile
        const dataSize = localRef(0);              // out: data size
        let result = this.loadWaveFile(dataSize, unusedArg, ref(this, 'field_0x100'), waveData);
        if (result !== 0) {
            return 2;
        }
        const bufBytes = localRef(dataSize.get());
        const desc = zeroInit({}, 'DSBUFFERDESC'); // {dwSize, dwFlags, dwBufferBytes, dwReserved, lpwfxFormat}
        memset(desc, 0, 0x14);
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
        const lockedPtr = localRef(0);               // out of Lock: locked audio pointer 1
        let buf = bufferSlot.get();
        result = buf.lock(0, bufBytes.get(), lockedPtr, bufBytes, 0, 0, 0);
        if (result !== 0) {
            GlobalFree(this.waveFormat);
            this.waveFormat = 0;
            GlobalFree(waveData.get());
            return 4;
        }
        memmove(lockedPtr.get(), waveData.get(), bufBytes.get());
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
    // Returns 0 only for DSERR_BUFFERLOST (0x88780096), otherwise 1.
    /** Rewinds if playing, then plays the buffer (looping optional); returns 0 only on buffer lost. */
    playSound(loop: number) {
        // The original leaves status uninitialised; it is only read after GetStatus succeeded and wrote it.
        const status = localRef(0);               // out of GetStatus
        const buffer = this.soundBuffer;
        let hr;
        if (buffer === 0) {
            return 1;
        }
        hr = buffer.getStatus(status);
        if (hr === 0) {
            if ((status.get() & 1) !== 0) {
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
    /** Sets the buffer's current play position; returns the HRESULT or 0 when no buffer. */
    setPlayPosition(position: number) {
        let result = this.soundBuffer;
        if (result) {
            result = result.setCurrentPosition(position);
        }
        return result;
    }

    // Original: sub_4089a0 at 0x4089a0
    // The level selects a case through the original's jump table at 0x476904 (15 entries); any other level
    // (unsigned > 0xe) gives volume 0.
    /** Maps volume level 0..14 to a DirectSound attenuation and applies it to the buffer. */
    setVolumeLevel(level: number) {
        let volume = 0;
        if (this.soundBuffer === volume) {
            return; // the original returns a stale value here
        }
        if (!((level >>> 0) > 0xe)) {
            switch (VOLUME_JUMP_TABLE[level]) {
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
                // Unreachable: the read-only table holds exactly the 15 targets above.
                default: throw new Error('sub_4089a0: unreachable jump-table target');
            }
        }
        const buffer = this.soundBuffer;
        buffer.setVolume(volume);
        // UNVERIFIED: on this path the original returns SetVolume's HRESULT, but the function is treated as
        // returning nothing.
        return;
    }

    // Original: sub_408a40 at 0x408a40
    /** Stops the sound buffer if present; returns the HRESULT or 0. */
    stopSound() {
        let result = this.soundBuffer;
        if (result) {
            result = result.stop();
        }
        return result;
    }

    // Original: sub_41ee40 at 0x41ee40
    // Used as the vector-destructor callback for the application's slot array.
    /** Scalar-deleting destructor: releases the sound and frees memory when flag bit 0 is set. */
    destroySoundSlot(deleteFlags: number) {
        this.releaseSound();
        if ((deleteFlags & 1) !== 0) {
            crtOperatorDelete(this);
        }
        return this;
    }

    // Original: sub_439830 at 0x439830
    // The file name is the slot itself (wavePath). riffChunk is the RIFF parent chunk, filled by mmioDescend.
    // Opens the file, checks RIFF/WAVE, reads the 'fmt ' chunk into a GlobalAlloc'd WAVEFORMATEX
    // (cbExtra + 0x12 bytes) and ascends out of it.
    // Returns 0 on success, an MMIO error, or 0xe100 (open failed) / 0xe101 (bad format) / 0xe102 (short read) /
    // 0xe000 (alloc failed). On failure the block is freed and *outWaveFormat = 0, the file closed and *outMmio = 0.
    /** Opens a RIFF/WAVE file and reads its 'fmt ' chunk into a new WAVEFORMATEX; returns error code. */
    openWaveFile(outMmio: Ref, outWaveFormat: Ref, riffChunk: any) {
        const fmtChunk = zeroInit({}, 'MMCKINFO');
        const pcmFormat = new Uint8Array(0x10);                // PCMWAVEFORMAT, filled by mmioRead
        const extraSize = new Uint8Array(2);                    // word cbExtraAlloc, filled by mmioRead
        outWaveFormat.set(0);
        let hmmio = mmioOpenA(this, 0, 0x10000);
        let result;
        // `fail` selects the error cleanup at the end.
        let fail = true;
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
                            let haveExtra = false;
                            if (value !== 0x10) {
                                result = 0xe102;
                            } else if (rd16u(pcmFormat, 0) !== 1) {
                                value = mmioRead(hmmio, extraSize, 2);
                                if (value === 2) {
                                    haveExtra = true;
                                } else {
                                    result = 0xe102;
                                }
                            } else {
                                wr16(extraSize, 0, 0);
                                haveExtra = true;
                            }
                            if (haveExtra) {
                                // GlobalAlloc(GMEM_FIXED) returns a raw byte buffer (Uint8Array), accessed by byte offset
                                // by the WAVEFORMATEX readers. On the success path every byte is written, so the zero fill
                                // is never observed.
                                value = GlobalAlloc(0, (rd16u(extraSize, 0) + 0x12) | 0);
                                outWaveFormat.set(value);
                                if (!value) {
                                    result = 0xe000;
                                } else {
                                    memmove(value, pcmFormat, 0x10);
                                    wr16(outWaveFormat.get(), 0x10, rd16u(extraSize, 0));
                                    let ok = true;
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
    // The file name is the slot itself (wavePath); unused1 is never read; outWaveData receives the GlobalAlloc'd
    // wave data. Opens the file (openWaveFile), descends into 'data' (waveStartDataRead), allocates cksize bytes
    // and reads them (waveReadFile).
    // Returns 0, or an error code; on error both out blocks are freed and cleared. The file is always closed.
    /** Loads a whole WAVE file: format block plus allocated sample data; returns 0 or error code. */
    loadWaveFile(outDataSize: Ref, unused1: Ref, outWaveFormat: Ref, outWaveData: Ref): any {
        const hmmio = localRef(0);                         // set by openWaveFile in every path
        const riffChunk = zeroInit({}, 'MMCKINFO');
        const dataChunk = zeroInit({}, 'MMCKINFO');
        const bytesRead = localRef(0);                          // out of waveReadFile
        let result;
        outWaveData.set(0);
        outWaveFormat.set(0);
        outDataSize.set(0);
        let failed = true;
        err: {
            let value: any = this.openWaveFile(hmmio, outWaveFormat, riffChunk);
            result = value;
            if (value !== 0) break err;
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
    // directSound is only tested for 0. Returns 1 when it is 0, 0 on success or when path/buffer is missing,
    // 2..5 on error.
    /** Reloads the wave file and refills the restored DirectSound buffer; returns 0 or an error code. */
    restoreSoundBuffer(directSound: any) {
        if (directSound === 0) {
            return 1;
        }
        if (this.wavePath[0] === 0) {
            return 0;
        }
        if (this.soundBuffer === 0) {
            return 0;
        }
        let result = this.waveFormat;
        if (result) {
            GlobalFree(result);
            this.waveFormat = 0;
        }
        const waveData = localRef(0);              // out: wave data HGLOBAL
        const unusedArg = localRef(0);              // never accessed by loadWaveFile
        const dataSize = localRef(0);              // out: data size
        result = this.loadWaveFile(dataSize, unusedArg, ref(this, 'field_0x100'), waveData);
        if (result !== 0) {
            return 2;
        }
        const bufBytes = localRef(dataSize.get());
        const bufferSlot = ref(this, 'field_0x104');
        let buf = bufferSlot.get();
        result = buf.restore();
        if (result !== 0) {
            GlobalFree(this.waveFormat);
            this.waveFormat = 0;
            GlobalFree(waveData.get());
            return 3;
        }
        const lockedPtr = localRef(0);               // out of Lock: locked audio pointer 1
        buf = bufferSlot.get();
        result = buf.lock(0, bufBytes.get(), lockedPtr, bufBytes, 0, 0, 0);
        if (result !== 0) {
            GlobalFree(this.waveFormat);
            this.waveFormat = 0;
            GlobalFree(waveData.get());
            return 4;
        }

        memmove(lockedPtr.get(), waveData.get(), bufBytes.get());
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
// Destructor of the application's CSoundSlot[0xcd] array.
/** Destroys the application's 0xcd sound slots. */
export function destroySoundSlotArray(slots: any) {
    crtVecDtor(slots, 0x108, 0xcd, 0x41ee40);
    return; // the original returns a stale value here
}

