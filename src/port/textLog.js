// The debug text log file and the lc.err error log.
// <imports>
import { int16, sbyteN } from "../runtime/mem.js";
import { fclose, fflush, fopen, fprintf, fsopen, strncpy } from "./crt.js";
import { sleepMs } from "./gameTime.js";
// </imports>

// Original: sub_4052b5 at 0x4052b5
// __thiscall, ret 4: arg1 = ecx (object with FILE* at +0x4), s0 = value whose low byte is written.
// UNVERIFIED: owning class unknown — no vtable or call references 0x4052b5; field names follow the byte offsets
// (+0x4 FILE*, +0x8 char[0x20] name) of the unreferenced text-file output object (sub_405328/sub_405360/sub_405381).
/** Writes a signed byte followed by a space to the text log file. */
export function writeTextLogInt8(textLog, value) {
    return fprintf(textLog.field_0x4, 0x476538, sbyteN(value, 0)); // add esp,0xc; ret 4
}

// Original: sub_4052e0 at 0x4052e0
// __thiscall, ret 4: arg1 = ecx (FILE* at +0x4), s0 = value whose low word is written.
// UNVERIFIED: owning class unknown (no references to 0x4052e0); see sub_4052b5.
/** Writes a signed word followed by a space to the text log file. */
export function writeTextLogInt16(textLog, value) {
    return fprintf(textLog.field_0x4, 0x476538, int16(value));
}

// Original: sub_405305 at 0x405305
// __thiscall, ret 4: arg1 = ecx (FILE* at +0x4), s0 = int32 value.
// UNVERIFIED: owning class unknown (no references to 0x405305); see sub_4052b5.
/** Writes a long followed by a space to the text log file. */
export function writeTextLogInt32(textLog, value) {
    return fprintf(textLog.field_0x4, 0x47653c, value);
}

// Original: sub_405328 at 0x405328
// __thiscall, plain ret: arg1 = ecx. Writes "\n", flushes and closes the FILE* at +0x4.
// UNVERIFIED: owning class unknown (no references to 0x405328); see sub_4052b5.
/** Writes a newline, flushes and closes the text log file. */
export function closeTextLog(textLog) {
    fprintf(textLog.field_0x4, 0x476541);
    fflush(textLog.field_0x4);
    return fclose(textLog.field_0x4);       // eax kept
}

// Original: sub_405360 at 0x405360
// __thiscall, ret 4: arg1 = ecx, s0 = source char*. strncpy(this+0x8, s0, 0x20).
// UNVERIFIED: owning class unknown (no references to 0x405360); +0x8 taken as an embedded char array (Int8Array).
/** Copies up to 32 chars of the file name into the text log object. */
export function setTextLogFileName(textLog, fileName) {
    return strncpy(textLog.field_0x8, fileName, 0x20);
}

// Original: sub_405381 at 0x405381
// __thiscall, plain ret: arg1 = ecx. Opens this+0x8 with _fsopen(name, "at", 0x10) into +0x4, retrying with
// sub_408a60(0x32) until it succeeds.
// UNVERIFIED: owning class unknown (no references to 0x405381); see sub_4052b5.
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
// cdecl (plain ret): s0 = text (char*), s1 = number. Appends "Line: %ld. Text: %s\n" to the file "lc.err"
// (fopen mode "a"). Push order 0x43729c..0x4372a7 is (f, fmt, s1, s0), so %ld = s1 and %s = s0.
// Returns 0 if fopen failed, otherwise fclose's result.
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
