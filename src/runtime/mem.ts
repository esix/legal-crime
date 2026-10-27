// Integer-width and memory-aliasing helpers: the C/x86 machine model that the port's game code is written against.
//
// The original is 32-bit x86 code operating on flat memory. The port keeps game state in JS objects instead, so
// memory accesses are emulated by convention:
//   - A struct is a JS object whose fields are the layout's fields (runtime/layouts.ts). A field that the original
//     reads at several widths is stored at its widest width, and the narrower accesses go through the sub-word
//     helpers below (byteN, setLo16, ...).
//   - A char[] or raw byte buffer is a typed array (usually a Uint8Array); a constant C string is a JS string.
//     cbyte / csbyte read one byte of either form and cadd advances a char* through either.
//   - A raw buffer that holds mixed-width data (network packets, file images) is read and written little-endian
//     with rd16u / rd16s / rd32 / rdf32 / wr16 / wr32 / wrf32.
//   - A pointer to a scalar (an out-param of an emulated API) is a Ref: localRef for a local, bufRef for a scalar
//     inside a byte buffer.
//   - A pointer into the middle of a struct or an array of structs, used as a block (memmove / memset operand), is
//     a FieldPtr or an ElemPtr. The CRT block functions in port/crt.ts resolve them against the layouts.
// Integer division goes through idiv32 / udiv32 / ..., which fault where the x86 instruction would.
import { cp1251Byte } from './cp1251.ts';

// ---------------------------------------------------------------------------------------------------------------
// Truncation to C integer types
// ---------------------------------------------------------------------------------------------------------------
export const i32 = (v: number): number => v | 0;
export const u32 = (v: number): number => v >>> 0;
// Truncate to a signed/unsigned 8- or 16-bit value (what a byte/word store and reload does).
export const int16 = (v: number): number => (v << 16) >> 16;
export const uint16 = (v: number): number => v & 0xffff;
export const int8  = (v: number): number => (v << 24) >> 24;
export const uint8  = (v: number): number => v & 0xff;
/** Round to binary32 (a `float` store). */
export const f32 = (v: number): number => Math.fround(v);

// ---------------------------------------------------------------------------------------------------------------
// Sub-word reads of a field stored as 32 bits
// ---------------------------------------------------------------------------------------------------------------
// High half of a 32-bit value (e.g. y of a packed x | y << 16 position).
export const highInt16 = (v: number): number => v >> 16;
export const highUint16 = (v: number): number => (v >>> 16) & 0xffff;
// Byte n (0..3) of a 32-bit value, little-endian: byte 0 is the one at the lowest address.
export const byteN  = (v: number, n: number): number => (v >>> (n * 8)) & 0xff;

// ---------------------------------------------------------------------------------------------------------------
// Sub-word writes: each returns the new 32-bit field value
// ---------------------------------------------------------------------------------------------------------------
export const setLo16 = (v: number, x: number): number => ((v & 0xffff0000) | (x & 0xffff)) | 0;
export const setHi16 = (v: number, x: number): number => ((v & 0x0000ffff) | ((x & 0xffff) << 16)) | 0;
export const setByteN = (v: number, n: number, x: number): number => ((v & ~(0xff << (n * 8))) | ((x & 0xff) << (n * 8))) | 0;

/** Two 16-bit values packed in one 32-bit stack slot or field (lo at the lower address). */
export const pack16 = (lo: number, hi: number): number => ((lo & 0xffff) | ((hi & 0xffff) << 16)) | 0;

// ---------------------------------------------------------------------------------------------------------------
// Pointers to scalars (out-params of the emulated Win32 / C library functions)
// ---------------------------------------------------------------------------------------------------------------
export interface Ref<T = number> {
    get(): T;
    set(v: T): void;
}
/** A pointer to a fresh local variable holding `initial` (&local in the original). */
export function localRef<T>(initial: T): Ref<T> {
    let cell = initial;
    return { get: () => cell, set: (v: T) => { cell = v; } };
}

// ---------------------------------------------------------------------------------------------------------------
// Unsigned compares (jb / jbe / ja / jae)
// ---------------------------------------------------------------------------------------------------------------
export const ult = (a: number, b: number): boolean => (a >>> 0) < (b >>> 0);
export const ule = (a: number, b: number): boolean => (a >>> 0) <= (b >>> 0);
export const ugt = (a: number, b: number): boolean => (a >>> 0) > (b >>> 0);
export const uge = (a: number, b: number): boolean => (a >>> 0) >= (b >>> 0);

// ---------------------------------------------------------------------------------------------------------------
// Placeholders for code that was not ported
// ---------------------------------------------------------------------------------------------------------------
/** A stand-in for an unported callee: calling it throws. */
export function unported(name: string): (..._args: any[]) => never {
    return function (..._args: any[]): never { throw new Error('unported ' + name); };
}

/** Body of a method whose original function is dead code and was never ported. */
export function deadCode(name: string): never {
    throw new Error('unported ' + name);
}

// ---------------------------------------------------------------------------------------------------------------
// Interior pointers: a pointer into a struct or array that is used as a block
// ---------------------------------------------------------------------------------------------------------------
// A pointer into a JS Array (an array of structs, or a scalar array stored as an Array) at element i. Element k of
// the pointed-to block is arr[i + k]; `size` is the C element stride in bytes, which the CRT block functions use to
// turn a byte count into an element count. Create it with elemPtr; never slice() the array, as that copies.
export class ElemPtr {
    declare arr: any[];
    declare i: number;
    declare size: number;
    constructor(arr: any[], i: number, size: number) { this.arr = arr; this.i = i; this.size = size; }
}
/** &arr[i] of a C array stored as a JS Array, with element stride elemSize bytes. */
export function elemPtr(arr: any[], i: number, elemSize: number): ElemPtr {
    if (!Array.isArray(arr)) throw new Error('elemPtr: not a JS Array (use subarray() for typed arrays)');
    return new ElemPtr(arr, i | 0, elemSize | 0);
}

// A pointer to byte offset `off` inside a struct object: &obj->field_0xNN used as a block (a memmove / memset
// operand or a char*), not as a scalar out-param. The CRT functions find the field(s) it covers from the object's
// layout (obj.__cls, set by zeroInit / initLayout, looked up in LAYOUT_FIELDS).
export class FieldPtr {
    declare obj: any;
    declare off: number;
    constructor(obj: any, off: number) { this.obj = obj; this.off = off; }
}
/** (char*)obj + off. A pointer to offset 0 of a struct is the struct itself, so fieldPtr(obj, 0) returns obj. */
export function fieldPtr(obj: any, off: number): any {
    off = off | 0;
    if (off === 0) return obj;
    return new FieldPtr(obj, off);
}

// ---------------------------------------------------------------------------------------------------------------
// char* reads: a JS string or a byte view
// ---------------------------------------------------------------------------------------------------------------
// A char* operand is a JS string (a constant C string; reading index length gives its NUL) or a typed array. A NULL
// pointer (0) throws, where the original would fault.

// Any typed array as a byte view (Uint8Array / Int8Array as they are).
function byteView(p: any): Uint8Array | Int8Array {
    if (p instanceof Uint8Array || p instanceof Int8Array) return p;
    if (ArrayBuffer.isView(p)) return new Uint8Array(p.buffer, p.byteOffset, p.byteLength);
    throw new Error('cbyte: operand is neither a string nor a typed array');
}
// Byte i of a JS string as a C string: its cp1251 code, the NUL at the end.
function stringByte(s: string, i: number): number {
    if (i === s.length) return 0;
    if (i < 0 || i > s.length) throw new Error('cbyte: read outside the string (index ' + i + ')');
    const b = cp1251Byte(s[i]);
    if (b < 0) throw new Error('cbyte: no cp1251 byte for ' + JSON.stringify(s[i]));
    return b;
}
/** Unsigned byte p[i] (movzx). */
export function cbyte(p: string | ArrayBufferView | 0, i: number): number {
    if (typeof p === 'string') return stringByte(p, i);
    const b = byteView(p);
    // UNVERIFIED: the original would read past the end of the buffer here; JS has no adjacent memory.
    if (i < 0 || i >= b.length) throw new Error('cbyte: read outside the buffer (index ' + i + ')');
    return b[i] & 0xff;
}
/** char* + n: a string gives its slice(n), a byte view its subarray(n) (an alias). Moving before a view's start throws. */
export function cadd(p: string | ArrayBufferView | 0, n: number): any {
    if (typeof p === 'string') return p.slice(n);
    if (n < 0) throw new Error('cadd: pointer before the start of a byte view (UNVERIFIED)');
    return byteView(p).subarray(n);
}
/** Signed byte p[i] (movsx). */
export function csbyte(p: string | ArrayBufferView | 0, i: number): number {
    if (typeof p === 'string') return (stringByte(p, i) << 24) >> 24;
    const b = byteView(p);
    // UNVERIFIED: the original would read past the end of the buffer here; JS has no adjacent memory.
    if (i < 0 || i >= b.length) throw new Error('csbyte: read outside the buffer (index ' + i + ')');
    return (b[i] << 24) >> 24;
}

// ---------------------------------------------------------------------------------------------------------------
// Little-endian mixed-width access to a raw byte buffer
// ---------------------------------------------------------------------------------------------------------------
// buf is a Uint8Array or Int8Array (or a subarray of one); off is a byte offset into it.

// Checks that buf is a byte array and that [off, off + n) lies inside it; returns buf.
function rawBytes(buf: any, off: number, n: number): Uint8Array | Int8Array {
    if (!(buf instanceof Uint8Array || buf instanceof Int8Array)) {
        throw new Error('rd/wr: buffer is not a Uint8Array/Int8Array');
    }
    // UNVERIFIED: an out-of-range access in the original touches adjacent memory; it cannot be reproduced.
    if (off < 0 || off + n > buf.length) throw new Error('rd/wr: access outside the buffer (offset ' + off + ')');
    return buf;
}
export function rd16u(buf: Uint8Array | Int8Array, off: number): number {
    const b = rawBytes(buf, off, 2);
    return (b[off] & 0xff) | ((b[off + 1] & 0xff) << 8);
}
export function rd16s(buf: Uint8Array | Int8Array, off: number): number {
    return (rd16u(buf, off) << 16) >> 16;
}
/** Reads a dword as an int32. */
export function rd32(buf: Uint8Array | Int8Array, off: number): number {
    const b = rawBytes(buf, off, 4);
    return ((b[off] & 0xff) | ((b[off + 1] & 0xff) << 8) | ((b[off + 2] & 0xff) << 16) | ((b[off + 3] & 0xff) << 24)) | 0;
}
export function wr16(buf: Uint8Array | Int8Array, off: number, v: number): void {
    const b = rawBytes(buf, off, 2);
    b[off] = v & 0xff;                      // Int8Array stores wrap to the same byte pattern
    b[off + 1] = (v >>> 8) & 0xff;
}
export function wr32(buf: Uint8Array | Int8Array, off: number, v: number): void {
    const b = rawBytes(buf, off, 4);
    b[off] = v & 0xff;
    b[off + 1] = (v >>> 8) & 0xff;
    b[off + 2] = (v >>> 16) & 0xff;
    b[off + 3] = (v >>> 24) & 0xff;
}
// IEEE binary32, little-endian (an x87 `fld dword` / `fstp dword` on a raw byte buffer). wrf32 rounds to float32
// (DataView.setFloat32 rounds like Math.fround).
export function rdf32(buf: Uint8Array | Int8Array, off: number): number {
    const b = rawBytes(buf, off, 4);
    return new DataView(b.buffer, b.byteOffset, b.byteLength).getFloat32(off, true);
}
export function wrf32(buf: Uint8Array | Int8Array, off: number, v: number): void {
    const b = rawBytes(buf, off, 4);
    new DataView(b.buffer, b.byteOffset, b.byteLength).setFloat32(off, v, true);
}

/**
 * A pointer to a scalar inside a raw byte buffer, used as an out-param. width: 4 = int32 (rd32/wr32),
 * 2 = int16 (rd16s/wr16), 1 = signed byte, 'f32' = float32 (rdf32/wrf32).
 */
export function bufRef(buf: Uint8Array | Int8Array, off: number, width: 1 | 2 | 4 | 'f32'): Ref<number> {
    if (width === 4) return { get: () => rd32(buf, off), set: (v: number) => { wr32(buf, off, v); } };
    if (width === 2) return { get: () => rd16s(buf, off), set: (v: number) => { wr16(buf, off, v); } };
    if (width === 'f32') return { get: () => rdf32(buf, off), set: (v: number) => { wrf32(buf, off, v); } };
    if (width === 1) {
        return {
            get: () => (rawBytes(buf, off, 1)[off] << 24) >> 24,
            set: (v: number) => { rawBytes(buf, off, 1)[off] = v & 0xff; },   // Int8Array stores wrap to the same byte
        };
    }
    throw new Error('bufRef: width must be 1, 2, 4 or \'f32\'');
}

// ---------------------------------------------------------------------------------------------------------------
// x86 integer division
// ---------------------------------------------------------------------------------------------------------------
// idiv/div raise #DE (a process crash in the original) when the divisor is 0, or for idiv when the quotient
// overflows (INT_MIN / -1). These helpers throw a visible error instead of JS's silent 0 / NaN. `addr` is the
// address of the division instruction, for the error message.
export class DivideError extends Error {
    constructor(addr: number) { super('UNVERIFIED: #DE divide error at 0x' + ((addr >>> 0).toString(16))); this.name = 'DivideError'; }
}
/** Signed 32-bit idiv quotient (truncated toward zero). */
export function idiv32(a: number, b: number, addr: number): number {
    a |= 0; b |= 0;
    if (b === 0 || (a === -0x80000000 && b === -1)) throw new DivideError(addr);
    return (a / b) | 0;
}
/** Signed 32-bit idiv remainder (it has the dividend's sign). */
export function irem32(a: number, b: number, addr: number): number {
    a |= 0; b |= 0;
    if (b === 0 || (a === -0x80000000 && b === -1)) throw new DivideError(addr);
    return (a % b) | 0;
}
/** Unsigned 32-bit div quotient (the `xor edx, edx; div r32` form). */
export function udiv32(a: number, b: number, addr: number): number {
    a >>>= 0; b >>>= 0;
    if (b === 0) throw new DivideError(addr);
    return Math.floor(a / b) >>> 0;
}
/** Unsigned 32-bit div remainder. */
export function urem32(a: number, b: number, addr: number): number {
    a >>>= 0; b >>>= 0;
    if (b === 0) throw new DivideError(addr);
    return (a % b) >>> 0;
}
