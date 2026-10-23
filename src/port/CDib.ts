// CDib.js — CDib (vtable 0x4768d8, size 8; UIObjectsSmall.md §15).
// Strict port of: sub_407d50, sub_407d73, sub_407d92, sub_407ed0, sub_408113, sub_408164, sub_408180,
// sub_4081b1, sub_408203, sub_408240, sub_408342, sub_408358, sub_408382, sub_4083d0, sub_4084b0,
// sub_4084d0, sub_4084f0, sub_408510, sub_408530.
//
// Fields: vtable (+0x0), dibBlob (+0x4) (+0x4, ptr → heap DIB blob).
//
// Representations used in this file (UIObjectsSmall.md §15 says the blob is "an external byte buffer and
// not a struct field"; same choices as free_402000.js, which ports the neighbouring sub_407df3):
//  - The heap DIB blob (malloc sub_46b418 result) is a Uint8Array: BITMAPINFOHEADER at +0 (biSize +0,
//    biWidth +4, biHeight +8, word biPlanes +0xc, word biBitCount +0xe, biCompression +0x10, ...,
//    biClrUsed +0x20), RGBQUAD[256] at +0x28, pixel bits at +0x428 (sub_408240 0x408262..0x4082da).
//    Multi-byte accesses are little-endian through rd16u / rd32 / wr16 / wr32 from mem.js.
//  - A byte pointer INTO the blob (blob+0x28, blob+0x428, pixel address) is a typed-array view starting at
//    that byte (`blob.subarray(off)`); C `p[k]` is `p[k]`. Pointer increments are kept as an integer
//    offset into that view.
//  - Stack-local raw structs read with fread (BITMAPFILEHEADER, BITMAPINFOHEADER, BITMAPCOREHEADER,
//    RGBTRIPLE) are Uint8Arrays of their byte size. The BITMAPINFOHEADER local is kept as bytes rather than
//    a W32_BITMAPINFOHEADER because it is filled by fread (sub_46b614) and memmoved into the byte blob
//    (sub_469380); this choice predates the §12b struct<->bytes rule, under which a W32_BITMAPINFOHEADER would also work.
//  - The RECT out-param of sub_408358 is the caller's W32_RECT: left +0x0, top +0x4, right +0x8,
//    bottom +0xc (SDK offsets).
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
    // CDib vtable +0x14: load an 8-bit uncompressed .bmp file. __thiscall, ret 4: arg1 = ecx (this),
    // s0 = file name (char*). Returns 1 on success, 0 on failure.
    /** Load an 8-bit uncompressed .bmp file; return 1 on success */
    loadBmp(fileName: any) {
        let isCore = 0;
        let newBlob: any = 0;
        const bf = new Uint8Array(0xe);          // [ebp-0x54..-0x47] BITMAPFILEHEADER (+0 bfType, +2 bfSize, +0xa bfOffBits)
        const bi = new Uint8Array(0x28);         // [ebp-0x44..-0x1d] BITMAPINFOHEADER
        const bc = new Uint8Array(0xc);          // [ebp-0x1c..-0x11] BITMAPCOREHEADER
        const tri = new Uint8Array(4);           // [ebp-0x4..-0x1] RGBTRIPLE read buffer (dword slot)
        let colorCount = 0;                          // [ebp-0x10] colour count
        let bitsSize: any = 0;                           // [ebp-0xc] bits size
        let blobSize: any = 0;                           // [ebp-0x8] blob size
        let n: any = 0;
        let fail = false;                        // marks a jump to 0x408030 (structured form of the goto)
        // "rb", reko CRT_XIA_0000 line 906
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
                // pointer kept as view + offset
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
    // CDib vtable +0x8: pixel colour. __thiscall, ret 8: arg1 = ecx (this), s0 = x, s1 = y.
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
    // CDib vtable +0x10: create a w×h 8-bit DIB with a grey-ramp palette and a vertical gradient.
    // __thiscall, ret 8: arg1 = ecx (this), s0 = width, s1 = height. Returns 1, or 0 when malloc fails.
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
        let k = 0;                               // ebx offset into pal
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
                let p = 0;                       // edi offset into row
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
        return 1;                                // 0x4082e6 (via jmp 0x408340): mov eax, 1; ret 8
    }

    // Original: sub_408358 at 0x408358
    // CDib vtable +0xc: fill a RECT {0, 0, width, height}. __thiscall, ret 4: arg1 = ecx (this), s0 = RECT*.
    // Returns eax = width (result of the last call).
    /** Fill rect with {0, 0, width, height} */
    getBounds(rect: any) {
        rect.field_0x4 = 0;
        rect.field_0x0 = 0;
        rect.field_0xc = this.readBiHeight();
        const biWidth = this.readBiWidth();           // width; ecx unchanged
        rect.field_0x8 = biWidth;
        return biWidth;
    }

    // Original: sub_408382 at 0x408382
    // CDib vtable +0x18: StretchDIBits the whole DIB to a DC. __thiscall, ret 0x14: arg1 = ecx (this),
    // s0 = hdc, s1 = xDest, s2 = yDest, s3 = DestWidth, s4 = DestHeight. Returns StretchDIBits' result.
    /** StretchDIBits the whole image onto a device context */
    stretchToDc(hdc: any, destX: any, destY: any, destWidth: any, destHeight: any) {
        // Pushes in order: 0xcc0020 (SRCCOPY, 0x408388); 0 (DIB_RGB_COLORS, 0x40838d); sub_408530() (lpbmi = blob, 0x408391);
        // sub_408342() (lpBits, 0x408399); sub_408510() (SrcHeight, 0x40839f); sub_4084f0() (SrcWidth, 0x4083a5);
        // 0 (ySrc, 0x4083ab); 0 (xSrc, 0x4083ad); [ebp+0x18]..[ebp+8] (0x4083af..0x4083bb).
        const lpbmi = this.getBitmapInfo();
        const lpBits = this.getBits();
        const srcH = this.readBiHeight();
        const srcW = this.readBiWidth();
        // GDI32 StretchDIBits, crt-library.md import table
        return StretchDIBits(hdc, destX, destY, destWidth, destHeight, 0, 0, srcW, srcH, lpBits, lpbmi, 0, 0xcc0020);
    }

    // Original: sub_4083d0 at 0x4083d0
    // CDib vtable +0x1c: copy a rectangle of pixels from this DIB into another, optionally with a transparent
    // colour key. __thiscall, ret 0x20: arg1 = ecx (this, source), s0 = destination CDib, s1 = dest x, s2 = dest y,
    // s3 = width in bytes, s4 = rows, s5 = source x, s6 = source y, s7 = key (-1 = opaque copy; else low byte
    // compared with each source byte).
    /** Copy a pixel rectangle into another DIB, optionally skipping a transparent key */
    copyRectTo(dest: any, destX: any, destY: any, widthBytes: any, rows: any, srcX: any, srcY: any, colorKey: any) {
        let rowsLeft = rows;
        if (widthBytes === 0) {
            return; // eax not set: original returns caller's stale eax
        }
        if (rowsLeft === 0) {
            return; // eax not set: original returns caller's stale eax
        }
        const srcRow = this.getPixelPtr(srcX, (((srcY + rowsLeft) | 0) - 1) | 0);
        let eb = 0;                              // ebx offset into the source view
        const dstRow = dest.getPixelPtr(destX, (((destY + rowsLeft) | 0) - 1) | 0);
        let es = 0;                              // esi offset into the destination view
        const srcStride = this.getRowStride();
        const dstStride = dest.getRowStride();
        let remaining;
        if ((colorKey | 0) === -1) {
            let res = dstStride;                     // eax still holds sub_408164's result here
            remaining = rowsLeft;
            rowsLeft = (rowsLeft - 1) | 0;
            if (remaining === 0) {
                return res;
            }
            for (;;) {
                // memmove dst=esi, src=ebx
                res = memmove(dstRow.subarray(es), srcRow.subarray(eb), widthBytes);
                eb = (eb + srcStride) | 0;
                es = (es + dstStride) | 0;
                remaining = rowsLeft;
                rowsLeft = (rowsLeft - 1) | 0;
                if (remaining === 0) {
                    // UNVERIFIED: eax = memmove's return (dst view); no caller of vtable +0x1c is known to use it
                    return res;
                }
            }
        }
        const srcSkip = (srcStride - widthBytes) | 0;
        const dstSkip = (dstStride - widthBytes) | 0;
        const key = colorKey & 0xff;
        let res = dstStride;                         // eax still holds sub_408164's result here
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
        // UNVERIFIED: eax = inner counter leftover (-1); no caller of vtable +0x1c is known to use it
        return res;
    }

    // Original: sub_4084b0 at 0x4084b0
    // CDib vtable +0x0: width. __thiscall (ecx = this), plain `ret`.
    /** Return the DIB width */
    getWidth() {
        return this.readBiWidth();
    }

    // Original: sub_4084d0 at 0x4084d0
    // CDib vtable +0x4: height. __thiscall (ecx = this), plain `ret`.
    /** Return the DIB height */
    getHeight() {
        return this.readBiHeight();
    }

    // Original: sub_407d73 at 0x407d73
    // CDib dtor. __thiscall (ecx = this), plain `ret`. eax = blob (0 when none) or free's eax.
    /** Non-virtual dtor: restores the vtable and frees the DIB blob. */
    destructDib(): any {
        setClass(this, CDib);
        let blob = this.dibBlob;
        if (blob) {
            blob = free(blob);               // UNVERIFIED: eax after free is free's leftover eax (header ptr / lock path); no caller uses it
        }
        return blob;
    }

    // Original: sub_408113 at 0x408113
    // Pixel address. __thiscall, ret 8: arg1 = ecx (this), s0 = x, s1 = y. Returns a byte pointer into the blob
    // bits (bottom-up DIB rows) or 0 when x >= width or y >= height (signed compares; negative x/y not tested).
    /** Returns a pointer to pixel (x, y) in the bottom-up bits, or 0 if out of range. */
    getPixelPtr(x: number, y: number) {
        // height; ecx still this
        if (this.readBiWidth() <= x || !(this.readBiHeight() > y)) {
            return 0;
        }
        const rowStride = this.getRowStride();
        let byteOff = this.readBiHeight();
        byteOff = (byteOff - y) | 0;
        byteOff = (byteOff - 1) | 0;
        byteOff = Math.imul(byteOff, rowStride);
        // pointer base → view below
        byteOff = (byteOff + x) | 0;
        byteOff = (byteOff + 0x428) | 0;                 // bits offset in blob
        // UNVERIFIED: a negative x or y (never tested by the original) yields a pointer before the blob (negative
        // offset) or past its end (negative y); a typed-array view cannot represent either (subarray counts a
        // negative offset from the end and clamps an offset past the end to an empty view).
        // _conventions.md §12b: a pointer outside the buffer cannot be represented -> throw.
        if (byteOff < 0 || byteOff > this.dibBlob.length) {
            throw new Error('UNVERIFIED: sub_408113 pixel pointer outside the DIB blob (offset ' + byteOff + ')');
        }
        return this.dibBlob.subarray(byteOff);
    }

    // Original: sub_408164 at 0x408164
    // Row stride. __thiscall (ecx = this), plain `ret`. Returns (width + 3) with the low two bits cleared.
    /** Returns the row stride: width rounded up to a multiple of 4. */
    getRowStride() {
        let stride = this.readBiWidth();
        stride = (stride + 3) | 0;
        stride = stride & ~3;                    // only bits 0..1 change
        return stride;
    }

    // Original: sub_408180 at 0x408180
    // Pixel byte. __thiscall, ret 8: arg1 = ecx (this), s0 = x, s1 = y. Returns al = pixel index, or 0.
    /** Returns the palette index of pixel (x, y), or 0 if out of range. */
    getPixelIndex(x: any, y: any) {
        const pixelPtr = this.getPixelPtr(x, y);
        if (pixelPtr === 0) {
            return 0;
        }
        // al-only result: bits 8..31 of eax are the pointer's upper bytes; the only caller (sub_4081b1 0x4081d5)
        // uses bl only.
        return pixelPtr[0];
    }

    // Original: sub_408203 at 0x408203
    // Palette pointer. __thiscall (ecx = this), plain `ret`. Returns blob+0x28 (RGBQUAD[256]) or 0 without a blob.
    /** Returns the RGBQUAD palette (blob+0x28), or 0 without a blob. */
    getPalette() {
        if (this.dibBlob === 0) {
            return 0;
        }
        return this.dibBlob.subarray(0x28);
    }

    // Original: sub_408342 at 0x408342
    // Bits pointer. __thiscall (ecx = this), plain `ret`. Returns blob+0x428 (no null test in the original).
    /** Returns a pointer to the pixel bits (blob+0x428). */
    getBits() {
        // UNVERIFIED: with dibBlob (+0x4) == 0 the original returns the bogus pointer 0x428; here .subarray throws.
        return this.dibBlob.subarray(0x428);
    }

    // Original: sub_4084f0 at 0x4084f0
    // biWidth of the blob. __thiscall (ecx = this), plain `ret`.
    /** Returns biWidth from the DIB header. */
    readBiWidth() {
        // UNVERIFIED: with dibBlob (+0x4) == 0 (only after a failed malloc in sub_408240) the original faults on this
        // read; rd32 throws on a non-buffer instead.
        return rd32(this.dibBlob, 4);
    }

    // Original: sub_408510 at 0x408510
    // biHeight of the blob. __thiscall (ecx = this), plain `ret`.
    /** Returns biHeight from the DIB header. */
    readBiHeight() {
        // UNVERIFIED: with dibBlob (+0x4) == 0 the original faults on this read; rd32 throws instead (see sub_4084f0).
        return rd32(this.dibBlob, 8);
    }

    // Original: sub_408530 at 0x408530
    // Blob pointer (BITMAPINFO*). __thiscall (ecx = this), plain `ret`.
    /** Returns the DIB blob (BITMAPINFO header + palette + bits). */
    getBitmapInfo() {
        return this.dibBlob;
    }

    // Original: sub_407d50 at 0x407d50
    // CDib ctor. __thiscall (ecx = this), plain `ret` → no stack params. Returns this.
    /** Constructor (CDib). */
    initDib(): any {
        setClass(this, CDib);
        this.dibBlob = 0;
        CDib.prototype.createBlank.call(this, 0x10, 0x10);
        return this;
    }

    // Original: sub_407d92 at 0x407d92
    // CDib copy-ctor. __thiscall, ret 4: arg1 = ecx (this), s0 = source CDib. Returns this.
    // No `call 0x407d92` exists in capone_text.dis (only reachable if referenced indirectly).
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
    // __thiscall, ret 4: arg1 = ecx (CDib), s0 = source CDib. Frees this blob and replaces it with a copy of the
    // source blob (CDib assignment). No reference to 0x407df3 exists in the binary.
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
    // CDib method with no direct call site (_abi.json Q10: ecx taken as param). Returns the palette entry
    // count of the DIB blob's header.
    /** Returns the palette entry count of a CDib's header blob. */
    getColorCount() {
        return getDibHeaderColorCount(this.dibBlob);      // eax passed through
    }
}

