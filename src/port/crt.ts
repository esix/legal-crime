// The C runtime library of the original game (Symantec C++ 7.x), as the game code calls it: memory and string
// functions, printf / scanf formatting, the x87 float helpers and pow, 64-bit integer helpers, heap, time, rand and
// process exit. Each exported function with an "Original:" line is a literal port of the library routine at that
// address. The exports without one are port helpers that give the game code a JS interface to the same routines:
// format and cString (printf to a JS string, a char* as text), scanFields (scanf over a character source),
// ctypeFlags and CTYPE (the ctype table), crtDoubleToUint32Of / crtFloorOf (the float conversions on a JS number) and
// crtMul64 / crtDiv64 (the 64-bit helpers with their operands in natural order); scanText ports sscanf but returns
// the values instead of storing them. The internal library routines they depend on (_doprnt, _doscan, the float hooks,
// strtod, ...) are module-local helpers. Every x87 ST value is an X87 (runtime/x87.ts).
//
// Simplifications: objects are JS objects, zeroed by their class field initialisers and freed by the garbage collector,
// so delete / free are no-ops (classes.ts, "Construction"); unbounded string copies are ported literally but cannot
// overwrite neighbouring memory (see crtStrSink); _beginthread / _endthread throw, as the host has no threads (see
// "What stops it running", CGameCommunication.ts). Library state (the atexit stack, the shared struct tm) lives in this
// module, not in G, except the rand seed G.crtRandomState, which the ctype table reads alias.
//
// Operands. The game state has no flat memory, so a C pointer argument takes one of these forms (runtime/mem.ts):
//   - a typed array: a char[] or raw buffer. Any typed array is accessed through a Uint8Array view of its bytes, so
//     memset / memmove of an Int16Array or Int32Array move bytes, exactly as the original does;
//   - a JS string: a constant C string, read-only (its cp1251 bytes and a NUL).
// memmove / memset take typed arrays only; anything else throws an error (with a length of 0 they look at nothing). A C
// block operation on a struct or an array of structs is written out at its call site in the port, usually with a helper
// next to the struct (port/sockets.ts, CMapSetupControl.ts).
//
// Sections: byte operands; byte writes; the ctype table; char / string;
// printf; scanf; floating point and pow; heap; time; rand; 64-bit integers; process.
// <imports>
import { decodeCp1251, encodeCp1251 } from "../runtime/cp1251.ts";
import { G } from "../runtime/globals.ts";
import { HostExit } from "../runtime/hostexit.ts";
import { hostTickMs } from "../runtime/hosttime.ts";
import { cbyte, csbyte, int16, int8 } from "../runtime/mem.ts";
import { Sleep } from "../runtime/win32.ts";
import { SQRT2, add, exp2m1, floorDown, fpremHalf, fromDouble, fromInt32, fyl2x, mul, neg, scale2, sub, toDouble } from "../runtime/x87.ts";
import type { CharPtr, CText, Ref } from "../runtime/mem.ts";
import type { X87 } from "../runtime/x87.ts";
// </imports>

// A byte view of a char* operand; one made from a JS string (crtStringBytes) is marked readOnly and writes to it throw.
type CrtBytes = Uint8Array & { readOnly?: boolean };
// A typed-array char* operand of any element type.
type CrtTypedArray = Int8Array | Uint8Array | Int16Array | Uint16Array | Int32Array | Uint32Array | Float32Array | Float64Array;
// The struct tm record of gmtime.
export interface CrtTm {
    tm_sec: number;
    tm_min: number;
    tm_hour: number;
    tm_mday: number;
    tm_mon: number;
    tm_year: number;
    tm_wday: number;
    tm_yday: number;
    tm_isdst: number;
}
// The conversion flags of _doscan (CrtScanState.flags).
const SF_NEGATIVE = 0x1;        // a '-' sign was read
const SF_SUPPRESS = 0x2;        // '*': convert but do not assign
const SF_SHORT = 0x4;           // 'h'
const SF_LONG = 0x8;            // 'l'
const SF_LONG_DOUBLE = 0x10;    // 'L'
const SF_LONGLONG = 0x20;       // 'll'
// An out-arg of _doscan: where a number goes (only set is called), or a byte operand for text.
type CrtScanArg = Pick<Ref, 'set'> | CharPtr;
// The state of one _doscan call (shared with the scanset and float-hook routines).
interface CrtScanState {
    F: Uint8Array;          // the format
    fi: number;             // index of the next format byte
    nread: number;          // characters consumed (%n)
    nassigned: number;      // fields assigned (the return value)
    width: number;          // field width left
    flags: number;          // the SF_* bits
    ch: number;             // the current input character (-1 at the end)
    dst: CrtScanArg | 0;    // the current out-arg: a Ref for numbers, a byte operand for %s / %c / %[
    dstB: CrtBytes | 0;     // the byte view of dst for the text conversions
    getc: () => number;
}

// ===================================================================================
// Byte operands
// ===================================================================================

/** char* operand -> a Uint8Array view starting at the pointed-to byte. */
function crtByteView(p: CharPtr | 0): CrtBytes {
    const v = crtTypedView(p);
    if (v instanceof Uint8Array) return v;
    return new Uint8Array(v.buffer, v.byteOffset, v.byteLength);
}
/** char* operand -> a typed array starting at the pointed-to byte. */
function crtTypedView(p: CharPtr | 0): ArrayBufferView {
    if (typeof p === 'string') return crtStringBytes(p);                   // JS string (read-only)
    if (ArrayBuffer.isView(p)) return p;
    throw new Error('crt: operand is not a byte buffer or string');
}

/** A JS string as a read-only char* operand: its cp1251 bytes and the NUL. */
function crtStringBytes(s: string): CrtBytes {
    const b: CrtBytes = new Uint8Array(s.length + 1);
    b.set(encodeCp1251(s));
    b.readOnly = true;
    return b;
}
/**
 * A block operand of memmove / memset: a typed array, as a byte view.
 *
 * Anything else throws, a JS string (read-only) too.
 */
function crtBlockBytes(p: ArrayBufferView | 0): CrtBytes {
    if (ArrayBuffer.isView(p)) return crtByteView(p);
    throw new Error('crt: block operand is not a byte buffer');
}
/** View of the typed array `arr` starting at byte offset `rel` (keeps the element type when aligned). */
function crtTypedAt(arr: CrtTypedArray, rel: number): ArrayBufferView {
    const bpe = arr.BYTES_PER_ELEMENT;
    if (rel % bpe === 0) return arr.subarray(rel / bpe);
    return new Uint8Array(arr.buffer, arr.byteOffset + rel, arr.byteLength - rel);
}

// ===================================================================================
// Byte writes
// ===================================================================================

/** b[i] = v, refusing a read-only string and a write outside the buffer. */
function crtWr(b: CrtBytes, i: number, v: number): void {
    if (b.readOnly) throw new Error('crt: write to a read-only JS string');
    // Divergence: a write past the end overflows the destination in the original; JS has no adjacent memory, so it
    // throws.
    if (i < 0 || i >= b.length) throw new Error('crt: write past the end of a buffer (index ' + i + ')');
    b[i] = v & 0xff;
}
// String-write sink for the unbounded CRT string writers (strcpy, strncpy, sprintf): when the original
// writes past the end of the destination it silently
// overwrites adjacent memory and the game continues (e.g. 0x43c4c5 strcpy of a long SUCCESSTEXT into a char[0x100]
// message-log field). JS has no adjacent memory, so the bytes that fit are stored, the rest is dropped, the last byte
// of the destination is set to NUL so later readers stop inside it, and a console warning names the writer.
// Divergence: the overwritten neighbouring memory (later fields of the same object / the next heap block) is not
// reproduced, and readers that in the original ran past the field see the truncated text.
const crtWarned = new Set<string>();
function crtStrSink(b: CrtBytes, who: string): { put(i: number, v: number): void, end(): void } {
    if (b.readOnly) throw new Error('crt: ' + who + ' to a read-only JS string');
    let over = false;
    return {
        put(i, v) {
            if (i < 0) throw new Error('crt: ' + who + ' write before the start of a buffer (index ' + i + ')');
            if (i >= b.length) { over = true; return; }
            b[i] = v & 0xff;
        },
        end() {
            if (!over) return;
            if (b.length > 0) b[b.length - 1] = 0;
            if (!crtWarned.has(who)) {
                crtWarned.add(who);
                console.warn('crt: ' + who + ' overflowed a ' + b.length + '-byte buffer; truncated');
            }
        },
    };
}
// Original: sub_469274 at 0x469274
/** Returns the byte length up to the NUL (strlen). */
function crtStrlenB(b: CrtBytes): number {
    let n = 0;
    while (cbyte(b, n) !== 0) n++;
    return n;
}

// ===================================================================================
// The ctype table
// ===================================================================================

/** The bits of a ctype table entry (ctypeFlags). */
export const CTYPE = {
    UPPER: 0x1,
    LOWER: 0x2,
    DIGIT: 0x4,
    SPACE: 0x8,
    PUNCT: 0x10,
    CONTROL: 0x20,
    BLANK: 0x40,
    HEX: 0x80,
    /** isprint's mask: UPPER | LOWER | DIGIT | PUNCT | BLANK. */
    PRINTABLE: 0x57,
};
// The library's character class table (_ctype + 1), indexed by an int c in [-128, 255], with the CTYPE bits.
// Characters 0x80..0xff have no flags.
const CTYPE_TABLE = new Uint8Array(256);
CTYPE_TABLE.set([
    0x20, 0x20, 0x20, 0x20, 0x20, 0x20, 0x20, 0x20, 0x20, 0x28, 0x28, 0x28, 0x28, 0x28, 0x20, 0x20,
    0x20, 0x20, 0x20, 0x20, 0x20, 0x20, 0x20, 0x20, 0x20, 0x20, 0x20, 0x20, 0x20, 0x20, 0x20, 0x20,
    0x48, 0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x10,
    0x84, 0x84, 0x84, 0x84, 0x84, 0x84, 0x84, 0x84, 0x84, 0x84, 0x10, 0x10, 0x10, 0x10, 0x10, 0x10,
    0x10, 0x81, 0x81, 0x81, 0x81, 0x81, 0x81, 0x01, 0x01, 0x01, 0x01, 0x01, 0x01, 0x01, 0x01, 0x01,
    0x01, 0x01, 0x01, 0x01, 0x01, 0x01, 0x01, 0x01, 0x01, 0x01, 0x01, 0x10, 0x10, 0x10, 0x10, 0x10,
    0x10, 0x82, 0x82, 0x82, 0x82, 0x82, 0x82, 0x02, 0x02, 0x02, 0x02, 0x02, 0x02, 0x02, 0x02, 0x02,
    0x02, 0x02, 0x02, 0x02, 0x02, 0x02, 0x02, 0x02, 0x02, 0x02, 0x02, 0x10, 0x10, 0x10, 0x10, 0x20,
]);
// A negative c (a signed char >= 0x80) reads the 128 bytes before the table in the original: library
// jump-table addresses and the texts "Floating point not loaded", "%s%d", "\\" and
// "Assertion failure: '%s' on line %u in file '%s'\n". Bytes -57..-54 are the live rand seed
// G.crtRandomState, the only mutable bytes there.
const CTYPE_BELOW = Uint8Array.from(
    ("a346002ca34600b6a24600f9a246001aa0460025a346001aa046002ca3460058a34600466c6f6174696e6720706f696e" +
     "74206e6f74206c6f6164656400000025732564005c000001000000417373657274696f6e206661696c7572653a202725" +
     "7327206f6e206c696e6520257520696e2066696c6520272573270a0000000000").match(/../g) as RegExpMatchArray, (h) => parseInt(h, 16));
/** CRT ctype flags of an int c in [-128, 255] (the original's table read, including the bytes before it). */
export function ctypeFlags(c: number): number {
    if (c >= 0) return c < 256 ? CTYPE_TABLE[c] : 0;      // the host never produces codes above 0xff
    if (c >= -57 && c <= -54) return (G.crtRandomState >>> ((c + 57) * 8)) & 0xff;
    return CTYPE_BELOW[c + 128];
}

// ===================================================================================
// char / string
// ===================================================================================

// Original: sub_469138 at 0x469138
/** CRT toupper: maps ASCII a-z to A-Z, other values unchanged. */
export function toupper(c: number): number {
    c = c | 0;
    return (c >= 0x61 && c <= 0x7a) ? (c - 0x20) : c;      // 0x46913c..0x469149 (signed jl/jg)
}

// Original: sub_469150 at 0x469150
/** CRT tolower: maps ASCII A-Z to a-z, other values unchanged. */
export function tolower(c: number): number {
    c = c | 0;
    return (c >= 0x41 && c <= 0x5a) ? (c + 0x20) : c;
}

// Original: sub_469170 at 0x469170
/**
 * CRT strncpy: copies up to count bytes of src, zero-filling the rest; returns dst.
 *
 * copy = min(n, strlen(src)+1) (unsigned, 0x469188 ja), then zero-fill the rest of n; returns dst.
 */
export function strncpy<T extends CharPtr | 0>(dst: T, src: CharPtr | 0, n: number): T {
    const d = crtByteView(dst), s = crtByteView(src);
    n = n >>> 0;
    const lenp1 = crtStrlenB(s) + 1;
    const copy = (n > lenp1) ? lenp1 : n;
    const w = crtStrSink(d, 'strncpy');
    let i = 0;
    for (; i < copy; i++) w.put(i, cbyte(s, i));              // rep movsd / movsb
    for (; i < n; i++) w.put(i, 0);                           // rep stosd / stosb (edx - ecx bytes)
    w.end();
    return dst;
}

// Original: sub_4691c0 at 0x4691c0
/** CRT strcmp: unsigned byte compare returning exactly -1, 0 or +1. */
export function strcmp(a: CharPtr | 0, b: CharPtr | 0): number {
    const x = crtByteView(a), y = crtByteView(b);
    for (let i = 0; ; i++) {
        const ca = cbyte(x, i), cb = cbyte(y, i);
        if (ca !== cb) return (ca < cb) ? -1 : 1;
        if (ca === 0) return 0;
    }
}

// Original: sub_469210 at 0x469210
/** CRT strcpy: copies the NUL-terminated src into dst; returns dst. */
export function strcpy<T extends CharPtr | 0>(dst: T, src: CharPtr | 0): T {
    const d = crtByteView(dst), s = crtByteView(src);
    const w = crtStrSink(d, 'strcpy');
    for (let i = 0; ; i++) { const c = cbyte(s, i); w.put(i, c); if (c === 0) break; }
    w.end();
    return dst;
}

// Original: sub_469274 at 0x469274
/** CRT strlen: length of a NUL-terminated string. */
export function strlen(s: CharPtr | 0): number {
    return crtStrlenB(crtByteView(s));
}

// Original: sub_469380 at 0x469380
/**
 * CRT memmove/memcpy: overlap-safe copy of count bytes between typed arrays; returns dst.
 *
 * Overlap-safe: copies backward when src < dst < src+n (0x4693a3..0x4693ab); returns dst.
 */
export function memmove<T extends ArrayBufferView | 0>(dst: T, src: ArrayBufferView | 0, n: number): T {
    n = n >>> 0;
    if (n === 0) return dst;
    const d = crtBlockBytes(dst), s = crtBlockBytes(src);
    let backward = false;
    if (d.buffer === s.buffer) {
        const da = d.byteOffset, sa = s.byteOffset;
        if (da === sa) return dst;
        if (sa < da && da < sa + n) backward = true;
    }
    if (backward) { for (let i = n - 1; i >= 0; i--) crtWr(d, i, cbyte(s, i)); }
    else { for (let i = 0; i < n; i++) crtWr(d, i, cbyte(s, i)); }
    return dst;
}

// Original: sub_46b37c at 0x46b37c
/** CRT memset: fills count bytes of a typed array with a byte value; returns dst. */
export function memset<T extends ArrayBufferView | 0>(dst: T, c: number, n: number): T {
    n = n >>> 0;
    const v = c & 0xff;
    if (n === 0) return dst;                                  // rep stosd/stosb with ecx = 0: nothing stored
    const d = crtBlockBytes(dst);
    for (let i = 0; i < n; i++) crtWr(d, i, v);
    return dst;
}

// Original: sub_46c208 at 0x46c208
/**
 * CRT strstr: leftmost occurrence of needle in haystack, or NULL (0).
 *
 * Boyer-Moore-Horspool (skip table 0x470ae0) — always finds the leftmost occurrence, which is
 * what the loop below returns. Empty needle -> haystack (0x46c235); not found -> NULL (0).
 * A match inside a typed array is returned as a subarray view; inside a JS string, as its tail.
 */
export function strstr<T extends CharPtr | 0>(haystack: T, needle: CharPtr | 0): T | string | ArrayBufferView | 0 {
    const hv = crtTypedView(haystack);
    const h = crtByteView(haystack), nb = crtByteView(needle);
    const nlen = crtStrlenB(nb);
    const hlen = crtStrlenB(h);
    if (nlen === 0) return haystack;
    if (nlen > hlen) return 0;                                // ja -> NULL
    for (let i = 0; i + nlen <= hlen; i++) {
        let j = 0;
        while (j < nlen && cbyte(h, i + j) === cbyte(nb, j)) j++;
        if (j === nlen) return (typeof haystack === 'string') ? haystack.slice(i) : crtTypedAt(hv as CrtTypedArray, i);
    }
    return 0;
}

// Original: sub_46c9dc at 0x46c9dc
/** CRT atoi: parses an optionally signed decimal int after leading whitespace. */
export function atoi(s: CharPtr | 0): number {
    const b = crtByteView(s);
    let i = 0, c = cbyte(b, i++);
    while (c === 0x20 || (c >= 9 && c <= 0x0d)) c = cbyte(b, i++);
    let sgn = 0;
    if (c === 0x2b) c = cbyte(b, i++);                        // '+'
    else if (c === 0x2d) { sgn = -1; c = cbyte(b, i++); }     // '-'
    let acc = 0;
    for (;;) {
        const d = (c - 0x30) & 0xff;
        if (c < 0x30 || d >= 0x0a) break;                     // jb / jae
        acc = (Math.imul(acc, 10) + d) | 0;
        c = cbyte(b, i++);
    }
    return ((acc ^ sgn) - sgn) | 0;
}

// Original: sub_46b340 at 0x46b340
/** CRT atol: jump stub to atoi. */
export function atol(s: CharPtr | 0): number {
    return atoi(s);
}

// ===================================================================================
// printf family — literal port of _doprnt sub_4695b8 and the float hook sub_46d134
// (+ digit generator sub_470dac). Varargs are JS values: integers as numbers, %s as a byte
// operand (typed array / JS string / 0 = NULL), floats as numbers, %n as a mem.ts Ref.
// The conversion flags are the PF_* bits below.
// ===================================================================================

const PF_LEFT = 0x1;            // '-'
const PF_PLUS = 0x2;            // '+'
const PF_SPACE = 0x4;           // ' '
const PF_ALT = 0x8;             // '#'
const PF_LONG = 0x10;           // 'l'
const PF_LONG_DOUBLE = 0x20;    // 'L'
const PF_ZERO = 0x40;           // '0'
const PF_PRECISION = 0x80;      // a precision was given
const PF_UPPER = 0x100;         // upper-case hex digits and prefix
const PF_SHORT = 0x800;         // 'h'
const PF_NEAR = 0x2000;         // 'N'
const PF_FAR = 0x4000;          // 'F'
const PF_LONGLONG = 0x8000;     // 'll'

// Original: sub_469e18 at 0x469e18
/** Returns the sign prefix string; the original is sub_469e18(flags, isNeg). */
function crtSignPrefix(flags: number, isNeg: boolean | number): string {
    if (isNeg) return "-";
    if (flags & PF_PLUS) return "+";
    if (flags & PF_SPACE) return " ";
    return "";
}

/**
 * x87 double multiply as the library does it: fld qword; fmul qword (64-bit significand, RN,
 * CW 0x13BF); fstp qword (second rounding to a double).
 */
function crtMulD(a: number, b: number): number { return toDouble(mul(fromDouble(a), fromDouble(b))); }

// The library's power-of-ten tables (two identical copies, used by the float formatter and by strtod):
// 1e-256, 1e-128, ... 1e-1, 1, then 1e256, 1e128, ... 1e1, 10. The loops walk them by index as the
// original walks its pointers.
const POWERS_OF_TEN = [1e-256, 1e-128, 1e-64, 1e-32, 1e-16, 1e-8, 1e-4, 1e-2, 1e-1, 1,
    1e256, 1e128, 1e64, 1e32, 1e16, 1e8, 1e4, 1e2, 1e1, 10];

function crtDblBits(x: number): [number, number] {
    const dv = new DataView(new ArrayBuffer(8));
    dv.setFloat64(0, x, true);
    return [dv.getUint32(0, true) >>> 0, dv.getUint32(4, true) >>> 0]; // [lo, hi]
}
function crtBitsDbl(lo: number, hi: number): number {
    const dv = new DataView(new ArrayBuffer(8));
    dv.setUint32(0, lo >>> 0, true);
    dv.setUint32(4, hi >>> 0, true);
    return dv.getFloat64(0, true);
}

// Original: sub_470dac at 0x470dac
/**
 * Returns the decimal digits of x as { digits:[bytes], decpt, sign }.
 *
 * The original is sub_470dac(&sign, &decpt, ndigits, x, buf, mode).
 */
function crtFloatDigits(x: number, ndigits: number, mode: number): { digits: number[], decpt: number, sign: number } {
    let sign = 0;
    // fld qword x; jae / jp skip (only CF set and PF clear -> x < 0)
    if (x < 0) { x = -x; sign = 1; }
    let nd = (ndigits < 0) ? 0 : ((ndigits >= 0x1e) ? 0x1e : ndigits);
    const buf: number[] = [];
    const [lo, hi] = crtDblBits(x);
    if (((hi << 1) | lo) === 0) {                             // x == +-0
        for (let i = 0; i < nd; i++) buf.push(0x30);          // memset(buf, '0', nd)
        return { digits: buf, decpt: 0, sign };
    }
    let decExp = 1, step = 0x100;
    // fld qword x
    if (1 > x) {
        let cmpTab = 1, mulTab = 10;                               // 1e-128.. compare, 1e256.. multiply
        do {
            // fcomp qword x
            if (POWERS_OF_TEN[cmpTab] > x) {
                do {
                    x = crtMulD(POWERS_OF_TEN[mulTab], x);
                    decExp = (decExp - step) | 0;
                } while (POWERS_OF_TEN[cmpTab] > x);
            }
            step >>= 1; cmpTab++; mulTab++;
        } while (1 > x);
    }
    step = 0x100;
    // fld qword x
    if (x >= 10) {
        let cmpTab = 10, mulTab = 0;                               // 1e256.. compare, 1e-256.. multiply
        do {
            // fcomp qword x; ja / jp 0x470eb2
            if (POWERS_OF_TEN[cmpTab] <= x) {
                do {
                    x = crtMulD(POWERS_OF_TEN[mulTab], x);
                    decExp = (decExp + step) | 0;
                } while (POWERS_OF_TEN[cmpTab] <= x); // jp out; 0x470eb0: jbe loop
            }
            step >>= 1; cmpTab++; mulTab++;
        } while (x >= 10);
    }
    if (mode === 1) {                                         // f-format
        nd = (nd + decExp) | 0;
        nd = (nd < 0) ? 0 : ((nd >= 0x1e) ? 0x1e : nd);
    }
    let last = 0;
    for (let i = 0; i <= nd; i++) {
        if (i >= 0x11) last = 0x30;                           // 17+ significant digits: '0'
        else {
            const d = crtFtolOf(x);              // fld qword x
            last = (d + 0x30) & 0xff;
            x = toDouble(sub(fromDouble(x), fromInt32(d)));   // fild dword d; fsubr qword x
            x = crtMulD(10, x);                 // fmul by 10; fstp qword
        }
        buf[i] = last;
    }
    if (int8(last) >= 0x35) {                         // round half up
        let pos = nd;
        for (;;) {
            if (pos === 0) { nd = (nd + mode) | 0; decExp = (decExp + 1) | 0; buf[0] = 0x31; break; }
            buf[pos] = 0x30; pos--;
            const digit = buf[pos];
            if (digit === 0x39) continue;                        // carry through '9'
            buf[pos] = (digit + 1) & 0xff;
            break;
        }
    }
    buf.length = nd;                                          // buf[nd] = 0
    return { digits: buf, decpt: decExp, sign };
}

// Original: sub_46d134 at 0x46d134
/** Formats a float for printf, the float hook: returns { prefix, bytes:[...] }. */
function crtFloatHook(conv: number, flags: number, prec: number, x: number): { prefix: string, bytes: number[] } {
    if (!(flags & PF_PRECISION)) prec = 6;
    const [lo, hi] = crtDblBits(x);
    let cls: number;                                          // sub_470308
    const e = hi & 0x7ff00000;
    if (e === 0) cls = (((hi & 0xfffff) | lo) === 0) ? 5 : 4;
    else if (e === 0x7ff00000) cls = (hi & 0x80000) ? 1 : ((((hi & 0xfffff) | lo) === 0) ? 2 : 0);
    else cls = 3;
    if (cls <= 2) {                                           // NaN / inf: 0x46d174..0x46d1ca
        const prefix = crtSignPrefix(flags & ~0x48, (hi & 0x80000000) !== 0);
        const bytes: number[] = [];
        const name = ["nans", "nan", "inf"][cls];
        for (let i = 0; i < name.length; i++) {
            let c = name.charCodeAt(i);
            if (!(conv & 0x20)) c &= 0xdf;
            bytes.push(c);
        }
        return { prefix, bytes };
    }
    if (conv !== 0x66) {
        // e/E/g/G (0x46d31e / 0x46d40d) are not used by any game format.
        throw new Error('crt _doprnt: %' + String.fromCharCode(conv) + ' float format is not ported');
    }
    const r = crtFloatDigits(x, prec, 1);                     // sub_470dac(..., mode 1)
    const prefix = crtSignPrefix(flags, r.sign);
    const out: number[] = [];
    let decpt = r.decpt, digitIdx = 0;
    if (decpt <= 0) out.push(0x30);
    while (decpt > 0 && out.length < 0x1f) { out.push(r.digits[digitIdx++]); decpt--; }
    if (prec > 0 || (flags & PF_ALT)) {
        out.push(0x2e);
        while (decpt < 0 && prec > 0 && out.length < 0x20) { out.push(0x30); decpt++; prec--; }
        let n = 0x20 - out.length;
        if (n > prec) n = prec;
        for (let k = 0; k < n; k++) {                         // memmove(p, digits, n)
            // Original bug: past the generated digits the original copies stale stack bytes of the
            // 32-byte digit buffer (only when prec + decpt exceeds the 30-digit clamp); here it throws.
            if (digitIdx >= r.digits.length) throw new Error('crt _doprnt: %f reads past the digit buffer');
            out.push(r.digits[digitIdx++]);
        }
    }
    return { prefix, bytes: out };
}

// Original: sub_4695b8 at 0x4695b8
/**
 * Formats like _doprnt: putc(c) returns -1 on error.
 *
 * Returns the character count or -1.
 */
function crtDoprnt(putc: (c: number) => number, fmt: CharPtr | 0, args: unknown[]): number {
    const F = crtByteView(fmt);
    let fi = 0, ai = 0, count = 0;
    const next = () => csbyte(F, fi++);                       // signed char, then advance
    let c = next();
    while (c !== 0) {
        if (c !== 0x25) {                                     // literal character
            if (putc(c & 0xff) === -1) return -1;
            count++;
            c = next();
            continue;
        }
        let prefix = "";
        let flags = 0;
        for (;;) {                                            // 0x469615 flag loop
            c = next();
            if (c === 0x2d) flags |= PF_LEFT;
            else if (c === 0x2b) flags |= PF_PLUS;
            else if (c === 0x20) flags |= PF_SPACE;
            else if (c === 0x23) flags |= PF_ALT;
            else if (c === 0x30) flags |= PF_ZERO;
            else break;
        }
        let width = 0;
        if (c === 0x2a) {                                     // '*' width
            width = (args[ai++] as number) | 0;
            if (width < 0) { flags |= PF_LEFT; width = (-width) | 0; }
            c = next();
        } else {
            if (c === 0) return -1;                           // "%" at end of format
            while (ctypeFlags(c) & CTYPE.DIGIT) { width = (Math.imul(width, 10) + c - 0x30) | 0; c = next(); }
        }
        let prec = 0;
        if (c === 0x2e) {
            flags |= PF_PRECISION;
            c = next();
            if (c === 0x2a) {
                prec = (args[ai++] as number) | 0;
                if (prec < 0) { flags &= ~PF_PRECISION; prec = 0; }
                c = next();
            } else {
                while (ctypeFlags(c) & CTYPE.DIGIT) { prec = (Math.imul(prec, 10) + c - 0x30) | 0; c = next(); }
            }
        }
        for (;;) {                                            // 0x46970b length modifiers
            if (c === 0x6c) {
                flags |= PF_LONG; c = next();
                if (c === 0x6c) { flags = (flags & ~PF_LONG) | PF_LONGLONG; c = next(); }
            } else if (c === 0x68) { flags |= PF_SHORT; c = next(); }
            else if (c === 0x4c) { flags |= PF_LONG_DOUBLE; c = next(); }
            else if (c === 0x4e) { flags |= PF_NEAR; c = next(); }
            else if (c === 0x46) { flags |= PF_FAR; c = next(); }
            else break;
        }
        let content!: number[] | CrtBytes, clen!: number;               // [esp+0x4c] / [esp+0x50]
        let base = 0, val = 0, isInt = false;
        if (c === 0x73) {                                     // 's' 0x469818
            let p = args[ai++] as CharPtr | 0 | null | undefined;
            if (p === 0 || p === null || p === undefined) p = "(null)";   // a NULL pointer (an empty JS string is not)
            content = crtByteView(p);
            clen = crtStrlenB(content);
            if (flags & PF_PRECISION) {
                if (prec < clen) clen = prec;
                if (clen < 0) clen = 0;
            }
        } else if (c === 0x25) {                              // '%' 0x46994d
            content = [0x25]; clen = 1;
        } else if (c === 0x63) {                              // 'c' 0x469954
            content = [(args[ai++] as number) & 0xff]; clen = 1;
        } else if (c === 0x64 || c === 0x69) {                // 'd' / 'i' 0x469979
            if (flags & PF_LONGLONG) throw new Error('crt _doprnt: %lld (64-bit) argument has no JS form');
            let v = (args[ai++] as number) | 0;
            if (flags & PF_SHORT) v = int16(v);           // 'h': movsx word
            const neg = v < 0;
            val = neg ? (-v >>> 0) : v;                       // 64-bit neg of the sign-extended value
            prefix = crtSignPrefix(flags, neg);
            base = 10; isInt = true;
        } else if (c === 0x62 || c === 0x6f || c === 0x75 || c === 0x78 || c === 0x58) { // b o u x X
            if (flags & PF_LONGLONG) throw new Error('crt _doprnt: %ll (64-bit) argument has no JS form');
            if (c === 0x58) flags |= PF_UPPER;                   // uppercase
            let v = (args[ai++] as number) >>> 0;             // flag 0x200: zero-extend
            if (flags & PF_SHORT) v = v & 0xffff;                // 'h' with 0x200: movsx then & 0xffff
            val = v;
            base = (c === 0x62) ? 2 : (c === 0x6f) ? 8 : (c === 0x75) ? 10 : 16;
            if (c === 0x6f && (flags & PF_ALT)) prefix = "0";
            if ((c === 0x78 || c === 0x58) && (flags & PF_ALT) && val !== 0) {
                prefix = (flags & PF_UPPER) ? "0X" : "0x";
            }
            isInt = true;
        } else if (c === 0x66 || c === 0x65 || c === 0x45 || c === 0x67 || c === 0x47) {
            const r = crtFloatHook(c, flags, prec, +(args[ai++] as number));
            prefix = r.prefix; content = r.bytes; clen = r.bytes.length;
        } else if (c === 0x6e) {                              // 'n' 0x469c79
            const p = args[ai++] as Ref;
            p.set((flags & PF_SHORT) ? (count & 0xffff) : (count | 0)); // word / dword store
            c = next();
            continue;
        } else if (c === 0x70) {                              // 'p' 0x4699ff
            throw new Error('crt _doprnt: %p (pointer value) has no JS form');
        } else {
            return -1;                                        // bad conversion
        }
        if (isInt) {
            if (flags & PF_PRECISION) flags &= ~PF_ZERO;                 // precision cancels '0' (not for 'p')
            const digs: number[] = [];
            if (val !== 0) {
                while (val !== 0) {
                    const d = val % base;
                    let chr = 0x30 + d;
                    if (chr > 0x39) chr += (flags & PF_UPPER) ? 7 : 0x27;
                    digs.unshift(chr);
                    val = Math.floor(val / base);
                }
            } else if (!(prec === 0 && (flags & PF_PRECISION))) {    // "%.0d" of 0 prints nothing
                digs.push(0x30);
            }
            if (prec > 0x20) prec = 0x20;
            while (digs.length < prec) digs.unshift(0x30);
            content = digs; clen = digs.length;
        }
        // common output 0x469865
        const pb = crtByteView(prefix);
        let plen = crtStrlenB(pb), pi = 0;
        count = (count + plen + clen) | 0;
        let pad = (width - (plen + clen)) | 0;
        if ((flags & PF_ZERO) && plen > 0) {                     // '0' flag: prefix first
            for (; pi < plen; pi++) if (putc(cbyte(pb, pi)) < 0) return -1;
        }
        if (pad > 0) {
            count = (count + pad) | 0;
            if (!(flags & PF_LEFT)) {
                const pc = (flags & PF_ZERO) ? 0x30 : 0x20;
                for (let k = 0; k < pad; k++) if (putc(pc) < 0) return -1;
            }
        }
        for (; pi < plen; pi++) if (putc(cbyte(pb, pi)) < 0) return -1;
        for (let k = 0; k < clen; k++) {
            const chr = Array.isArray(content) ? content[k] : cbyte(content, k);
            if (putc(chr) < 0) return -1;
        }
        if (flags & PF_LEFT) {                                      // '-' pads on the right
            for (let k = 0; k < pad; k++) if (putc(0x20) < 0) return -1;
        }
        c = next();
    }
    return count;
}

// Original: sub_46956c at 0x46956c
/**
 * CRT sprintf: formats into buf with a trailing NUL; returns chars written.
 *
 * The buffer putc 0x469554 never fails. On a format error _doprnt returns -1; vsprintf then
 * stores the NUL at buf[max(n,0)] = buf[0] and returns max(n,0) = 0 (0x4695a6..0x4695b1).
 */
export function sprintf(buf: CharPtr | 0, format: CharPtr | 0, ...args: unknown[]): number {
    const b = crtByteView(buf);
    let k = 0;
    const w = crtStrSink(b, 'sprintf');
    let n = crtDoprnt((c) => { w.put(k++, c); return c & 0xff; }, format, args);
    if (n < 0) n = 0;
    w.put(n, 0);
    w.end();
    return n;
}

/**
 * printf formatting to a JS string.
 *
 * sprintf into a JS string (no destination buffer, so no overflow). A bad conversion gives "", as sprintf leaves
 * an empty string then.
 */
export function format(fmt: CharPtr | 0, ...args: unknown[]): string {
    const bytes: number[] = [];
    const n = crtDoprnt((c) => { bytes.push(c & 0xff); return c & 0xff; }, fmt, args);
    return n < 0 ? '' : decodeCp1251(Uint8Array.from(bytes));
}

/**
 * Text of a char* operand.
 *
 * A char* is a JS string or a byte view (read up to its NUL or end). (The host layer's host/text.ts cstrToJs does the
 * same.)
 */
export function cString(p: CharPtr | 0): string {
    if (typeof p === 'string') return p;
    const b = crtByteView(p);
    const end = b.indexOf(0);
    return decodeCp1251(end < 0 ? b : b.subarray(0, end));
}

// Original: sub_46cdc4 at 0x46cdc4
/**
 * CRT printf: formats to stdout; returns the character count.
 *
 * The game is a GUI program, so its stdout went nowhere; the text goes to the browser console.
 */
export function printf(fmt: CharPtr | 0, ...args: unknown[]): number {
    const text = format(fmt, ...args);
    console.log(text.replace(/\n$/, ''));
    return text.length;
}

// ===================================================================================
// scanf family — literal port of _doscan sub_46a428, the scanset routine sub_46ac04,
// the float hook sub_46d4e8 and strtod sub_472638. Non-suppressed conversions consume one
// out-arg: a mem.ts Ref (.set) for numbers, a writable byte operand for %s / %c / %[.
// The game reads through scanFields (file streams, gameFiles.ts) and scanText (sscanf).
// ===================================================================================

// Original: sub_472638 at 0x472638
/** strtod on a NUL-terminated JS byte array; returns ST0 as an X87 value. */
function crtStrtod(s: number[]): X87 {
    const at = (i: number) => (i < s.length ? int8(s[i]) : 0);
    const nicmp = (p: number, pattern: string, n: number) => {                        // sub_472af0: case-insensitive, n chars
        for (let k = 0; k < n; k++) {
            let a = at(p + k) & 0xff, b = pattern.charCodeAt(k);
            if (a === b) continue;
            if (a < 0x41) return a - b;
            if (a <= 0x5a) a += 0x20;
            if (b < 0x41) return a - b;
            if (b <= 0x5a) b += 0x20;
            if (a !== b) return a - b;
        }
        return 0;
    };
    let p = 0;
    while (ctypeFlags(at(p)) & CTYPE.SPACE) p++;
    let isNeg = 0;
    if (at(p) === 0x2d) { isNeg = 1; p++; } else if (at(p) === 0x2b) p++;
    let value = 0.0, dot = 0, hex = 0, seen = 0, decExp = 0, mant = 0, extraMant = 0, extraScale = 1;
    let c = at(p), regular = true;
    if (c === 0x69 || c === 0x49) {                           // "infinity" / "inf"
        if (nicmp(p, "infinity", 8) === 0 || nicmp(p, "infinity", 3) === 0) {
            value = Infinity; regular = false;               // end pointer unchanged
        }
    } else if (c === 0x6e || c === 0x4e) {                    // "nans" / "nan"
        if (nicmp(p, "nans", 4) === 0) { p += 4; value = crtBitsDbl(0, 0x7ff02000); regular = false; }      // sNaN
        else if (nicmp(p, "nans", 3) === 0) { p += 3; value = crtBitsDbl(0, 0x7ff80000); regular = false; } // qNaN
    }
    let compute: false | 'exp' | 'now' = false;
    if (regular) {
        if (at(p) === 0x30 && (at(p + 1) === 0x78 || at(p + 1) === 0x58)) { // hex
            p += 2; hex = 1;
            for (;;) {
                c = at(p);
                while (ctypeFlags(c) & CTYPE.HEX) {
                    seen = 1;
                    const d = (ctypeFlags(c) & 3) ? (((c & ~0x20) - 0x37) | 0) : (c - 0x30);   // 3: CTYPE.UPPER | CTYPE.LOWER
                    if ((mant >>> 0) < 0x0ffffffe) mant = ((mant << 4) + d) | 0;
                    else if ((extraScale >>> 0) < 0x0ffffffe) { extraMant = ((extraMant << 4) + d) | 0; extraScale = extraScale << 4; }
                    else decExp++;
                    decExp -= dot;
                    p++; c = at(p);
                }
                if (c === 0x2e && !dot) { p++; dot++; continue; }
                break;
            }
            decExp = decExp << 2;
            if (seen) {
                if (at(p) === 0x70 || at(p) === 0x50) compute = 'exp';
                else seen = 0;                                // hex float needs 'p'
            }
        } else {                                              // decimal
            for (;;) {
                c = at(p);
                while (ctypeFlags(c) & CTYPE.DIGIT) {
                    seen = 1;
                    if ((mant >>> 0) < 0x0ccccccb) mant = (Math.imul(mant, 10) + c - 0x30) | 0;
                    else if ((extraScale >>> 0) < 0x0ccccccb) { extraMant = (Math.imul(extraMant, 10) + c - 0x30) | 0; extraScale = Math.imul(extraScale, 10); }
                    else decExp++;
                    decExp -= dot;
                    p++; c = at(p);
                }
                if (c === 0x2e && !dot) { p++; dot++; continue; }
                break;
            }
            if (seen) compute = (at(p) === 0x65 || at(p) === 0x45) ? 'exp' : 'now';
        }
        if (compute === 'exp') {                              // exponent
            p++;
            let eneg = 0;
            if (at(p) === 0x2d) { eneg = 1; p++; } else if (at(p) === 0x2b) p++;
            seen = 0;
            let e = 0;
            while (ctypeFlags(at(p)) & CTYPE.DIGIT) {
                seen = 1;
                if (e < 0x800) e = e * 10 + at(p) - 0x30;
                p++;
            }
            decExp = (decExp + (eneg ? -e : e)) | 0;
            compute = seen ? 'now' : false;
        }
        if (compute === 'now') {
            value = crtUint32ToDouble(mant);    // (double)(uint32)mant
            if (extraScale !== 1) {
                // (double)extraScale * value + (double)extraMant
                // (the product and the sum are exact in the 64-bit significand; the fstp rounds once)
                const st = mul(crtLoadDouble(crtUint32ToDouble(extraScale)), fromDouble(value));
                value = toDouble(add(st, crtLoadDouble(crtUint32ToDouble(extraMant))));
            }
            if (value !== 0) {
                if (hex) {                                    // sub_472b50: fild word; fscale
                    value = toDouble(scale2(fromDouble(value), int16(decExp)));
                    decExp = 0;
                }
                let sh = 0x100, idx = 0;
                if (decExp > 0) {
                    let k = 10;
                    do {
                        while (decExp >= sh) { value = crtMulD(POWERS_OF_TEN[k], value); decExp -= sh; }
                        sh >>= 1; k++; idx++;
                    } while (decExp > 0);
                }
                if (decExp < 0) {
                    let k = idx;
                    do {
                        while (-sh >= decExp) { value = crtMulD(POWERS_OF_TEN[k], value); decExp += sh; } // errno only on 0
                        sh >>= 1; k++;
                    } while (decExp < 0);
                }
            }
        }
    }
    return isNeg ? neg(fromDouble(value)) : fromDouble(value); // fld qword value; fchs if neg
}

// Original: sub_46d4e8 at 0x46d4e8
/** Converts a float for scanf (the float hook): returns 1 (converted) or 0. */
function crtScanFloat(st: CrtScanState): 0 | 1 {
    if (st.width > 0x41) st.width = 0x41;
    const buf: number[] = [];
    let valid = 0, state = 10, hexf = 0, nanp = 0, nanPattern = "";
    const accept = () => {
        buf.push(st.ch & 0xff);
        st.nread++;
        st.ch = st.getc();
        const old = st.width; st.width = (st.width - 1) | 0;
        return old > 0;
    };
    const w0 = st.width; st.width = (st.width - 1) | 0;
    let go = w0 > 0;
    while (go) {
        switch (state) {
            case 10:
                if (st.ch === 0x2b || st.ch === 0x2d) { state = 0; go = accept(); continue; }
                // falls into state 0
            case 0:
                if (st.ch === 0x30) { state = 9; valid = 1; go = accept(); continue; }
                if (st.ch === 0x6e || st.ch === 0x4e) { nanPattern = "ans"; nanp = 0; state = 11; go = accept(); continue; }
                if (st.ch === 0x69 || st.ch === 0x49) { nanPattern = "nfinity"; nanp = 0; state = 11; go = accept(); continue; }
                state = 1; continue;
            case 9:
                state = 1;
                if (st.ch === 0x58) { hexf++; valid = 0; go = accept(); continue; }
                // falls into state 1
            case 1: case 3: case 7:
                if ((ctypeFlags(st.ch) & CTYPE.DIGIT) || (hexf && (ctypeFlags(st.ch) & CTYPE.HEX))) { valid = 1; go = accept(); continue; }
                state++; continue;
            case 2:
                if (st.ch === 0x2e) { state++; go = accept(); continue; }
                // falls into state 4
            case 4:
                if (st.ch === 0x45 || st.ch === 0x65 || (hexf && (st.ch === 0x50 || st.ch === 0x70))) {
                    state = 5; hexf = 0; go = accept(); continue;
                }
                if (hexf) return 0;
                go = false; continue;
            case 5:
                state++;
                if (st.ch === 0x2d || st.ch === 0x2b) { go = accept(); continue; }
                // falls into state 6
            case 6:
                if (!(ctypeFlags(st.ch) & CTYPE.DIGIT)) return 0;
                state++; go = accept(); continue;
            case 8:
                go = false; continue;
            case 11: {
                const patCh = nanp < nanPattern.length ? nanPattern.charCodeAt(nanp) : 0;
                if ((ctypeFlags(st.ch) & 3) && tolower(st.ch) === patCh) { nanp++; go = accept(); continue; }   // 3: a letter
                if (patCh === 0 || patCh === 0x73 || (nanPattern === "nfinity" && nanp === 2)) valid = 1;
                go = false; continue;
            }
            default:
                go = accept(); continue;
        }
    }
    buf.push(0);
    if (!valid) return 0;
    if (!(st.flags & SF_SUPPRESS)) {
        st.nassigned++;
        // sub_470d6c: strtod(buf, 0) (0x470d85); fstp qword [tmp] (0x470d8a); fld qword [tmp] (0x470d9f)
        const v = toDouble(crtStrtod(buf));
        (st.dst as Ref).set((st.flags & 0x18) ? v : Math.fround(v)); // 0x46d552 fstp qword (l/L) / 0x46d566 fstp dword
    }
    return 1;
}

// Original: sub_46ac04 at 0x46ac04
/** Matches a scanf scanset (%[...]): returns the matched flag (0/1). */
function crtScanset(st: CrtScanState): number {
    const tbl = new Uint8Array(256);                          // [esp+0x19..]; table[-1] = 0 (0x46ac76)
    let lo = 0, hi = 0;                                       // [0x11b] / [0x11c] = 0 (0x46ac16)
    let c = cbyte(st.F, st.fi++);                             // [0x119]
    let member = 1;                                           // [0xc]
    if (c === 0x5e) { c = cbyte(st.F, st.fi++); member = 0; } // '^'
    let prev = c;                                             // [0x11a]
    let first = (c === 0x2d) ? 1 : 0;                         // [0x14]: a leading '-' is literal
    tbl.fill(member ^ 1);                                     // memset(table, member ^ 1, 0x100)
    for (;;) {
        if (c === 0x2d && !first) {                           // range "x-y"
            lo = prev;
            c = cbyte(st.F, st.fi++); hi = c;
            if (c === 0x5d) break;                            // "x-]": the '-' is dropped
        }
        prev = c;
        tbl[c] = member;
        const sl = int8(lo), sh = int8(hi);   // signed byte compares
        let i = (sl < sh) ? sl : sh;
        const top = (sl > sh) ? sl : sh;
        // Original bug: a range ending at 0x7f never terminates in the original (signed byte wrap); here it throws.
        if (top === 0x7f) throw new Error('crt _doscan: %[ range ending at 0x7f never terminates');
        while (top >= i) { tbl[i & 0xff] = member; i++; } // also table[0] on pass 1
        c = cbyte(st.F, st.fi++);
        lo = c; hi = c; first = 0;
        if (c === 0x5d) break;
    }
    const inSet = (chr: number) => {
        if (chr === -1) return 0;
        // Original bug: negative chars (sscanf, bytes >= 0x80) index stack bytes below the table; here it throws.
        if (chr < -1) throw new Error('crt _doscan: %[ with a negative character reads below the table');
        return tbl[chr];
    };
    let matched = 0;
    let k = 0;
    const old = st.width; st.width = (st.width - 1) | 0;
    if (!(st.flags & SF_SUPPRESS)) st.dstB = crtByteView(st.dst as CharPtr);
    if (old !== 0 && inSet(st.ch)) {
        matched = 1;
        for (;;) {
            if (!(st.flags & SF_SUPPRESS)) { crtWr(st.dstB as CrtBytes, k, st.ch); crtWr(st.dstB as CrtBytes, k + 1, 0); k++; }
            st.nread++;
            st.ch = st.getc();
            const o2 = st.width; st.width = (st.width - 1) | 0;
            if (o2 === 0 || !inSet(st.ch)) break;
        }
    }
    if (!(st.flags & SF_SUPPRESS)) st.nassigned += matched;
    return matched;
}

// Original: sub_46a428 at 0x46a428
/** Scans like _doscan(ungetc, getc, ctx, fmt, args): returns the assignment count or -1. */
function crtDoscan(ungetc: (c: number) => void, getc: () => number, fmt: CharPtr | 0, args: CrtScanArg[]): number {
    const st: CrtScanState = { F: crtByteView(fmt), fi: 0, nread: 0, nassigned: 0, width: 0, flags: 0, ch: 0x20,
                 dst: 0, dstB: 0, getc };
    let ai = 0;
    const eofRet = () => (st.nassigned ? st.nassigned : -1);
    const isWs = (b: number) => b === 0x20 || b === 9 || b === 0x0a;
    for (;;) {
        let fc = cbyte(st.F, st.fi++);
        if (fc === 0) return st.nassigned;
        if (st.ch !== -1) {
            st.nread++;
            st.ch = getc();
            if (st.ch === -1) return eofRet();
            while (isWs(fc)) {                                // whitespace directive
                do { fc = cbyte(st.F, st.fi++); } while (isWs(fc));
                while (ctypeFlags(st.ch) & CTYPE.SPACE) { st.nread++; st.ch = getc(); }
                if (fc === 0) { ungetc(st.ch); return st.nassigned; }
                if (st.ch === -1) return eofRet();            // back at 0x46a489
            }
        }
        if (fc !== 0x25) {                                    // literal byte
            if (fc === st.ch) continue;
            ungetc(st.ch); return st.nassigned;
        }
        st.flags = 0;
        fc = cbyte(st.F, st.fi++);
        if (fc === 0x2a) { st.flags |= SF_SUPPRESS; fc = cbyte(st.F, st.fi++); }
        if (ctypeFlags(fc) & CTYPE.DIGIT) {                               // explicit width
            st.width = 0;
            while (ctypeFlags(fc) & CTYPE.DIGIT) { st.width = (Math.imul(st.width, 10) + fc - 0x30) | 0; fc = cbyte(st.F, st.fi++); }
            if (st.width === 0) { ungetc(st.ch); return st.nassigned; }
        } else st.width = 0x7fff;
        if (fc === 0x68) { st.flags |= SF_SHORT; fc = cbyte(st.F, st.fi++); }
        else if (fc === 0x6c) {
            st.flags |= SF_LONG; fc = cbyte(st.F, st.fi++);
            if (fc === 0x6c) { st.flags = (st.flags & ~SF_LONG) | SF_LONGLONG; fc = cbyte(st.F, st.fi++); }
        } else if (fc === 0x4c) { st.flags |= SF_LONG_DOUBLE; fc = cbyte(st.F, st.fi++); }
        if (fc !== 0x25 && !(st.flags & SF_SUPPRESS)) {                 // fetch the destination
            st.dst = args[ai++];
        }
        if (fc !== 0x5b && fc !== 0x63 && fc !== 0x6e) {      // skip input whitespace
            while (ctypeFlags(st.ch) & CTYPE.SPACE) { st.nread++; st.ch = getc(); }
        }
        let base = 0;
        const sign = () => {                                  // '-' / '+' consumes width
            if (st.ch === 0x2d) st.flags |= SF_NEGATIVE;
            if (st.ch === 0x2d || st.ch === 0x2b) { st.nread++; st.ch = getc(); st.width = (st.width - 1) | 0; }
        };
        if (fc === 0x69) {                                    // 'i' 0x46a6bf
            sign();
            if (st.ch === 0x30) {
                st.nread++; st.ch = getc();
                if (st.ch === 0x62 || st.ch === 0x42) { base = 2; st.nread++; st.ch = getc(); }
                else if (st.ch === 0x78 || st.ch === 0x58) { base = 16; st.nread++; st.ch = getc(); }
                else {
                    if (!(st.ch > 0x30 && st.ch < 0x39)) { st.nread--; ungetc(st.ch); st.ch = 0x30; }
                    base = 8;
                }
            } else base = 10;
        } else if (fc === 0x62) { sign(); base = 2; }
        else if (fc === 0x6f) { sign(); base = 8; }
        else if (fc === 0x64 || fc === 0x75) { sign(); base = 10; }
        else if (fc === 0x78 || fc === 0x70 || fc === 0x58) { sign(); base = 16; }
        if (base) {                                           // integer core
            let acc = 0n, digits = 0, first = 1;
            let old = st.width; st.width = (st.width - 1) | 0;
            if (old !== 0) {
                for (;;) {
                    if (ctypeFlags(st.ch) & CTYPE.HEX) {
                        first = 0;
                        const c = st.ch;
                        const d = (c >= 0x61) ? c - 0x57 : (c >= 0x41) ? c - 0x37 : c - 0x30;
                        if (d < 0 || d >= base) break;
                        digits = 1;
                        acc = (acc * BigInt(base) - BigInt(d)) & 0xffffffffffffffffn; // __LMUL; sub/sbb
                        st.nread++; st.ch = getc();
                        old = st.width; st.width = (st.width - 1) | 0;
                        if (old === 0) break;
                        continue;
                    }
                    if (!first) break;
                    if (st.ch === -1) return eofRet();
                    ungetc(st.ch); return st.nassigned;
                }
            }
            st.nread--; ungetc(st.ch);
            if (!digits) { if (st.ch !== -1) continue; return eofRet(); }
            if (st.flags & SF_SUPPRESS) continue;
            if (!(st.flags & SF_NEGATIVE)) acc = (-acc) & 0xffffffffffffffffn; // negate unless '-' seen
            const signed = (fc === 0x64 || fc === 0x69);
            if (st.flags & SF_SHORT) {                               // 'h': word store
                const w = Number(acc & 0xffffn);
                (st.dst as Ref).set(signed ? int16(w) : w);
            } else if (!(st.flags & SF_LONG) && (st.flags & SF_LONGLONG)) {
                throw new Error('crt _doscan: %ll (64-bit) destination has no JS form');
            } else {                                          // dword store
                const v = Number(acc & 0xffffffffn);
                (st.dst as Ref).set(signed ? (v | 0) : (v >>> 0));
            }
            st.nassigned++;
            continue;
        }
        if (fc === 0x73) {                                    // 's' 0x46a951
            while (ctypeFlags(st.ch) & CTYPE.SPACE) { st.nread++; st.ch = getc(); }
            if (st.ch === -1) return eofRet();
            if (!(st.flags & SF_SUPPRESS)) { st.nassigned++; st.dstB = crtByteView(st.dst as CharPtr); }
            let k = 0;
            for (;;) {
                const old = st.width; st.width = (st.width - 1) | 0;
                if (old === 0) break;
                if (st.ch === 0x20 || st.ch === 0x0a || st.ch === 9) break;
                if (!(st.flags & SF_SUPPRESS)) crtWr(st.dstB as CrtBytes, k++, st.ch);
                st.nread++; st.ch = getc();
                if (st.ch === -1) break;
            }
            if (!(st.flags & SF_SUPPRESS)) crtWr(st.dstB as CrtBytes, k, 0);
            st.nread--; ungetc(st.ch);
            continue;
        }
        if (fc === 0x63) {                                    // 'c' 0x46ab14
            if (st.width === 0x7fff) st.width = 1;
            if (!(st.flags & SF_SUPPRESS)) st.dstB = crtByteView(st.dst as CharPtr);
            let got = 0, k = 0;
            for (;;) {
                const old = st.width; st.width = (st.width - 1) | 0;
                if (old === 0) break;
                if (st.ch === -1) return st.nassigned;        // plain return
                got = 1;
                if (!(st.flags & SF_SUPPRESS)) crtWr(st.dstB as CrtBytes, k++, st.ch);
                if (st.width !== 0) { st.nread++; st.ch = getc(); }
            }
            if (!got) { if (st.ch !== -1) continue; return eofRet(); }
            if (!(st.flags & SF_SUPPRESS)) st.nassigned++;
            continue;
        }
        if (fc === 0x65 || fc === 0x45 || fc === 0x66 || fc === 0x67 || fc === 0x47 || fc === 0x5b) {
            const ok = (fc === 0x5b) ? crtScanset(st) : crtScanFloat(st);
            if (!ok) {
                if (st.ch === -1) return eofRet();
                ungetc(st.ch); return st.nassigned;
            }
            st.nread--; ungetc(st.ch);
            continue;
        }
        if (fc === 0x6e) {                                    // 'n' 0x46aa4c
            st.nread--; ungetc(st.ch);
            if (st.ch === -1) st.nread++;
            if (!(st.flags & SF_SUPPRESS)) (st.dst as Ref).set(st.nread | 0);
            continue;
        }
        if (fc === 0x25) {                                    // '%' -> literal compare 0x46a835
            if (fc === st.ch) continue;
            ungetc(st.ch); return st.nassigned;
        }
        if (fc === 0) return st.nassigned;
        ungetc(st.ch); return st.nassigned;                   // unknown conversion 0x46abe9
    }
}

// The values a scanf format literal reads (scanFields / scanText / TextFile.scanValues), one per assigning conversion
// in order: a number for %d %ld %u %f..., a string for %s %c %[...]; a %* conversion reads none. Only the letter
// after the width and h/l/L is looked at, and a %[...] set is taken to hold no '%' (true of every format the game
// passes). For example ScanValues<"%*d %s %ld"> is [string, number].
type ScanValues<F extends string> =
    F extends `${string}%${infer Rest}`
        ? Rest extends `%${infer After}` ? ScanValues<After>             // "%%" matches a '%'
        : Rest extends `*${infer After}` ? ScanValues<After>             // suppressed: no value
        : [ConversionValue<Rest>, ...ScanValues<Rest>]
        : [];
type ConversionValue<Spec extends string> =
    Spec extends `${infer C}${infer Rest}`
        ? C extends "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" | "h" | "l" | "L" ? ConversionValue<Rest>
        : C extends "s" | "c" | "[" ? string : number
        : never;
// The counts below a full scan: [a, b, c] gives 2 | 1 | 0 | -1.
type FewerFields<T extends unknown[]> = T extends [...infer Init, unknown] ? Init["length"] | FewerFields<Init> : -1;
/**
 * What scanFields returns for format F: count and values, each value undefined where it was not assigned. When count
 * is the number of values, all of them were assigned, so a test of count narrows values. For example
 * ScanResult<"%d %s"> is { count: 2; values: [number, string] } | { count: 1 | 0 | -1; values: [number | undefined,
 * string | undefined] }. A format that is not a literal gives count: number and values:
 * (number | string | undefined)[].
 */
export type ScanResult<F extends string> = string extends F
    ? { count: number; values: (number | string | undefined)[] }
    : ScanResultOf<ScanValues<F>>;
type ScanResultOf<T extends unknown[]> =
    | { count: T["length"]; values: T }
    | { count: FewerFields<T>; values: { [K in keyof T]: T[K] | undefined } };

/** The kind of each assigning conversion of a scanf format, in order: 'number' or 'text'. */
function conversionKinds(format: string): ('number' | 'text')[] {
    const kinds: ('number' | 'text')[] = [];
    let i = 0;
    while (i < format.length) {
        if (format[i++] !== '%') continue;
        if (format[i] === '%') {
            i++;
            continue;
        }
        const assigns = format[i] !== '*';
        if (!assigns) i++;
        while (/[0-9hlL]/.test(format[i] ?? '')) i++;
        const type = format[i++];
        if (type === '[') {
            if (format[i] === '^') i++;
            if (format[i] === ']') i++;
            while (i < format.length && format[i] !== ']') i++;
            i++;
        }
        if (type === 'n') throw new Error('scanFields: %n is not supported');
        if (assigns) kinds.push(type === 's' || type === 'c' || type === '[' ? 'text' : 'number');
    }
    return kinds;
}

/**
 * scanf over a character source (getc returns -1 at the end; ungetc pushes the last character back), with the
 * format's conversions read into fresh variables.
 *
 * Returns { count, values }: values has one entry per assigning conversion, a number (%d, %ld, %u, %f...) or a string
 * (%s, %c, %[...]), undefined where nothing was assigned; count is what scanf returns, the number of fields assigned or
 * -1 when the input ended first. A string field gets a buffer of textCapacity bytes, which must hold the rest of the
 * input and a NUL. (A %c field that the end of the input cuts short is not counted, so it reads as undefined.) The
 * result type follows the format: see ScanResult.
 */
export function scanFields<F extends string>(getc: () => number, ungetc: (c: number) => void, format: F, textCapacity: number): ScanResult<F> {
    const kinds = conversionKinds(format);
    const values: (number | string | undefined)[] = new Array(kinds.length).fill(undefined);
    const texts: Uint8Array[] = [];
    let numbersAssigned = 0;
    const args = kinds.map((kind, i) => {
        if (kind === 'text') {
            const buffer = new Uint8Array(textCapacity);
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
    const count = crtDoscan(ungetc, getc, format, args);
    // A string conversion either assigns or ends the scan, so the assigned ones are the first of them.
    let textsAssigned = Math.max(0, count - numbersAssigned);
    let t = 0;
    kinds.forEach((kind, i) => {
        if (kind !== 'text') return;
        if (textsAssigned > 0) {
            values[i] = cString(texts[t]);
            textsAssigned--;
        }
        t++;
    });
    return { count, values } as ScanResult<F>;
}

// Original: sub_46a404 at 0x46a404 (sscanf)
/**
 * sscanf over a C string (a JS string or a char* operand, up to its NUL), returning the fields as scanFields.
 *
 * getc 0x46a3c4: movsx of *p++ (NUL -> -1, no advance). (ungetc 0x46a3e4 writes the character back, which is the
 * byte that was there, so the text is unchanged.)
 */
export function scanText<F extends string>(text: CharPtr | 0, format: F): ScanResult<F> {
    const b = crtByteView(text);
    const end = b.indexOf(0);
    const length = end < 0 ? b.length : end;
    let pos = 0;
    const getc = () => {
        if (pos >= length) return -1;
        return int8(b[pos++]);
    };
    const ungetc = (c: number) => {
        if (c !== -1) pos--;
    };
    return scanFields(getc, ungetc, format, length + 2);
}

// ===================================================================================
// Floating point and pow
// ===================================================================================

// Original: sub_46c675 at 0x46c675
/**
 * CRT software conversion of an unsigned 32-bit integer to double.
 *
 * Exact. The original returns the double as a register pair, which crtLoadDouble then loads; here it is one JS
 * number.
 */
export function crtUint32ToDouble(value: number): number {
    return value >>> 0;
}

// Original: sub_469ecf at 0x469ecf
/**
 * CRT helper loading a double onto the x87 stack as an X87 value.
 *
 * x is the JS double produced by crtUint32ToDouble (the original passes it in a register pair). Returns ST0 as an X87.
 */
export function crtLoadDouble(x: number): X87 {
    return fromDouble(x);
}

// Original: sub_46c68a at 0x46c68a
/**
 * CRT software truncation of a double (given as two dwords) to uint32.
 *
 *   sign bit set -> 0 (raise invalid); +-0 -> 0; +inf/NaN -> the low dword unchanged; |x| < 1 -> 0;
 *   x < 2^32 -> trunc(x); x >= 2^32 -> invalid, returns the low dword shifted left by 11 (the mantissa
 *   alignment step).
 */
export function crtDoubleToUint32(highDword: number, lowDword: number): number {
    highDword = highDword >>> 0; lowDword = lowDword >>> 0;
    if (highDword & 0x80000000) return 0;
    const e = highDword & 0x7ff00000;
    if (e === 0x7ff00000) return lowDword;                         // classes 2/3/4 -> 0x46c74c
    if (e === 0) return 0;                                    // zero (0x46c748) / denormal (< 1)
    const x = crtBitsDbl(lowDword, highDword);
    if (x < 1) return 0;
    if ((e >>> 20) - 0x3ff > 0x1f) return (lowDword << 11) >>> 0;
    return Math.trunc(x) >>> 0;
}
/** crtDoubleToUint32 of a double, split into its two dwords here (the original passes the stored qword). */
export function crtDoubleToUint32Of(x: number): number {
    const [lo, hi] = crtDblBits(x);
    return crtDoubleToUint32(hi, lo);
}

// Original: sub_469efb at 0x469efb
/**
 * CRT _ftol: truncates ST0 to int32 (0x80000000 when invalid).
 *
 * The ST0 operand is passed as an X87 value. Rounds toward zero. NaN / inf / out of range -> 0x80000000
 * (integer indefinite).
 */
export function crtFtol(x87Value: X87): number {
    return x87Value.toInt32Trunc();
}

// Original: sub_469eda at 0x469eda
/**
 * CRT helper truncating ST0 to a 16-bit word (0x8000 when invalid).
 *
 * The ST0 operand is passed as an X87 value. Rounds toward zero, then zero-extends the word.
 * Out of [-32768,32767] / NaN / inf -> 0x8000.
 */
export function crtFtoUint16(x87Value: X87): number {
    return x87Value.toUint16Trunc();
}
/** crtFtol of a double in memory (fld qword / fld dword, then _ftol): truncation only, with the same invalid result. */
export function crtFtolOf(x: number): number {
    const truncated = Math.trunc(x);
    return (truncated >= -0x80000000 && truncated <= 0x7fffffff) ? truncated | 0 : (0x80000000 | 0);
}
/**
 * crtFtoUint16 of a double in memory (fld qword / fld dword, then the helper): the same, with the same invalid result.
 */
export function crtFtoUint16Of(x: number): number {
    const truncated = Math.trunc(x);
    return (truncated >= -0x8000 && truncated <= 0x7fff) ? truncated & 0xffff : 0x8000;
}

// Original: sub_46ba5c at 0x46ba5c
/**
 * CRT floor: rounds a double (given as two dwords) down, returning an X87 value.
 *
 * Returns ST0 as an X87.
 */
export function crtFloor(lowDword: number, highDword: number): X87 {
    // rounding control = down
    return floorDown(fromDouble(crtBitsDbl(lowDword, highDword)));
}
/** crtFloor of a double, split into its two dwords here (the original passes the stored qword). */
export function crtFloorOf(x: number): X87 {
    const [lo, hi] = crtDblBits(x);
    return crtFloor(lo, hi);
}

// Original: sub_46c5c9 at 0x46c5c9
/** Classifies a double: 0 normal/denormal, 1 zero, 2 inf, 3 sNaN, 4 qNaN. */
function crtFpClass(x: number): number {
    const [lo, hi] = crtDblBits(x);
    if ((hi & 0x7fffffff) === 0 && lo === 0) return 1;
    if ((hi & 0x7ff00000) !== 0x7ff00000) return 0;
    if (hi & 0x80000) return 4;
    return (((hi & 0x7ffff) | lo) !== 0) ? 3 : 2;
}

// Original: sub_469f58 at 0x469f58
/**
 * Returns 1 if y is an odd integer: y == truncf((float)y) and |fmod(t, 2)| == 1.
 *
 * The original also saves the CRT's floating-point exception flags around the test (sub_46d830, sub_46d84c,
 * sub_46d812); the port keeps no such flags.
 */
function crtIsOddInt(y: number): 0 | 1 {
    const f = Math.fround(y);                                 // fld qword y
    // sub_46babc(f): rint with RC = chop (0x46bac4 push 0xc00), fstp dword, fld dword (0x46bad7..0x46bae4).
    // The chopped value of a binary32 is itself a binary32, so both roundings are exact.
    const t = Math.trunc(f);
    if (y !== t) return 0;                                    // fld qword y; jne / jp -> 0
    // sub_46baec(t, 2.0) = fmod (0x46bd60), ported as the exact JS %.
    return 1 === Math.abs(t % 2) ? 1 : 0;                     // jp -> 0; 0x469fac: je -> 1
}

function crtPowError(addr: number): never {
    // crt-internal _matherr / error-result paths (sub_46d9bc, sub_46da2c, sub_46ba70); never
    // reached by the game, which always passes y = 2.0 and finite x.
    throw new Error('unported pow error path 0x' + addr.toString(16));
}

// Original: sub_469fd4 at 0x469fd4
/**
 * CRT pow: base raised to exponent with x87 special-case dispatch; returns X87.
 *
 * pow(x, y), x/y are doubles. Dispatch table 0x49f39c[class(y)+5*class(x)].
 * Returns ST0 as an X87 80-bit value so callers keep the 80-bit add/fsqrt of the original.
 */
export function pow(x: number, exponent: number): X87 {
    const classX = crtFpClass(x), cy = crtFpClass(exponent);
    if (cy === 1) return fromInt32(1);                        // every row, y = +-0
    switch (classX) {
        case 0:
            if (cy === 0) {
                // fld qword y; jne / jp 0x46a023
                if (1 === exponent) return fromDouble(x);
                // fld qword x; x and y are not NaN in these classes, so the jp branches never fire
                if (x > 0) return crtPowCore(x, exponent, 0); // 0x46a030 / 0x46a032 -> 0x46a0aa (ebx = 0)
                // 0x46a034..0x46a055 (x == +-0) cannot be reached in class 0 (normal / denormal x).
                // fld qword y
                if (exponent < -2147483648) return crtPowError(0x46a0c8);
                // fld qword y; ja / jp 0x46a0c8
                if (exponent > 2147483647) return crtPowError(0x46a0c8);
                const iy = crtFtolOf(exponent);                   // fld qword y
                // fild dword iy; fld qword y; jne / jp 0x46a0c8
                if (exponent !== iy) return crtPowError(0x46a0c8); // non-integral y with x < 0
                // 0x46a099..0x46a0a4: fld qword y
                const oddExp = crtFtolOf(exponent) & 1;
                return crtPowCore(-x, exponent, oddExp);
            }
            if (cy === 2) {
                // fld qword x; jne / jp 0x46a140
                if (1 === Math.abs(x)) return crtPowError(0x46a133);
                if (exponent > 0) {                                  // ftst y
                    // fld qword x; jae / jp -> fldz
                    return 1 < Math.abs(x) ? fromDouble(Infinity) : fromInt32(0);
                }
                // fld qword x; jbe -> fldz
                return 1 > Math.abs(x) ? fromDouble(Infinity) : fromInt32(0);
            }
            if (cy === 3) return crtPowError(0x46a2f9);
            return fromDouble(exponent);
        case 1:
            if (cy === 0) {
                const odd = crtIsOddInt(exponent);
                if (exponent > 0) return odd ? fromDouble(x) : fromInt32(0); // ftst y
                return crtPowError(0x46a1b8);
            }
            if (cy === 2) return exponent > 0 ? fromInt32(0) : crtPowError(0x46a217);
            if (cy === 3) return crtPowError(0x46a2f9);
            return fromDouble(exponent);
        case 2:
            if (cy === 0) {
                const odd = crtIsOddInt(exponent);
                if (x > 0) return exponent > 0 ? fromDouble(Infinity) : fromInt32(0); // ftst x
                if (exponent > 0) return odd ? fromDouble(-Infinity) : fromDouble(Infinity);
                return fromInt32(0);
            }
            if (cy === 2) return exponent > 0 ? fromDouble(Infinity) : fromInt32(0);
            if (cy === 3) return crtPowError(0x46a2f9);
            return fromDouble(exponent);
        case 3:
            if (cy === 3) return crtPowError(0x46a2b6);
            if (cy === 4) return crtPowError(0x46a2f9);
            return crtPowError(0x46a32c);
        default:                                              // qNaN x
            if (cy === 3) return crtPowError(0x46a32c);
            if (cy === 4) return crtPowError(0x46a358);
            return fromDouble(x);
    }
}

// Original: sub_46dd95 at 0x46dd95
/**
 * CRT pow core computing 2^(y*log2 x) on the x87, optionally negated.
 *
 * fyl2x; frndint (RC down, restored to nearest right after); fsub; fprem 0.5f; f2xm1; fld1+faddp;
 * fmul tbyte sqrt2 if the quotient bit C1 is set; fscale; fchs if the sign flag byte is set.
 */
function crtPowCore(baseMagnitude: number, exponent: number, negateResult: number): X87 {
    const t = fyl2x(fromDouble(exponent), fromDouble(baseMagnitude));
    const n = floorDown(t);
    const f = sub(t, n);
    const pr = fpremHalf(f);
    let s = add(exp2m1(pr.r), fromInt32(1));                  // f2xm1
    if (pr.q) s = mul(s, SQRT2);                              // tbyte 0x49fafe
    let res = scale2(s, n.toInt32Trunc());
    if (negateResult) res = neg(res);
    return res;
}

// ===================================================================================
// Heap. operator new is `new X()`; delete / free are no-ops.
// malloc is used by the game only for raw byte buffers.
// ===================================================================================

// Original: sub_46af0c at 0x46af0c
/** CRT operator delete: no-op in the port. */
export function crtOperatorDelete(_block: unknown): void {
    return;
}

// Original: sub_46b5c0 at 0x46b5c0
/** CRT free: no-op in the port. */
export function free(_block: unknown): void {
    return;
}

// Original: sub_46b8e8 at 0x46b8e8
/**
 * CRT __vec_ctor: runs a constructor on each array element; returns the array.
 *
 * (p, size, count, ctor, dtor): ctor(p[i]) for i = 0..count-1 (unsigned); returns p. ctor is a function (the
 * original's code pointer) or 0; the dtor (for unwinding a failed construction) is not used.
 * p is a JS Array. Its stride is the C element size, which an Array does not need.
 */
export function crtVecCtor<T extends unknown[] | 0, E>(array: T, _elemSize: number, count: number, ctor: ((elem: E) => unknown) | 0, _dtor: unknown): T {
    if (array !== 0 && ctor !== 0) {
        count = count >>> 0;
        for (let i = 0; i < count; i++) ctor((array as unknown[])[i] as E);
    }
    return array;
}

// Original: sub_46b7c4 at 0x46b7c4
/**
 * CRT __vec_dtor: runs a destructor on each array element in reverse order.
 *
 * (p, size, count, dtor): dtor(p[i], 2) for i = count-1 .. 0. dtor is a function (the original's code pointer)
 * or 0.
 * p is a JS Array, as for crtVecCtor.
 */
export function crtVecDtor<E>(array: unknown[] | 0, _elemSize: number, count: number, dtor: ((elem: E, flags: number) => unknown) | 0): void {
    if (array !== 0 && dtor !== 0) {
        for (let i = (count >>> 0) - 1; i >= 0; i--) dtor(array[i] as E, 2);
    }
}

// ===================================================================================
// time
// ===================================================================================

// Original: sub_46a388 at 0x46a388
/**
 * CRT clock: milliseconds elapsed since program start.
 *
 * GetTickCount() - [0x4e469c]: G.crtClockBase is the tick at CRT startup, stored by initClockBase (host/winmain.ts).
 */
export function clock(): number {
    return (hostTickMs() - G.crtClockBase) | 0;
}

// Days per month (index 1..12) in a common and a leap year.
const MONTH_DAYS = [
    [0, 31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31],
    [0, 31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31],
];

// Original: sub_46bfbc at 0x46bfbc
/**
 * CRT gmtime: converts a time_t to the shared struct tm, or NULL if invalid.
 *
 * gmtime(&t): timePtr is a mem.ts ref to the time_t. Returns the per-thread struct tm record
 * (reused by every call) or NULL (0) for t < 0 or year < 70.
 */
export function gmtime(timePtr: Ref<number>): CrtTm | 0 {
    const t = timePtr.get() | 0;
    if (t < 0) return 0;
    const sec = (t % 60) | 0;
    const min = (((t / 60) | 0) % 60) | 0;
    const hour = (((t / 3600) | 0) % 24) | 0;
    const days = (t / 86400) | 0;
    const wday = ((days + 4) % 7) | 0;
    let year = (((days / 1461) | 0) * 4 + 70) | 0;
    const r = (days % 1461) | 0;
    // r is the day in a four-year cycle starting in a common year (1970, 1971, leap 1972, 1973); the bounds are the
    // cumulative days at the end of the first three years.
    let leap = 0, yday: number;
    if (r < 365) yday = r;
    else if (r < 730) { year++; yday = r - 365; }
    else if (r < 1096) { leap = 1; year += 2; yday = r - 730; }
    else { year += 3; yday = r - 1096; }
    const monthDays = MONTH_DAYS[leap];
    let rem = yday, k = 1;
    while (k < 13) {
        const len = monthDays[k];
        if (len > rem) break;
        rem -= len; k++;
    }
    if (year < 70) return 0;
    const tm = CRT_TM;
    tm.tm_sec = sec; tm.tm_min = min; tm.tm_hour = hour; tm.tm_mday = rem + 1;
    tm.tm_mon = k - 1; tm.tm_year = year; tm.tm_wday = wday; tm.tm_yday = yday;
    tm.tm_isdst = 0;
    return tm;
}
// The main thread's struct tm record (no vtable, size 0x24: 9 ints, field order per the C standard).
const CRT_TM: CrtTm = {
    tm_sec: 0,     // +0x00
    tm_min: 0,     // +0x04
    tm_hour: 0,    // +0x08
    tm_mday: 0,    // +0x0c
    tm_mon: 0,     // +0x10
    tm_year: 0,    // +0x14
    tm_wday: 0,    // +0x18
    tm_yday: 0,    // +0x1c
    tm_isdst: 0,   // +0x20
};

// ===================================================================================
// rand / srand — global LCG state G.crtRandomState (initial 1).
// ===================================================================================

// Original: sub_46afb4 at 0x46afb4
/** CRT rand: advances the global LCG and returns a 15-bit value. */
export function rand(): number {
    G.crtRandomState = (Math.imul(G.crtRandomState, 0x41c64e6d) + 0x3039) | 0;
    return (G.crtRandomState >>> 16) & 0x7fff;
}

// Original: sub_46afdc at 0x46afdc
/** CRT srand: sets the global LCG seed. */
export function srand(seed: number): number {
    G.crtRandomState = seed | 0;
    return seed | 0;
}

// ===================================================================================
// 64-bit integer helpers. The original passes a in EDX:EAX and b in ECX:EBX; the parameters of crtLmul / crtLdiv
// are in that register order, (b.hi, a.hi, a.lo, b.lo). crtMul64 / crtDiv64 take them in natural order.
// ===================================================================================

// Original: sub_46caf0 at 0x46caf0
/** CRT __LMUL: low 64 bits of a 64x64-bit multiply, returned as [lo, hi]. */
export function crtLmul(bHigh: number, aHigh: number, aLow: number, bLow: number): [number, number] {
    const a = BigInt(aLow >>> 0) | (BigInt(aHigh >>> 0) << 32n);
    const b = BigInt(bLow >>> 0) | (BigInt(bHigh >>> 0) << 32n);
    const p = (a * b) & 0xffffffffffffffffn;
    return [Number(p & 0xffffffffn) | 0, Number(p >> 32n) | 0];
}

/** crtLmul with the operands in natural order: the low 64 bits of a * b, as [lo, hi]. */
export function crtMul64(aLow: number, aHigh: number, bLow: number, bHigh: number): [number, number] {
    return crtLmul(bHigh, aHigh, aLow, bLow);
}

// Original: sub_46cb48 at 0x46cb48
/**
 * Divides unsigned 64 by 64 bits: the CRT's divide core (quotient EDX:EAX, remainder ECX:EBX).
 *
 * Ported literally. Original quirk: `jcxz` has a 0x67 prefix, so only CX (16 bits) selects the 32-bit-divisor path, and
 * `cwd` (66 99) clears only DX, leaving EDX's upper 16 bits in the quotient register. Returns [quot.lo, quot.hi,
 * rem.lo, rem.hi].
 */
function crtUDiv64(dvdLo: number, dvdHi: number, divHi: number, divLo: number): [number, number, number, number] {
    dvdLo >>>= 0; dvdHi >>>= 0; divHi >>>= 0; divLo >>>= 0;
    if ((divHi & 0xffff) === 0) {                               // jcxz 0x46cb2a
        if (divLo === 0) throw new Error('__LDIV: divide by zero (#DE)');
        if (dvdHi === 0) {
            const q = Math.floor(dvdLo / divLo), r = dvdLo % divLo;
            return [q >>> 0, divHi, r >>> 0, divHi];              // quot.hi and rem.hi keep the divisor's high dword
        }
        const qhi = Math.floor(dvdHi / divLo), r1 = dvdHi % divLo;
        const num = BigInt(r1) * 4294967296n + BigInt(dvdLo);
        const qlo = Number(num / BigInt(divLo)), r2 = Number(num % BigInt(divLo));
        return [qlo >>> 0, qhi >>> 0, r2 >>> 0, 0];
    }
    let cnt = 1;
    let dv = (BigInt(divHi) << 32n) | BigInt(divLo);              // divisor, normalised below
    if (!(divHi & 0x80000000)) {
        // shift the divisor left until its top bit is set
        do { cnt++; dv = (dv << 1n) & 0xffffffffffffffffn; } while (!(dv & 0x8000000000000000n));
    }
    let rem = (BigInt(dvdHi) << 32n) | BigInt(dvdLo);             // dividend
    let q = BigInt((dvdHi & 0xffff0000) >>> 0) << 32n;          // cwd clears only the low 16 bits of the high dword
    while (cnt > 0) {
        let bit = 0n;
        if (!(dv > rem)) { rem -= dv; bit = 1n; }
        q = ((q << 1n) | bit) & 0xffffffffffffffffn;
        dv >>= 1n;
        cnt--;
    }
    return [Number(q & 0xffffffffn), Number(q >> 32n), Number(rem & 0xffffffffn), Number(rem >> 32n)];
}
function crtNeg64(lo: number, hi: number): [number, number] {                                   // neg hi; neg lo; sbb hi,0
    const v = (-((BigInt(hi >>> 0) << 32n) | BigInt(lo >>> 0))) & 0xffffffffffffffffn;
    return [Number(v & 0xffffffffn), Number(v >> 32n)];
}

// Original: sub_46cbc4 at 0x46cbc4
/**
 * CRT __LDIV: signed 64-bit divide returning quotient and remainder dwords.
 *
 * The remainder has the sign of the dividend. Returns [quot.lo, quot.hi, rem.lo, rem.hi]: callers also read the
 * remainder.
 */
export function crtLdiv(divisorHigh: number, dividendHigh: number, dividendLow: number, divisorLow: number): [number, number, number, number] {
    let r: [number, number, number, number];
    if (!(dividendHigh & 0x80000000)) {
        if (!(divisorHigh & 0x80000000)) r = crtUDiv64(dividendLow, dividendHigh, divisorHigh, divisorLow);
        else {                                                // negative divisor: negate quotient
            const [absDivLo, absDivHi] = crtNeg64(divisorLow, divisorHigh);
            r = crtUDiv64(dividendLow, dividendHigh, absDivHi, absDivLo);
            const [ql, qh] = crtNeg64(r[0], r[1]); r[0] = ql; r[1] = qh;
        }
    } else {
        const [absDvdLo, absDvdHi] = crtNeg64(dividendLow, dividendHigh);
        if (divisorHigh & 0x80000000) {                               // both negative: negate remainder
            const [absDivLo, absDivHi] = crtNeg64(divisorLow, divisorHigh);
            r = crtUDiv64(absDvdLo, absDvdHi, absDivHi, absDivLo);
            const [rl, rh] = crtNeg64(r[2], r[3]); r[2] = rl; r[3] = rh;
        } else {                                              // negate remainder and quotient
            r = crtUDiv64(absDvdLo, absDvdHi, divisorHigh, divisorLow);
            const [rl, rh] = crtNeg64(r[2], r[3]); r[2] = rl; r[3] = rh;
            const [ql, qh] = crtNeg64(r[0], r[1]); r[0] = ql; r[1] = qh;
        }
    }
    return [r[0] | 0, r[1] | 0, r[2] | 0, r[3] | 0];
}
/** crtLdiv with the operands in natural order: dividend / divisor as [quot.lo, quot.hi, rem.lo, rem.hi]. */
export function crtDiv64(dividendLow: number, dividendHigh: number, divisorLow: number, divisorHigh: number): [number, number, number, number] {
    return crtLdiv(divisorHigh, dividendHigh, dividendLow, divisorLow);
}

// ===================================================================================
// process / misc
// ===================================================================================

// Original: sub_46ca33 at 0x46ca33
/**
 * CRT __chkstk stack probe: no-op in the port.
 *
 * Stack probe: the compiler calls it at the entry of a function whose locals exceed a page, to touch the stack pages
 * in order. JS has no stack to probe, so the port's version does nothing; the calls stay where the original makes
 * them.
 */
export function crtChkstk(): void {}

// Original: sub_46c310 at 0x46c310
/**
 * CRT sleep: blocks for the given number of seconds via Sleep.
 *
 * Sleep(seconds * 1000); the host Sleep busy-waits.
 */
export function crtSleep(seconds: number): void {
    Sleep(Math.imul(seconds, 0x3e8));
}

// Original: sub_46c1c0 at 0x46c1c0
/**
 * CRT atexit: registers an exit handler (max 64); 0 ok, 1 if full.
 *
 * LIFO stack 0x4e48d0..0x4e49cc: capacity word [0x4a048c] = 65 -> 64 entries; 0 ok, 1 full.
 */
export function atexit(fn: () => void): number {
    if (CRT_ATEXIT.length >= 64) return 1;                    // limit <= ptr
    CRT_ATEXIT.push(fn);
    return 0;
}
const CRT_ATEXIT: (() => void)[] = [];

// Original: sub_46ca50 at 0x46ca50
/**
 * CRT exit: runs atexit handlers, then exits the process.
 *
 * Runs the atexit functions LIFO, then ExitProcess(code). (The original also closed all streams; the game keeps
 * no file open for writing.) ExitProcess never returns, so the host is stopped with a HostExit.
 */
export function crtExit(exitCode: number): never {
    while (CRT_ATEXIT.length > 0) (CRT_ATEXIT.pop() as () => void)();
    throw new HostExit(exitCode, 'Capone exit (crtExit: ExitProcess)');
}

/**
 * abort (0x46eae0): the default SIGABRT action writes "abnormal program termination" to stderr (here the
 * browser console) and exits with code 1 (no atexit handlers).
 */
function crtAbort(): never {
    console.error("\nabnormal program termination\n");
    throw new HostExit(1, 'Capone abort (0x46eae0: abnormal program termination)');
}

// Original: sub_46afe8 at 0x46afe8
/**
 * CRT __assert: prints an assertion failure to stderr, then aborts.
 *
 * Prints "Assertion failure: '<expr>' on line <line> in file '<file>'" to stderr (here the browser console), then
 * aborts.
 */
export function crtAssert(expr: CText | 0, file: CText | 0, line: number): never {
    console.error(format("Assertion failure: '%s' on line %u in file '%s'", expr, line, file));
    crtAbort();                                               // abort 0x46eae0 (throws HostExit)
}

// Original: sub_46cc10 at 0x46cc10
/**
 * CRT _beginthread: the host has no threads; always throws.
 *
 * Not ported. Its three callers in the port start the network threads (the start methods of CCListCommunication,
 * CCUDPGameCommunication and CCUDPGameServerComm); the original's other two, sub_444258 and sub_445820, are not ported.
 */
export function crtBeginThread(_startAddress: unknown, _stackSize: unknown, _argList: unknown): never {
    throw new Error('crtBeginThread (_beginthread): network threads are not ported (single-threaded host)');
}

// Original: sub_46cd58 at 0x46cd58
/**
 * CRT _endthread: the host has no threads; always throws.
 *
 * Not ported: noreturn; only network threads call it.
 */
export function crtEndThread(): never {
    throw new Error('crtEndThread (_endthread): network threads are not ported (single-threaded host)');
}
