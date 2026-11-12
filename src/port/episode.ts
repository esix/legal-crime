// Reading episode (.epi) files: named sections and the map name. The PLAYER / VCOND / UNIT ... lines of the same files
// are parsed by world/episodeFile.ts.
// <imports>
import { int16 } from "../runtime/mem.ts";
import { cString } from "./crt.ts";
import { TextFile } from "./gameFiles.ts";
import { appendErrorLog } from "./textLog.ts";
// </imports>

// Original: sub_468006 at 0x468006
/**
 * Returns the braced text of a named section of an episode file.
 *
 * Finds the token sectionName in the file, skips " {", and returns the following characters up to '}' or EOF,
 * at most maxLength - 1 of them (maxLength is a 16-bit value). Returns "" when the file or the section is
 * missing. (The original copies the text into the caller's buffer and returns 1, or 0 leaving the buffer as it
 * was; every caller empties its buffer first.)
 */
export function readEpisodeSection(sectionName: string, fileName: string, maxLength: number): string {
    const file = TextFile.open(fileName);
    if (file === null) {
        appendErrorLog("Couldn't open episode file.", 338);
        return "";
    }
    // Original bug: the original reads tokens into a 0x104-byte buffer, which a longer token overflows.
    let token = "";
    for (;;) {
        token = file.scanValues(" %s ").values[0] ?? token;
        if (token === sectionName) break;
        if (file.eof) break;
    }
    if (file.eof) {
        file.close();
        return "";
    }
    file.scanValues(" {");
    const bytes: number[] = [];
    let ch = file.getc();
    while (ch !== -1 && ch !== 0x7d && bytes.length < int16(maxLength) - 1) {
        bytes.push(ch);
        ch = file.getc();
    }
    file.close();
    return cString(Uint8Array.from(bytes));
}

// Original: sub_468120 at 0x468120
/**
 * Returns the token following MAP in an episode file (the map name).
 *
 * Finds the "MAP" token and returns the next token, or "" when the file or the token is missing.
 */
export function readEpisodeMapName(fileName: string): string {
    const file = TextFile.open(fileName);
    if (file === null) {
        appendErrorLog("Couldn't open episode file.", 377);
        return "";
    }
    // Original bug: the original reads tokens into a 0x100-byte buffer, which a longer token overflows.
    let token = "";
    for (;;) {
        token = file.scanValues(" %s ").values[0] ?? token;
        if (token === "MAP") break;
        if (file.eof) break;
    }
    if (file.eof) {
        file.close();
        return "";
    }
    token = file.scanValues(" %s ").values[0] ?? token;
    file.close();
    return token;
}
