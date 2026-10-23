// Loading bitmaps and palettes into DirectDraw surfaces, colour keys, DIB headers and blits.
// <imports>
import { rd16u, rd32 } from "../runtime/mem.js";
// </imports>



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
