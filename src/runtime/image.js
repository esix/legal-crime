// image.js — read-only view of the data sections of the original Capone.EXE image, mapped at their virtual
// addresses. Static (never-written) tables, vtable slot values and embedded strings are read from the
// original bytes instead of hand-copied (CLAUDE.md rule 7; docs/specs/structs/_conventions.md §6).
//
// PE section table of Capone.EXE (imagebase 0x400000), read from the file's headers:
//   .idata    VA 0x401000 vsize 0x1000   raw 0x400    rsize 0x1000
//   _TEXT     VA 0x402000 vsize 0x71000  raw 0x1400   rsize 0x71000
//   .CRT$XIA  VA 0x473000 vsize 0x72000  raw 0x72400  rsize 0x2dc00   (data; tail beyond rsize = .bss, zero)
//   .rsrc     VA 0x4e5000 vsize 0xc00    raw 0xa0000  rsize 0xc00
//   .reloc    VA 0x4e6000 vsize 0x6e00   raw 0xa0c00  rsize 0x6e00
// The executable itself is not shipped. assets/Capone.data (194560 bytes) holds the raw bytes of .idata,
// .CRT$XIA and .rsrc, concatenated in that order: file[raw .. raw+rsize) of each section. `off` below is
// each section's offset in that file. _TEXT (code) and .reloc are not included; a read there throws
// "VA outside image".
const SECTIONS = [
    { va: 0x401000, vsize: 0x1000,  off: 0x0,     rsize: 0x1000 },    // .idata
    { va: 0x473000, vsize: 0x72000, off: 0x1000,  rsize: 0x2dc00 },   // .CRT$XIA
    { va: 0x4e5000, vsize: 0xc00,   off: 0x2ec00, rsize: 0xc00 },     // .rsrc
];
const DATA_SIZE = 0x2f800;   // 0x1000 + 0x2dc00 + 0xc00

let bytes = null;   // Uint8Array of assets/Capone.data

export function initImage(arrayBuffer) {
    bytes = new Uint8Array(arrayBuffer);
    if (bytes.length !== DATA_SIZE) throw new Error('Capone.data size mismatch: ' + bytes.length);
}

// VA → offset in Capone.data, or -1 for .bss (inside a section's vsize but past its raw data).
function fileOff(va) {
    for (const s of SECTIONS) {
        if (va >= s.va && va < s.va + s.vsize) {
            const d = va - s.va;
            return d < s.rsize ? s.off + d : -1;
        }
    }
    throw new Error('VA outside image: 0x' + (va >>> 0).toString(16));
}

export function ro_u8(va) { const o = fileOff(va); return o < 0 ? 0 : bytes[o]; }
export function ro_i8(va) { return (ro_u8(va) << 24) >> 24; }
export function ro_u16(va) { return ro_u8(va) | (ro_u8(va + 1) << 8); }
export function ro_i16(va) { return (ro_u16(va) << 16) >> 16; }
export function ro_i32(va) { return (ro_u16(va) | (ro_u16(va + 2) << 16)) | 0; }
export function ro_u32(va) { return ro_i32(va) >>> 0; }
export function ro_f32(va) {
    const dv = new DataView(new ArrayBuffer(4));
    dv.setInt32(0, ro_i32(va), true);
    return dv.getFloat32(0, true);
}
export function ro_f64(va) {
    const dv = new DataView(new ArrayBuffer(8));
    dv.setInt32(0, ro_i32(va), true);
    dv.setInt32(4, ro_i32(va + 4), true);
    return dv.getFloat64(0, true);
}
// NUL-terminated byte string at va, decoded as cp1251 (game strings are cp1251; see CONTEXT.md).
export function ro_cstr(va) {
    const out = [];
    for (let a = va; ; a++) { const b = ro_u8(a); if (b === 0) break; out.push(b); }
    return new TextDecoder('windows-1251').decode(new Uint8Array(out));
}
