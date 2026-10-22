// free_468de0.js — free functions (no owning class per _owners_final.json), batch B_468de0.
// Strict port of: sub_468de0, sub_468e50.
//
// Representations used in this file:
//  - Image addresses (file names from table 0x49f2bc, mode "r" 0x49f2de, message strings 0x49f2e0..0x49f32c)
//    are VAs as numbers. Table 0x49f2bc (4 x char*), 0x49f2cc (4 x dword checksum) and the int16 count
//    0x49f2dc are read-only (_globals.json mutable:false) and read with ro_u32 / ro_i16.
//    reko Capone_CRT_XIA_0000.asm 0x49f2bc: 7C F2 49 00 8C F2 49 00 9C F2 49 00 AC F2 49 00 (0x49f27c,
//    0x49f28c, 0x49f29c, 0x49f2ac); 0x49f2cc: C0 00 00 00 B3 04 00 00 AF 00 00 00 EB 05 00 00; 0x49f2dc: 04 00.
// <imports>
import { ro_i16, ro_u32 } from "../runtime/image.js";
import { fclose, feof, fgetc, fopen } from "./crt.js";
// </imports>

// Original: sub_468de0 at 0x468de0
// cdecl; s0 = file name (char*). Opens it with fopen(s0, "r") and returns the sum of all bytes read by fgetc,
// reduced modulo 0x601 after every byte (unsigned div). Returns 0 if fopen fails.
/** Returns the byte sum of a file modulo 0x601, or 0 if it cannot be opened. */
export function computeFileChecksum(fileName) {
    const file = fopen(fileName, 0x49f2de);
    if (!file) {
        return 0;
    }
    let sum = 0;
    if (!feof(file)) {
        do {
            const ch = fgetc(file);
            if ((ch | 0) !== -1) {
                sum = (sum + ch) >>> 0;
                sum = (sum % 0x601) >>> 0;
            }
        } while (!feof(file));
    }
    fclose(file);
    return sum;
}

// Original: sub_468e50 at 0x468e50
// cdecl, no params. For i in [0, *(int16*)0x49f2dc): checksum of file ro_u32(0x49f2bc + 4*i) (sub_468de0) must
// equal ro_u32(0x49f2cc + 4*i); returns 0 on the first mismatch, else 1.
/** Checks every listed data file against its expected checksum; returns 1 if all match. */
export function verifyDataFileChecksums() {
    let fileIdx = 0;
    // signed word compare
    if (ro_i16(0x49f2dc) > fileIdx) {
        do {
            const tableOff = Math.imul((fileIdx << 16) >> 16, 4);
            const checksum = computeFileChecksum(ro_u32(0x49f2bc + tableOff));
            if ((ro_u32(0x49f2cc + tableOff) >>> 0) !== (checksum >>> 0)) {
                return 0;
            }
            fileIdx = ((fileIdx + 1) << 16) >> 16;
            // signed word compare
        } while (fileIdx < ro_i16(0x49f2dc));
    }
    return 1;
}
