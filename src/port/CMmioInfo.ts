// Wrapper around the Win32 MMIOINFO structure, used by CMidiStream to open MIDI data from a memory buffer.
// Original: size 0x48, no vtable.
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
    // Returns this.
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
/** Zeroes the 0x48-byte MMIOINFO structure; returns it. */
export function clearMmioInfo(mmioInfo: any) {
    memset(mmioInfo, 0, 0x48);
    return mmioInfo;
}
