// free_402000.js — free functions (no owning class per _owners_final.json), batch B_402000.
// Strict port of: sub_402000, sub_402047, sub_402ca0, sub_402cd0, sub_402ce0, sub_402d30, sub_403165,
// sub_404920, sub_404fd8, sub_4051a0, sub_4052b5, sub_4052e0, sub_405305, sub_405328, sub_405360,
// sub_405381, sub_405766, sub_407830, sub_4078d2, sub_407932, sub_407a35, sub_407c20, sub_407ce7,
// sub_407d14, sub_407df3.
//
// Representations used in this file:
//  - A `char*` / byte pointer that points INTO a game byte array (e.g. CGameInput_Packet.field_0xc + cursor)
//    is a typed-array view starting at that byte (callers pass `arr.subarray(off)`, §12b); `p[k]` is C `p[k]`.
//  - Win32 / DirectDraw structs (BITMAP, DDSURFACEDESC, DDCOLORKEY, BITMAPINFOHEADER, PALETTEENTRY) are
//    zeroInit({}, 'W32_...') objects with the SDK byte offsets as `field_0xNN` keys.
//  - Raw byte memory (locked resource data, surface bits, the never-read BITMAPFILEHEADER) is a Uint8Array;
//    multi-byte reads go through rd16u / rd32 from mem.js.
//  - x87 values are X87 objects.
//  - Out-params (`lea eax,[ebp-x]; push eax` of a scalar local) are localRef().
//  - DirectDraw COM objects are host objects called through `obj.vtable[off](obj, ...)`.
// <imports>
import { loadPictureBitmap } from "../host/gdi.js";
import { zeroInit } from "../runtime/layouts.js";
import { cbyte, highInt16, int16, localRef, rd16u, rd32, sbyteN, ult, unported } from "../runtime/mem.js";
import { CreateCompatibleDC, DeleteDC, DeleteObject, FindResourceA, GetObjectA, GetPixel, LoadResource, LockResource, OutputDebugStringA, SelectObject, SetPixel, StretchBlt, _lclose, _lopen, _lread } from "../runtime/win32.js";
import { add, sqrt } from "../runtime/x87.js";
import { crtFtoUint16, fclose, fflush, fprintf, free, fsopen, malloc, memmove, memset, msize, pow, strncpy } from "./crt.js";
import { sleepMs } from "./free_402d20.js";
// </imports>

// Original: sub_402000 at 0x402000
// Not a function: 0x402000..0x40200f is 16 zero bytes of section padding (reko Capone_TEXT_0000.asm line 2:
// "00402000 00 00 ..."); PseudoC decoded them as `add [eax],al` x8 and fell through into the CHudButton ctor
// sub_402010 (0x402010..0x402046). No `call 0x402000` exists in capone_text.dis and no code pointer refers to it.
// Not listed in _open_questions.md §X6; kept as a throwing stub because there is no code to port (spec gap reported).
export const sub_402000 = unported('sub_402000'); // not code: section padding, not an entry point

// Original: sub_402047 at 0x402047
// Empty body (push ebp / mov ebp,esp / pop ebp / ret). Caller 0x414c7c sets ecx, but ecx is never read → no params.
/** Empty destructor body called by the HUD button dtor; does nothing. */
export function destructHudButtonBase() {
    return; // eax not set: original returns caller's stale eax
}

// Original: sub_402ca0 at 0x402ca0
// Returns eax of sub_402cd0 (no params).
/** Returns the week length in game minutes (10080) via getMinutesPerWeek. */
export function getWeekLengthMinutes() {
    return getMinutesPerWeek(); // eax passed through
}

// Original: sub_402cd0 at 0x402cd0
/** Returns 10080, the number of game minutes in a week. */
export function getMinutesPerWeek() {
    return 0x2760;
}

// Original: sub_403165 at 0x403165
// cdecl (plain ret), 4 stack slots, each a packed dword of two int16 words (lo = [ebp+8+4k], hi = [ebp+0xa+4k]).
// Builds 4 corner points A[] from (s0,s1) and B[] from (s2,s3); returns the minimum over all 16 pairs of
// trunc16(sqrt(pow(dx,2) + pow(dy,2))), starting from 0x2710. Caller 0x4032f7 pushes edx:eax of two vt+0x18c calls.
/** Returns the minimum distance between the corners of two rectangles (capped at 10000). */
export function getMinRectCornerDistance(xRangeA, yRangeA, xRangeB, yRangeB) {
    let minDist = 0x2710;
    // A[] at [ebp-0x3c] (stride 4: x at +0, y at +2) → A[2*i] = x, A[2*i+1] = y
    const A = new Int16Array(8);
    // B[] at [ebp-0x2c] (stride 4)
    const B = new Int16Array(8);
    A[0] = int16(xRangeA);
    A[2] = int16(xRangeA);
    A[4] = highInt16(xRangeA);
    A[6] = highInt16(xRangeA);
    B[0] = int16(xRangeB);
    B[2] = int16(xRangeB);
    B[4] = highInt16(xRangeB);
    B[6] = highInt16(xRangeB);
    A[1] = int16(yRangeA);
    A[3] = highInt16(yRangeA);
    A[5] = int16(yRangeA);
    A[7] = highInt16(yRangeA);
    B[1] = int16(yRangeB);
    B[3] = highInt16(yRangeB);
    B[5] = int16(yRangeB);
    B[7] = highInt16(yRangeB);
    // loop test 0x403276..0x40327e: inc word
    for (let i = 0; i < 4; i = (i + 1) & 0xffff) {
        // index movsx word i * 4
        const pAx = 2 * i;
        const pAy = 2 * i + 1;
        // loop test 0x403266..0x403270: inc bx
        for (let j = 0; j < 4; j = (j + 1) & 0xffff) {
            // push 0 → y = 2.0 (double)
            const deltaX = (A[pAx] - B[2 * j]) | 0;
            // int32 -> double, exact; pow, returns X87
            const st0_1 = pow(deltaX, 2.0);
            const dy = (A[pAy] - B[2 * j + 1]) | 0;
            // fstp tbyte [ebp-0x10] (first pow result kept as the X87 value)
            const st0_2 = pow(dy, 2.0);
            // fld tbyte [ebp-0x10] → st0 = st0_1, st1 = st0_2
            // faddp st(1),st → st1 = st1 + st0 (one x87 rounding, §12a)
            // x87 sqrt on the 80-bit sum, §12a / §11 pow decision
            const r = sqrt(add(st0_2, st0_1));
            const dist = crtFtoUint16(r);       // ST0 X87 → uint16 chop
            if (int16(dist) < int16(minDist)) {
                minDist = dist;
            }
        }
    }
    return minDist;
}

// Original: sub_404920 at 0x404920
// No params; returns al only (`mov al, 0x12`). No reference to 0x404920 exists in the binary.
/** Unreferenced stub that returns 0x12 in al. */
export function returnConst18() {
    return 0x12; // al-only; upper eax bits are the caller's stale eax
}

// Original: sub_404fd8 at 0x404fd8
// cdecl, 1 slot: s0 = char* (callers 0x40504d/0x40509e/0x4050ed pass CGameInput_Packet+0xc+cursor).
// Returns the count of leading spaces plus the length of the following non-space, non-NUL token.
// s0 is a byte view starting at the pointed-to byte (e.g. field_0xc.subarray(cursor), §12b).
/** Returns leading-space count plus the length of the next space-delimited token. */
export function measureNextToken(text) {
    let len = 0;
    if (text[0] === 0x20) {
        let spacePos = 0;
        do {
            spacePos = spacePos + 1;
            len = (len + 1) | 0;
        } while (text[spacePos] === 0x20);
    }
    const firstCh = text[len];
    if (firstCh !== 0 && firstCh !== 0x20) {           // je → 0x40500c
        let wordPos = len;
        let ch;
        do {
            wordPos = wordPos + 1;
            len = (len + 1) | 0;
            ch = text[wordPos];
        } while (ch !== 0 && ch !== 0x20);
    }
    return len;
}

// Original: sub_4051a0 at 0x4051a0
// No params; returns 0. No reference to 0x4051a0 exists in the binary.
/** Unreferenced stub that returns 0. */
export function returnConstZero() {
    return 0;
}

// Original: sub_4052b5 at 0x4052b5
// __thiscall, ret 4: arg1 = ecx (object with FILE* at +0x4), s0 = value whose low byte is written.
// UNVERIFIED: owning class unknown — no vtable or call references 0x4052b5; field names follow the byte offsets
// (+0x4 FILE*, +0x8 char[0x20] name) of the unreferenced text-file output object (sub_405328/sub_405360/sub_405381).
/** Writes a signed byte followed by a space to the text log file. */
export function writeTextLogInt8(textLog, value) {
    return fprintf(textLog.field_0x4, 0x476538, sbyteN(value, 0)); // add esp,0xc; ret 4
}

// Original: sub_4052e0 at 0x4052e0
// __thiscall, ret 4: arg1 = ecx (FILE* at +0x4), s0 = value whose low word is written.
// UNVERIFIED: owning class unknown (no references to 0x4052e0); see sub_4052b5.
/** Writes a signed word followed by a space to the text log file. */
export function writeTextLogInt16(textLog, value) {
    return fprintf(textLog.field_0x4, 0x476538, int16(value));
}

// Original: sub_405305 at 0x405305
// __thiscall, ret 4: arg1 = ecx (FILE* at +0x4), s0 = int32 value.
// UNVERIFIED: owning class unknown (no references to 0x405305); see sub_4052b5.
/** Writes a long followed by a space to the text log file. */
export function writeTextLogInt32(textLog, value) {
    return fprintf(textLog.field_0x4, 0x47653c, value);
}

// Original: sub_405328 at 0x405328
// __thiscall, plain ret: arg1 = ecx. Writes "\n", flushes and closes the FILE* at +0x4.
// UNVERIFIED: owning class unknown (no references to 0x405328); see sub_4052b5.
/** Writes a newline, flushes and closes the text log file. */
export function closeTextLog(textLog) {
    fprintf(textLog.field_0x4, 0x476541);
    fflush(textLog.field_0x4);
    return fclose(textLog.field_0x4);       // eax kept
}

// Original: sub_405360 at 0x405360
// __thiscall, ret 4: arg1 = ecx, s0 = source char*. strncpy(this+0x8, s0, 0x20).
// UNVERIFIED: owning class unknown (no references to 0x405360); +0x8 taken as an embedded char array (Int8Array).
/** Copies up to 32 chars of the file name into the text log object. */
export function setTextLogFileName(textLog, fileName) {
    return strncpy(textLog.field_0x8, fileName, 0x20);
}

// Original: sub_405381 at 0x405381
// __thiscall, plain ret: arg1 = ecx. Opens this+0x8 with _fsopen(name, "at", 0x10) into +0x4, retrying with
// sub_408a60(0x32) until it succeeds.
// UNVERIFIED: owning class unknown (no references to 0x405381); see sub_4052b5.
/** Opens the text log file for shared append, retrying every 50 ms until it succeeds. */
export function openTextLogAppend(textLog) {
    const name = textLog.field_0x8;
    let file = fsopen(name, 0x476543, 0x10);
    textLog.field_0x4 = file;
    if (!file) {
        do {
            sleepMs(0x32);
            file = fsopen(name, 0x476543, 0x10);
            textLog.field_0x4 = file;
        } while (!file);
    }
    return file;
}

// Original: sub_405766 at 0x405766
// Empty body. Caller 0x419883 sets ecx = CApp+0xd450, but ecx is never read → no params.
/** Empty destructor body for the CApp config sub-object; does nothing. */
export function destructAppConfig() {
    return; // eax not set: original returns caller's stale eax
}

// Original: sub_407830 at 0x407830
// cdecl: s0 = IDirectDraw*, s1 = bitmap name. Loads a picture (loadPictureBitmap), creates an offscreen surface of its
// size through s0->vt[0x18] (CreateSurface), copies the bitmap in (sub_407932) and returns the surface (or 0).
// s2, s3: every caller pushes 4 slots (_abi.json slots_pushed_by_callers {4: 30}); the body reads only
// [ebp+8] and [ebp+0xc], so s2/s3 are never read (§7a: one param per pushed slot).
/** Loads a bitmap into a new offscreen DirectDraw surface and returns it (or 0). */
export function ddLoadBitmap(directDraw, bitmapName, unused1, unused2) {
    // the original called the XOR-BMP file loader sub_468ed0 here
    const hbm = loadPictureBitmap(bitmapName);
    if (!hbm) {
        return 0;
    }
    // BITMAP at [ebp-0x88] (0x18 bytes): +0x4 bmWidth ([ebp-0x84]), +0x8 bmHeight ([ebp-0x80])
    // UNVERIFIED: stack-uninitialised in the original; if GetObjectA fails the original reads stack garbage (0 here)
    const bm = zeroInit({}, 'W32_BITMAP');   // §12d
    GetObjectA(hbm, 0x18, bm);
    // DDSURFACEDESC at [ebp-0x70] (0x6c bytes)
    const ddsd = zeroInit({}, 'W32_DDSURFACEDESC'); // §12d
    memset(ddsd, 0, 0x6c);
    ddsd.field_0x0 = 0x6c;
    ddsd.field_0x4 = 7;
    ddsd.field_0x68 = 0x40;
    ddsd.field_0xc = bm.field_0x4;
    ddsd.field_0x8 = bm.field_0x8;
    // [ebp-0x4]: stack-uninitialised in the original, but read (0x4078b8, 0x4078ca) only after CreateSurface
    // returned DD_OK (0x4078a4 test eax,eax; je 0x4078af), which stores the new surface through it.
    const pdds = localRef(0);
    if (directDraw.createSurface(ddsd, pdds, 0)) {
        return 0;
    }
    ddCopyBitmap(pdds.get(), hbm, 0, 0, 0, 0);
    DeleteObject(hbm);
    return pdds.get();
}

// Original: sub_4078d2 at 0x4078d2
// cdecl: s0 = IDirectDrawSurface*, s1 = bitmap name. Reloads the bitmap into s0. No reference to 0x4078d2 exists.
/** Reloads a bitmap into an existing DirectDraw surface; returns an HRESULT. */
export function ddReloadBitmap(surface, bitmapName) {
    const hbm = loadPictureBitmap(bitmapName);              // was the BMP file loader sub_468ed0
    if (!hbm) {
        OutputDebugStringA(0x47687c);        // "handle is null\n"
        return 0x80004005 | 0;
    }
    const hr = ddCopyBitmap(surface, hbm, 0, 0, 0, 0);
    if (hr) {
        OutputDebugStringA(0x47688c);        // "ddcopybitmap failed\n"
    }
    DeleteObject(hbm);
    return hr;
}

// Original: sub_407932 at 0x407932
// cdecl, 6 slots: s0 = IDirectDrawSurface*, s1 = HBITMAP, s2 = x, s3 = y, s4 = dx, s5 = dy.
// StretchBlt the bitmap onto the surface (DDCopyBitmap). Returns the HRESULT of s0->vt[0x44] (GetDC) or E_FAIL.
/** StretchBlts a GDI bitmap onto a DirectDraw surface; returns an HRESULT. */
export function ddCopyBitmap(surface, bitmap, srcX, srcY, srcWidth, srcHeight) {
    let width = srcWidth;
    let height = srcHeight;
    if (bitmap === 0 || !surface) {
        return 0x80004005 | 0;
    }
    surface.restore();
    const hdcImage = CreateCompatibleDC(0);
    if (!hdcImage) {
        OutputDebugStringA(0x4768a1);
    }
    SelectObject(hdcImage, bitmap);
    // BITMAP at [ebp-0x88]: +0x4 bmWidth ([ebp-0x84]), +0x8 bmHeight ([ebp-0x80])
    // UNVERIFIED: stack-uninitialised in the original; if GetObjectA fails the original reads stack garbage (0 here)
    const bm = zeroInit({}, 'W32_BITMAP');   // §12d
    GetObjectA(bitmap, 0x18, bm);
    let widthSel;
    if (width === 0) {
        widthSel = bm.field_0x4;
    } else {
        widthSel = width;
    }
    width = widthSel;
    let heightSel;
    if (height === 0) {
        heightSel = bm.field_0x8;
    } else {
        heightSel = height;
    }
    height = heightSel;
    // DDSURFACEDESC at [ebp-0x70]; not memset in the original (other members are stack garbage until
    // GetSurfaceDesc fills them). UNVERIFIED: the unset members are 0 here.
    const ddsd = zeroInit({}, 'W32_DDSURFACEDESC'); // §12d
    ddsd.field_0x0 = 0x6c;
    ddsd.field_0x4 = 6;
    surface.getSurfaceDesc(ddsd);
    // [ebp-0x8c]: stack-uninitialised in the original, but read (0x407a07, 0x407a13) only when GetDC returned
    // DD_OK (0x4079e3 test eax,eax; 0x4079e8 jne 0x407a1f), which stores the HDC through it.
    const hdc = localRef(0);
    const hr = surface.getDC(hdc);
    if (hr === 0) {
        StretchBlt(hdc.get(), 0, 0, ddsd.field_0xc, ddsd.field_0x8, hdcImage, srcX, srcY, width, height, 0xcc0020);
        surface.releaseDC(hdc.get());
    }
    DeleteDC(hdcImage);
    return hr;
}

// Original: sub_407a35 at 0x407a35
// cdecl: s0 = IDirectDraw*, s1 = bitmap name (resource or file). Builds a 332 default palette, overrides it with the
// bitmap's colour table (resource via FindResourceA/LoadResource/LockResource, else file via _lopen/_lread), and
// returns the palette created by s0->vt[0x14] (CreatePalette). No reference to 0x407a35 exists in the binary.
/** Creates a DirectDraw palette from a bitmap's colour table (resource or file). */
export function ddLoadPalette(directDraw, bitmapName) {
    // PALETTEENTRY ape[256] at [ebp-0x438] (+0 peRed, +1 peGreen, +2 peBlue, +3 peFlags; §12d W32_PALETTEENTRY).
    // Byte offset k into ape[] is entry k >> 2, member k & 3.
    const ape = Array.from({ length: 256 }, () => zeroInit({}, 'W32_PALETTEENTRY'));
    // BITMAPFILEHEADER at [ebp-0x38] (0xe bytes): no W32 layout; filled by _lread and never read → raw bytes
    const bf = new Uint8Array(0xe);
    // BITMAPINFOHEADER at [ebp-0x28]: +0 biSize, +0xe biBitCount, +0x20 biClrUsed. Stack-uninitialised in the
    // original; only read after _lread filled it.
    const bi = zeroInit({}, 'W32_BITMAPINFOHEADER');
    const ddpal = localRef(0);               // [ebp-0x440]; UNVERIFIED: stack-uninitialised in original
    let i = 0;
    let peOffs = 3;                             // lea edi, [ebp-0x435] (= &ape[0].peFlags) → byte offset 3
    do {
        let level = (i >> 5) & 7;
        ape[(peOffs - 3) >> 2].field_0x0 = (((level * 0xff) / 7) | 0) & 0xff;
        const edx = (i >> 2) & 7;
        ape[(peOffs - 2) >> 2].field_0x1 = (((edx * 0xff) / 7) | 0) & 0xff;
        level = i & 3;
        ape[(peOffs - 1) >> 2].field_0x2 = (((level * 0xff) / 3) | 0) & 0xff;
        ape[peOffs >> 2].field_0x3 = 0;
        peOffs = peOffs + 4;
        i = (i + 1) | 0;
    } while (ult(i, 0x100));
    let n;
    if (bitmapName !== 0) {
        const h = FindResourceA(0, bitmapName, 2);
        if (h) {
            const src = LockResource(LoadResource(0, h)); // locked resource memory: raw bytes, a Uint8Array
            if (!src) {
                OutputDebugStringA(0x4768bd); // "lock resource failed\n"
            }
            // colour table = lpbi + biSize
            // UNVERIFIED: when ebx is NULL the original faults reading address 0 here; rd32 throws instead.
            const edx = rd32(src, 0);        // byte offset of the colour table inside ebx
            let bitCount = 0;
            if (!src || ult(rd32(src, 0), 0x28)
                || (bitCount = rd16u(src, 0xe)) > 8) {
                n = 0;
            } else if (rd32(src, 0x20) === 0) {
                n = 1 << (bitCount & 0xffff);
            } else {
                n = rd32(src, 0x20);
            }
            i = 0;
            if (n > 0) {
                let d = 3;                   // lea ebx, [ebp-0x435] (= &ape[0].peFlags) → byte offset 3
                let colorOffs = edx;
                // UNVERIFIED: original writes past the end of ape[] (and reads past the resource) here when n
                // (biClrUsed) > 256 (no bound check); here ape[256..] is undefined / cbyte throws.
                for (;;) {
                    ape[(d - 3) >> 2].field_0x0 = cbyte(src, colorOffs + 2);
                    ape[(d - 2) >> 2].field_0x1 = cbyte(src, colorOffs + 1);
                    ape[(d - 1) >> 2].field_0x2 = cbyte(src, colorOffs);
                    ape[d >> 2].field_0x3 = 0;
                    d = d + 4;
                    colorOffs = colorOffs + 4;
                    i = (i + 1) | 0;
                    if (i >= n) break;
                }
            }
            // → 0x407b06
            directDraw.createPalette(4, ape, ddpal, 0);
            return ddpal.get();
        }
    }
    if (bitmapName !== 0) {
        const src = _lopen(bitmapName, 0);
        if ((src | 0) !== -1) {
            _lread(src, bf, 0xe);
            _lread(src, bi, 0x28);
            _lread(src, ape, 0x400);
            _lclose(src);
            let bitCount = 0;
            if ((bi.field_0x0 | 0) !== 0x28
                || (bitCount = bi.field_0xe) > 8) { // biBitCount, u16
                n = 0;
            } else if (bi.field_0x20 === 0) {
                n = 1 << bitCount;
            } else {
                n = bi.field_0x20 | 0;       // compared signed below
            }
            i = 0;
            if (n > 0) {
                let b = 2;                   // lea ebx, [ebp-0x436] (= &ape[0].peBlue) → byte offset 2
                // UNVERIFIED: original reads/writes past the end of ape[] here when n (biClrUsed) > 256 (no bound
                // check); here ape[256..] is undefined and the access throws.
                do {
                    const red = ape[(b - 2) >> 2].field_0x0;
                    const blue = ape[b >> 2].field_0x2;
                    ape[(b - 2) >> 2].field_0x0 = blue;
                    ape[b >> 2].field_0x2 = red;
                    b = b + 4;
                    i = (i + 1) | 0;
                } while (i < n);
            }
        }
    }
    directDraw.createPalette(4, ape, ddpal, 0);
    return ddpal.get();
}

// Original: sub_407c20 at 0x407c20
// cdecl: s0 = IDirectDrawSurface*, s1 = COLORREF (CLR_INVALID = -1 skips the GDI pixel write).
// Returns the surface's physical value of colour s1 read from pixel (0,0) (DDColorMatch), or -1 if Lock fails.
/** Returns the surface's physical pixel value for an RGB colour, or -1 on failure. */
export function ddColorMatch(surface, rgbColor) {
    let color = -1;
    // [ebp-0x70]: stack-uninitialised in the original, but every read (0x407c4a, 0x407c5d, 0x407c66, 0x407ccc,
    // 0x407cd5) follows a GetDC that returned DD_OK (jne at 0x407c44 / 0x407cc3), which stores the HDC through it.
    const hdc = localRef(0);
    let rgbT = 0;                            // [ebp-0x74]; UNVERIFIED: stack garbage in original if the first GetDC fails
    if ((rgbColor | 0) !== color) {
        if (surface.getDC(hdc) === 0) {
            rgbT = GetPixel(hdc.get(), 0, 0);
            SetPixel(hdc.get(), 0, 0, rgbColor);
            surface.releaseDC(hdc.get());
        }
    }
    // DDSURFACEDESC at [ebp-0x6c]: +0x24 lpSurface ([ebp-0x48]), +0x54 = ddpfPixelFormat (+0x48) .dwRGBBitCount (+0xc)
    // ([ebp-0x18]). Members other than dwSize are stack garbage until Lock fills them; they are read (0x407c94,
    // 0x407c9e) only when Lock returned DD_OK (0x407c90 test esi,esi; jne 0x407cb1), so the zeros are never observed.
    const ddsd = zeroInit({}, 'W32_DDSURFACEDESC'); // §12d
    ddsd.field_0x0 = 0x6c;
    let hr;
    do {
        hr = surface.lock(0, ddsd, 0, 0);
    } while ((hr | 0) === (0x8876021c | 0));
    if (hr === 0) {
        // lpSurface is raw surface memory: a Uint8Array supplied by the host Lock shim (§12b rd32)
        color = rd32(ddsd.field_0x24, 0);
        const mask = ((1 << ddsd.field_0x48.field_0xc) - 1) | 0;
        color = color & mask;
        surface.unlock(0);
    }
    if ((rgbColor | 0) !== -1) {
        if (surface.getDC(hdc) === 0) {
            SetPixel(hdc.get(), 0, 0, rgbT);
            surface.releaseDC(hdc.get());
        }
    }
    return color;
}

// Original: sub_407ce7 at 0x407ce7
// cdecl: s0 = IDirectDrawSurface*, s1 = COLORREF. Sets the source colour key to sub_407c20(s0, s1) (DDSetColorKey).
/** Sets the surface's source-blit colour key to the given RGB colour. */
export function ddSetColorKey(surface, rgbColor) {
    const key = ddColorMatch(surface, rgbColor);
    // DDCOLORKEY at [ebp-0x8]: +0x0 dwColorSpaceLowValue, +0x4 dwColorSpaceHighValue
    const ddck = zeroInit({}, 'W32_DDCOLORKEY'); // §12d
    ddck.field_0x0 = key;
    ddck.field_0x4 = key;
    return surface.setColorKey(8, ddck);   // eax of the virtual call is returned
}

// Original: sub_407d14 at 0x407d14
// cdecl: s0 = IDirectDrawSurface*, s1 = x, s2 = y. Returns GetPixel(hdc, x, y) of the surface's DC.
/** Returns the GDI colour of the surface pixel at (x, y). */
export function getSurfacePixel(surface, x, y) {
    let pixel = 0;                             // UNVERIFIED: esi is not set when GetDC fails; original returns caller's stale esi
    // [ebp-0x4]: stack-uninitialised in the original, but read (0x407d31, 0x407d3c) only when GetDC returned
    // DD_OK (0x407d29 jne 0x407d45), which stores the HDC through it.
    const hdc = localRef(0);
    if (surface.getDC(hdc) === 0) {
        pixel = GetPixel(hdc.get(), x, y);
        surface.releaseDC(hdc.get());
    }
    return pixel;
}

// Original: sub_407df3 at 0x407df3
// __thiscall, ret 4: arg1 = ecx (CDib), s0 = source CDib. Frees this blob and replaces it with a copy of the
// source blob (CDib assignment). No reference to 0x407df3 exists in the binary.
/** Replaces this DIB's data blob with a freshly allocated copy of the source's. */
export function assignDibBlob(dib, sourceDib) {
    const oldBlob = dib.field_0x4;
    if (oldBlob) {
        free(oldBlob);
    }
    dib.field_0x4 = malloc(msize(sourceDib.field_0x4));
    const n = msize(sourceDib.field_0x4);
    memmove(dib.field_0x4, sourceDib.field_0x4, n);
    return dib;
}
