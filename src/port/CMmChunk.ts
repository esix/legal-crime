// CMmChunk — 0x14-byte MMCKINFO wrapper (stack-only, used by CMidiStream::sub_446ad0 / sub_446b70)
// (docs/specs/structs/Audio.md §7.1; _layouts.json "CMmChunk": +0x0 ckid, +0x4 cksize, +0x8 fccType, all u32).
// <imports>
import { initLayout } from "../runtime/layouts.js";
// </imports>

// CMmChunk has no vtable; its member functions are methods of this class (create one with new CMmChunk()).
export class CMmChunk {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }


    // Original: sub_446f50 at 0x446f50
    // __thiscall (ecx = this), 4 stack slots (ret 0x10 @0x446f87). Calls the base ctor sub_447080, then
    // sets +0x8 (fccType) = FOURCC(s0, s1, s2, s3) from the low byte of each slot. Returns this.
    /** Constructor that sets fccType to a FOURCC built from four characters. */
    initWithFccType(char0: any, char1: any, char2: any, char3: any): any {
        initMmChunk(this);
        let fourcc: any = (char1 & 0xff) << 8;
        let tmp: any = (char3 & 0xff) << 24;
        const byte2 = (char2 & 0xff) << 16;
        tmp = tmp | byte2;
        fourcc = fourcc | tmp;
        tmp = char0 & 0xff;
        fourcc = fourcc | tmp;
        this.fccType = fourcc >>> 0;
        return this;
    }

    // Original: sub_446fb0 at 0x446fb0
    // __thiscall (ecx = this), 4 stack slots (ret 0x10 @0x446fe6). Calls the base ctor sub_447080, then
    // sets +0x0 (ckid) = FOURCC(s0, s1, s2, s3) from the low byte of each slot. Returns this.
    /** Constructor that sets ckid to a FOURCC built from four characters. */
    initWithCkid(char0: any, char1: any, char2: any, char3: any): any {
        initMmChunk(this);
        let fourcc: any = (char1 & 0xff) << 8;
        let tmp: any = (char3 & 0xff) << 24;
        const byte2 = (char2 & 0xff) << 16;
        tmp = tmp | byte2;
        fourcc = fourcc | tmp;
        tmp = char0 & 0xff;
        fourcc = fourcc | tmp;
        this.ckid = fourcc >>> 0;
        return this;
    }
}

// Original: sub_447080 at 0x447080
// Base ctor, __thiscall (ecx = this), plain ret (0x44708d). No-op: returns this.
/** No-op base constructor of an MMIO chunk; returns it. */
export function initMmChunk(chunk: any) {
    return chunk;
}
