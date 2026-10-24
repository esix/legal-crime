// Reading episode (.epi) files: named sections and the map name.
// <imports>
import { int16, rd32, setLo16, wr32 } from "../runtime/mem.js";
import { fclose, feof, fgetc, fopen, fscanf, strcmp } from "./crt.js";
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
// Finds the token sectionName in the file, skips " {", and copies the following characters up to '}' / EOF /
// bufferSize-1 chars into outBuffer (NUL-terminated). bufferSize is a 16-bit value. Returns 1 on success,
// 0 otherwise.
/** Copies the braced text of a named section of an episode file into a buffer. */
export function readEpisodeSection(sectionName, fileName, outBuffer, bufferSize) {
    let nameOrCount = sectionName;
    const file = fopen(fileName, "r");
    if (file === 0) {
        appendErrorLog("Couldn't open episode file.", 0x152);                                 // "Couldn't open episode file.", 0x152
        return 0;
    }
    const token = new Uint8Array(0x104);                           // token buffer
    for (;;) {
        // fscanf(file, " %s ", token)
        // UNVERIFIED: the original can overflow the token buffer here (unbounded %s)
        fscanf(file, " %s ", token);
        if (strcmp(token, nameOrCount) === 0) break;
        if (feof(file) !== 0) break;
    }
    if (feof(file) !== 0) {
        fclose(file);
        return 0;
    }
    fscanf(file, " {");                                       // fscanf(file, " {")
    nameOrCount = 0;
    let ch = fgetc(file);
    if (ch !== -1 && ch !== 0x7d && (int16(bufferSize) - 1) > nameOrCount) {
        for (;;) {
            outBuffer[int16(nameOrCount)] = ch & 0xff;
            nameOrCount = setLo16(nameOrCount, nameOrCount + 1);
            ch = fgetc(file);
            if (ch === -1) break;
            if (ch === 0x7d) break;
            if (!((int16(bufferSize) - 1) > int16(nameOrCount))) break;
        }
    }
    outBuffer[int16(nameOrCount)] = 0;
    fclose(file);
    return 1;
}

// Original: sub_468120 at 0x468120
// Finds the "MAP" token and reads the next token into outMapName. Returns 1 on success, 0 otherwise.
// unused1 is an extra argument the only caller passes; it is never read.
/** Reads the token following MAP in an episode file into a buffer. */
export function readEpisodeMapName(fileName, outMapName, unused1) {
    const file = fopen(fileName, "r");
    if (file === 0) {
        appendErrorLog("Couldn't open episode file.", 0x179);                                 // "Couldn't open episode file.", 0x179
        return 0;
    }
    const token = new Uint8Array(0x100);                           // token buffer
    for (;;) {
        // fscanf(file, " %s ", token)
        // UNVERIFIED: the original can overflow the token buffer here (unbounded %s)
        fscanf(file, " %s ", token);
        // strcmp(token, "MAP")
        if (strcmp(token, "MAP") === 0) break;
        if (feof(file) !== 0) break;
    }
    if (feof(file) !== 0) {
        fclose(file);
        return 0;
    }
    // UNVERIFIED: the original can overflow the caller's buffer here (unbounded %s)
    fscanf(file, " %s ", outMapName);
    fclose(file);
    return 1;
}
