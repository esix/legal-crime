// The lc.err error log.
// <imports>
import { format } from "./crt.js";
import { appendTextFile } from "./gameFiles.ts";
// </imports>

// Original: sub_437280 at 0x437280
// Returns 0 (also when the file could not be opened).
/** Appends a 'Line: N. Text: ...' record to the lc.err log file. */
export function appendErrorLog(text, lineNumber) {
    appendTextFile("lc.err", format("Line: %ld. Text: %s\n", lineNumber, text));
    return 0;
}
