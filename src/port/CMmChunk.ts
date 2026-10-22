// CMmChunk — 0x14-byte MMCKINFO wrapper (stack-only, used by CMidiStream::sub_446ad0 / sub_446b70)
// (docs/specs/structs/Audio.md §7.1; _layouts.json "CMmChunk": +0x0 ckid, +0x4 cksize, +0x8 fccType, all u32).
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { initLayout } from "../runtime/layouts.js";
// </imports>

// CMmChunk has no vtable; its member functions are methods of this class (create one with new CMmChunk()).
export class CMmChunk {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }


    // Port of sub_446f50 — PseudoC-result/sub_446f50.c; ghidra fcn.00446f50.c; disasm 0x446f50
    // __thiscall (ecx = this), 4 stack slots (ret 0x10 @0x446f87). Calls the base ctor sub_447080, then
    // sets +0x8 (fccType) = FOURCC(s0, s1, s2, s3) from the low byte of each slot. Returns this.
    /** Constructor that sets fccType to a FOURCC built from four characters. */
    initWithFccType(char0: any, char1: any, char2: any, char3: any): any {
        initMmChunk(this);                          // 0x446f56..0x446f58: mov ecx, ebx; call sub_447080
        let eax: any = (char1 & 0xff) << 8;             // 0x446f5d..0x446f62: xor eax,eax; mov al, byte [ebp+0xc]; shl eax, 8
        let ecx: any = (char3 & 0xff) << 24;            // 0x446f65..0x446f6a: xor ecx,ecx; mov cl, byte [ebp+0x14]; shl ecx, 0x18
        const edx = (char2 & 0xff) << 16;          // 0x446f6d..0x446f72: xor edx,edx; mov dl, byte [ebp+0x10]; shl edx, 0x10
        ecx = ecx | edx;                          // 0x446f75: or ecx, edx
        eax = eax | ecx;                          // 0x446f77: or eax, ecx
        ecx = char0 & 0xff;                        // 0x446f79..0x446f7b: xor ecx,ecx; mov cl, byte [ebp+0x8]
        eax = eax | ecx;                          // 0x446f7e: or eax, ecx
        this.fccType = eax >>> 0;                // 0x446f80: mov dword [ebx+0x8], eax (u32 fccType)
        return this;                               // 0x446f83: mov eax, ebx
    }

    // Port of sub_446fb0 — PseudoC-result/sub_446fb0.c; ghidra fcn.00446fb0.c; disasm 0x446fb0
    // __thiscall (ecx = this), 4 stack slots (ret 0x10 @0x446fe6). Calls the base ctor sub_447080, then
    // sets +0x0 (ckid) = FOURCC(s0, s1, s2, s3) from the low byte of each slot. Returns this.
    /** Constructor that sets ckid to a FOURCC built from four characters. */
    initWithCkid(char0: any, char1: any, char2: any, char3: any): any {
        initMmChunk(this);                          // 0x446fb6..0x446fb8: mov ecx, ebx; call sub_447080
        let eax: any = (char1 & 0xff) << 8;             // 0x446fbd..0x446fc2: xor eax,eax; mov al, byte [ebp+0xc]; shl eax, 8
        let ecx: any = (char3 & 0xff) << 24;            // 0x446fc5..0x446fca: xor ecx,ecx; mov cl, byte [ebp+0x14]; shl ecx, 0x18
        const edx = (char2 & 0xff) << 16;          // 0x446fcd..0x446fd2: xor edx,edx; mov dl, byte [ebp+0x10]; shl edx, 0x10
        ecx = ecx | edx;                          // 0x446fd5: or ecx, edx
        eax = eax | ecx;                          // 0x446fd7: or eax, ecx
        ecx = char0 & 0xff;                        // 0x446fd9..0x446fdb: xor ecx,ecx; mov cl, byte [ebp+0x8]
        eax = eax | ecx;                          // 0x446fde: or eax, ecx
        this.ckid = eax >>> 0;                // 0x446fe0: mov dword [ebx], eax (u32 ckid)
        return this;                               // 0x446fe2: mov eax, ebx
    }
}

// Port of sub_447080 — PseudoC-result/sub_447080.c; ghidra fcn.00447080.c; disasm 0x447080
// Base ctor, __thiscall (ecx = this), plain ret (0x44708d). No-op: returns this.
/** No-op base constructor of an MMIO chunk; returns it. */
export function initMmChunk(chunk: any) {
    const var_4 = chunk;                       // 0x447084: mov [ebp-0x4], ecx
    return var_4;                             // 0x447087: mov eax, [ebp-0x4]
}
