// CControl_Id31 — vtable 0x475ff8, size 0x8c, base CControl 0x475ec4 (docs/specs/structs/ControlsCommands.md §2.2).
// Chunk of <=20 block records {field_0x0, field_0x2, field_0x4} (int16 each) in field_0x10, count in field_0x88 (int16).
//
// Pointer representation used in this file (_conventions.md §12b):
//   C `this + 0x10` used as a memory block -> `fieldPtr(arg1, 0x10)`.
//   C `this + 0x10 + 6*i + k` (scalar out-param: address of int16 member k of element i) -> `ref(arg1.field_0x10[i], 'field_0xk')`.
// <imports>
import { G } from "../runtime/globals.js";
import { fieldPtr, i16, ref } from "../runtime/mem.js";
import { CControl, setClass } from "./classes.ts";
import { memmove } from "./crt.js";
// </imports>

// vtable 0x475ff8
export class CControl_Id31 extends CControl {
    // Port of sub_403e10 — PseudoC-result/sub_403e10.c; ghidra fcn.00403e10.c (absent); disasm 0x403e10
    // vtable slot +0x48 (Read). thiscall: ecx = this; s0 = stream (CGameInput*) [ebp+8]; ret 4 (0x403e83).
    // Stream slot +0x10 = read int16 into an int16* (ControlsCommands.md "Stream interfaces"; ret 4).
    // Returns eax of the last stream call (eax is not set after it).
    readFromStream(stream: any): any {
        // 0x403e1e..0x403e2c: ecx = edi+0x88; push ecx; [ebp-8] = ecx; ecx = ebx; call [edx+0x10]
        let eax: any = stream.readInt16(ref(this, 'field_0x88'));
        let esi: any = 0;                                    // 0x403e2f: xor esi, esi (si = int16 counter)
        // 0x403e31..0x403e37: cmp word [ecx], si; jle 0x403e7d (signed 16-bit)
        if (i16(this.blockRecordCount) > i16(esi)) {
            do {
                // 0x403e3c..0x403e46: movsx ecx, si; ecx = ecx*6 + edi; [ebp-4] = ecx  -> element i of field_0x10
                // UNVERIFIED: original reads past the end of field_0x10 here when field_0x88 > 20 (stream-supplied
                // count, no clamp; element 20 aliases field_0x88 itself, later ones lie past the 0x8c-byte object) (§7b).
                const ecx = this.blockRecords[i16(esi)];
                stream.readInt16(ref(ecx, 'field_0x0'));        // 0x403e49..0x403e51: push ecx+0x10; call [edx+0x10]
                stream.readInt16(ref(ecx, 'field_0x2'));        // 0x403e54..0x403e5f: push [ebp-4]+0x12; call [edx+0x10]
                eax = stream.readInt16(ref(ecx, 'field_0x4'));  // 0x403e62..0x403e6d: push [ebp-4]+0x14; call [edx+0x10]
                esi = i16(esi + 1);                     // 0x403e70: inc si
                // 0x403e72..0x403e7b: cx = word [this+0x88]; cmp cx, si; jg 0x403e3c (signed 16-bit)
            } while (i16(this.blockRecordCount) > i16(esi));
        }
        return eax;                                     // 0x403e7d..0x403e83: eax = last stream call's result
    }

    // Port of sub_403e86 — PseudoC-result/sub_403e86.c; ghidra fcn.00403e86.c (absent); disasm 0x403e86
    // vtable slot +0x4c (Write). thiscall: ecx = this; s0 = stream (CGameOutput*) [ebp+8]; ret 4 (0x403ef7).
    // Stream slot +0x0c = write int16 (reads movsx word [ebp+8], sub_405450 @0x405457; ret 4).
    // The `push dword` reads below are argument-widening reads (decision X1): the callee uses the low 16 bits only,
    // so each is ported as the int16 field it starts at.
    // Returns eax of the last stream call (eax is not set after it).
    writeToStream(stream: any): any {
        // 0x403e94..0x403ea3: ecx = edi+0x88; push dword [ecx]; [ebp-8] = ecx; ecx = ebx; call [edx+0xc]
        let eax: any = stream.writeInt16(this.blockRecordCount);
        let esi: any = 0;                                    // 0x403ea6: xor esi, esi (si = int16 counter)
        // 0x403ea8..0x403eae: cmp word [ecx], si; jle 0x403ef1 (signed 16-bit)
        if (i16(this.blockRecordCount) > i16(esi)) {
            do {
                // 0x403eb3..0x403ebb: movsx ecx, si; ecx = ecx*6 + edi  -> element i of field_0x10
                // UNVERIFIED: original reads past the end of field_0x10 here when field_0x88 > 20 (§7b).
                const ecx = this.blockRecords[i16(esi)];
                stream.writeInt16(ecx.field_0x0);           // 0x403ebd..0x403ec7: push dword [ecx+0x10]; call [edx+0xc]
                stream.writeInt16(ecx.field_0x2);           // 0x403eca..0x403ed4: push dword [ecx+0x12]; call [edx+0xc]
                eax = stream.writeInt16(ecx.field_0x4);     // 0x403ed7..0x403ee1: push dword [ecx+0x14]; call [edx+0xc]
                esi = i16(esi + 1);                     // 0x403ee4: inc si
                // 0x403ee6..0x403eef: cx = word [this+0x88]; cmp cx, si; jg 0x403eb3 (signed 16-bit)
            } while (i16(this.blockRecordCount) > i16(esi));
        }
        return eax;                                     // 0x403ef1..0x403ef7: eax = last stream call's result
    }

    // Port of sub_403f00 — PseudoC-result/sub_403f00.c; ghidra fcn.00403f00.c (absent); disasm 0x403f00
    // vtable slot +0x2c (Execute). thiscall: ecx = this; s0 = [ebp+8] never read (ret 4 @0x403f27). Returns 1.
    // (`push eax` @0x403f03 only reserves the local [ebp-4]; eax is not a parameter.)
    onTimerEvent(eventCode: any): any {
        const ecx = G.data_4a0cbc;                      // 0x403f14: mov ecx, [0x4a0cbc] (CControl_Id01 stored by sub_403457)
        // 0x403f07..0x403f1c: push dword [this+0x88] (s1; argument-widening read, X1 — callee sub_403607 reads
        // movsx word [ebp+0xc] @0x40360d); push this+0x10 (s0, memmove source in sub_403607 -> FieldPtr, §12b);
        // call [vtable+0x74]
        ecx.appendBlockRecords(fieldPtr(this, 0x10), this.blockRecordCount);
        return 1;                                       // 0x403f1f: mov eax, 0x1
    }

    // Port of sub_404be0 — PseudoC-result/sub_404be0.c; ghidra fcn.00404be0.c (absent); disasm 0x404be0
    // vtable slot +0x50 (type id). ecx not read (taken first per §7a Q1); no stack input; plain ret (0x404be6).
    getFactoryId(): any {
        // 0x404be3: mov al, 0x1f — al-only; upper 24 bits of eax are the caller's stale eax (§7a).
        return 0x1f;
    }

    // Port of sub_403da1 — PseudoC-result/sub_403da1.c; ghidra fcn.00403da1.c; disasm 0x403da1
    // ctor (thiscall: ecx = this; s0 = src pointer [ebp+8]; s1 = n, read as word [ebp+0xc]); ret 8 (0x403de2). Returns this.
    /** Constructor (CControl_Id31). */
    initControlId31(arg2: any, arg3: any): any {
        this.initFactoryObject();                                // 0x403da7..0x403da9: ecx = ebx; call sub_404ba0 (base ctor)
        setClass(this, CControl);                         // 0x403dae: mov dword ptr [ebx], 0x475ec4 (CControl)
        setClass(this, CControl_Id31);                         // 0x403db4: mov dword ptr [ebx], 0x475ff8 (CControl_Id31)
        // 0x403dba..0x403dc1: movsx eax, word [ebp+0xc]; lea eax, [eax+2*eax]; add eax, eax  -> n*6 (32-bit)
        const eax = Math.imul(i16(arg3), 6);
        // 0x403dc3..0x403dcb: push eax; push [ebp+8]; push (ebx+0x10); call sub_469380 (memmove, cdecl; add esp,0xc @0x403ddb)
        // arg2 points into another object's struct array (sub_403480 passes CControl_Id01 `this + 0x1e + 6*i`,
        // ControlsCommands.md §2.1), i.e. an ElemPtr (§12b). Destination this+0x10 is a FieldPtr (§12b).
        // UNVERIFIED: original can overflow field_0x10 here (no clamp: n > 20 overwrites field_0x88 / past the object) (X8).
        memmove(fieldPtr(this, 0x10), arg2, eax);
        this.blockRecordCount = i16(arg3);                     // 0x403dd0..0x403dd4: mov ax, word [ebp+0xc]; mov word [ebx+0x88], ax
        return this;                                     // 0x403dde: mov eax, ebx
    }

    // Port of sub_403de5 — PseudoC-result/sub_403de5.c; ghidra fcn.00403de5.c; disasm 0x403de5
    // default ctor (fastcall: ecx = this); plain ret (0x403e0b). Returns this. field_0x10 is not initialised (Q4).
    /** Default constructor (CControl_Id31). */
    initControlId31Default(): any {
        this.initFactoryObject();                                // 0x403deb..0x403ded: ecx = ebx; call sub_404ba0 (base ctor)
        setClass(this, CControl);                         // 0x403df2: mov dword ptr [ebx], 0x475ec4 (CControl)
        setClass(this, CControl_Id31);                         // 0x403df8: mov dword ptr [ebx], 0x475ff8 (CControl_Id31)
        this.blockRecordCount = 0;                             // 0x403dfe: mov word ptr [ebx+0x88], 0x0
        return this;                                     // 0x403e07: mov eax, ebx
    }
}
