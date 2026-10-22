// CObList_Sched — vtable 0x477828, size 0x14 (docs/specs/structs/WorldScheduler.md §G).
// One bucket of a CScheduler day array (E.3a). field_0x4 = embedded CList (nested object, §I).
// Elements are CRefItem_4777f0 event records, inserted directly as the CList item.
// <imports>
import { zeroInit } from "../runtime/layouts.js";
import { sub_41f2b0, sub_41f2c7, sub_41f3c2, sub_41f3e0, sub_41f670 } from "./CList.js";
import { sub_402cb0 } from "./CPtr.js";
import { setClass } from "./classes.ts";
import { sub_46a378, sub_46af0c } from "./crt.js";
// </imports>

// vtable 0x477828
export class CObList_Sched {
    [key: string]: any;   // fields are not declared yet
    // Port of sub_416825 — PseudoC-result/sub_416825.c; ghidra (absent); disasm 0x416825
    // Slot +0x08. __thiscall (ecx = this), 2 stack slots (ret 8): s0 = CList op; s1 is popped but never
    // read (callers push it, e.g. 0x41694a push edi(0)). Returns the event target (event+8) or 0.
    /** Move cursor by CList op; return the event's target object or 0 */
    seek(op: any, unused: any): any {
        // 0x41682e..0x416837: push dword [ebp+8]; ecx = this + 4; call sub_41f3c2
        const eax = sub_41f3c2(this.field_0x4, op);
        const var_4 = eax;                  // 0x41683e: mov [ebp-4], eax
        if (!eax) {                         // 0x41683c / 0x416841: test eax, eax; jne 0x41684b
            return 0;                       // 0x416843: xor eax, eax; ret 8
        }
        return var_4.getWrappedObject();           // 0x41684b..0x41684e: mov ecx, [ebp-4]; call sub_4175c0; ret 8
    }

    // Port of sub_416860 — PseudoC-result/sub_416860.c; ghidra (absent); disasm 0x416860
    // Slot +0x00. __thiscall (ecx = this), 3 stack slots (ret 0xc): s0 = out CPtr, s1 = CList op; s2 is
    // popped but never read. *out = event time (sub_4175e0) or 0 (sub_402cb0); returns out.
    /** Move cursor by CList op; write event time (or 0) to out param */
    seekEventTime(outTime: any, op: any, unused: any): any {
        // 0x416869..0x416872: push dword [ebp+0xc]; ecx = this + 4; call sub_41f3c2
        const eax = sub_41f3c2(this.field_0x4, op);
        const var_4 = eax;                  // 0x416879: mov [ebp-4], eax
        if (!eax) {                         // 0x416877 / 0x41687c: test eax, eax; jne 0x41688e
            return sub_402cb0(outTime, 0);     // 0x41687e..0x416883: push 0; mov ecx, [ebp+8]; call sub_402cb0; ret 0xc
        }
        return var_4.getEventTime(outTime);     // 0x41688e..0x416894: push dword [ebp+8]; mov ecx, [ebp-4]; call sub_4175e0; ret 0xc
    }

    // Port of sub_4168a0 — PseudoC-result/sub_4168a0.c; ghidra (absent); disasm 0x4168a0
    // Slot +0x04. __thiscall (ecx = this), 2 stack slots (ret 8): s0 = CList op; s1 is popped but never
    // read. Returns the event code (sub_417600) or 0.
    /** Move cursor by CList op; return the event's code or 0 */
    seekEventCode(op: any, unused: any): any {
        // 0x4168a9..0x4168b2: push dword [ebp+8]; ecx = this + 4; call sub_41f3c2
        const eax = sub_41f3c2(this.field_0x4, op);
        const var_4 = eax;                  // 0x4168b9: mov [ebp-4], eax
        if (!eax) {                         // 0x4168b7 / 0x4168bc: test eax, eax; jne 0x4168c6
            return 0;                       // 0x4168be: xor eax, eax; ret 8
        }
        // 0x4168c6..0x4168c9: mov ecx, [ebp-4]; call sub_417600; ret 8. sub_417600 sets only ax (upper half =
        // high half of the event pointer). UNVERIFIED: this slot returns eax, so its upper 16 bits are that pointer
        // half in the original (JS: the int16 value only); callers of this slot that use the upper bits must be marked there.
        return var_4.getEventCode();
    }

    // Port of sub_4168d4 — PseudoC-result/sub_4168d4.c; ghidra (absent); disasm 0x4168d4
    // Slot +0x0c. __thiscall (ecx = this), 2 stack slots (ret 8): s0 = CList op; s1 is popped but never
    // read. Returns the raw CList item (the event record) of the op.
    /** Move cursor by CList op; return the raw event record */
    seekRecord(op: any, unused: any): any {
        // 0x4168db..0x4168e4: push dword [ebp+8]; ecx = this + 4; call sub_41f3c2; ret 8
        return sub_41f3c2(this.field_0x4, op);
    }

    // Port of sub_4168f0 — PseudoC-result/sub_4168f0.c; ghidra (absent); disasm 0x4168f0
    // Slot +0x10. __thiscall (ecx = this), 3 stack slots (ret 0xc): s0 = target, s1 = code (low word read by
    // sub_417620), s2 = time. Appends a new event record (insert mode 8). Returns the sub_41f3e0 result.
    /** Append a new scheduled event record (target, code, time) to this bucket */
    addEvent(target: any, code: any, time: any): any {
        const var_4 = zeroInit({}, 'CPtr'); // [ebp-0x4] stack CPtr temporary (decision X2 / X3)
        let ebx: any = zeroInit(sub_46a378(0x14), 'CRefItem_4777f0');  // 0x4168fa..0x416904: push 0x14; call operator new; add esp, 4; mov ebx, eax; decision X2 (ctor sub_417620 = CRefItem_4777f0)
        if (ebx) {                          // 0x416906..0x416908: test ebx, ebx; je 0x416926
            const eax = sub_402cb0(var_4, time);   // 0x41690a..0x416910: push dword [ebp+0x10]; lea ecx, [ebp-4]; call sub_402cb0
            // 0x416915..0x416924: push dword [eax]; push dword [ebp+0xc]; push dword [ebp+8]; mov ecx, ebx; call sub_417620; mov ebx, eax
            ebx = ebx.initRefItem4777f0(target, code, eax.field_0x0);
        }
        // 0x416926..0x41692f: push ebx; push 8; ecx = [ebp-8] + 4; call sub_41f3e0
        return sub_41f3e0(this.field_0x4, 8, ebx);
    }

    // Port of sub_416940 — PseudoC-result/sub_416940.c; ghidra (absent); disasm 0x416940
    // Slot +0x14. __thiscall (ecx = this), 1 stack slot (ret 4): s0 = target.
    // Iterates with slot +0x8 and removes every event of target with slot +0x18. Returns the count
    // (16-bit counter di, edi zeroed at 0x416948, so the upper half of eax is 0).
    /** Remove every event whose target is item; return removed count */
    removeAll(item: any): any {
        let edi: any = 0;                        // 0x416948: xor edi, edi
        // 0x41694a..0x416951: push edi(0); push 4; mov ecx, ebx; call [vt+8]
        let esi: any = this.seek(4, edi);
        if (esi) {                          // 0x416956..0x416958: test esi, esi; jne 0x416963
            do {
                if (esi === item) {         // 0x416963..0x416966: cmp esi, [ebp+8]; jne 0x416971
                    this.removeCurrent();  // 0x416968..0x41696c: mov ecx, ebx; call [vt+0x18]
                    edi = (edi + 1) & 0xffff;   // 0x41696f: inc di (16-bit; upper half of edi stays 0)
                }
                esi = this.seek(5, 0);  // 0x416971..0x41697c: push 0; push 5; mov ecx, ebx; call [vt+8]; mov esi, eax
            } while (esi);                  // 0x41697e..0x416980: test esi, esi; jne 0x416963
        }
        return edi;                         // 0x41695a: mov eax, edi; ret 4
    }

    // Port of sub_416984 — PseudoC-result/sub_416984.c; ghidra (absent); disasm 0x416984
    // Slot +0x18. __thiscall (ecx = this), plain ret. Removes the cursor node and deletes its event record.
    // Returns eax as left by the last call (sub_41f670, or the record's deleting dtor).
    /** Unlink the cursor event and delete its record */
    removeCurrent(): any {
        const ebx = this.seekRecord(3, 0);  // 0x41698b..0x416996: push 0; push 3; mov ecx, esi; call [vt+0xc]; mov ebx, eax
        // UNVERIFIED: if the CList is empty (word +0xc == 0) sub_41f670 never writes eax (JS: undefined); the original
        // then returns the stale eax = the vt[0xc] result still in eax (= ebx, 0x416996). Callers using this result must be marked.
        let eax: any = sub_41f670(this.field_0x4);     // 0x416998..0x41699b: lea ecx, [esi+4]; call sub_41f670 (remove cursor)
        if (ebx) {                          // 0x4169a0..0x4169a2: test ebx, ebx; je 0x4169ac
            eax = ebx.destroy(1);  // 0x4169a4..0x4169aa: push 1; mov ecx, ebx; call [vt+0] (deleting dtor)
        }
        return eax;                         // 0x4169af: ret (eax from the last call)
    }

    // Port of sub_417790 — PseudoC-result/sub_417790.c; ghidra (absent); disasm 0x417790
    // Deleting dtor (vector-dtor callback of sub_417760). __thiscall (ecx = this), 1 stack slot (ret 4): s0 = flags.
    /** Deleting destructor: frees the embedded list and deletes this if flags bit 0 set. */
    destroySchedList(flags: any): any {
        setClass(this, CObList_Sched);        // 0x41779a: mov dword [ebx], 0x477828
        sub_41f2c7(this.field_0x4);     // 0x4177a0..0x4177a3: lea ecx, [ebx+4]; call sub_41f2c7 (CList destroy)
        if ((flags & 0x1) !== 0) {       // 0x4177a8..0x4177ac: test byte [ebp+8], 1; je 0x4177b7
            sub_46af0c(this);           // 0x4177ae..0x4177b4: push ebx; call sub_46af0c (operator delete); add esp, 4
        }
        return this;                        // 0x4177b7: mov eax, ebx
    }

    // Port of sub_4177c0 — PseudoC-result/sub_4177c0.c; ghidra (absent); disasm 0x4177c0
    // Ctor (vector-ctor callback of sub_416e35). fastcall (ecx = this), plain ret. Returns this.
    /** Constructor (CObList_Sched). */
    initObListSched(): any {
        sub_41f2b0(this.field_0x4);         // 0x4177c6..0x4177c9: lea ecx, [ebx+4]; call sub_41f2b0 (CList init)
        setClass(this, CObList_Sched);            // 0x4177ce: mov dword [ebx], 0x477828
        return this;                        // 0x4177d4: mov eax, ebx
    }

    vt4(...args: any[]): any { return (this as any).seekEventCode(...args); }   // call sites not yet resolved

    vt8(...args: any[]): any { return (this as any).seek(...args); }   // call sites not yet resolved

    vtc(...args: any[]): any { return (this as any).seekRecord(...args); }   // call sites not yet resolved

    vt10(...args: any[]): any { return (this as any).addEvent(...args); }   // call sites not yet resolved

    vt14(...args: any[]): any { return (this as any).removeAll(...args); }   // call sites not yet resolved

    vt18(...args: any[]): any { return (this as any).removeCurrent(...args); }   // call sites not yet resolved
}

