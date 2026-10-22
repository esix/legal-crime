// CMmio — 4-byte HMMIO wrapper (stack-only, ecx = &local HMMIO [ebp-0x2c] / [ebp-0x80] in CMidiStream::sub_446ad0 /
// sub_446b70) (docs/specs/structs/Audio.md §7.1; _layouts.json "CMmio": +0x0 HMMIO). No dtor and no mmioClose.
// Win32 imports (reko Capone_idata.asm): 0x401d80 mmioOpenA (l.384), 0x401d94 mmioDescend (l.394),
// 0x401d9c mmioRead (l.398), 0x401da4 mmioAscend (l.402).
// <imports>
import { initLayout } from "../runtime/layouts.js";
import { mmioAscend, mmioDescend, mmioOpenA, mmioRead } from "../runtime/win32.js";
// </imports>

// CMmio has no vtable; its member functions are methods of this class (create one with new CMmio()).
export class CMmio {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }


    // Original: sub_446f90 at 0x446f90
    // __thiscall (ecx = this), 2 stack slots (ret 8 @0x446fad): s0 = MMCKINFO* ck, s1 = flags.
    // Returns mmioDescend(*this, ck, NULL, flags).
    /** Descends into a RIFF chunk via mmioDescend with no parent chunk. */
    descend(chunkInfo: any, flags: any): any {
        return mmioDescend(this.hmmio, chunkInfo, 0, flags);
    }

    // Original: sub_446ff0 at 0x446ff0
    // __thiscall (ecx = this), 3 stack slots (ret 0xc @0x44700e): s0 = MMCKINFO* ck, s1 = MMCKINFO* parent,
    // s2 = flags. Returns mmioDescend(*this, ck, parent, flags).
    /** Descends into a RIFF chunk within a parent chunk via mmioDescend. */
    descendInParent(chunkInfo: any, parentChunkInfo: any, flags: any): any {
        return mmioDescend(this.hmmio, chunkInfo, parentChunkInfo, flags);
    }

    // Original: sub_447020 at 0x447020
    // __thiscall (ecx = this), 2 stack slots (ret 8 @0x44703b): s0 = buffer, s1 = byte count.
    // Returns mmioRead(*this, buf, n).
    /** Reads byteCount bytes from the open file into buffer via mmioRead. */
    read(buffer: any, byteCount: any): any {
        return mmioRead(this.hmmio, buffer, byteCount);
    }

    // Original: sub_447040 at 0x447040
    // __thiscall (ecx = this), 2 stack slots (ret 8 @0x44705b): s0 = MMCKINFO* ck, s1 = flags.
    // Returns mmioAscend(*this, ck, flags).
    /** Ascends out of a RIFF chunk via mmioAscend. */
    ascend(chunkInfo: any, flags: any): any {
        return mmioAscend(this.hmmio, chunkInfo, flags);
    }

    // Original: sub_447090 at 0x447090
    // Alternative ctor, __thiscall (ecx = this, _abi.json Q10), 2 stack slots (ret 8 @0x4470ad): s0 = file name,
    // s1 = open flags. No callers (Audio.md §7.1). *this = mmioOpenA(name, NULL, flags); returns that HMMIO (eax).
    /** Alternative ctor: opens fileName with mmioOpenA and stores the HMMIO; returns it. */
    initMmioFromFile(fileName: any, openFlags: any): any {
        const handle = mmioOpenA(fileName, 0, openFlags);
        this.hmmio = handle;
        return handle;
    }

    // Original: sub_4470b0 at 0x4470b0
    // __thiscall (ecx = this), 1 stack slot (ret 4 @0x4470cc): s0 = MMIOINFO* (CMmioInfo).
    // *this = mmioOpenA(NULL, info, 2 /* MMIO_READWRITE */); returns that HMMIO (eax).
    /** Opens via mmioOpenA(NULL, info, MMIO_READWRITE) and stores the HMMIO; returns it. */
    openFromMmioInfo(mmioInfo: any): any {
        const handle = mmioOpenA(0, mmioInfo, 2);
        this.hmmio = handle;
        return handle;
    }
}

// Original: sub_446f30 at 0x446f30
// Ctor, __thiscall (ecx = this), 1 stack slot (ret 4 @0x446f48): s0 = MMIOINFO* (CMmioInfo). Returns this.
/** Constructs an MMIO object and opens it from an MMIOINFO; returns it. */
export function initMmioFromInfo(mmio: any, mmioInfo: any) {
    mmio.openFromMmioInfo(mmioInfo);
    return mmio;
}

