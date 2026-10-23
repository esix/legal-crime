// Loading bitmaps and palettes into DirectDraw surfaces, colour keys, DIB headers and blits.
// <imports>
import { loadPictureBitmap } from "../host/gdi.js";
import { zeroInit } from "../runtime/layouts.js";
import { cbyte, localRef, rd16u, rd32, ult } from "../runtime/mem.js";
import { CreateCompatibleDC, DeleteDC, DeleteObject, FindResourceA, GetObjectA, GetPixel, LoadResource, LockResource, OutputDebugStringA, SelectObject, SetPixel, StretchBlt, _lclose, _lopen, _lread } from "../runtime/win32.js";
import { memset } from "./crt.js";
// </imports>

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

// Original: sub_407e51 at 0x407e51
// cdecl; s0 = BITMAPINFOHEADER bytes. Returns 1 if biSize == 0x28 (BITMAPINFOHEADER) else 0.
/** Returns 1 if the DIB header's size field is 0x28 (BITMAPINFOHEADER), else 0. */
export function isBitmapInfoHeader(header) {
    if (rd32(header, 0) === 0x28) {
        return 1;
    }
    return 0;
}

// Original: sub_407e65 at 0x407e65
// cdecl; s0 = BITMAPINFOHEADER (biSize 0x28) or BITMAPCOREHEADER bytes. Returns the palette entry count:
// bit count 1/4/8 → 2/0x10/0x100, anything else → 0; then, for a BITMAPINFOHEADER with biClrUsed != 0,
// biClrUsed.
/** Returns the palette entry count of a DIB header from its bit count or biClrUsed. */
export function getDibHeaderColorCount(header) {
    let count;
    if (isBitmapInfoHeader(header) !== 0) {
        count = rd16u(header, 0xe);
    } else {
        count = rd16u(header, 0xa);
    }
    const bitCount = count;
    if (bitCount === 1) {
        count = 2;
    } else if (bitCount === 4) {
        count = 0x10;
    } else if (bitCount === 8) {
        count = 0x100;
    } else {                                 // je / jmp 0x407eaf (both)
        count = 0;
    }
    if (isBitmapInfoHeader(header) !== 0) {
        if (rd32(header, 0x20) !== 0) {
            count = rd32(header, 0x20);
        }
    }
    return count;
}
