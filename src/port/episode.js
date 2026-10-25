// Reading episode (.epi) files: named sections and the map name.
// <imports>
import { int16, rd32, wr32 } from "../runtime/mem.js";
import { cString, strcmp } from "./crt.js";
import { TextFile } from "./gameFiles.ts";
import { appendErrorLog } from "./textLog.js";
// </imports>

export const EPISODE_FRAME_SIZE = 0x48c;

export function stackDwordRef(frame, off) {
    return {
        get: () => rd32(frame, off),
        set: (v) => { wr32(frame, off, v | 0); },
    };
}

export function stackFloatRef(frame, off) {
    const dv = new DataView(frame.buffer, frame.byteOffset, frame.byteLength);
    return {
        get: () => dv.getFloat32(off, true),
        set: (v) => { dv.setFloat32(off, v, true); },   // fscanf %f stores a float32
    };
}

// Original: sub_468006 at 0x468006
// Finds the token sectionName in the file, skips " {", and returns the following characters up to '}' or EOF,
// at most maxLength - 1 of them (maxLength is a 16-bit value). Returns "" when the file or the section is
// missing. (The original copies the text into the caller's buffer and returns 1, or 0 leaving the buffer as it
// was; every caller empties its buffer first.)
/** Returns the braced text of a named section of an episode file. */
export function readEpisodeSection(sectionName, fileName, maxLength) {
    const file = TextFile.open(fileName);
    if (file === null) {
        appendErrorLog("Couldn't open episode file.", 0x152);
        return "";
    }
    const token = new Uint8Array(0x104);
    for (;;) {
        // UNVERIFIED: the original can overflow the token buffer here (unbounded %s)
        file.scan(" %s ", token);
        if (strcmp(token, sectionName) === 0) break;
        if (file.eof) break;
    }
    if (file.eof) {
        file.close();
        return "";
    }
    file.scan(" {");
    const bytes = [];
    let ch = file.getc();
    while (ch !== -1 && ch !== 0x7d && bytes.length < int16(maxLength) - 1) {
        bytes.push(ch);
        ch = file.getc();
    }
    file.close();
    return cString(Uint8Array.from(bytes));
}

// Original: sub_468120 at 0x468120
// Finds the "MAP" token and returns the next token, or "" when the file or the token is missing.
/** Returns the token following MAP in an episode file (the map name). */
export function readEpisodeMapName(fileName) {
    const file = TextFile.open(fileName);
    if (file === null) {
        appendErrorLog("Couldn't open episode file.", 0x179);
        return "";
    }
    const token = new Uint8Array(0x100);                           // token buffer
    for (;;) {
        // UNVERIFIED: the original can overflow the token buffer here (unbounded %s)
        file.scan(" %s ", token);
        if (strcmp(token, "MAP") === 0) break;
        if (file.eof) break;
    }
    if (file.eof) {
        file.close();
        return "";
    }
    file.scan(" %s ", token);
    file.close();
    return cString(token);
}
