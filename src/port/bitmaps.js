// Loading bitmaps and palettes into DirectDraw surfaces, colour keys, DIB headers and blits.
// <imports>
import { zeroInit } from "../runtime/layouts.js";
import { localRef, rd16u, rd32 } from "../runtime/mem.js";
import { GetPixel, SetPixel } from "../runtime/win32.js";
// </imports>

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
    hr = surface.lock(0, ddsd, 0, 0);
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
