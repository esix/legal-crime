// An 8-bit device-independent bitmap: loads .bmp files, reads pixels and palette, copies rectangles between
// DIBs and stretches the image onto a device context.
//  - The DIB data (dibBlob) is one heap Uint8Array: BITMAPINFOHEADER at +0 (biWidth +4, biHeight +8,
//    biBitCount +0xe, biCompression +0x10, biClrUsed +0x20), RGBQUAD[256] at +0x28, pixel bits at +0x428
//    (rows bottom-up, each padded to a multiple of 4). Multi-byte fields are read and written little-endian
//    with rd16u / rd32 / wr16 / wr32.
//  - A pointer into the blob is a typed-array view starting at that byte (`blob.subarray(off)`); pointer
//    increments are kept as an integer offset into that view.
//  - The file headers read with fread are Uint8Arrays of their byte size.
// Original: vtable 0x4768d8, size 8.
// <imports>
import { initLayout } from "../runtime/layouts.js";
import { byteN, idiv32, rd16u, rd32, ult, wr16, wr32 } from "../runtime/mem.js";
import { StretchDIBits } from "../runtime/win32.js";
import { getDibHeaderColorCount } from "./bitmaps.js";
import { setClass } from "./classes.ts";
import { fclose, fopen, fread, free, fseek, malloc, memmove, memset, msize } from "./crt.js";
// </imports>

// vtable 0x4768d8
export class CDib {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_407ed0 at 0x407ed0
    // Also accepts the old BITMAPCOREHEADER format. Returns 1 on success, 0 on failure.
    /** Load an 8-bit uncompressed .bmp file; return 1 on success */
    loadBmp(fileName: any) {
        let isCore = 0;
        let newBlob: any = 0;
        const bf = new Uint8Array(0xe);          // BITMAPFILEHEADER (+0 bfType, +2 bfSize, +0xa bfOffBits)
        const bi = new Uint8Array(0x28);         // BITMAPINFOHEADER
        const bc = new Uint8Array(0xc);          // BITMAPCOREHEADER
        const tri = new Uint8Array(4);           // RGBTRIPLE read buffer
        let colorCount = 0;
        let bitsSize: any = 0;
        let blobSize: any = 0;
        let n: any = 0;
        let fail = false;                        // set on any failure: close the file, free the blob, return 0
        // "rb"
        const file = fopen(fileName, 0x4768d4);
        if (file === 0) {
            return 0;
        }
        if (fread(bf, 1, 0xe, file) !== 0xe || rd16u(bf, 0) !== 0x4d42) {
            fail = true;
        }
        if (!fail) {
            if (fread(bi, 1, 0x28, file) !== 0x28) {
                fail = true;
            }
        }
        if (!fail) {
            const headerSize = rd32(bi, 0);
            if (headerSize !== 0x28) {
                if (headerSize !== 0xc) {
                    fail = true;
                } else {
                    isCore = 1;
                    fseek(file, 0xe, 0);
                    if (fread(bc, isCore, 0xc, file) !== 0xc) {
                        fail = true;
                    } else {
                        wr32(bi, 0, 0x28);
                        wr32(bi, 4, rd16u(bc, 4));
                        wr32(bi, 8, rd16u(bc, 6));
                        wr16(bi, 0xc, rd16u(bc, 8));
                        wr16(bi, 0xe, rd16u(bc, 0xa));
                        wr32(bi, 0x10, 0);
                        wr32(bi, 0x14, 0);
                        wr32(bi, 0x18, 0);
                        wr32(bi, 0x1c, 0);
                        wr32(bi, 0x20, 0);
                        wr32(bi, 0x24, 0);
                    }
                }
            }
        }
        if (!fail) {
            // (biSize == 0x28 joins here)
            colorCount = getDibHeaderColorCount(bi);
            wr32(bi, 0x20, 0x100);
            n = colorCount << 2;
            bitsSize = (rd32(bf, 2) - rd32(bf, 0xa)) | 0;
            blobSize = (bitsSize + 0x428) | 0;
            newBlob = malloc(blobSize);
            if (newBlob === 0) {
                fail = true;
            }
        }
        if (!fail) {
            memset(newBlob, 0, blobSize);
            memmove(newBlob, bi, 0x28);
            if (isCore === 0) {
                if (fread(newBlob.subarray(0x28), 1, n, file) !== n) {
                    fail = true;
                }
            } else {
                const pal = newBlob.subarray(0x28);
                let k = 0;
                n = 0;
                if (colorCount > n) {
                    do {
                        if (fread(tri, 1, 3, file) !== 3) {
                            fail = true;
                            break;
                        }
                        pal[k] = tri[0];
                        pal[k + 1] = tri[1];
                        pal[k + 2] = tri[2];
                        pal[k + 3] = 0;
                        k = k + 4;
                        n = n + 1;
                    } while (n < colorCount);
                }
            }
        }
        if (!fail) {
            // (both palette paths join here)
            fseek(file, rd32(bf, 0xa), 0);
            if (fread(newBlob.subarray(0x428), 1, bitsSize, file) !== bitsSize) {
                fail = true;
            } else if (rd16u(newBlob, 0xe) !== 8) {
                fail = true;
            } else if (rd32(newBlob, 0x10) !== 0) {
                fail = true;
            }
        }
        if (fail) {
            fclose(file);
            if (newBlob !== 0) {
                free(newBlob);
            }
            return 0;
        }
        fclose(file);
        const old = this.dibBlob;
        if (old) {
            free(old);
        }
        this.dibBlob = newBlob;
        return 1;
    }

    // Original: sub_4081b1 at 0x4081b1
    // Returns the palette RGBQUAD as COLORREF: rgbBlue<<16 | rgbGreen<<8 | rgbRed.
    /** Return the palette colour (COLORREF) of the pixel at x,y */
    getPixelColor(x: any, y: any) {
        const pixel = this.getPixelIndex(x, y);
        const pal = this.getPalette();
        const index = pixel & 0xff;
        const rgbQuad = rd32(pal, index << 2);
        let color = byteN(rgbQuad, 0);
        color = color << 16;
        let c = byteN(rgbQuad, 1);
        c = c & 0xffff;
        c = c << 8;
        color = color | c;
        c = byteN(rgbQuad, 2);
        color = color | c;
        return color;
    }

    // Original: sub_408240 at 0x408240
    // Returns 1, or 0 when malloc fails.
    /** Allocate an 8-bit DIB with grey palette and vertical gradient fill */
    createBlank(width: number, height: number) {
        const old = this.dibBlob;
        if (old) {
            free(old);
        }
        let n = (width + 3) | 0;
        n = n & ~3;
        n = Math.imul(n, height);
        n = (n + 0x428) | 0;
        const blob: any = malloc(n);
        this.dibBlob = blob;
        if (blob === 0) {
            return 0;
        }
        wr32(blob, 0, 0x28);
        wr32(blob, 4, width);
        wr32(blob, 8, height);
        wr16(blob, 0xc, 1);
        wr16(blob, 0xe, 8);
        wr32(blob, 0x10, 0);
        wr32(blob, 0x14, 0);
        wr32(blob, 0x18, 0);
        wr32(blob, 0x1c, 0);
        wr32(blob, 0x20, 0);
        wr32(blob, 0x24, 0);
        const pal = this.getPalette();
        let k = 0;                               // offset into pal
        let i = 0;
        do {
            const level = i & 0xff;
            pal[k + 2] = level;
            pal[k + 1] = level;
            pal[k] = level;
            pal[k + 3] = 0;
            k = k + 4;
            i = (i + 1) | 0;
        } while (ult(i, 0x100));
        let rowY = 0;
        if (height > rowY) {
            let rampNum = 0;
            do {
                const row = this.getPixelPtr(0, rowY);
                let p = 0;                       // offset into row
                let colX = 0;
                if (width > colX) {
                    const fill = idiv32(rampNum, height, 0x40831b) & 0xff;
                    do {
                        row[p] = fill;
                        p = p + 1;
                        colX = colX + 1;
                    } while (colX < width);
                }
                rampNum = (rampNum + 0x100) | 0;
                rowY = (rowY + 1) | 0;
            } while (rowY < height);
        }
        return 1;
    }

    // Original: sub_408358 at 0x408358
    // rect is a W32_RECT. Returns the width.
    /** Fill rect with {0, 0, width, height} */
    getBounds(rect: any) {
        rect.field_0x4 = 0;
        rect.field_0x0 = 0;
        rect.field_0xc = this.readBiHeight();
        const biWidth = this.readBiWidth();
        rect.field_0x8 = biWidth;
        return biWidth;
    }

    // Original: sub_408382 at 0x408382
    // Returns StretchDIBits' result.
    /** StretchDIBits the whole image onto a device context */
    stretchToDc(hdc: any, destX: any, destY: any, destWidth: any, destHeight: any) {
        const lpbmi = this.getBitmapInfo();
        const lpBits = this.getBits();
        const srcH = this.readBiHeight();
        const srcW = this.readBiWidth();
        // DIB_RGB_COLORS, SRCCOPY
        return StretchDIBits(hdc, destX, destY, destWidth, destHeight, 0, 0, srcW, srcH, lpBits, lpbmi, 0, 0xcc0020);
    }

    // Original: sub_4083d0 at 0x4083d0
    // colorKey -1 copies opaquely; otherwise source bytes equal to its low byte are skipped.
    /** Copy a pixel rectangle into another DIB, optionally skipping a transparent key */
    copyRectTo(dest: any, destX: any, destY: any, widthBytes: any, rows: any, srcX: any, srcY: any, colorKey: any) {
        let rowsLeft = rows;
        if (widthBytes === 0) {
            return; // the original returns no value here
        }
        if (rowsLeft === 0) {
            return; // the original returns no value here
        }
        const srcRow = this.getPixelPtr(srcX, (((srcY + rowsLeft) | 0) - 1) | 0);
        let eb = 0;                              // offset into the source view
        const dstRow = dest.getPixelPtr(destX, (((destY + rowsLeft) | 0) - 1) | 0);
        let es = 0;                              // offset into the destination view
        const srcStride = this.getRowStride();
        const dstStride = dest.getRowStride();
        let remaining;
        if ((colorKey | 0) === -1) {
            let res = dstStride;                     // the original returns the last stride read here
            remaining = rowsLeft;
            rowsLeft = (rowsLeft - 1) | 0;
            if (remaining === 0) {
                return res;
            }
            for (;;) {
                res = memmove(dstRow.subarray(es), srcRow.subarray(eb), widthBytes);
                eb = (eb + srcStride) | 0;
                es = (es + dstStride) | 0;
                remaining = rowsLeft;
                rowsLeft = (rowsLeft - 1) | 0;
                if (remaining === 0) {
                    // UNVERIFIED: returns memmove's result (dst view); no caller is known to use it
                    return res;
                }
            }
        }
        const srcSkip = (srcStride - widthBytes) | 0;
        const dstSkip = (dstStride - widthBytes) | 0;
        const key = colorKey & 0xff;
        let res = dstStride;                         // the original returns the last stride read here
        remaining = rowsLeft;
        rowsLeft = (rowsLeft - 1) | 0;
        if (remaining === 0) {
            return res;
        }
        do {
            res = widthBytes;
            remaining = res;
            res = (res - 1) | 0;
            while (remaining !== 0) {
                const pixel = srcRow[eb];
                eb = eb + 1;
                if (pixel === key) {
                    es = es + 1;
                } else {
                    dstRow[es] = pixel;
                    es = es + 1;
                }
                remaining = res;
                res = (res - 1) | 0;
            }
            eb = (eb + srcSkip) | 0;
            es = (es + dstSkip) | 0;
            remaining = rowsLeft;
            rowsLeft = (rowsLeft - 1) | 0;
        } while (remaining !== 0);
        // UNVERIFIED: returns the inner counter leftover (-1); no caller is known to use it
        return res;
    }

    // Original: sub_4084b0 at 0x4084b0
    /** Return the DIB width */
    getWidth() {
        return this.readBiWidth();
    }

    // Original: sub_4084d0 at 0x4084d0
    /** Return the DIB height */
    getHeight() {
        return this.readBiHeight();
    }

    // Original: sub_407d73 at 0x407d73
    /** Non-virtual dtor: restores the vtable and frees the DIB blob. */
    destructDib(): any {
        setClass(this, CDib);
        let blob = this.dibBlob;
        if (blob) {
            blob = free(blob);               // UNVERIFIED: the original returns free's leftover value; no caller uses it
        }
        return blob;
    }

    // Original: sub_408113 at 0x408113
    // Returns 0 when x >= width or y >= height (signed compares; negative x/y are not tested).
    /** Returns a pointer to pixel (x, y) in the bottom-up bits, or 0 if out of range. */
    getPixelPtr(x: number, y: number) {
        if (this.readBiWidth() <= x || !(this.readBiHeight() > y)) {
            return 0;
        }
        const rowStride = this.getRowStride();
        let byteOff = this.readBiHeight();
        byteOff = (byteOff - y) | 0;
        byteOff = (byteOff - 1) | 0;
        byteOff = Math.imul(byteOff, rowStride);
        byteOff = (byteOff + x) | 0;
        byteOff = (byteOff + 0x428) | 0;                 // bits offset in blob
        // UNVERIFIED: a negative x or y (never tested by the original) yields a pointer before the blob (negative
        // offset) or past its end (negative y); a typed-array view cannot represent either (subarray counts a
        // negative offset from the end and clamps an offset past the end to an empty view).
        // A pointer outside the buffer cannot be represented, so throw.
        if (byteOff < 0 || byteOff > this.dibBlob.length) {
            throw new Error('UNVERIFIED: sub_408113 pixel pointer outside the DIB blob (offset ' + byteOff + ')');
        }
        return this.dibBlob.subarray(byteOff);
    }

    // Original: sub_408164 at 0x408164
    /** Returns the row stride: width rounded up to a multiple of 4. */
    getRowStride() {
        let stride = this.readBiWidth();
        stride = (stride + 3) | 0;
        stride = stride & ~3;
        return stride;
    }

    // Original: sub_408180 at 0x408180
    /** Returns the palette index of pixel (x, y), or 0 if out of range. */
    getPixelIndex(x: any, y: any) {
        const pixelPtr = this.getPixelPtr(x, y);
        if (pixelPtr === 0) {
            return 0;
        }
        // The original returns only the low byte meaningfully; the only caller masks it.
        return pixelPtr[0];
    }

    // Original: sub_408203 at 0x408203
    /** Returns the RGBQUAD palette (blob+0x28), or 0 without a blob. */
    getPalette() {
        if (this.dibBlob === 0) {
            return 0;
        }
        return this.dibBlob.subarray(0x28);
    }

    // Original: sub_408342 at 0x408342
    // No null test in the original.
    /** Returns a pointer to the pixel bits (blob+0x428). */
    getBits() {
        // UNVERIFIED: with dibBlob == 0 the original returns the bogus pointer 0x428; here .subarray throws.
        return this.dibBlob.subarray(0x428);
    }

    // Original: sub_4084f0 at 0x4084f0
    /** Returns biWidth from the DIB header. */
    readBiWidth() {
        // UNVERIFIED: with dibBlob == 0 (only after a failed malloc in createBlank) the original faults on this
        // read; rd32 throws on a non-buffer instead.
        return rd32(this.dibBlob, 4);
    }

    // Original: sub_408510 at 0x408510
    /** Returns biHeight from the DIB header. */
    readBiHeight() {
        // UNVERIFIED: with dibBlob == 0 the original faults on this read; rd32 throws instead (see readBiWidth).
        return rd32(this.dibBlob, 8);
    }

    // Original: sub_408530 at 0x408530
    /** Returns the DIB blob (BITMAPINFO header + palette + bits). */
    getBitmapInfo() {
        return this.dibBlob;
    }

    // Original: sub_407d50 at 0x407d50
    // Starts with a blank 16x16 DIB.
    /** Constructor (CDib). */
    initDib(): any {
        setClass(this, CDib);
        this.dibBlob = 0;
        CDib.prototype.createBlank.call(this, 0x10, 0x10);
        return this;
    }

    // Original: sub_407d92 at 0x407d92
    // Copy constructor. No direct call site in the original.
    /** Constructor (CDib). */
    initDibCopy(src: any): any {
        setClass(this, CDib);
        if (src.field_0x4 === 0) {
            this.dibBlob = 0;
        } else {
            this.dibBlob = malloc(msize(src.field_0x4));
            const n = msize(src.field_0x4);
            memmove(this.dibBlob, src.field_0x4, n);
        }
        return this;
    }

    vt8(...args: any[]): any { return (this as any).getPixelColor(...args); }   // call sites not yet resolved

    vt10(...args: any[]): any { return (this as any).createBlank(...args); }   // call sites not yet resolved

    vt14(...args: any[]): any { return (this as any).loadBmp(...args); }   // call sites not yet resolved

    // Original: sub_407df3 at 0x407df3
    // Assignment operator. Never referenced in the original.
    /** Replaces this DIB's data blob with a freshly allocated copy of the source's. */
    assignBlobFrom(sourceDib: any) {
        const oldBlob = this.dibBlob;
        if (oldBlob) {
            free(oldBlob);
        }
        this.dibBlob = malloc(msize(sourceDib.field_0x4));
        const n = msize(sourceDib.field_0x4);
        memmove(this.dibBlob, sourceDib.field_0x4, n);
        return this;
    }

    // Original: sub_408226 at 0x408226
    // No direct call site in the original.
    /** Returns the palette entry count of a CDib's header blob. */
    getColorCount() {
        return getDibHeaderColorCount(this.dibBlob);
    }
}

