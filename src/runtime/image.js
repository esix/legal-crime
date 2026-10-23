// Read-only view of the data sections of the original Capone.EXE image, addressed by virtual address. Static
// tables, vtable slot values and embedded strings are read from the original bytes instead of being hand-copied.
//
// The executable itself is not shipped. assets/Capone.data holds the raw bytes of the .idata, .CRT$XIA and .rsrc
// sections, concatenated in that order; `off` below is each section's offset in that file. Code (_TEXT) and
// .reloc are not included, so a read there throws "VA outside image". Inside a section, addresses past its raw
// data (the .bss tail) read as zero.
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
// NUL-terminated byte string at va, decoded as cp1251 (game strings are cp1251).
export function ro_cstr(va) {
    const out = [];
    for (let a = va; ; a++) { const b = ro_u8(a); if (b === 0) break; out.push(b); }
    return new TextDecoder('windows-1251').decode(new Uint8Array(out));
}
