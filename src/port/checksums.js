// Checksums of the game's data files.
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
            const tableOff = (fileIdx) * 4;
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
