// CDib.js — CDib (vtable 0x4768d8, size 8; UIObjectsSmall.md §15).
// Strict port of: sub_407d50, sub_407d73, sub_407d92, sub_407ed0, sub_408113, sub_408164, sub_408180,
// sub_4081b1, sub_408203, sub_408240, sub_408342, sub_408358, sub_408382, sub_4083d0, sub_4084b0,
// sub_4084d0, sub_4084f0, sub_408510, sub_408530.
//
// Fields (_layouts.json "CDib"): vtable (+0x0), field_0x4 (+0x4, ptr → heap DIB blob).
//
// Representations used in this file (UIObjectsSmall.md §15 says the blob is "an external byte buffer and
// not a struct field"; same choices as free_402000.js, which ports the neighbouring sub_407df3):
//  - The heap DIB blob (malloc sub_46b418 result) is a Uint8Array: BITMAPINFOHEADER at +0 (biSize +0,
//    biWidth +4, biHeight +8, word biPlanes +0xc, word biBitCount +0xe, biCompression +0x10, ...,
//    biClrUsed +0x20), RGBQUAD[256] at +0x28, pixel bits at +0x428 (sub_408240 0x408262..0x4082da).
//    Multi-byte accesses are little-endian through rd16u / rd32 / wr16 / wr32 from mem.js (§12b).
//  - A byte pointer INTO the blob (blob+0x28, blob+0x428, pixel address) is a typed-array view starting at
//    that byte (`blob.subarray(off)`); C `p[k]` is `p[k]`. Pointer increments are kept as an integer
//    offset into that view.
//  - Stack-local raw structs read with fread (BITMAPFILEHEADER, BITMAPINFOHEADER, BITMAPCOREHEADER,
//    RGBTRIPLE) are Uint8Arrays of their byte size. The BITMAPINFOHEADER local is kept as bytes rather than
//    a W32_BITMAPINFOHEADER (§12d) because it is filled by fread (sub_46b614) and memmoved into the byte blob
//    (sub_469380); this choice predates the §12b struct<->bytes rule, under which a W32_BITMAPINFOHEADER would also work.
//  - The RECT out-param of sub_408358 is the caller's W32_RECT (§12d): left +0x0, top +0x4, right +0x8,
//    bottom +0xc (SDK offsets).
// <imports>
import { byteN, idiv32, rd16u, rd32, ult, wr16, wr32 } from "../runtime/mem.js";
import { StretchDIBits } from "../runtime/win32.js";
import { setClass } from "./classes.ts";
import { sub_469380, sub_46ae64, sub_46af58, sub_46b05c, sub_46b37c, sub_46b418, sub_46b5c0, sub_46b614, sub_46b768 } from "./crt.js";
import { sub_407e65 } from "./free_407e51.js";
// </imports>

// Port of sub_407d50 — PseudoC-result/sub_407d50.c; ghidra fcn.00407d50.c; disasm 0x407d50
// CDib ctor. __thiscall (ecx = this), plain `ret` → no stack params. Returns this.
export function sub_407d50(arg1: any) {
    const ebx = arg1;                        // 0x407d54: mov ebx, ecx
    setClass(ebx, CDib);                  // 0x407d56: mov dword [ebx], 0x4768d8
    ebx.field_0x4 = 0;                       // 0x407d5c: mov dword [ebx+0x4], 0
    CDib.prototype.createBlank.call(ebx, 0x10, 0x10);             // 0x407d63..0x407d69: push 0x10 (h); push 0x10 (w); mov ecx,ebx; call sub_408240
    return ebx;                              // 0x407d6e: mov eax, ebx
}

// Port of sub_407d92 — PseudoC-result/sub_407d92.c; ghidra (absent); disasm 0x407d92
// CDib copy-ctor. __thiscall, ret 4: arg1 = ecx (this), s0 = source CDib. Returns this.
// No `call 0x407d92` exists in capone_text.dis (only reachable if referenced indirectly).
export function sub_407d92(arg1: any, s0: any) {
    const ebx = arg1;                        // 0x407d98: mov ebx, ecx
    const esi = s0;                          // 0x407d9a: mov esi, [ebp+8]
    setClass(ebx, CDib);                  // 0x407d9d: mov dword [ebx], 0x4768d8
    if (esi.field_0x4 === 0) {               // 0x407da3..0x407da7: cmp dword [esi+0x4], 0; jne 0x407db2
        ebx.field_0x4 = 0;                   // 0x407da9: mov dword [ebx+0x4], 0
    } else {
        // 0x407db2..0x407dba: lea ecx,[esi+0x4]; push [ecx]; [ebp-4]=ecx; call sub_46b768 (_msize)
        // 0x407dc2..0x407dc8: push eax; call sub_46b418 (malloc); mov [ebx+0x4], eax
        ebx.field_0x4 = sub_46b418(sub_46b768(esi.field_0x4));
        // 0x407dcb..0x407dd0: ecx=[ebp-4]; push [ecx] (esi+0x4 re-read); call sub_46b768 (_msize)
        const n = sub_46b768(esi.field_0x4);
        // 0x407dd8..0x407de1: push eax; push [esi+0x4] (via [ebp-4]); push [ebx+0x4]; call sub_469380 (memmove)
        sub_469380(ebx.field_0x4, esi.field_0x4, n);
    }
    return ebx;                              // 0x407de9: mov eax, ebx
}

// vtable 0x4768d8
export class CDib {
    [key: string]: any;   // fields are not declared yet
    // Port of sub_407ed0 — PseudoC-result/sub_407ed0.c; ghidra fcn.00407ed0.c; disasm 0x407ed0
    // CDib vtable +0x14: load an 8-bit uncompressed .bmp file. __thiscall, ret 4: arg1 = ecx (this),
    // s0 = file name (char*). Returns 1 on success, 0 on failure.
    /** Load an 8-bit uncompressed .bmp file; return 1 on success */
    loadBmp(fileName: any): any {
        let ebx: any = 0;                             // 0x407edc: xor ebx, ebx
        let var_58: any = 0;                          // 0x407ede: mov [ebp-0x58], ebx (blob)
        const bf = new Uint8Array(0xe);          // [ebp-0x54..-0x47] BITMAPFILEHEADER (+0 bfType, +2 bfSize, +0xa bfOffBits)
        const bi = new Uint8Array(0x28);         // [ebp-0x44..-0x1d] BITMAPINFOHEADER
        const bc = new Uint8Array(0xc);          // [ebp-0x1c..-0x11] BITMAPCOREHEADER
        const tri = new Uint8Array(4);           // [ebp-0x4..-0x1] RGBTRIPLE read buffer (dword slot)
        let var_10: any = 0;                          // [ebp-0x10] colour count
        let var_c: any = 0;                           // [ebp-0xc] bits size
        let var_8: any = 0;                           // [ebp-0x8] blob size
        let esi: any = 0;
        let fail: any = false;                        // marks a jump to 0x408030 (structured form of the goto)
        // 0x407ee1..0x407eee: push 0x4768d4 ("rb", reko CRT_XIA_0000 line 906); push [ebp+8]; call sub_46af58 (fopen)
        const edi = sub_46af58(fileName, 0x4768d4);
        if (edi === 0) {                         // 0x407ef1..0x407ef5: test edi,edi; je 0x40804a
            return 0;                            // 0x40804a: xor eax, eax; ret 4
        }
        // 0x407efb..0x407f04: push edi; push 0xe; push 1; push &bf; call sub_46b614 (fread)
        // 0x407f0c..0x407f13: mov ecx,0xe; cmp eax,ecx; jne 0x408030
        // 0x407f19..0x407f1f: cmp word [ebp-0x54], 0x4d42 ('BM'); jne 0x408030
        if (sub_46b614(bf, 1, 0xe, edi) !== 0xe || rd16u(bf, 0) !== 0x4d42) {
            fail = true;
        }
        if (!fail) {
            // 0x407f25..0x407f2e: push edi; push 0x28; push 1; push &bi; call sub_46b614 (fread)
            // 0x407f36..0x407f3d: mov ecx,0x28; cmp eax,ecx; jne 0x408030
            if (sub_46b614(bi, 1, 0x28, edi) !== 0x28) {
                fail = true;
            }
        }
        if (!fail) {
            const edx = rd32(bi, 0);             // 0x407f43: mov edx, [ebp-0x44] (biSize)
            if (edx !== 0x28) {                  // 0x407f46..0x407f48: cmp edx,ecx(0x28); je 0x407fbb
                if (edx !== 0xc) {               // 0x407f4a..0x407f51: mov eax,0xc; cmp edx,eax; jne 0x408030
                    fail = true;
                } else {
                    ebx = 1;                     // 0x407f57: mov ebx, 1
                    sub_46b05c(edi, 0xe, 0);     // 0x407f5c..0x407f61: push 0; push 0xe; push edi; call sub_46b05c (fseek)
                    // 0x407f69..0x407f71: push edi; push 0xc; push ebx; push &bc; call sub_46b614 (fread)
                    if (sub_46b614(bc, ebx, 0xc, edi) !== 0xc) { // 0x407f79..0x407f7c: cmp eax,0xc; jne 0x408030
                        fail = true;
                    } else {
                        wr32(bi, 0x0, 0x28);             // 0x407f82: mov dword [ebp-0x44], 0x28
                        wr32(bi, 0x4, rd16u(bc, 0x4));   // 0x407f89..0x407f8d: movzx ecx, word [ebp-0x18]; mov [ebp-0x40], ecx
                        wr32(bi, 0x8, rd16u(bc, 0x6));   // 0x407f90..0x407f94: movzx ecx, word [ebp-0x16]; mov [ebp-0x3c], ecx
                        wr16(bi, 0xc, rd16u(bc, 0x8));   // 0x407f97..0x407f9b: mov cx, word [ebp-0x14]; mov word [ebp-0x38], cx
                        wr16(bi, 0xe, rd16u(bc, 0xa));   // 0x407f9f..0x407fa3: mov cx, word [ebp-0x12]; mov word [ebp-0x36], cx
                        wr32(bi, 0x10, 0);               // 0x407fa7..0x407fa9: xor ecx,ecx; mov [ebp-0x34], ecx
                        wr32(bi, 0x14, 0);               // 0x407fac: mov [ebp-0x30], ecx
                        wr32(bi, 0x18, 0);               // 0x407faf: mov [ebp-0x2c], ecx
                        wr32(bi, 0x1c, 0);               // 0x407fb2: mov [ebp-0x28], ecx
                        wr32(bi, 0x20, 0);               // 0x407fb5: mov [ebp-0x24], ecx
                        wr32(bi, 0x24, 0);               // 0x407fb8: mov [ebp-0x20], ecx
                    }
                }
            }
        }
        if (!fail) {
            // 0x407fbb: (biSize == 0x28 joins here)
            var_10 = sub_407e65(bi);             // 0x407fbb..0x407fc4: lea ecx,[ebp-0x44]; push ecx; call sub_407e65; mov [ebp-0x10], eax
            wr32(bi, 0x20, 0x100);               // 0x407fc7: mov dword [ebp-0x24], 0x100 (biClrUsed)
            esi = var_10 << 2;                   // 0x407fce..0x407fd1: mov esi,[ebp-0x10]; shl esi, 2
            // 0x407fd7..0x407fdd: mov ecx,[ebp-0x52] (bfSize); sub ecx,[ebp-0x4a] (bfOffBits); mov [ebp-0xc], ecx
            var_c = (rd32(bf, 0x2) - rd32(bf, 0xa)) | 0;
            var_8 = (var_c + 0x428) | 0;         // 0x407fe0..0x407fe6: add ecx, 0x428; mov [ebp-0x8], ecx
            var_58 = sub_46b418(var_8);          // 0x407fe9..0x407ff4: push ecx; call sub_46b418 (malloc); mov [ebp-0x58], eax
            if (var_58 === 0) {                  // 0x407ff2/0x407ff7: test eax,eax; je 0x408030
                fail = true;
            }
        }
        if (!fail) {
            sub_46b37c(var_58, 0, var_8);        // 0x407ff9..0x407fff: push [ebp-0x8]; push 0; push eax; call sub_46b37c (memset)
            sub_469380(var_58, bi, 0x28);        // 0x408004..0x40800d: push 0x28; push &bi; push [ebp-0x58]; call sub_469380 (memmove)
            if (ebx === 0) {                     // 0x408015..0x408017: test ebx,ebx; jne 0x408055
                // 0x408019..0x408024: push edi; push esi; push 1; push ([ebp-0x58]+0x28); call sub_46b614 (fread)
                if (sub_46b614(var_58.subarray(0x28), 1, esi, edi) !== esi) { // 0x40802c..0x40802e: cmp eax,esi; je 0x40809a
                    fail = true;
                }
            } else {
                // 0x408055..0x408058: mov ebx,[ebp-0x58]; add ebx, 0x28 (pointer kept as view + offset)
                const pal = var_58.subarray(0x28);
                let k: any = 0;
                esi = 0;                         // 0x40805b: xor esi, esi
                if (var_10 > esi) {              // 0x40805d..0x408060: cmp [ebp-0x10], esi; jle 0x40809a (signed)
                    do {
                        // 0x408062..0x40806b: push edi; push 3; push 1; push &tri; call sub_46b614 (fread)
                        if (sub_46b614(tri, 1, 3, edi) !== 3) { // 0x408073..0x40807a: mov ecx,3; cmp eax,ecx; jne 0x408030
                            fail = true;
                            break;
                        }
                        pal[k] = tri[0];         // 0x40807c..0x40807f: mov cl,[ebp-0x4]; mov [ebx], cl
                        pal[k + 1] = tri[1];     // 0x408081..0x408084: mov cl,[ebp-0x3]; mov [ebx+0x1], cl
                        pal[k + 2] = tri[2];     // 0x408087..0x40808a: mov cl,[ebp-0x2]; mov [ebx+0x2], cl
                        pal[k + 3] = 0;          // 0x40808d: mov byte [ebx+0x3], 0
                        k = k + 4;               // 0x408091: add ebx, 4
                        esi = esi + 1;           // 0x408094: inc esi
                    } while (esi < var_10);      // 0x408095..0x408098: cmp esi,[ebp-0x10]; jl 0x408062 (signed)
                }
            }
        }
        if (!fail) {
            // 0x40809a: (both palette paths join here)
            sub_46b05c(edi, rd32(bf, 0xa), 0);   // 0x40809a..0x4080a0: push 0; push [ebp-0x4a] (bfOffBits); push edi; call sub_46b05c (fseek)
            // 0x4080a8..0x4080b7: push edi; push [ebp-0xc]; push 1; push ([ebp-0x58]+0x428); call sub_46b614 (fread)
            if (sub_46b614(var_58.subarray(0x428), 1, var_c, edi) !== var_c) { // 0x4080bf..0x4080c2: cmp eax,[ebp-0xc]; jne 0x408030
                fail = true;
            } else if (rd16u(var_58, 0xe) !== 0x8) { // 0x4080c8..0x4080d0: cmp word [eax+0xe], 8 (biBitCount); jne 0x408030
                fail = true;
            } else if (rd32(var_58, 0x10) !== 0) {   // 0x4080d6..0x4080da: cmp dword [eax+0x10], 0 (biCompression); jne 0x408030
                fail = true;
            }
        }
        if (fail) {
            sub_46ae64(edi);                     // 0x408030..0x408031: push edi; call sub_46ae64 (fclose)
            if (var_58 !== 0) {                  // 0x408039..0x40803d: cmp dword [ebp-0x58], 0; je 0x40804a
                sub_46b5c0(var_58);              // 0x40803f..0x408042: push [ebp-0x58]; call sub_46b5c0 (free)
            }
            return 0;                            // 0x40804a: xor eax, eax; ret 4
        }
        sub_46ae64(edi);                         // 0x4080e0..0x4080e1: push edi; call sub_46ae64 (fclose)
        const old = this.field_0x4;            // 0x4080e9..0x4080ec: mov eax,[ebp-0x5c]; mov eax,[eax+0x4]
        if (old) {                               // 0x4080ef..0x4080f1: test eax,eax; je 0x4080fc
            sub_46b5c0(old);                     // 0x4080f3..0x4080f4: push eax; call sub_46b5c0 (free)
        }
        this.field_0x4 = var_58;               // 0x4080fc..0x408102: mov eax,[ebp-0x58]; mov ecx,[ebp-0x5c]; mov [ecx+0x4], eax
        return 1;                                // 0x408105: mov eax, 1; ret 4
    }

    // Port of sub_4081b1 — PseudoC-result/sub_4081b1.c; ghidra (absent); disasm 0x4081b1
    // CDib vtable +0x8: pixel colour. __thiscall, ret 8: arg1 = ecx (this), s0 = x, s1 = y.
    // Returns the palette RGBQUAD as COLORREF: rgbBlue<<16 | rgbGreen<<8 | rgbRed.
    /** Return the palette colour (COLORREF) of the pixel at x,y */
    getPixelColor(x: any, y: any): any {
        // 0x4081bb..0x4081c9: push [ebp+0xc]; push [ebp+8]; mov ecx,[ebp-8]; call sub_408180; mov ebx, eax
        const ebx = this.getPixelIndex(x, y);
        const pal = this.getPalette();           // 0x4081cb..0x4081ce: mov ecx,[ebp-8]; call sub_408203 (palette ptr)
        const ecx = ebx & 0xff;                  // 0x4081d3..0x4081d5: xor ecx,ecx; mov cl, bl
        const var_4 = rd32(pal, ecx << 2);       // 0x4081d7..0x4081da: mov eax,[eax+4*ecx]; mov [ebp-0x4], eax
        let eax: any = byteN(var_4, 0);               // 0x4081dd..0x4081df: xor eax,eax; mov al, byte [ebp-0x4]
        eax = eax << 16;                         // 0x4081e2: shl eax, 0x10
        let c: any = byteN(var_4, 1);                 // 0x4081e5..0x4081e7: xor ecx,ecx; mov cl, byte [ebp-0x3]
        c = c & 0xffff;                          // 0x4081ea: and ecx, 0xffff
        c = c << 8;                              // 0x4081f0: shl ecx, 8
        eax = eax | c;                           // 0x4081f3: or eax, ecx
        c = byteN(var_4, 2);                     // 0x4081f5..0x4081f7: xor ecx,ecx; mov cl, byte [ebp-0x2]
        eax = eax | c;                           // 0x4081fa: or eax, ecx
        return eax;                              // 0x408200: ret 8
    }

    // Port of sub_408240 — PseudoC-result/sub_408240.c; ghidra fcn.00408240.c; disasm 0x408240
    // CDib vtable +0x10: create a w×h 8-bit DIB with a grey-ramp palette and a vertical gradient.
    // __thiscall, ret 8: arg1 = ecx (this), s0 = width, s1 = height. Returns 1, or 0 when malloc fails.
    /** Allocate an 8-bit DIB with grey palette and vertical gradient fill */
    createBlank(width: any, height: any): any {
        const old = this.field_0x4;            // 0x40824f..0x408252: mov eax,[ebp-0x14]; mov eax,[eax+0x4]
        if (old) {                               // 0x408255..0x408257: test eax,eax; je 0x408262
            sub_46b5c0(old);                     // 0x408259..0x40825a: push eax; call sub_46b5c0 (free)
        }
        let n: any = (width + 3) | 0;                   // 0x408262: lea eax, [esi+0x3]
        n = (n & ~3) | 0;                        // 0x408265: and al, -0x4
        n = Math.imul(n, height);                    // 0x408267: imul eax, [ebp+0xc]
        n = (n + 0x428) | 0;                     // 0x40826b: add eax, 0x428
        const eax: any = sub_46b418(n);          // 0x408270..0x408271: push eax; call sub_46b418 (malloc)
        this.field_0x4 = eax;                  // 0x408279..0x40827c: mov ecx,[ebp-0x14]; mov [ecx+0x4], eax
        if (eax === 0) {                         // 0x40827f..0x408281: test eax,eax; je 0x4082f4
            return 0;                            // 0x4082f4: xor eax, eax; ret 8
        }
        const edi = eax;                         // 0x408283: mov edi, eax
        wr32(edi, 0x0, 0x28);                    // 0x408285: mov dword [edi], 0x28 (biSize)
        wr32(edi, 0x4, width);                     // 0x40828b: mov [edi+0x4], esi (biWidth)
        wr32(edi, 0x8, height);                      // 0x40828e..0x408291: mov edx,[ebp+0xc]; mov [edi+0x8], edx (biHeight)
        wr16(edi, 0xc, 0x1);                     // 0x408294: mov word [edi+0xc], 1 (biPlanes)
        wr16(edi, 0xe, 0x8);                     // 0x40829a: mov word [edi+0xe], 8 (biBitCount)
        wr32(edi, 0x10, 0);                      // 0x4082a0..0x4082a2: xor edx,edx; mov [edi+0x10], edx
        wr32(edi, 0x14, 0);                      // 0x4082a5: mov [edi+0x14], edx
        wr32(edi, 0x18, 0);                      // 0x4082a8: mov [edi+0x18], edx
        wr32(edi, 0x1c, 0);                      // 0x4082ab: mov [edi+0x1c], edx
        wr32(edi, 0x20, 0);                      // 0x4082ae: mov [edi+0x20], edx
        wr32(edi, 0x24, 0);                      // 0x4082b1: mov [edi+0x24], edx
        const pal = this.getPalette();          // 0x4082b4..0x4082b9: call sub_408203 (ecx = this from 0x408279); mov ebx, eax
        let k: any = 0;                               // ebx offset into pal
        let var_10: any = 0;                          // 0x4082bb: mov [ebp-0x10], edx (edx = 0)
        do {
            const cl = var_10 & 0xff;            // 0x4082be: mov cl, byte [ebp-0x10]
            pal[k + 2] = cl;                     // 0x4082c1: mov [ebx+0x2], cl
            pal[k + 1] = cl;                     // 0x4082c4: mov [ebx+0x1], cl
            pal[k] = cl;                         // 0x4082c7: mov [ebx], cl
            pal[k + 3] = 0;                      // 0x4082c9: mov byte [ebx+0x3], 0
            k = k + 4;                           // 0x4082cd: add ebx, 4
            var_10 = (var_10 + 1) | 0;           // 0x4082d0: inc dword [ebp-0x10]
        } while (ult(var_10, 0x100));            // 0x4082d3..0x4082da: cmp [ebp-0x10], 0x100; jb 0x4082be
        let var_c: any = 0;                           // 0x4082dc..0x4082de: xor eax,eax; mov [ebp-0xc], eax
        if (height > var_c) {                        // 0x4082e1..0x4082e4: cmp [ebp+0xc], eax; jg 0x4082ff (signed)
            let var_4: any = 0;                       // 0x4082ff: mov [ebp-0x4], eax (eax = 0)
            do {
                // 0x408302..0x40830f: push [ebp-0xc] (y); push 0 (x); mov ecx,[ebp-0x14]; call sub_408113; mov edi, eax
                const row = this.getPixelPtr(0, var_c);
                let p: any = 0;                       // edi offset into row
                let ebx: any = 0;                     // 0x408311: xor ebx, ebx
                if (width > ebx) {                 // 0x408313..0x408315: cmp esi,ebx; jle 0x40832e (signed)
                    const var_8 = idiv32(var_4, height, 0x40831b) & 0xff; // 0x408317..0x40831e: mov eax,[ebp-4]; cdq; idiv dword [ebp+0xc]; mov [ebp-0x8], al
                    do {
                        row[p] = var_8;          // 0x408321..0x408327: mov cl,[ebp-0x8]; mov edx,edi; inc edi; mov [edx], cl
                        p = p + 1;
                        ebx = ebx + 1;           // 0x408329: inc ebx
                    } while (ebx < width);         // 0x40832a..0x40832c: cmp ebx,esi; jl 0x408321 (signed)
                }
                var_4 = (var_4 + 0x100) | 0;     // 0x40832e: add dword [ebp-0x4], 0x100
                var_c = (var_c + 1) | 0;         // 0x408335: inc dword [ebp-0xc]
            } while (var_c < height);                // 0x408338..0x40833e: mov eax,[ebp-0xc]; cmp eax,[ebp+0xc]; jl 0x408302 (signed)
        }
        return 1;                                // 0x4082e6 (via jmp 0x408340): mov eax, 1; ret 8
    }

    // Port of sub_408358 — PseudoC-result/sub_408358.c; ghidra (absent); disasm 0x408358
    // CDib vtable +0xc: fill a RECT {0, 0, width, height}. __thiscall, ret 4: arg1 = ecx (this), s0 = RECT*.
    // Returns eax = width (result of the last call).
    /** Fill rect with {0, 0, width, height} */
    getBounds(rect: any): any {
        rect.field_0x4 = 0;                       // 0x408362..0x408364: xor eax,eax; mov [edx+0x4], eax (top)
        rect.field_0x0 = 0;                       // 0x408367: mov [edx], eax (left)
        rect.field_0xc = this.readBiHeight();       // 0x408369..0x408371: mov ecx,[ebp-4]; call sub_408510 (height); mov [edx+0xc], eax
        const eax = this.readBiWidth();           // 0x408374: call sub_4084f0 (width; ecx unchanged)
        rect.field_0x8 = eax;                     // 0x408379: mov [edx+0x8], eax
        return eax;                              // 0x40837f: ret 4
    }

    // Port of sub_408382 — PseudoC-result/sub_408382.c; ghidra fcn.00408382.c; disasm 0x408382
    // CDib vtable +0x18: StretchDIBits the whole DIB to a DC. __thiscall, ret 0x14: arg1 = ecx (this),
    // s0 = hdc, s1 = xDest, s2 = yDest, s3 = DestWidth, s4 = DestHeight. Returns StretchDIBits' result.
    /** StretchDIBits the whole image onto a device context */
    stretchToDc(hdc: any, destX: any, destY: any, destWidth: any, destHeight: any): any {
        // Pushes in order: 0xcc0020 (SRCCOPY, 0x408388); 0 (DIB_RGB_COLORS, 0x40838d); sub_408530() (lpbmi = blob, 0x408391);
        // sub_408342() (lpBits, 0x408399); sub_408510() (SrcHeight, 0x40839f); sub_4084f0() (SrcWidth, 0x4083a5);
        // 0 (ySrc, 0x4083ab); 0 (xSrc, 0x4083ad); [ebp+0x18]..[ebp+8] (0x4083af..0x4083bb).
        const lpbmi = this.getBitmapInfo();           // 0x40838f..0x408391: mov ecx,ebx; call sub_408530
        const lpBits = this.getBits();          // 0x408397..0x408399: mov ecx,ebx; call sub_408342
        const srcH = this.readBiHeight();            // 0x40839f: call sub_408510 (ecx unchanged)
        const srcW = this.readBiWidth();            // 0x4083a5: call sub_4084f0 (ecx unchanged)
        // 0x4083be: call [0x401f34] (GDI32 StretchDIBits, crt-library.md import table)
        return StretchDIBits(hdc, destX, destY, destWidth, destHeight, 0, 0, srcW, srcH, lpBits, lpbmi, 0, 0xcc0020);
    }

    // Port of sub_4083d0 — PseudoC-result/sub_4083d0.c; ghidra (absent); disasm 0x4083d0
    // CDib vtable +0x1c: copy a rectangle of pixels from this DIB into another, optionally with a transparent
    // colour key. __thiscall, ret 0x20: arg1 = ecx (this, source), s0 = destination CDib, s1 = dest x, s2 = dest y,
    // s3 = width in bytes, s4 = rows, s5 = source x, s6 = source y, s7 = key (-1 = opaque copy; else low byte
    // compared with each source byte).
    /** Copy a pixel rectangle into another DIB, optionally skipping a transparent key */
    copyRectTo(dest: any, destX: any, destY: any, widthBytes: any, rows: any, srcX: any, srcY: any, colorKey: any): any {
        let edi: any = rows;                            // 0x4083dc: mov edi, [ebp+0x18]
        if (widthBytes === 0) {                          // 0x4083df..0x4083e3: cmp dword [ebp+0x14], 0; je 0x408488
            return; // eax not set: original returns caller's stale eax
        }
        if (edi === 0) {                         // 0x4083e9..0x4083eb: test edi,edi; je 0x408488
            return; // eax not set: original returns caller's stale eax
        }
        // 0x4083f1..0x408403: ecx = [ebp+0x20] + edi - 1; push ecx; push [ebp+0x1c]; mov ecx,[ebp-0x14]; call sub_408113; mov ebx, eax
        const ebx = this.getPixelPtr(srcX, (((srcY + edi) | 0) - 1) | 0);
        let eb: any = 0;                              // ebx offset into the source view
        // 0x408405..0x408417: ecx = [ebp+0x10] + edi - 1; push ecx; push [ebp+0xc]; mov ecx,[ebp+8]; call sub_408113; mov esi, eax
        const esi = dest.getPixelPtr(destX, (((destY + edi) | 0) - 1) | 0);
        let es: any = 0;                              // esi offset into the destination view
        const var_10 = this.getRowStride();       // 0x408419..0x408421: mov ecx,[ebp-0x14]; call sub_408164; mov [ebp-0x10], eax
        const var_c = dest.getRowStride();            // 0x408424..0x40842c: mov ecx,[ebp+8]; call sub_408164; mov [ebp-0xc], eax
        let ecx: any;
        if ((colorKey | 0) === -1) {                   // 0x40842f..0x408433: cmp dword [ebp+0x24], -1; jne 0x408458 (32-bit equality)
            let eax: any = var_c;                     // eax still holds sub_408164's result here
            ecx = edi;                           // 0x408435: mov ecx, edi
            edi = (edi - 1) | 0;                 // 0x408437: dec edi
            if (ecx === 0) {                     // 0x408438..0x40843a: test ecx,ecx; je 0x408488
                return eax;
            }
            for (;;) {
                // 0x40843c..0x408441: push [ebp+0x14]; push ebx; push esi; call sub_469380 (memmove dst=esi, src=ebx)
                eax = sub_469380(esi.subarray(es), ebx.subarray(eb), widthBytes);
                eb = (eb + var_10) | 0;          // 0x408446: add ebx, [ebp-0x10]
                es = (es + var_c) | 0;           // 0x408449: add esi, [ebp-0xc]
                ecx = edi;                       // 0x40844f: mov ecx, edi
                edi = (edi - 1) | 0;             // 0x408451: dec edi
                if (ecx === 0) {                 // 0x408452..0x408454: test ecx,ecx; je 0x408488
                    // UNVERIFIED: eax = memmove's return (dst view); no caller of vtable +0x1c is known to use it
                    return eax;
                }
            }                                    // 0x408456: jmp 0x40843c
        }
        const var_8 = (var_10 - widthBytes) | 0;         // 0x408458..0x40845e: mov ecx,[ebp-0x10]; sub ecx,[ebp+0x14]; mov [ebp-0x8], ecx
        const var_4 = (var_c - widthBytes) | 0;          // 0x408461..0x408467: mov ecx,[ebp-0xc]; sub ecx,[ebp+0x14]; mov [ebp-0x4], ecx
        const key = colorKey & 0xff;                   // 0x408494: cmp dl, byte [ebp+0x24]
        let eax: any = var_c;                         // eax still holds sub_408164's result here
        ecx = edi;                               // 0x40846a: mov ecx, edi
        edi = (edi - 1) | 0;                     // 0x40846c: dec edi
        if (ecx === 0) {                         // 0x40846d..0x40846f: test ecx,ecx; je 0x408488
            return eax;
        }
        do {
            eax = widthBytes;                            // 0x408471: mov eax, [ebp+0x14]
            ecx = eax;                           // 0x408474: mov ecx, eax
            eax = (eax - 1) | 0;                 // 0x408476: dec eax
            while (ecx !== 0) {                  // 0x408477..0x408479: test ecx,ecx; jne 0x408491
                const dl = ebx[eb];              // 0x408491: mov dl, byte [ebx]
                eb = eb + 1;                     // 0x408493: inc ebx
                if (dl === key) {                // 0x408494..0x408497: cmp dl, byte [ebp+0x24]; je 0x4084a0
                    es = es + 1;                 // 0x4084a0: inc esi
                } else {
                    esi[es] = dl;                // 0x408499..0x40849c: mov ecx,esi; inc esi; mov [ecx], dl
                    es = es + 1;
                }
                ecx = eax;                       // 0x4084a1: mov ecx, eax
                eax = (eax - 1) | 0;             // 0x4084a3: dec eax
            }                                    // 0x4084a4..0x4084a8: test ecx,ecx; jne 0x408491; jmp 0x40847b
            eb = (eb + var_8) | 0;               // 0x40847b: add ebx, [ebp-0x8]
            es = (es + var_4) | 0;               // 0x40847e: add esi, [ebp-0x4]
            ecx = edi;                           // 0x408481: mov ecx, edi
            edi = (edi - 1) | 0;                 // 0x408483: dec edi
        } while (ecx !== 0);                     // 0x408484..0x408486: test ecx,ecx; jne 0x408471
        // UNVERIFIED: eax = inner counter leftover (-1); no caller of vtable +0x1c is known to use it
        return eax;                              // 0x408488..0x40848e: ret 0x20
    }

    // Port of sub_4084b0 — PseudoC-result/sub_4084b0.c; ghidra fcn.004084b0.c; disasm 0x4084b0
    // CDib vtable +0x0: width. __thiscall (ecx = this), plain `ret`.
    /** Return the DIB width */
    getWidth(): any {
        return this.readBiWidth();                 // 0x4084b4..0x4084ba: [ebp-4]=ecx; mov ecx,[ebp-4]; call sub_4084f0
    }

    // Port of sub_4084d0 — PseudoC-result/sub_4084d0.c; ghidra fcn.004084d0.c; disasm 0x4084d0
    // CDib vtable +0x4: height. __thiscall (ecx = this), plain `ret`.
    /** Return the DIB height */
    getHeight(): any {
        return this.readBiHeight();                 // 0x4084d4..0x4084da: [ebp-4]=ecx; mov ecx,[ebp-4]; call sub_408510
    }

    // Port of sub_407d73 — PseudoC-result/sub_407d73.c; ghidra fcn.00407d73.c; disasm 0x407d73
    // CDib dtor. __thiscall (ecx = this), plain `ret`. eax = blob (0 when none) or free's eax.
    /** Non-virtual dtor: restores the vtable and frees the DIB blob. */
    destructDib(): any {
        setClass(this, CDib);                  // 0x407d79: mov dword [ebx], 0x4768d8
        let eax: any = this.field_0x4;                 // 0x407d7f: mov eax, [ebx+0x4]
        if (eax) {                               // 0x407d82..0x407d84: test eax,eax; je 0x407d8f
            // 0x407d86..0x407d8c: push eax; call sub_46b5c0 (free); add esp,4
            eax = sub_46b5c0(eax);               // UNVERIFIED: eax after free is free's leftover eax (header ptr / lock path); no caller uses it
        }
        return eax;                              // 0x407d8f..0x407d91: ret
    }

    // Port of sub_408113 — PseudoC-result/sub_408113.c; ghidra fcn.00408113.c; disasm 0x408113
    // Pixel address. __thiscall, ret 8: arg1 = ecx (this), s0 = x, s1 = y. Returns a byte pointer into the blob
    // bits (bottom-up DIB rows) or 0 when x >= width or y >= height (signed compares; negative x/y not tested).
    /** Returns a pointer to pixel (x, y) in the bottom-up bits, or 0 if out of range. */
    getPixelPtr(x: any, y: any): any {
        // 0x40811a..0x408124: mov ecx,ebx; call sub_4084f0 (width); cmp eax,[ebp+8]; jle 0x408130
        // 0x408126..0x40812e: call sub_408510 (height; ecx still this); cmp eax,[ebp+0xc]; jg 0x408139
        if (this.readBiWidth() <= x || !(this.readBiHeight() > y)) {
            return 0;                            // 0x408130: xor eax, eax; ret 8
        }
        const var_4 = this.getRowStride();           // 0x408139..0x408140: mov ecx,ebx; call sub_408164 (stride); mov [ebp-0x4], eax
        let eax: any = this.readBiHeight();               // 0x408143..0x408145: mov ecx,ebx; call sub_408510 (height)
        eax = (eax - y) | 0;                    // 0x40814a: sub eax, [ebp+0xc]
        eax = (eax - 1) | 0;                     // 0x40814d: dec eax
        eax = Math.imul(eax, var_4);             // 0x40814e: imul eax, [ebp-0x4]
        // 0x408152: add eax, [ebx+0x4]  (pointer base → view below)
        eax = (eax + x) | 0;                    // 0x408155: add eax, [ebp+8]
        eax = (eax + 0x428) | 0;                 // 0x408158: add eax, 0x428 (bits offset in blob)
        // UNVERIFIED: a negative x or y (never tested by the original) yields a pointer before the blob (negative
        // offset) or past its end (negative y); a typed-array view cannot represent either (subarray counts a
        // negative offset from the end and clamps an offset past the end to an empty view).
        // _conventions.md §12b: a pointer outside the buffer cannot be represented -> throw.
        if (eax < 0 || eax > this.field_0x4.length) {
            throw new Error('UNVERIFIED: sub_408113 pixel pointer outside the DIB blob (offset ' + eax + ')');
        }
        return this.field_0x4.subarray(eax);
    }

    // Port of sub_408164 — PseudoC-result/sub_408164.c; ghidra fcn.00408164.c; disasm 0x408164
    // Row stride. __thiscall (ecx = this), plain `ret`. Returns (width + 3) with the low two bits cleared.
    /** Returns the row stride: width rounded up to a multiple of 4. */
    getRowStride(): any {
        let eax: any = this.readBiWidth();              // 0x408168..0x40816e: [ebp-4]=ecx; mov ecx,[ebp-4]; call sub_4084f0 (width)
        eax = (eax + 3) | 0;                     // 0x408173: add eax, 3
        eax = (eax & ~3) | 0;                    // 0x408176: and al, -0x4 (only bits 0..1 change)
        return eax;
    }

    // Port of sub_408180 — PseudoC-result/sub_408180.c; ghidra fcn.00408180.c; disasm 0x408180
    // Pixel byte. __thiscall, ret 8: arg1 = ecx (this), s0 = x, s1 = y. Returns al = pixel index, or 0.
    /** Returns the palette index of pixel (x, y), or 0 if out of range. */
    getPixelIndex(x: any, y: any): any {
        // 0x408186..0x408192: [ebp-8]=ecx; push [ebp+0xc]; push [ebp+8]; mov ecx,[ebp-8]; call sub_408113
        const var_4 = this.getPixelPtr(x, y);  // 0x408199: mov [ebp-0x4], eax
        if (var_4 === 0) {                       // 0x408197/0x40819c: test eax,eax; jne 0x4081a6
            return 0;                            // 0x40819e: xor eax, eax; ret 8
        }
        // 0x4081a6..0x4081a9: mov eax,[ebp-4]; mov al, byte [eax]
        // al-only result: bits 8..31 of eax are the pointer's upper bytes; the only caller (sub_4081b1 0x4081d5)
        // uses bl only.
        return var_4[0];
    }

    // Port of sub_408203 — PseudoC-result/sub_408203.c; ghidra fcn.00408203.c; disasm 0x408203
    // Palette pointer. __thiscall (ecx = this), plain `ret`. Returns blob+0x28 (RGBQUAD[256]) or 0 without a blob.
    /** Returns the RGBQUAD palette (blob+0x28), or 0 without a blob. */
    getPalette(): any {
        if (this.field_0x4 === 0) {             // 0x40820a..0x408211: cmp dword [eax+0x4], 0; jne 0x408219
            return 0;                            // 0x408213: xor eax, eax
        }
        return this.field_0x4.subarray(0x28);   // 0x408219..0x40821f: mov eax,[eax+0x4]; add eax, 0x28
    }

    // Port of sub_408342 — PseudoC-result/sub_408342.c; ghidra fcn.00408342.c; disasm 0x408342
    // Bits pointer. __thiscall (ecx = this), plain `ret`. Returns blob+0x428 (no null test in the original).
    /** Returns a pointer to the pixel bits (blob+0x428). */
    getBits(): any {
        // 0x408349..0x40834f: mov eax,[eax+0x4]; add eax, 0x428
        // UNVERIFIED: with field_0x4 == 0 the original returns the bogus pointer 0x428; here .subarray throws.
        return this.field_0x4.subarray(0x428);
    }

    // Port of sub_4084f0 — PseudoC-result/sub_4084f0.c; ghidra fcn.004084f0.c; disasm 0x4084f0
    // biWidth of the blob. __thiscall (ecx = this), plain `ret`.
    /** Returns biWidth from the DIB header. */
    readBiWidth(): any {
        // UNVERIFIED: with field_0x4 == 0 (only after a failed malloc in sub_408240) the original faults on this
        // read; rd32 throws on a non-buffer instead.
        return rd32(this.field_0x4, 0x4);       // 0x4084f7..0x4084fd: mov eax,[eax+0x4]; mov eax,[eax+0x4]
    }

    // Port of sub_408510 — PseudoC-result/sub_408510.c; ghidra fcn.00408510.c; disasm 0x408510
    // biHeight of the blob. __thiscall (ecx = this), plain `ret`.
    /** Returns biHeight from the DIB header. */
    readBiHeight(): any {
        // UNVERIFIED: with field_0x4 == 0 the original faults on this read; rd32 throws instead (see sub_4084f0).
        return rd32(this.field_0x4, 0x8);       // 0x408517..0x40851d: mov eax,[eax+0x4]; mov eax,[eax+0x8]
    }

    // Port of sub_408530 — PseudoC-result/sub_408530.c; ghidra fcn.00408530.c; disasm 0x408530
    // Blob pointer (BITMAPINFO*). __thiscall (ecx = this), plain `ret`.
    /** Returns the DIB blob (BITMAPINFO header + palette + bits). */
    getBitmapInfo(): any {
        return this.field_0x4;                  // 0x408537..0x40853a: mov eax,[eax+0x4]
    }

    vt0(...args: any[]): any { return (this as any).getWidth(...args); }   // call sites not yet resolved

    vt4(...args: any[]): any { return (this as any).getHeight(...args); }   // call sites not yet resolved

    vt8(...args: any[]): any { return (this as any).getPixelColor(...args); }   // call sites not yet resolved

    vtc(...args: any[]): any { return (this as any).getBounds(...args); }   // call sites not yet resolved

    vt10(...args: any[]): any { return (this as any).createBlank(...args); }   // call sites not yet resolved

    vt14(...args: any[]): any { return (this as any).loadBmp(...args); }   // call sites not yet resolved
}

