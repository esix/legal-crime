// CMmioInfo — 0x48-byte MMIOINFO wrapper (stack-only, used by CMidiStream::sub_446ad0 @0x446af2 and
// sub_446b70 @0x446b96) (docs/specs/structs/Audio.md §7.1; _layouts.json "CMmioInfo").
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { initLayout } from "../runtime/layouts.js";
import { memset } from "./crt.js";
// </imports>

// CMmioInfo has no vtable; its member functions are methods of this class (create one with new CMmioInfo()).
export class CMmioInfo {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }


    // Port of sub_446ef0 — PseudoC-result/sub_446ef0.c; ghidra fcn.00446ef0.c; disasm 0x446ef0
    // Ctor, __thiscall (ecx = this), 3 stack slots (ret 0xc @0x446f21): s0 = pBuf (pchBuffer, +0x18),
    // s1 = cbBuf (cchBuffer, +0x14), s2 = adwInfo[0] (+0x30). Returns this.
    /** Constructor: zeroes the struct and sets up a MEM-IOProc buffer, size and user info. */
    initMemoryBuffer(buffer: any, bufferSize: any, userInfo: any): any {
        clearMmioInfo(this);                          // 0x446ef6..0x446ef8: mov ecx, ebx; call sub_447060 (memset 0x48)
        this.ioProc = 0;                        // 0x446efd: mov dword [ebx+0x8], 0x0
        this.fccIOProc = 0x204d454d;               // 0x446f04: mov dword [ebx+0x4], 0x204d454d (fccIOProc 'MEM ')
        this.buffer = buffer;                    // 0x446f0b..0x446f0e: mov eax,[ebp+0x8]; mov [ebx+0x18], eax (ptr)
        this.bufferSize = bufferSize | 0;                // 0x446f11..0x446f14: mov eax,[ebp+0xc]; mov [ebx+0x14], eax (i32)
        this.userInfo = userInfo >>> 0;              // 0x446f17..0x446f1a: mov eax,[ebp+0x10]; mov [ebx+0x30], eax (u32)
        return this;                               // 0x446f1d: mov eax, ebx
    }
}

// Port of sub_447060 — PseudoC-result/sub_447060.c; ghidra fcn.00447060.c; disasm 0x447060
// __thiscall (ecx = this), plain ret (0x44707c). memset(this, 0, 0x48); returns this.
/** Zeroes the 0x48-byte MMIOINFO structure; returns it. */
export function clearMmioInfo(mmioInfo: any) {
    const var_4 = mmioInfo;                       // 0x447064: mov [ebp-0x4], ecx
    // 0x447067..0x447073: push 0x48; push 0x0; push [ebp-0x4]; call sub_46b37c (memset); add esp, 0xc
    memset(var_4, 0, 0x48);
    return var_4;                             // 0x447076: mov eax, [ebp-0x4]
}
