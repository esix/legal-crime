// Loading bitmaps and palettes into DirectDraw surfaces, colour keys, DIB headers and blits.
// <imports>
import { loadPictureBitmap } from "../host/gdi.js";
import { zeroInit } from "../runtime/layouts.js";
import { cbyte, localRef, rd16u, rd32, ult } from "../runtime/mem.js";
import { CreateCompatibleDC, DeleteDC, DeleteObject, FindResourceA, GetObjectA, GetPixel, LoadResource, LockResource, OutputDebugStringA, SelectObject, SetPixel, StretchBlt, _lclose, _lopen, _lread } from "../runtime/win32.js";
import { memset } from "./crt.js";
// </imports>

// Original: sub_407830 at 0x407830
// Loads a picture (loadPictureBitmap), creates an offscreen surface of its size (CreateSurface), copies the
// bitmap in (ddCopyBitmap) and returns the surface (or 0). Every caller passes two extra arguments that are never
// read.
/** Loads a bitmap into a new offscreen DirectDraw surface and returns it (or 0). */
export function ddLoadBitmap(directDraw, bitmapName, unused1, unused2) {
    // the original called the XOR-BMP file loader sub_468ed0 here
    const hbm = loadPictureBitmap(bitmapName);
    if (!hbm) {
        return 0;
    }
    // BITMAP: +0x4 bmWidth, +0x8 bmHeight
    // UNVERIFIED: stack-uninitialised in the original; if GetObjectA fails the original reads stack garbage (0 here)
    const bm = zeroInit({}, 'W32_BITMAP');
    GetObjectA(hbm, 0x18, bm);
    // DDSURFACEDESC (0x6c bytes)
    const ddsd = zeroInit({}, 'W32_DDSURFACEDESC');
    memset(ddsd, 0, 0x6c);
    ddsd.field_0x0 = 0x6c;
    ddsd.field_0x4 = 7;
    ddsd.field_0x68 = 0x40;
    ddsd.field_0xc = bm.field_0x4;
    ddsd.field_0x8 = bm.field_0x8;
    // Stack-uninitialised in the original, but read only after CreateSurface returned DD_OK, which stores the new
    // surface through it.
    const pdds = localRef(0);
    if (directDraw.createSurface(ddsd, pdds, 0)) {
        return 0;
    }
    ddCopyBitmap(pdds.get(), hbm, 0, 0, 0, 0);
    DeleteObject(hbm);
    return pdds.get();
}

// Original: sub_4078d2 at 0x4078d2
// Nothing in the original binary references this function.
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
// DDCopyBitmap. Returns the HRESULT of the surface's GetDC, or E_FAIL.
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
    // BITMAP: +0x4 bmWidth, +0x8 bmHeight
    // UNVERIFIED: stack-uninitialised in the original; if GetObjectA fails the original reads stack garbage (0 here)
    const bm = zeroInit({}, 'W32_BITMAP');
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
    // DDSURFACEDESC; not memset in the original (other members are stack garbage until GetSurfaceDesc fills
    // them). UNVERIFIED: the unset members are 0 here.
    const ddsd = zeroInit({}, 'W32_DDSURFACEDESC');
    ddsd.field_0x0 = 0x6c;
    ddsd.field_0x4 = 6;
    surface.getSurfaceDesc(ddsd);
    // Stack-uninitialised in the original, but read only when GetDC returned DD_OK, which stores the HDC through
    // it.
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
// Builds a 332 default palette, overrides it with the bitmap's colour table (resource via
// FindResourceA/LoadResource/LockResource, else file via _lopen/_lread), and returns the palette created by
// CreatePalette. Nothing in the original binary references this function.
/** Creates a DirectDraw palette from a bitmap's colour table (resource or file). */
export function ddLoadPalette(directDraw, bitmapName) {
    // PALETTEENTRY ape[256] (+0 peRed, +1 peGreen, +2 peBlue, +3 peFlags).
    // Byte offset k into ape[] is entry k >> 2, member k & 3.
    const ape = Array.from({ length: 256 }, () => zeroInit({}, 'W32_PALETTEENTRY'));
    // BITMAPFILEHEADER (0xe bytes): filled by _lread and never read → raw bytes
    const bf = new Uint8Array(0xe);
    // BITMAPINFOHEADER: +0 biSize, +0xe biBitCount, +0x20 biClrUsed. Stack-uninitialised in the
    // original; only read after _lread filled it.
    const bi = zeroInit({}, 'W32_BITMAPINFOHEADER');
    const ddpal = localRef(0);               // UNVERIFIED: stack-uninitialised in original
    let i = 0;
    let peOffs = 3;                             // byte offset of ape[0].peFlags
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
            // UNVERIFIED: when src is NULL the original faults reading address 0 here; rd32 throws instead.
            const edx = rd32(src, 0);        // byte offset of the colour table inside src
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
                let d = 3;                   // byte offset of ape[0].peFlags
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
                let b = 2;                   // byte offset of ape[0].peBlue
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
// DDColorMatch. rgbColor CLR_INVALID (-1) skips the GDI pixel write. Returns the surface's physical value of the
// colour read from pixel (0,0), or -1 if Lock fails.
/** Returns the surface's physical pixel value for an RGB colour, or -1 on failure. */
export function ddColorMatch(surface, rgbColor) {
    let color = -1;
    // Stack-uninitialised in the original, but every read follows a GetDC that returned DD_OK, which stores the
    // HDC through it.
    const hdc = localRef(0);
    let rgbT = 0;                            // UNVERIFIED: stack garbage in original if the first GetDC fails
    if ((rgbColor | 0) !== color) {
        if (surface.getDC(hdc) === 0) {
            rgbT = GetPixel(hdc.get(), 0, 0);
            SetPixel(hdc.get(), 0, 0, rgbColor);
            surface.releaseDC(hdc.get());
        }
    }
    // DDSURFACEDESC: +0x24 lpSurface, +0x48 ddpfPixelFormat (its +0xc is dwRGBBitCount). Members other than
    // dwSize are stack garbage until Lock fills them; they are read only when Lock returned DD_OK, so the zeros are
    // never observed.
    const ddsd = zeroInit({}, 'W32_DDSURFACEDESC');
    ddsd.field_0x0 = 0x6c;
    let hr;
    do {
        hr = surface.lock(0, ddsd, 0, 0);
    } while ((hr | 0) === (0x8876021c | 0));
    if (hr === 0) {
        // lpSurface is raw surface memory: a Uint8Array supplied by the host Lock shim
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
// DDSetColorKey: the key is ddColorMatch(surface, rgbColor).
/** Sets the surface's source-blit colour key to the given RGB colour. */
export function ddSetColorKey(surface, rgbColor) {
    const key = ddColorMatch(surface, rgbColor);
    // DDCOLORKEY: +0x0 dwColorSpaceLowValue, +0x4 dwColorSpaceHighValue
    const ddck = zeroInit({}, 'W32_DDCOLORKEY');
    ddck.field_0x0 = key;
    ddck.field_0x4 = key;
    return surface.setColorKey(8, ddck);
}

// Original: sub_407d14 at 0x407d14
/** Returns the GDI colour of the surface pixel at (x, y). */
export function getSurfacePixel(surface, x, y) {
    let pixel = 0;                             // UNVERIFIED: when GetDC fails the original returns a stale value
    // Stack-uninitialised in the original, but read only when GetDC returned DD_OK, which stores the HDC through
    // it.
    const hdc = localRef(0);
    if (surface.getDC(hdc) === 0) {
        pixel = GetPixel(hdc.get(), x, y);
        surface.releaseDC(hdc.get());
    }
    return pixel;
}

// Original: sub_407e51 at 0x407e51
/** Returns 1 if the DIB header's size field is 0x28 (BITMAPINFOHEADER), else 0. */
export function isBitmapInfoHeader(header) {
    if (rd32(header, 0) === 0x28) {
        return 1;
    }
    return 0;
}

// Original: sub_407e65 at 0x407e65
// header is BITMAPINFOHEADER (biSize 0x28) or BITMAPCOREHEADER bytes. Returns the palette entry count:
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
    } else {
        count = 0;
    }
    if (isBitmapInfoHeader(header) !== 0) {
        if (rd32(header, 0x20) !== 0) {
            count = rd32(header, 0x20);
        }
    }
    return count;
}
