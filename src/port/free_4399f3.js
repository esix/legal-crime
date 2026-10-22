// free_4399f3.js — free functions (no owning class per _owners_final.json), batch B_4399f3.
// Strict port of: sub_4399f3, sub_439ab0, sub_439af0, sub_439c08, sub_439c46, sub_439cc0, sub_439dc2,
// sub_439ec3, sub_439fa0, sub_43a077, sub_43af56, sub_43afa5, sub_43c2e3.
// Dead-code stubs (decision X6): sub_43ad95, sub_43ade0, sub_43ade5, sub_43ae58.
//
// Win32 imports (crt-library.json thunks / IAT): 0x401d80 mmioOpenA, 0x401d84 mmioGetInfo, 0x401d88 mmioAdvance,
// 0x401d8c mmioSetInfo, 0x401d90 mmioSeek, 0x401d94 mmioDescend, 0x401d98 mmioCreateChunk, 0x401d9c mmioRead,
// 0x401da0 mmioWrite, 0x401da4 mmioAscend, 0x401da8 mmioClose, 0x401ee0 GlobalLock, 0x401ee4 GlobalUnlock,
// 0x401ee8 GlobalHandle, 0x401eec GlobalAlloc, 0x401ef4 GlobalFree.
//
// Representations used in this file (_conventions.md §4, §12; same choices as free_433b20.js, which ports the
// neighbouring WaveOpenFile sub_439830 / WaveStartDataRead sub_4399b0):
//  - Scalar out-params (HMMIO*, WAVEFORMATEX**, BYTE**, UINT*) are refs from mem.js (§4): .get() / .set(v).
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
//  - COM-free game objects are called through their vtables: obj.vtable[off](obj, ...) (§5).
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

// Port of sub_4399f3 — PseudoC-result/sub_4399f3.c; ghidra fcn.004399f3.c; disasm 0x4399f3
// cdecl (plain ret): s0 = HMMIO, s1 = cbRead, s2 = pbDest (byte buffer), s3 = MMCKINFO* (data chunk; its cksize
// is decremented), s4 = UINT* cbActualRead (ref, out). WaveReadFile: copies min(cbRead, cksize) bytes through
// the MMIO buffer (mmioGetInfo / mmioAdvance / mmioSetInfo).
// Returns 0, an MMIO error, 0xe103 (EOF in the buffer), or 1 when mmioGetInfo failed (neg/sbb/neg @0x439a11).
/** WaveReadFile: reads up to bytesToRead bytes of the data chunk via the MMIO buffer. */
export function waveReadFile(hmmio, bytesToRead, destBuffer, dataChunk, outBytesRead) {
    const var_50 = new CMmioInfo();           // [ebp-0x50] MMIOINFO (0x48 bytes, -0x50..-0x9)
    const edi = hmmio;                                     // 0x4399fc: mov edi, dword [ebp+0x8]
    const ebx_ck = dataChunk;                                  // 0x4399ff: mov ebx, dword [ebp+0x14]
    // 0x439a02..0x439a09: push 0; lea ecx, [ebp-0x50]; push ecx; push edi; call [0x401d84] (mmioGetInfo)
    let esi = mmioGetInfo(edi, var_50, 0);
    // 0x439a0f..0x439a15: mov esi, eax; neg esi; sbb esi, esi; neg esi  → esi = (eax != 0) ? 1 : 0
    esi = (esi !== 0) ? 1 : 0;
    if (esi !== 0) {                                    // 0x439a17: je 0x439a2b
        outBytesRead.set(0);                                      // 0x439a19..0x439a1c: mov eax, [ebp+0x18]; mov dword [eax], 0
        return esi;                                     // 0x439a22: mov eax, esi; ret
    }
    let var_8 = bytesToRead;                                     // 0x439a2b..0x439a2e: mov ecx, [ebp+0xc]; mov [ebp-0x8], ecx
    const edx = ebx_ck.field_0x4;                       // 0x439a31: mov edx, dword [ebx+0x4] (cksize)
    if ((edx >>> 0) < (bytesToRead >>> 0)) {                     // 0x439a34: cmp edx, ecx; jae 0x439a3b (unsigned)
        var_8 = edx;                                    // 0x439a38: mov [ebp-0x8], edx
    }
    // 0x439a3b..0x439a3e: mov ecx, [ebp-0x8]; sub dword [ebx+0x4], ecx
    ebx_ck.field_0x4 = (ebx_ck.field_0x4 - var_8) >>> 0;
    if (var_8 !== 0) {                                  // 0x439a41: test ecx, ecx; jne 0x439a62
        let ebx = 0;                                    // 0x439a62: mov ebx, [ebp+0x10] (offset 0 into s2)
        const var_4 = var_8;                            // 0x439a65..0x439a68: add ecx, [ebp+0x10]; mov [ebp-0x4], ecx (end = s2 + var_8)
        do {
            // 0x439a6b..0x439a71: mov ecx, [ebp-0x34] (pchNext); cmp ecx, [ebp-0x30] (pchEndRead); jne 0x439a95
            if (bytePtrEq(var_50.bufferNext, var_50.bufferEndRead)) {
                // 0x439a73..0x439a7a: push 0 (MMIO_READ); lea ecx, [ebp-0x50]; push ecx; push edi; call [0x401d88] (mmioAdvance)
                esi = mmioAdvance(edi, var_50, 0);
                if (esi !== 0) {                        // 0x439a82: test esi, esi; jne 0x439a19
                    outBytesRead.set(0);                          // 0x439a19..0x439a1c
                    return esi;                         // 0x439a22
                }
                // 0x439a86..0x439a8c: mov ecx, [ebp-0x34]; cmp ecx, [ebp-0x30]; jne 0x439a95
                if (bytePtrEq(var_50.bufferNext, var_50.bufferEndRead)) {
                    esi = 0xe103;                       // 0x439a8e: mov esi, 0xe103; jmp 0x439a19
                    outBytesRead.set(0);                          // 0x439a19..0x439a1c
                    return esi;                         // 0x439a22
                }
            }
            // 0x439a95..0x439a9a: mov ecx, [ebp-0x34]; mov cl, byte [ecx]; mov byte [ebx], cl
            destBuffer[ebx] = cbyte(var_50.bufferNext, 0);
            var_50.bufferNext = cadd(var_50.bufferNext, 1);    // 0x439a9c: inc dword [ebp-0x34]
            ebx = (ebx + 1) | 0;                        // 0x439a9f: inc ebx
        } while (ugt(var_4, ebx));                      // 0x439aa0..0x439aa5: mov ecx, [ebp-0x4]; cmp ecx, ebx; ja 0x439a6b
        // 0x439aa7: jmp 0x439a45
    }
    // 0x439a45..0x439a4c: push 0; lea ecx, [ebp-0x50]; push ecx; push edi; call [0x401d8c] (mmioSetInfo)
    esi = mmioSetInfo(edi, var_50, 0);
    if (esi !== 0) {                                    // 0x439a54: test esi, esi; jne 0x439a19
        outBytesRead.set(0);                                      // 0x439a19..0x439a1c
        return esi;                                     // 0x439a22
    }
    outBytesRead.set(var_8);                                      // 0x439a58..0x439a5e: mov eax, [ebp-0x8]; mov ecx, [ebp+0x18]; mov [ecx], eax
    return esi;                                         // 0x439a60: jmp 0x439a22: mov eax, esi; ret
}

// Port of sub_439ab0 — PseudoC-result/sub_439ab0.c; ghidra fcn.00439ab0.c; disasm 0x439ab0
// cdecl (plain ret): s0 = HMMIO* (ref), s1 = WAVEFORMATEX** (ref). WaveCloseReadFile: frees the format block
// and closes the file, clearing both. Returns 0.
/** WaveCloseReadFile: frees the format block, closes the file and clears both refs. */
export function waveCloseReadFile(hmmioRef, waveFormatRef) {
    const ebx = hmmioRef;                                     // 0x439ab5: mov ebx, dword [ebp+0x8]
    const esi = waveFormatRef;                                     // 0x439ab8: mov esi, dword [ebp+0xc]
    const ecx = esi.get();                              // 0x439abb: mov ecx, dword [esi]
    if (ecx) {                                          // 0x439abd: test ecx, ecx; je 0x439ace
        GlobalFree(ecx);                                // 0x439ac1..0x439ac2: push ecx; call [0x401ef4] (GlobalFree)
        esi.set(0);                                     // 0x439ac8: mov dword [esi], 0
    }
    const eax = ebx.get();                              // 0x439ace: mov eax, dword [ebx]
    if (eax) {                                          // 0x439ad0: test eax, eax; je 0x439ae3
        mmioClose(eax, 0);                              // 0x439ad4..0x439ad7: push 0; push eax; call [0x401da8] (mmioClose)
        ebx.set(0);                                     // 0x439add: mov dword [ebx], 0
    }
    return 0;                                           // 0x439ae3: xor eax, eax
}

// Port of sub_439af0 — PseudoC-result/sub_439af0.c; ghidra fcn.00439af0.c; disasm 0x439af0
// cdecl (plain ret): s0 = file name, s1 = HMMIO* (ref, out), s2 = WAVEFORMATEX* (byte buffer), s3 = MMCKINFO* ckOut,
// s4 = MMCKINFO* ckOutRIFF. WaveCreateFile: creates the file, the RIFF/WAVE chunk, writes the 'fmt ' chunk and a
// 'fact' chunk holding -1. Returns 0, an MMIO error, or 0xe104.
/** WaveCreateFile: creates a RIFF/WAVE file with 'fmt ' and 'fact' chunks. */
export function waveCreateFile(fileName, outHmmio, waveFormat, chunkOut, riffChunkOut) {
    const var_14 = zeroInit({}, 'MMCKINFO');            // [ebp-0x14] 'fact' MMCKINFO (0x14 bytes, -0x14..-0x1)
    const var_18 = new Uint8Array(4);                   // [ebp-0x18] dword dwFactChunk (written by mmioWrite) (§12c)
    const ebx = outHmmio;                                     // 0x439af9: mov ebx, dword [ebp+0xc]
    const edi = waveFormat;                                     // 0x439afc: mov edi, dword [ebp+0x10]
    wr32(var_18, 0, 0xffffffff);                        // 0x439aff: mov dword [ebp-0x18], 0xffffffff
    let esi;
    fail: {
        // 0x439b06..0x439b10: push 0x11002 (MMIO_CREATE|MMIO_READWRITE|MMIO_ALLOCBUF); push 0; push [ebp+0x8];
        // call [0x401d80] (mmioOpenA)
        const eax0 = mmioOpenA(fileName, 0, 0x11002);
        ebx.set(eax0);                                  // 0x439b16: mov dword [ebx], eax
        if (!eax0) break fail;                          // 0x439b18: test eax, eax; je 0x439bfa
        const ecx = riffChunkOut;                                 // 0x439b20: mov ecx, dword [ebp+0x18]
        ecx.field_0x8 = 0x45564157;                     // 0x439b23: mov dword [ecx+0x8], 0x45564157 ('WAVE')
        ecx.field_0x4 = 0;                              // 0x439b2a..0x439b2c: xor edx, edx; mov dword [ecx+0x4], edx
        // 0x439b2f..0x439b34: push 0x20 (MMIO_CREATERIFF); push ecx; push dword [ebx]; call [0x401d98] (mmioCreateChunk)
        esi = mmioCreateChunk(ebx.get(), ecx, 0x20);
        if (esi !== 0) return esi;                      // 0x439b3c: test esi, esi; jne 0x439bff
        const ecx2 = chunkOut;                                // 0x439b44: mov ecx, dword [ebp+0x14]
        ecx2.field_0x0 = 0x20746d66;                    // 0x439b47: mov dword [ecx], 0x20746d66 ('fmt ')
        ecx2.field_0x4 = 0x10;                          // 0x439b4d..0x439b52: mov edx, 0x10; mov dword [ecx+0x4], edx
        // 0x439b55..0x439b5a: push 0; push ecx; push dword [ebx]; call [0x401d98] (mmioCreateChunk)
        esi = mmioCreateChunk(ebx.get(), ecx2, 0);
        if (esi !== 0) return esi;                      // 0x439b62: test esi, esi; jne 0x439bff
        if (rd16u(edi, 0) === 0x1) {                    // 0x439b6a: cmp word [edi], 1; jne 0x439b82
            // 0x439b70..0x439b75: push 0x10; push edi; push dword [ebx]; call [0x401da0] (mmioWrite)
            const eax1 = mmioWrite(ebx.get(), edi, 0x10);
            if (eax1 !== 0x10) break fail;              // 0x439b7b: cmp eax, 0x10; je 0x439b9e; jmp 0x439bfa
        } else {
            // 0x439b82..0x439b8d: movzx ecx, word [edi+0x10]; add ecx, 0x12; push ecx; push edi; push dword [ebx];
            // call [0x401da0] (mmioWrite)
            const eax1 = mmioWrite(ebx.get(), edi, (rd16u(edi, 0x10) + 0x12) | 0);
            // 0x439b93..0x439b9c: movzx ecx, word [edi+0x10]; add ecx, 0x12; cmp eax, ecx; jne 0x439bfa
            if (eax1 !== ((rd16u(edi, 0x10) + 0x12) | 0)) break fail;
        }
        // 0x439b9e..0x439ba5: push 0; push dword [ebp+0x14]; push dword [ebx]; call [0x401da4] (mmioAscend)
        esi = mmioAscend(ebx.get(), chunkOut, 0);
        if (esi !== 0) return esi;                      // 0x439bad: test esi, esi; jne 0x439bff
        var_14.field_0x0 = 0x74636166;                  // 0x439bb1: mov dword [ebp-0x14], 0x74636166 ('fact')
        var_14.field_0x4 = 0;                           // 0x439bb8: mov dword [ebp-0x10], 0
        // 0x439bbf..0x439bc7: push 0; lea ecx, [ebp-0x14]; push ecx; push dword [ebx]; call [0x401d98] (mmioCreateChunk)
        esi = mmioCreateChunk(ebx.get(), var_14, 0);
        if (esi !== 0) return esi;                      // 0x439bcf: test esi, esi; jne 0x439bff
        // 0x439bd3..0x439bdb: push 4; lea eax, [ebp-0x18]; push eax; push dword [ebx]; call [0x401da0] (mmioWrite)
        const eax2 = mmioWrite(ebx.get(), var_18, 4);
        if (eax2 !== 0x4) break fail;                   // 0x439be1: cmp eax, 4; jne 0x439bfa
        // 0x439be6..0x439bee: push 0; lea ecx, [ebp-0x14]; push ecx; push dword [ebx]; call [0x401da4] (mmioAscend)
        esi = mmioAscend(ebx.get(), var_14, 0);
        if (esi === 0) return esi;                      // 0x439bf6: test esi, esi; je 0x439bff
        // a nonzero mmioAscend result falls through to 0x439bfa (0xe104), as in the original
    }
    esi = 0xe104;                                       // 0x439bfa: mov esi, 0xe104
    return esi;                                         // 0x439bff: mov eax, esi; ret
}

// Port of sub_439c08 — PseudoC-result/sub_439c08.c; ghidra fcn.00439c08.c; disasm 0x439c08
// cdecl (plain ret): s0 = HMMIO* (ref), s1 = MMCKINFO* ckOut, s2 = MMIOINFO* (CMmioInfo). WaveStartDataWrite:
// creates the 'data' chunk and fetches the MMIO buffer info. Returns 0 or an MMIO error.
/** WaveStartDataWrite: creates the 'data' chunk and fetches the MMIO buffer info. */
export function waveStartDataWrite(hmmioRef, chunkOut, mmioInfo) {
    const ebx = chunkOut;                                     // 0x439c0d: mov ebx, dword [ebp+0xc]
    ebx.field_0x0 = 0x61746164;                         // 0x439c10: mov dword [ebx], 0x61746164 ('data')
    ebx.field_0x4 = 0;                                  // 0x439c16..0x439c18: xor ecx, ecx; mov dword [ebx+0x4], ecx
    // 0x439c1b..0x439c22: push ecx (0); push ebx; mov edx, [ebp+0x8]; push dword [edx]; call [0x401d98] (mmioCreateChunk)
    let esi = mmioCreateChunk(hmmioRef.get(), ebx, 0);
    if (esi === 0) {                                    // 0x439c2a: test esi, esi; jne 0x439c40
        // 0x439c2e..0x439c38: push 0; push dword [ebp+0x10]; mov eax, [ebp+0x8]; push dword [eax]; call [0x401d84] (mmioGetInfo)
        esi = mmioGetInfo(hmmioRef.get(), mmioInfo, 0);
    }
    return esi;                                         // 0x439c40: mov eax, esi
}

// Port of sub_439c46 — PseudoC-result/sub_439c46.c; ghidra fcn.00439c46.c; disasm 0x439c46
// cdecl (plain ret): s0 = HMMIO, s1 = cbWrite, s2 = pbSrc (char*), s3 = MMCKINFO* (not read), s4 = UINT*
// cbActualWrite (ref, out), s5 = MMIOINFO* (CMmioInfo). WaveWriteFile: copies s1 bytes into the MMIO buffer,
// flushing it with mmioAdvance(MMIO_WRITE) when full. Returns 0 or the mmioAdvance error.
/** WaveWriteFile: copies bytes into the MMIO buffer, flushing it when full. */
export function waveWriteFile(hmmio, bytesToWrite, srcBuffer, unused1, outBytesWritten, mmioInfo) {
    const edi = mmioInfo;                                     // 0x439c4f: mov edi, dword [ebp+0x1c]
    let var_c = 0;                                      // 0x439c52: mov dword [ebp-0xc], 0
    outBytesWritten.set(0);                                          // 0x439c59..0x439c5c: mov eax, [ebp+0x18]; mov dword [eax], 0
    if (bytesToWrite !== 0) {                                     // 0x439c62: cmp dword [ebp+0xc], 0; je 0x439cb4
        // 0x439c68: lea ebx, [edi+0x1c] (&pchNext); 0x439c6b..0x439c6e: lea ecx, [edi+0x24]; mov [ebp-0x8], ecx (&pchEndWrite)
        let esi = 0;                                    // 0x439c71: mov esi, dword [ebp+0x10] (offset 0 into s2)
        const var_4 = bytesToWrite;                               // 0x439c74..0x439c7a: mov ecx, [ebp+0xc]; add ecx, [ebp+0x10]; mov [ebp-0x4], ecx (end)
        do {
            // 0x439c7d..0x439c84: mov ecx, [ebx]; mov edx, [ebp-0x8]; cmp ecx, [edx]; jne 0x439c9f
            if (bytePtrEq(edi.field_0x1c, edi.field_0x24)) {
                edi.field_0x0 = (edi.field_0x0 | 0x10000000) >>> 0;  // 0x439c86: or dword [edi], 0x10000000 (MMIO_DIRTY)
                // 0x439c8c..0x439c92: push 1 (MMIO_WRITE); push edi; push dword [ebp+0x8]; call [0x401d88] (mmioAdvance)
                const eax = mmioAdvance(hmmio, edi, 1);
                var_c = eax;                            // 0x439c9a: mov [ebp-0xc], eax
                if (eax !== 0) break;                   // 0x439c98 test eax, eax; 0x439c9d: jne 0x439cb4
            }
            // 0x439c9f..0x439ca3: mov cl, byte [esi]; mov edx, [ebx]; mov byte [edx], cl
            edi.field_0x1c[0] = cbyte(srcBuffer, esi);
            edi.field_0x1c = cadd(edi.field_0x1c, 1);   // 0x439ca5: inc dword [ebx]
            outBytesWritten.set((outBytesWritten.get() + 1) | 0);                 // 0x439ca7..0x439caa: mov ecx, [ebp+0x18]; inc dword [ecx]
            esi = (esi + 1) | 0;                        // 0x439cac: inc esi
        } while (ugt(var_4, esi));                      // 0x439cad..0x439cb2: mov ecx, [ebp-0x4]; cmp ecx, esi; ja 0x439c7d
    }
    return var_c;                                       // 0x439cb4: mov eax, [ebp-0xc]
}

// Port of sub_439cc0 — PseudoC-result/sub_439cc0.c; ghidra fcn.00439cc0.c; disasm 0x439cc0
// cdecl (plain ret), variadic per _abi.json (it takes the address of its 5th slot): s0 = HMMIO* (ref),
// s1 = MMCKINFO* ckOut, s2 = MMCKINFO* ckOutRIFF, s3 = MMIOINFO* (CMmioInfo), s4 = cSamples (the slot at [ebp+0x18],
// pushed by the only caller 0x43a0db; written to the file through its address @0x439d6d).
// WaveCloseWriteFile: flushes the buffer, ascends out of both chunks, rewrites the 'fact' chunk with cSamples and
// closes the file. Returns 0 or an MMIO error.
/** WaveCloseWriteFile: flushes, ascends chunks, rewrites 'fact' with the sample count, closes. */
export function waveCloseWriteFile(hmmioRef, chunkOut, riffChunkOut, mmioInfo, sampleCount) {
    if (hmmioRef.get() === 0) {                               // 0x439cc4..0x439cca: mov eax, [ebp+0x8]; cmp dword [eax], 0; jne 0x439cd1
        return 0;                                       // 0x439ccc: xor eax, eax
    }
    let ebx;
    done: {
        const eax = mmioInfo;                                 // 0x439cd1: mov eax, dword [ebp+0x14]
        eax.field_0x0 = (eax.field_0x0 | 0x10000000) >>> 0;  // 0x439cd4: or dword [eax], 0x10000000 (MMIO_DIRTY)
        // 0x439cda..0x439ce4: push 0; push [ebp+0x14]; mov eax, [ebp+0x8]; push dword [eax]; call [0x401d8c] (mmioSetInfo)
        ebx = mmioSetInfo(hmmioRef.get(), mmioInfo, 0);
        if (ebx !== 0) break done;                      // 0x439cec: test ebx, ebx; jne 0x439d9e
        // 0x439cf4..0x439cfe: push 0; push [ebp+0xc]; push dword [*s0]; call [0x401da4] (mmioAscend)
        ebx = mmioAscend(hmmioRef.get(), chunkOut, 0);
        if (ebx !== 0) break done;                      // 0x439d06: test ebx, ebx; jne 0x439d9e
        // 0x439d0e..0x439d18: push 0; push [ebp+0x10]; push dword [*s0]; call [0x401da4] (mmioAscend)
        ebx = mmioAscend(hmmioRef.get(), riffChunkOut, 0);
        if (ebx !== 0) break done;                      // 0x439d20: test ebx, ebx; jne 0x439d9e
        // 0x439d24..0x439d2d: push 0 (SEEK_SET); push 0; push dword [*s0]; call [0x401d90] (mmioSeek); result unused
        mmioSeek(hmmioRef.get(), 0, 0);
        // 0x439d33..0x439d3f: push 0; push 0; push [ebp+0x10]; push dword [*s0]; call [0x401d94] (mmioDescend)
        ebx = mmioDescend(hmmioRef.get(), riffChunkOut, 0, 0);
        if (ebx !== 0) break done;                      // 0x439d47: test ebx, ebx; jne 0x439d9e
        chunkOut.field_0x0 = 0x74636166;                      // 0x439d4b..0x439d4e: mov eax, [ebp+0xc]; mov dword [eax], 0x74636166 ('fact')
        // 0x439d54..0x439d61: push 0x10 (MMIO_FINDCHUNK); push [ebp+0x10]; push [ebp+0xc]; push dword [*s0];
        // call [0x401d94] (mmioDescend)
        if (mmioDescend(hmmioRef.get(), chunkOut, riffChunkOut, 0x10) !== 0) {    // 0x439d67: test eax, eax; jne 0x439dbe
            ebx = 0;                                    // 0x439dbe: xor ebx, ebx; jmp 0x439d9e
            break done;
        }
        // 0x439d6b..0x439d76: push 4; lea eax, [ebp+0x18]; push eax; push dword [*s0]; call [0x401da0] (mmioWrite)
        const slot_18 = new Uint8Array(4);              // the 4 bytes of the stack slot [ebp+0x18] (§12c)
        wr32(slot_18, 0, sampleCount);
        mmioWrite(hmmioRef.get(), slot_18, 4);                // result unused
        // 0x439d7c..0x439d86: push 0; push [ebp+0xc]; push dword [*s0]; call [0x401da4] (mmioAscend); result unused
        mmioAscend(hmmioRef.get(), chunkOut, 0);
        // 0x439d8c..0x439d96: push 0; push [ebp+0x10]; push dword [*s0]; call [0x401da4] (mmioAscend)
        ebx = mmioAscend(hmmioRef.get(), riffChunkOut, 0);              // 0x439d9c: mov ebx, eax
    }
    const eax = hmmioRef.get();                               // 0x439d9e..0x439da1: mov eax, [ebp+0x8]; mov eax, [eax]
    if (eax) {                                          // 0x439da3: test eax, eax; je 0x439db9
        mmioClose(eax, 0);                              // 0x439da7..0x439daa: push 0; push eax; call [0x401da8] (mmioClose)
        hmmioRef.set(0);                                      // 0x439db0..0x439db3: mov eax, [ebp+0x8]; mov dword [eax], 0
    }
    return ebx;                                         // 0x439db9: mov eax, ebx
}

// Port of sub_439dc2 — PseudoC-result/sub_439dc2.c; ghidra fcn.00439dc2.c; disasm 0x439dc2
// cdecl (plain ret), no direct caller: s0 = HMMIO* (ref, source file), s1 = MMCKINFO* (child chunk), s2 = MMCKINFO*
// (parent chunk), s3 = HMMIO* (ref, destination file). Walks the parent's sub-chunks and copies every 'plst' and
// 'DISP' chunk to the destination (sub_439ec3); then seeks the source back to the parent's data offset + 4.
// Returns 0, or 0xe102 if the first seek failed.
/** Copies every 'plst' and 'DISP' sub-chunk of the parent chunk to the destination file. */
export function waveCopyUselessChunks(srcHmmioRef, childChunk, parentChunk, destHmmioRef) {
    const esi = srcHmmioRef;                                     // 0x439dcb: mov esi, dword [ebp+0x8]
    const ebx = childChunk;                                     // 0x439dce: mov ebx, dword [ebp+0xc]
    const edi = parentChunk;                                     // 0x439dd1: mov edi, dword [ebp+0x10]
    let var_14;
    // 0x439dd4..0x439ddf: push 0 (SEEK_SET); mov ecx, [edi+0xc]; add ecx, 4; push ecx; push dword [esi];
    // call [0x401d90] (mmioSeek)
    const eax0 = mmioSeek(esi.get(), (edi.field_0xc + 4) | 0, 0);
    tail: {
        if ((eax0 | 0) === -1) {                        // 0x439de5: cmp eax, -1; jne 0x439e0c
            var_14 = 0xe102;                            // 0x439dea: mov dword [ebp-0x14], 0xe102
            break tail;
        }
        var_14 = 0;                                     // 0x439e0c: mov dword [ebp-0x14], 0
        // 0x439e13..0x439e19: push 0; push edi; push ebx; push dword [esi]; call [0x401d94] (mmioDescend)
        if (mmioDescend(esi.get(), ebx, edi, 0) !== 0) break tail;    // 0x439e1f: test eax, eax; jne 0x439df1
        // 0x439e23..0x439e38: [ebp-0x10] = &ebx->dwDataOffset, [ebp-0xc] = &ebx->cksize,
        // [ebp-0x8] = &edi->dwDataOffset, [ebp-0x4] = &edi->cksize
        for (;;) {
            // 0x439e3b..0x439e51: ecx = ebx.dwDataOffset + ebx.cksize; edx = edi.dwDataOffset + edi.cksize;
            // cmp ecx, edx; ja 0x439df1 (unsigned)
            const ecx = (ebx.field_0xc + ebx.field_0x4) >>> 0;
            const edx = (edi.field_0xc + edi.field_0x4) >>> 0;
            if (ugt(ecx, edx)) break tail;
            const eax = ebx.field_0x0 >>> 0;            // 0x439e53: mov eax, dword [ebx] (ckid)
            // 0x439e55..0x439e8d: compare chain; 'fmt ', 'data', 'fact', 'JUNK', 'PAD ', 'cue ' → 0x439e9f;
            // 'plst', 'DISP' → 0x439e8f; anything else → 0x439e9f
            if (eax === 0x20746d66) {                   // 0x439e55: cmp eax, 0x20746d66 ('fmt ')
            } else if (eax === 0x61746164) {            // 0x439e5c: 'data'
            } else if (eax === 0x74636166) {            // 0x439e63: 'fact'
            } else if (eax === 0x4b4e554a) {            // 0x439e6a: 'JUNK'
            } else if (eax === 0x20444150) {            // 0x439e71: 'PAD '
            } else if (eax === 0x20657563) {            // 0x439e78: 'cue '
            } else if (eax === 0x74736c70 || eax === 0x50534944) {   // 0x439e7f: 'plst'; 0x439e86: 'DISP'
                // 0x439e8f..0x439e97: push ebx; mov ecx, [ebp+0x14]; push dword [ecx]; push dword [esi]; call 0x439ec3
                riffCopyChunk(esi.get(), destHmmioRef.get(), ebx);   // 0x439e9c: add esp, 0xc
            }
            // 0x439e9f..0x439ea4: push 0; push ebx; push dword [esi]; call [0x401da4] (mmioAscend); result unused
            mmioAscend(esi.get(), ebx, 0);
            // 0x439eaa..0x439eb0: push 0; push edi; push ebx; push dword [esi]; call [0x401d94] (mmioDescend)
            if (mmioDescend(esi.get(), ebx, edi, 0) !== 0) break tail;  // 0x439eb6: test eax, eax; jne 0x439df1
        }                                               // 0x439ebe: jmp 0x439e3b
    }
    // 0x439df1..0x439dfc: push 0; mov ecx, [edi+0xc]; add ecx, 4; push ecx; push dword [esi]; call [0x401d90] (mmioSeek)
    mmioSeek(esi.get(), (edi.field_0xc + 4) | 0, 0);
    return var_14;                                      // 0x439e02: mov eax, [ebp-0x14]
}

// Port of sub_439ec3 — PseudoC-result/sub_439ec3.c; ghidra fcn.00439ec3.c; disasm 0x439ec3
// cdecl (plain ret): s0 = HMMIO (source), s1 = HMMIO (destination), s2 = MMCKINFO* (source chunk).
// Copies the chunk's data into a new chunk with the same ckid/cksize in the destination, through a
// GlobalAlloc(GMEM_MOVEABLE|GMEM_ZEROINIT) block. Returns 1 on success, 0 on failure.
/** Copies a RIFF chunk's data into a new identical chunk in the destination; returns 1 or 0. */
export function riffCopyChunk(srcHmmio, destHmmio, srcChunk) {
    // [ebp-0x18] MMCKINFO (0x14 bytes, -0x18..-0x5). Only ckid and cksize are written (0x439ef5, 0x439efd);
    // UNVERIFIED: fccType / dwDataOffset / dwFlags are uninitialised stack in the original (kept 0, §12d).
    const var_18 = zeroInit({}, 'MMCKINFO');
    const edi = destHmmio;                                     // 0x439ecc: mov edi, dword [ebp+0xc]
    const esi = srcChunk;                                     // 0x439ecf: mov esi, dword [ebp+0x10]
    // 0x439ed2..0x439ed9: lea ecx, [esi+0x4]; push dword [ecx]; push 0x42; mov [ebp-0x4], ecx (&cksize)
    // 0x439edc: call [0x401eec] (GlobalAlloc); 0x439ee2..0x439ee3: push eax; call [0x401ee0] (GlobalLock)
    const ebx = GlobalLock(GlobalAlloc(0x42, esi.field_0x4));
    if (!ebx) {                                         // 0x439eeb: test ebx, ebx; je 0x439f96
        return 0;                                       // 0x439f96: xor eax, eax
    }
    var_18.field_0x0 = esi.field_0x0;                   // 0x439ef3..0x439ef5: mov ecx, [esi]; mov [ebp-0x18], ecx
    var_18.field_0x4 = esi.field_0x4;                   // 0x439ef8..0x439efd: mov ecx, [ebp-0x4]; mov edx, [ecx]; mov [ebp-0x14], edx
    let ok = false;
    fail: {
        // 0x439f00..0x439f07: push 0; lea edx, [ebp-0x18]; push edx; push edi; call [0x401d98] (mmioCreateChunk)
        if (mmioCreateChunk(edi, var_18, 0) !== 0) break fail;       // 0x439f0d: test eax, eax; jne 0x439f76
        // 0x439f11..0x439f1a: mov ecx, [ebp-0x4]; push dword [ecx]; push ebx; push [ebp+0x8]; call [0x401d9c] (mmioRead)
        const eax1 = mmioRead(srcHmmio, ebx, esi.field_0x4);
        if ((eax1 | 0) !== (esi.field_0x4 | 0)) break fail;         // 0x439f20..0x439f27: mov edx, [*(ebp-0x4)]; cmp eax, edx; jne 0x439f76
        // 0x439f29..0x439f2c: push edx; push ebx; push edi; call [0x401da0] (mmioWrite)
        const eax2 = mmioWrite(edi, ebx, esi.field_0x4);
        if ((eax2 | 0) !== (esi.field_0x4 | 0)) break fail;         // 0x439f32..0x439f37: cmp eax, [*(ebp-0x4)]; jne 0x439f76
        // 0x439f39..0x439f40: push 0; lea ecx, [ebp-0x18]; push ecx; push edi; call [0x401da4] (mmioAscend)
        if (mmioAscend(edi, var_18, 0) !== 0) break fail;            // 0x439f46: test eax, eax; jne 0x439f76
        ok = true;
    }
    if (ok) {
        if (ebx) {                                      // 0x439f4a: test ebx, ebx; je 0x439f6a
            GlobalUnlock(GlobalHandle(ebx));            // 0x439f4e..0x439f56: push ebx; call [0x401ee8]; push eax; call [0x401ee4]
            GlobalFree(GlobalHandle(ebx));              // 0x439f5c..0x439f64: push ebx; call [0x401ee8]; push eax; call [0x401ef4]
        }
        return 1;                                       // 0x439f6a: mov eax, 1
    }
    if (ebx) {                                          // 0x439f76: test ebx, ebx; je 0x439f96
        GlobalUnlock(GlobalHandle(ebx));                // 0x439f7a..0x439f82: push ebx; call [0x401ee8]; push eax; call [0x401ee4]
        GlobalFree(GlobalHandle(ebx));                  // 0x439f88..0x439f90: push ebx; call [0x401ee8]; push eax; call [0x401ef4]
    }
    return 0;                                           // 0x439f96: xor eax, eax
}

// Port of sub_43a077 — PseudoC-result/sub_43a077.c; ghidra fcn.0043a077.c; disasm 0x43a077
// cdecl (plain ret), no direct caller: s0 = file name, s1 = cbSize, s2 = cSamples, s3 = WAVEFORMATEX* (byte buffer),
// s4 = pbData (char*). WaveSaveFile: WaveCreateFile → WaveStartDataWrite → WaveWriteFile → WaveCloseWriteFile.
// Returns the first nonzero result, else WaveCloseWriteFile's result.
/** WaveSaveFile: creates, writes and closes a WAV file in one call. */
export function waveSaveFile(fileName, dataSize, sampleCount, waveFormat, data) {
    const var_78 = localRef(0);                         // [ebp-0x78] HMMIO (written first thing by sub_439af0 @0x439b16)
    const var_74 = zeroInit({}, 'MMCKINFO');            // [ebp-0x74] ckOut (0x14 bytes, -0x74..-0x61)
    const var_60 = zeroInit({}, 'MMCKINFO');            // [ebp-0x60] ckOutRIFF (0x14 bytes, -0x60..-0x4d)
    const var_4c = new CMmioInfo();           // [ebp-0x4c] MMIOINFO (0x48 bytes, -0x4c..-0x5)
    const var_4 = localRef(0);                          // [ebp-0x4] cbActualWrite (set to 0 first by sub_439c46 @0x439c5c)
    // 0x43a07e..0x43a090: lea eax, [ebp-0x60]; push eax; lea ecx, [ebp-0x74]; push ecx; push [ebp+0x14];
    // lea edx, [ebp-0x78]; push edx; push [ebp+0x8]; call 0x439af0 (WaveCreateFile)
    let ebx = waveCreateFile(fileName, var_78, waveFormat, var_74, var_60);  // 0x43a095: add esp, 0x14
    if (ebx !== 0) return ebx;                          // 0x43a09a: test ebx, ebx; jne 0x43a0f8
    // 0x43a09e..0x43a0aa: lea eax, [ebp-0x4c]; push eax; lea ecx, [ebp-0x74]; push ecx; lea edx, [ebp-0x78]; push edx;
    // call 0x439c08 (WaveStartDataWrite)
    ebx = waveStartDataWrite(var_78, var_74, var_4c);           // 0x43a0af: add esp, 0xc
    if (ebx !== 0) return ebx;                          // 0x43a0b4: test ebx, ebx; jne 0x43a0f8
    // 0x43a0b8..0x43a0cd: lea eax, [ebp-0x4c]; push eax; lea ecx, [ebp-0x4]; push ecx; lea ecx, [ebp-0x74]; push ecx;
    // push [ebp+0x18]; push [ebp+0xc]; push [ebp-0x78]; call 0x439c46 (WaveWriteFile)
    ebx = waveWriteFile(var_78.get(), dataSize, data, var_74, var_4, var_4c);  // 0x43a0d2: add esp, 0x18
    if (ebx !== 0) return ebx;                          // 0x43a0d7: test ebx, ebx; jne 0x43a0f8
    // 0x43a0db..0x43a0ee: push [ebp+0x10]; lea eax, [ebp-0x4c]; push eax; lea eax, [ebp-0x60]; push eax;
    // lea eax, [ebp-0x74]; push eax; lea eax, [ebp-0x78]; push eax; call 0x439cc0 (WaveCloseWriteFile, 5 slots)
    ebx = waveCloseWriteFile(var_78, var_74, var_60, var_4c, sampleCount);   // 0x43a0f5: add esp, 0x14
    return ebx;                                         // 0x43a0f8: mov eax, ebx
}

// ===================================================================================
// Misc free functions, 0x43ad95..0x43afff
// ===================================================================================

// sub_43ad95, sub_43ade0, sub_43ade5, sub_43ae58: dead code (decision X6, _conventions.md). None of the four has a
// `call`/`jmp` to its address in docs/disasm/capone_text.dis, none is a slot in _vtables.json, and none of the VAs
// 0x43ad95 / 0x43ade0 / 0x43ade5 / 0x43ae58 occurs as a little-endian dword anywhere in Capone.EXE (no data pointer).
export const sub_43ad95 = unported('sub_43ad95'); // dead code (X6)
export const sub_43ade0 = unported('sub_43ade0'); // dead code (X6)
export const sub_43ade5 = unported('sub_43ade5'); // dead code (X6)
export const sub_43ae58 = unported('sub_43ae58'); // dead code (X6)

