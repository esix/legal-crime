// Host CRT shims for Capone.EXE — Symantec C++ 7.x runtime (docs/specs/crt-library.md).
//
// One `export function sub_X` per crt-library.json entry of kind "crt" (the 55 library
// functions the game calls, including the out-of-line feof sub_404b90), plus the pow core
// sub_46dd95. Every shim is a literal port of the library code in docs/disasm/capone_text.dis;
// the internal library routines each shim depends on (_doprnt, _doscan, the float hooks,
// strtod, _filbuf/_flsbuf, the low-level fd layer, ...) are ported as module-local helpers that
// cite their address. Parameter lists follow docs/specs/structs/_abi.json (§7a); the few places
// where _abi.json cannot express the data flow (x87 ST0 operands, the EDX:EAX double pair of
// 0x46c675/0x469ecf) are marked "ABI note".
//
// Runtime helpers (imports generated later by tools/gen_glue.py — never hand-written here):
//   image.js   ro_u8 ro_i8 ro_u32 ro_f64
//   globals.js G
//   hosttime.js hostTickMs
//   x87.js     X87 fromDouble fromInt32 toDouble toFloat32 add sub mul neg abs fcomSW fyl2x floorDown
//              fpremHalf exp2m1 scale2 SQRT2 (every ST value is an X87, _conventions.md §12a)
//   fnreg.js   callAddr
//   mem.js     ElemPtr FieldPtr (interior pointers, _conventions.md §12b), cbyte csbyte (char* reads)
//   layouts.js LAYOUT_FIELDS LAYOUT_SIZE (struct operands of the block shims, §12b), zeroInit (CRT_tm)
//   hostexit.js HostExit (exit / abort / __assert, §12e)
//
// Decisions in force: X2 (callers zeroInit after operator new), X7 (delete/free are no-ops),
// X8 (unbounded copies ported literally). Network threads are deferred (_beginthread/_endthread).
// Library state (FILE table, fd table, atexit stack, malloc bins) is owned by these shims
// (crt-library.md §5) and lives in this module, not in G — except the rand seed 0x49f424,
// which game-visible ctype reads alias (§3.7) and which _globals.md lists as G.data_49f424.
// ===================================================================================
// Byte operands. A char[] / raw buffer is a typed array (decision "Strings", §11); a pointer
// into the original image is its VA as a number (read-only, ro_u8). Any typed array is
// accessed through a Uint8Array view of its bytes, so memset/memmove of Int16Array/Int32Array
// buffers move bytes, exactly as the original does.
// ===================================================================================
// <imports>
import { callAddr } from "../runtime/fnreg.js";
import { G } from "../runtime/globals.js";
import { HostExit } from "../runtime/hostexit.ts";
import { hostTickMs } from "../runtime/hosttime.js";
import { ro_f64, ro_i8, ro_u8 } from "../runtime/image.js";
import { LAYOUT_FIELDS, LAYOUT_SIZE, slotKey, zeroInit } from "../runtime/layouts.js";
import { ElemPtr, FieldPtr, cbyte, csbyte } from "../runtime/mem.js";
import { Sleep } from "../runtime/win32.js";
import { SQRT2, abs, add, exp2m1, fcomSW, floorDown, fpremHalf, fromDouble, fromInt32, fyl2x, mul, neg, scale2, sub, toDouble, toFloat32 } from "../runtime/x87.js";
// </imports>

function crtB(p) {
    const v = crtView(p);
    if (typeof v === 'number') return v;                                   // image VA
    if (v instanceof Uint8Array) return v;
    return new Uint8Array(v.buffer, v.byteOffset, v.byteLength);
}
// char* operand -> image VA (number) or a typed array starting at the pointed-to byte. A FieldPtr /
// struct object (§12b) resolves to the char[] (or other scalar-array) member it points into.
function crtView(p) {
    if (typeof p === 'number') return p;                                   // image VA
    if (ArrayBuffer.isView(p)) return p;
    if (p instanceof FieldPtr) return crtStructView(p.obj, crtLayout(p.obj), p.off);
    if (crtIsStruct(p)) return crtStructView(p, crtLayout(p), 0);
    throw new Error('crt: operand is not a byte buffer or image address');
}

// ===================================================================================
// Struct / element operands of the block shims (_conventions.md §12b). A struct object carries
// its class in the non-enumerable __cls (zeroInit); LAYOUT_FIELDS gives its fields by byte offset.
// A block range [off, off+n) is copied/zeroed field by field; a field only partly inside the range
// has no byte image in JS and throws (UNVERIFIED). An ElemPtr range must hold whole elements.
// Struct / ElemPtr <-> byte buffer copies (de)serialize the fields (crtSerialize / crtDeserialize below).
// ===================================================================================

function crtIsStruct(p) {
    return typeof p === 'object' && !Array.isArray(p) && !ArrayBuffer.isView(p) &&       // NULL is 0 (§4), never an object
        !(p instanceof ElemPtr) && !(p instanceof FieldPtr);
}
function crtLayout(obj) {
    const f = LAYOUT_FIELDS[obj.__cls];
    if (!f) throw new Error('crt: struct operand has no zeroInit layout (__cls ' + obj.__cls + ')');
    return f;
}
// byte view of the typed array `arr` starting at byte offset `rel` (keeps the element type when aligned)
function crtTypedAt(arr, rel) {
    const bpe = arr.BYTES_PER_ELEMENT;
    if (rel % bpe === 0) return arr.subarray(rel / bpe);
    return new Uint8Array(arr.buffer, arr.byteOffset + rel, arr.byteLength - rel);
}
// pseudo-field list for the elements of a JS Array member (element k = field at k*width, key k)
function crtElemField(f, k) {
    const e = f.elem;
    return { off: Math.imul(k, e.width), key: k, width: e.width, type: e.type, count: e.count, elem: e.elem, nested: e.nested };
}
// char* into a struct at byte `off`: descend to the scalar-array member that contains it.
function crtStructView(obj, fields, off) {
    for (;;) {
        let f = 0;
        for (const g of fields) if (g.off <= off && off < g.off + g.width) { f = g; break; }
        if (!f) throw new Error('crt: char* into struct ' + obj.__cls + ' +0x' + off.toString(16) + ' hits no layout field');
        const rel = off - f.off;
        if (f.type === 'struct') { obj = obj[slotKey(obj, f.key)]; fields = LAYOUT_FIELDS[f.nested]; off = rel; continue; }
        if (f.type !== 'array') throw new Error('crt: char* into scalar field ' + f.key + ' (UNVERIFIED: no byte image)');
        const arr = obj[slotKey(obj, f.key)];
        if (ArrayBuffer.isView(arr)) return crtTypedAt(arr, rel);
        const k = Math.floor(rel / f.elem.width);
        if (f.elem.type === 'ptr') throw new Error('crt: char* into a pointer array ' + f.key + ' (UNVERIFIED)');
        obj = arr; fields = [crtElemField(f, k)]; off = rel;
    }
}

// Block operand for a range of n bytes: { k: 'bytes', b } | { k: 'struct', obj, fields, off } |
// { k: 'elems', arr, i, size, elem? } (elem = the layout element descriptor when known).
function crtBlock(p, n) {
    if (typeof p === 'number') return { k: 'bytes', b: p };
    if (ArrayBuffer.isView(p)) return { k: 'bytes', b: crtB(p) };
    if (p instanceof ElemPtr) return { k: 'elems', arr: p.arr, i: p.i, size: p.size, elem: 0 };
    if (Array.isArray(p)) throw new Error('crt: a bare JS Array as a block operand; pass elemPtr(arr, i, size) (§12b)');
    if (p instanceof FieldPtr) return crtDescend(p.obj, crtLayout(p.obj), p.off, n);
    if (crtIsStruct(p)) return crtDescend(p, crtLayout(p), 0, n);
    throw new Error('crt: block operand is not a buffer, struct, ElemPtr or FieldPtr');
}
// Narrow a struct range to the innermost member that contains all of it.
function crtDescend(obj, fields, off, n) {
    for (;;) {
        let f = 0;
        for (const g of fields) if (g.off <= off && off + n <= g.off + g.width) { f = g; break; }
        if (!f || (f.type !== 'struct' && f.type !== 'array')) return { k: 'struct', obj, fields, off };
        const rel = off - f.off;
        if (f.type === 'struct') { obj = obj[slotKey(obj, f.key)]; fields = LAYOUT_FIELDS[f.nested]; off = rel; continue; }
        const arr = obj[slotKey(obj, f.key)];
        if (ArrayBuffer.isView(arr)) {
            return { k: 'bytes', b: new Uint8Array(arr.buffer, arr.byteOffset + rel, arr.byteLength - rel) };
        }
        const ew = f.elem.width;
        if (rel % ew === 0 && n % ew === 0 && n !== 0) return { k: 'elems', arr, i: rel / ew, size: ew, elem: f.elem };
        const k = Math.floor(rel / ew);
        if (rel - Math.imul(k, ew) + n > ew) {
            throw new Error('crt: UNVERIFIED partial field: range +0x' + off.toString(16) + '/' + n + ' covers part of an element of ' + f.key);
        }
        obj = arr; fields = [crtElemField(f, k)]; off = rel;
    }
}
// Fields of a struct block whose offsets fall in [off, off+n); a field cut by either end throws.
function crtFieldsIn(X, n) {
    const out = [];
    for (const f of X.fields) {
        const end = f.off + f.width;
        if (f.off < X.off && end > X.off) {
            throw new Error('UNVERIFIED partial field ' + f.key + ' of ' + X.obj.__cls + ' (range starts inside it at +0x' + X.off.toString(16) + ')');
        }
        if (f.off >= X.off && f.off < X.off + n) {
            if (end > X.off + n) {
                throw new Error('UNVERIFIED partial field ' + f.key + ' of ' + X.obj.__cls + ' (range ends inside it at +0x' + (X.off + n).toString(16) + ')');
            }
            out.push(f);
        }
    }
    return out;
}
const CRT_INT_TYPES = { 'i8': 1, 'u8': 1, 'i16': 1, 'u16': 1, 'i32': 1, 'u32': 1 };
// store an integer bit pattern into a scalar of type t (C truncation, §2)
function crtTrunc(t, v) {
    switch (t) {
        case 'i8': return (v << 24) >> 24;
        case 'u8': return v & 0xff;
        case 'i16': return (v << 16) >> 16;
        case 'u16': return v & 0xffff;
        case 'i32': return v | 0;
        case 'u32': return v >>> 0;
    }
    throw new Error('crtTrunc: ' + t);
}
// copy one member (layout descriptor df <- sf, same width) between holders
function crtCopyMember(dh, df, sh, sf) {
    if (df.width !== sf.width) throw new Error('UNVERIFIED memmove: member width mismatch ' + df.key + '/' + sf.key);
    if (df.key === 'vtable' || sf.key === 'vtable') {          // the vtable pointer is the object's class
        if (df.key !== sf.key) throw new Error('memmove: vtable copied to or from another member');
        Object.setPrototypeOf(dh, Object.getPrototypeOf(sh));
        return;
    }
    const st = sf.type, dt = df.type;
    if (st === 'struct' || dt === 'struct') {
        if (st !== dt) throw new Error('UNVERIFIED memmove: struct <-> non-struct member ' + df.key);
        crtStructCopy({ obj: dh[slotKey(dh, df.key)], fields: LAYOUT_FIELDS[df.nested], off: 0 },
                      { obj: sh[slotKey(sh, sf.key)], fields: LAYOUT_FIELDS[sf.nested], off: 0 }, df.width);
        return;
    }
    if (st === 'array' || dt === 'array') {
        if (st !== dt) throw new Error('UNVERIFIED memmove: array <-> non-array member ' + df.key);
        const da = dh[slotKey(dh, df.key)], sa = sh[slotKey(sh, sf.key)];
        if (ArrayBuffer.isView(da) && ArrayBuffer.isView(sa)) {          // scalar arrays: raw bytes
            new Uint8Array(da.buffer, da.byteOffset, da.byteLength)
                .set(new Uint8Array(sa.buffer, sa.byteOffset, da.byteLength));   // equal widths; set() is overlap-safe
            return;
        }
        if (df.elem.width !== sf.elem.width || df.count !== sf.count) {
            throw new Error('UNVERIFIED memmove: array members of different shape ' + df.key);
        }
        crtElemsCopy({ arr: da, i: 0, size: df.elem.width, elem: df.elem },
                     { arr: sa, i: 0, size: sf.elem.width, elem: sf.elem }, df.count);
        return;
    }
    const v = sh[slotKey(sh, sf.key)];
    if (st === dt) { dh[slotKey(dh, df.key)] = v; return; }
    // A reference held in a 4-byte member (a pointer in a field _layouts.json types i32/u32, or a ptr field) is
    // copied as is: memmove copies the pointer's 4 bytes unchanged, and crtTrunc would turn the object into 0 (§4).
    if (typeof v !== 'number' && df.width === 4 && (CRT_INT_TYPES[st] || st === 'ptr') && (CRT_INT_TYPES[dt] || dt === 'ptr')) {
        dh[slotKey(dh, df.key)] = v; return;
    }
    if (CRT_INT_TYPES[st] && CRT_INT_TYPES[dt]) { dh[slotKey(dh, df.key)] = crtTrunc(dt, v); return; }
    throw new Error('UNVERIFIED memmove: ' + st + ' -> ' + dt + ' member ' + df.key + ' (bit reinterpretation)');
}
// struct range copy (memmove semantics: backward when the ranges overlap inside one object)
function crtStructCopy(D, S, n) {
    const df = crtFieldsIn(D, n), sf = crtFieldsIn(S, n);
    const pairs = [];
    let j = 0;
    for (const f of sf) {
        const rel = f.off - S.off;
        if (j >= df.length || df[j].off - D.off !== rel) {
            throw new Error('UNVERIFIED memmove: no destination field at +0x' + (D.off + rel).toString(16) + ' of ' + D.obj.__cls);
        }
        pairs.push([df[j], f]);
        j++;
    }
    if (j !== df.length) {
        throw new Error('UNVERIFIED memmove: destination field ' + df[j].key + ' of ' + D.obj.__cls + ' has no source field');
    }
    const backward = D.obj === S.obj && S.off < D.off && D.off < S.off + n;
    if (backward) { for (let k = pairs.length - 1; k >= 0; k--) crtCopyMember(D.obj, pairs[k][0], S.obj, pairs[k][1]); }
    else { for (const pr of pairs) crtCopyMember(D.obj, pr[0], S.obj, pr[1]); }
}
// Kind of element arr[j] of an ElemPtr block: 'struct' (embedded struct, copied field-wise),
// 'typed' (embedded scalar array), 'value' (scalar or pointer: copied by value / reference).
function crtElemKind(B, j) {
    // UNVERIFIED: the original would run past the end of the array here; JS has no adjacent memory.
    if (j < 0 || j >= B.arr.length) throw new Error('crt: ElemPtr range outside the array (index ' + j + ')');
    if (B.elem) {
        if (B.elem.type === 'struct') return 'struct';
        if (B.elem.type === 'array') return ArrayBuffer.isView(B.arr[j]) ? 'typed' : 'array';
        return 'value';
    }
    const v = B.arr[j];
    if (ArrayBuffer.isView(v)) return 'typed';
    if (typeof v === 'object' && !Array.isArray(v) && ('__cls' in v)) {
        // An embedded struct element has sizeof == stride; a pointer element is 4 bytes wide.
        const sz = LAYOUT_SIZE[v.__cls];
        // Layout names "<Owner>@0xNN[]" are generated only for inline (embedded) struct arrays (tools/gen_layouts.py),
        // so their elements are embedded structs whatever their size; nothing ever points at them by that class.
        if (v.__cls.indexOf('@') >= 0 && (sz === B.size || sz === 0)) return 'struct';
        if (sz === B.size && B.size !== 4) return 'struct';
        if (B.size === 4 && sz !== 4 && sz !== 0) return 'value';
        throw new Error('UNVERIFIED: ElemPtr element ' + v.__cls + ' (size ' + sz + ', stride ' + B.size + ') may be an embedded struct or a pointer');
    }
    if (typeof v === 'number') return 'value';
    // An object without __cls cannot be an embedded struct (those come from zeroInit, X2/§7b): a pointer.
    if (B.size === 4 && typeof v === 'object' && !Array.isArray(v)) return 'value';
    throw new Error('UNVERIFIED: ElemPtr element of unknown kind at index ' + j);
}
// A one-element ElemPtr block of an embedded struct is that struct (so it pairs with a FieldPtr /
// struct operand of the same layout).
function crtElemAsStruct(B, n) {
    if (B.k !== 'elems' || n !== B.size || crtElemKind(B, B.i) !== 'struct') return B;
    const obj = B.arr[B.i];
    return { k: 'struct', obj, fields: crtLayout(obj), off: 0 };
}
function crtElemsCopy(D, S, count) {
    const backward = D.arr === S.arr && S.i < D.i && D.i < S.i + count;
    const one = (k) => {
        const dj = D.i + k, sj = S.i + k;
        const kind = crtElemKind(S, sj);
        if (kind !== crtElemKind(D, dj)) throw new Error('UNVERIFIED memmove: element kinds differ at ' + dj);
        if (kind === 'value') { D.arr[dj] = S.arr[sj]; return; }
        if (kind === 'typed') {
            const da = D.arr[dj], sa = S.arr[sj];
            if (da.byteLength !== sa.byteLength) throw new Error('UNVERIFIED memmove: element arrays of different sizes at ' + dj);
            new Uint8Array(da.buffer, da.byteOffset, da.byteLength)
                .set(new Uint8Array(sa.buffer, sa.byteOffset, sa.byteLength));
            return;
        }
        if (kind === 'array') {
            crtElemsCopy({ arr: D.arr[dj], i: 0, size: D.elem.elem.width, elem: D.elem.elem },
                         { arr: S.arr[sj], i: 0, size: S.elem.elem.width, elem: S.elem.elem }, D.elem.count);
            return;
        }
        const dobj = D.arr[dj], sobj = S.arr[sj];
        crtStructCopy({ obj: dobj, fields: crtLayout(dobj), off: 0 }, { obj: sobj, fields: crtLayout(sobj), off: 0 }, D.size);
    };
    if (backward) { for (let k = count - 1; k >= 0; k--) one(k); }
    else { for (let k = 0; k < count; k++) one(k); }
}
// zero one member (memset(.., 0, ..) of a whole field)
function crtZeroMember(h, f) {
    if (f.key === 'vtable') { Object.setPrototypeOf(h, Object.prototype); return; }   // NULL vtable: no class
    if (f.type === 'struct') { crtStructZero({ obj: h[slotKey(h, f.key)], fields: LAYOUT_FIELDS[f.nested], off: 0 }, f.width); return; }
    if (f.type === 'array') {
        const a = h[slotKey(h, f.key)];
        if (ArrayBuffer.isView(a)) { a.fill(0); return; }
        crtElemsZero({ arr: a, i: 0, size: f.elem.width, elem: f.elem }, f.count);
        return;
    }
    h[slotKey(h, f.key)] = 0;                                             // scalar 0 / NULL pointer (decision X2)
}
function crtStructZero(X, n) {
    for (const f of crtFieldsIn(X, n)) crtZeroMember(X.obj, f);
}
function crtElemsZero(B, count) {
    for (let k = 0; k < count; k++) {
        const j = B.i + k;
        const kind = crtElemKind(B, j);
        if (kind === 'value') B.arr[j] = 0;
        else if (kind === 'typed') B.arr[j].fill(0);
        else if (kind === 'array') crtElemsZero({ arr: B.arr[j], i: 0, size: B.elem.elem.width, elem: B.elem.elem }, B.elem.count);
        else crtStructZero({ obj: B.arr[j], fields: crtLayout(B.arr[j]), off: 0 }, B.size);
    }
}

// ===================================================================================
// Struct <-> bytes (§12b). A copy between a struct / ElemPtr block and a byte buffer serializes
// (struct -> bytes) or deserializes (bytes -> struct) the layout fields in [off, off+n) at their
// byte offsets, little-endian, by layout width and type: integers as their 1/2/4 two's-complement
// bytes, f32 / f64 as IEEE binary32 / binary64 bytes, typed-array members byte for byte, nested
// structs and arrays recursively. Padding serializes as 0 and is skipped when deserializing.
// A pointer field has no byte image: NULL (0) <-> 4 zero bytes; anything else throws (UNVERIFIED).
// A field cut by either end of the range throws (crtFieldsIn); so does a range past the struct end.
// ===================================================================================
const CRT_SER_DV = new DataView(new ArrayBuffer(8));

// a struct range [off, off+n) must lie inside the struct (LAYOUT_SIZE; pseudo-field holders: their last field)
function crtCheckExtent(X, n) {
    let end = 0;
    for (const f of X.fields) if (f.off + f.width > end) end = f.off + f.width;
    const sz = LAYOUT_SIZE[X.obj.__cls];
    if (typeof sz === 'number' && sz > end) end = sz;
    // UNVERIFIED: the original would read/write the memory after the struct; JS has no adjacent memory.
    if (X.off + n > end) {
        throw new Error('UNVERIFIED: struct<->bytes copy +0x' + X.off.toString(16) + '/' + n + ' runs past the end of ' + X.obj.__cls + ' (size 0x' + end.toString(16) + ')');
    }
}
// scalar value v of layout type t, width w -> out[at .. at+w)
function crtSerScalar(out, at, t, w, v, what) {
    if (t === 'ptr') {
        if (v !== 0) throw new Error('UNVERIFIED: pointer field in struct<->bytes copy (' + what + ' is non-NULL)');
        return;                                                // NULL: 4 zero bytes (out is zero-filled)
    }
    if (typeof v !== 'number') {
        throw new Error('UNVERIFIED: pointer field in struct<->bytes copy (' + what + ', type ' + t + ', holds a reference)');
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
// in[at .. at+w) -> value of layout type t, width w
function crtDesScalar(src, at, t, w, what) {
    if (t === 'ptr') {
        for (let i = 0; i < w; i++) {
            if (src[at + i] !== 0) throw new Error('UNVERIFIED: pointer field in struct<->bytes copy (nonzero bytes into ' + what + ')');
        }
        return 0;                                              // NULL (§4)
    }
    if (t === 'f32' || t === 'f64') {
        for (let i = 0; i < w; i++) CRT_SER_DV.setUint8(i, src[at + i]);
        return (t === 'f32') ? CRT_SER_DV.getFloat32(0, true) : CRT_SER_DV.getFloat64(0, true);
    }
    if (!CRT_INT_TYPES[t]) throw new Error('UNVERIFIED: struct<->bytes copy into ' + what + ' of type ' + t + ' (signedness unknown)');
    let x = 0;
    for (let i = 0; i < w; i++) x |= src[at + i] << (i << 3);
    return crtTrunc(t, x);
}
// byte view of a typed-array member/element of byte width w
function crtTypedBytes(a, w, what) {
    if (a.byteLength !== w) throw new Error('crt: struct<->bytes: typed array ' + what + ' has ' + a.byteLength + ' bytes, layout width ' + w);
    return new Uint8Array(a.buffer, a.byteOffset, w);
}
// one layout member f of holder h <-> bytes at `at`
function crtSerMember(out, at, h, f) {
    if (f.type === 'struct') {
        const o = h[slotKey(h, f.key)];
        const X = { obj: o, fields: LAYOUT_FIELDS[f.nested], off: 0 };
        for (const g of crtFieldsIn(X, f.width)) crtSerMember(out, at + g.off, o, g);
        return;
    }
    if (f.type === 'array') {
        const a = h[slotKey(h, f.key)];
        if (ArrayBuffer.isView(a)) { out.set(crtTypedBytes(a, f.width, f.key), at); return; }
        for (let k = 0; k < f.count; k++) crtSerMember(out, at + Math.imul(k, f.elem.width), a, crtElemField(f, k));
        return;
    }
    crtSerScalar(out, at, f.type, f.width, h[slotKey(h, f.key)], f.key);
}
function crtDesMember(src, at, h, f) {
    if (f.type === 'struct') {
        const o = h[slotKey(h, f.key)];
        const X = { obj: o, fields: LAYOUT_FIELDS[f.nested], off: 0 };
        for (const g of crtFieldsIn(X, f.width)) crtDesMember(src, at + g.off, o, g);
        return;
    }
    if (f.type === 'array') {
        const a = h[slotKey(h, f.key)];
        if (ArrayBuffer.isView(a)) { crtTypedBytes(a, f.width, f.key).set(src.subarray(at, at + f.width)); return; }
        for (let k = 0; k < f.count; k++) crtDesMember(src, at + Math.imul(k, f.elem.width), a, crtElemField(f, k));
        return;
    }
    h[slotKey(h, f.key)] = crtDesScalar(src, at, f.type, f.width, f.key);
}
// pseudo-field for element j of an ElemPtr block whose element descriptor is known
function crtElemPseudo(B, j) {
    const e = B.elem;
    return { off: 0, key: j, width: B.size, type: e.type, count: e.count, elem: e.elem, nested: e.nested };
}
// element j of an ElemPtr block <-> bytes at `at`
function crtSerElem(out, at, B, j) {
    const kind = crtElemKind(B, j);
    if (B.elem) { crtSerMember(out, at, B.arr, crtElemPseudo(B, j)); return; }
    if (kind === 'typed') { out.set(crtTypedBytes(B.arr[j], B.size, 'element ' + j), at); return; }
    if (kind === 'struct') {
        const o = B.arr[j];
        for (const g of crtFieldsIn({ obj: o, fields: crtLayout(o), off: 0 }, B.size)) crtSerMember(out, at + g.off, o, g);
        return;
    }
    // 'value' with no element descriptor: 0 is 0 / NULL at any width; anything else has an unknown type.
    if (B.arr[j] !== 0) throw new Error('UNVERIFIED: struct<->bytes copy of ElemPtr element ' + j + ' of unknown type (int or pointer)');
}
function crtDesElem(src, at, B, j) {
    const kind = crtElemKind(B, j);
    if (B.elem) { crtDesMember(src, at, B.arr, crtElemPseudo(B, j)); return; }
    if (kind === 'typed') { crtTypedBytes(B.arr[j], B.size, 'element ' + j).set(src.subarray(at, at + B.size)); return; }
    if (kind === 'struct') {
        const o = B.arr[j];
        for (const g of crtFieldsIn({ obj: o, fields: crtLayout(o), off: 0 }, B.size)) crtDesMember(src, at + g.off, o, g);
        return;
    }
    for (let i = 0; i < B.size; i++) {
        if (src[at + i] !== 0) throw new Error('UNVERIFIED: struct<->bytes copy into ElemPtr element ' + j + ' of unknown type (int or pointer)');
    }
    B.arr[j] = 0;
}
function crtElemsWhole(B, n) {
    if (n % B.size !== 0) throw new Error('UNVERIFIED: struct<->bytes copy of ' + n + ' bytes covers part of an ElemPtr element (stride ' + B.size + ')');
    return n / B.size;
}
// struct / ElemPtr block -> its n-byte image (a fresh Uint8Array)
function crtSerialize(B, n) {
    const out = new Uint8Array(n);
    if (B.k === 'struct') {
        crtCheckExtent(B, n);
        for (const f of crtFieldsIn(B, n)) crtSerMember(out, f.off - B.off, B.obj, f);
    } else {
        const count = crtElemsWhole(B, n);
        for (let k = 0; k < count; k++) crtSerElem(out, Math.imul(k, B.size), B, B.i + k);
    }
    return out;
}
// n bytes of src -> struct / ElemPtr block
function crtDeserialize(B, src, n) {
    if (B.k === 'struct') {
        crtCheckExtent(B, n);
        for (const f of crtFieldsIn(B, n)) crtDesMember(src, f.off - B.off, B.obj, f);
    } else {
        const count = crtElemsWhole(B, n);
        for (let k = 0; k < count; k++) crtDesElem(src, Math.imul(k, B.size), B, B.i + k);
    }
}
// n bytes of a byte operand (typed-array view, or image VA read with ro_u8 through cbyte) -> snapshot
function crtLoadBytes(b, n) {
    const t = new Uint8Array(n);
    for (let i = 0; i < n; i++) t[i] = cbyte(b, i);
    return t;
}
// fread / fwrite buffer that is a struct / FieldPtr / ElemPtr whose n-byte range is not a byte view: its block, else 0
function crtStructBuf(p, n) {
    if (n === 0 || typeof p === 'number' || ArrayBuffer.isView(p)) return 0;
    if (!(p instanceof ElemPtr) && !(p instanceof FieldPtr) && !crtIsStruct(p)) return 0;
    const B = crtElemAsStruct(crtBlock(p, n), n);
    return (B.k === 'bytes') ? 0 : B;
}
// store the first n bytes of src into operand p (byte view, or struct / ElemPtr block re-resolved for n)
function crtStoreBytes(p, src, n) {
    if (n === 0) return;
    const B = crtElemAsStruct(crtBlock(p, n), n);
    if (B.k !== 'bytes') { crtDeserialize(B, src, n); return; }
    for (let i = 0; i < n; i++) crtWr(B.b, i, src[i]);
}
function crtWr(b, i, v) {
    if (typeof b === 'number') throw new Error('crt: write to read-only image VA 0x' + (b >>> 0).toString(16));
    // UNVERIFIED: decision X8 — the original can overflow the destination here.
    if (i < 0 || i >= b.length) throw new Error('crt: write past the end of a buffer (index ' + i + ')');
    b[i] = v & 0xff;
}
// String-write sink for the unbounded CRT string writers (strcpy, strcat, strncpy, sprintf) — decision X8 update
// (_conventions.md §12h, 2026-10-18): when the original writes past the end of the destination it silently
// overwrites adjacent memory and the game continues (e.g. 0x43c4c5 strcpy of a long SUCCESSTEXT into a char[0x100]
// message-log field). JS has no adjacent memory, so the bytes that fit are stored, the rest is dropped, the last byte
// of the destination is set to NUL so later readers stop inside it, and a console warning names the writer.
// UNVERIFIED: the overwritten neighbouring memory (later fields of the same object / the next heap block) is not
// reproduced, and readers that in the original ran past the field see the truncated text.
const crtWarned = new Set();
function crtStrSink(b, who) {
    if (typeof b === 'number') throw new Error('crt: write to read-only image VA 0x' + (b >>> 0).toString(16));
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
                console.warn('UNVERIFIED (X8): ' + who + ' overflowed a ' + b.length + '-byte buffer; truncated');
            }
        },
    };
}
function crtStrlenB(b) {                          // byte length up to the NUL (sub_469274 semantics)
    let n = 0;
    while (cbyte(b, n) !== 0) n++;
    return n;
}
function crtJsName(p) {                           // file name bytes -> JS string (1 char per byte)
    const b = crtB(p);
    let s = '';
    for (let i = 0; ; i++) { const c = cbyte(b, i); if (c === 0) break; s += String.fromCharCode(c); }
    return s;
}

// ctype table _ctype+1 = 0x49f45d (crt-library.md §3.7), indexed by an int c in [-128, 255].
// Indexing with a signed char reads 0x49f3dd..0x49f45c; bytes 0x49f424..0x49f427 there are the
// live rand seed (G.data_49f424), the only mutable bytes in that range (_globals.md).
function crtCtype(c) {
    const va = (0x49f45d + c) | 0;
    if (va >= 0x49f424 && va < 0x49f428) return (G.data_49f424 >>> ((va - 0x49f424) * 8)) & 0xff;
    return ro_u8(va);
}

// ===================================================================================
// char / string (§3.1)
// ===================================================================================

// Port of sub_469138 — CRT toupper (crt-library.md §3.1); disasm 0x469138
/** CRT toupper: maps ASCII a-z to A-Z, other values unchanged. */
export function toupper(c) {
    c = c | 0;
    return (c >= 0x61 && c <= 0x7a) ? (c - 0x20) : c;      // 0x46913c..0x469149 (signed jl/jg)
}

// Port of sub_469150 — CRT tolower (crt-library.md §3.1); disasm 0x469150
/** CRT tolower: maps ASCII A-Z to a-z, other values unchanged. */
export function tolower(c) {
    c = c | 0;
    return (c >= 0x41 && c <= 0x5a) ? (c + 0x20) : c;      // 0x469154..0x469161
}

// Port of sub_469170 — CRT strncpy (crt-library.md §3.1); disasm 0x469170
// copy = min(n, strlen(src)+1) (unsigned, 0x469188 ja), then zero-fill the rest of n; returns dst.
/** CRT strncpy: copies up to count bytes of src, zero-filling the rest; returns dst. */
export function strncpy(dst, src, n) {
    const d = crtB(dst), s = crtB(src);
    n = n >>> 0;
    const lenp1 = crtStrlenB(s) + 1;                          // repne scasb; not ecx
    const copy = (n > lenp1) ? lenp1 : n;                     // 0x469188: cmp edx,ecx; ja
    const w = crtStrSink(d, 'strncpy');
    let i = 0;
    for (; i < copy; i++) w.put(i, cbyte(s, i));              // rep movsd / movsb
    for (; i < n; i++) w.put(i, 0);                           // rep stosd / stosb (edx - ecx bytes)
    w.end();
    return dst;                                               // 0x4691b7: eax = ebx (dst)
}

// Port of sub_4691c0 — CRT strcmp (crt-library.md §3.1); disasm 0x4691c0
// Unsigned byte compare (cmp al,bl); result is exactly -1/0/+1 (sbb eax,eax; or eax,1).
/** CRT strcmp: unsigned byte compare returning exactly -1, 0 or +1. */
export function strcmp(a, b) {
    const x = crtB(a), y = crtB(b);
    for (let i = 0; ; i++) {
        const ca = cbyte(x, i), cb = cbyte(y, i);
        if (ca !== cb) return (ca < cb) ? -1 : 1;             // 0x469209..0x46920c
        if (ca === 0) return 0;                               // 0x469205
    }
}

// Port of sub_469210 — CRT strcpy (crt-library.md §3.1); disasm 0x469210
/** CRT strcpy: copies the NUL-terminated src into dst; returns dst. */
export function strcpy(dst, src) {
    const d = crtB(dst), s = crtB(src);
    const w = crtStrSink(d, 'strcpy');
    for (let i = 0; ; i++) { const c = cbyte(s, i); w.put(i, c); if (c === 0) break; }
    w.end();
    return dst;                                               // 0x46923e: eax = [esp+4]
}

// Port of sub_469274 — CRT strlen (crt-library.md §3.1); disasm 0x469274
/** CRT strlen: length of a NUL-terminated string. */
export function strlen(s) {
    return crtStrlenB(crtB(s));
}

// Port of sub_469380 — CRT memmove / memcpy (crt-library.md §3.1); disasm 0x469380
// Overlap-safe: copies backward when src < dst < src+n (0x4693a3..0x4693ab); returns dst.
// Operands (§12b): byte buffers / image VAs are copied byte by byte as below; struct objects and
// FieldPtrs copy the layout fields in [off, off+n) (recursing into nested structs and arrays);
// ElemPtrs copy n/size whole elements (struct elements field-wise into the existing destination
// objects). A struct / ElemPtr block <-> byte buffer copy (de)serializes the fields in the range
// little-endian by layout width and type (crtSerialize / crtDeserialize, §12b); the source is
// snapshotted first, so aliasing between the two operands keeps memmove semantics. A struct <-> ElemPtr
// copy of different kinds throws (UNVERIFIED).
/** CRT memmove/memcpy: overlap-safe copy of count bytes (struct-aware); returns dst. */
export function memmove(dst, src, n) {
    n = n >>> 0;
    if (n === 0) return dst;                                  // 0x46938a: test ecx,ecx; je
    const D = crtElemAsStruct(crtBlock(dst, n), n), S = crtElemAsStruct(crtBlock(src, n), n);
    if (D.k !== 'bytes' || S.k !== 'bytes') {
        if (D.k !== S.k && S.k === 'bytes') { crtDeserialize(D, crtLoadBytes(S.b, n), n); return dst; }   // bytes -> struct
        if (D.k !== S.k && D.k === 'bytes') {                                                              // struct -> bytes
            const t = crtSerialize(S, n);
            for (let i = 0; i < n; i++) crtWr(D.b, i, t[i]);
            return dst;
        }
        if (D.k !== S.k) throw new Error('UNVERIFIED sub_469380: memmove between a ' + S.k + ' and a ' + D.k + ' operand');
        if (D.k === 'struct') { crtStructCopy(D, S, n); return dst; }
        if (D.size !== S.size || n % D.size !== 0) {
            throw new Error('UNVERIFIED sub_469380: ElemPtr memmove of ' + n + ' bytes with strides ' + D.size + '/' + S.size);
        }
        if (D.arr === S.arr && D.i === S.i) return dst;       // 0x469398: cmp esi,edi; je
        crtElemsCopy(D, S, n / D.size);
        return dst;
    }
    const d = D.b, s = S.b;
    let backward = false;
    if (typeof d !== 'number' && typeof s !== 'number' && d.buffer === s.buffer) {
        const da = d.byteOffset, sa = s.byteOffset;
        if (da === sa) return dst;                            // 0x469398: cmp esi,edi; je
        if (sa < da && da < sa + n) backward = true;          // 0x4693a3: ja; 0x4693a9: cmp edx,edi; ja
    }
    if (backward) { for (let i = n - 1; i >= 0; i--) crtWr(d, i, cbyte(s, i)); }
    else { for (let i = 0; i < n; i++) crtWr(d, i, cbyte(s, i)); }
    return dst;                                               // 0x469445: eax = [esp+0xc] (dst)
}

// Port of sub_46b37c — CRT memset (crt-library.md §3.1); disasm 0x46b37c
// Struct / FieldPtr / ElemPtr operands (§12b): only c == 0 is expressible (fields set to 0 / NULL,
// recursing into nested structs and arrays); a nonzero fill of a struct throws (UNVERIFIED).
/** CRT memset: fills count bytes of dst with a byte value (structs: zero only); returns dst. */
export function memset(dst, c, n) {
    n = n >>> 0;
    const v = c & 0xff;                                       // 0x46b37e: mov al, byte [esp+8]
    if (n === 0) return dst;                                  // rep stosd/stosb with ecx = 0: nothing stored
    const D = crtBlock(dst, n);
    if (D.k !== 'bytes') {
        if (v !== 0) throw new Error('UNVERIFIED sub_46b37c: memset of a ' + D.k + ' operand with nonzero byte 0x' + v.toString(16));
        if (D.k === 'struct') { crtStructZero(D, n); return dst; }
        if (n % D.size !== 0) throw new Error('UNVERIFIED sub_46b37c: ElemPtr memset of ' + n + ' bytes with stride ' + D.size);
        crtElemsZero(D, n / D.size);
        return dst;
    }
    const d = D.b;
    for (let i = 0; i < n; i++) crtWr(d, i, v);
    return dst;                                               // 0x46b3bc: eax = [esp+8] = dst
}

// Port of sub_46bf80 — CRT strcat (crt-library.md §3.1); disasm 0x46bf80
/** CRT strcat: appends src to the end of dst; returns dst. */
export function strcat(dst, src) {
    const d = crtB(dst), s = crtB(src);
    const len = crtStrlenB(s) + 1;                            // 0x46bf8f: strlen(src)+1 (incl. NUL)
    const at = crtStrlenB(d);                                 // 0x46bfa1: end of dst
    const w = crtStrSink(d, 'strcat');
    for (let i = 0; i < len; i++) w.put(at + i, cbyte(s, i)); // rep movsd / movsb
    w.end();
    return dst;                                               // 0x46bfb4: eax = ebx (dst)
}

// Port of sub_46c208 — CRT strstr (crt-library.md §3.1); disasm 0x46c208
// Boyer-Moore-Horspool (skip table 0x470ae0) — always finds the leftmost occurrence, which is
// what the loop below returns. Empty needle -> haystack (0x46c235); not found -> NULL (0).
// A match inside a typed array is returned as a subarray view; inside the image, as VA+i.
/** CRT strstr: leftmost occurrence of needle in haystack, or NULL (0). */
export function strstr(haystack, needle) {
    const hv = crtView(haystack);
    const h = crtB(haystack), nb = crtB(needle);
    const nlen = crtStrlenB(nb);
    const hlen = crtStrlenB(h);
    if (nlen === 0) return haystack;                               // 0x46c235
    if (nlen > hlen) return 0;                                // 0x46c255: ja -> NULL
    for (let i = 0; i + nlen <= hlen; i++) {
        let j = 0;
        while (j < nlen && cbyte(h, i + j) === cbyte(nb, j)) j++;
        if (j === nlen) return (typeof hv === 'number') ? ((hv + i) | 0) : crtTypedAt(hv, i);
    }
    return 0;
}

// Port of sub_46c9dc — CRT atoi (crt-library.md §3.1); disasm 0x46c9dc
/** CRT atoi: parses an optionally signed decimal int after leading whitespace. */
export function atoi(s) {
    const b = crtB(s);
    let i = 0, c = cbyte(b, i++);                             // lodsb
    while (c === 0x20 || (c >= 0x09 && c <= 0x0d)) c = cbyte(b, i++); // 0x46c9e4..0x46c9ee
    let sgn = 0;                                              // ebx
    if (c === 0x2b) c = cbyte(b, i++);                        // '+'
    else if (c === 0x2d) { sgn = -1; c = cbyte(b, i++); }     // '-': dec ebx
    let acc = 0;
    for (;;) {
        const d = (c - 0x30) & 0xff;                          // sub al,0x30
        if (c < 0x30 || d >= 0x0a) break;                     // jb / jae
        acc = (Math.imul(acc, 10) + d) | 0;                   // lea ecx,[ecx+4*ecx]; add ecx,ecx; add
        c = cbyte(b, i++);
    }
    return ((acc ^ sgn) - sgn) | 0;                           // xor eax,ebx; sub eax,ebx
}

// Port of sub_46b340 — CRT atol (crt-library.md §3.1); disasm 0x46b340 (jmp 0x46c9dc)
/** CRT atol: jump stub to atoi. */
export function atol(s) {
    return atoi(s);
}

// ===================================================================================
// printf family (§3.2) — literal port of _doprnt sub_4695b8 and the float hook sub_46d134
// (+ digit generator sub_470dac). Varargs are JS values: integers as numbers, %s as a byte
// operand (typed array / image VA / 0 = NULL), floats as numbers, %n as a mem.js ref.
// ===================================================================================

// sub_469e18(flags, isNeg): sign prefix string VA.
function crtSignPrefix(flags, isNeg) {
    if (isNeg) return 0x49f36a;                               // "-"
    if (flags & 2) return 0x49f368;                           // "+"
    if (flags & 4) return 0x49f366;                           // " "
    return 0x49f33c;                                          // ""
}

// x87 double multiply as the library does it: fld qword; fmul qword (64-bit significand, RN,
// CW 0x13BF); fstp qword (second rounding to a double).
function crtMulD(a, b) { return toDouble(mul(fromDouble(a), fromDouble(b))); }

function crtDblBits(x) {
    const dv = new DataView(new ArrayBuffer(8));
    dv.setFloat64(0, x, true);
    return [dv.getUint32(0, true) >>> 0, dv.getUint32(4, true) >>> 0]; // [lo, hi]
}
function crtBitsDbl(lo, hi) {
    const dv = new DataView(new ArrayBuffer(8));
    dv.setUint32(0, lo >>> 0, true);
    dv.setUint32(4, hi >>> 0, true);
    return dv.getFloat64(0, true);
}

// sub_470dac(&sign, &decpt, ndigits, x, buf, mode): returns { digits:[bytes], decpt, sign }.
function crtFloatDigits(x, ndigits, mode) {
    let sign = 0;
    // 0x470dbb..0x470dc8: fld qword x; ftst; fnstsw; sahf; jae / jp skip (only CF set and PF clear -> x < 0)
    const sw0 = fcomSW(fromDouble(x), fromInt32(0));
    if ((sw0 & 0x100) !== 0 && (sw0 & 0x400) === 0) { x = -x; sign = 1; } // 0x470dca: xor byte [x+7], 0x80
    let nd = (ndigits < 0) ? 0 : ((ndigits >= 0x1e) ? 0x1e : ndigits); // 0x470dde..0x470df5
    const buf = [];
    const [lo, hi] = crtDblBits(x);
    if (((hi << 1) | lo) === 0) {                             // 0x470df7: x == +-0
        for (let i = 0; i < nd; i++) buf.push(0x30);          // memset(buf, '0', nd)
        return { digits: buf, decpt: 0, sign };
    }
    let ebx = 1, ecx = 0x100;
    // 0x470e20..0x470e2b: fld qword x; fld1; fcompp (1 vs x); sahf; jbe 0x470e6e
    if ((fcomSW(fromInt32(1), fromDouble(x)) & 0x4100) === 0) {
        let edx = 0x4a06ec, esi = 0x4a0734;                   // 1e-128.. compare, 1e256.. multiply
        do {
            // 0x470e37..0x470e40: fld qword [edx]; fcomp qword x; sahf; jbe 0x470e59
            if ((fcomSW(fromDouble(ro_f64(edx)), fromDouble(x)) & 0x4100) === 0) {
                do {
                    x = crtMulD(ro_f64(esi), x);              // 0x470e42..0x470e48
                    ebx = (ebx - ecx) | 0;                    // 0x470e4c
                } while ((fcomSW(fromDouble(ro_f64(edx)), fromDouble(x)) & 0x4100) === 0); // 0x470e4e..0x470e57: ja
            }
            ecx >>= 1; edx += 8; esi += 8;
        } while ((fcomSW(fromInt32(1), fromDouble(x)) & 0x4100) === 0); // 0x470e61..0x470e6c: fld1; fcompp; ja
    }
    ecx = 0x100;
    // 0x470e73..0x470e80: fld qword x; fcomp qword [0x4a077c] (10.0); sahf; jb 0x470ecc
    if ((fcomSW(fromDouble(x), fromDouble(ro_f64(0x4a077c))) & 0x100) === 0) {
        let edx = 0x4a0734, esi = 0x4a06e4;                   // 1e256.. compare, 1e-256.. multiply
        do {
            // 0x470e8c..0x470e97: fld qword [edx]; fcomp qword x; sahf; ja / jp 0x470eb2
            let sw = fcomSW(fromDouble(ro_f64(edx)), fromDouble(x));
            if ((sw & 0x4100) !== 0 && (sw & 0x400) === 0) {
                do {
                    x = crtMulD(ro_f64(esi), x);              // 0x470e99..0x470e9f
                    ebx = (ebx + ecx) | 0;                    // 0x470ea3
                    sw = fcomSW(fromDouble(ro_f64(edx)), fromDouble(x)); // 0x470ea5..0x470ead
                } while ((sw & 0x400) === 0 && (sw & 0x4100) !== 0); // 0x470eae: jp out; 0x470eb0: jbe loop
            }
            ecx >>= 1; edx += 8; esi += 8;
        } while ((fcomSW(fromDouble(x), fromDouble(ro_f64(0x4a077c))) & 0x100) === 0); // 0x470ebd..0x470eca: jae
    }
    if (mode === 1) {                                         // 0x470ecc: f-format
        nd = (nd + ebx) | 0;
        nd = (nd < 0) ? 0 : ((nd >= 0x1e) ? 0x1e : nd);
    }
    let last = 0;
    for (let i = 0; i <= nd; i++) {                           // 0x470eeb..0x470f33
        if (i >= 0x11) last = 0x30;                           // 17+ significant digits: '0'
        else {
            const d = crtFtol(fromDouble(x));              // 0x470ef7..0x470efb: fld qword x; call (chop)
            last = (d + 0x30) & 0xff;
            x = toDouble(sub(fromDouble(x), fromInt32(d)));   // 0x470f0f..0x470f17: fild dword d; fsubr qword x; fstp qword
            x = crtMulD(ro_f64(0x4a077c), x);                 // fld 10.0; fmul; fstp qword
        }
        buf[i] = last;
    }
    if (((last << 24) >> 24) >= 0x35) {                       // 0x470f35: round half up
        let pos = nd;
        for (;;) {
            if (pos === 0) { nd = (nd + mode) | 0; ebx = (ebx + 1) | 0; buf[0] = 0x31; break; } // 0x470f4a
            buf[pos] = 0x30; pos--;                           // 0x470f71
            const cl = buf[pos];
            if (cl === 0x39) continue;                        // carry through '9'
            buf[pos] = (cl + 1) & 0xff;
            break;
        }
    }
    buf.length = nd;                                          // 0x470f61: buf[nd] = 0
    return { digits: buf, decpt: ebx, sign };
}

// sub_46d134 float hook: returns { prefix (VA), bytes:[...] }.
function crtFloatHook(conv, flags, prec, x) {
    if (!(flags & 0x80)) prec = 6;                            // 0x46d147
    const [lo, hi] = crtDblBits(x);
    let cls;                                                  // sub_470308
    const e = hi & 0x7ff00000;
    if (e === 0) cls = (((hi & 0xfffff) | lo) === 0) ? 5 : 4;
    else if (e === 0x7ff00000) cls = (hi & 0x80000) ? 1 : ((((hi & 0xfffff) | lo) === 0) ? 2 : 0);
    else cls = 3;
    if (cls <= 2) {                                           // NaN / inf: 0x46d174..0x46d1ca
        const prefix = crtSignPrefix(flags & ~0x48, (hi & 0x80000000) !== 0);
        const bytes = [];
        const len = ro_i8(0x49fa18 + cls);                    // 4 / 3 / 3
        for (let i = 0; i < len; i++) {
            let c = ro_u8(0x49fa08 + 5 * cls + i);            // "nans" / "nan" / "inf"
            if (!(conv & 0x20)) c &= 0xdf;                    // and dword [esi], 0xdfdfdfdf
            bytes.push(c);
        }
        return { prefix, bytes };
    }
    if (conv !== 0x66) {
        // e/E/g/G (0x46d31e / 0x46d40d) are not used by any game format (crt-library.md §3.2).
        throw new Error('crt _doprnt: %' + String.fromCharCode(conv) + ' float format is not ported');
    }
    const r = crtFloatDigits(x, prec, 1);                     // 0x46d219: sub_470dac(..., mode 1)
    const prefix = crtSignPrefix(flags, r.sign);
    const out = [];
    let decpt = r.decpt, di = 0;
    if (decpt <= 0) out.push(0x30);                           // 0x46d239
    while (decpt > 0 && out.length < 0x1f) { out.push(r.digits[di++]); decpt--; } // 0x46d244..0x46d275
    if (prec > 0 || (flags & 8)) {                            // 0x46d277
        out.push(0x2e);
        while (decpt < 0 && prec > 0 && out.length < 0x20) { out.push(0x30); decpt++; prec--; }
        let n = 0x20 - out.length;                            // 0x46d2cc
        if (n > prec) n = prec;
        for (let k = 0; k < n; k++) {                         // memmove(p, digits, n)
            // UNVERIFIED: past the generated digits the original copies stale stack bytes of the
            // 32-byte digit buffer (only when prec + decpt exceeds the 30-digit clamp).
            if (di >= r.digits.length) throw new Error('crt _doprnt: %f reads past the digit buffer');
            out.push(r.digits[di++]);
        }
    }
    return { prefix, bytes: out };
}

// _doprnt (sub_4695b8): putc(c) returns -1 on error. Returns the character count or -1.
function crtDoprnt(putc, fmt, args) {
    const F = crtB(fmt);
    let fi = 0, ai = 0, count = 0;
    const next = () => csbyte(F, fi++);                       // movsx esi, byte [fmt]; inc fmt
    let c = next();
    while (c !== 0) {
        if (c !== 0x25) {                                     // 0x4695df: literal character
            if (putc(c & 0xff) === -1) return -1;
            count++;
            c = next();
            continue;
        }
        let prefix = 0x49f33c;                                // [esp+0x48] = ""
        let flags = 0;
        for (;;) {                                            // 0x469615 flag loop
            c = next();
            if (c === 0x2d) flags |= 1;
            else if (c === 0x2b) flags |= 2;
            else if (c === 0x20) flags |= 4;
            else if (c === 0x23) flags |= 8;
            else if (c === 0x30) flags |= 0x40;
            else break;
        }
        let width = 0;
        if (c === 0x2a) {                                     // 0x469669: '*' width
            width = args[ai++] | 0;
            if (width < 0) { flags |= 1; width = (-width) | 0; }
            c = next();
        } else {
            if (c === 0) return -1;                           // 0x469640: "%" at end of format
            while (crtCtype(c) & 4) { width = (Math.imul(width, 10) + c - 0x30) | 0; c = next(); } // 0x46990c
        }
        let prec = 0;                                         // 0x469691
        if (c === 0x2e) {
            flags |= 0x80;
            c = next();
            if (c === 0x2a) {
                prec = args[ai++] | 0;
                if (prec < 0) { flags &= ~0x80; prec = 0; }
                c = next();
            } else {
                while (crtCtype(c) & 4) { prec = (Math.imul(prec, 10) + c - 0x30) | 0; c = next(); } // 0x469d2b
            }
        }
        for (;;) {                                            // 0x46970b length modifiers
            if (c === 0x6c) {
                flags |= 0x10; c = next();
                if (c === 0x6c) { flags = (flags & ~0x10) | 0x8000; c = next(); }
            } else if (c === 0x68) { flags |= 0x800; c = next(); }
            else if (c === 0x4c) { flags |= 0x20; c = next(); }
            else if (c === 0x4e) { flags |= 0x2000; c = next(); }
            else if (c === 0x46) { flags |= 0x4000; c = next(); }
            else break;
        }
        let content, clen;                                    // [esp+0x4c] / [esp+0x50]
        let base = 0, val = 0, isInt = false;
        if (c === 0x73) {                                     // 's' 0x469818
            let p = args[ai++];
            if (!p) p = 0x49f33d;                             // "(null)"
            content = crtB(p);
            clen = crtStrlenB(content);
            if (flags & 0x80) {
                if (prec < clen) clen = prec;
                if (clen < 0) clen = 0;
            }
        } else if (c === 0x25) {                              // '%' 0x46994d
            content = [0x25]; clen = 1;
        } else if (c === 0x63) {                              // 'c' 0x469954
            content = [args[ai++] & 0xff]; clen = 1;
        } else if (c === 0x64 || c === 0x69) {                // 'd' / 'i' 0x469979
            if (flags & 0x8000) throw new Error('crt _doprnt: %lld (64-bit) argument has no JS form');
            let v = args[ai++] | 0;                           // cdq
            if (flags & 0x800) v = (v << 16) >> 16;           // 'h': movsx word
            const neg = v < 0;
            val = neg ? (-v >>> 0) : v;                       // 64-bit neg of the sign-extended value
            prefix = crtSignPrefix(flags, neg);
            base = 10; isInt = true;
        } else if (c === 0x62 || c === 0x6f || c === 0x75 || c === 0x78 || c === 0x58) { // b o u x X
            if (flags & 0x8000) throw new Error('crt _doprnt: %ll (64-bit) argument has no JS form');
            if (c === 0x58) flags |= 0x100;                   // 0x469a25: uppercase
            let v = args[ai++] >>> 0;                         // flag 0x200: zero-extend
            if (flags & 0x800) v = v & 0xffff;                // 'h' with 0x200: movsx then & 0xffff
            val = v;
            base = (c === 0x62) ? 2 : (c === 0x6f) ? 8 : (c === 0x75) ? 10 : 16;
            if (c === 0x6f && (flags & 8)) prefix = 0x49f344; // 0x4699d3: "0"
            if ((c === 0x78 || c === 0x58) && (flags & 8) && val !== 0) {
                prefix = (flags & 0x100) ? 0x49f349 : 0x49f346; // "0X" / "0x"
            }
            isInt = true;
        } else if (c === 0x66 || c === 0x65 || c === 0x45 || c === 0x67 || c === 0x47) { // 0x469c26
            const r = crtFloatHook(c, flags, prec, +args[ai++]);
            prefix = r.prefix; content = r.bytes; clen = r.bytes.length;
        } else if (c === 0x6e) {                              // 'n' 0x469c79
            const p = args[ai++];
            p.set((flags & 0x800) ? (count & 0xffff) : (count | 0)); // word / dword store
            c = next();
            continue;
        } else if (c === 0x70) {                              // 'p' 0x4699ff
            throw new Error('crt _doprnt: %p (pointer value) has no JS form');
        } else {
            return -1;                                        // 0x469813 / 0x469642: bad conversion
        }
        if (isInt) {                                          // 0x469a92
            if (flags & 0x80) flags &= ~0x40;                 // precision cancels '0' (not for 'p')
            const digs = [];
            if (val !== 0) {
                while (val !== 0) {                           // 0x469ae4..0x469b84
                    const d = val % base;
                    let ch = 0x30 + d;
                    if (ch > 0x39) ch += (flags & 0x100) ? 7 : 0x27;
                    digs.unshift(ch);
                    val = Math.floor(val / base);
                }
            } else if (!(prec === 0 && (flags & 0x80))) {    // 0x469b89: "%.0d" of 0 prints nothing
                digs.push(0x30);
            }
            if (prec > 0x20) prec = 0x20;                     // 0x469bb4
            while (digs.length < prec) digs.unshift(0x30);    // 0x469bc8..0x469c0f
            content = digs; clen = digs.length;
        }
        // common output 0x469865
        const pb = crtB(prefix);
        let plen = crtStrlenB(pb), pi = 0;
        count = (count + plen + clen) | 0;
        let pad = (width - (plen + clen)) | 0;
        if ((flags & 0x40) && plen > 0) {                     // 0x469883: '0' flag: prefix first
            for (; pi < plen; pi++) if (putc(cbyte(pb, pi)) < 0) return -1;
        }
        if (pad > 0) {                                        // 0x4698b9
            count = (count + pad) | 0;
            if (!(flags & 1)) {
                const pc = (flags & 0x40) ? 0x30 : 0x20;
                for (let k = 0; k < pad; k++) if (putc(pc) < 0) return -1;
            }
        }
        for (; pi < plen; pi++) if (putc(cbyte(pb, pi)) < 0) return -1; // 0x469c9f
        for (let k = 0; k < clen; k++) {                      // 0x469cd1
            const ch = Array.isArray(content) ? content[k] : cbyte(content, k);
            if (putc(ch) < 0) return -1;
        }
        if (flags & 1) {                                      // 0x469cfd: '-' pads on the right
            for (let k = 0; k < pad; k++) if (putc(0x20) < 0) return -1;
        }
        c = next();
    }
    return count;                                             // 0x469d1f
}

// Port of sub_46956c — CRT sprintf (crt-library.md §3.2); disasm 0x46956c (-> vsprintf 0x469584)
// The buffer putc 0x469554 never fails. On a format error _doprnt returns -1; vsprintf then
// stores the NUL at buf[max(n,0)] = buf[0] and returns max(n,0) = 0 (0x4695a6..0x4695b1).
/** CRT sprintf: formats into buf with a trailing NUL; returns chars written. */
export function sprintf(buf, format, ...args) {
    const b = crtB(buf);
    let k = 0;
    const w = crtStrSink(b, 'sprintf');
    let n = crtDoprnt((ch) => { w.put(k++, ch); return ch & 0xff; }, format, args);
    if (n < 0) n = 0;                                         // 0x4695aa: jns; mov ebx, 0
    w.put(n, 0);
    w.end();
    return n;
}

// Port of sub_46950c — CRT fprintf (crt-library.md §3.2); disasm 0x46950c (-> 0x469524)
// fprintf(FILE*, fmt, ...): _doprnt with the stream putc 0x46cf28; returns count or -1.
/** CRT fprintf: formats to a FILE stream; returns count or -1. */
export function fprintf(fp, format, ...args) {
    return crtDoprnt((ch) => crtPutc(ch, fp), format, args);
}

// Port of sub_46cdc4 — CRT printf (crt-library.md §3.2); disasm 0x46cdc4 (-> vprintf 0x470d1c)
/** CRT printf: formats to stdout, flushing if line-buffered. */
export function printf(format, ...args) {
    const fp = CRT_IOB[1];                                    // stdout 0x49fc58
    const r = crtDoprnt((ch) => crtPutc(ch, fp), format, args);
    if (fp.field_0xc & 0x40) fflush(fp);                  // 0x470d50: line-buffered -> fflush
    return r;
}

// ===================================================================================
// scanf family (§3.3) — literal port of _doscan sub_46a428, the scanset routine sub_46ac04,
// the float hook sub_46d4e8 and strtod sub_472638. Non-suppressed conversions consume one
// out-arg: a mem.js ref (.set) for numbers, a writable byte operand for %s / %c / %[.
// ===================================================================================

// strtod (sub_472638) on a NUL-terminated JS byte array; returns ST0 as an X87 value (§12a).
function crtStrtod(s) {
    const at = (i) => (i < s.length ? ((s[i] << 24) >> 24) : 0); // movsx byte
    const nicmp = (p, va, n) => {                             // sub_472af0: case-insensitive, n chars
        for (let k = 0; k < n; k++) {
            let a = at(p + k) & 0xff, b = ro_u8(va + k);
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
    while (crtCtype(at(p)) & 8) p++;                          // 0x472674..0x47268f
    let isNeg = 0;
    if (at(p) === 0x2d) { isNeg = 1; p++; } else if (at(p) === 0x2b) p++;
    let value = 0.0, dot = 0, hex = 0, seen = 0, ebx = 0, esi = 0, ebp = 0, edi = 1;
    let c = at(p), regular = true;
    if (c === 0x69 || c === 0x49) {                           // 0x4726f6: "infinity" / "inf"
        if (nicmp(p, 0x4a0b54, 8) === 0 || nicmp(p, 0x4a0b54, 3) === 0) {
            value = ro_f64(0x4a0b78); regular = false;       // +inf, end pointer unchanged
        }
    } else if (c === 0x6e || c === 0x4e) {                    // 0x472a73: "nans" / "nan"
        if (nicmp(p, 0x4a0b60, 4) === 0) { p += 4; value = ro_f64(0x4a0b68); regular = false; }      // sNaN
        else if (nicmp(p, 0x4a0b60, 3) === 0) { p += 3; value = ro_f64(0x4a0b70); regular = false; } // qNaN
    }
    let compute = false;
    if (regular) {
        if (at(p) === 0x30 && (at(p + 1) === 0x78 || at(p + 1) === 0x58)) { // 0x47272e: hex
            p += 2; hex = 1;
            for (;;) {
                c = at(p);
                while (crtCtype(c) & 0x80) {
                    seen = 1;
                    const d = (crtCtype(c) & 3) ? (((c & ~0x20) - 0x37) | 0) : (c - 0x30);
                    if ((esi >>> 0) < 0x0ffffffe) esi = ((esi << 4) + d) | 0;
                    else if ((edi >>> 0) < 0x0ffffffe) { ebp = ((ebp << 4) + d) | 0; edi = edi << 4; }
                    else ebx++;
                    ebx -= dot;
                    p++; c = at(p);
                }
                if (c === 0x2e && !dot) { p++; dot++; continue; }
                break;
            }
            ebx = ebx << 2;                                   // 0x4727d9
            if (seen) {
                if (at(p) === 0x70 || at(p) === 0x50) compute = 'exp';
                else seen = 0;                                // 0x4727ff: hex float needs 'p'
            }
        } else {                                              // 0x472809: decimal
            for (;;) {
                c = at(p);
                while (crtCtype(c) & 4) {
                    seen = 1;
                    if ((esi >>> 0) < 0x0ccccccb) esi = (Math.imul(esi, 10) + c - 0x30) | 0;
                    else if ((edi >>> 0) < 0x0ccccccb) { ebp = (Math.imul(ebp, 10) + c - 0x30) | 0; edi = Math.imul(edi, 10); }
                    else ebx++;
                    ebx -= dot;
                    p++; c = at(p);
                }
                if (c === 0x2e && !dot) { p++; dot++; continue; }
                break;
            }
            if (seen) compute = (at(p) === 0x65 || at(p) === 0x45) ? 'exp' : 'now';
        }
        if (compute === 'exp') {                              // 0x4728a0: exponent
            p++;
            let eneg = 0;
            if (at(p) === 0x2d) { eneg = 1; p++; } else if (at(p) === 0x2b) p++;
            seen = 0;
            let e = 0;
            while (crtCtype(at(p)) & 4) {
                seen = 1;
                if (e < 0x800) e = e * 10 + at(p) - 0x30;
                p++;
            }
            ebx = (ebx + (eneg ? -e : e)) | 0;
            compute = seen ? 'now' : false;
        }
        if (compute === 'now') {                              // 0x472920
            value = toDouble(crtLoadDouble(crtUint32ToDouble(esi)));    // 0x472920..0x47292c: (double)(uint32)esi; fstp qword
            if (edi !== 1) {                                  // 0x472930: cmp edi, 1; je 0x472957
                // 0x472935..0x472953: (double)edi; fmul qword value; (double)ebp; faddp; fstp qword
                // (the product and the sum are exact in the 64-bit significand; the fstp rounds once)
                const st = mul(crtLoadDouble(crtUint32ToDouble(edi)), fromDouble(value));
                value = toDouble(add(st, crtLoadDouble(crtUint32ToDouble(ebp))));
            }
            if (value !== 0) {
                if (hex) {                                    // sub_472b50: fild word; fscale
                    value = toDouble(scale2(fromDouble(value), (ebx << 16) >> 16));
                    ebx = 0;
                }
                let sh = 0x100, idx = 0;
                if (ebx > 0) {                                // 0x47298c
                    let va = 0x4a0b0c;
                    do {
                        while (ebx >= sh) { value = crtMulD(ro_f64(va), value); ebx -= sh; }
                        sh >>= 1; va += 8; idx++;
                    } while (ebx > 0);
                }
                if (ebx < 0) {                                // 0x4729b3
                    let va = 0x4a0abc + 8 * idx;
                    do {
                        while (-sh >= ebx) { value = crtMulD(ro_f64(va), value); ebx += sh; } // errno only on 0
                        sh >>= 1; va += 8;
                    } while (ebx < 0);
                }
            }
        }
    }
    return isNeg ? neg(fromDouble(value)) : fromDouble(value); // 0x472a58..0x472a67: fld qword value; fchs if neg
}

// scanf float hook sub_46d4e8(state): returns 1 (converted) or 0.
function crtScanFloat(st) {
    if (st.width > 0x41) st.width = 0x41;                     // 0x46d500
    const buf = [];
    let valid = 0, state = 10, hexf = 0, nanp = 0;
    const accept = () => {                                    // 0x46d717
        buf.push(st.ch & 0xff);
        st.nread++;
        st.ch = st.getc();
        const old = st.width; st.width = (st.width - 1) | 0;
        return old > 0;                                       // dec; inc; jg
    };
    const w0 = st.width; st.width = (st.width - 1) | 0;
    let go = w0 > 0;                                          // 0x46d51a
    while (go) {
        switch (state) {
            case 10:                                          // 0x46d586
                if (st.ch === 0x2b || st.ch === 0x2d) { state = 0; go = accept(); continue; }
                // falls into state 0
            case 0:                                           // 0x46d59b
                if (st.ch === 0x30) { state = 9; valid = 1; go = accept(); continue; }
                if (st.ch === 0x6e || st.ch === 0x4e) { nanp = 0x49fa1c; state = 11; go = accept(); continue; }
                if (st.ch === 0x69 || st.ch === 0x49) { nanp = 0x49fa20; state = 11; go = accept(); continue; }
                state = 1; continue;
            case 9:                                           // 0x46d673
                state = 1;
                if (st.ch === 0x58) { hexf++; valid = 0; go = accept(); continue; }
                // falls into state 1
            case 1: case 3: case 7:                           // 0x46d68e
                if ((crtCtype(st.ch) & 4) || (hexf && (crtCtype(st.ch) & 0x80))) { valid = 1; go = accept(); continue; }
                state++; continue;
            case 2:                                           // 0x46d6bc
                if (st.ch === 0x2e) { state++; go = accept(); continue; }
                // falls into state 4
            case 4:                                           // 0x46d6c1
                if (st.ch === 0x45 || st.ch === 0x65 || (hexf && (st.ch === 0x50 || st.ch === 0x70))) {
                    state = 5; hexf = 0; go = accept(); continue;
                }
                if (hexf) return 0;                           // 0x46d6f6
                go = false; continue;
            case 5:                                           // 0x46d6fb
                state++;
                if (st.ch === 0x2d || st.ch === 0x2b) { go = accept(); continue; }
                // falls into state 6
            case 6:                                           // 0x46d707
                if (!(crtCtype(st.ch) & 4)) return 0;
                state++; go = accept(); continue;
            case 8:
                go = false; continue;
            case 11: {                                        // 0x46d61f
                const want = ro_i8(nanp);
                if ((crtCtype(st.ch) & 3) && tolower(st.ch) === want) { nanp++; go = accept(); continue; }
                const cl = ro_u8(nanp);
                if (cl === 0 || cl === 0x73 || (nanp - 0x49fa20) === 2) valid = 1;
                go = false; continue;
            }
            default:
                go = accept(); continue;                      // 0x46d612: ja 0x46d717
        }
    }
    buf.push(0);                                              // 0x46d528
    if (!valid) return 0;
    if (!(st.flags & 2)) {
        st.nassigned++;
        // sub_470d6c: strtod(buf, 0) (0x470d85); fstp qword [tmp] (0x470d8a); fld qword [tmp] (0x470d9f)
        const v = fromDouble(toDouble(crtStrtod(buf)));
        st.dst.set((st.flags & 0x18) ? toDouble(v) : toFloat32(v)); // 0x46d552 fstp qword (l/L) / 0x46d566 fstp dword
    }
    return 1;
}

// scanset sub_46ac04(state): returns the matched flag (0/1).
function crtScanset(st) {
    const tbl = new Uint8Array(256);                          // [esp+0x19..]; table[-1] = 0 (0x46ac76)
    let lo = 0, hi = 0;                                       // [0x11b] / [0x11c] = 0 (0x46ac16)
    let c = cbyte(st.F, st.fi++);                             // [0x119]
    let member = 1;                                           // [0xc]
    if (c === 0x5e) { c = cbyte(st.F, st.fi++); member = 0; } // '^'
    let prev = c;                                             // [0x11a]
    let first = (c === 0x2d) ? 1 : 0;                         // [0x14]: a leading '-' is literal
    tbl.fill(member ^ 1);                                     // memset(table, member ^ 1, 0x100)
    for (;;) {                                                // 0x46ac98
        if (c === 0x2d && !first) {                           // range "x-y"
            lo = prev;
            c = cbyte(st.F, st.fi++); hi = c;
            if (c === 0x5d) break;                            // "x-]": the '-' is dropped
        }
        prev = c;                                             // 0x46acd4
        tbl[c] = member;
        const sl = (lo << 24) >> 24, sh = (hi << 24) >> 24;   // signed byte compares
        let i = (sl < sh) ? sl : sh;
        const top = (sl > sh) ? sl : sh;
        // UNVERIFIED: a range ending at 0x7f never terminates in the original (signed byte wrap).
        if (top === 0x7f) throw new Error('crt _doscan: %[ range ending at 0x7f never terminates');
        while (top >= i) { tbl[i & 0xff] = member; i = ((i + 1) << 24) >> 24; } // also table[0] on pass 1
        c = cbyte(st.F, st.fi++);                             // 0x46ad75
        lo = c; hi = c; first = 0;
        if (c === 0x5d) break;
    }
    const inSet = (ch) => {
        if (ch === -1) return 0;
        // UNVERIFIED (Q6): negative chars (sscanf, bytes >= 0x80) index stack bytes below the table.
        if (ch < -1) throw new Error('crt _doscan: %[ with a negative character reads below the table');
        return tbl[ch];
    };
    let matched = 0;
    let k = 0;
    const old = st.width; st.width = (st.width - 1) | 0;
    if (!(st.flags & 2)) st.dstB = crtB(st.dst);
    if (old !== 0 && inSet(st.ch)) {
        matched = 1;
        for (;;) {
            if (!(st.flags & 2)) { crtWr(st.dstB, k, st.ch); crtWr(st.dstB, k + 1, 0); k++; }
            st.nread++;
            st.ch = st.getc();
            const o2 = st.width; st.width = (st.width - 1) | 0;
            if (o2 === 0 || !inSet(st.ch)) break;
        }
    }
    if (!(st.flags & 2)) st.nassigned += matched;
    return matched;
}

// _doscan (sub_46a428)(ungetc, getc, ctx, fmt, args): returns the assignment count or -1.
function crtDoscan(ungetc, getc, fmt, args) {
    const st = { F: crtB(fmt), fi: 0, nread: 0, nassigned: 0, width: 0, flags: 0, ch: 0x20,
                 dst: 0, dstB: 0, getc };
    let ai = 0;
    const eofRet = () => (st.nassigned ? st.nassigned : -1);  // 0x46a799
    const isWs = (b) => b === 0x20 || b === 0x09 || b === 0x0a;
    for (;;) {                                                // 0x46a459
        let fc = cbyte(st.F, st.fi++);
        if (fc === 0) return st.nassigned;                    // 0x46abf8
        if (st.ch !== -1) {                                   // 0x46a46f
            st.nread++;
            st.ch = getc();
            if (st.ch === -1) return eofRet();                // 0x46a489
            while (isWs(fc)) {                                // 0x46ab97: whitespace directive
                do { fc = cbyte(st.F, st.fi++); } while (isWs(fc));
                while (crtCtype(st.ch) & 8) { st.nread++; st.ch = getc(); }
                if (fc === 0) { ungetc(st.ch); return st.nassigned; } // 0x46abe9
                if (st.ch === -1) return eofRet();            // back at 0x46a489
            }
        }
        if (fc !== 0x25) {                                    // 0x46a835: literal byte
            if (fc === st.ch) continue;
            ungetc(st.ch); return st.nassigned;
        }
        st.flags = 0;
        fc = cbyte(st.F, st.fi++);
        if (fc === 0x2a) { st.flags |= 2; fc = cbyte(st.F, st.fi++); }
        if (crtCtype(fc) & 4) {                               // 0x46a4f4: explicit width
            st.width = 0;
            while (crtCtype(fc) & 4) { st.width = (Math.imul(st.width, 10) + fc - 0x30) | 0; fc = cbyte(st.F, st.fi++); }
            if (st.width === 0) { ungetc(st.ch); return st.nassigned; } // 0x46a540
        } else st.width = 0x7fff;
        if (fc === 0x68) { st.flags |= 4; fc = cbyte(st.F, st.fi++); }
        else if (fc === 0x6c) {
            st.flags |= 8; fc = cbyte(st.F, st.fi++);
            if (fc === 0x6c) { st.flags = (st.flags & ~8) | 0x20; fc = cbyte(st.F, st.fi++); }
        } else if (fc === 0x4c) { st.flags |= 0x10; fc = cbyte(st.F, st.fi++); }
        if (fc !== 0x25 && !(st.flags & 2)) {                 // 0x46a5bd: fetch the destination
            st.dst = args[ai++];
        }
        if (fc !== 0x5b && fc !== 0x63 && fc !== 0x6e) {      // 0x46a5dd: skip input whitespace
            while (crtCtype(st.ch) & 8) { st.nread++; st.ch = getc(); }
        }
        let base = 0;
        const sign = () => {                                  // '-' / '+' consumes width
            if (st.ch === 0x2d) st.flags |= 1;
            if (st.ch === 0x2d || st.ch === 0x2b) { st.nread++; st.ch = getc(); st.width = (st.width - 1) | 0; }
        };
        if (fc === 0x69) {                                    // 'i' 0x46a6bf
            sign();
            if (st.ch === 0x30) {
                st.nread++; st.ch = getc();
                if (st.ch === 0x62 || st.ch === 0x42) { base = 2; st.nread++; st.ch = getc(); }
                else if (st.ch === 0x78 || st.ch === 0x58) { base = 16; st.nread++; st.ch = getc(); }
                else {
                    if (!(st.ch > 0x30 && st.ch < 0x39)) { st.nread--; ungetc(st.ch); st.ch = 0x30; } // 0x46a85c
                    base = 8;
                }
            } else base = 10;
        } else if (fc === 0x62) { sign(); base = 2; }
        else if (fc === 0x6f) { sign(); base = 8; }
        else if (fc === 0x64 || fc === 0x75) { sign(); base = 10; }
        else if (fc === 0x78 || fc === 0x70 || fc === 0x58) { sign(); base = 16; }
        if (base) {                                           // 0x46a744: integer core
            let acc = 0n, digits = 0, first = 1;
            let old = st.width; st.width = (st.width - 1) | 0;
            if (old !== 0) {
                for (;;) {                                    // 0x46a776
                    if (crtCtype(st.ch) & 0x80) {
                        first = 0;
                        const ch = st.ch;
                        const d = (ch >= 0x61) ? ch - 0x57 : (ch >= 0x41) ? ch - 0x37 : ch - 0x30;
                        if (d < 0 || d >= base) break;
                        digits = 1;
                        acc = (acc * BigInt(base) - BigInt(d)) & 0xffffffffffffffffn; // __LMUL; sub/sbb
                        st.nread++; st.ch = getc();
                        old = st.width; st.width = (st.width - 1) | 0;
                        if (old === 0) break;
                        continue;
                    }
                    if (!first) break;
                    if (st.ch === -1) return eofRet();        // 0x46a78e
                    ungetc(st.ch); return st.nassigned;
                }
            }
            st.nread--; ungetc(st.ch);                        // 0x46a7aa
            if (!digits) { if (st.ch !== -1) continue; return eofRet(); }
            if (st.flags & 2) continue;
            if (!(st.flags & 1)) acc = (-acc) & 0xffffffffffffffffn; // negate unless '-' seen
            const signed = (fc === 0x64 || fc === 0x69);
            if (st.flags & 4) {                               // 'h': word store
                const w = Number(acc & 0xffffn);
                st.dst.set(signed ? ((w << 16) >> 16) : w);
            } else if (!(st.flags & 8) && (st.flags & 0x20)) {
                throw new Error('crt _doscan: %ll (64-bit) destination has no JS form');
            } else {                                          // dword store
                const v = Number(acc & 0xffffffffn);
                st.dst.set(signed ? (v | 0) : (v >>> 0));
            }
            st.nassigned++;
            continue;
        }
        if (fc === 0x73) {                                    // 's' 0x46a951
            while (crtCtype(st.ch) & 8) { st.nread++; st.ch = getc(); }
            if (st.ch === -1) return eofRet();
            if (!(st.flags & 2)) { st.nassigned++; st.dstB = crtB(st.dst); }
            let k = 0;
            for (;;) {
                const old = st.width; st.width = (st.width - 1) | 0;
                if (old === 0) break;
                if (st.ch === 0x20 || st.ch === 0x0a || st.ch === 0x09) break;
                if (!(st.flags & 2)) crtWr(st.dstB, k++, st.ch);
                st.nread++; st.ch = getc();
                if (st.ch === -1) break;
            }
            if (!(st.flags & 2)) crtWr(st.dstB, k, 0);
            st.nread--; ungetc(st.ch);                        // 0x46a9ee
            continue;
        }
        if (fc === 0x63) {                                    // 'c' 0x46ab14
            if (st.width === 0x7fff) st.width = 1;
            if (!(st.flags & 2)) st.dstB = crtB(st.dst);
            let got = 0, k = 0;
            for (;;) {
                const old = st.width; st.width = (st.width - 1) | 0;
                if (old === 0) break;
                if (st.ch === -1) return st.nassigned;        // 0x46ab39: plain return
                got = 1;
                if (!(st.flags & 2)) crtWr(st.dstB, k++, st.ch);
                if (st.width !== 0) { st.nread++; st.ch = getc(); }
            }
            if (!got) { if (st.ch !== -1) continue; return eofRet(); }
            if (!(st.flags & 2)) st.nassigned++;
            continue;
        }
        if (fc === 0x65 || fc === 0x45 || fc === 0x66 || fc === 0x67 || fc === 0x47 || fc === 0x5b) {
            const ok = (fc === 0x5b) ? crtScanset(st) : crtScanFloat(st);
            if (!ok) {                                        // 0x46a78e
                if (st.ch === -1) return eofRet();
                ungetc(st.ch); return st.nassigned;
            }
            st.nread--; ungetc(st.ch);                        // 0x46a9ee
            continue;
        }
        if (fc === 0x6e) {                                    // 'n' 0x46aa4c
            st.nread--; ungetc(st.ch);
            if (st.ch === -1) st.nread++;
            if (!(st.flags & 2)) st.dst.set(st.nread | 0);
            continue;
        }
        if (fc === 0x25) {                                    // '%' -> literal compare 0x46a835
            if (fc === st.ch) continue;
            ungetc(st.ch); return st.nassigned;
        }
        if (fc === 0) return st.nassigned;                    // 0x46a6b4
        ungetc(st.ch); return st.nassigned;                   // unknown conversion 0x46abe9
    }
}

// Port of sub_46a404 — CRT sscanf (crt-library.md §3.3); disasm 0x46a404
// getc 0x46a3c4: movsx of *p++ (NUL -> -1, no advance); ungetc 0x46a3e4: if c != -1, *--p = c.
/** CRT sscanf: parses formatted input from a string; returns fields assigned. */
export function sscanf(str, format, ...args) {
    const b = crtB(str);
    let pos = 0;
    const getc = () => {
        const c = cbyte(b, pos);
        if (c === 0) return -1;
        pos++;
        return (c << 24) >> 24;                               // MOVSX (signed byte, §3.3)
    };
    const ungetc = (c) => {
        if (c === -1) return;
        pos--;
        // the byte written back is the byte that was just read, so an image VA is unchanged
        if (typeof b === 'number') { if (cbyte(b, pos) !== (c & 0xff)) throw new Error('sscanf ungetc mismatch'); }
        else crtWr(b, pos, c);
    };
    return crtDoscan(ungetc, getc, format, args);
}

// Port of sub_46a3a4 — CRT fscanf (crt-library.md §3.3); disasm 0x46a3a4
// getc = fgetc 0x46cf88 (text mode, movzx); ungetc = 0x46b00c (fails once EOF is set).
/** CRT fscanf: parses formatted input from a FILE stream; returns fields assigned. */
export function fscanf(fp, format, ...args) {
    return crtDoscan((c) => crtUngetc(c, fp), () => fgetc(fp), format, args);
}

// ===================================================================================
// Low-level I/O (fd layer: open/read/write/lseek/close, sub_46e1bc / 0x46efd0 / 0x46ecc0 /
// 0x46e434 / 0x46e3a4) over the host file store, and the stdio FILE layer (§3.8).
// Host contract: CRT_FILES maps a file name (JS string, one char per byte) to a Uint8Array
// holding the file's bytes. Names compare case-insensitively with '/' == '\' (Win32 file
// system). Writes replace CRT_FILES[name] with a grown copy. The host fills CRT_FILES before
// the game opens a file and reads it back to persist writes.
// The host module that populates CRT_FILES (preload before WinMain) and persists written files is
// src/host/files.js (docs/specs/host-layer.md §9).
// ===================================================================================

export const CRT_FILES = {};
export const CRT_CONSOLE = [];                                // bytes written to fd 1 / 2

// Host persistence hook (host-layer.md §9: "Persist: on every CRT close/fflush of a written file and at
// exit (fcloseall)"). Not part of the original library: it receives the CRT_FILES key of a file fd that
// was opened with write access when that fd is flushed (sub_46b24c) or closed (crtCloseLow, also reached
// from fcloseall at exit), and has no effect on CRT state or results. Set by src/host/files.js.
let crtPersistHook = 0;                                      // 0 = no hook (NULL is 0, _conventions.md §4)
export function crtSetPersistHook(fn) { crtPersistHook = fn; }
function crtNotifyPersist(fd) {
    if (crtPersistHook === 0 || fd < 0 || fd >= 0x3c) return;
    const h = CRT_FD_HANDLE[fd];
    if (h !== 0 && h.con === -1 && (h.access & 2)) crtPersistHook(h.key);
}

const CRT_FD_HANDLE = new Array(60).fill(0);                  // 0x49fb48: per-fd handle, 0 = closed
const CRT_FD_FLAGS = new Uint8Array(60);                      // 0x49fb0c: 18 18 18 00 ...
CRT_FD_FLAGS[0] = 0x18; CRT_FD_FLAGS[1] = 0x18; CRT_FD_FLAGS[2] = 0x18;
// UNVERIFIED: fds 0..2 hold GetStdHandle(-10/-11/-12) (0x46e178). Capone.EXE is a GUI-subsystem image
// (PE optional header Subsystem = 2), so whether these are NULL or inherited handles is host-dependent;
// they are modelled as console sinks that accept writes. No game state depends on it: the only stdout/
// stderr writers are printf @0x440556 / 0x4425d9 and __assert's fprintf(stderr) @0x46affe, whose results
// are discarded (0x44055b / 0x4425de / abort follows).
CRT_FD_HANDLE[0] = { con: 0 }; CRT_FD_HANDLE[1] = { con: 1 }; CRT_FD_HANDLE[2] = { con: 2 };

function crtFileKey(name) {
    const norm = (s) => s.replace(/\//g, '\\').toLowerCase();
    const n = norm(name);
    for (const k of Object.keys(CRT_FILES)) if (norm(k) === n) return k;
    return '';
}

// sopen (sub_46e1bc)(name, oflag, shflag): returns fd or -1.
function crtOpenLow(name, oflag, shflag) {
    oflag = (oflag & 0xff8f) | (shflag & 0x70);               // 0x46e1c5..0x46e1d8
    const access = (oflag & 2) ? 3 : ((oflag & 1) ? 2 : 1);  // GENERIC_READ=1 / GENERIC_WRITE=2 bits
    const shm = oflag & 0xf0;
    let share;
    if (shm === 0 || shm === 0x10) share = 0;
    else if (shm === 0x20) share = 1;
    else if (shm === 0x30) share = 2;
    else if (shm === 0x40) share = 3;
    // UNVERIFIED: share modes 0x50..0x70 leave [ebp-0x8] (dwShareMode) uninitialised (0x46e21e: jmp 0x46e242).
    // Unreachable from the game: fopen passes 0x40 (0x46e1a8) and the three _fsopen callers pass 0x20
    // (0x404d08) / 0x10 (0x40538a, 0x4053b7).
    else throw new Error('crt open: share mode 0x' + shm.toString(16) + ' leaves dwShareMode unset');
    let disp;                                                 // 0x46e263..0x46e2a0
    if (oflag & 0x100) disp = (oflag & 0x400) ? 1 : ((oflag & 0x200) ? 2 : 4);
    else disp = (oflag & 0x200) ? 5 : 3;
    let fd = 3;                                               // 0x46e2c0
    while (fd < 0x3c && CRT_FD_HANDLE[fd] !== 0) fd++;
    if (fd === 0x3c) return -1;                               // errno 24
    if (name === 0) return -1;                                // CreateFileA(NULL) fails
    const jsName = crtJsName(name);
    let key = crtFileKey(jsName);
    for (const h of CRT_FD_HANDLE) {                          // CreateFileA sharing rules
        if (h === 0 || h.con !== -1 || key === '' || h.key !== key) continue;
        if ((access & ~h.share) || (h.access & ~share)) return -1; // ERROR_SHARING_VIOLATION
    }
    const exists = key !== '';
    if (disp === 1 && exists) return -1;                      // CREATE_NEW
    if ((disp === 3 || disp === 5) && !exists) return -1;     // OPEN_EXISTING / TRUNCATE_EXISTING
    if (!exists) { key = jsName; CRT_FILES[key] = new Uint8Array(0); }
    else if (disp === 2 || disp === 5) CRT_FILES[key] = new Uint8Array(0); // CREATE_ALWAYS / TRUNCATE
    CRT_FD_HANDLE[fd] = { con: -1, key, access, share, pos: 0 };
    let fl = 0;
    if (oflag & 8) fl |= 4;                                   // O_APPEND
    if ((oflag & 0x4000) || !(oflag & 0x8000)) fl |= 0x10;    // text fd ([0x4e4db5] is 0)
    CRT_FD_FLAGS[fd] = fl;
    return fd;
}

// _read (0x46efd0)(fd, buf, off, n)
function crtReadLow(fd, buf, off, n) {
    if ((fd >>> 0) >= 0x3c) return -1;                        // errno 9
    if (n === 0) return 0;
    const h = CRT_FD_HANDLE[fd];
    if (h === 0) return -1;                                   // ReadFile(NULL) fails
    if (h.con !== -1) throw new Error('crt read: console input is not modelled');
    if (CRT_FD_FLAGS[fd] & 0x10) return crtReadText(fd, h, buf, off, n); // 0x46efe6: text fd -> 0x46f02b
    if (!(h.access & 1)) return -1;                           // ERROR_ACCESS_DENIED
    const data = CRT_FILES[h.key];
    const avail = data.length - h.pos;
    const k = (avail <= 0) ? 0 : ((n < avail) ? n : avail);
    for (let i = 0; i < k; i++) buf[off + i] = data[h.pos + i];
    h.pos += k;
    return k;
}

// _write (0x46ecc0)(fd, buf, off, n)
function crtWriteLow(fd, buf, off, n) {
    if ((fd >>> 0) >= 0x3c) return -1;
    if (n === 0) return 0;
    const h = CRT_FD_HANDLE[fd];
    if (h === 0) return -1;
    if (h.con !== -1) {                                       // console sink (text fd: LF -> CRLF)
        for (let i = 0; i < n; i++) {
            const c = buf[off + i];
            if (c === 0x0a && (CRT_FD_FLAGS[fd] & 0x10)) CRT_CONSOLE.push(0x0d);
            CRT_CONSOLE.push(c);
        }
        return n;
    }
    if (CRT_FD_FLAGS[fd] & 0x10) return crtWriteText(fd, h, buf, off, n); // 0x46ecd6/0x46ed6c: text fd -> 0x46ed79
    if (!(h.access & 2)) return -1;
    let data = CRT_FILES[h.key];
    if (CRT_FD_FLAGS[fd] & 4) h.pos = data.length;            // 0x46ed47: append -> seek end
    const end = h.pos + n;
    if (end > data.length) { const g = new Uint8Array(end); g.set(data); data = g; CRT_FILES[h.key] = data; }
    for (let i = 0; i < n; i++) data[h.pos + i] = buf[off + i];
    h.pos = end;
    return n;
}

// ---- text-mode fd translation (Q-CRT-1; crt-library.md §4 _read / _write) ----
// A fd is text (flag 0x10) when opened without O_BINARY 0x8000 (sopen 0x46e362..0x46e37a). The stdio layer
// always opens with O_BINARY (_openfp 0x46e733 / 0x46e74d / 0x46e7db / 0x46e856 pass 0x83xx / 0x800x) and
// does its own text translation through FILE flag 0x100 (getc 0x46cfaa, putc 0x46cf28), so file fds opened by
// fopen / _fsopen are binary; these paths are the literal ports of the library's text-fd code for any fd that
// carries flag 0x10. Win32 calls inside them are modelled on the CRT_FILES handle like crtReadLow/crtWriteLow:
//   ReadFile  -> crtHandleRead   (returns the byte count, -1 = the call failed)
//   WriteFile -> crtHandleWrite  (writes everything: the host store never runs out of space)
//   SetFilePointer(FILE_CURRENT / FILE_END) -> crtHandleSeek (returns the new position, -1 = 0xffffffff failure)
function crtHandleRead(h, buf, at, n) {
    if (!(h.access & 1)) return -1;                           // ERROR_ACCESS_DENIED
    const data = CRT_FILES[h.key];
    const avail = data.length - h.pos;
    const k = (avail <= 0) ? 0 : ((n < avail) ? n : avail);
    for (let i = 0; i < k; i++) buf[at + i] = data[h.pos + i];
    h.pos += k;
    return k;
}
function crtHandleWrite(h, src, at, n) {
    if (!(h.access & 2)) return -1;                           // ERROR_ACCESS_DENIED
    let data = CRT_FILES[h.key];
    const end = h.pos + n;
    if (end > data.length) { const g = new Uint8Array(end); g.set(data); data = g; CRT_FILES[h.key] = data; }
    for (let i = 0; i < n; i++) data[h.pos + i] = src[at + i];
    h.pos = end;
    return n;
}
function crtHandleSeek(h, dist, method) {
    const np = (method === 2 ? CRT_FILES[h.key].length : h.pos) + dist;
    if (np < 0) return -1;                                    // ERROR_NEGATIVE_SEEK -> 0xffffffff
    h.pos = np;
    return np;
}

// _read text path (0x46f02b..0x46f1bb)(fd, buf, off, n): reads, stops at ^Z (0x1a), drops the CR of every
// CR LF pair (block compaction), refills the gap while not at EOF. Returns the byte count or -1.
function crtReadText(fd, h, buf, off, n) {
    CRT_FD_FLAGS[fd] &= ~1;                                   // 0x46f030: and byte [fd], -2 (clear fd EOF)
    let edi = off;                                            // 0x46f02d: edi = buf
    let ecx = n;
    for (;;) {
        let edx = edi;                                        // 0x46f03a: mov edx, edi
        const r = crtHandleRead(h, buf, edx, ecx);            // 0x46f03c..0x46f04d: ReadFile(handle, edx, ecx, &read)
        if (r < 0) return -1;                                 // 0x46f056 -> 0x46f109: errno 9, -1
        edx += r;                                             // 0x46f05f: add edx, eax
        if (r !== ecx) { CRT_FD_FLAGS[fd] |= 1; ecx = r; }    // 0x46f061..0x46f06c: short read -> fd EOF
        if (ecx === 0) return edi - off;                      // 0x46f06e -> 0x46f1b0
        let z = -1;                                           // 0x46f076..0x46f07b: repne scasb for 0x1a
        for (let i = edi; i < edi + ecx; i++) if (buf[i] === 0x1a) { z = i; break; }
        if (z >= 0) {                                         // 0x46f0d8: dec edi (edi = the ^Z)
            if (!(CRT_FD_FLAGS[fd] & 8)) {                    // 0x46f0d9: not a device
                // 0x46f0e2..0x46f0f9: SetFilePointer(handle, edx - edi, NULL, FILE_CURRENT) — (sic) a positive
                // distance (bytes from the ^Z to the end of the read); failure test is cmp ax, 0xffff.
                const np = crtHandleSeek(h, edx - z, 1);
                if ((np & 0xffff) === 0xffff) return -1;      // 0x46f109: errno 9, -1
            }
            CRT_FD_FLAGS[fd] |= 1;                            // 0x46f0fb: fd EOF
            edx = z;                                          // 0x46f102: data ends at the ^Z
        }
        // 0x46f07d: pop edi (chunk start); CR LF compaction. p = scan pointer (edi), esi = source of the next
        // block (0 = no CR LF pair seen yet), dest = [ebp-0x4] = compaction write pointer.
        let p = edi, esi = 0, dest = 0;
        // 0x46f084..0x46f086: repne scasb with ecx = 0 (data empty after a leading ^Z) leaves ZF = 1 from
        // xor esi, esi, i.e. "found" with edi unchanged.
        let state = (edx === p) ? 0x46f08e : 0x46f086;
        scan: for (;;) {
            switch (state) {
                case 0x46f086: {                              // repne scasb for 0x0d (first pair not yet seen)
                    let q = p;
                    while (q < edx && buf[q] !== 0x0d) q++;
                    if (q >= edx) return edx - off;           // 0x46f088: jne 0x46f1b0 (edi = end)
                    p = q + 1;
                    state = 0x46f08e; continue;
                }
                case 0x46f08e:
                    if (p >= edx) { state = 0x46f11d; continue; } // 0x46f08e: CR is the last byte
                    if (buf[p] !== 0x0a) { state = 0x46f086; continue; } // 0x46f096
                    esi = p;                                  // 0x46f09b: esi = the LF
                    dest = p - 1;                             // 0x46f09d..0x46f0a0: dest = the CR
                    state = 0x46f0a3; continue;
                case 0x46f0a3: {                              // repne scasb for 0x0d (compacting)
                    let q = p;
                    while (q < edx && buf[q] !== 0x0d) q++;
                    if (q >= edx) { p = edx; state = 0x46f17a; continue; } // 0x46f0ab
                    p = q + 1;
                    if (p >= edx) { state = 0x46f11d; continue; } // 0x46f0b1
                    if (buf[p] !== 0x0a) { state = 0x46f0a3; continue; } // 0x46f0b5 (scan resumes at p)
                    const len = p - 1 - esi;                  // 0x46f0ba..0x46f0bd: bytes up to the CR
                    buf.copyWithin(dest, esi, esi + len);     // 0x46f0c4..0x46f0ce: rep movsd / movsb (dest < src)
                    dest += len;                              // 0x46f0d0
                    esi += len + 1;                           // 0x46f0d5: inc esi (skip the CR; next block = the LF)
                    state = 0x46f0a3; continue;               // 0x46f0d6 (edi = the LF)
                }
                case 0x46f11d: {                              // CR at the end of the data
                    if (CRT_FD_FLAGS[fd] & 1) { state = 0x46f17a; continue; } // 0x46f11d: at EOF, keep the CR
                    // 0x46f126..0x46f13d: dec edx; ReadFile(handle, edx, 1, &read) — reads over the CR
                    const r1 = crtHandleRead(h, buf, edx - 1, 1);
                    if (r1 < 0) return -1;                    // 0x46f146 -> errno 9, -1
                    if (r1 === 0) { CRT_FD_FLAGS[fd] |= 1; state = 0x46f17a; continue; } // 0x46f173
                    if (buf[p - 1] === 0x0a) { state = 0x46f17a; continue; } // 0x46f14f: CR LF across reads
                    buf[p - 1] = 0x0d;                        // 0x46f155: put the CR back
                    const np = crtHandleSeek(h, -1, 1);       // 0x46f159..0x46f166: SetFilePointer(-1, FILE_CURRENT)
                    if ((np & 0xffff) === 0xffff) return -1;  // 0x46f16b: cmp ax, 0xffff -> errno 9
                    state = 0x46f17a; continue;
                }
                case 0x46f17a: {
                    if (esi === 0) return p - off;            // 0x46f17a: no pair -> eax = edi - buf
                    const len = p - esi;                      // 0x46f17f..0x46f192: move the tail block
                    buf.copyWithin(dest, esi, p);
                    const srcEnd = esi + len;                 // esi after rep movs
                    dest += len;                              // edi after rep movs
                    if (CRT_FD_FLAGS[fd] & 8) return dest - off; // 0x46f194: device
                    const gap = srcEnd - dest;                // 0x46f19d..0x46f19f: bytes removed
                    if (gap === 0) return dest - off;         // 0x46f1a1
                    if (CRT_FD_FLAGS[fd] & 1) return dest - off; // 0x46f1a3: at EOF
                    edi = dest; ecx = gap;                    // 0x46f1aa: je 0x46f03a (refill the gap)
                    break scan;
                }
                default:
                    throw new Error('crt read: bad text state');
            }
        }
    }
}

// _write text path (0x46ed47..0x46eee9)(fd, buf, off, n): append seek, then LF -> CR LF through a
// GlobalAlloc temp buffer (n + LF count + 4) & ~3. Returns n, the source bytes written, or -1.
function crtWriteText(fd, h, buf, off, n) {
    if (CRT_FD_FLAGS[fd] & 4) {                               // 0x46ed47: append
        const np = crtHandleSeek(h, 0, 2);                    // 0x46ed50..0x46ed5f: SetFilePointer(0, FILE_END)
        if ((np & 0xffff) === 0xffff) return -1;              // 0x46ed66: cmp ax, 0xffff -> errno 9, -1
    }
    let lf = 0;                                               // 0x46ed7c..0x46ed8c: count LFs (repne scasb)
    for (let i = 0; i < n; i++) if (buf[off + i] === 0x0a) lf++;
    if (lf === 0) {                                           // 0x46ed8f -> 0x46ecdf: direct WriteFile
        const w = crtHandleWrite(h, buf, off, n);
        if (w < 0) return -1;                                 // 0x46ed0e: errno 9, -1
        if (w === 0) return -1;                               // 0x46ed15 -> 0x46ed36: errno 0x1c, -1
        return w;
    }
    let size = n + lf;                                        // 0x46ed9c..0x46eda5 (jb -> errno 9)
    if (size > 0xffffffff) return -1;
    size += 4;                                                // 0x46eda7..0x46edaa
    if (size > 0xffffffff) return -1;
    size = size & ~3;                                         // 0x46edb0
    const tmp = new Uint8Array(size);                         // 0x46edb3..0x46edb7: GlobalAlloc(0, size)
    const limit = size - 1;                                   // 0x46edcd..0x46edd0: [ebp-8] = tmp + size - 1
    let esi = off;                                            // 0x46edd3
    let ecx = n;                                              // 0x46edd6
    let last = 0;                                             // 0x46edd9: [ebp-0x14]
    let edi = 0;                                              // tmp cursor (index into tmp)
    for (;;) {
        let edx = edi;                                        // 0x46eddd
        let k = 0, found = false;                             // 0x46eddf..0x46ede3: repne scasb for LF
        while (k < ecx) { const c = buf[esi + k]; k++; if (c === 0x0a) { found = true; break; } }
        if (!found) last = 1;                                 // 0x46ee1c
        let rem = ecx - k;                                    // 0x46ede7: [ebp-0x4]
        const len = k;                                        // 0x46edea..0x46edec: chunk incl. its LF
        edi = edx;                                            // 0x46edee
        edx += len;                                           // 0x46edf0
        if (edx > limit) {                                    // 0x46edf2 -> 0x46ee22: does not fit
            const c2 = limit - edi;
            if (c2 > 0) {                                     // 0x46ee27: jbe skips the copy
                for (let i = 0; i < c2; i++) tmp[edi + i] = buf[esi + i];
                esi += c2; edi += c2;
            }
            rem += edx - edi;                                 // 0x46ee37..0x46ee39
        } else if (last === 1) {                              // 0x46edf7 -> 0x46ee29: final chunk, no LF
            for (let i = 0; i < len; i++) tmp[edi + i] = buf[esi + i];
            esi += len; edi += len;
            rem += edx - edi;                                 // 0x46ee37..0x46ee39 (adds 0)
        } else {
            for (let i = 0; i < len; i++) tmp[edi + i] = buf[esi + i]; // 0x46edfd..0x46ee09
            esi += len; edi += len;
            tmp[edi - 1] = 0x0d; tmp[edi] = 0x0a;             // 0x46ee0b: mov word [edi-1], 0x0a0d
            edi++;                                            // 0x46ee12
            ecx = rem;                                        // 0x46ee13
            if (ecx !== 0) continue;                          // 0x46ee18: jne 0x46eddd
        }
        // 0x46ee3c..0x46ee67: WriteFile(handle, tmp, edi - tmp, &written)
        const cnt = edi;
        const w = crtHandleWrite(h, tmp, 0, cnt);
        if (w < 0) return -1;                                 // 0x46ee70 -> 0x46eec5: errno 9, -1 (GlobalFree)
        const unw = cnt - w;                                  // 0x46ee75: sub ecx, eax
        if (unw === 0) {
            if (rem === 0) return n;                          // 0x46ee7e -> 0x46eed6: eax = n (GlobalFree)
            edi = 0; ecx = rem;                               // 0x46ee80..0x46ee83: jmp 0x46eddd
            continue;
        }
        // 0x46ee96..0x46eeb7: partial write — count the LFs after the first unwritten byte (dec dx, 16 bit),
        // eax = n - [ebp-4] - edx; 0 -> errno 0x1c, -1. (The host store never writes partially.)
        let edxv = unw;                                       // 0x46ee9e: mov edx, ecx
        let c = unw - 1, q = w + 1, zf = 0;                   // 0x46ee98..0x46eea0
        if (c !== 0) {
            for (;;) {
                if (c > 0) {                                  // repne scasb (ecx = 0: no-op, ZF unchanged)
                    zf = 0;
                    while (c > 0) { const b = tmp[q]; q++; c--; if (b === 0x0a) { zf = 1; break; } }
                }
                if (!zf) break;                               // 0x46eea7: jne 0x46eead
                const lo = ((edxv & 0xffff) - 1) & 0xffff;    // 0x46eea9: dec dx (sets ZF)
                edxv = ((edxv & 0xffff0000) | lo) >>> 0;
                zf = (lo === 0) ? 1 : 0;
            }
        }
        const eax = (n - rem - edxv) | 0;                     // 0x46eeaf..0x46eeb5
        if (eax === 0) return -1;                             // 0x46eeb9: errno 0x1c, -1
        return eax;
    }
}

// lseek (0x46e434)(fd, off, whence): SetFilePointer
function crtLseekLow(fd, off, whence) {
    const h = CRT_FD_HANDLE[fd];
    if (h === 0 || h.con !== -1) return -1;
    off = off | 0;
    let np;
    if (whence === 0) np = off;
    else if (whence === 1) np = h.pos + off;
    else if (whence === 2) np = CRT_FILES[h.key].length + off;
    else return -1;
    if (np < 0) return -1;                                    // ERROR_NEGATIVE_SEEK
    h.pos = np;
    return np;
}

// close (0x46e3a4)(fd)
function crtCloseLow(fd) {
    if (fd < 0 || fd >= 0x3c) return -1;
    crtNotifyPersist(fd);                                     // host hook (§9 persistence), no CRT effect
    const h = CRT_FD_HANDLE[fd];
    CRT_FD_FLAGS[fd] = 0;
    CRT_FD_HANDLE[fd] = 0;
    return (h === 0) ? -1 : 0;                                // CloseHandle(NULL) fails
}

// isatty (0x4721e4): GetFileType(handle) == FILE_TYPE_CHAR
function crtIsatty(fd) {
    const h = CRT_FD_HANDLE[fd];
    // UNVERIFIED: the std handles (fds 0..2, see CRT_FD_HANDLE) are treated as FILE_TYPE_CHAR; the real
    // GetFileType result in a GUI-subsystem process is host-dependent. It only selects stdout/stderr buffering.
    return (h !== 0 && h.con !== -1) ? 1 : 0;
}

// _iob (0x49fc38): 60 FILE records { ptr, cnt, base, flag, fd, -, bufsiz, tmpnum }. ptr is an
// index into base (a Uint8Array) — base + ptr in the original.
const CRT_IOB = [];
for (let i = 0; i < 60; i++) {
    CRT_IOB.push({ field_0x0: 0, field_0x4: 0, field_0x8: 0, field_0xc: 0, field_0x10: 0,
                   field_0x14: 0, field_0x18: 0, field_0x1c: 0 });
}
CRT_IOB[0].field_0xc = 1; CRT_IOB[0].field_0x10 = 0;           // stdin  (image 0x49fc38)
CRT_IOB[1].field_0xc = 2; CRT_IOB[1].field_0x10 = 1;           // stdout (0x49fc58)
CRT_IOB[2].field_0xc = 6; CRT_IOB[2].field_0x10 = 2;           // stderr (0x49fc78): unbuffered
const CRT_UNBUF = CRT_IOB.map(() => new Uint8Array(1));       // 0x4e46a4 + slot: 1-byte buffers

// setvbuf (sub_46de9c)(fp, buf, mode, size)
function crtSetvbuf(fp, buf, mode, size) {
    crtFreebuf(fp);
    if (mode === 4) { fp.field_0x8 = CRT_UNBUF[CRT_IOB.indexOf(fp)]; size = 1; }
    else if (mode === 0x40 || mode === 0) {
        fp.field_0x8 = buf;
        if (!buf) {
            const b = malloc(size);                       // malloc(size)
            fp.field_0x8 = b;
            if (!b) return -1;
            fp.field_0xc |= 8;
        }
    } else return -1;
    fp.field_0x0 = 0;
    fp.field_0xc = (fp.field_0xc & ~0x44) | mode;
    fp.field_0x18 = size;
    return 0;
}

// sub_46df34: release the stream buffer
function crtFreebuf(fp) {
    if ((fp.field_0xc & 8) && fp.field_0x8) { free(fp.field_0x8); fp.field_0xc &= ~8; }
    fp.field_0x0 = 0; fp.field_0x8 = 0; fp.field_0x18 = 0; fp.field_0x4 = 0;
}

// sub_46de74: flush every line-buffered stream
function crtFlushLineBuffered() {
    for (const fp of CRT_IOB) if ((fp.field_0xc & 0x83) && (fp.field_0xc & 0x40)) fflush(fp);
}

// _filbuf (sub_46e0b0)(fp): 0 = buffer refilled, -1 = EOF/error
function crtFilbuf(fp) {
    if (fp.field_0xc & 0x80) { fp.field_0xc &= ~2; fp.field_0xc |= 1; }
    if ((fp.field_0xc & 0x31) !== 1) { fp.field_0x4 = 0; return -1; } // 0x46e136
    if (!fp.field_0x8) {
        let mode = fp.field_0xc & 0x44;
        if (mode & 4) crtSetvbuf(fp, 0, 4, 1);
        else {
            if (crtIsatty(fp.field_0x10)) mode = 0x40;
            if (crtSetvbuf(fp, 0, mode, 0x4000) !== 0) crtSetvbuf(fp, 0, 4, 1);
        }
    }
    if (fp.field_0xc & 0x44) crtFlushLineBuffered();          // 0x46e0f7
    fp.field_0x0 = 0;
    const n = crtReadLow(fp.field_0x10, fp.field_0x8, 0, fp.field_0x18);
    fp.field_0x4 = n;
    if (n > 0) return 0;
    if (n === 0) { fp.field_0xc |= 0x10; if (fp.field_0xc & 0x80) fp.field_0xc &= ~0x20; }
    else fp.field_0xc |= 0x20;
    fp.field_0x4 = 0;
    return -1;
}

// _fgetc_nolock (sub_46cfaa)(fp)
function crtGetcNolock(fp) {
    if (!fp) return -1;                                       // 0x46cfae
    for (;;) {
        fp.field_0x4 = (fp.field_0x4 - 1) | 0;
        if (fp.field_0x4 < 0 && fp.field_0x4 === -1) {        // 0x46cfba / 0x46cfd3
            if (crtFilbuf(fp) === 0) continue;
            return -1;
        }
        // UNVERIFIED: cnt < -1 reads the stale buffer byte here, as the original does
        if (!fp.field_0x8) throw new Error('crt getc: no stream buffer (the original dereferences NULL)');
        const c = fp.field_0x8[fp.field_0x0++];               // movzx eax, byte [ptr]; ptr++
        if (fp.field_0xc & 0x100) {                           // text mode
            if (c === 0x0d) continue;                         // drop CR
            if (c === 0x1a) { fp.field_0xc |= 0x10; fp.field_0x4 = 0; return -1; } // ^Z = EOF
        }
        return c;
    }
}

// ungetc (sub_46b00c)(c, fp)
function crtUngetc(c, fp) {
    if ((fp.field_0xc & 0x32) || c === -1 || !fp.field_0x8) return -1; // write / EOF / error / no buffer
    if (fp.field_0x0 !== 0) fp.field_0x0--;                   // ptr != base -> ptr--
    fp.field_0x8[fp.field_0x0] = c & 0xff;
    fp.field_0x4 = (fp.field_0x4 + 1) | 0;
    return c;
}

// _flsbuf (sub_46df64)(c, fp)
function crtFlsbuf(c, fp) {
    if (fp.field_0xc & 0x200) { crtLseekLow(fp.field_0x10, 0, 2); fp.field_0xc &= ~0x200; } // append
    if (fp.field_0xc & 0x80) { fp.field_0xc &= ~1; fp.field_0xc |= 2; }
    if ((fp.field_0xc & 0x32) !== 2) { fp.field_0x4 = 0; return -1; } // 0x46e07c
    let unbuffered = (fp.field_0xc & 4) !== 0;
    if (!unbuffered && !fp.field_0x8) {                       // 0x46dfec
        let mode = fp.field_0xc & 0x44;
        if (crtIsatty(fp.field_0x10)) mode = 0x40;
        if (crtSetvbuf(fp, 0, mode, 0x4000) !== 0) { crtSetvbuf(fp, 0, 4, 1); unbuffered = true; }
    } else if (!unbuffered) {                                 // 0x46e08e: flush the full buffer
        const n = fp.field_0x0;
        if (n !== 0 && crtWriteLow(fp.field_0x10, fp.field_0x8, 0, n) !== n) {
            fp.field_0xc |= 0x20; fp.field_0x4 = 0; return -1;
        }
    }
    if (unbuffered) {                                         // 0x46dfb7: write the byte directly
        if (crtWriteLow(fp.field_0x10, [c & 0xff], 0, 1) !== 1) { fp.field_0xc |= 0x20; fp.field_0x4 = 0; return -1; }
        fp.field_0x4 = 0;
        return c & 0xff;
    }
    fp.field_0x0 = 0;                                         // 0x46e049
    fp.field_0x8[fp.field_0x0++] = c & 0xff;
    fp.field_0x4 = (fp.field_0x18 - 1) | 0;
    return c & 0xff;
}

function crtPutRaw(c, fp) {                                   // 0x46cf3e
    fp.field_0x4 = (fp.field_0x4 - 1) | 0;
    if (fp.field_0x4 < 0) return crtFlsbuf(c, fp);
    fp.field_0x8[fp.field_0x0++] = c;
    return c;
}

// stream putc 0x46cf28(c, fp): text mode writes CR before LF; line-buffered flushes after LF.
function crtPutc(c, fp) {
    c = c & 0xff;                                             // movzx eax, byte [esp+4]
    if (!fp) return -1;
    if (c === 0x0a) {
        if (fp.field_0xc & 0x100) crtPutRaw(0x0d, fp);
        if (fp.field_0xc & 0x40) {
            const r = crtPutRaw(0x0a, fp);
            if (fflush(fp) !== 0) return -1;
            return r;
        }
    }
    return crtPutRaw(c, fp);
}

// _openfp (sub_46e6bc) / _fsopen worker (sub_46eaec): shared body. shflag 0x40 for fopen.
function crtOpenfp(fp, name, mode, shflag, isFs) {
    if (!name || !fp || cbyte(crtB(name), 0) === 0) return 0; // 0x46e6d8..0x46e6e4
    if (isFs && shflag === 0) return 0;                       // 0x46eb15
    const m = crtB(mode);
    let mi = 0;
    let fl = 0x100, append = 0;
    const c0 = csbyte(m, mi++);
    if (c0 === 0x72) fl = 0x101;                              // 'r'
    else if (c0 === 0x61) { append = 1; fl = 0x302; }         // 'a'
    else if (c0 === 0x77) fl = 0x102;                         // 'w'
    else return 0;
    for (;;) {                                                // 0x46e6ff: '+' / 'b' only
        const c = csbyte(m, mi);
        if (c === 0x2b) fl |= 0x80;
        else if (c === 0x62) fl &= ~0x100;
        else break;
        mi++;
    }
    let fd;
    const create = (acc) => crtOpenLow(name, acc | 0x8300, shflag); // 0x46e733 / 0x46eb69
    if (fl & 0x80) {
        if ((fl & 2) && !append) fd = create(2);              // "w+"
        else {
            fd = crtOpenLow(name, 0x8002, shflag);            // "r+" / "a+"
            if (fd === -1) { if (fl & 2) fd = create(2); }
            else if (append && crtLseekLow(fd, 0, 2) === -1) { crtCloseLow(fd); return 0; }
        }
    } else if (fl & 2) {
        if (!append) fd = create(1);                          // "w"
        else {
            fd = crtOpenLow(name, 0x8001, shflag);            // "a"
            if (fd === -1) fd = create(1);
            else if (crtLseekLow(fd, 0, 2) === -1) { crtCloseLow(fd); return 0; }
        }
    } else fd = crtOpenLow(name, 0x8000, shflag);             // "r"
    fp.field_0x10 = fd;
    if (fd === -1) return 0;
    if (fl & 0x80) fl &= ~3;
    fp.field_0xc = fl;
    fp.field_0x4 = 0; fp.field_0x8 = 0; fp.field_0x0 = 0;
    return fp;
}

// Port of sub_46af58 — CRT fopen (crt-library.md §3.1/§3.8); disasm 0x46af58
// First _iob slot with (flag & 0x83) == 0 (stdin/stdout/stderr are in use); none -> NULL.
/** CRT fopen: opens a file in the first free _iob slot, or returns NULL. */
export function fopen(path, mode) {
    for (const fp of CRT_IOB) {
        if ((fp.field_0xc & 0x83) === 0) return crtOpenfp(fp, path, mode, 0x40, false);
    }
    return 0;                                                 // errno 24
}

// Port of sub_46b1ec — CRT _fsopen (crt-library.md §3.1); disasm 0x46b1ec (worker 0x46eaec)
/** CRT _fsopen: opens a file with a sharing mode in the first free _iob slot. */
export function fsopen(path, mode, shareFlag) {
    for (const fp of CRT_IOB) {
        if ((fp.field_0xc & 0x83) === 0) return crtOpenfp(fp, path, mode, shareFlag, true);
    }
    return 0;
}

// Port of sub_46cf88 — CRT fgetc (crt-library.md §3.1); disasm 0x46cf88 (lock; 0x46cfaa)
/** CRT fgetc: reads one byte from a stream, or -1 at EOF. */
export function fgetc(fp) {
    return crtGetcNolock(fp);
}

// Port of sub_46b2c8 — CRT fgets (crt-library.md §3.1); disasm 0x46b2c8
// Stores up to n-1 chars (keeps '\n'); NULL with buf untouched if EOF before any char; NULL if
// the error flag is set.
/** CRT fgets: reads a line (keeping newline) of up to maxLen-1 chars into buf. */
export function fgets(buf, maxLen, fp) {
    const b = crtB(buf);
    let i = 0, left = (maxLen - 1) | 0;
    if (left > 0) {
        for (;;) {
            const c = crtGetcNolock(fp);
            if (c === -1) { if (i === 0) return 0; break; }   // 0x46b311
            crtWr(b, i, c);
            if (c === 0x0a) { i++; break; }
            i++; left--;
            if (left <= 0) break;
        }
    }
    crtWr(b, i, 0);                                           // 0x46b315
    if (fp.field_0xc & 0x20) return 0;
    return buf;
}

// Port of sub_46b614 — CRT fread (crt-library.md §3.1); disasm 0x46b614
// A struct / FieldPtr / ElemPtr buffer whose range is not a byte view (§12b) is read into a byte
// snapshot and the bytes actually stored are deserialized into it (crtStoreBytes).
/** CRT fread: reads count items of size bytes; returns whole items read. */
export function fread(buf, size, n, fp) {
    const X = crtStructBuf(buf, Math.imul(size >>> 0, n) >>> 0);
    if (X === 0) return crtFread(crtB(buf), size, n, fp, 0);
    const tmp = new Uint8Array(Math.imul(size >>> 0, n) >>> 0), got = { k: 0 };
    const r = crtFread(tmp, size, n, fp, got);
    crtStoreBytes(buf, tmp, got.k);
    return r;
}
// crtWr that also records the byte count stored (got.k) for a struct fread
function crtWrN(b, i, v, got) {
    crtWr(b, i, v);
    if (got !== 0 && i >= got.k) got.k = i + 1;
}
// fread body (0x46b614..): b = byte destination; got = 0 or { k } (bytes stored)
function crtFread(b, size, n, fp, got) {
    size = size >>> 0;
    const total = Math.imul(size, n) >>> 0;
    if (total === 0) return 0;                                // 0x46b637
    let k = 0;
    if (fp.field_0xc & 0x100) {                               // text: char by char via getc
        for (;;) {
            const c = crtGetcNolock(fp);
            if (c === -1) return Math.floor(k / size);
            crtWrN(b, k++, c, got);
            if (k >= total) return n;
        }
    }
    if (fp.field_0xc & 4) {                                   // unbuffered: direct read
        if (fp.field_0xc & 0x80) { fp.field_0xc &= ~2; fp.field_0xc |= 1; }
        if ((fp.field_0xc & 0x31) !== 1) return 0;
        crtFlushLineBuffered();
        const tmp = new Uint8Array(total);
        const r = crtReadLow(fp.field_0x10, tmp, 0, total);
        if (r > 0) { for (let i = 0; i < r; i++) crtWrN(b, i, tmp[i], got); return Math.floor(r / size); }
        if (r === 0) { fp.field_0xc |= 0x10; if (fp.field_0xc & 0x80) fp.field_0xc &= ~0x20; }
        else fp.field_0xc |= 0x20;
        return 0;
    }
    let rem = total;                                          // 0x46b70a: buffered binary
    for (;;) {
        while (fp.field_0x4 === 0) {
            if (crtFilbuf(fp) === -1) return Math.floor(k / size);
        }
        const m = ((fp.field_0x4 >>> 0) > rem) ? rem : fp.field_0x4;
        for (let i = 0; i < m; i++) crtWrN(b, k + i, fp.field_0x8[fp.field_0x0 + i], got);
        fp.field_0x0 += m; fp.field_0x4 = (fp.field_0x4 - m) | 0; k += m; rem -= m;
        if (rem === 0) return n;
    }
}

// Port of sub_46cdd8 — CRT fwrite (crt-library.md §3.1); disasm 0x46cdd8
// A struct / FieldPtr / ElemPtr buffer whose range is not a byte view is written from its serialized
// byte image (crtSerialize, §12b).
/** CRT fwrite: writes count items of size bytes; returns whole items written. */
export function fwrite(buf, size, n, fp) {
    const X = crtStructBuf(buf, Math.imul(size >>> 0, n) >>> 0);
    const b = (X === 0) ? crtB(buf) : crtSerialize(X, Math.imul(size >>> 0, n) >>> 0);
    size = size >>> 0;
    const total = Math.imul(size, n) >>> 0;
    if (fp.field_0xc & 0x100) {                               // text: putc each byte
        for (let k = 0; k < total; k++) {
            if (crtPutc(cbyte(b, k), fp) === -1) return Math.floor(k / size);
        }
        return n;
    }
    if (fp.field_0xc & 4) {                                   // unbuffered: direct write
        if (fp.field_0xc & 0x80) { fp.field_0xc &= ~1; fp.field_0xc |= 2; }
        if ((fp.field_0xc & 0x32) !== 2) return 0;
        if (total === 0) return n;
        const tmp = new Uint8Array(total);
        for (let k = 0; k < total; k++) tmp[k] = cbyte(b, k);
        const r = crtWriteLow(fp.field_0x10, tmp, 0, total);
        if (r !== total) { fp.field_0xc |= 0x20; return Math.floor((r >>> 0) / size); }
        return n;
    }
    let k = 0, rem = total;                                   // 0x46ce8f: buffered binary
    while (rem !== 0) {
        if (fp.field_0x4 === 0) {
            if (crtFlsbuf(cbyte(b, k), fp) === -1) return Math.floor(k / size);
            rem--; k++;
            continue;
        }
        const m = ((fp.field_0x4 >>> 0) > rem) ? rem : fp.field_0x4;
        for (let i = 0; i < m; i++) fp.field_0x8[fp.field_0x0 + i] = cbyte(b, k + i);
        fp.field_0x0 += m; fp.field_0x4 = (fp.field_0x4 - m) | 0; rem -= m; k += m;
    }
    return n;
}

// Port of sub_46b24c — CRT fflush (crt-library.md §3.1); disasm 0x46b24c
/** CRT fflush: writes a stream's pending buffer (NULL flushes all streams). */
export function fflush(fp) {
    if (!fp) {                                                // flushall 0x46eeec; result is always 0
        for (const f of CRT_IOB) if (f.field_0xc & 0x83) fflush(f);
        return 0;
    }
    if ((fp.field_0xc & 0x26) === 2 && fp.field_0x8) {
        const n = fp.field_0x0;
        if (n !== 0 && crtWriteLow(fp.field_0x10, fp.field_0x8, 0, n) !== n) fp.field_0xc |= 0x20;
        if (n !== 0) crtNotifyPersist(fp.field_0x10);         // host hook (§9 persistence), no CRT effect
        fp.field_0x4 = 0;
        fp.field_0x0 = 0;
    } else fp.field_0x4 = 0;                                  // 0x46b2a8 (also for read streams)
    return (fp.field_0xc & 0x20) ? -1 : 0;
}

// Port of sub_46b05c — CRT fseek (crt-library.md §3.1); disasm 0x46b05c
/** CRT fseek: repositions a stream, clearing EOF/error; 0 on success, -1 on error. */
export function fseek(fp, offset, whence) {
    offset = offset | 0;
    fp.field_0xc &= ~0x30;                                    // clear EOF / error
    const kind = fp.field_0xc & 0x83;
    if (kind === 2) fflush(fp);
    else if (kind === 0x82 || kind === 0x80) { fflush(fp); fp.field_0xc &= ~2; fp.field_0x0 = 0; }
    else if (kind === 1 || kind === 0x81) {
        if (kind === 0x81) fp.field_0xc &= ~1;
        else if (!(fp.field_0xc & 4) && fp.field_0x8 && whence < 2 && fp.field_0x4 !== 0) {
            const cnt = fp.field_0x4;                         // 0x46b10a: seek inside the buffer
            let rel = offset;
            if (whence !== 1) rel = (offset - ((crtLseekLow(fp.field_0x10, 0, 1) - cnt) | 0)) | 0;
            if (!(rel > cnt) && !(fp.field_0x0 < -rel)) {
                fp.field_0x4 = (fp.field_0x4 - rel) | 0;
                fp.field_0x0 += rel;
                return 0;
            }
        }
        if (whence === 1) offset = (offset - fp.field_0x4) | 0;     // 0x46b158
        fp.field_0x0 = 0;
    } else return -1;                                         // 0x46b16a
    fp.field_0x4 = 0;                                         // 0x46b0b5
    if (crtLseekLow(fp.field_0x10, offset, whence) === -1) return -1;
    return 0;
}

// Port of sub_46b174 — CRT ftell (crt-library.md §3.1); disasm 0x46b174
/** CRT ftell: current stream position adjusted for buffered data, or -1. */
export function ftell(fp) {
    const f = fp.field_0xc;
    if (!(f & 0x83)) return -1;                               // errno 9
    let pos = crtLseekLow(fp.field_0x10, 0, 1);
    if (pos === -1) return -1;
    if (f & 1) pos = (pos - fp.field_0x4) | 0;
    else if ((f & 6) === 2 && fp.field_0x8) pos = (pos + fp.field_0x0) | 0;
    return pos;
}

// Port of sub_404b90 — CRT feof (crt-library.md §2.2); disasm 0x404b90
/** CRT feof: nonzero if the stream's EOF flag is set. */
export function feof(fp) {
    return fp.field_0xc & 0x10;                               // 0x404b96..0x404b99
}

// Port of sub_46ae64 — CRT fclose (crt-library.md §3.1); disasm 0x46ae64
/** CRT fclose: flushes and closes a stream, then clears its FILE record. */
export function fclose(fp) {
    if (!fp) return -1;                                       // 0x46ae70
    let r = 0;
    if (fp.field_0xc & 0x83) {
        if (!(fp.field_0xc & 4)) r = fflush(fp);
        r |= crtCloseLow(fp.field_0x10);
    } else r = -1;
    if (fp.field_0x1c) throw new Error('crt fclose: temporary-file removal (tmpnum) is not ported');
    fp.field_0x1c = 0;
    crtFreebuf(fp);
    fp.field_0x0 = 0; fp.field_0x4 = 0; fp.field_0x8 = 0; fp.field_0xc = 0;   // memset(fp, 0, 0x20)
    fp.field_0x10 = 0; fp.field_0x14 = 0; fp.field_0x18 = 0; fp.field_0x1c = 0;
    return r;
}

// ===================================================================================
// Floating point (§3.5) and pow (decision 2026-10-12)
// ===================================================================================

// Port of sub_46c675 — CRT (double)(uint32)EAX, software (crt-library.md §3.5); disasm 0x46c675
// Exact. ABI note: _abi.json lists the result as eax, but the routine returns the double in
// EDX:EAX, which sub_469ecf then loads; per crt-library.md §3.1 the pair is one JS number.
/** CRT software conversion of an unsigned 32-bit integer to double. */
export function crtUint32ToDouble(eax) {
    return eax >>> 0;
}

// Port of sub_469ecf — CRT fld qword EDX:EAX (crt-library.md §3.1); disasm 0x469ecf
// ABI note: _abi.json shows no params (the EDX:EAX read is a push/fld); per crt-library.md §3.1
// the EDX:EAX pair is the one JS double produced by sub_46c675. Returns ST0 as an X87 (§12a).
/** CRT helper loading the EDX:EAX double onto the x87 stack as an X87 value. */
export function crtLoadDouble(x) {
    return fromDouble(x);                                     // 0x469ecf..0x469ed1: push edx; push eax; fld qword [esp]
}

// Port of sub_46c68a — CRT (uint32)trunc(double EDX:EAX), software (crt-library.md §3.5); disasm 0x46c68a
// Params per _abi.json: (edx, eax) = high / low dword of the double.
//   sign bit set -> 0 (raise invalid, 0x46c697..0x46c6b0); +-0 -> 0; +inf/NaN -> eax unchanged
//   (low dword; 0x46c74c); |x| < 1 -> 0; x < 2^32 -> trunc(x); x >= 2^32 -> invalid, returns
//   the low dword shifted left by 11 (mantissa alignment of 0x46c330: shl eax,0xb) — resolves Q4.
/** CRT software truncation of a double (given as two dwords) to uint32. */
export function crtDoubleToUint32(highDword, lowDword) {
    highDword = highDword >>> 0; lowDword = lowDword >>> 0;
    if (highDword & 0x80000000) return 0;
    const e = highDword & 0x7ff00000;
    if (e === 0x7ff00000) return lowDword;                         // classes 2/3/4 -> 0x46c74c
    if (e === 0) return 0;                                    // zero (0x46c748) / denormal (< 1)
    const x = crtBitsDbl(lowDword, highDword);
    if (x < 1) return 0;                                      // 0x46c72f
    if ((e >>> 20) - 0x3ff > 0x1f) return (lowDword << 11) >>> 0;  // 0x46c6ec: ja 0x46c74c
    return Math.trunc(x) >>> 0;
}

// Port of sub_469efb — CRT ST0 -> int32, chop (crt-library.md §3.5); disasm 0x469efb
// ABI note: the operand is ST0 (_abi.json x87_in 1), passed as the one JS argument, an X87 value
// (§12a). 0x469f04: fldcw [0x49f36c] (RC = chop); 0x469f0a: fistp dword. NaN / inf / out of range ->
// 0x80000000 (integer indefinite).
/** CRT _ftol: truncates ST0 to int32 (0x80000000 when invalid). */
export function crtFtol(x87Value) {
    return x87Value.toInt32Trunc();
}

// Port of sub_469eda — CRT ST0 -> uint16, chop (crt-library.md §3.5); disasm 0x469eda
// ST0 is an X87 value (§12a; ABI note as sub_469efb). 0x469ee3: fldcw [0x49f36c] (RC = chop);
// 0x469ee9: fistp word; 0x469eed: movzx. Out of [-32768,32767] / NaN / inf -> 0x8000.
/** CRT helper truncating ST0 to a 16-bit word (0x8000 when invalid). */
export function crtFtoUint16(x87Value) {
    return x87Value.toUint16Trunc();
}

// Port of sub_46ba5c — CRT floor (crt-library.md §3.1); disasm 0x46ba5c (-> 0x46da9c frndint RC=down)
// Params per _abi.json: (eax, s0, s1). eax: the ABI tool flags it because 0x46da9c writes only
// AH before tail-jumping to 0x46daa2; it is never consumed (0x46dab0 overwrites AL first).
// s0 / s1 = low / high dword of the double. Returns ST0 as an X87 (§12a).
/** CRT floor: rounds a double (given as two dwords) down, returning an X87 value. */
export function crtFloor(lowDword, highDword) {
    // 0x46daa5: fld qword [s0:s1]; 0x46dab5..0x46dabf: RC = down (ah = 4); frndint
    return floorDown(fromDouble(crtBitsDbl(lowDword, highDword)));
}

// double classification sub_46c5c9: 0 normal/denormal, 1 zero, 2 inf, 3 sNaN, 4 qNaN.
function crtFpClass(x) {
    const [lo, hi] = crtDblBits(x);
    if ((hi & 0x7fffffff) === 0 && lo === 0) return 1;
    if ((hi & 0x7ff00000) !== 0x7ff00000) return 0;
    if (hi & 0x80000) return 4;
    return (((hi & 0x7ffff) | lo) !== 0) ? 3 : 2;
}

// sub_469f58: y is an odd integer — y == truncf((float)y) and |fmod(t, 2)| == 1.
function crtIsOddInt(y) {
    const f = toFloat32(fromDouble(y));                       // 0x469f66..0x469f6d: fld qword y; fstp dword
    // sub_46babc(f): rint with RC = chop (0x46bac4 push 0xc00), fstp dword, fld dword (0x46bad7..0x46bae4).
    // The chopped value of a binary32 is itself a binary32, so both roundings are exact.
    const T = fromDouble(Math.trunc(f));
    const t = toDouble(T);                                    // 0x469f79: fst qword [esp+0xc]
    let sw = fcomSW(fromDouble(y), T);                        // 0x469f7d..0x469f85: fld qword y; fucompp
    if ((sw & 0x4400) !== 0x4000) return 0;                   // 0x469f86 / 0x469f88: jne / jp -> 0
    // sub_46baec(t, 2.0) = fmod (0x46bd60), ported as the exact JS % (as in wave 1).
    const r = fromDouble(t % 2);
    sw = fcomSW(fromInt32(1), abs(r));                        // 0x469fa1..0x469fa9: fabs; fld1; fucompp
    return ((sw & 0x400) === 0 && (sw & 0x4000) !== 0) ? 1 : 0; // 0x469faa: jp -> 0; 0x469fac: je -> 1
}

function crtPowError(addr) {
    // crt-internal _matherr / error-result paths (sub_46d9bc, sub_46da2c, sub_46ba70); never
    // reached by the game, which always passes y = 2.0 and finite x (crt-library.md §3.5).
    throw new Error('unported pow error path 0x' + addr.toString(16));
}

// Port of sub_469fd4 — CRT pow (crt-library.md §3.5, decision 2026-10-12); disasm 0x469fd4
// pow(x, y), x/y are doubles (qword slots s0/s2). Dispatch table 0x49f39c[class(y)+5*class(x)].
// Returns ST0 as an X87 80-bit value so callers keep the 80-bit add/fsqrt of the original.
/** CRT pow: base raised to exponent with x87 special-case dispatch; returns X87. */
export function pow(x, exponent) {
    const cx = crtFpClass(x), cy = crtFpClass(exponent);
    // ftst of a qword operand + fnstsw/sahf (§12a): ja = (sw & 0x4100) === 0, jbe = !ja, jp = (sw & 0x400) !== 0.
    const tst = (v) => fcomSW(fromDouble(v), fromInt32(0));
    const ja = (sw) => (sw & 0x4100) === 0;
    if (cy === 1) return fromInt32(1);                        // 0x46a325: fld1 (every row, y = +-0)
    switch (cx) {
        case 0:
            if (cy === 0) {                                   // 0x46a00b
                // 0x46a00b..0x46a018: fld qword y; fld1; fucompp; jne / jp 0x46a023
                if ((fcomSW(fromInt32(1), fromDouble(exponent)) & 0x4400) === 0x4000) return fromDouble(x); // 0x46a01a
                let sw = tst(x);                              // 0x46a025..0x46a02e: fld qword x; ftst
                if (ja(sw) || (sw & 0x400)) return crtPowCore(x, exponent, 0); // 0x46a030 / 0x46a032 -> 0x46a0aa (ebx = 0)
                // 0x46a034..0x46a055 (x == +-0) cannot be reached in class 0 (normal / denormal x).
                // 0x46a056..0x46a063: fld qword y; fcomp qword [0x49f38c]; jb 0x46a0c8
                if (fcomSW(fromDouble(exponent), fromDouble(ro_f64(0x49f38c))) & 0x100) return crtPowError(0x46a0c8);
                // 0x46a065..0x46a074: fld qword y; fcomp qword [0x49f394]; ja / jp 0x46a0c8
                sw = fcomSW(fromDouble(exponent), fromDouble(ro_f64(0x49f394)));
                if (ja(sw) || (sw & 0x400)) return crtPowError(0x46a0c8);
                const iy = crtFtol(fromDouble(exponent));         // 0x46a076..0x46a07a: fld qword y; call
                // 0x46a083..0x46a092: fild dword iy; fld qword y; fucompp; jne / jp 0x46a0c8
                if ((fcomSW(fromDouble(exponent), fromInt32(iy)) & 0x4400) !== 0x4000) return crtPowError(0x46a0c8); // non-integral y with x < 0
                // 0x46a094: xor byte [x+7], 0x80 (sign flip); 0x46a099..0x46a0a4: fld qword y; call 0x469efb; and ebx, 1
                const ebx = crtFtol(fromDouble(exponent)) & 1;
                return crtPowCore(-x, exponent, ebx);                // 0x46a0aa..0x46a0bb
            }
            if (cy === 2) {                                   // 0x46a104
                // 0x46a104..0x46a113: fld qword x; fabs; fld1; fucompp; jne / jp 0x46a140
                if ((fcomSW(fromInt32(1), abs(fromDouble(x))) & 0x4400) === 0x4000) return crtPowError(0x46a133);
                if (ja(tst(exponent))) {                             // 0x46a140..0x46a14b: ftst y; jbe 0x46a16d
                    // 0x46a14d..0x46a15c: fld qword x; fabs; fld1; fcompp; jae / jp -> fldz
                    const sw = fcomSW(fromInt32(1), abs(fromDouble(x)));
                    return ((sw & 0x100) !== 0 && (sw & 0x400) === 0) ? fromDouble(ro_f64(0x49f384)) : fromInt32(0);
                }
                // 0x46a16d..0x46a17a: fld qword x; fabs; fld1; fcompp; jbe -> fldz
                return ja(fcomSW(fromInt32(1), abs(fromDouble(x)))) ? fromDouble(ro_f64(0x49f384)) : fromInt32(0);
            }
            if (cy === 3) return crtPowError(0x46a2f9);
            return fromDouble(exponent);                             // 0x46a2ad
        case 1:
            if (cy === 0) {                                   // 0x46a18b
                const odd = crtIsOddInt(exponent);                   // 0x46a193: call sub_469f58
                if (ja(tst(exponent))) return odd ? fromDouble(x) : fromInt32(0); // 0x46a19a..0x46a1b1: ftst y; jbe 0x46a1b8
                return crtPowError(0x46a1b8);
            }
            if (cy === 2) return ja(tst(exponent)) ? fromInt32(0) : crtPowError(0x46a217); // 0x46a206..0x46a213
            if (cy === 3) return crtPowError(0x46a2f9);
            return fromDouble(exponent);
        case 2:
            if (cy === 0) {                                   // 0x46a242
                const odd = crtIsOddInt(exponent);                   // 0x46a24a: call sub_469f58
                if (ja(tst(x))) return ja(tst(exponent)) ? fromDouble(ro_f64(0x49f384)) : fromInt32(0); // 0x46a251..0x46a25c: ftst x; ja 0x46a291
                if (ja(tst(exponent))) return odd ? fromDouble(ro_f64(0x49f37c)) : fromDouble(ro_f64(0x49f384)); // 0x46a25e..0x46a277
                return fromInt32(0);                          // 0x46a282..0x46a28a: fldz (both arms)
            }
            if (cy === 2) return ja(tst(exponent)) ? fromDouble(ro_f64(0x49f384)) : fromInt32(0); // 0x46a291..0x46a2a6
            if (cy === 3) return crtPowError(0x46a2f9);
            return fromDouble(exponent);
        case 3:
            if (cy === 3) return crtPowError(0x46a2b6);
            if (cy === 4) return crtPowError(0x46a2f9);
            return crtPowError(0x46a32c);
        default:                                              // qNaN x
            if (cy === 3) return crtPowError(0x46a32c);
            if (cy === 4) return crtPowError(0x46a358);
            return fromDouble(x);                             // 0x46a01a
    }
}

// Port of sub_46dd95 — CRT pow core 2^(y*log2 x) on x87 (crt-library.md §3.5); disasm 0x46dd95
// fyl2x; frndint (RC down, restored to nearest right after); fsub; fprem 0.5f; f2xm1; fld1+faddp;
// fmul tbyte sqrt2 if the quotient bit C1 is set; fscale; fchs if the sign flag byte is set.
/** CRT pow core computing 2^(y*log2 x) on the x87, optionally negated. */
export function crtPowCore(baseMagnitude, exponent, negateResult) {
    const t = fyl2x(fromDouble(exponent), fromDouble(baseMagnitude));         // 0x46dda1
    const n = floorDown(t);                                   // 0x46ddbc
    const f = sub(t, n);                                      // 0x46ddc5: fsub st(1),st
    const pr = fpremHalf(f);                                  // 0x46dde1
    let s = add(exp2m1(pr.r), fromInt32(1));                  // 0x46dde9..0x46ddf1: f2xm1; fld1; faddp
    if (pr.q) s = mul(s, SQRT2);                              // 0x46ddf9: tbyte 0x49fafe
    let res = scale2(s, n.toInt32Trunc());                    // 0x46de01: fscale
    if (negateResult & 0xff) res = neg(res);                      // 0x46de0d: fchs
    return res;
}

// ===================================================================================
// Heap (§3.4). Decision X2: operator new returns {} and the alloc site zeroInits. Decision X7:
// delete / free are no-ops. malloc is used by the game only for raw byte buffers.
// ===================================================================================

// Port of sub_46a378 — CRT operator new (crt-library.md §3.4); disasm 0x46a378 (-> 0x46de14)
/** CRT operator new: returns a fresh empty object (caller zero-initializes). */
export function crtOperatorNew(unused1) {
    return {};
}

// Port of sub_46af0c — CRT operator delete (crt-library.md §3.4); disasm 0x46af0c
// Decision X7: no-op. The original leaves eax = p - 4; no caller reads it.
/** CRT operator delete: no-op in the port. */
export function crtOperatorDelete(unused1) {
    return;
}

// Port of sub_46b418 — CRT malloc (crt-library.md §3.4); disasm 0x46b418
// Block = next power of two >= max(size + 4, 8) (table 0x49f650, bins 0x49f568). Returns a
// zeroed Uint8Array of the block capacity minus the 4-byte header, so _msize matches.
// UNVERIFIED (Q7): a recycled block's stale contents cannot be reproduced.
/** CRT malloc: zeroed byte buffer sized to the power-of-two block minus header. */
export function malloc(n) {
    let need = (n + 4) >>> 0;                                 // 0x46b42e
    if (need <= 8) need = 8;                                  // 0x46b435: cmp ecx,8; ja
    let blk = 8;
    while (blk < need) blk *= 2;
    const buf = new Uint8Array(blk - 4);
    buf.crtMsize = blk - 4;
    return buf;
}

// Port of sub_46b5c0 — CRT free (crt-library.md §3.4); disasm 0x46b5c0
// Decision X7: no-op. The original leaves eax = p - 4; no caller reads it.
/** CRT free: no-op in the port. */
export function free(unused1) {
    return;
}

// Port of sub_46b768 — CRT _msize (crt-library.md §3.4); disasm 0x46b768
// Returns blocksize - 4 from the block header [p-4] -> bin record +4.
/** CRT _msize: usable size of a block returned by malloc. */
export function msize(ptr) {
    if (typeof ptr.crtMsize !== 'number') {
        throw new Error('sub_46b768: _msize of a pointer that sub_46b418 did not return (no block header)');
    }
    return ptr.crtMsize;
}

// Port of sub_46b8e8 — CRT __vec_ctor (crt-library.md §3.1); disasm 0x46b8e8
// (p, size, count, ctor, dtor): ctor(this = p[i]) for i = 0..count-1 (unsigned); returns p.
// p is a JS Array (element i = p[i]) or an ElemPtr into one (element i = p.arr[p.i + i], §12b).
/** CRT __vec_ctor: runs a constructor on each array element; returns the array. */
export function crtVecCtor(array, elemSize, count, ctorAddr, unused1) {
    if (array !== 0 && ctorAddr !== 0) {                            // 0x46b90f / 0x46b915
        const [arr, base] = vecElems(array, elemSize, 'sub_46b8e8');
        count = count >>> 0;
        for (let i = 0; i < count; i++) callAddr(ctorAddr, arr[base + i]); // 0x46b935: call esi (ecx = elem)
    }
    return array;
}

// Helper (not in the original): resolves the __vec_ctor/__vec_dtor block pointer to [JS Array, first index].
// A JS Array is its own block (index 0); an ElemPtr (§12b) addresses p.arr from p.i on, with the same stride.
function vecElems(p, size, who) {
    if (p instanceof ElemPtr) {
        if (p.size !== size) throw new Error(who + ': ElemPtr stride ' + p.size + ' != element size ' + size);
        return [p.arr, p.i];
    }
    return [p, 0];
}

// Port of sub_46b7c4 — CRT __vec_dtor (crt-library.md §3.1); disasm 0x46b7c4
// (p, size, count, dtor): dtor(this = p[i], 2) for i = count-1 .. 0.
// p is a JS Array or an ElemPtr into one, as for sub_46b8e8.
/** CRT __vec_dtor: runs a destructor on each array element in reverse order. */
export function crtVecDtor(array, elemSize, count, dtorAddr) {
    if (array !== 0 && dtorAddr !== 0) {
        const [arr, base] = vecElems(array, elemSize, 'sub_46b7c4');
        for (let i = (count >>> 0) - 1; i >= 0; i--) callAddr(dtorAddr, arr[base + i], 2); // push 2; call edi
    }
    return;                                                   // eax not set: original returns caller's stale eax
}

// ===================================================================================
// time (§3.6)
// ===================================================================================

// Port of sub_46a388 — CRT clock (crt-library.md §3.1); disasm 0x46a388
// GetTickCount() - [0x4e469c] (tick at startup; the host clock starts at 0, G.data_4e469c = 0).
/** CRT clock: milliseconds elapsed since program start. */
export function clock() {
    return (hostTickMs() - G.data_4e469c) | 0;
}

// Port of sub_46bfbc — CRT gmtime (crt-library.md §3.6); disasm 0x46bfbc
// gmtime(&t): tPtr is a mem.js ref to the time_t. Returns the per-thread struct tm record
// (CRT_tm layout, reused by every call) or NULL (0) for t < 0 or year < 70.
/** CRT gmtime: converts a time_t to the shared struct tm, or NULL if invalid. */
export function gmtime(timePtr) {
    const t = timePtr.get() | 0;
    if (t < 0) return 0;                                      // 0x46bfcc
    const sec = (t % 60) | 0;
    const min = (((t / 60) | 0) % 60) | 0;
    const hour = (((t / 3600) | 0) % 24) | 0;
    const days = (t / 86400) | 0;
    const wday = ((days + 4) % 7) | 0;
    let year = (((days / 1461) | 0) * 4 + 70) | 0;            // 0x46c027: lea edx,[4*eax+0x46]
    const r = (days % 1461) | 0;
    let leap = 0, yday;
    if (r < 0x16d) yday = r;
    else if (r < 0x2da) { year++; yday = r - 0x16d; }
    else if (r < 0x448) { leap = 1; year += 2; yday = r - 0x2da; }
    else { year += 3; yday = r - 0x448; }
    const row = 0x49f96c + leap * 0xd;                        // month lengths [2][13]
    let rem = yday, k = 1;
    while (k < 0xd) {
        const len = ro_i8(row + k);
        if (len > rem) break;
        rem -= len; k++;
    }
    if (year < 0x46) return 0;                                // 0x46c0d7
    const tm = CRT_TM;
    tm.field_0x0 = sec; tm.field_0x4 = min; tm.field_0x8 = hour; tm.field_0xc = rem + 1;
    tm.field_0x10 = k - 1; tm.field_0x14 = year; tm.field_0x18 = wday; tm.field_0x1c = yday;
    tm.field_0x20 = 0;
    return tm;
}
const CRT_TM = zeroInit({}, 'CRT_tm');                       // CRT_tm (_layouts_extra.json; main thread rec +0x24), X2

// ===================================================================================
// rand / srand (§4) — global LCG state G.data_49f424 (initial 1).
// ===================================================================================

// Port of sub_46afb4 — CRT rand (crt-library.md §4.1); disasm 0x46afb4
/** CRT rand: advances the global LCG and returns a 15-bit value. */
export function rand() {
    G.data_49f424 = Math.imul(G.data_49f424, 0x41c64e6d) | 0; // 0x46afb4..0x46afbe
    G.data_49f424 = (G.data_49f424 + 0x3039) | 0;            // 0x46afc3
    return (G.data_49f424 >>> 16) & 0x7fff;                   // mov ax,[0x49f426]; and eax,0x7fff
}

// Port of sub_46afdc — CRT srand (crt-library.md §4.2); disasm 0x46afdc
/** CRT srand: sets the global LCG seed. */
export function srand(seed) {
    G.data_49f424 = seed | 0;                                 // 0x46afe0
    return seed | 0;                                          // eax = [esp+4]
}

// ===================================================================================
// 64-bit integer helpers (§3.1). Params per _abi.json: (ecx, edx, eax, ebx) =
// (b.hi, a.hi, a.lo, b.lo) for a = EDX:EAX, b = ECX:EBX.
// ===================================================================================

// Port of sub_46caf0 — CRT __LMUL (crt-library.md §3.1); disasm 0x46caf0
// Low 64 bits of (EDX:EAX) * (ECX:EBX). Returns edx:eax as [eax, edx] (§7a).
/** CRT __LMUL: low 64 bits of a 64x64-bit multiply, returned as [lo, hi]. */
export function crtLmul(bHigh, aHigh, aLow, bLow) {
    const a = BigInt(aLow >>> 0) | (BigInt(aHigh >>> 0) << 32n);
    const b = BigInt(bLow >>> 0) | (BigInt(bHigh >>> 0) << 32n);
    const p = (a * b) & 0xffffffffffffffffn;
    return [Number(p & 0xffffffffn) | 0, Number(p >> 32n) | 0];
}

// unsigned 64/64 divide core sub_46cb48 (quotient EDX:EAX, remainder ECX:EBX). Ported
// literally, including two CRT quirks: `jcxz` has a 0x67 prefix, so only CX (16 bits) selects
// the 32-bit-divisor path, and `cwd` (66 99) clears only DX, leaving EDX's upper 16 bits in the
// quotient register. Returns [eax, edx, ebx, ecx].
function crtUDiv64(eax, edx, ecx, ebx) {
    eax >>>= 0; edx >>>= 0; ecx >>>= 0; ebx >>>= 0;
    if ((ecx & 0xffff) === 0) {                               // 0x46cb48: jcxz 0x46cb2a
        if (ebx === 0) throw new Error('__LDIV: divide by zero (#DE)');
        if (edx === 0) {                                      // 0x46cb2e: div ebx
            const q = Math.floor(eax / ebx), r = eax % ebx;
            return [q >>> 0, ecx, r >>> 0, ecx];              // ebx = rem; edx = ecx; ecx kept
        }
        const qhi = Math.floor(edx / ebx), r1 = edx % ebx;    // 0x46cb36..0x46cb3c
        const num = BigInt(r1) * 4294967296n + BigInt(eax);
        const qlo = Number(num / BigInt(ebx)), r2 = Number(num % BigInt(ebx)); // 0x46cb3f
        return [qlo >>> 0, qhi >>> 0, r2 >>> 0, 0];           // ebx = rem; edx = qhi; ecx = 0
    }
    let cnt = 1;                                              // 0x46cb4c: ebp = 1
    let dv = (BigInt(ecx) << 32n) | BigInt(ebx);              // esi:edi after normalisation
    if (!(ecx & 0x80000000)) {
        // ecx != 0 here (CX != 0): shl ebx; rcl ecx until the top bit is set (jno loop)
        do { cnt++; dv = (dv << 1n) & 0xffffffffffffffffn; } while (!(dv & 0x8000000000000000n));
    }
    let rem = (BigInt(edx) << 32n) | BigInt(eax);             // ecx:ebx = dividend
    let q = BigInt((edx & 0xffff0000) >>> 0) << 32n;          // eax = 0; cwd clears DX only
    while (cnt > 0) {                                         // 0x46cb7a..0x46cb9e
        let bit = 0n;
        if (!(dv > rem)) { rem -= dv; bit = 1n; }
        q = ((q << 1n) | bit) & 0xffffffffffffffffn;          // rcl eax; rcl edx
        dv >>= 1n;                                            // shr esi; rcr edi
        cnt--;
    }
    return [Number(q & 0xffffffffn), Number(q >> 32n), Number(rem & 0xffffffffn), Number(rem >> 32n)];
}
function crtNeg64(lo, hi) {                                   // neg hi; neg lo; sbb hi,0
    const v = (-((BigInt(hi >>> 0) << 32n) | BigInt(lo >>> 0))) & 0xffffffffffffffffn;
    return [Number(v & 0xffffffffn), Number(v >> 32n)];
}

// Port of sub_46cbc4 — CRT __LDIV signed 64-bit div/mod (crt-library.md §3.1); disasm 0x46cbc4
// Dividend EDX:EAX, divisor ECX:EBX; quotient EDX:EAX, remainder ECX:EBX (sign of dividend).
// Returns [eax, edx, ebx, ecx] = [quot.lo, quot.hi, rem.lo, rem.hi]. ABI note: _abi.json says
// "eax" but callers (0x4405b2) read the remainder from EBX/ECX; §7a has no 4-register form.
/** CRT __LDIV: signed 64-bit divide returning quotient and remainder dwords. */
export function crtLdiv(divisorHigh, dividendHigh, dividendLow, divisorLow) {
    let r;
    if (!(dividendHigh & 0x80000000)) {                                // 0x46cbc6: jns 0x46cbab
        if (!(divisorHigh & 0x80000000)) r = crtUDiv64(dividendLow, dividendHigh, divisorHigh, divisorLow);
        else {                                                // negative divisor: negate quotient
            const [bl, bh] = crtNeg64(divisorLow, divisorHigh);
            r = crtUDiv64(dividendLow, dividendHigh, bh, bl);
            const [ql, qh] = crtNeg64(r[0], r[1]); r[0] = ql; r[1] = qh;
        }
    } else {
        const [al, ah] = crtNeg64(dividendLow, dividendHigh);
        if (divisorHigh & 0x80000000) {                               // both negative: negate remainder
            const [bl, bh] = crtNeg64(divisorLow, divisorHigh);
            r = crtUDiv64(al, ah, bh, bl);
            const [rl, rh] = crtNeg64(r[2], r[3]); r[2] = rl; r[3] = rh;
        } else {                                              // 0x46cbe7: negate remainder and quotient
            r = crtUDiv64(al, ah, divisorHigh, divisorLow);
            const [rl, rh] = crtNeg64(r[2], r[3]); r[2] = rl; r[3] = rh;
            const [ql, qh] = crtNeg64(r[0], r[1]); r[0] = ql; r[1] = qh;
        }
    }
    return [r[0] | 0, r[1] | 0, r[2] | 0, r[3] | 0];
}

// ===================================================================================
// process / misc (§3.1)
// ===================================================================================

// Port of sub_46ca33 — CRT __chkstk (crt-library.md §3.1); disasm 0x46ca33
// Stack probe; _abi.json: no params (EAX = frame size is a stack-pointer adjustment only).
/** CRT __chkstk stack probe: no-op in the port. */
export function crtChkstk() {
    return;                                                   // eax not set: original returns caller's stale eax
}

// Port of sub_46c310 — CRT sleep (crt-library.md §3.1); disasm 0x46c310
// Sleep(seconds * 1000) (game sites 0x41e36a, 0x43a594); Sleep busy-waits (host-layer.md §3.5).
/** CRT sleep: blocks for the given number of seconds via Sleep. */
export function crtSleep(seconds) {
    return Sleep(Math.imul(seconds, 0x3e8));                  // 0x46c310..0x46c31b: imul eax,eax,0x3e8; push; call [Sleep]
}

// Port of sub_46c1c0 — CRT atexit (crt-library.md §3.1); disasm 0x46c1c0
// LIFO stack 0x4e48d0..0x4e49cc: capacity word [0x4a048c] = 65 -> 64 entries; 0 ok, 1 full.
/** CRT atexit: registers an exit handler (max 64); 0 ok, 1 if full. */
export function atexit(fnAddr) {
    if (CRT_ATEXIT.length >= 64) return 1;                    // 0x46c1e1: limit <= ptr
    CRT_ATEXIT.push(fnAddr | 0);
    return 0;
}
const CRT_ATEXIT = [];

// fcloseall (0x46e63c, via [0x4a03b8]): fclose every open stream.
function crtFcloseall() {
    for (const fp of CRT_IOB) if (fp.field_0xc & 0x83) fclose(fp);
}

// Port of sub_46ca50 — CRT exit (crt-library.md §3.1); disasm 0x46ca50
// Runs the atexit functions LIFO, then fcloseall (flushes written files into CRT_FILES), then
// ExitProcess(code). The terminators (0x470427) have no game-visible effect. ExitProcess never
// returns, so the host is stopped with a HostExit (§12e).
/** CRT exit: runs atexit handlers, closes all streams, then exits the process. */
export function crtExit(exitCode) {
    while (CRT_ATEXIT.length > 0) callAddr(CRT_ATEXIT.pop()); // 0x46ca76..0x46ca8c
    crtFcloseall();                                           // 0x46cabd: call [0x4a03b8]
    throw new HostExit(exitCode, 'Capone exit (sub_46ca50: ExitProcess)');
}

// abort (0x46eae0): raise(0x16 = SIGABRT) (0x46e9f4). The SIGABRT handler slot of 0x4a03bc is 0 in
// the image and signal() (0x46e8fc) is only called with handler 0 (0x46e8bc, 0x46eacc, 0x46ead5), so
// the default action runs (0x46ea56): 0x46d100("\nabnormal program termination\n" @0x4a0408) =
// WriteFile(GetStdHandle(-12 = stderr), s, strlen(s)) straight to the handle (no FILE buffer, no
// LF->CRLF), then _exit(1) (0x470560 -> ExitProcess; no atexit, no flush).
function crtAbort() {
    for (let a = 0x4a0408; ro_u8(a) !== 0; a++) CRT_CONSOLE.push(ro_u8(a)); // 0x46d10f: repne scasb; WriteFile
    throw new HostExit(1, 'Capone abort (0x46eae0: abnormal program termination)'); // 0x46d12c: push 1; call 0x470560
}

// Port of sub_46afe8 — CRT __assert (crt-library.md §3.1); disasm 0x46afe8
// fprintf(stderr, "Assertion failure: '%s' on line %u in file '%s'\n", expr, line, file), then
// abort() (0x46eae0: raise(SIGABRT) -> "abnormal program termination", ExitProcess(1), no flush).
/** CRT __assert: prints an assertion failure to stderr, then aborts. */
export function crtAssert(expr, file, line) {
    fprintf(CRT_IOB[2], 0x49f428, expr, line, file);       // stderr 0x49fc78
    crtAbort();                                               // abort 0x46eae0 (throws HostExit, §12e)
}

// Port of sub_46cc10 — CRT _beginthread (crt-library.md §3.1); disasm 0x46cc10
// deferred: network (decision 2026-10-12) — all five game callers are network thread starters.
/** CRT _beginthread: unported (network threads deferred); always throws. */
export function crtBeginThread(unused1, unused2, unused3) {
    throw new Error('sub_46cc10 _beginthread: deferred network (single-threaded host)');
}

// Port of sub_46cd58 — CRT _endthread (crt-library.md §3.1); disasm 0x46cd58
// deferred: network (decision 2026-10-12) — noreturn; only network threads call it.
/** CRT _endthread: unported (network threads deferred); always throws. */
export function crtEndThread() {
    throw new Error('sub_46cd58 _endthread: deferred network (single-threaded host)');
}
