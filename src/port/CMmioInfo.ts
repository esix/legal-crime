// CMmioInfo — 0x48-byte MMIOINFO wrapper (stack-only, used by CMidiStream::sub_446ad0 @0x446af2 and
// sub_446b70 @0x446b96).
// <imports>
import { initLayout } from "../runtime/layouts.js";
import { memset } from "./crt.js";
// </imports>

// CMmioInfo has no vtable; its member functions are methods of this class (create one with new CMmioInfo()).
export class CMmioInfo {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }


    // Original: sub_446ef0 at 0x446ef0
    // Ctor, __thiscall (ecx = this), 3 stack slots (ret 0xc @0x446f21): s0 = pBuf (pchBuffer, +0x18),
    // s1 = cbBuf (cchBuffer, +0x14), s2 = adwInfo[0] (+0x30). Returns this.
    /** Constructor: zeroes the struct and sets up a MEM-IOProc buffer, size and user info. */
    initMemoryBuffer(buffer: any, bufferSize: any, userInfo: any): any {
        clearMmioInfo(this);
        this.ioProc = 0;
        this.fccIOProc = 0x204d454d;
        this.buffer = buffer;
        this.bufferSize = bufferSize | 0;
        this.userInfo = userInfo >>> 0;
        return this;
    }
}

// Original: sub_447060 at 0x447060
// __thiscall (ecx = this), plain ret (0x44707c). memset(this, 0, 0x48); returns this.
/** Zeroes the 0x48-byte MMIOINFO structure; returns it. */
export function clearMmioInfo(mmioInfo: any) {
    memset(mmioInfo, 0, 0x48);
    return mmioInfo;
}
