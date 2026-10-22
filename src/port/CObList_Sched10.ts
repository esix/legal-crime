// CObList_Sched10 — vtable 0x477864, size 0x14 (docs/specs/structs/WorldScheduler.md §H).
// One bucket of a CScheduler10 day array (E.3b). field_0x4 = embedded CList (nested object, §I).
// Elements are CRefItem_4777f0 event records, inserted directly as the CList item.
// <imports>
import { zeroInit } from "../runtime/layouts.js";
import { sub_41f2b0, sub_41f2c7, sub_41f3c2, sub_41f3e0, sub_41f670 } from "./CList.js";
import { sub_402cb0 } from "./CPtr.js";
import { setClass } from "./classes.ts";
import { sub_46a378, sub_46af0c } from "./crt.js";
// </imports>

// vtable 0x477864
export class CObList_Sched10 {
    [key: string]: any;   // fields are not declared yet
    // Port of sub_4173b8 — PseudoC-result/sub_4173b8.c; ghidra (absent); disasm 0x4173b8
    // Slot +0x08. __thiscall (ecx = this), 2 stack slots (ret 8): s0 = CList op; s1 is popped but never
    // read (callers push it, e.g. 0x4174ca push edi(0)). Returns the event target (event+8) or 0.
    /** Move cursor by CList op; return the event's target object or 0 */
    seek(op: any, unused: any): any {
        // 0x4173c1..0x4173ca: push dword [ebp+8]; ecx = this + 4; call sub_41f3c2
        const eax = sub_41f3c2(this.field_0x4, op);
        const var_4 = eax;                  // 0x4173d1: mov [ebp-4], eax
        if (!eax) {                         // 0x4173cf / 0x4173d4: test eax, eax; jne 0x4173de
            return 0;                       // 0x4173d6: xor eax, eax; ret 8
        }
        return var_4.getWrappedObject();           // 0x4173de..0x4173e1: mov ecx, [ebp-4]; call sub_4175c0; ret 8
    }

    // Port of sub_4173f0 — PseudoC-result/sub_4173f0.c; ghidra (absent); disasm 0x4173f0
    // Slot +0x00. __thiscall (ecx = this), 3 stack slots (ret 0xc): s0 = out CPtr, s1 = CList op; s2 is
    // popped but never read. *out = event time (sub_4175e0) or 0 (sub_402cb0); returns out.
    /** Move cursor by CList op; write event time (or 0) to out param */
    seekEventTime(outTime: any, op: any, unused: any): any {
        // 0x4173f9..0x417402: push dword [ebp+0xc]; ecx = this + 4; call sub_41f3c2
        const eax = sub_41f3c2(this.field_0x4, op);
        const var_4 = eax;                  // 0x417409: mov [ebp-4], eax
        if (!eax) {                         // 0x417407 / 0x41740c: test eax, eax; jne 0x41741e
            return sub_402cb0(outTime, 0);     // 0x41740e..0x417413: push 0; mov ecx, [ebp+8]; call sub_402cb0; ret 0xc
        }
        return var_4.getEventTime(outTime);     // 0x41741e..0x417424: push dword [ebp+8]; mov ecx, [ebp-4]; call sub_4175e0; ret 0xc
    }

    // Port of sub_417430 — PseudoC-result/sub_417430.c; ghidra (absent); disasm 0x417430
    // Slot +0x04. __thiscall (ecx = this), 2 stack slots (ret 8): s0 = CList op; s1 is popped but never
    // read. Returns the event code (sub_417600) or 0.
    /** Move cursor by CList op; return the event's code or 0 */
    seekEventCode(op: any, unused: any): any {
        // 0x417439..0x417442: push dword [ebp+8]; ecx = this + 4; call sub_41f3c2
        const eax = sub_41f3c2(this.field_0x4, op);
        const var_4 = eax;                  // 0x417449: mov [ebp-4], eax
        if (!eax) {                         // 0x417447 / 0x41744c: test eax, eax; jne 0x417456
            return 0;                       // 0x41744e: xor eax, eax; ret 8
        }
        // 0x417456..0x417459: mov ecx, [ebp-4]; call sub_417600; ret 8. sub_417600 sets only ax (upper half =
        // high half of the event pointer). UNVERIFIED: this slot returns eax, so its upper 16 bits are that pointer
        // half in the original (JS: the int16 value only); callers of this slot that use the upper bits must be marked there.
        return var_4.getEventCode();
    }

    // Port of sub_417464 — PseudoC-result/sub_417464.c; ghidra (absent); disasm 0x417464
    // Slot +0x0c. __thiscall (ecx = this), 2 stack slots (ret 8): s0 = CList op; s1 is popped but never
    // read. Returns the raw CList item (the event record) of the op.
    /** Move cursor by CList op; return the raw event record */
    seekRecord(op: any, unused: any): any {
        // 0x41746b..0x417474: push dword [ebp+8]; ecx = this + 4; call sub_41f3c2; ret 8
        return sub_41f3c2(this.field_0x4, op);
    }

    // Port of sub_417480 — PseudoC-result/sub_417480.c; ghidra (absent); disasm 0x417480
    // Slot +0x10. __thiscall (ecx = this), 3 stack slots (ret 0xc): s0 = target, s1 = code (low word read by
    // sub_417620), s2 = time (passed directly, no CPtr temporary). Appends a new event record (insert mode 8).
    // Returns the sub_41f3e0 result.
    /** Append a new scheduled event record (target, code, time) to this bucket */
    addEvent(target: any, code: any, time: any): any {
        let ebx: any = zeroInit(sub_46a378(0x14), 'CRefItem_4777f0');  // 0x417488..0x417492: push 0x14; call operator new; add esp, 4; mov ebx, eax; decision X2 (ctor sub_417620 = CRefItem_4777f0)
        if (ebx) {                          // 0x417494..0x417496: test ebx, ebx; je 0x4174aa
            // 0x417498..0x4174a8: push dword [ebp+0x10]; push dword [ebp+0xc]; push dword [ebp+8]; mov ecx, ebx; call sub_417620; mov ebx, eax
            ebx = ebx.initRefItem4777f0(target, code, time);
        }
        // 0x4174aa..0x4174b3: push ebx; push 8; ecx = [ebp-4] + 4; call sub_41f3e0
        return sub_41f3e0(this.field_0x4, 8, ebx);
    }

    // Port of sub_4174c0 — PseudoC-result/sub_4174c0.c; ghidra (absent); disasm 0x4174c0
    // Slot +0x14. __thiscall (ecx = this), 1 stack slot (ret 4): s0 = target.
    // Iterates with slot +0x8 and removes every event of target with slot +0x18. Returns the count
    // (16-bit counter di, edi zeroed at 0x4174c8, so the upper half of eax is 0).
    /** Remove every event whose target is item; return removed count */
    removeAll(item: any): any {
        let edi: any = 0;                        // 0x4174c8: xor edi, edi
        // 0x4174ca..0x4174d1: push edi(0); push 4; mov ecx, ebx; call [vt+8]
        let esi: any = this.seek(4, edi);
        if (esi) {                          // 0x4174d6..0x4174d8: test esi, esi; jne 0x4174e3
            do {
                if (esi === item) {         // 0x4174e3..0x4174e6: cmp esi, [ebp+8]; jne 0x4174f1
                    this.removeCurrent();  // 0x4174e8..0x4174ec: mov ecx, ebx; call [vt+0x18]
                    edi = (edi + 1) & 0xffff;   // 0x4174ef: inc di (16-bit; upper half of edi stays 0)
                }
                esi = this.seek(5, 0);  // 0x4174f1..0x4174fc: push 0; push 5; mov ecx, ebx; call [vt+8]; mov esi, eax
            } while (esi);                  // 0x4174fe..0x417500: test esi, esi; jne 0x4174e3
        }
        return edi;                         // 0x4174da: mov eax, edi; ret 4
    }

    // Port of sub_417504 — PseudoC-result/sub_417504.c; ghidra (absent); disasm 0x417504
    // Slot +0x18. __thiscall (ecx = this), plain ret. Removes the cursor node and deletes its event record.
    // Returns eax as left by the last call (sub_41f670, or the record's deleting dtor).
    /** Unlink the cursor event and delete its record */
    removeCurrent(): any {
        const ebx = this.seekRecord(3, 0);  // 0x41750b..0x417516: push 0; push 3; mov ecx, esi; call [vt+0xc]; mov ebx, eax
        // If the CList is empty, sub_41f670 takes 0x41f679..0x41f67e (cmp word [esi+0xc], 0; je 0x41f6f5) and returns at
        // 0x41f6f9 without writing eax (JS: undefined), so eax is still the vt[0xc] result (0x417516: mov ebx, eax;
        // 0x417518: lea ecx, [esi+4] leaves eax).
        const listEmpty = this.field_0x4.field_0xc === 0;
        let eax: any = sub_41f670(this.field_0x4);     // 0x417518..0x41751b: lea ecx, [esi+4]; call sub_41f670 (remove cursor)
        if (listEmpty) eax = ebx;
        if (ebx) {                          // 0x417520..0x417522: test ebx, ebx; je 0x41752c
            eax = ebx.vt0(1);  // 0x417524..0x41752a: push 1; mov ecx, ebx; call [vt+0] (deleting dtor)
        }
        return eax;                         // 0x41752f: ret (eax from the last call)
    }

    // Port of sub_417810 — PseudoC-result/sub_417810.c; ghidra (absent); disasm 0x417810
    // Deleting dtor (vector-dtor callback of sub_4177e0). __thiscall (ecx = this), 1 stack slot (ret 4): s0 = flags.
    /** Destructor (CObList_Sched10); does not free the object. */
    destructObListSched10(arg2: any): any {
        setClass(this, CObList_Sched10);        // 0x41781a: mov dword [ebx], 0x477864
        sub_41f2c7(this.field_0x4);     // 0x417820..0x417823: lea ecx, [ebx+4]; call sub_41f2c7 (CList destroy)
        if ((arg2 & 0x1) !== 0) {       // 0x417828..0x41782c: test byte [ebp+8], 1; je 0x417837
            sub_46af0c(this);           // 0x41782e..0x417834: push ebx; call sub_46af0c (operator delete); add esp, 4
        }
        return this;                        // 0x417837: mov eax, ebx
    }

    // Port of sub_417840 — PseudoC-result/sub_417840.c; ghidra (absent); disasm 0x417840
    // Ctor (vector-ctor callback of sub_4172d7). fastcall (ecx = this), plain ret. Returns this.
    /** Constructor (CObList_Sched10). */
    initObListSched10(): any {
        sub_41f2b0(this.field_0x4);         // 0x417846..0x417849: lea ecx, [ebx+4]; call sub_41f2b0 (CList init)
        setClass(this, CObList_Sched10);            // 0x41784e: mov dword [ebx], 0x477864
        return this;                        // 0x417854: mov eax, ebx
    }

    vt4(...args: any[]): any { return (this as any).seekEventCode(...args); }   // call sites not yet resolved

    vt8(...args: any[]): any { return (this as any).seek(...args); }   // call sites not yet resolved

    vtc(...args: any[]): any { return (this as any).seekRecord(...args); }   // call sites not yet resolved

    vt10(...args: any[]): any { return (this as any).addEvent(...args); }   // call sites not yet resolved

    vt14(...args: any[]): any { return (this as any).removeAll(...args); }   // call sites not yet resolved

    vt18(...args: any[]): any { return (this as any).removeCurrent(...args); }   // call sites not yet resolved
}

