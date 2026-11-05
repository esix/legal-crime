// The C runtime library of the original game (Symantec C++ 7.x), as the game code calls it: memory and string
// functions, printf / scanf formatting, the x87 float helpers and pow, 64-bit integer helpers, heap, time, rand and
// process exit. Each exported function with an "Original:" line is a literal port of the library routine at that
// address. The exports without one are port helpers that give the game code a JS interface to the same routines:
// format and cString (printf to a JS string, a char* as text), scanFields (scanf over a character source),
// ctypeFlags and CTYPE (the ctype table), crtDoubleToUint32Of / crtFloorOf (the float conversions on a JS number) and
// crtMul64 / crtDiv64 (the 64-bit helpers with their operands in natural order); scanText ports sscanf but returns
// the values instead of storing them. The
// internal library routines they depend on (_doprnt, _doscan, the float hooks, strtod, ...) are module-local
// helpers. Every x87 ST value is an X87 (runtime/x87.ts).
//
// Simplifications: callers zero-initialise objects after operator new, so delete / free are no-ops; unbounded string
// copies are ported literally but cannot overwrite neighbouring memory (see crtStrSink); the network threads
// (_beginthread / _endthread) are not ported. Library state (the atexit stack, the shared struct tm) lives in this
// module, not in G, except the rand seed G.crtRandomState, which the ctype table reads alias.
//
// Operands. The game state has no flat memory, so a C pointer argument takes one of these forms (runtime/mem.ts):
//   - a typed array: a char[] or raw buffer. Any typed array is accessed through a Uint8Array view of its bytes, so
//     memset / memmove of an Int16Array or Int32Array move bytes, exactly as the original does;
//   - a JS string: a constant C string, read-only (its cp1251 bytes and a NUL);
//   - a struct object (with a layout, obj.__cls) or a FieldPtr into one: the block starting at that byte of the
//     struct, resolved field by field through LAYOUT_FIELDS (runtime/layouts.ts);
//   - an ElemPtr: a run of elements of a JS Array, with the C element stride.
// memmove / memset take any of them; a copy between a struct and a byte buffer serialises the struct's fields to
// their byte image and back. Whatever has no byte image in JS (a pointer, part of a field) throws an error.
//
// Sections: byte operands; struct / element blocks; struct <-> bytes; byte writes; the ctype table; char / string;
// printf; scanf; floating point and pow; heap; time; rand; 64-bit integers; process.
// <imports>
import { decodeCp1251, encodeCp1251 } from "../runtime/cp1251.ts";
import { G } from "../runtime/globals.ts";
import { HostExit } from "../runtime/hostexit.ts";
import { hostTickMs } from "../runtime/hosttime.ts";
import { LAYOUT_FIELDS, LAYOUT_SIZE, plainStruct, slotKey } from "../runtime/layouts.ts";
import { ElemPtr, FieldPtr, cbyte, csbyte, int16, int8 } from "../runtime/mem.ts";
import { Sleep } from "../runtime/win32.ts";
import { FPU_C0, FPU_C2, FPU_C3, SQRT2, abs, add, exp2m1, fcomSW, floorDown, fpremHalf, fromDouble, fromInt32, fyl2x, mul, neg, scale2, sub, toDouble, toFloat32, x87Eq, x87Ge, x87Gt, x87Le, x87Lt, x87LtOrUnordered } from "../runtime/x87.ts";
import type { LayoutElem, LayoutField, LayoutType } from "../runtime/layouts.ts";
import type { BlockOperand, CharPtr, CText, Ref } from "../runtime/mem.ts";
import type { X87 } from "../runtime/x87.ts";
// </imports>

// A byte view of a char* operand; one made from a JS string (crtStringBytes) is marked readOnly and writes to it throw.
type CrtBytes = Uint8Array & { readOnly?: boolean };
// A typed-array member of a struct (char[], short[], int[], float[] ...).
type CrtTypedArray = Int8Array | Uint8Array | Int16Array | Uint16Array | Int32Array | Uint32Array | Float32Array | Float64Array;
// The struct tm record of gmtime (CRT_tm layout).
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
// The state of one _doscan call (shared with the scanset and float-hook routines).
interface CrtScanState {
    F: Uint8Array;          // the format
    fi: number;             // index of the next format byte
    nread: number;          // characters consumed (%n)
    nassigned: number;      // fields assigned (the return value)
    width: number;          // field width left
    flags: number;          // the SF_* bits
    ch: number;             // the current input character (-1 at the end)
    dst: Ref | CharPtr | 0; // the current out-arg: a Ref for numbers, a byte operand for %s / %c / %[
    dstB: CrtBytes | 0;     // the byte view of dst for the text conversions
    getc: () => number;
}

// ===================================================================================
// Byte operands
// ===================================================================================

// char* operand -> a Uint8Array view starting at the pointed-to byte.
function crtByteView(p: CharPtr | 0): CrtBytes {
    const v = crtTypedView(p);
    if (v instanceof Uint8Array) return v;
    return new Uint8Array(v.buffer, v.byteOffset, v.byteLength);
}
// char* operand -> a typed array starting at the pointed-to byte. A FieldPtr / struct object resolves to the
// char[] (or other scalar-array) member it points into.
function crtTypedView(p: CharPtr | 0): ArrayBufferView {
    if (typeof p === 'string') return crtStringBytes(p);                   // JS string (read-only)
    if (ArrayBuffer.isView(p)) return p;
    if (p instanceof FieldPtr) return crtStructView(p.obj, crtLayout(p.obj), p.off);
    if (crtIsStruct(p)) return crtStructView(p, crtLayout(p), 0);
    throw new Error('crt: operand is not a byte buffer, string or struct');
}

// A JS string as a read-only char* operand: its cp1251 bytes and the NUL.
function crtStringBytes(s: string): CrtBytes {
    const b: CrtBytes = new Uint8Array(s.length + 1);
    b.set(encodeCp1251(s));
    b.readOnly = true;
    return b;
}
// A char[] member that holds a JS string (a text field) as a read-only char* at byte `rel` of the member.
function crtStringMemberAt(s: string, rel: number): CrtBytes {
    return crtStringBytes(rel <= s.length ? s.slice(rel) : '');
}
// The byte image of a text field of w bytes: the cp1251 text, the NUL, zero padding.
// Original bug: a text that does not fit with its NUL would overflow the member in the original; here it throws.
function crtStringImage(s: string, w: number, what: string | number): Uint8Array {
    const b = encodeCp1251(s);
    if (b.length >= w) throw new Error('crt: text field ' + what + ' (' + b.length + ' chars) does not fit ' + w + ' bytes');
    const out = new Uint8Array(w);
    out.set(b);
    return out;
}
// A text field's value from its byte image (up to the NUL).
function crtStringFromImage(bytes: Uint8Array): string {
    const end = bytes.indexOf(0);
    return decodeCp1251(end < 0 ? bytes : bytes.subarray(0, end));
}

// ===================================================================================
// Struct / element blocks. A struct object carries its layout name in the non-enumerable __cls (zeroInit);
// LAYOUT_FIELDS gives its fields by byte offset. A block range [off, off+n) is copied / zeroed field by field;
// a field only partly inside the range has no byte image in JS and throws. An ElemPtr range must
// hold whole elements. Struct / ElemPtr <-> byte buffer copies (de)serialise the fields (next section).
// The holders (a struct object, or a JS Array of elements) are typed any here and below: their members are numbers,
// strings, typed arrays or nested holders as the layout says at run time, which TS cannot follow.
// ===================================================================================

// A layout field, or a pseudo-field for element `key` (an index) of a JS Array member (crtElemField / crtElemPseudo).
type CrtField = Omit<LayoutField, 'key'> & { key: string | number };
// Bytes [off, ...) of struct obj, whose fields (by byte offset) are `fields`.
interface CrtStructRange { obj: any; fields: readonly CrtField[]; off: number }
// Elements arr[i], arr[i+1], ... of C stride `size`; elem is the layout element descriptor when known, else 0.
interface CrtElemRange { arr: any[]; i: number; size: number; elem: LayoutElem | 0 }
type CrtBytesBlock = { k: 'bytes', b: CrtBytes };
type CrtStructBlock = { k: 'struct' } & CrtStructRange;
type CrtElemsBlock = { k: 'elems' } & CrtElemRange;
// A block operand of the memory functions, resolved for a range of n bytes (crtBlock).
type CrtBlock = CrtBytesBlock | CrtStructBlock | CrtElemsBlock;

function crtIsStruct(p: unknown): boolean {
    return typeof p === 'object' && !Array.isArray(p) && !ArrayBuffer.isView(p) &&       // NULL is 0, never an object
        !(p instanceof ElemPtr) && !(p instanceof FieldPtr);
}
function crtLayout(obj: any): readonly LayoutField[] {
    const f = LAYOUT_FIELDS[obj.__cls];
    if (!f) throw new Error('crt: struct operand has no layout (__cls ' + obj.__cls + ')');
    return f;
}
// View of the typed array `arr` starting at byte offset `rel` (keeps the element type when aligned).
function crtTypedAt(arr: CrtTypedArray, rel: number): ArrayBufferView {
    const bpe = arr.BYTES_PER_ELEMENT;
    if (rel % bpe === 0) return arr.subarray(rel / bpe);
    return new Uint8Array(arr.buffer, arr.byteOffset + rel, arr.byteLength - rel);
}
// Pseudo-field for element k of the JS Array member f (element k = a field at k * width, key k).
function crtElemField(f: CrtField, k: number): CrtField {
    const e = f.elem as LayoutElem;
    return { off: Math.imul(k, e.width), key: k, width: e.width, type: e.type, count: e.count, elem: e.elem, nested: e.nested };
}
// char* into a struct at byte `off`: descend to the scalar-array member that contains it.
function crtStructView(obj: any, fields: readonly CrtField[], off: number): ArrayBufferView {
    for (;;) {
        const f = fields.find((g) => g.off <= off && off < g.off + g.width);
        if (!f) throw new Error('crt: char* into struct ' + obj.__cls + ' +0x' + off.toString(16) + ' hits no layout field');
        const rel = off - f.off;
        if (f.type === 'struct') { obj = obj[slotKey(obj, f.key)]; fields = LAYOUT_FIELDS[f.nested as string]; off = rel; continue; }
        if (f.type !== 'array') throw new Error('crt: char* into scalar field ' + f.key + ', which has no byte image');
        const arr = obj[slotKey(obj, f.key)];
        if (typeof arr === 'string') return crtStringMemberAt(arr, rel);
        if (ArrayBuffer.isView(arr)) return crtTypedAt(arr as CrtTypedArray, rel);
        const e = f.elem as LayoutElem;
        const k = Math.floor(rel / e.width);
        if (e.type === 'ptr') throw new Error('crt: char* into a pointer array ' + f.key + ', which has no byte image');
        obj = arr; fields = [crtElemField(f, k)]; off = rel;
    }
}

// Resolves a memory-function operand for a range of n bytes (see CrtBlock).
function crtBlock(p: BlockOperand | 0, n: number): CrtBlock {
    if (ArrayBuffer.isView(p)) return { k: 'bytes', b: crtByteView(p) };
    if (p instanceof ElemPtr) return { k: 'elems', arr: p.arr, i: p.i, size: p.size, elem: 0 };
    if (Array.isArray(p)) throw new Error('crt: a bare JS Array as a block operand; pass elemPtr(arr, i, size)');
    if (typeof p === 'string') throw new Error('crt: a JS string as a block operand (strings are read-only)');
    if (p instanceof FieldPtr) return crtDescend(p.obj, crtLayout(p.obj), p.off, n);
    if (crtIsStruct(p)) return crtDescend(p, crtLayout(p), 0, n);
    throw new Error('crt: block operand is not a buffer, struct, ElemPtr or FieldPtr');
}
// Narrow a struct range to the innermost member that contains all of it.
function crtDescend(obj: any, fields: readonly CrtField[], off: number, n: number): CrtBlock {
    for (;;) {
        const f = fields.find((g) => g.off <= off && off + n <= g.off + g.width);
        if (!f || (f.type !== 'struct' && f.type !== 'array')) return { k: 'struct', obj, fields, off };
        const rel = off - f.off;
        if (f.type === 'struct') { obj = obj[slotKey(obj, f.key)]; fields = LAYOUT_FIELDS[f.nested as string]; off = rel; continue; }
        const arr = obj[slotKey(obj, f.key)];
        if (typeof arr === 'string') return { k: 'bytes', b: crtStringMemberAt(arr, rel) };
        if (ArrayBuffer.isView(arr)) {
            return { k: 'bytes', b: new Uint8Array(arr.buffer, arr.byteOffset + rel, arr.byteLength - rel) };
        }
        const ew = (f.elem as LayoutElem).width;
        if (rel % ew === 0 && n % ew === 0 && n !== 0) return { k: 'elems', arr, i: rel / ew, size: ew, elem: f.elem as LayoutElem };
        const k = Math.floor(rel / ew);
        if (rel - Math.imul(k, ew) + n > ew) {
            throw new Error('crt: partial field: range +0x' + off.toString(16) + '/' + n + ' covers part of an element of ' + f.key);
        }
        obj = arr; fields = [crtElemField(f, k)]; off = rel;
    }
}
// Fields of a struct range whose offsets fall in [off, off+n); a field cut by either end throws.
function crtFieldsIn(range: CrtStructRange, n: number): CrtField[] {
    const out: CrtField[] = [];
    for (const f of range.fields) {
        const end = f.off + f.width;
        if (f.off < range.off && end > range.off) {
            throw new Error('crt: partial field ' + f.key + ' of ' + range.obj.__cls + ' (range starts inside it at +0x' + range.off.toString(16) + ')');
        }
        if (f.off >= range.off && f.off < range.off + n) {
            if (end > range.off + n) {
                throw new Error('crt: partial field ' + f.key + ' of ' + range.obj.__cls + ' (range ends inside it at +0x' + (range.off + n).toString(16) + ')');
            }
            out.push(f);
        }
    }
    return out;
}
const CRT_INT_TYPES: Record<string, number> = { 'i8': 1, 'u8': 1, 'i16': 1, 'u16': 1, 'i32': 1, 'u32': 1 };
// Store an integer bit pattern into a scalar of type t (C truncation).
function crtTrunc(t: LayoutType, v: number): number {
    switch (t) {
        case 'i8': return int8(v);
        case 'u8': return v & 0xff;
        case 'i16': return int16(v);
        case 'u16': return v & 0xffff;
        case 'i32': return v | 0;
        case 'u32': return v >>> 0;
    }
    throw new Error('crtTrunc: ' + t);
}
// Copy one member between holders: field df of dstObj <- field sf of srcObj (same width).
function crtCopyMember(dstObj: any, df: CrtField, srcObj: any, sf: CrtField): void {
    if (df.width !== sf.width) throw new Error('memmove: member width mismatch ' + df.key + '/' + sf.key);
    if (df.key === 'vtable' || sf.key === 'vtable') {          // the vtable pointer is the object's class
        if (df.key !== sf.key) throw new Error('memmove: vtable copied to or from another member');
        Object.setPrototypeOf(dstObj, Object.getPrototypeOf(srcObj));
        return;
    }
    const st = sf.type, dt = df.type;
    if (st === 'struct' || dt === 'struct') {
        if (st !== dt) throw new Error('memmove: struct <-> non-struct member ' + df.key);
        crtStructCopy({ obj: dstObj[slotKey(dstObj, df.key)], fields: LAYOUT_FIELDS[df.nested as string], off: 0 },
                      { obj: srcObj[slotKey(srcObj, sf.key)], fields: LAYOUT_FIELDS[sf.nested as string], off: 0 }, df.width);
        return;
    }
    if (st === 'array' || dt === 'array') {
        if (st !== dt) throw new Error('memmove: array <-> non-array member ' + df.key);
        const da = dstObj[slotKey(dstObj, df.key)], sa = srcObj[slotKey(srcObj, sf.key)];
        if (typeof da === 'string' || typeof sa === 'string') {          // text fields
            const text = typeof sa === 'string' ? sa : crtStringFromImage(crtTypedBytes(sa, sf.width, sf.key));
            if (typeof da === 'string') dstObj[slotKey(dstObj, df.key)] = text;
            else crtTypedBytes(da, df.width, df.key).set(crtStringImage(text, df.width, df.key));
            return;
        }
        if (ArrayBuffer.isView(da) && ArrayBuffer.isView(sa)) {          // scalar arrays: raw bytes
            new Uint8Array(da.buffer, da.byteOffset, da.byteLength)
                .set(new Uint8Array(sa.buffer, sa.byteOffset, da.byteLength));   // equal widths; set() is overlap-safe
            return;
        }
        const de = df.elem as LayoutElem, se = sf.elem as LayoutElem;
        if (de.width !== se.width || df.count !== sf.count) {
            throw new Error('memmove: array members of different shape ' + df.key);
        }
        crtElemsCopy({ arr: da, i: 0, size: de.width, elem: de },
                     { arr: sa, i: 0, size: se.width, elem: se }, df.count as number);
        return;
    }
    const v = srcObj[slotKey(srcObj, sf.key)];
    if (st === dt) { dstObj[slotKey(dstObj, df.key)] = v; return; }
    // A reference held in a 4-byte member (a pointer in a field the layout types i32/u32, or a ptr field) is
    // copied as is: memmove copies the pointer's 4 bytes unchanged, and crtTrunc would turn the object into 0.
    if (typeof v !== 'number' && df.width === 4 && (CRT_INT_TYPES[st] || st === 'ptr') && (CRT_INT_TYPES[dt] || dt === 'ptr')) {
        dstObj[slotKey(dstObj, df.key)] = v; return;
    }
    if (CRT_INT_TYPES[st] && CRT_INT_TYPES[dt]) { dstObj[slotKey(dstObj, df.key)] = crtTrunc(dt, v); return; }
    throw new Error('memmove: ' + st + ' -> ' + dt + ' member ' + df.key + ' (bit reinterpretation)');
}
// Struct range copy (memmove semantics: backward when the ranges overlap inside one object).
function crtStructCopy(dst: CrtStructRange, src: CrtStructRange, n: number): void {
    const df = crtFieldsIn(dst, n), sf = crtFieldsIn(src, n);
    const pairs: CrtField[][] = [];
    let j = 0;
    for (const f of sf) {
        const rel = f.off - src.off;
        if (j >= df.length || df[j].off - dst.off !== rel) {
            throw new Error('memmove: no destination field at +0x' + (dst.off + rel).toString(16) + ' of ' + dst.obj.__cls);
        }
        pairs.push([df[j], f]);
        j++;
    }
    if (j !== df.length) {
        throw new Error('memmove: destination field ' + df[j].key + ' of ' + dst.obj.__cls + ' has no source field');
    }
    const backward = dst.obj === src.obj && src.off < dst.off && dst.off < src.off + n;
    if (backward) { for (let k = pairs.length - 1; k >= 0; k--) crtCopyMember(dst.obj, pairs[k][0], src.obj, pairs[k][1]); }
    else { for (const pr of pairs) crtCopyMember(dst.obj, pr[0], src.obj, pr[1]); }
}
// Kind of element arr[j] of an element range: 'struct' (embedded struct, copied field-wise), 'typed' (embedded
// scalar array), 'text' (embedded char[] held as a JS string), 'array' (embedded array held as a JS Array) or
// 'value' (scalar or pointer: copied by value / reference).
function crtElemKind(elems: CrtElemRange, j: number): string {
    // Divergence: the original would run past the end of the array here; JS has no adjacent memory, so it throws.
    if (j < 0 || j >= elems.arr.length) throw new Error('crt: ElemPtr range outside the array (index ' + j + ')');
    if (elems.elem) {
        if (elems.elem.type === 'struct') return 'struct';
        if (elems.elem.type === 'array') return typeof elems.arr[j] === 'string' ? 'text' : ArrayBuffer.isView(elems.arr[j]) ? 'typed' : 'array';
        return 'value';
    }
    const v = elems.arr[j];
    if (typeof v === 'string') return 'text';
    if (ArrayBuffer.isView(v)) return 'typed';
    if (typeof v === 'object' && !Array.isArray(v) && ('__cls' in v)) {
        // An embedded struct element has sizeof == stride; a pointer element is 4 bytes wide.
        const sz = LAYOUT_SIZE[v.__cls];
        // Layout names "<Owner>@0xNN[]" are generated only for inline (embedded) struct arrays,
        // so their elements are embedded structs whatever their size; nothing ever points at them by that class.
        if (v.__cls.indexOf('@') >= 0 && (sz === elems.size || sz === 0)) return 'struct';
        if (sz === elems.size && elems.size !== 4) return 'struct';
        if (elems.size === 4 && sz !== 4 && sz !== 0) return 'value';
        throw new Error('crt: ElemPtr element ' + v.__cls + ' (size ' + sz + ', stride ' + elems.size + ') may be an embedded struct or a pointer');
    }
    if (typeof v === 'number') return 'value';
    // An object without __cls cannot be an embedded struct (those come from zeroInit): a pointer.
    if (elems.size === 4 && typeof v === 'object' && !Array.isArray(v)) return 'value';
    throw new Error('crt: ElemPtr element of unknown kind at index ' + j);
}
// A one-element ElemPtr block of an embedded struct is that struct (so it pairs with a FieldPtr /
// struct operand of the same layout).
function crtElemAsStruct(block: CrtBlock, n: number): CrtBlock {
    if (block.k !== 'elems' || n !== block.size || crtElemKind(block, block.i) !== 'struct') return block;
    const obj = block.arr[block.i];
    return { k: 'struct', obj, fields: crtLayout(obj), off: 0 };
}
// Element range copy of `count` elements (memmove semantics: backward when the ranges overlap in one array).
function crtElemsCopy(dst: CrtElemRange, src: CrtElemRange, count: number): void {
    const backward = dst.arr === src.arr && src.i < dst.i && dst.i < src.i + count;
    const one = (k: number) => {
        const dj = dst.i + k, sj = src.i + k;
        const kind = crtElemKind(src, sj);
        if (kind !== crtElemKind(dst, dj)) throw new Error('memmove: element kinds differ at ' + dj);
        if (kind === 'value' || kind === 'text') { dst.arr[dj] = src.arr[sj]; return; }
        if (kind === 'typed') {
            const da = dst.arr[dj], sa = src.arr[sj];
            if (da.byteLength !== sa.byteLength) throw new Error('memmove: element arrays of different sizes at ' + dj);
            new Uint8Array(da.buffer, da.byteOffset, da.byteLength)
                .set(new Uint8Array(sa.buffer, sa.byteOffset, sa.byteLength));
            return;
        }
        if (kind === 'array') {
            // 'array' elements only come from a known element descriptor (crtElemKind).
            const de = dst.elem as LayoutElem, se = src.elem as LayoutElem;
            crtElemsCopy({ arr: dst.arr[dj], i: 0, size: (de.elem as LayoutElem).width, elem: de.elem as LayoutElem },
                         { arr: src.arr[sj], i: 0, size: (se.elem as LayoutElem).width, elem: se.elem as LayoutElem }, de.count as number);
            return;
        }
        const dobj = dst.arr[dj], sobj = src.arr[sj];
        crtStructCopy({ obj: dobj, fields: crtLayout(dobj), off: 0 }, { obj: sobj, fields: crtLayout(sobj), off: 0 }, dst.size);
    };
    if (backward) { for (let k = count - 1; k >= 0; k--) one(k); }
    else { for (let k = 0; k < count; k++) one(k); }
}
// Zero one member (memset(.., 0, ..) of a whole field).
function crtZeroMember(holder: any, f: CrtField): void {
    if (f.key === 'vtable') { Object.setPrototypeOf(holder, Object.prototype); return; }   // NULL vtable: no class
    if (f.type === 'struct') { crtStructZero({ obj: holder[slotKey(holder, f.key)], fields: LAYOUT_FIELDS[f.nested as string], off: 0 }, f.width); return; }
    if (f.type === 'array') {
        const a = holder[slotKey(holder, f.key)];
        if (typeof a === 'string') { holder[slotKey(holder, f.key)] = ''; return; }
        if (ArrayBuffer.isView(a)) { (a as Uint8Array).fill(0); return; }
        const e = f.elem as LayoutElem;
        crtElemsZero({ arr: a, i: 0, size: e.width, elem: e }, f.count as number);
        return;
    }
    holder[slotKey(holder, f.key)] = 0;                                   // scalar 0 / NULL pointer
}
function crtStructZero(range: CrtStructRange, n: number): void {
    for (const f of crtFieldsIn(range, n)) crtZeroMember(range.obj, f);
}
function crtElemsZero(elems: CrtElemRange, count: number): void {
    for (let k = 0; k < count; k++) {
        const j = elems.i + k;
        const kind = crtElemKind(elems, j);
        if (kind === 'value') elems.arr[j] = 0;
        else if (kind === 'text') elems.arr[j] = '';
        else if (kind === 'typed') elems.arr[j].fill(0);
        else if (kind === 'array') {
            const e = elems.elem as LayoutElem;      // 'array' elements only come from a known element descriptor
            crtElemsZero({ arr: elems.arr[j], i: 0, size: (e.elem as LayoutElem).width, elem: e.elem as LayoutElem }, e.count as number);
        } else crtStructZero({ obj: elems.arr[j], fields: crtLayout(elems.arr[j]), off: 0 }, elems.size);
    }
}

// ===================================================================================
// Struct <-> bytes. A copy between a struct / ElemPtr block and a byte buffer serialises
// (struct -> bytes) or deserialises (bytes -> struct) the layout fields in [off, off+n) at their
// byte offsets, little-endian, by layout width and type: integers as their 1/2/4 two's-complement
// bytes, f32 / f64 as IEEE binary32 / binary64 bytes, typed-array members byte for byte, nested
// structs and arrays recursively. Padding serialises as 0 and is skipped when deserialising.
// A pointer field has no byte image: NULL (0) <-> 4 zero bytes; anything else throws.
// A field cut by either end of the range throws (crtFieldsIn); so does a range past the struct end.
// ===================================================================================
const CRT_SER_DV = new DataView(new ArrayBuffer(8));

// A struct range [off, off+n) must lie inside the struct (LAYOUT_SIZE; pseudo-field holders: their last field).
function crtCheckExtent(range: CrtStructRange, n: number): void {
    let end = 0;
    for (const f of range.fields) if (f.off + f.width > end) end = f.off + f.width;
    const sz = LAYOUT_SIZE[range.obj.__cls];
    if (typeof sz === 'number' && sz > end) end = sz;
    // Divergence: the original would read or write the memory after the struct; JS has no adjacent memory, so it
    // throws.
    if (range.off + n > end) {
        throw new Error('crt: struct<->bytes copy +0x' + range.off.toString(16) + '/' + n + ' runs past the end of ' + range.obj.__cls + ' (size 0x' + end.toString(16) + ')');
    }
}
// Scalar value v of layout type t, width w -> out[at .. at+w).
function crtSerScalar(out: Uint8Array, at: number, t: LayoutType, w: number, v: unknown, what: string | number): void {
    if (t === 'ptr') {
        if (v !== 0) throw new Error('crt: pointer field in struct<->bytes copy (' + what + ' is non-NULL)');
        return;                                                // NULL: 4 zero bytes (out is zero-filled)
    }
    if (typeof v !== 'number') {
        throw new Error('crt: pointer field in struct<->bytes copy (' + what + ', type ' + t + ', holds a reference)');
    }
    if (t === 'f32' || t === 'f64') {
        if (t === 'f32') CRT_SER_DV.setFloat32(0, v, true); else CRT_SER_DV.setFloat64(0, v, true);
        for (let i = 0; i < w; i++) out[at + i] = CRT_SER_DV.getUint8(i);
        return;
    }
    if (w !== 1 && w !== 2 && w !== 4) throw new Error('crt: struct<->bytes: scalar ' + what + ' of width ' + w);
    const x = v | 0;                                           // integer (any signedness): its two's-complement bits
    for (let i = 0; i < w; i++) out[at + i] = (x >>> (i << 3)) & 0xff;
}
// src[at .. at+w) -> value of layout type t, width w.
function crtDesScalar(src: Uint8Array, at: number, t: LayoutType, w: number, what: string | number): number {
    if (t === 'ptr') {
        for (let i = 0; i < w; i++) {
            if (src[at + i] !== 0) throw new Error('crt: pointer field in struct<->bytes copy (nonzero bytes into ' + what + ')');
        }
        return 0;                                              // NULL
    }
    if (t === 'f32' || t === 'f64') {
        for (let i = 0; i < w; i++) CRT_SER_DV.setUint8(i, src[at + i]);
        return (t === 'f32') ? CRT_SER_DV.getFloat32(0, true) : CRT_SER_DV.getFloat64(0, true);
    }
    if (!CRT_INT_TYPES[t]) throw new Error('crt: struct<->bytes copy into ' + what + ' of type ' + t + ' (signedness unknown)');
    let x = 0;
    for (let i = 0; i < w; i++) x |= src[at + i] << (i << 3);
    return crtTrunc(t, x);
}
// Byte view of a typed-array member / element of byte width w.
function crtTypedBytes(a: ArrayBufferView, w: number, what: string | number): Uint8Array {
    if (a.byteLength !== w) throw new Error('crt: struct<->bytes: typed array ' + what + ' has ' + a.byteLength + ' bytes, layout width ' + w);
    return new Uint8Array(a.buffer, a.byteOffset, w);
}
// One layout member f of holder -> bytes at `at`.
function crtSerMember(out: Uint8Array, at: number, holder: any, f: CrtField): void {
    if (f.type === 'struct') {
        const o = holder[slotKey(holder, f.key)];
        const range = { obj: o, fields: LAYOUT_FIELDS[f.nested as string], off: 0 };
        for (const g of crtFieldsIn(range, f.width)) crtSerMember(out, at + g.off, o, g);
        return;
    }
    if (f.type === 'array') {
        const a = holder[slotKey(holder, f.key)];
        if (typeof a === 'string') { out.set(crtStringImage(a, f.width, f.key), at); return; }
        if (ArrayBuffer.isView(a)) { out.set(crtTypedBytes(a, f.width, f.key), at); return; }
        for (let k = 0; k < (f.count as number); k++) crtSerMember(out, at + Math.imul(k, (f.elem as LayoutElem).width), a, crtElemField(f, k));
        return;
    }
    crtSerScalar(out, at, f.type, f.width, holder[slotKey(holder, f.key)], f.key);
}
// Bytes at `at` -> one layout member f of holder.
function crtDesMember(src: Uint8Array, at: number, holder: any, f: CrtField): void {
    if (f.type === 'struct') {
        const o = holder[slotKey(holder, f.key)];
        const range = { obj: o, fields: LAYOUT_FIELDS[f.nested as string], off: 0 };
        for (const g of crtFieldsIn(range, f.width)) crtDesMember(src, at + g.off, o, g);
        return;
    }
    if (f.type === 'array') {
        const a = holder[slotKey(holder, f.key)];
        if (typeof a === 'string') { holder[slotKey(holder, f.key)] = crtStringFromImage(src.subarray(at, at + f.width)); return; }
        if (ArrayBuffer.isView(a)) { crtTypedBytes(a, f.width, f.key).set(src.subarray(at, at + f.width)); return; }
        for (let k = 0; k < (f.count as number); k++) crtDesMember(src, at + Math.imul(k, (f.elem as LayoutElem).width), a, crtElemField(f, k));
        return;
    }
    holder[slotKey(holder, f.key)] = crtDesScalar(src, at, f.type, f.width, f.key);
}
// Pseudo-field for element j of an element range whose element descriptor is known.
function crtElemPseudo(elems: CrtElemRange, j: number): CrtField {
    const e = elems.elem as LayoutElem;
    return { off: 0, key: j, width: elems.size, type: e.type, count: e.count, elem: e.elem, nested: e.nested };
}
// Element j of an element range -> bytes at `at`.
function crtSerElem(out: Uint8Array, at: number, elems: CrtElemRange, j: number): void {
    const kind = crtElemKind(elems, j);
    if (elems.elem) { crtSerMember(out, at, elems.arr, crtElemPseudo(elems, j)); return; }
    if (kind === 'typed') { out.set(crtTypedBytes(elems.arr[j], elems.size, 'element ' + j), at); return; }
    if (kind === 'text') { out.set(crtStringImage(elems.arr[j], elems.size, 'element ' + j), at); return; }
    if (kind === 'struct') {
        const o = elems.arr[j];
        for (const g of crtFieldsIn({ obj: o, fields: crtLayout(o), off: 0 }, elems.size)) crtSerMember(out, at + g.off, o, g);
        return;
    }
    // 'value' with no element descriptor: 0 is 0 / NULL at any width; anything else has an unknown type.
    if (elems.arr[j] !== 0) throw new Error('crt: struct<->bytes copy of ElemPtr element ' + j + ' of unknown type (int or pointer)');
}
// Bytes at `at` -> element j of an element range.
function crtDesElem(src: Uint8Array, at: number, elems: CrtElemRange, j: number): void {
    const kind = crtElemKind(elems, j);
    if (elems.elem) { crtDesMember(src, at, elems.arr, crtElemPseudo(elems, j)); return; }
    if (kind === 'typed') { crtTypedBytes(elems.arr[j], elems.size, 'element ' + j).set(src.subarray(at, at + elems.size)); return; }
    if (kind === 'text') { elems.arr[j] = crtStringFromImage(src.subarray(at, at + elems.size)); return; }
    if (kind === 'struct') {
        const o = elems.arr[j];
        for (const g of crtFieldsIn({ obj: o, fields: crtLayout(o), off: 0 }, elems.size)) crtDesMember(src, at + g.off, o, g);
        return;
    }
    for (let i = 0; i < elems.size; i++) {
        if (src[at + i] !== 0) throw new Error('crt: struct<->bytes copy into ElemPtr element ' + j + ' of unknown type (int or pointer)');
    }
    elems.arr[j] = 0;
}
// The number of elements in n bytes of an element range; a partial element throws.
function crtElemsWhole(elems: CrtElemRange, n: number): number {
    if (n % elems.size !== 0) throw new Error('crt: struct<->bytes copy of ' + n + ' bytes covers part of an ElemPtr element (stride ' + elems.size + ')');
    return n / elems.size;
}
// Struct / ElemPtr block -> its n-byte image (a fresh Uint8Array).
function crtSerialize(block: CrtStructBlock | CrtElemsBlock, n: number): Uint8Array {
    const out = new Uint8Array(n);
    if (block.k === 'struct') {
        crtCheckExtent(block, n);
        for (const f of crtFieldsIn(block, n)) crtSerMember(out, f.off - block.off, block.obj, f);
    } else {
        const count = crtElemsWhole(block, n);
        for (let k = 0; k < count; k++) crtSerElem(out, Math.imul(k, block.size), block, block.i + k);
    }
    return out;
}
// n bytes of src -> struct / ElemPtr block.
function crtDeserialize(block: CrtStructBlock | CrtElemsBlock, src: Uint8Array, n: number): void {
    if (block.k === 'struct') {
        crtCheckExtent(block, n);
        for (const f of crtFieldsIn(block, n)) crtDesMember(src, f.off - block.off, block.obj, f);
    } else {
        const count = crtElemsWhole(block, n);
        for (let k = 0; k < count; k++) crtDesElem(src, Math.imul(k, block.size), block, block.i + k);
    }
}
// n bytes of a byte operand (typed-array view or JS string, read through cbyte) -> snapshot.
function crtLoadBytes(b: CrtBytes, n: number): Uint8Array {
    const t = new Uint8Array(n);
    for (let i = 0; i < n; i++) t[i] = cbyte(b, i);
    return t;
}

// ===================================================================================
// Byte writes
// ===================================================================================

// b[i] = v, refusing a read-only string and a write outside the buffer.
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
// Byte length up to the NUL (strlen, sub_469274).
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
// copy = min(n, strlen(src)+1) (unsigned, 0x469188 ja), then zero-fill the rest of n; returns dst.
/** CRT strncpy: copies up to count bytes of src, zero-filling the rest; returns dst. */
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
// Overlap-safe: copies backward when src < dst < src+n (0x4693a3..0x4693ab); returns dst.
// Operands: byte buffers are copied byte by byte as below; struct objects and
// FieldPtrs copy the layout fields in [off, off+n) (recursing into nested structs and arrays);
// ElemPtrs copy n/size whole elements (struct elements field-wise into the existing destination
// objects). A struct / ElemPtr block <-> byte buffer copy (de)serializes the fields in the range
// little-endian by layout width and type (crtSerialize / crtDeserialize); the source is
// snapshotted first, so aliasing between the two operands keeps memmove semantics. A struct <-> ElemPtr
// copy of different kinds throws.
/** CRT memmove/memcpy: overlap-safe copy of count bytes (struct-aware); returns dst. */
export function memmove<T extends BlockOperand | 0>(dst: T, src: BlockOperand | 0, n: number): T {
    n = n >>> 0;
    if (n === 0) return dst;
    const dstBlock = crtElemAsStruct(crtBlock(dst, n), n), srcBlock = crtElemAsStruct(crtBlock(src, n), n);
    if (dstBlock.k !== 'bytes' || srcBlock.k !== 'bytes') {
        if (dstBlock.k !== srcBlock.k && srcBlock.k === 'bytes') {                      // bytes -> struct
            crtDeserialize(dstBlock as CrtStructBlock | CrtElemsBlock, crtLoadBytes(srcBlock.b, n), n);
            return dst;
        }
        if (dstBlock.k !== srcBlock.k && dstBlock.k === 'bytes') {                      // struct -> bytes
            const t = crtSerialize(srcBlock as CrtStructBlock | CrtElemsBlock, n);
            for (let i = 0; i < n; i++) crtWr(dstBlock.b, i, t[i]);
            return dst;
        }
        if (dstBlock.k !== srcBlock.k) throw new Error('memmove: copy between a ' + srcBlock.k + ' and a ' + dstBlock.k + ' operand');
        if (dstBlock.k === 'struct') { crtStructCopy(dstBlock, srcBlock as CrtStructBlock, n); return dst; }
        const D = dstBlock as CrtElemsBlock, S = srcBlock as CrtElemsBlock;           // both element blocks
        if (D.size !== S.size || n % D.size !== 0) {
            throw new Error('memmove: ElemPtr copy of ' + n + ' bytes with strides ' + D.size + '/' + S.size);
        }
        if (D.arr === S.arr && D.i === S.i) return dst;
        crtElemsCopy(D, S, n / D.size);
        return dst;
    }
    const d = dstBlock.b, s = srcBlock.b;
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
// Struct / FieldPtr / ElemPtr operands: only c == 0 is expressible (fields set to 0 / NULL,
// recursing into nested structs and arrays); a nonzero fill of a struct throws.
/** CRT memset: fills count bytes of dst with a byte value (structs: zero only); returns dst. */
export function memset<T extends BlockOperand | 0>(dst: T, c: number, n: number): T {
    n = n >>> 0;
    const v = c & 0xff;
    if (n === 0) return dst;                                  // rep stosd/stosb with ecx = 0: nothing stored
    const block = crtBlock(dst, n);
    if (block.k !== 'bytes') {
        if (v !== 0) throw new Error('memset: fill of a ' + block.k + ' operand with nonzero byte 0x' + v.toString(16));
        if (block.k === 'struct') { crtStructZero(block, n); return dst; }
        if (n % block.size !== 0) throw new Error('memset: ElemPtr fill of ' + n + ' bytes with stride ' + block.size);
        crtElemsZero(block, n / block.size);
        return dst;
    }
    const d = block.b;
    for (let i = 0; i < n; i++) crtWr(d, i, v);
    return dst;
}

// Original: sub_46c208 at 0x46c208
// Boyer-Moore-Horspool (skip table 0x470ae0) — always finds the leftmost occurrence, which is
// what the loop below returns. Empty needle -> haystack (0x46c235); not found -> NULL (0).
// A match inside a typed array is returned as a subarray view; inside a JS string, as its tail.
/** CRT strstr: leftmost occurrence of needle in haystack, or NULL (0). */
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

// sub_469e18(flags, isNeg): sign prefix string.
function crtSignPrefix(flags: number, isNeg: boolean | number): string {
    if (isNeg) return "-";
    if (flags & PF_PLUS) return "+";
    if (flags & PF_SPACE) return " ";
    return "";
}

// x87 double multiply as the library does it: fld qword; fmul qword (64-bit significand, RN,
// CW 0x13BF); fstp qword (second rounding to a double).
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

// sub_470dac(&sign, &decpt, ndigits, x, buf, mode): returns { digits:[bytes], decpt, sign }.
function crtFloatDigits(x: number, ndigits: number, mode: number): { digits: number[], decpt: number, sign: number } {
    let sign = 0;
    // fld qword x; jae / jp skip (only CF set and PF clear -> x < 0)
    if (x87Lt(fromDouble(x), fromInt32(0))) { x = -x; sign = 1; }
    let nd = (ndigits < 0) ? 0 : ((ndigits >= 0x1e) ? 0x1e : ndigits);
    const buf: number[] = [];
    const [lo, hi] = crtDblBits(x);
    if (((hi << 1) | lo) === 0) {                             // x == +-0
        for (let i = 0; i < nd; i++) buf.push(0x30);          // memset(buf, '0', nd)
        return { digits: buf, decpt: 0, sign };
    }
    let decExp = 1, step = 0x100;
    // fld qword x
    if (x87Gt(fromInt32(1), fromDouble(x))) {
        let cmpTab = 1, mulTab = 10;                               // 1e-128.. compare, 1e256.. multiply
        do {
            // fcomp qword x
            if (x87Gt(fromDouble(POWERS_OF_TEN[cmpTab]), fromDouble(x))) {
                do {
                    x = crtMulD(POWERS_OF_TEN[mulTab], x);
                    decExp = (decExp - step) | 0;
                } while (x87Gt(fromDouble(POWERS_OF_TEN[cmpTab]), fromDouble(x)));
            }
            step >>= 1; cmpTab++; mulTab++;
        } while (x87Gt(fromInt32(1), fromDouble(x)));
    }
    step = 0x100;
    // fld qword x
    if (x87Ge(fromDouble(x), fromDouble(10))) {
        let cmpTab = 10, mulTab = 0;                               // 1e256.. compare, 1e-256.. multiply
        do {
            // fcomp qword x; ja / jp 0x470eb2
            if (x87Le(fromDouble(POWERS_OF_TEN[cmpTab]), fromDouble(x))) {
                do {
                    x = crtMulD(POWERS_OF_TEN[mulTab], x);
                    decExp = (decExp + step) | 0;
                } while (x87Le(fromDouble(POWERS_OF_TEN[cmpTab]), fromDouble(x))); // jp out; 0x470eb0: jbe loop
            }
            step >>= 1; cmpTab++; mulTab++;
        } while (x87Ge(fromDouble(x), fromDouble(10)));
    }
    if (mode === 1) {                                         // f-format
        nd = (nd + decExp) | 0;
        nd = (nd < 0) ? 0 : ((nd >= 0x1e) ? 0x1e : nd);
    }
    let last = 0;
    for (let i = 0; i <= nd; i++) {
        if (i >= 0x11) last = 0x30;                           // 17+ significant digits: '0'
        else {
            const d = crtFtol(fromDouble(x));              // fld qword x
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

// sub_46d134 float hook: returns { prefix, bytes:[...] }.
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

// _doprnt (sub_4695b8): putc(c) returns -1 on error. Returns the character count or -1.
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
// The buffer putc 0x469554 never fails. On a format error _doprnt returns -1; vsprintf then
// stores the NUL at buf[max(n,0)] = buf[0] and returns max(n,0) = 0 (0x4695a6..0x4695b1).
/** CRT sprintf: formats into buf with a trailing NUL; returns chars written. */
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

// sprintf into a JS string (no destination buffer, so no overflow). A bad conversion gives "", as sprintf leaves
// an empty string then.
/** printf formatting to a JS string. */
export function format(fmt: CharPtr | 0, ...args: unknown[]): string {
    const bytes: number[] = [];
    const n = crtDoprnt((c) => { bytes.push(c & 0xff); return c & 0xff; }, fmt, args);
    return n < 0 ? '' : decodeCp1251(Uint8Array.from(bytes));
}

// The text of a C string in any char* form: a JS string, a byte view (up to its NUL or end) or a
// pointer into a struct's char[] member. (The host layer's host/text.ts cstrToJs does the same for the first two.)
/** Text of a char* operand. */
export function cString(p: CharPtr | 0): string {
    if (typeof p === 'string') return p;
    const b = crtByteView(p);
    const end = b.indexOf(0);
    return decodeCp1251(end < 0 ? b : b.subarray(0, end));
}

// Original: sub_46cdc4 at 0x46cdc4
// The game is a GUI program, so its stdout went nowhere; the text goes to the browser console.
/** CRT printf: formats to stdout; returns the character count. */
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

// strtod (sub_472638) on a NUL-terminated JS byte array; returns ST0 as an X87 value.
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
            value = toDouble(crtLoadDouble(crtUint32ToDouble(mant)));    // (double)(uint32)mant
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

// scanf float hook sub_46d4e8(state): returns 1 (converted) or 0.
function crtScanFloat(st: CrtScanState): number {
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
        const v = fromDouble(toDouble(crtStrtod(buf)));
        (st.dst as Ref).set((st.flags & 0x18) ? toDouble(v) : toFloat32(v)); // 0x46d552 fstp qword (l/L) / 0x46d566 fstp dword
    }
    return 1;
}

// scanset sub_46ac04(state): returns the matched flag (0/1).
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
        while (top >= i) { tbl[i & 0xff] = member; i = int8(i + 1); } // also table[0] on pass 1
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
    if (!(st.flags & SF_SUPPRESS)) st.dstB = crtByteView(st.dst);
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

// _doscan (sub_46a428)(ungetc, getc, ctx, fmt, args): returns the assignment count or -1.
function crtDoscan(ungetc: (c: number) => void, getc: () => number, fmt: CharPtr | 0, args: (Ref | CharPtr)[]): number {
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
            if (!(st.flags & SF_SUPPRESS)) { st.nassigned++; st.dstB = crtByteView(st.dst); }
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
            if (!(st.flags & SF_SUPPRESS)) st.dstB = crtByteView(st.dst);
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

// The kind of each assigning conversion of a scanf format, in order: 'number' or 'text'.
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

// scanf over a character source (getc returns -1 at the end; ungetc pushes the last character back), with the
// format's conversions read into fresh variables. Returns { count, values }: values has one entry per assigning
// conversion, a number (%d, %ld, %u, %f...) or a string (%s, %c, %[...]), undefined where nothing was assigned;
// count is what scanf returns, the number of fields assigned or -1 when the input ended first. A string field
// gets a buffer of textCapacity bytes, which must hold the rest of the input and a NUL. (A %c field that the end
// of the input cuts short is not counted, so it reads as undefined.) values is any[] because the entry types follow
// the format string, which TS cannot see; the callers know the format they passed.
export function scanFields(getc: () => number, ungetc: (c: number) => void, format: string, textCapacity: number): { count: number, values: any[] } {
    const kinds = conversionKinds(format);
    const values: any[] = new Array(kinds.length).fill(undefined);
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
    return { count, values };
}

// Original: sub_46a404 at 0x46a404 (sscanf)
// getc 0x46a3c4: movsx of *p++ (NUL -> -1, no advance). (ungetc 0x46a3e4 writes the character back, which is the
// byte that was there, so the text is unchanged.)
/** sscanf over a C string (a JS string or a char* operand, up to its NUL), returning the fields as scanFields. */
export function scanText(text: CharPtr | 0, format: string): { count: number, values: any[] } {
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
// Exact. The original returns the double as a register pair, which crtLoadDouble then loads; here it is one JS
// number.
/** CRT software conversion of an unsigned 32-bit integer to double. */
export function crtUint32ToDouble(value: number): number {
    return value >>> 0;
}

// Original: sub_469ecf at 0x469ecf
// x is the JS double produced by crtUint32ToDouble (the original passes it in a register pair). Returns ST0 as an X87.
/** CRT helper loading a double onto the x87 stack as an X87 value. */
export function crtLoadDouble(x: number): X87 {
    return fromDouble(x);
}

// Original: sub_46c68a at 0x46c68a
//   sign bit set -> 0 (raise invalid); +-0 -> 0; +inf/NaN -> the low dword unchanged; |x| < 1 -> 0;
//   x < 2^32 -> trunc(x); x >= 2^32 -> invalid, returns the low dword shifted left by 11 (the mantissa
//   alignment step).
/** CRT software truncation of a double (given as two dwords) to uint32. */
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
// The ST0 operand is passed as an X87 value. Rounds toward zero. NaN / inf / out of range -> 0x80000000
// (integer indefinite).
/** CRT _ftol: truncates ST0 to int32 (0x80000000 when invalid). */
export function crtFtol(x87Value: X87): number {
    return x87Value.toInt32Trunc();
}

// Original: sub_469eda at 0x469eda
// The ST0 operand is passed as an X87 value. Rounds toward zero, then zero-extends the word.
// Out of [-32768,32767] / NaN / inf -> 0x8000.
/** CRT helper truncating ST0 to a 16-bit word (0x8000 when invalid). */
export function crtFtoUint16(x87Value: X87): number {
    return x87Value.toUint16Trunc();
}

// Original: sub_46ba5c at 0x46ba5c
// Returns ST0 as an X87.
/** CRT floor: rounds a double (given as two dwords) down, returning an X87 value. */
export function crtFloor(lowDword: number, highDword: number): X87 {
    // rounding control = down
    return floorDown(fromDouble(crtBitsDbl(lowDword, highDword)));
}
/** crtFloor of a double, split into its two dwords here (the original passes the stored qword). */
export function crtFloorOf(x: number): X87 {
    const [lo, hi] = crtDblBits(x);
    return crtFloor(lo, hi);
}

// double classification sub_46c5c9: 0 normal/denormal, 1 zero, 2 inf, 3 sNaN, 4 qNaN.
function crtFpClass(x: number): number {
    const [lo, hi] = crtDblBits(x);
    if ((hi & 0x7fffffff) === 0 && lo === 0) return 1;
    if ((hi & 0x7ff00000) !== 0x7ff00000) return 0;
    if (hi & 0x80000) return 4;
    return (((hi & 0x7ffff) | lo) !== 0) ? 3 : 2;
}

// sub_469f58: y is an odd integer — y == truncf((float)y) and |fmod(t, 2)| == 1.
function crtIsOddInt(y: number): number {
    const f = toFloat32(fromDouble(y));                       // fld qword y
    // sub_46babc(f): rint with RC = chop (0x46bac4 push 0xc00), fstp dword, fld dword (0x46bad7..0x46bae4).
    // The chopped value of a binary32 is itself a binary32, so both roundings are exact.
    const T = fromDouble(Math.trunc(f));
    const t = toDouble(T);
    if (!x87Eq(fromDouble(y), T)) return 0;                   // fld qword y; jne / jp -> 0
    // sub_46baec(t, 2.0) = fmod (0x46bd60), ported as the exact JS %.
    const r = fromDouble(t % 2);
    return x87Eq(fromInt32(1), abs(r)) ? 1 : 0;               // jp -> 0; 0x469fac: je -> 1
}

function crtPowError(addr: number): never {
    // crt-internal _matherr / error-result paths (sub_46d9bc, sub_46da2c, sub_46ba70); never
    // reached by the game, which always passes y = 2.0 and finite x.
    throw new Error('unported pow error path 0x' + addr.toString(16));
}

// Original: sub_469fd4 at 0x469fd4
// pow(x, y), x/y are doubles. Dispatch table 0x49f39c[class(y)+5*class(x)].
// Returns ST0 as an X87 80-bit value so callers keep the 80-bit add/fsqrt of the original.
/** CRT pow: base raised to exponent with x87 special-case dispatch; returns X87. */
export function pow(x: number, exponent: number): X87 {
    const classX = crtFpClass(x), cy = crtFpClass(exponent);
    // ftst of a qword operand + fnstsw/sahf: ja = (sw & 0x4100) === 0, jbe = !ja, jp = (sw & 0x400) !== 0.
    const tst = (v: number) => fcomSW(fromDouble(v), fromInt32(0));
    const ja = (sw: number) => (sw & (FPU_C3 | FPU_C0)) === 0;
    if (cy === 1) return fromInt32(1);                        // every row, y = +-0
    switch (classX) {
        case 0:
            if (cy === 0) {
                // fld qword y; jne / jp 0x46a023
                if (x87Eq(fromInt32(1), fromDouble(exponent))) return fromDouble(x);
                let sw = tst(x);                              // fld qword x
                if (ja(sw) || (sw & FPU_C2)) return crtPowCore(x, exponent, 0); // 0x46a030 / 0x46a032 -> 0x46a0aa (ebx = 0)
                // 0x46a034..0x46a055 (x == +-0) cannot be reached in class 0 (normal / denormal x).
                // fld qword y
                if (x87LtOrUnordered(fromDouble(exponent), fromDouble(-2147483648))) return crtPowError(0x46a0c8);
                // fld qword y; ja / jp 0x46a0c8
                sw = fcomSW(fromDouble(exponent), fromDouble(2147483647));
                if (ja(sw) || (sw & FPU_C2)) return crtPowError(0x46a0c8);
                const iy = crtFtol(fromDouble(exponent));         // fld qword y
                // fild dword iy; fld qword y; jne / jp 0x46a0c8
                if (!x87Eq(fromDouble(exponent), fromInt32(iy))) return crtPowError(0x46a0c8); // non-integral y with x < 0
                // 0x46a099..0x46a0a4: fld qword y
                const oddExp = crtFtol(fromDouble(exponent)) & 1;
                return crtPowCore(-x, exponent, oddExp);
            }
            if (cy === 2) {
                // fld qword x; jne / jp 0x46a140
                if (x87Eq(fromInt32(1), abs(fromDouble(x)))) return crtPowError(0x46a133);
                if (ja(tst(exponent))) {                             // ftst y
                    // fld qword x; jae / jp -> fldz
                    return x87Lt(fromInt32(1), abs(fromDouble(x))) ? fromDouble(Infinity) : fromInt32(0);
                }
                // fld qword x; jbe -> fldz
                return x87Gt(fromInt32(1), abs(fromDouble(x))) ? fromDouble(Infinity) : fromInt32(0);
            }
            if (cy === 3) return crtPowError(0x46a2f9);
            return fromDouble(exponent);
        case 1:
            if (cy === 0) {
                const odd = crtIsOddInt(exponent);
                if (ja(tst(exponent))) return odd ? fromDouble(x) : fromInt32(0); // ftst y
                return crtPowError(0x46a1b8);
            }
            if (cy === 2) return ja(tst(exponent)) ? fromInt32(0) : crtPowError(0x46a217);
            if (cy === 3) return crtPowError(0x46a2f9);
            return fromDouble(exponent);
        case 2:
            if (cy === 0) {
                const odd = crtIsOddInt(exponent);
                if (ja(tst(x))) return ja(tst(exponent)) ? fromDouble(Infinity) : fromInt32(0); // ftst x
                if (ja(tst(exponent))) return odd ? fromDouble(-Infinity) : fromDouble(Infinity);
                return fromInt32(0);
            }
            if (cy === 2) return ja(tst(exponent)) ? fromDouble(Infinity) : fromInt32(0);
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
// fyl2x; frndint (RC down, restored to nearest right after); fsub; fprem 0.5f; f2xm1; fld1+faddp;
// fmul tbyte sqrt2 if the quotient bit C1 is set; fscale; fchs if the sign flag byte is set.
/** CRT pow core computing 2^(y*log2 x) on the x87, optionally negated. */
function crtPowCore(baseMagnitude: number, exponent: number, negateResult: number): X87 {
    const t = fyl2x(fromDouble(exponent), fromDouble(baseMagnitude));
    const n = floorDown(t);
    const f = sub(t, n);
    const pr = fpremHalf(f);
    let s = add(exp2m1(pr.r), fromInt32(1));                  // f2xm1
    if (pr.q) s = mul(s, SQRT2);                              // tbyte 0x49fafe
    let res = scale2(s, n.toInt32Trunc());
    if (negateResult & 0xff) res = neg(res);
    return res;
}

// ===================================================================================
// Heap. operator new is `new X()` (see runtime/layouts.ts initLayout); delete / free are no-ops.
// malloc is used by the game only for raw byte buffers.
// ===================================================================================

// Original: sub_46af0c at 0x46af0c
// No-op.
/** CRT operator delete: no-op in the port. */
export function crtOperatorDelete(_block: unknown): void {
    return;
}

// Original: sub_46b5c0 at 0x46b5c0
// No-op.
/** CRT free: no-op in the port. */
export function free(_block: unknown): void {
    return;
}

// Original: sub_46b8e8 at 0x46b8e8
// (p, size, count, ctor, dtor): ctor(p[i]) for i = 0..count-1 (unsigned); returns p. ctor is a function (the
// original's code pointer) or 0; the dtor (for unwinding a failed construction) is not used.
// p is a JS Array (element i = p[i]) or an ElemPtr into one (element i = p.arr[p.i + i]).
/** CRT __vec_ctor: runs a constructor on each array element; returns the array. */
export function crtVecCtor<T extends unknown[] | ElemPtr | 0, E>(array: T, elemSize: number, count: number, ctor: ((elem: E) => unknown) | 0, _dtor: unknown): T {
    if (array !== 0 && ctor !== 0) {
        const [arr, base] = vecElems(array, elemSize, 'crtVecCtor');
        count = count >>> 0;
        for (let i = 0; i < count; i++) ctor(arr[base + i] as E);
    }
    return array;
}

// Helper (not in the original): resolves the __vec_ctor/__vec_dtor block pointer to [JS Array, first index].
// A JS Array is its own block (index 0); an ElemPtr addresses p.arr from p.i on, with the same stride.
function vecElems(p: unknown[] | ElemPtr, size: number, who: string): [unknown[], number] {
    if (p instanceof ElemPtr) {
        if (p.size !== size) throw new Error(who + ': ElemPtr stride ' + p.size + ' != element size ' + size);
        return [p.arr, p.i];
    }
    return [p, 0];
}

// Original: sub_46b7c4 at 0x46b7c4
// (p, size, count, dtor): dtor(p[i], 2) for i = count-1 .. 0. dtor is a function (the original's code pointer)
// or 0.
// p is a JS Array or an ElemPtr into one, as for crtVecCtor.
/** CRT __vec_dtor: runs a destructor on each array element in reverse order. */
export function crtVecDtor<E>(array: unknown[] | ElemPtr | 0, elemSize: number, count: number, dtor: ((elem: E, flags: number) => unknown) | 0): void {
    if (array !== 0 && dtor !== 0) {
        const [arr, base] = vecElems(array, elemSize, 'crtVecDtor');
        for (let i = (count >>> 0) - 1; i >= 0; i--) dtor(arr[base + i] as E, 2);
    }
}

// ===================================================================================
// time
// ===================================================================================

// Original: sub_46a388 at 0x46a388
// GetTickCount() - [0x4e469c]: G.crtClockBase is the tick at CRT startup, stored by initClockBase (host/winmain.ts).
/** CRT clock: milliseconds elapsed since program start. */
export function clock(): number {
    return (hostTickMs() - G.crtClockBase) | 0;
}

// Days per month (index 1..12) in a common and a leap year.
const MONTH_DAYS = [
    [0, 31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31],
    [0, 31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31],
];

// Original: sub_46bfbc at 0x46bfbc
// gmtime(&t): tPtr is a mem.ts ref to the time_t. Returns the per-thread struct tm record
// (CRT_tm layout, reused by every call) or NULL (0) for t < 0 or year < 70.
/** CRT gmtime: converts a time_t to the shared struct tm, or NULL if invalid. */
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
const CRT_TM = plainStruct<CrtTm>('CRT_tm', { tm_sec: 0, tm_min: 0, tm_hour: 0, tm_mday: 0, tm_mon: 0, tm_year: 0, tm_wday: 0, tm_yday: 0, tm_isdst: 0 });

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
// Low 64 bits of a * b. Returns [lo, hi].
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

// unsigned 64/64 divide core sub_46cb48 (quotient EDX:EAX, remainder ECX:EBX). Ported
// literally, including two CRT quirks: `jcxz` has a 0x67 prefix, so only CX (16 bits) selects
// the 32-bit-divisor path, and `cwd` (66 99) clears only DX, leaving EDX's upper 16 bits in the
// quotient register. Returns [quot.lo, quot.hi, rem.lo, rem.hi].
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
// The remainder has the sign of the dividend. Returns [quot.lo, quot.hi, rem.lo, rem.hi]: callers also read the
// remainder.
/** CRT __LDIV: signed 64-bit divide returning quotient and remainder dwords. */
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
// Stack probe: the compiler calls it at the entry of a function whose locals exceed a page, to touch the stack pages
// in order. JS has no stack to probe, so the port's version does nothing; the calls stay where the original makes
// them.
/** CRT __chkstk stack probe: no-op in the port. */
export function crtChkstk(): void {}

// Original: sub_46c310 at 0x46c310
// Sleep(seconds * 1000); the host Sleep busy-waits.
/** CRT sleep: blocks for the given number of seconds via Sleep. */
export function crtSleep(seconds: number): void {
    Sleep(Math.imul(seconds, 0x3e8));
}

// Original: sub_46c1c0 at 0x46c1c0
// LIFO stack 0x4e48d0..0x4e49cc: capacity word [0x4a048c] = 65 -> 64 entries; 0 ok, 1 full.
/** CRT atexit: registers an exit handler (max 64); 0 ok, 1 if full. */
export function atexit(fn: () => void): number {
    if (CRT_ATEXIT.length >= 64) return 1;                    // limit <= ptr
    CRT_ATEXIT.push(fn);
    return 0;
}
const CRT_ATEXIT: (() => void)[] = [];

// Original: sub_46ca50 at 0x46ca50
// Runs the atexit functions LIFO, then ExitProcess(code). (The original also closed all streams; the game keeps
// no file open for writing.) ExitProcess never returns, so the host is stopped with a HostExit.
/** CRT exit: runs atexit handlers, then exits the process. */
export function crtExit(exitCode: number): never {
    while (CRT_ATEXIT.length > 0) (CRT_ATEXIT.pop() as () => void)();
    throw new HostExit(exitCode, 'Capone exit (crtExit: ExitProcess)');
}

// abort (0x46eae0): the default SIGABRT action writes "abnormal program termination" to stderr (here the
// browser console) and exits with code 1 (no atexit handlers).
function crtAbort(): never {
    console.error("\nabnormal program termination\n");
    throw new HostExit(1, 'Capone abort (0x46eae0: abnormal program termination)');
}

// Original: sub_46afe8 at 0x46afe8
// Prints "Assertion failure: '<expr>' on line <line> in file '<file>'" to stderr (here the browser console), then
// aborts.
/** CRT __assert: prints an assertion failure to stderr, then aborts. */
export function crtAssert(expr: CText | 0, file: CText | 0, line: number): never {
    console.error(format("Assertion failure: '%s' on line %u in file '%s'", expr, line, file));
    crtAbort();                                               // abort 0x46eae0 (throws HostExit)
}

// Original: sub_46cc10 at 0x46cc10
// Not ported: all five game callers are network thread starters.
/** CRT _beginthread: network play is not ported; always throws. */
export function crtBeginThread(_startAddress: unknown, _stackSize: unknown, _argList: unknown): never {
    throw new Error('crtBeginThread (_beginthread): network threads are not ported (single-threaded host)');
}

// Original: sub_46cd58 at 0x46cd58
// Not ported: noreturn; only network threads call it.
/** CRT _endthread: network play is not ported; always throws. */
export function crtEndThread(): never {
    throw new Error('crtEndThread (_endthread): network threads are not ported (single-threaded host)');
}
