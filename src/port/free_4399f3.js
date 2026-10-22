// free_4399f3.js — free functions (no owning class per _owners_final.json), batch B_4399f3.
// Strict port of: sub_4399f3, sub_439ab0, sub_439af0, sub_439c08, sub_439c46, sub_439cc0, sub_439dc2,
// sub_439ec3, sub_439fa0, sub_43a077, sub_43af56, sub_43afa5, sub_43c2e3.
// Dead-code stubs: sub_43ad95, sub_43ade0, sub_43ade5, sub_43ae58.
//
// Win32 imports (crt-library.json thunks / IAT): 0x401d80 mmioOpenA, 0x401d84 mmioGetInfo, 0x401d88 mmioAdvance,
// 0x401d8c mmioSetInfo, 0x401d90 mmioSeek, 0x401d94 mmioDescend, 0x401d98 mmioCreateChunk, 0x401d9c mmioRead,
// 0x401da0 mmioWrite, 0x401da4 mmioAscend, 0x401da8 mmioClose, 0x401ee0 GlobalLock, 0x401ee4 GlobalUnlock,
// 0x401ee8 GlobalHandle, 0x401eec GlobalAlloc, 0x401ef4 GlobalFree.
//
// Representations used in this file (_conventions.md §4, §12; same choices as free_433b20.js, which ports the
// neighbouring WaveOpenFile sub_439830 / WaveStartDataRead sub_4399b0):
//  - Scalar out-params (HMMIO*, WAVEFORMATEX**, BYTE**, UINT*) are refs from mem.js: .get() / .set(v).
//  - MMCKINFO pointers are struct objects with the 'MMCKINFO' layout; a local one is zeroInit({}, 'MMCKINFO').
//  - MMIOINFO (0x48 bytes) is a struct object with the 'CMmioInfo' layout (Audio.md §7.1, "size_note: MMIOINFO").
//    That layout lists only +0x4/+0x8/+0x14/+0x18/+0x30; the MMIOINFO (mmsystem.h) fields used here — +0x0 dwFlags,
//    +0x1c pchNext, +0x20 pchEndRead, +0x24 pchEndWrite — are accessed as field_0x0 / field_0x1c / field_0x20 /
//    field_0x24 and are written by the mmioGetInfo / mmioAdvance host shims (src/host/mm.js fillInfo) before any
//    read (mmioGetInfo @0x439a09 precedes the first read @0x439a6b).
//  - pchNext / pchEndRead / pchEndWrite are byte views into the mmio buffer (§12b; fillInfo stores
//    h.buf.subarray(off)); C pointer equality of two such pointers is ported as bytePtrEq (same buffer and
//    byte offset), `*p` as cbyte(p, 0) / `p[0] = v`, and `p++` as cadd(p, 1).
//  - The WAVEFORMATEX block and the wave data block are GlobalAlloc'd byte buffers (Uint8Array, §12c, as in
//    sub_439830; src/host/kernel32.js GlobalAlloc / GlobalLock); their 16-bit fields are read with rd16u.
//  - A byte pointer that the original advances through a caller buffer (`ebx++`, `esi++`) is kept as an integer
//    offset from the buffer start; the original's unsigned end-pointer compare becomes ugt(endOffset, offset).
//  - COM-free game objects are called through their vtables: obj.vtable[off](obj, ...).
// Byte-pointer equality for two byte views (C `p == q` on char* into the same block). Helper, not in the original.
// <imports>
import { zeroInit } from "../runtime/layouts.js";
import { cadd, cbyte, localRef, rd16u, ugt, unported, wr32 } from "../runtime/mem.js";
import { GlobalAlloc, GlobalFree, GlobalHandle, GlobalLock, GlobalUnlock, mmioAdvance, mmioAscend, mmioClose, mmioCreateChunk, mmioDescend, mmioGetInfo, mmioOpenA, mmioRead, mmioSeek, mmioSetInfo, mmioWrite } from "../runtime/win32.js";
import { CMmioInfo } from "./classes.ts";
// </imports>

function bytePtrEq(a, b) {
    return a.buffer === b.buffer && a.byteOffset === b.byteOffset;
}

// ===================================================================================
// RIFF/WAVE file helpers (DirectX SDK wave.c style), 0x4399f3..0x43a0fe
// ===================================================================================

// Original: sub_4399f3 at 0x4399f3
// cdecl (plain ret): s0 = HMMIO, s1 = cbRead, s2 = pbDest (byte buffer), s3 = MMCKINFO* (data chunk; its cksize
// is decremented), s4 = UINT* cbActualRead (ref, out). WaveReadFile: copies min(cbRead, cksize) bytes through
// the MMIO buffer (mmioGetInfo / mmioAdvance / mmioSetInfo).
// Returns 0, an MMIO error, 0xe103 (EOF in the buffer), or 1 when mmioGetInfo failed (neg/sbb/neg @0x439a11).
/** WaveReadFile: reads up to bytesToRead bytes of the data chunk via the MMIO buffer. */
export function waveReadFile(hmmio, bytesToRead, destBuffer, dataChunk, outBytesRead) {
    const info = new CMmioInfo();           // [ebp-0x50] MMIOINFO (0x48 bytes, -0x50..-0x9)
    let result = mmioGetInfo(hmmio, info, 0);
    // neg esi  → esi = (eax != 0) ? 1 : 0
    result = (result !== 0) ? 1 : 0;
    if (result !== 0) {
        outBytesRead.set(0);
        return result;
    }
    let count = bytesToRead;
    const chunkSize = dataChunk.field_0x4;
    if ((chunkSize >>> 0) < (bytesToRead >>> 0)) {
        count = chunkSize;
    }
    dataChunk.field_0x4 = (dataChunk.field_0x4 - count) >>> 0;
    if (count !== 0) {
        let pos = 0;                                    // offset 0 into s2
        const endPos = count;                            // end = s2 + var_8
        do {
            if (bytePtrEq(info.bufferNext, info.bufferEndRead)) {
                result = mmioAdvance(hmmio, info, 0);
                if (result !== 0) {
                    outBytesRead.set(0);
                    return result;
                }
                if (bytePtrEq(info.bufferNext, info.bufferEndRead)) {
                    result = 0xe103;
                    outBytesRead.set(0);
                    return result;
                }
            }
            destBuffer[pos] = cbyte(info.bufferNext, 0);
            info.bufferNext = cadd(info.bufferNext, 1);
            pos = (pos + 1) | 0;
        } while (ugt(endPos, pos));
    }
    result = mmioSetInfo(hmmio, info, 0);
    if (result !== 0) {
        outBytesRead.set(0);
        return result;
    }
    outBytesRead.set(count);
    return result;                                         // jmp 0x439a22: mov eax, esi
}

// Original: sub_439ab0 at 0x439ab0
// cdecl (plain ret): s0 = HMMIO* (ref), s1 = WAVEFORMATEX** (ref). WaveCloseReadFile: frees the format block
// and closes the file, clearing both. Returns 0.
/** WaveCloseReadFile: frees the format block, closes the file and clears both refs. */
export function waveCloseReadFile(hmmioRef, waveFormatRef) {
    const format = waveFormatRef.get();
    if (format) {
        GlobalFree(format);
        waveFormatRef.set(0);
    }
    const hmmio = hmmioRef.get();
    if (hmmio) {
        mmioClose(hmmio, 0);
        hmmioRef.set(0);
    }
    return 0;
}

// Original: sub_439af0 at 0x439af0
// cdecl (plain ret): s0 = file name, s1 = HMMIO* (ref, out), s2 = WAVEFORMATEX* (byte buffer), s3 = MMCKINFO* ckOut,
// s4 = MMCKINFO* ckOutRIFF. WaveCreateFile: creates the file, the RIFF/WAVE chunk, writes the 'fmt ' chunk and a
// 'fact' chunk holding -1. Returns 0, an MMIO error, or 0xe104.
/** WaveCreateFile: creates a RIFF/WAVE file with 'fmt ' and 'fact' chunks. */
export function waveCreateFile(fileName, outHmmio, waveFormat, chunkOut, riffChunkOut) {
    const factChunk = zeroInit({}, 'MMCKINFO');            // [ebp-0x14] 'fact' MMCKINFO (0x14 bytes, -0x14..-0x1)
    const factData = new Uint8Array(4);                   // [ebp-0x18] dword dwFactChunk (written by mmioWrite)
    wr32(factData, 0, 0xffffffff);
    let status;
    fail: {
        const eax0 = mmioOpenA(fileName, 0, 0x11002);
        outHmmio.set(eax0);
        if (!eax0) break fail;
        riffChunkOut.field_0x8 = 0x45564157;
        riffChunkOut.field_0x4 = 0;
        status = mmioCreateChunk(outHmmio.get(), riffChunkOut, 0x20);
        if (status !== 0) return status;
        chunkOut.field_0x0 = 0x20746d66;
        chunkOut.field_0x4 = 0x10;
        status = mmioCreateChunk(outHmmio.get(), chunkOut, 0);
        if (status !== 0) return status;
        if (rd16u(waveFormat, 0) === 0x1) {
            const eax1 = mmioWrite(outHmmio.get(), waveFormat, 0x10);
            if (eax1 !== 0x10) break fail;
        } else {
            const eax1 = mmioWrite(outHmmio.get(), waveFormat, (rd16u(waveFormat, 0x10) + 0x12) | 0);
            if (eax1 !== ((rd16u(waveFormat, 0x10) + 0x12) | 0)) break fail;
        }
        status = mmioAscend(outHmmio.get(), chunkOut, 0);
        if (status !== 0) return status;
        factChunk.field_0x0 = 0x74636166;
        factChunk.field_0x4 = 0;
        status = mmioCreateChunk(outHmmio.get(), factChunk, 0);
        if (status !== 0) return status;
        const eax2 = mmioWrite(outHmmio.get(), factData, 4);
        if (eax2 !== 0x4) break fail;
        status = mmioAscend(outHmmio.get(), factChunk, 0);
        if (status === 0) return status;
        // a nonzero mmioAscend result falls through to 0x439bfa (0xe104), as in the original
    }
    status = 0xe104;
    return status;
}

// Original: sub_439c08 at 0x439c08
// cdecl (plain ret): s0 = HMMIO* (ref), s1 = MMCKINFO* ckOut, s2 = MMIOINFO* (CMmioInfo). WaveStartDataWrite:
// creates the 'data' chunk and fetches the MMIO buffer info. Returns 0 or an MMIO error.
/** WaveStartDataWrite: creates the 'data' chunk and fetches the MMIO buffer info. */
export function waveStartDataWrite(hmmioRef, chunkOut, mmioInfo) {
    chunkOut.field_0x0 = 0x61746164;
    chunkOut.field_0x4 = 0;
    let result = mmioCreateChunk(hmmioRef.get(), chunkOut, 0);
    if (result === 0) {
        result = mmioGetInfo(hmmioRef.get(), mmioInfo, 0);
    }
    return result;
}

// Original: sub_439c46 at 0x439c46
// cdecl (plain ret): s0 = HMMIO, s1 = cbWrite, s2 = pbSrc (char*), s3 = MMCKINFO* (not read), s4 = UINT*
// cbActualWrite (ref, out), s5 = MMIOINFO* (CMmioInfo). WaveWriteFile: copies s1 bytes into the MMIO buffer,
// flushing it with mmioAdvance(MMIO_WRITE) when full. Returns 0 or the mmioAdvance error.
/** WaveWriteFile: copies bytes into the MMIO buffer, flushing it when full. */
export function waveWriteFile(hmmio, bytesToWrite, srcBuffer, unused1, outBytesWritten, mmioInfo) {
    let result = 0;
    outBytesWritten.set(0);
    if (bytesToWrite !== 0) {
        let pos = 0;                                    // offset 0 into s2
        do {
            if (bytePtrEq(mmioInfo.field_0x1c, mmioInfo.field_0x24)) {
                mmioInfo.field_0x0 = (mmioInfo.field_0x0 | 0x10000000) >>> 0;
                const status = mmioAdvance(hmmio, mmioInfo, 1);
                result = status;
                if (status !== 0) break;                   // 0x439c98 test eax, eax; 0x439c9d: jne 0x439cb4
            }
            mmioInfo.field_0x1c[0] = cbyte(srcBuffer, pos);
            mmioInfo.field_0x1c = cadd(mmioInfo.field_0x1c, 1);
            outBytesWritten.set((outBytesWritten.get() + 1) | 0);
            pos = (pos + 1) | 0;
        } while (ugt(bytesToWrite, pos));
    }
    return result;
}

// Original: sub_439cc0 at 0x439cc0
// cdecl (plain ret), variadic per _abi.json (it takes the address of its 5th slot): s0 = HMMIO* (ref),
// s1 = MMCKINFO* ckOut, s2 = MMCKINFO* ckOutRIFF, s3 = MMIOINFO* (CMmioInfo), s4 = cSamples (the slot at [ebp+0x18],
// pushed by the only caller 0x43a0db; written to the file through its address @0x439d6d).
// WaveCloseWriteFile: flushes the buffer, ascends out of both chunks, rewrites the 'fact' chunk with cSamples and
// closes the file. Returns 0 or an MMIO error.
/** WaveCloseWriteFile: flushes, ascends chunks, rewrites 'fact' with the sample count, closes. */
export function waveCloseWriteFile(hmmioRef, chunkOut, riffChunkOut, mmioInfo, sampleCount) {
    if (hmmioRef.get() === 0) {
        return 0;
    }
    let status;
    done: {
        mmioInfo.field_0x0 = (mmioInfo.field_0x0 | 0x10000000) >>> 0;
        status = mmioSetInfo(hmmioRef.get(), mmioInfo, 0);
        if (status !== 0) break done;
        status = mmioAscend(hmmioRef.get(), chunkOut, 0);
        if (status !== 0) break done;
        status = mmioAscend(hmmioRef.get(), riffChunkOut, 0);
        if (status !== 0) break done;
        // result unused
        mmioSeek(hmmioRef.get(), 0, 0);
        status = mmioDescend(hmmioRef.get(), riffChunkOut, 0, 0);
        if (status !== 0) break done;
        chunkOut.field_0x0 = 0x74636166;
        if (mmioDescend(hmmioRef.get(), chunkOut, riffChunkOut, 0x10) !== 0) {
            status = 0;
            break done;
        }
        const slot_18 = new Uint8Array(4);              // the 4 bytes of the stack slot [ebp+0x18]
        wr32(slot_18, 0, sampleCount);
        mmioWrite(hmmioRef.get(), slot_18, 4);                // result unused
        // result unused
        mmioAscend(hmmioRef.get(), chunkOut, 0);
        status = mmioAscend(hmmioRef.get(), riffChunkOut, 0);
    }
    const hmmio = hmmioRef.get();
    if (hmmio) {
        mmioClose(hmmio, 0);
        hmmioRef.set(0);
    }
    return status;
}

// Original: sub_439dc2 at 0x439dc2
// cdecl (plain ret), no direct caller: s0 = HMMIO* (ref, source file), s1 = MMCKINFO* (child chunk), s2 = MMCKINFO*
// (parent chunk), s3 = HMMIO* (ref, destination file). Walks the parent's sub-chunks and copies every 'plst' and
// 'DISP' chunk to the destination (sub_439ec3); then seeks the source back to the parent's data offset + 4.
// Returns 0, or 0xe102 if the first seek failed.
/** Copies every 'plst' and 'DISP' sub-chunk of the parent chunk to the destination file. */
export function waveCopyUselessChunks(srcHmmioRef, childChunk, parentChunk, destHmmioRef) {
    let status;
    const eax0 = mmioSeek(srcHmmioRef.get(), (parentChunk.field_0xc + 4) | 0, 0);
    tail: {
        if ((eax0 | 0) === -1) {
            status = 0xe102;
            break tail;
        }
        status = 0;
        if (mmioDescend(srcHmmioRef.get(), childChunk, parentChunk, 0) !== 0) break tail;
        for (;;) {
            const childEnd = (childChunk.field_0xc + childChunk.field_0x4) >>> 0;
            const parentEnd = (parentChunk.field_0xc + parentChunk.field_0x4) >>> 0;
            if (ugt(childEnd, parentEnd)) break tail;
            const chunkId = childChunk.field_0x0 >>> 0;
            // compare chain; 'fmt ', 'data', 'fact', 'JUNK', 'PAD ', 'cue ' → 0x439e9f
            // 'plst', 'DISP' → 0x439e8f; anything else → 0x439e9f
            if (chunkId === 0x20746d66) {
            } else if (chunkId === 0x61746164) {            // 'data'
            } else if (chunkId === 0x74636166) {            // 'fact'
            } else if (chunkId === 0x4b4e554a) {            // 'JUNK'
            } else if (chunkId === 0x20444150) {            // 'PAD '
            } else if (chunkId === 0x20657563) {            // 'cue '
            } else if (chunkId === 0x74736c70 || chunkId === 0x50534944) {   // 'plst'; 0x439e86: 'DISP'
                riffCopyChunk(srcHmmioRef.get(), destHmmioRef.get(), childChunk);
            }
            // result unused
            mmioAscend(srcHmmioRef.get(), childChunk, 0);
            if (mmioDescend(srcHmmioRef.get(), childChunk, parentChunk, 0) !== 0) break tail;
        }
    }
    mmioSeek(srcHmmioRef.get(), (parentChunk.field_0xc + 4) | 0, 0);
    return status;
}

// Original: sub_439ec3 at 0x439ec3
// cdecl (plain ret): s0 = HMMIO (source), s1 = HMMIO (destination), s2 = MMCKINFO* (source chunk).
// Copies the chunk's data into a new chunk with the same ckid/cksize in the destination, through a
// GlobalAlloc(GMEM_MOVEABLE|GMEM_ZEROINIT) block. Returns 1 on success, 0 on failure.
/** Copies a RIFF chunk's data into a new identical chunk in the destination; returns 1 or 0. */
export function riffCopyChunk(srcHmmio, destHmmio, srcChunk) {
    // [ebp-0x18] MMCKINFO (0x14 bytes, -0x18..-0x5). Only ckid and cksize are written (0x439ef5, 0x439efd);
    // UNVERIFIED: fccType / dwDataOffset / dwFlags are uninitialised stack in the original (kept 0, §12d).
    const chunk = zeroInit({}, 'MMCKINFO');
    const buffer = GlobalLock(GlobalAlloc(0x42, srcChunk.field_0x4));
    if (!buffer) {
        return 0;
    }
    chunk.field_0x0 = srcChunk.field_0x0;
    chunk.field_0x4 = srcChunk.field_0x4;
    let ok = false;
    fail: {
        if (mmioCreateChunk(destHmmio, chunk, 0) !== 0) break fail;
        const eax1 = mmioRead(srcHmmio, buffer, srcChunk.field_0x4);
        if ((eax1 | 0) !== (srcChunk.field_0x4 | 0)) break fail;
        const eax2 = mmioWrite(destHmmio, buffer, srcChunk.field_0x4);
        if ((eax2 | 0) !== (srcChunk.field_0x4 | 0)) break fail;
        if (mmioAscend(destHmmio, chunk, 0) !== 0) break fail;
        ok = true;
    }
    if (ok) {
        if (buffer) {
            GlobalUnlock(GlobalHandle(buffer));
            GlobalFree(GlobalHandle(buffer));
        }
        return 1;
    }
    if (buffer) {
        GlobalUnlock(GlobalHandle(buffer));
        GlobalFree(GlobalHandle(buffer));
    }
    return 0;
}

// Original: sub_43a077 at 0x43a077
// cdecl (plain ret), no direct caller: s0 = file name, s1 = cbSize, s2 = cSamples, s3 = WAVEFORMATEX* (byte buffer),
// s4 = pbData (char*). WaveSaveFile: WaveCreateFile → WaveStartDataWrite → WaveWriteFile → WaveCloseWriteFile.
// Returns the first nonzero result, else WaveCloseWriteFile's result.
/** WaveSaveFile: creates, writes and closes a WAV file in one call. */
export function waveSaveFile(fileName, dataSize, sampleCount, waveFormat, data) {
    const hmmioRef = localRef(0);                         // [ebp-0x78] HMMIO (written first thing by sub_439af0 @0x439b16)
    const chunk = zeroInit({}, 'MMCKINFO');            // [ebp-0x74] ckOut (0x14 bytes, -0x74..-0x61)
    const riffChunk = zeroInit({}, 'MMCKINFO');            // [ebp-0x60] ckOutRIFF (0x14 bytes, -0x60..-0x4d)
    const info = new CMmioInfo();           // [ebp-0x4c] MMIOINFO (0x48 bytes, -0x4c..-0x5)
    const bytesWrittenRef = localRef(0);                          // [ebp-0x4] cbActualWrite (set to 0 first by sub_439c46 @0x439c5c)
    let result = waveCreateFile(fileName, hmmioRef, waveFormat, chunk, riffChunk);
    if (result !== 0) return result;
    result = waveStartDataWrite(hmmioRef, chunk, info);
    if (result !== 0) return result;
    result = waveWriteFile(hmmioRef.get(), dataSize, data, chunk, bytesWrittenRef, info);
    if (result !== 0) return result;
    // WaveCloseWriteFile, 5 slots
    result = waveCloseWriteFile(hmmioRef, chunk, riffChunk, info, sampleCount);
    return result;
}

// ===================================================================================
// Misc free functions, 0x43ad95..0x43afff
// ===================================================================================

// sub_43ad95, sub_43ade0, sub_43ade5, sub_43ae58: dead code. None of the four has a
// `call`/`jmp` to its address in docs/disasm/capone_text.dis, none is a slot in _vtables.json, and none of the VAs
// 0x43ad95 / 0x43ade0 / 0x43ade5 / 0x43ae58 occurs as a little-endian dword anywhere in Capone.EXE (no data pointer).
export const sub_43ad95 = unported('sub_43ad95'); // dead code (X6)
export const sub_43ade0 = unported('sub_43ade0'); // dead code (X6)
export const sub_43ade5 = unported('sub_43ade5'); // dead code (X6)
export const sub_43ae58 = unported('sub_43ae58'); // dead code (X6)

