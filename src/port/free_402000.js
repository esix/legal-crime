// free_402000.js — free functions (no owning class per _owners_final.json), batch B_402000.
// Strict port of: sub_402000, sub_402047, sub_402ca0, sub_402cd0, sub_402ce0, sub_402d30, sub_403165,
// sub_404920, sub_404fd8, sub_4051a0, sub_4052b5, sub_4052e0, sub_405305, sub_405328, sub_405360,
// sub_405381, sub_405766, sub_407830, sub_4078d2, sub_407932, sub_407a35, sub_407c20, sub_407ce7,
// sub_407d14, sub_407df3.
//
// Representations used in this file (_conventions.md §12):
//  - A `char*` / byte pointer that points INTO a game byte array (e.g. CGameInput_Packet.field_0xc + cursor)
//    is a typed-array view starting at that byte (callers pass `arr.subarray(off)`, §12b); `p[k]` is C `p[k]`.
//  - Win32 / DirectDraw structs (BITMAP, DDSURFACEDESC, DDCOLORKEY, BITMAPINFOHEADER, PALETTEENTRY) are
//    zeroInit({}, 'W32_...') objects (§12d) with the SDK byte offsets as `field_0xNN` keys.
//  - Raw byte memory (locked resource data, surface bits, the never-read BITMAPFILEHEADER) is a Uint8Array;
//    multi-byte reads go through rd16u / rd32 from mem.js (§12b).
//  - x87 values are X87 objects (§12a).
//  - Out-params (`lea eax,[ebp-x]; push eax` of a scalar local) are localRef() (§4).
//  - DirectDraw COM objects are host objects called through `obj.vtable[off](obj, ...)` (§5, §12d).
// <imports>
import { loadPictureBitmap } from "../host/gdi.js";
import { zeroInit } from "../runtime/layouts.js";
import { cbyte, hi16s, lo16s, localRef, rd16u, rd32, sbyteN, ult, unported } from "../runtime/mem.js";
import { CreateCompatibleDC, DeleteDC, DeleteObject, FindResourceA, GetObjectA, GetPixel, LoadResource, LockResource, OutputDebugStringA, SelectObject, SetPixel, StretchBlt, _lclose, _lopen, _lread } from "../runtime/win32.js";
import { add, sqrt } from "../runtime/x87.js";
import { strncpy, memmove, fprintf, crtFtoUint16, pow, fclose, fsopen, fflush, memset, malloc, free, msize } from "./crt.js";
import { sleepMs } from "./free_402d20.js";
// </imports>

// Port of sub_402000 — PseudoC-result/sub_402000.c; ghidra fcn.00402000.c (absent); disasm 0x402000
// Not a function: 0x402000..0x40200f is 16 zero bytes of section padding (reko Capone_TEXT_0000.asm line 2:
// "00402000 00 00 ..."); PseudoC decoded them as `add [eax],al` x8 and fell through into the CHudButton ctor
// sub_402010 (0x402010..0x402046). No `call 0x402000` exists in capone_text.dis and no code pointer refers to it.
// Not listed in _open_questions.md §X6; kept as a throwing stub because there is no code to port (spec gap reported).
export const sub_402000 = unported('sub_402000'); // not code: section padding, not an entry point

// Port of sub_402047 — PseudoC-result/sub_402047.c; ghidra fcn.00402047.c; disasm 0x402047
// Empty body (push ebp / mov ebp,esp / pop ebp / ret). Caller 0x414c7c sets ecx, but ecx is never read → no params.
/** Empty destructor body called by the HUD button dtor; does nothing. */
export function destructHudButtonBase() {
    // 0x40204b: ret
    return; // eax not set: original returns caller's stale eax
}

// Port of sub_402ca0 — PseudoC-result/sub_402ca0.c; ghidra fcn.00402ca0.c; disasm 0x402ca0
// Returns eax of sub_402cd0 (no params).
/** Returns the week length in game minutes (10080) via getMinutesPerWeek. */
export function getWeekLengthMinutes() {
    return getMinutesPerWeek(); // 0x402ca3: call 0x402cd0; eax passed through
}

// Port of sub_402cd0 — PseudoC-result/sub_402cd0.c; ghidra fcn.00402cd0.c; disasm 0x402cd0
/** Returns 10080, the number of game minutes in a week. */
export function getMinutesPerWeek() {
    return 0x2760; // 0x402cd3: mov eax, 0x2760
}

// Port of sub_403165 — PseudoC-result/sub_403165.c; ghidra fcn.00403165.c; disasm 0x403165
// cdecl (plain ret), 4 stack slots, each a packed dword of two int16 words (lo = [ebp+8+4k], hi = [ebp+0xa+4k]).
// Builds 4 corner points A[] from (s0,s1) and B[] from (s2,s3); returns the minimum over all 16 pairs of
// trunc16(sqrt(pow(dx,2) + pow(dy,2))), starting from 0x2710. Caller 0x4032f7 pushes edx:eax of two vt+0x18c calls.
/** Returns the minimum distance between the corners of two rectangles (capped at 10000). */
export function getMinRectCornerDistance(xRangeA, yRangeA, xRangeB, yRangeB) {
    let esi = 0x2710;                        // 0x40316e: mov esi, 0x2710
    // A[] at [ebp-0x3c] (stride 4: x at +0, y at +2) → A[2*i] = x, A[2*i+1] = y
    const A = new Int16Array(8);
    // B[] at [ebp-0x2c] (stride 4)
    const B = new Int16Array(8);
    A[0] = lo16s(xRangeA);                        // 0x403173..0x403177: ax = word [ebp+8]; [ebp-0x3c] = ax
    A[2] = lo16s(xRangeA);                        // 0x40317b: [ebp-0x38] = ax
    A[4] = hi16s(xRangeA);                        // 0x40317f..0x403183: ax = word [ebp+0xa]; [ebp-0x34] = ax
    A[6] = hi16s(xRangeA);                        // 0x403187: [ebp-0x30] = ax
    B[0] = lo16s(xRangeB);                        // 0x40318b..0x40318f: ax = word [ebp+0x10]; [ebp-0x2c] = ax
    B[2] = lo16s(xRangeB);                        // 0x403193: [ebp-0x28] = ax
    B[4] = hi16s(xRangeB);                        // 0x403197..0x40319b: ax = word [ebp+0x12]; [ebp-0x24] = ax
    B[6] = hi16s(xRangeB);                        // 0x40319f: [ebp-0x20] = ax
    A[1] = lo16s(yRangeA);                        // 0x4031a3..0x4031a7: ax = word [ebp+0xc]; [ebp-0x3a] = ax
    A[3] = hi16s(yRangeA);                        // 0x4031ab..0x4031af: cx = word [ebp+0xe]; [ebp-0x36] = cx
    A[5] = lo16s(yRangeA);                        // 0x4031b3: [ebp-0x32] = ax
    A[7] = hi16s(yRangeA);                        // 0x4031b7: [ebp-0x2e] = cx
    B[1] = lo16s(yRangeB);                        // 0x4031bb..0x4031bf: ax = word [ebp+0x14]; [ebp-0x2a] = ax
    B[3] = hi16s(yRangeB);                        // 0x4031c3..0x4031c7: cx = word [ebp+0x16]; [ebp-0x26] = cx
    B[5] = lo16s(yRangeB);                        // 0x4031cb: [ebp-0x22] = ax
    B[7] = hi16s(yRangeB);                        // 0x4031cf: [ebp-0x1e] = cx
    // 0x4031d3: word [ebp-0x1c] = 0 (i); loop test 0x403276..0x40327e: inc word; cmp word, 4; jb (unsigned 16-bit)
    for (let i = 0; i < 4; i = (i + 1) & 0xffff) {
        // 0x4031db..0x4031ed: [ebp-0x18] = &A[i].x, [ebp-0x14] = &A[i].y (index movsx word i * 4)
        const pAx = 2 * i;
        const pAy = 2 * i + 1;
        // 0x4031d9: xor ebx,ebx (j); loop test 0x403266..0x403270: inc bx; cmp bx, 4; jb (unsigned 16-bit)
        for (let j = 0; j < 4; j = (j + 1) & 0xffff) {
            // 0x4031f0..0x4031f5: push 0x40000000; push 0 → y = 2.0 (double)
            // 0x4031f7..0x40320b: ecx = movsx word A[i].x; edx = movsx word [ebp+j*4-0x2c] (B[j].x); sub ecx,edx (32-bit)
            const dx = (A[pAx] - B[2 * j]) | 0;
            // 0x403210..0x40321a: fild dword; fstp qword [esp] (int32 -> double, exact); call sub_469fd4 (pow, returns X87)
            const st0_1 = pow(dx, 2.0);
            // 0x403222..0x403237: push 2.0; ecx = movsx word A[i].y; edx = movsx word [ebp+j*4-0x2a] (B[j].y); sub
            const dy = (A[pAy] - B[2 * j + 1]) | 0;
            // 0x403246: fstp tbyte [ebp-0x10] (first pow result kept as the X87 value); 0x403249: call sub_469fd4
            const st0_2 = pow(dy, 2.0);
            // 0x403251: fld tbyte [ebp-0x10] → st0 = st0_1, st1 = st0_2
            // 0x403254: faddp st(1),st → st1 = st1 + st0 (one x87 rounding, §12a); pop
            // 0x403256: fsqrt (x87 sqrt on the 80-bit sum, §12a / §11 pow decision)
            const r = sqrt(add(st0_2, st0_1));
            const edi = crtFtoUint16(r);       // 0x403258: call sub_469eda (ST0 X87 → uint16 chop); 0x40325d: mov edi, eax
            if (lo16s(edi) < lo16s(esi)) {   // 0x40325f..0x403262: cmp di, si; jge (signed 16-bit)
                esi = edi;                   // 0x403264: mov esi, edi
            }
        }
    }
    return esi;                              // 0x403284: mov eax, esi
}

// Port of sub_404920 — PseudoC-result/sub_404920.c; ghidra fcn.00404920.c (absent); disasm 0x404920
// No params; returns al only (`mov al, 0x12`). No reference to 0x404920 exists in the binary.
/** Unreferenced stub that returns 0x12 in al. */
export function returnConst18() {
    return 0x12; // 0x404923: mov al, 0x12 (al-only; upper eax bits are the caller's stale eax)
}

// Port of sub_404fd8 — PseudoC-result/sub_404fd8.c; ghidra fcn.00404fd8.c; disasm 0x404fd8
// cdecl, 1 slot: s0 = char* (callers 0x40504d/0x40509e/0x4050ed pass CGameInput_Packet+0xc+cursor).
// Returns the count of leading spaces plus the length of the following non-space, non-NUL token.
// s0 is a byte view starting at the pointed-to byte (e.g. field_0xc.subarray(cursor), §12b).
/** Returns leading-space count plus the length of the next space-delimited token. */
export function measureNextToken(text) {
    const esi = text;                          // 0x404fdd: mov esi, [ebp+8]
    let ebx = 0;                             // 0x404fe0: xor ebx, ebx
    if (esi[0] === 0x20) {                   // 0x404fe2..0x404fe5: cmp byte [esi], 0x20; jne 0x404ff0
        let ecx = 0;                         // 0x404fe7: mov ecx, esi
        do {
            ecx = ecx + 1;                   // 0x404fe9: inc ecx
            ebx = (ebx + 1) | 0;             // 0x404fea: inc ebx
        } while (esi[ecx] === 0x20);         // 0x404feb..0x404fee: cmp byte [ecx], 0x20; je 0x404fe9
    }
    const cl = esi[ebx];                     // 0x404ff0: mov cl, [esi+ebx]
    if (cl !== 0 && cl !== 0x20) {           // 0x404ff3..0x404ffa: test cl,cl; je; cmp cl,0x20; je → 0x40500c
        let edx = ebx;                       // 0x404ffc..0x404ffe: mov edx, ebx; add edx, esi
        let al;
        do {
            edx = edx + 1;                   // 0x405000: inc edx
            ebx = (ebx + 1) | 0;             // 0x405001: inc ebx
            al = esi[edx];                   // 0x405002: mov al, [edx]
        } while (al !== 0 && al !== 0x20);   // 0x405004..0x40500a: test al,al; je 0x40500c; cmp al,0x20; jne 0x405000
    }
    return ebx;                              // 0x40500c: mov eax, ebx
}

// Port of sub_4051a0 — PseudoC-result/sub_4051a0.c; ghidra fcn.004051a0.c (absent); disasm 0x4051a0
// No params; returns 0. No reference to 0x4051a0 exists in the binary.
/** Unreferenced stub that returns 0. */
export function returnConstZero() {
    return 0; // 0x4051a3: xor eax, eax
}

// Port of sub_4052b5 — PseudoC-result/sub_4052b5.c; ghidra fcn.004052b5.c (absent); disasm 0x4052b5
// __thiscall, ret 4: arg1 = ecx (object with FILE* at +0x4), s0 = value whose low byte is written.
// UNVERIFIED: owning class unknown — no vtable or call references 0x4052b5; field names follow the byte offsets
// (+0x4 FILE*, +0x8 char[0x20] name) of the unreferenced text-file output object (sub_405328/sub_405360/sub_405381).
/** Writes a signed byte followed by a space to the text log file. */
export function writeTextLogInt8(textLog, value) {
    // 0x4052bc..0x4052c0: movsx eax, byte [ebp+8]; cwde
    // 0x4052c1..0x4052cd: push eax; push 0x476538 ("%d ", _globals.md); push dword [this+0x4]; call sub_46950c (fprintf)
    return fprintf(textLog.field_0x4, 0x476538, sbyteN(value, 0)); // eax = fprintf result (add esp,0xc; ret 4)
}

// Port of sub_4052e0 — PseudoC-result/sub_4052e0.c; ghidra fcn.004052e0.c (absent); disasm 0x4052e0
// __thiscall, ret 4: arg1 = ecx (FILE* at +0x4), s0 = value whose low word is written.
// UNVERIFIED: owning class unknown (no references to 0x4052e0); see sub_4052b5.
/** Writes a signed word followed by a space to the text log file. */
export function writeTextLogInt16(textLog, value) {
    // 0x4052e7: movsx eax, word [ebp+8]
    // 0x4052eb..0x4052f7: push eax; push 0x476538 ("%d "); push dword [this+0x4]; call sub_46950c (fprintf)
    return fprintf(textLog.field_0x4, 0x476538, lo16s(value));
}

// Port of sub_405305 — PseudoC-result/sub_405305.c; ghidra fcn.00405305.c (absent); disasm 0x405305
// __thiscall, ret 4: arg1 = ecx (FILE* at +0x4), s0 = int32 value.
// UNVERIFIED: owning class unknown (no references to 0x405305); see sub_4052b5.
/** Writes a long followed by a space to the text log file. */
export function writeTextLogInt32(textLog, value) {
    // 0x40530c..0x40531a: push dword [ebp+8]; push 0x47653c ("%ld "); push dword [this+0x4]; call sub_46950c (fprintf)
    return fprintf(textLog.field_0x4, 0x47653c, value);
}

// Port of sub_405328 — PseudoC-result/sub_405328.c; ghidra fcn.00405328.c (absent); disasm 0x405328
// __thiscall, plain ret: arg1 = ecx. Writes "\n", flushes and closes the FILE* at +0x4.
// UNVERIFIED: owning class unknown (no references to 0x405328); see sub_4052b5.
/** Writes a newline, flushes and closes the text log file. */
export function closeTextLog(textLog) {
    // 0x40532f..0x40533c: push 0x476541 ("\n"); [ebp-4] = &this->+0x4; push dword [this+0x4]; call sub_46950c (fprintf)
    fprintf(textLog.field_0x4, 0x476541);
    fflush(textLog.field_0x4);              // 0x405341..0x405346: push dword [[ebp-4]]; call sub_46b24c (fflush)
    return fclose(textLog.field_0x4);       // 0x40534b..0x405350: push dword [[ebp-4]]; call sub_46ae64 (fclose); eax kept
}

// Port of sub_405360 — PseudoC-result/sub_405360.c; ghidra fcn.00405360.c (absent); disasm 0x405360
// __thiscall, ret 4: arg1 = ecx, s0 = source char*. strncpy(this+0x8, s0, 0x20).
// UNVERIFIED: owning class unknown (no references to 0x405360); +0x8 taken as an embedded char array (Int8Array).
/** Copies up to 32 chars of the file name into the text log object. */
export function setTextLogFileName(textLog, fileName) {
    // 0x405367..0x405373: push 0x20; push [ebp+8]; push this+0x8; call sub_469170 (strncpy)
    return strncpy(textLog.field_0x8, fileName, 0x20); // eax = strncpy result (dst)
}

// Port of sub_405381 — PseudoC-result/sub_405381.c; ghidra fcn.00405381.c (absent); disasm 0x405381
// __thiscall, plain ret: arg1 = ecx. Opens this+0x8 with _fsopen(name, "at", 0x10) into +0x4, retrying with
// sub_408a60(0x32) until it succeeds.
// UNVERIFIED: owning class unknown (no references to 0x405381); see sub_4052b5.
/** Opens the text log file for shared append, retrying every 50 ms until it succeeds. */
export function openTextLogAppend(textLog) {
    const edi = textLog;                        // 0x405388: mov edi, ecx
    const name = edi.field_0x8;              // 0x405391/0x405395: [ebp-4] = edi+0x8
    // 0x40538a..0x405398: push 0x10; push 0x476543 ("at"); push edi+0x8; call sub_46b1ec (_fsopen)
    let eax = fsopen(name, 0x476543, 0x10);
    edi.field_0x4 = eax;                     // 0x4053a0: mov [edi+0x4], eax
    if (!eax) {                              // 0x4053a3..0x4053a5: test eax,eax; jne 0x4053cd
        const ebx = name;                    // 0x4053a7: mov ebx, [ebp-4]
        do {
            sleepMs(0x32);                // 0x4053ad..0x4053b4: push 0x32; call sub_408a60; add esp,4
            eax = fsopen(ebx, 0x476543, 0x10); // 0x4053b7..0x4053c4: push 0x10; push "at"; push ebx; call _fsopen
            edi.field_0x4 = eax;             // 0x4053c7: mov [esi], eax (esi = edi+0x4)
        } while (!eax);                      // 0x4053c9..0x4053cb: test eax,eax; je 0x4053ad
    }
    return eax;                              // 0x4053cd..0x4053d3: eax = last _fsopen result
}

// Port of sub_405766 — PseudoC-result/sub_405766.c; ghidra fcn.00405766.c; disasm 0x405766
// Empty body. Caller 0x419883 sets ecx = CApp+0xd450, but ecx is never read → no params.
/** Empty destructor body for the CApp config sub-object; does nothing. */
export function destructAppConfig() {
    // 0x40576a: ret
    return; // eax not set: original returns caller's stale eax
}

// Port of sub_407830 — PseudoC-result/sub_407830.c; ghidra fcn.00407830.c; disasm 0x407830
// cdecl: s0 = IDirectDraw*, s1 = bitmap name. Loads a picture (loadPictureBitmap), creates an offscreen surface of its
// size through s0->vt[0x18] (CreateSurface), copies the bitmap in (sub_407932) and returns the surface (or 0).
// s2, s3: every caller pushes 4 slots (_abi.json slots_pushed_by_callers {4: 30}); the body reads only
// [ebp+8] and [ebp+0xc], so s2/s3 are never read (§7a: one param per pushed slot).
/** Loads a bitmap into a new offscreen DirectDraw surface and returns it (or 0). */
export function ddLoadBitmap(directDraw, bitmapName, unused1, unused2) {
    // 0x40783a..0x407845: the original called the XOR-BMP file loader sub_468ed0 here
    const ebx = loadPictureBitmap(bitmapName);
    if (!ebx) {                              // 0x407847..0x407849: test ebx,ebx; je 0x4078a8
        return 0;                            // 0x4078a8: xor eax, eax
    }
    // BITMAP at [ebp-0x88] (0x18 bytes): +0x4 bmWidth ([ebp-0x84]), +0x8 bmHeight ([ebp-0x80])
    // UNVERIFIED: stack-uninitialised in the original; if GetObjectA fails the original reads stack garbage (0 here)
    const bm = zeroInit({}, 'W32_BITMAP');   // §12d
    GetObjectA(ebx, 0x18, bm);               // 0x40784b..0x407855: push &bm; push 0x18; push ebx; call [0x401f3c] GetObjectA
    // DDSURFACEDESC at [ebp-0x70] (0x6c bytes)
    const ddsd = zeroInit({}, 'W32_DDSURFACEDESC'); // §12d
    memset(ddsd, 0, 0x6c);               // 0x40785b..0x407863: push 0x6c; push 0; push &ddsd; call sub_46b37c (memset)
    ddsd.field_0x0 = 0x6c;                   // 0x407868: [ebp-0x70] = 0x6c (dwSize)
    ddsd.field_0x4 = 7;                      // 0x40786f: [ebp-0x6c] = 7 (dwFlags)
    ddsd.field_0x68 = 0x40;                  // 0x407876: [ebp-0x8] = 0x40 (ddsCaps.dwCaps, +0x68)
    ddsd.field_0xc = bm.field_0x4;           // 0x40787d..0x407883: [ebp-0x64] = [ebp-0x84] (dwWidth = bmWidth)
    ddsd.field_0x8 = bm.field_0x8;           // 0x407886..0x407889: [ebp-0x68] = [ebp-0x80] (dwHeight = bmHeight)
    // [ebp-0x4]: stack-uninitialised in the original, but read (0x4078b8, 0x4078ca) only after CreateSurface
    // returned DD_OK (0x4078a4 test eax,eax; je 0x4078af), which stores the new surface through it.
    const pdds = localRef(0);
    // 0x40788f..0x4078a1: push 0; push &pdds; push &ddsd; push s0; call [[s0]+0x18]
    if (directDraw.createSurface(ddsd, pdds, 0)) { // 0x4078a4..0x4078a6: test eax,eax; je 0x4078af
        return 0;                            // 0x4078a8: xor eax, eax
    }
    // 0x4078af..0x4078bb: push 0 x4; push ebx; push [ebp-4]; call sub_407932
    ddCopyBitmap(pdds.get(), ebx, 0, 0, 0, 0);
    DeleteObject(ebx);                       // 0x4078c0..0x4078c1: push ebx; call [0x401f5c] DeleteObject
    return pdds.get();                       // 0x4078ca: mov eax, [ebp-4]
}

// Port of sub_4078d2 — PseudoC-result/sub_4078d2.c; ghidra fcn.004078d2.c (absent); disasm 0x4078d2
// cdecl: s0 = IDirectDrawSurface*, s1 = bitmap name. Reloads the bitmap into s0. No reference to 0x4078d2 exists.
/** Reloads a bitmap into an existing DirectDraw surface; returns an HRESULT. */
export function ddReloadBitmap(surface, bitmapName) {
    const ebx = loadPictureBitmap(bitmapName);              // 0x4078d7..0x4078e2: was the BMP file loader sub_468ed0
    if (!ebx) {                              // 0x4078e4..0x4078e6: test ebx,ebx; jne 0x4078fd
        OutputDebugStringA(0x47687c);        // 0x4078e8..0x4078ed: "handle is null\n" (_globals.md)
        return 0x80004005 | 0;               // 0x4078f3: mov eax, 0x80004005 (E_FAIL)
    }
    // 0x4078fd..0x407909: push 0 x4; push ebx; push [ebp+8]; call sub_407932
    const var_4 = ddCopyBitmap(surface, ebx, 0, 0, 0, 0);
    if (var_4) {                             // 0x407911..0x407916: test eax,eax; mov [ebp-4],eax; je 0x407923
        OutputDebugStringA(0x47688c);        // 0x407918..0x40791d: "ddcopybitmap failed\n" (_globals.md)
    }
    DeleteObject(ebx);                       // 0x407923..0x407924: push ebx; call [0x401f5c] DeleteObject
    return var_4;                            // 0x40792a: mov eax, [ebp-4]
}

// Port of sub_407932 — PseudoC-result/sub_407932.c; ghidra fcn.00407932.c; disasm 0x407932
// cdecl, 6 slots: s0 = IDirectDrawSurface*, s1 = HBITMAP, s2 = x, s3 = y, s4 = dx, s5 = dy.
// StretchBlt the bitmap onto the surface (DDCopyBitmap). Returns the HRESULT of s0->vt[0x44] (GetDC) or E_FAIL.
/** StretchBlts a GDI bitmap onto a DirectDraw surface; returns an HRESULT. */
export function ddCopyBitmap(surface, bitmap, srcX, srcY, srcWidth, srcHeight) {
    const esi = surface;                          // 0x40793e: mov esi, [ebp+8]
    let ebx = srcWidth;                            // 0x407941: mov ebx, [ebp+0x18]
    let edi = srcHeight;                            // 0x407944: mov edi, [ebp+0x1c]
    if (bitmap === 0 || !esi) {                  // 0x407947..0x40794f: cmp [ebp+0xc],0; je; test esi,esi; jne 0x40795d
        return 0x80004005 | 0;               // 0x407951: mov eax, 0x80004005
    }
    esi.restore();                   // 0x40795d..0x407960: push esi; call [[esi]+0x6c] (Restore)
    const hdcImage = CreateCompatibleDC(0);  // 0x407963..0x407965: push 0; call [0x401f38]; [ebp-0x90] = eax
    if (!hdcImage) {                         // 0x40796b..0x407973: test eax,eax; jne 0x407980
        OutputDebugStringA(0x4768a1);        // 0x407975..0x40797a: push 0x4768a1; call [0x401f10]
    }
    SelectObject(hdcImage, bitmap);              // 0x407980..0x407989: push [ebp+0xc]; push [ebp-0x90]; call [0x401f70]
    // BITMAP at [ebp-0x88]: +0x4 bmWidth ([ebp-0x84]), +0x8 bmHeight ([ebp-0x80])
    // UNVERIFIED: stack-uninitialised in the original; if GetObjectA fails the original reads stack garbage (0 here)
    const bm = zeroInit({}, 'W32_BITMAP');   // §12d
    GetObjectA(bitmap, 0x18, bm);                // 0x40798f..0x40799b: push &bm; push 0x18; push [ebp+0xc]; call [0x401f3c]
    let ecx;
    if (ebx === 0) {                         // 0x4079a1..0x4079a3: test ebx,ebx; jne 0x4079ad
        ecx = bm.field_0x4;                  // 0x4079a5: mov ecx, [ebp-0x84]
    } else {
        ecx = ebx;                           // 0x4079ad: mov ecx, ebx
    }
    ebx = ecx;                               // 0x4079af: mov ebx, ecx
    let edx;
    if (edi === 0) {                         // 0x4079b1..0x4079b3: test edi,edi; jne 0x4079ba
        edx = bm.field_0x8;                  // 0x4079b5: mov edx, [ebp-0x80]
    } else {
        edx = edi;                           // 0x4079ba: mov edx, edi
    }
    edi = edx;                               // 0x4079bc: mov edi, edx
    // DDSURFACEDESC at [ebp-0x70]; not memset in the original (other members are stack garbage until
    // GetSurfaceDesc fills them). UNVERIFIED: the unset members are 0 here.
    const ddsd = zeroInit({}, 'W32_DDSURFACEDESC'); // §12d
    ddsd.field_0x0 = 0x6c;                   // 0x4079be: [ebp-0x70] = 0x6c (dwSize)
    ddsd.field_0x4 = 6;                      // 0x4079c5: [ebp-0x6c] = 6 (dwFlags)
    esi.getSurfaceDesc(ddsd);             // 0x4079cc..0x4079d3: push &ddsd; push esi; call [[esi]+0x58] (GetSurfaceDesc)
    // [ebp-0x8c]: stack-uninitialised in the original, but read (0x407a07, 0x407a13) only when GetDC returned
    // DD_OK (0x4079e3 test eax,eax; 0x4079e8 jne 0x407a1f), which stores the HDC through it.
    const hdc = localRef(0);
    const var_4 = esi.getDC(hdc); // 0x4079d6..0x4079e0: push &hdc; push esi; call [[esi]+0x44] (GetDC)
    if (var_4 === 0) {                       // 0x4079e3..0x4079e8: test eax,eax; mov [ebp-4],eax; jne 0x407a1f
        // 0x4079ea..0x407a0d: push 0xcc0020 (SRCCOPY); push edi; push ebx; push [ebp+0x14]; push [ebp+0x10];
        // push [ebp-0x90]; push [ebp-0x68] (dwHeight); push [ebp-0x64] (dwWidth); push 0; push 0; push hdc
        StretchBlt(hdc.get(), 0, 0, ddsd.field_0xc, ddsd.field_0x8, hdcImage, srcX, srcY, ebx, edi, 0xcc0020);
        esi.releaseDC(hdc.get());    // 0x407a13..0x407a1c: push [ebp-0x8c]; push esi; call [[esi]+0x68] (ReleaseDC)
    }
    DeleteDC(hdcImage);                      // 0x407a1f..0x407a25: push [ebp-0x90]; call [0x401f44]
    return var_4;                            // 0x407a2b: mov eax, [ebp-4]
}

// Port of sub_407a35 — PseudoC-result/sub_407a35.c; ghidra fcn.00407a35.c (absent); disasm 0x407a35
// cdecl: s0 = IDirectDraw*, s1 = bitmap name (resource or file). Builds a 332 default palette, overrides it with the
// bitmap's colour table (resource via FindResourceA/LoadResource/LockResource, else file via _lopen/_lread), and
// returns the palette created by s0->vt[0x14] (CreatePalette). No reference to 0x407a35 exists in the binary.
/** Creates a DirectDraw palette from a bitmap's colour table (resource or file). */
export function ddLoadPalette(directDraw, bitmapName) {
    // PALETTEENTRY ape[256] at [ebp-0x438] (+0 peRed, +1 peGreen, +2 peBlue, +3 peFlags; §12d W32_PALETTEENTRY).
    // Byte offset k into ape[] is entry k >> 2, member k & 3.
    const ape = Array.from({ length: 256 }, () => zeroInit({}, 'W32_PALETTEENTRY'));
    // BITMAPFILEHEADER at [ebp-0x38] (0xe bytes): no W32 layout; filled by _lread and never read → raw bytes (§12c)
    const bf = new Uint8Array(0xe);
    // BITMAPINFOHEADER at [ebp-0x28]: +0 biSize, +0xe biBitCount, +0x20 biClrUsed (§12d). Stack-uninitialised in the
    // original; only read after _lread filled it.
    const bi = zeroInit({}, 'W32_BITMAPINFOHEADER');
    const ddpal = localRef(0);               // [ebp-0x440]; UNVERIFIED: stack-uninitialised in original
    let esi = 0;                             // 0x407a41: xor esi, esi
    let edi = 3;                             // 0x407a43: lea edi, [ebp-0x435] (= &ape[0].peFlags) → byte offset 3
    // 0x407a49: jmp 0x407b30
    do {
        let ecx = (esi >> 5) & 7;            // 0x407b30..0x407b35: mov ecx,esi; sar ecx,5; and ecx,7
        ape[(edi - 3) >> 2].field_0x0 = ((Math.imul(ecx, 0xff) / 7) | 0) & 0xff;  // 0x407b3b..0x407b49: imul eax,ecx,0xff; idiv 7; [edi-3] = al
        const edx = (esi >> 2) & 7;          // 0x407b4c..0x407b51: mov edx,esi; sar edx,2; and edx,ecx(7)
        ape[(edi - 2) >> 2].field_0x1 = ((Math.imul(edx, 0xff) / 7) | 0) & 0xff;  // 0x407b53..0x407b5c: imul; idiv 7; [edi-2] = al
        ecx = esi & 3;                       // 0x407b5f..0x407b61: mov ecx,esi; and ecx,3
        ape[(edi - 1) >> 2].field_0x2 = ((Math.imul(ecx, 0xff) / 3) | 0) & 0xff;  // 0x407b67..0x407b75: imul; idiv 3; [edi-1] = al
        ape[edi >> 2].field_0x3 = 0;         // 0x407b78: mov byte [edi], 0
        edi = edi + 4;                       // 0x407b7b: add edi, 4
        esi = (esi + 1) | 0;                 // 0x407b7e: inc esi
    } while (ult(esi, 0x100));               // 0x407b7f..0x407b85: cmp esi,0x100; jb 0x407b30
    // 0x407b87: jmp 0x407a4e
    let n;
    if (bitmapName !== 0) {                          // 0x407a4e..0x407a52: cmp [ebp+0xc],0; je 0x407a6f
        // 0x407a54..0x407a5b: push 2 (RT_BITMAP); push [ebp+0xc]; push 0; call [0x401ef8] FindResourceA
        const h = FindResourceA(0, bitmapName, 2);
        if (h) {                             // 0x407a61..0x407a69: test eax,eax; [ebp-0x43c] = eax; jne 0x407b8c
            // 0x407b8c..0x407b94: push [ebp-0x43c]; push 0; call [0x401f08] LoadResource
            // 0x407b9a..0x407ba1: push eax; call [0x401f0c] LockResource; mov ebx, eax
            const ebx = LockResource(LoadResource(0, h)); // locked resource memory: raw bytes, a Uint8Array (§12b)
            if (!ebx) {                      // 0x407ba3..0x407ba5: test ebx,ebx; jne 0x407bb2
                OutputDebugStringA(0x4768bd); // 0x407ba7..0x407bac: "lock resource failed\n" (_globals.md)
            }
            // 0x407bb2..0x407bb4: mov edx, [ebx]; add edx, ebx (colour table = lpbi + biSize)
            // UNVERIFIED: when ebx is NULL the original faults reading address 0 here; rd32 throws instead.
            const edx = rd32(ebx, 0);        // byte offset of the colour table inside ebx
            let ax = 0;
            if (!ebx || ult(rd32(ebx, 0), 0x28) // 0x407bb6..0x407bbd: test ebx,ebx; je; cmp [ebx],0x28; jb (unsigned)
                || (ax = rd16u(ebx, 0xe)) > 8) { // 0x407bbf..0x407bc7: mov ax, word [ebx+0xe]; cmp ax,8; jbe (unsigned)
                n = 0;                       // 0x407bc9: xor edi, edi
            } else if (rd32(ebx, 0x20) === 0) { // 0x407bcd..0x407bd1: cmp [ebx+0x20],0; jne 0x407be4
                n = 1 << (ax & 0xffff);      // 0x407bd3..0x407be0: mov edi,1; mov ecx,eax; and ecx,0xffff; shl edi,cl
            } else {
                n = rd32(ebx, 0x20);         // 0x407be4: mov edi, [ebx+0x20]
            }
            esi = 0;                         // 0x407be7: xor esi, esi
            if (n > 0) {                     // 0x407be9..0x407beb: cmp edi,esi; jle 0x407b06 (signed)
                let d = 3;                   // 0x407bf1: lea ebx, [ebp-0x435] (= &ape[0].peFlags) → byte offset 3
                let eax = edx;               // 0x407bf7: mov eax, edx
                // UNVERIFIED: original writes past the end of ape[] (and reads past the resource) here when n
                // (biClrUsed) > 256 (no bound check); here ape[256..] is undefined / cbyte throws.
                for (;;) {
                    ape[(d - 3) >> 2].field_0x0 = cbyte(ebx, eax + 2); // 0x407bf9..0x407bfc: cl = [eax+2]; [ebx-3] = cl
                    ape[(d - 2) >> 2].field_0x1 = cbyte(ebx, eax + 1); // 0x407bff..0x407c02: cl = [eax+1]; [ebx-2] = cl
                    ape[(d - 1) >> 2].field_0x2 = cbyte(ebx, eax);     // 0x407c05..0x407c07: cl = [eax]; [ebx-1] = cl
                    ape[d >> 2].field_0x3 = 0;   // 0x407c0a: mov byte [ebx], 0
                    d = d + 4;               // 0x407c0d: add ebx, 4
                    eax = eax + 4;           // 0x407c10: add eax, 4
                    esi = (esi + 1) | 0;     // 0x407c13: inc esi
                    if (esi >= n) break;     // 0x407c14..0x407c16: cmp esi,edi; jge 0x407b06 (signed)
                }                            // 0x407c1c: jmp 0x407bf9
            }
            // → 0x407b06
            directDraw.createPalette(4, ape, ddpal, 0); // 0x407b06..0x407b20: push 0; push &ddpal; push ape; push 4; push s0
            return ddpal.get();              // 0x407b23: mov eax, [ebp-0x440]
        }
    }
    if (bitmapName !== 0) {                          // 0x407a6f..0x407a73: cmp [ebp+0xc],0; je 0x407b06
        const ebx = _lopen(bitmapName, 0);           // 0x407a79..0x407a84: push 0; push [ebp+0xc]; call [0x401efc]; mov ebx,eax
        if ((ebx | 0) !== -1) {              // 0x407a86..0x407a89: cmp ebx,-1; je 0x407b06
            _lread(ebx, bf, 0xe);            // 0x407a8b..0x407a92: push 0xe; push &bf; push ebx; call [0x401f00]
            _lread(ebx, bi, 0x28);           // 0x407a98..0x407a9f: push 0x28; push &bi; push ebx; call [0x401f00]
            _lread(ebx, ape, 0x400);         // 0x407aa5..0x407ab2: push 0x400; push ape; push ebx; call [0x401f00]
            _lclose(ebx);                    // 0x407ab8..0x407ab9: push ebx; call [0x401f04]
            let ax = 0;
            if ((bi.field_0x0 | 0) !== 0x28  // 0x407abf..0x407ac3: cmp [ebp-0x28],0x28 (biSize); jne 0x407acf
                || (ax = bi.field_0xe) > 8) { // 0x407ac5..0x407acd: mov ax, [ebp-0x1a] (biBitCount, u16); cmp ax,8; jbe (unsigned)
                n = 0;                       // 0x407acf: xor edi, edi
            } else if (bi.field_0x20 === 0) { // 0x407ad3..0x407ad7: cmp [ebp-0x8],0 (biClrUsed); jne 0x407ae5
                n = 1 << ax;                 // 0x407ad9..0x407ae1: mov edi,1; movzx ecx,ax; shl edi,cl
            } else {
                n = bi.field_0x20 | 0;       // 0x407ae5: mov edi, [ebp-0x8] (compared signed below)
            }
            esi = 0;                         // 0x407ae8: xor esi, esi
            if (n > 0) {                     // 0x407aea..0x407aec: cmp edi,esi; jle 0x407b06 (signed)
                let b = 2;                   // 0x407aee: lea ebx, [ebp-0x436] (= &ape[0].peBlue) → byte offset 2
                // UNVERIFIED: original reads/writes past the end of ape[] here when n (biClrUsed) > 256 (no bound
                // check); here ape[256..] is undefined and the access throws.
                do {
                    const al = ape[(b - 2) >> 2].field_0x0; // 0x407af4: mov al, [ebx-2]
                    const cl = ape[b >> 2].field_0x2;       // 0x407af7: mov cl, [ebx]
                    ape[(b - 2) >> 2].field_0x0 = cl;       // 0x407af9: mov [ebx-2], cl
                    ape[b >> 2].field_0x2 = al;             // 0x407afc: mov [ebx], al
                    b = b + 4;               // 0x407afe: add ebx, 4
                    esi = (esi + 1) | 0;     // 0x407b01: inc esi
                } while (esi < n);           // 0x407b02..0x407b04: cmp esi,edi; jl 0x407af4 (signed)
            }
        }
    }
    // 0x407b06..0x407b20: push 0; push &ddpal; push ape; push 4 (DDPCAPS_8BIT); push s0; call [[s0]+0x14] (CreatePalette)
    directDraw.createPalette(4, ape, ddpal, 0);
    return ddpal.get();                      // 0x407b23: mov eax, [ebp-0x440]
}

// Port of sub_407c20 — PseudoC-result/sub_407c20.c; ghidra fcn.00407c20.c; disasm 0x407c20
// cdecl: s0 = IDirectDrawSurface*, s1 = COLORREF (CLR_INVALID = -1 skips the GDI pixel write).
// Returns the surface's physical value of colour s1 read from pixel (0,0) (DDColorMatch), or -1 if Lock fails.
/** Returns the surface's physical pixel value for an RGB colour, or -1 on failure. */
export function ddColorMatch(surface, rgbColor) {
    const ebx = surface;                          // 0x407c29: mov ebx, [ebp+8]
    let edi = -1;                            // 0x407c2c: mov edi, 0xffffffff
    // [ebp-0x70]: stack-uninitialised in the original, but every read (0x407c4a, 0x407c5d, 0x407c66, 0x407ccc,
    // 0x407cd5) follows a GetDC that returned DD_OK (jne at 0x407c44 / 0x407cc3), which stores the HDC through it.
    const hdc = localRef(0);
    let rgbT = 0;                            // [ebp-0x74]; UNVERIFIED: stack garbage in original if the first GetDC fails
    if ((rgbColor | 0) !== edi) {                  // 0x407c31..0x407c36: mov ecx,[ebp+0xc]; cmp ecx,edi; je 0x407c6f
        if (ebx.getDC(hdc) === 0) { // 0x407c38..0x407c44: push &hdc; push ebx; call [[ebx]+0x44] (GetDC); jne
            rgbT = GetPixel(hdc.get(), 0, 0); // 0x407c46..0x407c53: push 0; push 0; push hdc; call [0x401f4c]; [ebp-0x74]=eax
            SetPixel(hdc.get(), 0, 0, rgbColor);   // 0x407c56..0x407c60: push [ebp+0xc]; push 0; push 0; push hdc; call [0x401f48]
            ebx.releaseDC(hdc.get()); // 0x407c66..0x407c6c: push hdc; push ebx; call [[ebx]+0x68] (ReleaseDC)
        }
    }
    // DDSURFACEDESC at [ebp-0x6c]: +0x24 lpSurface ([ebp-0x48]), +0x54 = ddpfPixelFormat (+0x48) .dwRGBBitCount (+0xc)
    // ([ebp-0x18]). Members other than dwSize are stack garbage until Lock fills them; they are read (0x407c94,
    // 0x407c9e) only when Lock returned DD_OK (0x407c90 test esi,esi; jne 0x407cb1), so the zeros are never observed.
    const ddsd = zeroInit({}, 'W32_DDSURFACEDESC'); // §12d
    ddsd.field_0x0 = 0x6c;                   // 0x407c6f: [ebp-0x6c] = 0x6c (dwSize)
    let esi;
    do {
        // 0x407c76..0x407c83: push 0; push 0; push &ddsd; push 0; push ebx; call [[ebx]+0x64] (Lock)
        esi = ebx.lock(0, ddsd, 0, 0);
    } while ((esi | 0) === (0x8876021c | 0)); // 0x407c86..0x407c8e: cmp esi, 0x8876021c (DDERR_WASSTILLDRAWING); je
    if (esi === 0) {                         // 0x407c90..0x407c92: test esi,esi; jne 0x407cb1
        // 0x407c94..0x407c97: mov ecx, [ebp-0x48]; mov edi, [ecx]
        // lpSurface is raw surface memory: a Uint8Array supplied by the host Lock shim (§12b rd32)
        edi = rd32(ddsd.field_0x24, 0);
        const edx = ((1 << ddsd.field_0x48.field_0xc) - 1) | 0; // 0x407c99..0x407ca3: mov edx,1; mov ecx,[ebp-0x18]; shl edx,cl; dec edx
        edi = edi & edx;                     // 0x407ca4: and edi, edx
        ebx.unlock(0);            // 0x407ca6..0x407cab: push 0; push ebx; call [[ebx]+0x80] (Unlock)
    }
    if ((rgbColor | 0) !== -1) {                   // 0x407cb1..0x407cb5: cmp [ebp+0xc],-1; je 0x407cde
        if (ebx.getDC(hdc) === 0) { // 0x407cb7..0x407cc3: push &hdc; push ebx; call [[ebx]+0x44]; jne
            SetPixel(hdc.get(), 0, 0, rgbT); // 0x407cc5..0x407ccf: push [ebp-0x74]; push 0; push 0; push hdc; call [0x401f48]
            ebx.releaseDC(hdc.get()); // 0x407cd5..0x407cdb: push hdc; push ebx; call [[ebx]+0x68] (ReleaseDC)
        }
    }
    return edi;                              // 0x407cde: mov eax, edi
}

// Port of sub_407ce7 — PseudoC-result/sub_407ce7.c; ghidra fcn.00407ce7.c; disasm 0x407ce7
// cdecl: s0 = IDirectDrawSurface*, s1 = COLORREF. Sets the source colour key to sub_407c20(s0, s1) (DDSetColorKey).
/** Sets the surface's source-blit colour key to the given RGB colour. */
export function ddSetColorKey(surface, rgbColor) {
    const ebx = surface;                          // 0x407cee: mov ebx, [ebp+8]
    const eax = ddColorMatch(ebx, rgbColor);         // 0x407cf1..0x407cf5: push [ebp+0xc]; push ebx; call sub_407c20
    // DDCOLORKEY at [ebp-0x8]: +0x0 dwColorSpaceLowValue, +0x4 dwColorSpaceHighValue
    const ddck = zeroInit({}, 'W32_DDCOLORKEY'); // §12d
    ddck.field_0x0 = eax;                    // 0x407cfa: mov [ebp-0x8], eax
    ddck.field_0x4 = eax;                    // 0x407cfd: mov [ebp-0x4], eax
    // 0x407d03..0x407d0c: push &ddck; push 8 (DDCKEY_SRCBLT); push ebx; call [[ebx]+0x74] (SetColorKey)
    return ebx.setColorKey(8, ddck);   // eax of the virtual call is returned
}

// Port of sub_407d14 — PseudoC-result/sub_407d14.c; ghidra fcn.00407d14.c; disasm 0x407d14
// cdecl: s0 = IDirectDrawSurface*, s1 = x, s2 = y. Returns GetPixel(hdc, x, y) of the surface's DC.
/** Returns the GDI colour of the surface pixel at (x, y). */
export function getSurfacePixel(surface, x, y) {
    const ebx = surface;                          // 0x407d1a: mov ebx, [ebp+8]
    let esi = 0;                             // UNVERIFIED: esi is not set when GetDC fails; original returns caller's stale esi
    // [ebp-0x4]: stack-uninitialised in the original, but read (0x407d31, 0x407d3c) only when GetDC returned
    // DD_OK (0x407d29 jne 0x407d45), which stores the HDC through it.
    const hdc = localRef(0);
    if (ebx.getDC(hdc) === 0) {  // 0x407d1d..0x407d29: push &hdc; push ebx; call [[ebx]+0x44] (GetDC); jne
        esi = GetPixel(hdc.get(), x, y);   // 0x407d2b..0x407d3a: push [ebp+0x10]; push [ebp+0xc]; push hdc; call [0x401f4c]
        ebx.releaseDC(hdc.get());    // 0x407d3c..0x407d42: push hdc; push ebx; call [[ebx]+0x68] (ReleaseDC)
    }
    return esi;                              // 0x407d45: mov eax, esi
}

// Port of sub_407df3 — PseudoC-result/sub_407df3.c; ghidra fcn.00407df3.c (absent); disasm 0x407df3
// __thiscall, ret 4: arg1 = ecx (CDib), s0 = source CDib. Frees this blob and replaces it with a copy of the
// source blob (CDib assignment). No reference to 0x407df3 exists in the binary.
/** Replaces this DIB's data blob with a freshly allocated copy of the source's. */
export function assignDibBlob(dib, sourceDib) {
    const ebx = dib;                        // 0x407dfb: mov ebx, ecx
    const esi = sourceDib;                          // 0x407dfd: mov esi, [ebp+8]
    const ecx = ebx.field_0x4;               // 0x407e00: mov ecx, [ebx+0x4]
    if (ecx) {                               // 0x407e03..0x407e05: test ecx,ecx; je 0x407e10
        free(ecx);                     // 0x407e07..0x407e08: push ecx; call sub_46b5c0 (free)
    }
    // 0x407e10..0x407e18: [ebp-4] = &esi->+0x4; push [esi+0x4]; call sub_46b768 (_msize)
    // 0x407e20..0x407e26: push eax; call sub_46b418 (malloc); mov [ebx+0x4], eax
    ebx.field_0x4 = malloc(msize(esi.field_0x4));
    // 0x407e29..0x407e33: push [esi+0x4]; call sub_46b768 (_msize)
    // 0x407e36..0x407e3f: push eax; push [esi+0x4]; push [ebx+0x4]; call sub_469380 (memmove)
    const n = msize(esi.field_0x4);
    memmove(ebx.field_0x4, esi.field_0x4, n);
    return ebx;                              // 0x407e47: mov eax, ebx
}
