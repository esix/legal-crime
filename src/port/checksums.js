// Checksums of the game's data files.
// <imports>
import { fclose, feof, fgetc, fopen } from "./crt.js";
// </imports>

// The data files whose checksums are verified (image addresses of "Episode\ep1.epi" .. "Episode\ep4.epi"; char*
// table at 0x49f2bc), their expected checksums (table at 0x49f2cc) and their count (word at 0x49f2dc).
const CHECKED_FILE_NAMES = [4846204, 4846220, 4846236, 4846252];
const EXPECTED_CHECKSUMS = [0xc0, 0x4b3, 0xaf, 0x5eb];
const CHECKED_FILE_COUNT = 4;

// Original: sub_468de0 at 0x468de0
// Opens the file with fopen(name, "r") and returns the sum of all bytes read by fgetc, reduced modulo 0x601
// after every byte (unsigned). Returns 0 if fopen fails.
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
// For i in [0, CHECKED_FILE_COUNT): the checksum of file CHECKED_FILE_NAMES[i] must equal EXPECTED_CHECKSUMS[i];
// returns 0 on the first mismatch, else 1.
/** Checks every listed data file against its expected checksum; returns 1 if all match. */
export function verifyDataFileChecksums() {
    let fileIdx = 0;
    // signed word compare
    if (CHECKED_FILE_COUNT > fileIdx) {
        do {
            const checksum = computeFileChecksum(CHECKED_FILE_NAMES[fileIdx]);
            if ((EXPECTED_CHECKSUMS[fileIdx] >>> 0) !== (checksum >>> 0)) {
                return 0;
            }
            fileIdx = ((fileIdx + 1) << 16) >> 16;
            // signed word compare
        } while (fileIdx < CHECKED_FILE_COUNT);
    }
    return 1;
}
