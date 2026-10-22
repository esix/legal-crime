// CControl_Id32 — vtable 0x476064, size 0x8c, base CControl 0x475ec4.
// Chunk of <=30 start points {field_0x0, field_0x2} (int16 each) in startPoints (+0x10), count in startPointCount (+0x88) (int16).
//
// Pointer representation used in this file:
//   C `this + 0x10` (the startPoints (+0x10) array, used as a memmove block) -> `fieldPtr(arg1, 0x10)`.
//   C `this + 0x10 + 4*i + k` (scalar out-param: int16 member k of element i) -> `ref(arg1.startPoints (+0x10)[i], 'field_0xk')`.
// <imports>
import { G } from "../runtime/globals.js";
import { fieldPtr, i16, ref } from "../runtime/mem.js";
import { CControl, setClass } from "./classes.ts";
import { memmove } from "./crt.js";
// </imports>

// vtable 0x476064
export class CControl_Id32 extends CControl {
    // Original: sub_403fa0 at 0x403fa0
    // vtable slot +0x48 (Read). thiscall: ecx = this; s0 = stream (CGameInput*) [ebp+8]; ret 4 (0x404001).
    // Stream slot +0x10 = read int16 into an int16* (ControlsCommands.md "Stream interfaces"; ret 4).
    // Returns eax of the last stream call (eax is not set after it).
    readFromStream(stream: any): any {
        // 0x403fae..0x403fbc: ecx = edi+0x88; push ecx; [ebp-8] = ecx; ecx = ebx; call [edx+0x10]
        let lastResult: any = stream.readInt16(ref(this, 'field_0x88'));
        let idx: any = 0;                                    // 0x403fbf: xor esi, esi (si = int16 counter)
        // 0x403fc1..0x403fc7: cmp word [ecx], si; jle 0x403ffb (signed 16-bit)
        if (i16(this.startPointCount) > i16(idx)) {
            do {
                // 0x403fcc..0x403fd2: movsx ecx, si; lea ecx, [edi+4*ecx]; [ebp-4] = ecx  -> element i of startPoints (+0x10)
                // UNVERIFIED: original reads past the end of startPoints (+0x10) here when startPointCount (+0x88) > 30 (stream-supplied
                // count, no clamp; element 30 aliases startPointCount (+0x88) itself, later ones lie past the 0x8c-byte object).
                const point = this.startPoints[i16(idx)];
                stream.readInt16(ref(point, 'field_0x0'));        // 0x403fd5..0x403fdd: push ecx+0x10; call [edx+0x10]
                lastResult = stream.readInt16(ref(point, 'field_0x2'));  // 0x403fe0..0x403feb: push [ebp-4]+0x12; call [edx+0x10]
                idx = i16(idx + 1);                     // 0x403fee: inc si
                // 0x403ff0..0x403ff9: cx = word [this+0x88]; cmp cx, si; jg 0x403fcc (signed 16-bit)
            } while (i16(this.startPointCount) > i16(idx));
        }
        return lastResult;                                     // 0x403ffb..0x404001: eax = last stream call's result
    }

    // Original: sub_404004 at 0x404004
    // vtable slot +0x4c (Write). thiscall: ecx = this; s0 = stream (CGameOutput*) [ebp+8]; ret 4 (0x404064).
    // Stream slot +0x0c = write int16 (reads movsx word [ebp+8], sub_405450 @0x405457; ret 4).
    // The `push dword` reads below are argument-widening reads: the callee uses the low 16 bits only,
    // so each is ported as the int16 field it starts at.
    // Returns eax of the last stream call (eax is not set after it).
    writeToStream(stream: any): any {
        // 0x404012..0x404021: ecx = edi+0x88; push dword [ecx]; [ebp-8] = ecx; ecx = ebx; call [edx+0xc]
        let lastResult: any = stream.writeInt16(this.startPointCount);
        let idx: any = 0;                                    // 0x404024: xor esi, esi (si = int16 counter)
        // 0x404026..0x40402c: cmp word [ecx], si; jle 0x40405e (signed 16-bit)
        if (i16(this.startPointCount) > i16(idx)) {
            do {
                // 0x404031..0x404034: movsx ecx, si; lea ecx, [edi+4*ecx]  -> element i of startPoints (+0x10)
                // UNVERIFIED: original reads past the end of startPoints (+0x10) here when startPointCount (+0x88) > 30.
                const point = this.startPoints[i16(idx)];
                stream.writeInt16(point.field_0x0);           // 0x404037..0x404041: push dword [ecx+0x10]; call [edx+0xc]
                lastResult = stream.writeInt16(point.field_0x2);     // 0x404044..0x40404e: push dword [ecx+0x12]; call [edx+0xc]
                idx = i16(idx + 1);                     // 0x404051: inc si
                // 0x404053..0x40405c: cx = word [this+0x88]; cmp cx, si; jg 0x404031 (signed 16-bit)
            } while (i16(this.startPointCount) > i16(idx));
        }
        return lastResult;                                     // 0x40405e..0x404064: eax = last stream call's result
    }

    // Original: sub_404067 at 0x404067
    // vtable slot +0x2c (Execute). thiscall: ecx = this; s0 = [ebp+8] never read (ret 4 @0x40408e). Returns 1.
    // (`push eax` @0x40406a only reserves the local [ebp-4]; eax is not a parameter.)
    onTimerEvent(eventCode: any): any {
        const control01 = G.data_4a0cbc;                      // 0x40407b: mov ecx, [0x4a0cbc] (CControl_Id01 stored by sub_403457)
        // 0x40406e..0x404083: push dword [this+0x88] (s1; argument-widening read, X1 — callee sub_403640 reads
        // movsx word [ebp+0xc] @0x403646); push this+0x10 (s0, the startPoints (+0x10) block, §12b); call [vtable+0x78]
        control01.appendStartPoints(fieldPtr(this, 0x10), this.startPointCount);
        return 1;                                       // 0x404086: mov eax, 0x1
    }

    // Original: sub_404bf0 at 0x404bf0
    // vtable slot +0x50 (type id). No register/stack input; plain ret (0x404bf6).
    // Vtable-slot target: takes ecx first although the body never reads it.
    getFactoryId(): any {
        // 0x404bf3: mov al, 0x20 — al-only; upper 24 bits of eax are the caller's stale eax.
        return 0x20;
    }

    // Original: sub_403f30 at 0x403f30
    // ctor (thiscall: ecx = this; s0 = src pointer [ebp+8]; s1 = n, read as word [ebp+0xc]); ret 8 (0x403f6f). Returns this.
    /** Constructor (CControl_Id32). */
    initControlId32(srcPoints: any, count: any): any {
        this.initFactoryObject();                                // 0x403f36..0x403f38: ecx = ebx; call sub_404ba0 (base ctor)
        setClass(this, CControl);                         // 0x403f3d: mov dword ptr [ebx], 0x475ec4 (CControl)
        setClass(this, CControl_Id32);                         // 0x403f43: mov dword ptr [ebx], 0x476064 (CControl_Id32)
        const byteCount = i16(count) << 2;                     // 0x403f49..0x403f4d: movsx eax, word [ebp+0xc]; shl eax, 0x2
        // 0x403f50..0x403f58: push eax; push [ebp+8]; push (ebx+0x10); call sub_469380 (memmove, cdecl; add esp,0xc @0x403f68)
        // arg2 points into another object's struct array (sub_403480 passes CControl_Id01 `this + 0x754e + 4*i`,
        // ControlsCommands.md §2.1), i.e. an ElemPtr. Destination is `this + 0x10` = fieldPtr(ebx, 0x10).
        // UNVERIFIED: original can overflow startPoints (+0x10) here (no clamp: n > 30 overwrites startPointCount (+0x88) / past the object) (X8).
        memmove(fieldPtr(this, 0x10), srcPoints, byteCount);
        this.startPointCount = i16(count);                     // 0x403f5d..0x403f61: mov ax, word [ebp+0xc]; mov word [ebx+0x88], ax
        return this;                                     // 0x403f6b: mov eax, ebx
    }

    // Original: sub_403f72 at 0x403f72
    // default ctor (fastcall: ecx = this); plain ret (0x403f98). Returns this. startPoints (+0x10) is not initialised.
    /** Default constructor (CControl_Id32). */
    initControlId32Default(): any {
        this.initFactoryObject();                                // 0x403f78..0x403f7a: ecx = ebx; call sub_404ba0 (base ctor)
        setClass(this, CControl);                         // 0x403f7f: mov dword ptr [ebx], 0x475ec4 (CControl)
        setClass(this, CControl_Id32);                         // 0x403f85: mov dword ptr [ebx], 0x476064 (CControl_Id32)
        this.startPointCount = 0;                             // 0x403f8b: mov word ptr [ebx+0x88], 0x0
        return this;                                     // 0x403f94: mov eax, ebx
    }
}
