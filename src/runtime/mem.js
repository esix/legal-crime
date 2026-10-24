// Integer width and memory-aliasing helpers: C type truncation, x86 sub-word reads/writes on a field stored at
// its widest accessed width, out-param refs, interior pointers (ElemPtr / FieldPtr), char* reads that may hit
// the image (cbyte/csbyte), little-endian mixed-width access to raw byte buffers (rd16u/rd16s/rd32/wr16/wr32)
// and x86 integer division that faults like the original.
import { slotKey } from './layouts.js';
import { ro_u8, ro_i8 } from './image.js';
import { cp1251Byte } from './cp1251.js';

// ---- truncation to C types ----
export const i32 = (v) => v | 0;
export const u32 = (v) => v >>> 0;
// Truncate to a signed/unsigned 8- or 16-bit value (what a byte/word store and reload does).
export const int16 = (v) => (v << 16) >> 16;
export const uint16 = (v) => v & 0xffff;
export const int8  = (v) => (v << 24) >> 24;
export const uint8  = (v) => v & 0xff;
export const f32 = (v) => Math.fround(v);

// ---- sub-word reads of a 32-bit field value ----
// High half of a 32-bit value (e.g. y of a packed x | y << 16 position).
export const highInt16 = (v) => v >> 16;
export const highUint16 = (v) => (v >>> 16) & 0xffff;
// n = byte index 0..3 (little-endian, byte 0 = lowest address)
export const byteN  = (v, n) => (v >>> (n * 8)) & 0xff;
export const sbyteN = (v, n) => ((v >>> (n * 8)) << 24) >> 24;

// ---- sub-word writes: return the new 32-bit field value ----
export const setLo16 = (v, x) => ((v & 0xffff0000) | (x & 0xffff)) | 0;
export const setHi16 = (v, x) => ((v & 0x0000ffff) | ((x & 0xffff) << 16)) | 0;
export const setByteN = (v, n, x) => ((v & ~(0xff << (n * 8))) | ((x & 0xff) << (n * 8))) | 0;

// ---- packed 16-bit pair in one 32-bit stack slot ----
export const pack16 = (lo, hi) => ((lo & 0xffff) | ((hi & 0xffff) << 16)) | 0;

// ---- pointers to scalars used as out-params ----
export function ref(obj, key) {
    key = slotKey(obj, key);
    return { get: () => obj[key], set: (v) => { obj[key] = v; } };
}
export function localRef(initial) {
    let cell = initial;
    return { get: () => cell, set: (v) => { cell = v; } };
}

// ---- unsigned compare helpers for jb/ja/jae/jbe ----
export const ult = (a, b) => (a >>> 0) < (b >>> 0);
export const ule = (a, b) => (a >>> 0) <= (b >>> 0);
export const ugt = (a, b) => (a >>> 0) > (b >>> 0);
export const uge = (a, b) => (a >>> 0) >= (b >>> 0);

// ---- unported-callee stub ----
export function unported(name) {
    return function (..._args) { throw new Error('unported ' + name); };
}

// Body of a method whose original function is dead code and was never ported.
/** @returns {never} */
export function deadCode(name) {
    throw new Error('unported ' + name);
}

// ---- interior pointers ----
// Pointer into a JS Array (array of structs, or a scalar array stored as an Array): element k of
// the pointed-to block is p.arr[p.i + k]; `size` is the C element stride in bytes (used by the CRT
// block shims to turn a byte count into an element count). Never slice(): it copies.
export class ElemPtr {
    constructor(arr, i, size) { this.arr = arr; this.i = i; this.size = size; }
}
export function elemPtr(arr, i, elemSize) {
    if (!Array.isArray(arr)) throw new Error('elemPtr: not a JS Array (use subarray() for typed arrays)');
    return new ElemPtr(arr, i | 0, elemSize | 0);
}

// Pointer to byte offset `off` inside a struct object (&obj->field_0xNN used as a block, not as a
// scalar out-param). The object's layout comes from obj.__cls (set by zeroInit) via LAYOUT_FIELDS.
// A pointer to offset 0 of a struct is the object itself, so fieldPtr(obj, 0) returns obj.
export class FieldPtr {
    constructor(obj, off) { this.obj = obj; this.off = off; }
}
export function fieldPtr(obj, off) {
    off = off | 0;
    if (off === 0) return obj;
    return new FieldPtr(obj, off);
}

// ---- char* reads: JS string, image VA (number) or byte view ----
function byteView(p) {
    if (p instanceof Uint8Array || p instanceof Int8Array) return p;
    if (ArrayBuffer.isView(p)) return new Uint8Array(p.buffer, p.byteOffset, p.byteLength);
    throw new Error('cbyte: operand is neither an image VA nor a typed array');
}
// Byte i of a JS string as a C string: its cp1251 code, the NUL at the end.
function stringByte(s, i) {
    if (i === s.length) return 0;
    if (i < 0 || i > s.length) throw new Error('cbyte: read outside the string (index ' + i + ')');
    const b = cp1251Byte(s[i]);
    if (b < 0) throw new Error('cbyte: no cp1251 byte for ' + JSON.stringify(s[i]));
    return b;
}
// unsigned byte p[i] (movzx)
export function cbyte(p, i) {
    if (typeof p === 'string') return stringByte(p, i);
    if (typeof p === 'number') return ro_u8((p + i) | 0);
    const b = byteView(p);
    // UNVERIFIED: the original would read past the end of the buffer here; JS has no adjacent memory.
    if (i < 0 || i >= b.length) throw new Error('cbyte: read outside the buffer (index ' + i + ')');
    return b[i] & 0xff;
}
// char* + n: image VA → VA + n; byte view → subarray(n) (aliases). Negative n before a view's start throws.
export function cadd(p, n) {
    if (typeof p === 'string') return p.slice(n);
    if (typeof p === 'number') return (p + n) | 0;
    if (n < 0) throw new Error('cadd: pointer before the start of a byte view (UNVERIFIED)');
    return byteView(p).subarray(n);
}
// signed byte p[i] (movsx)
export function csbyte(p, i) {
    if (typeof p === 'string') return (stringByte(p, i) << 24) >> 24;
    if (typeof p === 'number') return ro_i8((p + i) | 0);
    const b = byteView(p);
    // UNVERIFIED: the original would read past the end of the buffer here; JS has no adjacent memory.
    if (i < 0 || i >= b.length) throw new Error('csbyte: read outside the buffer (index ' + i + ')');
    return (b[i] << 24) >> 24;
}

// ---- little-endian mixed-width access to a raw byte buffer ----
// buf is a Uint8Array or Int8Array (or a subarray of one); off is a byte offset.
function rawBytes(buf, off, n) {
    if (!(buf instanceof Uint8Array || buf instanceof Int8Array)) {
        throw new Error('rd/wr: buffer is not a Uint8Array/Int8Array');
    }
    // UNVERIFIED: an out-of-range access in the original touches adjacent memory; it cannot be reproduced.
    if (off < 0 || off + n > buf.length) throw new Error('rd/wr: access outside the buffer (offset ' + off + ')');
    return buf;
}
export function rd16u(buf, off) {
    const b = rawBytes(buf, off, 2);
    return (b[off] & 0xff) | ((b[off + 1] & 0xff) << 8);
}
export function rd16s(buf, off) {
    return (rd16u(buf, off) << 16) >> 16;
}
export function rd32(buf, off) {           // returns int32
    const b = rawBytes(buf, off, 4);
    return ((b[off] & 0xff) | ((b[off + 1] & 0xff) << 8) | ((b[off + 2] & 0xff) << 16) | ((b[off + 3] & 0xff) << 24)) | 0;
}
export function wr16(buf, off, v) {
    const b = rawBytes(buf, off, 2);
    b[off] = v & 0xff;                      // Int8Array stores wrap to the same byte pattern
    b[off + 1] = (v >>> 8) & 0xff;
}
export function wr32(buf, off, v) {
    const b = rawBytes(buf, off, 4);
    b[off] = v & 0xff;
    b[off + 1] = (v >>> 8) & 0xff;
    b[off + 2] = (v >>> 16) & 0xff;
    b[off + 3] = (v >>> 24) & 0xff;
}
// IEEE binary32, little-endian (an x87 `fld dword` / `fstp dword` on a raw byte buffer). wrf32 rounds to float32
// (DataView.setFloat32 rounds like Math.fround).
export function rdf32(buf, off) {
    const b = rawBytes(buf, off, 4);
    return new DataView(b.buffer, b.byteOffset, b.byteLength).getFloat32(off, true);
}
export function wrf32(buf, off, v) {
    const b = rawBytes(buf, off, 4);
    new DataView(b.buffer, b.byteOffset, b.byteLength).setFloat32(off, v, true);
}

// ---- pointer to a scalar inside a raw byte buffer, used as an out-param ----
// width: 4 = int32 (rd32/wr32), 2 = int16 (rd16s/wr16), 1 = signed byte, 'f32' = float32 (rdf32/wrf32).
export function bufRef(buf, off, width) {
    if (width === 4) return { get: () => rd32(buf, off), set: (v) => { wr32(buf, off, v); } };
    if (width === 2) return { get: () => rd16s(buf, off), set: (v) => { wr16(buf, off, v); } };
    if (width === 'f32') return { get: () => rdf32(buf, off), set: (v) => { wrf32(buf, off, v); } };
    if (width === 1) {
        return {
            get: () => (rawBytes(buf, off, 1)[off] << 24) >> 24,
            set: (v) => { rawBytes(buf, off, 1)[off] = v & 0xff; },   // Int8Array stores wrap to the same byte
        };
    }
    throw new Error('bufRef: width must be 1, 2, 4 or \'f32\'');
}

// ---- x86 integer division ----
// idiv/div raise #DE (process crash in the original) when the divisor is 0, or for idiv when the quotient
// overflows (INT_MIN / -1). These helpers throw a visible error instead of JS's silent 0/NaN.
export class DivideError extends Error {
    constructor(addr) { super('UNVERIFIED: #DE divide error at 0x' + ((addr >>> 0).toString(16))); this.name = 'DivideError'; }
}
// signed 32-bit idiv: quotient / remainder (remainder has the dividend's sign)
export function idiv32(a, b, addr) {
    a |= 0; b |= 0;
    if (b === 0 || (a === -0x80000000 && b === -1)) throw new DivideError(addr);
    return (a / b) | 0;
}
export function irem32(a, b, addr) {
    a |= 0; b |= 0;
    if (b === 0 || (a === -0x80000000 && b === -1)) throw new DivideError(addr);
    return (a % b) | 0;
}
// unsigned 32-bit div (edx = 0 form: xor edx,edx; div r32)
export function udiv32(a, b, addr) {
    a >>>= 0; b >>>= 0;
    if (b === 0) throw new DivideError(addr);
    return Math.floor(a / b) >>> 0;
}
export function urem32(a, b, addr) {
    a >>>= 0; b >>>= 0;
    if (b === 0) throw new DivideError(addr);
    return (a % b) >>> 0;
}
// 16-bit idiv r16 (dx:ax / r16): the quotient must fit in int16, else #DE
export function idiv16(a, b, addr) {
    a |= 0; b = (b << 16) >> 16;
    if (b === 0) throw new DivideError(addr);
    const q = (a / b) | 0;
    if (q < -0x8000 || q > 0x7fff) throw new DivideError(addr);
    return q;
}
export function irem16(a, b, addr) {
    a |= 0; b = (b << 16) >> 16;
    if (b === 0) throw new DivideError(addr);
    const q = (a / b) | 0;
    if (q < -0x8000 || q > 0x7fff) throw new DivideError(addr);
    return (a % b) | 0;
}
