// free_468de0.js — free functions (no owning class per _owners_final.json), batch B_468de0.
// Strict port of: sub_468de0, sub_468e50.
//
// Representations used in this file (_conventions.md §4, §12b, §12c):
//  - Image addresses (file names from table 0x49f2bc, mode "r" 0x49f2de, message strings 0x49f2e0..0x49f32c)
//    are VAs as numbers (§4). Table 0x49f2bc (4 x char*), 0x49f2cc (4 x dword checksum) and the int16 count
//    0x49f2dc are read-only (_globals.json mutable:false) and read with ro_u32 / ro_i16.
//    reko Capone_CRT_XIA_0000.asm 0x49f2bc: 7C F2 49 00 8C F2 49 00 9C F2 49 00 AC F2 49 00 (0x49f27c,
//    0x49f28c, 0x49f29c, 0x49f2ac); 0x49f2cc: C0 00 00 00 B3 04 00 00 AF 00 00 00 EB 05 00 00; 0x49f2dc: 04 00.
// <imports>
import { ro_i16, ro_u32 } from "../runtime/image.js";
import { feof, fclose, fopen, fgetc } from "./crt.js";
// </imports>

// Port of sub_468de0 — PseudoC-result/sub_468de0.c; ghidra fcn.00468de0.c; disasm 0x468de0
// cdecl; s0 = file name (char*). Opens it with fopen(s0, "r") and returns the sum of all bytes read by fgetc,
// reduced modulo 0x601 after every byte (unsigned div). Returns 0 if fopen fails.
/** Returns the byte sum of a file modulo 0x601, or 0 if it cannot be opened. */
export function computeFileChecksum(fileName) {
    // 0x468de6..0x468df6: push 0x49f2de ("r"); push [ebp+8]; call 0x46af58 (fopen); add esp,8; mov ebx,eax
    const ebx = fopen(fileName, 0x49f2de);
    if (!ebx) {                                         // 0x468df8: test ebx,ebx; jne 0x468e03
        return 0;                                       // 0x468dfc: xor eax,eax
    }
    let esi = 0;                                        // 0x468e03: xor esi,esi
    // 0x468e05..0x468e10: push ebx; call 0x404b90 (feof); add esp,4; test eax,eax; je 0x468e22
    if (!feof(ebx)) {
        do {
            // 0x468e22..0x468e2b: push ebx; call 0x46cf88 (fgetc); add esp,4; mov edi,eax
            const edi = fgetc(ebx);
            if ((edi | 0) !== -1) {                     // 0x468e2d: cmp edi,-1; je 0x468e41
                esi = (esi + edi) >>> 0;                // 0x468e32: add esi,edi
                esi = (esi % 0x601) >>> 0;              // 0x468e34..0x468e3f: mov ecx,0x601; mov eax,esi; xor edx,edx; div ecx; mov esi,edx
            }
            // 0x468e41..0x468e4e: push ebx; call 0x404b90 (feof); add esp,4; test eax,eax; je 0x468e22; jmp 0x468e12
        } while (!feof(ebx));
    }
    fclose(ebx);                                    // 0x468e12..0x468e18: push ebx; call 0x46ae64 (fclose); add esp,4
    return esi;                                         // 0x468e1b: mov eax,esi
}

// Port of sub_468e50 — PseudoC-result/sub_468e50.c; ghidra fcn.00468e50.c; disasm 0x468e50
// cdecl, no params. For i in [0, *(int16*)0x49f2dc): checksum of file ro_u32(0x49f2bc + 4*i) (sub_468de0) must
// equal ro_u32(0x49f2cc + 4*i); returns 0 on the first mismatch, else 1.
/** Checks every listed data file against its expected checksum; returns 1 if all match. */
export function verifyDataFileChecksums() {
    // 0x468e53: push eax (reserves [ebp-4])
    let ebx = 0;                                        // 0x468e56: xor ebx,ebx (bx = i, int16)
    // 0x468e58: cmp word [0x49f2dc], bx; jg 0x468e6c (signed word compare)
    if (ro_i16(0x49f2dc) > ebx) {
        do {
            const ecx = Math.imul((ebx << 16) >> 16, 4); // 0x468e6c..0x468e6f: movsx ecx,bx; shl ecx,2
            // 0x468e72..0x468e82: push [ecx+0x49f2bc]; mov [ebp-4],ecx; call 0x468de0; mov esi,eax; add esp,4
            const esi = computeFileChecksum(ro_u32(0x49f2bc + ecx));
            // 0x468e85..0x468e90: mov ecx,[ebp-4]; mov ecx,[ecx+0x49f2cc]; cmp ecx,esi; je 0x468e9a
            if ((ro_u32(0x49f2cc + ecx) >>> 0) !== (esi >>> 0)) {
                return 0;                               // 0x468e92: xor eax,eax
            }
            ebx = ((ebx + 1) << 16) >> 16;              // 0x468e9a: inc bx
            // 0x468e9c: cmp bx, word [0x49f2dc]; jl 0x468e6c (signed word compare)
        } while (ebx < ro_i16(0x49f2dc));
    }
    return 1;                                           // 0x468e61: mov eax,1
}
