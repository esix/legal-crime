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
        set: (v) => { dv.setFloat32(off, v, true); },   // fscanf %f stores a float32 (fstp dword, 0x46d566)
    };
}

// Original: sub_468006 at 0x468006
// cdecl (plain ret): s0 = section name (char*), s1 = file name (char*), s2 = output buffer (char*, edi),
// s3 = buffer size (word, movsx [ebp+0x14]). Finds the token s0 in the file, skips " {", and copies the following
// characters up to '}' / EOF / s3-1 chars into s2 (NUL-terminated). Returns 1 on success, 0 otherwise.
/** Copies the braced text of a named section of an episode file into a buffer. */
export function readEpisodeSection(sectionName, fileName, outBuffer, bufferSize) {
    let nameOrCount = sectionName;
    const file = fopen(fileName, 0x49eee7);
    if (file === 0) {
        appendErrorLog(0x49eee9, 0x152);                                 // "Couldn't open episode file.", 0x152
        return 0;
    }
    const token = new Uint8Array(0x104);                           // [ebp-0x104]: token buffer (sub esp, 0x104 @0x468009)
    for (;;) {
        // fscanf(ebx, 0x49ee37 " %s ", &[ebp-0x104])
        // UNVERIFIED: original can overflow [ebp-0x104] here (unbounded %s, X8)
        fscanf(file, 0x49ee37, token);
        if (strcmp(token, nameOrCount) === 0) break;
        if (feof(file) !== 0) break;
    }
    if (feof(file) !== 0) {
        fclose(file);
        return 0;
    }
    fscanf(file, 0x49ef05);                                       // fscanf(ebx, 0x49ef05 " {")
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
// cdecl (plain ret): s0 = file name (char*), s1 = output buffer (char*). s2 is the orphan slot the only caller
// pushes (0x4646df, _abi.json notes); it is never read. Finds the "MAP" token and reads the next token into s1.
// Returns 1 on success, 0 otherwise.
/** Reads the token following MAP in an episode file into a buffer. */
export function readEpisodeMapName(fileName, outMapName, unused1) {
    const file = fopen(fileName, 0x49eee7);
    if (file === 0) {
        appendErrorLog(0x49eee9, 0x179);                                 // "Couldn't open episode file.", 0x179
        return 0;
    }
    const token = new Uint8Array(0x100);                           // [ebp-0x100]: token buffer (sub esp, 0x100 @0x468123)
    for (;;) {
        // fscanf(ebx, 0x49ee37 " %s ", &[ebp-0x100])
        // UNVERIFIED: original can overflow [ebp-0x100] here (unbounded %s, X8)
        fscanf(file, 0x49ee37, token);
        // strcmp(&[ebp-0x100], 0x49ef08 "MAP")
        if (strcmp(token, 0x49ef08) === 0) break;
        if (feof(file) !== 0) break;
    }
    if (feof(file) !== 0) {
        fclose(file);
        return 0;
    }
    // UNVERIFIED: original can overflow the caller's buffer s1 here (unbounded %s, X8)
    fscanf(file, 0x49ee37, outMapName);
    fclose(file);
    return 1;
}
