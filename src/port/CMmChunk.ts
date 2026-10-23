// Stack-only MMCKINFO wrapper for RIFF chunk lookups in the (unused) MIDI stream code: ckid, cksize, fccType.
// Original: size 0x14, no vtable.
// <imports>
import { initLayout } from "../runtime/layouts.js";
// </imports>

// CMmChunk has no vtable; its member functions are methods of this class (create one with new CMmChunk()).
export class CMmChunk {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_446f50 at 0x446f50
    // Calls the base ctor, then sets fccType = FOURCC(char0, char1, char2, char3) from the low byte of each.
    // Returns this.
    /** Constructor that sets fccType to a FOURCC built from four characters. */
    initWithFccType(char0: any, char1: any, char2: any, char3: any): any {
        initMmChunk(this);
        let fourcc = (char1 & 0xff) << 8;
        let tmp = (char3 & 0xff) << 24;
        const byte2 = (char2 & 0xff) << 16;
        tmp = tmp | byte2;
        fourcc = fourcc | tmp;
        tmp = char0 & 0xff;
        fourcc = fourcc | tmp;
        this.fccType = fourcc >>> 0;
        return this;
    }

    // Original: sub_446fb0 at 0x446fb0
    // Calls the base ctor, then sets ckid = FOURCC(char0, char1, char2, char3) from the low byte of each.
    // Returns this.
    /** Constructor that sets ckid to a FOURCC built from four characters. */
    initWithCkid(char0: any, char1: any, char2: any, char3: any): any {
        initMmChunk(this);
        let fourcc = (char1 & 0xff) << 8;
        let tmp = (char3 & 0xff) << 24;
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
/** No-op base constructor of an MMIO chunk; returns it. */
export function initMmChunk(chunk: any) {
    return chunk;
}
