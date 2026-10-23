// The debug text log file and the lc.err error log.
// <imports>
import { int16, sbyteN } from "../runtime/mem.js";
import { fclose, fflush, fopen, fprintf, fsopen, strncpy } from "./crt.js";
import { sleepMs } from "./gameTime.js";
// </imports>

// Original: sub_4052b5 at 0x4052b5
// UNVERIFIED: owning class unknown; nothing in the original calls these text-log functions. field_0x4 is the FILE*,
// field_0x8 a char[0x20] file name.
/** Writes a signed byte followed by a space to the text log file. */
export function writeTextLogInt8(textLog, value) {
    return fprintf(textLog.field_0x4, 0x476538, sbyteN(value, 0));
}

// Original: sub_4052e0 at 0x4052e0
// UNVERIFIED: owning class unknown; see writeTextLogInt8.
/** Writes a signed word followed by a space to the text log file. */
export function writeTextLogInt16(textLog, value) {
    return fprintf(textLog.field_0x4, 0x476538, int16(value));
}

// Original: sub_405305 at 0x405305
// UNVERIFIED: owning class unknown; see writeTextLogInt8.
/** Writes a long followed by a space to the text log file. */
export function writeTextLogInt32(textLog, value) {
    return fprintf(textLog.field_0x4, 0x47653c, value);
}

// Original: sub_405328 at 0x405328
// UNVERIFIED: owning class unknown; see writeTextLogInt8.
/** Writes a newline, flushes and closes the text log file. */
export function closeTextLog(textLog) {
    fprintf(textLog.field_0x4, 0x476541);
    fflush(textLog.field_0x4);
    return fclose(textLog.field_0x4);
}

// Original: sub_405360 at 0x405360
// UNVERIFIED: owning class unknown; field_0x8 taken as an embedded char array (Int8Array).
/** Copies up to 32 chars of the file name into the text log object. */
export function setTextLogFileName(textLog, fileName) {
    return strncpy(textLog.field_0x8, fileName, 0x20);
}

// Original: sub_405381 at 0x405381
// Opens the file with _fsopen(name, "at", 0x10).
// UNVERIFIED: owning class unknown; see writeTextLogInt8.
/** Opens the text log file for shared append, retrying every 50 ms until it succeeds. */
export function openTextLogAppend(textLog) {
    const name = textLog.field_0x8;
    let file = fsopen(name, 0x476543, 0x10);
    textLog.field_0x4 = file;
    if (!file) {
        do {
            sleepMs(0x32);
            file = fsopen(name, 0x476543, 0x10);
            textLog.field_0x4 = file;
        } while (!file);
    }
    return file;
}

// Original: sub_437280 at 0x437280
// Opens "lc.err" with fopen mode "a". Returns 0 if fopen failed, otherwise fclose's result.
/** Appends a 'Line: N. Text: ...' record to the lc.err log file. */
export function appendErrorLog(text, lineNumber) {
    const file = fopen(0x488d28, 0x488d2f);
    let result = file;
    if (file) {
        // "Line: %ld. Text: %s\n"
        fprintf(file, 0x488d31, lineNumber, text);
        result = fclose(file);
    }
    return result;
}
