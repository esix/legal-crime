// CMapStartPointChunkControl — vtable 0x476064, size 0x8c, base CControl 0x475ec4.
// Chunk of <=30 start points {field_0x0, field_0x2} (int16 each) in startPoints (+0x10), count in startPointCount (+0x88) (int16).
//
// Pointer representation used in this file:
//   C `this + 0x10` (the startPoints (+0x10) array, used as a memmove block) -> `fieldPtr(arg1, 0x10)`.
//   C `this + 0x10 + 4*i + k` (scalar out-param: int16 member k of element i) -> `ref(arg1.startPoints (+0x10)[i], 'field_0xk')`.
// <imports>
import { G } from "../runtime/globals.js";
import { fieldPtr, int16, ref } from "../runtime/mem.js";
import { CControl, setClass } from "./classes.ts";
import { memmove } from "./crt.js";
// </imports>

// vtable 0x476064
export class CMapStartPointChunkControl extends CControl {
    // Original: sub_403fa0 at 0x403fa0
    // vtable slot +0x48 (Read). thiscall: ecx = this; s0 = stream (CGameInput*) [ebp+8]; ret 4 (0x404001).
    // Stream slot +0x10 = read int16 into an int16* (ControlsCommands.md "Stream interfaces"; ret 4).
    // Returns eax of the last stream call (eax is not set after it).
    readFromStream(stream: any) {
        let lastResult = stream.readInt16(ref(this, 'field_0x88'));
        let idx = 0;
        if (int16(this.startPointCount) > idx) {
            do {
                // UNVERIFIED: original reads past the end of startPoints (+0x10) here when startPointCount (+0x88) > 30 (stream-supplied
                // count, no clamp; element 30 aliases startPointCount (+0x88) itself, later ones lie past the 0x8c-byte object).
                const point = this.startPoints[idx];
                stream.readInt16(ref(point, 'field_0x0'));
                lastResult = stream.readInt16(ref(point, 'field_0x2'));
                idx = int16(idx + 1);
            } while (int16(this.startPointCount) > idx);
        }
        return lastResult;
    }

    // Original: sub_404004 at 0x404004
    // vtable slot +0x4c (Write). thiscall: ecx = this; s0 = stream (CGameOutput*) [ebp+8]; ret 4 (0x404064).
    // Stream slot +0x0c = write int16 (reads movsx word [ebp+8], sub_405450 @0x405457; ret 4).
    // The `push dword` reads below are argument-widening reads: the callee uses the low 16 bits only,
    // so each is ported as the int16 field it starts at.
    // Returns eax of the last stream call (eax is not set after it).
    writeToStream(stream: any) {
        let lastResult = stream.writeInt16(this.startPointCount);
        let idx = 0;
        if (int16(this.startPointCount) > idx) {
            do {
                // lea ecx, [edi+4*ecx]  -> element i of startPoints (+0x10)
                // UNVERIFIED: original reads past the end of startPoints (+0x10) here when startPointCount (+0x88) > 30.
                const point = this.startPoints[idx];
                stream.writeInt16(point.field_0x0);
                lastResult = stream.writeInt16(point.field_0x2);
                idx = int16(idx + 1);
            } while (int16(this.startPointCount) > idx);
        }
        return lastResult;
    }

    // Original: sub_404067 at 0x404067
    // vtable slot +0x2c (Execute). thiscall: ecx = this; s0 = [ebp+8] never read (ret 4 @0x40408e). Returns 1.
    // (`push eax` @0x40406a only reserves the local [ebp-4]; eax is not a parameter.)
    onTimerEvent(eventCode: number) {
        const control01 = G.data_4a0cbc;                      // CMapSetupControl stored by sub_403457
        // push dword [this+0x88] (s1; argument-widening read, X1; callee sub_403640 reads
        // movsx word [ebp+0xc] @0x403646); push this+0x10 (s0, the startPoints (+0x10) block, §12b); call [vtable+0x78]
        control01.appendStartPoints(fieldPtr(this, 0x10), this.startPointCount);
        return 1;
    }

    // Original: sub_404bf0 at 0x404bf0
    // vtable slot +0x50 (type id). No register/stack input; plain ret (0x404bf6).
    // Vtable-slot target: takes ecx first although the body never reads it.
    getFactoryId() {
        // al-only; upper 24 bits of eax are the caller's stale eax.
        return 0x20;
    }

    // Original: sub_403f30 at 0x403f30
    // ctor (thiscall: ecx = this; s0 = src pointer [ebp+8]; s1 = n, read as word [ebp+0xc]); ret 8 (0x403f6f). Returns this.
    /** Constructor (CMapStartPointChunkControl). */
    initMapStartPointChunkControl(srcPoints: any, count: number): any {
        this.initFactoryObject();
        setClass(this, CControl);
        setClass(this, CMapStartPointChunkControl);
        const byteCount = int16(count) << 2;
        // memmove, cdecl; add esp,0xc @0x403f68
        // arg2 points into another object's struct array (sub_403480 passes CMapSetupControl `this + 0x754e + 4*i`,
        // ControlsCommands.md §2.1), i.e. an ElemPtr. Destination is `this + 0x10` = fieldPtr(ebx, 0x10).
        // UNVERIFIED: original can overflow startPoints (+0x10) here (no clamp: n > 30 overwrites startPointCount (+0x88) / past the object) (X8).
        memmove(fieldPtr(this, 0x10), srcPoints, byteCount);
        this.startPointCount = int16(count);
        return this;
    }

    // Original: sub_403f72 at 0x403f72
    // default ctor (fastcall: ecx = this); plain ret (0x403f98). Returns this. startPoints (+0x10) is not initialised.
    /** Default constructor (CMapStartPointChunkControl). */
    initMapStartPointChunkControlDefault(): any {
        this.initFactoryObject();
        setClass(this, CControl);
        setClass(this, CMapStartPointChunkControl);
        this.startPointCount = 0;
        return this;
    }
}
