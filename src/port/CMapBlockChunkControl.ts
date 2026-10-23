// CMapBlockChunkControl — vtable 0x475ff8, size 0x8c, base CControl 0x475ec4.
// Chunk of <=20 block records {field_0x0, field_0x2, objectId (+0x4)} (int16 each) in blockRecords (+0x10), count in blockRecordCount (+0x88) (int16).
//
// Pointer representation used in this file:
//   C `this + 0x10` used as a memory block -> `fieldPtr(arg1, 0x10)`.
//   C `this + 0x10 + 6*i + k` (scalar out-param: address of int16 member k of element i) -> `ref(arg1.blockRecords (+0x10)[i], 'field_0xk')`.
// <imports>
import { G } from "../runtime/globals.js";
import { fieldPtr, int16, ref } from "../runtime/mem.js";
import { CControl, setClass } from "./classes.ts";
import { memmove } from "./crt.js";
// </imports>

// vtable 0x475ff8
export class CMapBlockChunkControl extends CControl {
    // Original: sub_403e10 at 0x403e10
    // vtable slot +0x48 (Read). thiscall: ecx = this; s0 = stream (CGameInput*) [ebp+8]; ret 4 (0x403e83).
    // Stream slot +0x10 = read int16 into an int16* (ControlsCommands.md "Stream interfaces"; ret 4).
    // Returns eax of the last stream call (eax is not set after it).
    readFromStream(stream: any) {
        let lastResult = stream.readInt16(ref(this, 'field_0x88'));
        let idx = 0;
        if (int16(this.blockRecordCount) > idx) {
            do {
                // UNVERIFIED: original reads past the end of blockRecords (+0x10) here when blockRecordCount (+0x88) > 20 (stream-supplied
                // count, no clamp; element 20 aliases blockRecordCount (+0x88) itself, later ones lie past the 0x8c-byte object).
                const record = this.blockRecords[idx];
                stream.readInt16(ref(record, 'field_0x0'));
                stream.readInt16(ref(record, 'field_0x2'));
                lastResult = stream.readInt16(ref(record, 'field_0x4'));
                idx = int16(idx + 1);
            } while (int16(this.blockRecordCount) > idx);
        }
        return lastResult;
    }

    // Original: sub_403e86 at 0x403e86
    // vtable slot +0x4c (Write). thiscall: ecx = this; s0 = stream (CGameOutput*) [ebp+8]; ret 4 (0x403ef7).
    // Stream slot +0x0c = write int16 (reads movsx word [ebp+8], sub_405450 @0x405457; ret 4).
    // The `push dword` reads below are argument-widening reads: the callee uses the low 16 bits only,
    // so each is ported as the int16 field it starts at.
    // Returns eax of the last stream call (eax is not set after it).
    writeToStream(stream: any) {
        let lastResult = stream.writeInt16(this.blockRecordCount);
        let idx = 0;
        if (int16(this.blockRecordCount) > idx) {
            do {
                // UNVERIFIED: original reads past the end of blockRecords (+0x10) here when blockRecordCount (+0x88) > 20.
                const record = this.blockRecords[idx];
                stream.writeInt16(record.field_0x0);
                stream.writeInt16(record.field_0x2);
                lastResult = stream.writeInt16(record.field_0x4);
                idx = int16(idx + 1);
            } while (int16(this.blockRecordCount) > idx);
        }
        return lastResult;
    }

    // Original: sub_403f00 at 0x403f00
    // vtable slot +0x2c (Execute). thiscall: ecx = this; s0 = [ebp+8] never read (ret 4 @0x403f27). Returns 1.
    // (`push eax` @0x403f03 only reserves the local [ebp-4]; eax is not a parameter.)
    onTimerEvent(eventCode: number) {
        const control01 = G.data_4a0cbc;                      // CMapSetupControl stored by sub_403457
        // push dword [this+0x88] (s1; argument-widening read, X1; callee sub_403607 reads
        // movsx word [ebp+0xc] @0x40360d); push this+0x10 (s0, memmove source in sub_403607 -> FieldPtr, §12b);
        control01.appendBlockRecords(fieldPtr(this, 0x10), this.blockRecordCount);
        return 1;
    }

    // Original: sub_404be0 at 0x404be0
    // vtable slot +0x50 (type id). ecx not read (taken first per §7a Q1); no stack input; plain ret (0x404be6).
    getFactoryId() {
        // al-only; upper 24 bits of eax are the caller's stale eax.
        return 0x1f;
    }

    // Original: sub_403da1 at 0x403da1
    // ctor (thiscall: ecx = this; s0 = src pointer [ebp+8]; s1 = n, read as word [ebp+0xc]); ret 8 (0x403de2). Returns this.
    /** Constructor (CMapBlockChunkControl). */
    initMapBlockChunkControl(records: any, count: number): any {
        this.initFactoryObject();
        setClass(this, CControl);
        setClass(this, CMapBlockChunkControl);
        // add eax, eax  -> n*6 (32-bit)
        const byteCount = int16(count) * 6;
        // memmove, cdecl; add esp,0xc @0x403ddb
        // arg2 points into another object's struct array (sub_403480 passes CMapSetupControl `this + 0x1e + 6*i`,
        // ControlsCommands.md §2.1), i.e. an ElemPtr. Destination this+0x10 is a FieldPtr.
        // UNVERIFIED: original can overflow blockRecords (+0x10) here (no clamp: n > 20 overwrites blockRecordCount (+0x88) / past the object) (X8).
        memmove(fieldPtr(this, 0x10), records, byteCount);
        this.blockRecordCount = int16(count);
        return this;
    }

    // Original: sub_403de5 at 0x403de5
    // default ctor (fastcall: ecx = this); plain ret (0x403e0b). Returns this. blockRecords (+0x10) is not initialised.
    /** Default constructor (CMapBlockChunkControl). */
    initMapBlockChunkControlDefault(): any {
        this.initFactoryObject();
        setClass(this, CControl);
        setClass(this, CMapBlockChunkControl);
        this.blockRecordCount = 0;
        return this;
    }
}
