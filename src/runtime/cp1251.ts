// The game's text encoding, Windows-1251 (Cyrillic). Game text in JS is a normal string; files, network packets
// and the remaining byte buffers hold cp1251 bytes, one per character.
const DECODER = new TextDecoder("windows-1251");
let encodeTable: Map<string, number> | null = null;     // character -> byte

/** cp1251 byte -> character, for measuring and drawing text one byte at a time (host/draw.ts). */
export const CP1251_CHARS: readonly string[] = (() => {
    const all = new Uint8Array(256);
    for (let i = 0; i < 256; i++) all[i] = i;
    const s = DECODER.decode(all);
    const t: string[] = [];
    for (let i = 0; i < 256; i++) t.push(s[i]);
    return t;
})();

/** cp1251 bytes -> text (every byte decodes to one character). */
export function decodeCp1251(bytes: AllowSharedBufferSource): string {
    return DECODER.decode(bytes);
}

/** One character -> its cp1251 byte, or -1 when the encoding has no such character. */
export function cp1251Byte(ch: string): number {
    if (encodeTable === null) {
        encodeTable = new Map();
        const all = new Uint8Array(256);
        for (let i = 0; i < 256; i++) all[i] = i;
        const chars = DECODER.decode(all);
        for (let i = 0; i < 256; i++) if (!encodeTable.has(chars[i])) encodeTable.set(chars[i], i);
    }
    const b = encodeTable.get(ch);
    return b === undefined ? -1 : b;
}

/** Text -> cp1251 bytes, one per character; a character with no cp1251 byte throws. */
export function encodeCp1251(text: string): Uint8Array {
    const out = new Uint8Array(text.length);
    for (let i = 0; i < text.length; i++) {
        const b = cp1251Byte(text[i]);
        if (b < 0) throw new Error("cp1251: no byte for " + JSON.stringify(text[i]));
        out[i] = b;
    }
    return out;
}
