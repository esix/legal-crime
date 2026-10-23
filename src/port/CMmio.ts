// Thin wrapper around a multimedia-I/O file handle (HMMIO), used on the stack by the MIDI stream loader to read
// RIFF chunks. There is no destructor and the handle is never closed.
// Original: size 0x4, no vtable.
// <imports>
import { initLayout } from "../runtime/layouts.js";
import { mmioAscend, mmioDescend, mmioOpenA, mmioRead } from "../runtime/win32.js";
// </imports>

export class CMmio {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_446f90 at 0x446f90
    /** Descends into a RIFF chunk via mmioDescend with no parent chunk. */
    descend(chunkInfo: any, flags: any) {
        return mmioDescend(this.hmmio, chunkInfo, 0, flags);
    }

    // Original: sub_446ff0 at 0x446ff0
    /** Descends into a RIFF chunk within a parent chunk via mmioDescend. */
    descendInParent(chunkInfo: any, parentChunkInfo: any, flags: any) {
        return mmioDescend(this.hmmio, chunkInfo, parentChunkInfo, flags);
    }

    // Original: sub_447020 at 0x447020
    /** Reads byteCount bytes from the open file into buffer via mmioRead. */
    read(buffer: any, byteCount: any) {
        return mmioRead(this.hmmio, buffer, byteCount);
    }

    // Original: sub_447040 at 0x447040
    /** Ascends out of a RIFF chunk via mmioAscend. */
    ascend(chunkInfo: any, flags: any) {
        return mmioAscend(this.hmmio, chunkInfo, flags);
    }

    // Original: sub_447090 at 0x447090
    // No callers.
    /** Alternative ctor: opens fileName with mmioOpenA and stores the HMMIO; returns it. */
    initMmioFromFile(fileName: any, openFlags: any): any {
        const handle = mmioOpenA(fileName, 0, openFlags);
        this.hmmio = handle;
        return handle;
    }

    // Original: sub_4470b0 at 0x4470b0
    /** Opens via mmioOpenA(NULL, info, MMIO_READWRITE) and stores the HMMIO; returns it. */
    openFromMmioInfo(mmioInfo: any) {
        const handle = mmioOpenA(0, mmioInfo, 2);
        this.hmmio = handle;
        return handle;
    }
}

// Original: sub_446f30 at 0x446f30
/** Constructs an MMIO object and opens it from an MMIOINFO; returns it. */
export function initMmioFromInfo(mmio: any, mmioInfo: any) {
    mmio.openFromMmioInfo(mmioInfo);
    return mmio;
}

