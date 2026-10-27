// Integer width and memory-aliasing helpers: C type truncation, x86 sub-word reads/writes on a field stored at
// its widest accessed width, a scalar pointer for emulated API out-params, interior pointers (ElemPtr / FieldPtr),
// char* reads of strings and byte views (cbyte/csbyte), little-endian mixed-width access to raw byte buffers
// (rd16u/rd16s/rd32/wr16/wr32) and x86 integer division that faults like the original.
import { cp1251Byte } from './cp1251.ts';

// ---- truncation to C types ----
export const i32 = (v: number): number => v | 0;
export const u32 = (v: number): number => v >>> 0;
// Truncate to a signed/unsigned 8- or 16-bit value (what a byte/word store and reload does).
export const int16 = (v: number): number => (v << 16) >> 16;
export const uint16 = (v: number): number => v & 0xffff;
export const int8  = (v: number): number => (v << 24) >> 24;
export const uint8  = (v: number): number => v & 0xff;
export const f32 = (v: number): number => Math.fround(v);

// ---- sub-word reads of a 32-bit field value ----
// High half of a 32-bit value (e.g. y of a packed x | y << 16 position).
export const highInt16 = (v: number): number => v >> 16;
export const highUint16 = (v: number): number => (v >>> 16) & 0xffff;
// n = byte index 0..3 (little-endian, byte 0 = lowest address)
export const byteN  = (v: number, n: number): number => (v >>> (n * 8)) & 0xff;

// ---- sub-word writes: return the new 32-bit field value ----
export const setLo16 = (v: number, x: number): number => ((v & 0xffff0000) | (x & 0xffff)) | 0;
export const setHi16 = (v: number, x: number): number => ((v & 0x0000ffff) | ((x & 0xffff) << 16)) | 0;
export const setByteN = (v: number, n: number, x: number): number => ((v & ~(0xff << (n * 8))) | ((x & 0xff) << (n * 8))) | 0;

// ---- packed 16-bit pair in one 32-bit stack slot ----
export const pack16 = (lo: number, hi: number): number => ((lo & 0xffff) | ((hi & 0xffff) << 16)) | 0;

// ---- a pointer to a scalar, for the emulated Win32 / C library out-params ----
export interface Ref<T = number> {
    get(): T;
    set(v: T): void;
}
export function localRef<T>(initial: T): Ref<T> {
    let cell = initial;
    return { get: () => cell, set: (v: T) => { cell = v; } };
}

// ---- unsigned compare helpers for jb/ja/jae/jbe ----
export const ult = (a: number, b: number): boolean => (a >>> 0) < (b >>> 0);
export const ule = (a: number, b: number): boolean => (a >>> 0) <= (b >>> 0);
export const ugt = (a: number, b: number): boolean => (a >>> 0) > (b >>> 0);
export const uge = (a: number, b: number): boolean => (a >>> 0) >= (b >>> 0);

// ---- unported-callee stub ----
export function unported(name: string): (..._args: any[]) => never {
    return function (..._args: any[]): never { throw new Error('unported ' + name); };
}

// Body of a method whose original function is dead code and was never ported.
export function deadCode(name: string): never {
    throw new Error('unported ' + name);
}

// ---- interior pointers ----
// Pointer into a JS Array (array of structs, or a scalar array stored as an Array): element k of
// the pointed-to block is p.arr[p.i + k]; `size` is the C element stride in bytes (used by the CRT
// block shims to turn a byte count into an element count). Never slice(): it copies.
export class ElemPtr {
    declare arr: any[];
    declare i: number;
    declare size: number;
    constructor(arr: any[], i: number, size: number) { this.arr = arr; this.i = i; this.size = size; }
}
export function elemPtr(arr: any[], i: number, elemSize: number): ElemPtr {
    if (!Array.isArray(arr)) throw new Error('elemPtr: not a JS Array (use subarray() for typed arrays)');
    return new ElemPtr(arr, i | 0, elemSize | 0);
}

// Pointer to byte offset `off` inside a struct object (&obj->field_0xNN used as a block, not as a
// scalar out-param). The object's layout comes from obj.__cls (set by zeroInit) via LAYOUT_FIELDS.
// A pointer to offset 0 of a struct is the object itself, so fieldPtr(obj, 0) returns obj.
export class FieldPtr {
    declare obj: any;
    declare off: number;
    constructor(obj: any, off: number) { this.obj = obj; this.off = off; }
}
export function fieldPtr(obj: any, off: number): any {
    off = off | 0;
    if (off === 0) return obj;
    return new FieldPtr(obj, off);
}

// ---- char* reads: JS string or byte view ----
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
// unsigned byte p[i] (movzx)
export function cbyte(p: any, i: number): number {
    if (typeof p === 'string') return stringByte(p, i);
    const b = byteView(p);
    // UNVERIFIED: the original would read past the end of the buffer here; JS has no adjacent memory.
    if (i < 0 || i >= b.length) throw new Error('cbyte: read outside the buffer (index ' + i + ')');
    return b[i] & 0xff;
}
// char* + n: string → slice(n); byte view → subarray(n) (aliases). Negative n before a view's start throws.
export function cadd(p: any, n: number): any {
    if (typeof p === 'string') return p.slice(n);
    if (n < 0) throw new Error('cadd: pointer before the start of a byte view (UNVERIFIED)');
    return byteView(p).subarray(n);
}
// signed byte p[i] (movsx)
export function csbyte(p: any, i: number): number {
    if (typeof p === 'string') return (stringByte(p, i) << 24) >> 24;
    const b = byteView(p);
    // UNVERIFIED: the original would read past the end of the buffer here; JS has no adjacent memory.
    if (i < 0 || i >= b.length) throw new Error('csbyte: read outside the buffer (index ' + i + ')');
    return (b[i] << 24) >> 24;
}

// ---- little-endian mixed-width access to a raw byte buffer ----
// buf is a Uint8Array or Int8Array (or a subarray of one); off is a byte offset.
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
export function rd32(buf: Uint8Array | Int8Array, off: number): number {           // returns int32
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

// ---- pointer to a scalar inside a raw byte buffer, used as an out-param ----
// width: 4 = int32 (rd32/wr32), 2 = int16 (rd16s/wr16), 1 = signed byte, 'f32' = float32 (rdf32/wrf32).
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

// ---- x86 integer division ----
// idiv/div raise #DE (process crash in the original) when the divisor is 0, or for idiv when the quotient
// overflows (INT_MIN / -1). These helpers throw a visible error instead of JS's silent 0/NaN.
export class DivideError extends Error {
    constructor(addr: number) { super('UNVERIFIED: #DE divide error at 0x' + ((addr >>> 0).toString(16))); this.name = 'DivideError'; }
}
// signed 32-bit idiv: quotient / remainder (remainder has the dividend's sign)
export function idiv32(a: number, b: number, addr: number): number {
    a |= 0; b |= 0;
    if (b === 0 || (a === -0x80000000 && b === -1)) throw new DivideError(addr);
    return (a / b) | 0;
}
export function irem32(a: number, b: number, addr: number): number {
    a |= 0; b |= 0;
    if (b === 0 || (a === -0x80000000 && b === -1)) throw new DivideError(addr);
    return (a % b) | 0;
}
// unsigned 32-bit div (edx = 0 form: xor edx,edx; div r32)
export function udiv32(a: number, b: number, addr: number): number {
    a >>>= 0; b >>>= 0;
    if (b === 0) throw new DivideError(addr);
    return Math.floor(a / b) >>> 0;
}
export function urem32(a: number, b: number, addr: number): number {
    a >>>= 0; b >>>= 0;
    if (b === 0) throw new DivideError(addr);
    return (a % b) >>> 0;
}
