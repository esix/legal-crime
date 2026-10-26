// Reading and writing the game's files, as the original did through C stdio.
//
// Text files are cp1251 text read in C text mode: every CR byte is dropped and a ^Z byte ends the file (no game
// file contains one). Writing turns each LF into CR LF. TextFile reads like a FILE* opened with "r": readLine is
// fgets, getc is fgetc, scanValues is fscanf and eof is feof.
//
// The original leaves a file open on some parse errors (an unreadable map, for example), and its C library had 60
// stream slots, three of them taken by stdin/stdout/stderr. So after 57 files are left open, opening any file
// fails. Every open file counts until it is closed.
// <imports>
import { readFile, writeFile } from "../host/files.js";
import { decodeCp1251, encodeCp1251 } from "../runtime/cp1251.js";
import { cbyte } from "../runtime/mem.js";
import { crtDoscan, cString } from "./crt.js";
// </imports>

const MAX_OPEN_FILES = 57;
let openFiles = 0;

function claimSlot() {
    if (openFiles >= MAX_OPEN_FILES) return false;
    openFiles++;
    return true;
}

// The text-mode bytes of a file: up to the first ^Z, without CRs.
function textModeBytes(bytes: Uint8Array) {
    const out = new Uint8Array(bytes.length);
    let n = 0;
    for (const b of bytes) {
        if (b === 0x1a) break;
        if (b !== 0x0d) out[n++] = b;
    }
    return out.subarray(0, n);
}

// A text file open for reading.
export class TextFile {
    private data: Uint8Array;
    private pos = 0;
    private open = true;
    /** Set once a read has run into the end of the file (feof). */
    eof = false;

    private constructor(data: Uint8Array) {
        this.data = data;
    }

    /** Opens a text file for reading; null when it does not exist or too many files are open. */
    static open(name: string): TextFile | null {
        const bytes = readFile(name);
        if (bytes === null || !claimSlot()) return null;
        return new TextFile(textModeBytes(bytes));
    }

    /** Closes the file, freeing its slot. */
    close() {
        if (this.open) {
            this.open = false;
            openFiles--;
        }
    }

    /** The next byte, or -1 at the end of the file (fgetc). */
    getc() {
        if (this.pos >= this.data.length) {
            this.eof = true;
            return -1;
        }
        return this.data[this.pos++];
    }

    /**
     * The next line including its '\n', at most size - 1 characters of it (fgets into a buffer of size bytes),
     * or null at the end of the file. The text ends at a NUL byte, as the C string fgets left.
     */
    readLine(size: number): string | null {
        const start = this.pos;
        let left = size - 1;
        while (left > 0) {
            const c = this.getc();
            if (c === -1) {
                if (this.pos === start) return null;
                break;
            }
            left--;
            if (c === 0x0a) break;
        }
        const line = this.data.subarray(start, this.pos);
        const nul = line.indexOf(0);
        return decodeCp1251(nul < 0 ? line : line.subarray(0, nul));
    }

    /**
     * fscanf with the format's conversions read into fresh variables. values holds one entry per assigning
     * conversion: a number (%d, %ld, %u, %f...) or a string (%s, %c, %[...]), undefined where fscanf assigned
     * nothing. count is what fscanf returns: the number of fields assigned, or -1 at the end of the file.
     */
    scanValues(format: string): { count: number; values: (any | undefined)[] } {
        const kinds = conversionKinds(format);
        const values: any[] = new Array(kinds.length).fill(undefined);
        // A string field gets a buffer the rest of the file fits in, so the unbounded %s of the original cannot
        // overflow it.
        const texts: Uint8Array[] = [];
        let numbersAssigned = 0;
        const args = kinds.map((kind, i) => {
            if (kind === "text") {
                const buffer = new Uint8Array(this.data.length - this.pos + 2);
                texts.push(buffer);
                return buffer;
            }
            return {
                set: (v: number) => {
                    values[i] = v;
                    numbersAssigned++;
                },
            };
        });
        const ungetc = (c: number) => {
            if (c !== -1) this.pos--;
        };
        const count = crtDoscan(ungetc, () => this.getc(), format, args);
        // A string conversion either assigns or ends the scan, so the assigned ones are the first of them.
        let textsAssigned = Math.max(0, count - numbersAssigned);
        let t = 0;
        kinds.forEach((kind, i) => {
            if (kind === "text" && textsAssigned > 0) {
                values[i] = cString(texts[t]);
                textsAssigned--;
            }
            if (kind === "text") t++;
        });
        return { count, values };
    }
}

// The kind of each assigning conversion of a scanf format, in order.
function conversionKinds(format: string) {
    const kinds: ("number" | "text")[] = [];
    let i = 0;
    while (i < format.length) {
        if (format[i++] !== "%") continue;
        if (format[i] === "%") {
            i++;
            continue;
        }
        const assigns = format[i] !== "*";
        if (!assigns) i++;
        while (/[0-9hlL]/.test(format[i] ?? "")) i++;
        const type = format[i++];
        if (type === "[") {
            if (format[i] === "^") i++;
            if (format[i] === "]") i++;
            while (i < format.length && format[i] !== "]") i++;
            i++;
        }
        if (type === "n") throw new Error("scanValues: %n is not supported");
        if (assigns) kinds.push(type === "s" || type === "c" || type === "[" ? "text" : "number");
    }
    return kinds;
}

function textFileBytes(text: string) {
    return encodeCp1251(text.replace(/\n/g, "\r\n"));
}

/** Creates or replaces a text file; false when too many files are open. */
export function writeTextFile(name: string, text: string) {
    if (!claimSlot()) return false;
    writeFile(name, textFileBytes(text));
    openFiles--;
    return true;
}

/** Appends text to a text file, creating it if needed; false when too many files are open. */
export function appendTextFile(name: string, text: string) {
    if (!claimSlot()) return false;
    const old = readFile(name) ?? new Uint8Array(0);
    const add = textFileBytes(text);
    const bytes = new Uint8Array(old.length + add.length);
    bytes.set(old);
    bytes.set(add, old.length);
    writeFile(name, bytes);
    openFiles--;
    return true;
}

// A binary file created empty for reading and writing at any offset (fopen "wb+"). Only the relay server's
// session logs use it.
export class BinaryFile {
    private name: string;
    private open = true;

    private constructor(name: string) {
        this.name = name;
    }

    /** Creates (or empties) a file; null when too many files are open. */
    static create(name: string): BinaryFile | null {
        if (!claimSlot()) return null;
        writeFile(name, new Uint8Array(0));
        return new BinaryFile(name);
    }

    /** Writes count bytes of a char* operand at offset (a gap before it is zero-filled); returns the end offset. */
    writeAt(offset: number, buffer: any, count: number) {
        const old = readFile(this.name)!;
        const end = offset + count;
        const bytes = new Uint8Array(Math.max(old.length, end));
        bytes.set(old);
        for (let i = 0; i < count; i++) bytes[offset + i] = cbyte(buffer, i);
        writeFile(this.name, bytes);
        return end;
    }

    /** Reads up to count bytes at offset into a byte array; returns the number read. */
    readAt(offset: number, buffer: Uint8Array | Int8Array, count: number) {
        const data = readFile(this.name)!;
        const n = Math.max(0, Math.min(count, data.length - offset));
        for (let i = 0; i < n; i++) buffer[i] = data[offset + i];
        return n;
    }

    /** Closes the file, freeing its slot. */
    close() {
        if (this.open) {
            this.open = false;
            openFiles--;
        }
    }
}
