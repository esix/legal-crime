// Checksums of the game's data files.
// <imports>
import { TextFile } from "./gameFiles.ts";
// </imports>

// The data files whose checksums are verified (char* table at 0x49f2bc), their expected checksums (table at 0x49f2cc) and their count (word at 0x49f2dc).
const CHECKED_FILE_NAMES = ["Episode\\ep1.epi", "Episode\\ep2.epi", "Episode\\ep3.epi", "Episode\\ep4.epi"];
const EXPECTED_CHECKSUMS = [0xc0, 0x4b3, 0xaf, 0x5eb];
const CHECKED_FILE_COUNT = 4;

// Original: sub_468de0 at 0x468de0
// The sum of the file's bytes as read in text mode (without CRs), reduced modulo 0x601 after every byte.
// Returns 0 if the file cannot be opened.
/** Returns the byte sum of a text file modulo 0x601, or 0 if it cannot be opened. */
export function computeFileChecksum(fileName) {
    const file = TextFile.open(fileName);
    if (!file) {
        return 0;
    }
    let sum = 0;
    while (!file.eof) {
        const ch = file.getc();
        if (ch !== -1) {
            sum = (sum + ch) % 0x601;
        }
    }
    file.close();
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
