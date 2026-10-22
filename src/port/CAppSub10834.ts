// CAppSub10834 — embedded struct at CApp+0x10834, size 0x10, no vtable (CApp.md §9).
// Holds a CList (field_0x0, composition per X5) of CRefItem_491440 records (new(0x24) + sub_464160): a message
// history used for duplicate detection (sub_464280) and expired after 0x927c0 ms (sub_464307).
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { initLayout } from "../runtime/layouts.js";
import { CRefItem_491440 } from "./classes.ts";
import { strcmp } from "./crt.js";
import { readTickCount } from "./free_407e51.js";
import { getGameRecordId } from "./free_4167a0.js";
// </imports>

// CAppSub10834 has no vtable; its member functions are methods of this class (create one with new CAppSub10834()).
export class CAppSub10834 {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }


    // Port of sub_4641b4 — PseudoC-result/sub_4641b4.c; ghidra fcn.004641b4.c; disasm 0x4641b4
    // Ctor. __fastcall (ecx = this), plain ret. Returns this.
    /** Constructor: initializes the message history list; returns this. */
    initMessageHistory(): any {
      this.entries.initList();          // 0x4641bb..0x4641be: mov ecx, [ebp-4]; call sub_41f2b0 (CList init at +0)
      return this;                         // 0x4641c3: mov eax, [ebp-4]
    }

    // Port of sub_4641d0 — PseudoC-result/sub_4641d0.c; ghidra fcn.004641d0.c; disasm 0x4641d0
    // Dtor. __fastcall (ecx = this), plain ret. Pops every item (deleting dtor on each), then CList destroy.
    /** Destructor: deletes every history entry, then destroys the list. */
    destroyMessageHistory(): any {
      let ebx: any = this.entries.navigate(0x4); // 0x4641d7..0x4641e0: push 4; mov ecx, esi; call sub_41f3c2; mov ebx, eax
      if (ebx !== 0) {                      // 0x4641e2..0x4641e4: test ebx, ebx; je 0x464208
        do {
          this.entries.removeCurrent();        // 0x4641e6..0x4641e8: mov ecx, esi; call sub_41f670
          if (ebx !== 0) {                  // 0x4641ed..0x4641ef: test ebx, ebx; je 0x4641f9
            ebx.destroy(0x1);      // 0x4641f1..0x4641f7: push 1; mov ecx, ebx; call [vt+0] (deleting dtor)
          }
          ebx = this.entries.navigate(0x4); // 0x4641f9..0x464202: push 4; mov ecx, esi; call sub_41f3c2; mov ebx, eax
        } while (ebx !== 0);                // 0x464204..0x464206: test ebx, ebx; jne 0x4641e6
      }
      this.entries.destroyList();            // 0x464208..0x46420a: mov ecx, esi; call sub_41f2c7
      return; // eax not set: original returns caller's stale eax (sub_41f2c7 returns "none")
    }

    // Port of sub_464213 — PseudoC-result/sub_464213.c; ghidra fcn.00464213.c; disasm 0x464213
    // Append. __thiscall (ecx = this), 1 stack slot (ret 4): s0 = message object.
    // Returns the eax of the last call made (0 when the record could not be built).
    /** Appends a history entry built from the message's id, sequence and text. */
    recordMessage(message: any): any {
      let eax: any;
      // 0x46421f..0x464229: push 0x24; call operator new; add esp, 4; mov ebx, eax
      let ebx: any = new CRefItem_491440(); // decision X2 (ctor sub_464160 = CRefItem_491440)
      eax = ebx;
      if (ebx !== 0) {                      // 0x46422b..0x46422d: test ebx, ebx; je 0x464250
        // 0x46422f..0x464236: mov ecx, esi; call sub_4643a0; push eax
        // sub_4643a0 writes only ax (mov ax, word [ecx+0x118]); the pushed dword's upper half is stale, but the
        // callee sub_464160 reads only the low word of this slot (0x464198: mov ax, word [ebp+0x10]), so it is unobservable.
        const s2 = message.getSessionPort();
        const s1 = message.getSessionHostName();         // 0x464237..0x46423e: mov ecx, esi; call sub_4643c0; push eax
        const s0 = getGameRecordId(message);         // 0x46423f..0x464246: mov ecx, esi; call sub_4191a0; push eax
        ebx = ebx.initRefItem491440(s0, s1, s2);  // 0x464247..0x46424e: mov ecx, ebx; call sub_464160; mov ebx, eax
        eax = ebx;
      }
      if (ebx !== 0) {                      // 0x464250..0x464252: test ebx, ebx; je 0x464271
        // 0x464254..0x46425a: push ebx; push 8; mov ecx, [ebp-4]; call sub_41f3e0
        eax = this.entries.insertItem(0x8, ebx);
        if ((eax & 0xffff) !== 0x1) {       // 0x46425f..0x464263: cmp ax, 1; je 0x464271
          if (ebx !== 0) {                  // 0x464265..0x464267: test ebx, ebx; je 0x464271
            eax = ebx.destroy(0x1); // 0x464269..0x46426f: push 1; mov ecx, ebx; call [vt+0] (deleting dtor)
          }
        }
      }
      return eax;                           // 0x464271..0x464276: ret 4
    }

    // Port of sub_464280 — PseudoC-result/sub_464280.c; ghidra fcn.00464280.c; disasm 0x464280
    // Find duplicate. __thiscall (ecx = this), 1 stack slot (ret 4): s0 = message object.
    // Returns 1 if an item matches (sub_4643e0 == sub_4191a0, 16-bit sub_464400 == sub_4643a0, equal strings), else 0.
    /** Returns 1 if a history entry matches the message's id, sequence and text, else 0. */
    isDuplicateMessage(message: any): any {
      let ebx: any = this.entries.navigate(0x4); // 0x46428b..0x464294: push 4; mov ecx, edi; call sub_41f3c2; mov ebx, eax
      // 0x464296..0x464298: test ebx, ebx; jne 0x4642a3
      while (ebx !== 0) {
        // 0x4642a3..0x4642b5: mov ecx, ebx; call sub_4643e0; push eax; mov ecx, esi; call sub_4191a0; mov edx, eax;
        //                     pop eax; cmp eax, edx
        const eax_1 = ebx.getHistorySessionId();
        const edx_1 = getGameRecordId(message);
        if ((eax_1 | 0) === (edx_1 | 0)) {  // 0x4642b7: jne 0x4642f6
          // 0x4642b9..0x4642cb: mov ecx, ebx; call sub_464400; push eax; mov ecx, esi; call sub_4643a0; mov edx, eax;
          //                     pop eax; cmp ax, dx
          const eax_2 = ebx.getHistorySessionPort();
          const edx_2 = message.getSessionPort();
          if ((eax_2 & 0xffff) === (edx_2 & 0xffff)) { // 0x4642ce: jne 0x4642f6
            // 0x4642d0: call sub_4643c0 — ecx still = esi (set at 0x4642c1; sub_4643a0 does not modify ecx)
            const s1 = message.getSessionHostName();     // 0x4642d0..0x4642d5: call sub_4643c0; push eax
            const s0 = ebx.getHistoryHostName();     // 0x4642d6..0x4642dd: mov ecx, ebx; call sub_464420; push eax
            // 0x4642de..0x4642e3: call sub_4691c0 (strcmp); add esp, 8
            if (strcmp(s0, s1) === 0) { // 0x4642e6..0x4642e8: test eax, eax; jne 0x4642f6
              return 1;                     // 0x4642ea..0x4642f3: mov eax, 1; ret 4
            }
          }
        }
        ebx = this.entries.navigate(0x5); // 0x4642f6..0x4642ff: push 5; mov ecx, edi; call sub_41f3c2; mov ebx, eax
        // 0x464301..0x464305: test ebx, ebx; jne 0x4642a3; jmp 0x46429a
      }
      return 0;                             // 0x46429a..0x4642a0: xor eax, eax; ret 4
    }

    // Port of sub_464307 — PseudoC-result/sub_464307.c; ghidra fcn.00464307.c; disasm 0x464307
    // Expire. __fastcall (ecx = this), plain ret. Deletes every item whose sub_464440 time + 0x927c0 < GetTickCount
    // (signed compare). Every return has eax = the last sub_41f3c2 result (0).
    /** Deletes history entries older than 600000 ms. */
    expireOldEntries(): any {
      let ebx: any = this.entries.navigate(0x4); // 0x46430e..0x464317: push 4; mov ecx, esi; call sub_41f3c2; mov ebx, eax
      let eax: any = ebx;
      // 0x464319..0x46431b: test ebx, ebx; jne 0x464343
      while (ebx !== 0) {
        // 0x464343..0x464348: call sub_408b87 (GetTickCount); push eax
        const t = readTickCount();
        // 0x464349..0x46434b: mov ecx, ebx; call sub_464440
        const ecx = (ebx.getHistoryTimestamp() + 0x927c0) | 0; // 0x464350: lea ecx, [eax+0x927c0]
        // 0x464356..0x464359: pop eax; cmp eax, ecx; jg 0x464321 (signed)
        if ((t | 0) > ecx) {
          this.entries.removeCurrent();        // 0x464321..0x464323: mov ecx, esi; call sub_41f670
          if (ebx !== 0) {                  // 0x464328..0x46432a: test ebx, ebx; je 0x464334
            ebx.destroy(0x1);      // 0x46432c..0x464332: push 1; mov ecx, ebx; call [vt+0] (deleting dtor)
          }
          ebx = this.entries.navigate(0x4); // 0x464334..0x46433d: push 4; mov ecx, esi; call sub_41f3c2; mov ebx, eax
          eax = ebx;
        } else {
          ebx = this.entries.navigate(0x5); // 0x46435b..0x464364: push 5; mov ecx, esi; call sub_41f3c2; mov ebx, eax
          eax = ebx;
          // 0x464366: jmp 0x46433f
        }

        // 0x46433f..0x464341: test ebx, ebx; je 0x46431d
      }
      return eax;                           // 0x46431d..0x464320: ret
    }
}

