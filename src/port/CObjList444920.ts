// CObjList444920 — CList wrapper with its own method family, size 0x10, no vtable (CApp.md §8).
// The CList is field_0x0 (composition per X5). Instances: CApp+0x10824, obj(sub_417860)+0xfc,
// obj(sub_424360)+0x480.
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { sub_419080 } from "./classes.ts";
// </imports>

// CObjList444920 has no vtable; its member functions are methods of this class. zeroInit(obj, 'CObjList444920') gives an object its prototype.
export class CObjList444920 {
    [key: string]: any;   // fields are not declared yet

    // Port of sub_444920 — PseudoC-result/sub_444920.c; ghidra fcn.00444920.c; disasm 0x444920
    // Ctor. __fastcall (ecx = this), plain ret. Returns this.
    /** Constructor: initializes the embedded CList; returns this. */
    initObjList(): any {
      this.field_0x0.initList();          // 0x444927..0x44492a: mov ecx, [ebp-4]; call sub_41f2b0 (CList init at +0)
      return this;                         // 0x44492f: mov eax, [ebp-4]
    }

    // Port of sub_444936 — PseudoC-result/sub_444936.c; ghidra fcn.00444936.c; disasm 0x444936
    // Dtor. __fastcall (ecx = this), plain ret. Pops every item (deleting dtor on each), then CList destroy.
    /** Destructor: pops and deletes every item, then destroys the CList. */
    destroyObjList(): any {
      let ebx: any = this.field_0x0.navigate(0x4); // 0x44493d..0x444946: push 4; mov ecx, esi; call sub_41f3c2; mov ebx, eax
      if (ebx !== 0) {                      // 0x444948..0x44494a: test ebx, ebx; je 0x44496e
        do {
          this.field_0x0.removeCurrent();        // 0x44494c..0x44494e: mov ecx, esi; call sub_41f670
          if (ebx !== 0) {                  // 0x444953..0x444955: test ebx, ebx; je 0x44495f
            ebx.destroy(0x1);      // 0x444957..0x44495d: push 1; mov ecx, ebx; call [vt+0] (deleting dtor)
          }
          ebx = this.field_0x0.navigate(0x4); // 0x44495f..0x444968: push 4; mov ecx, esi; call sub_41f3c2; mov ebx, eax
        } while (ebx !== 0);                // 0x44496a..0x44496c: test ebx, ebx; jne 0x44494c
      }
      this.field_0x0.destroyList();            // 0x44496e..0x444970: mov ecx, esi; call sub_41f2c7
      return; // eax not set: original returns caller's stale eax (sub_41f2c7 returns "none")
    }

    // Port of sub_4449b0 — PseudoC-result/sub_4449b0.c; ghidra fcn.004449b0.c; disasm 0x4449b0
    // Clear. __fastcall (ecx = this), plain ret. Pops every item (deleting dtor on each); the CList stays alive.
    // eax at return = the last sub_41f3c2 result (0).
    /** Pops and deletes every item, keeping the list itself alive. */
    clearItems(): any {
      let ebx: any = this.field_0x0.navigate(0x4); // 0x4449b7..0x4449c0: push 4; mov ecx, esi; call sub_41f3c2; mov ebx, eax
      let eax: any = ebx;
      if (ebx !== 0) {                      // 0x4449c2..0x4449c4: test ebx, ebx; je 0x4449e8
        do {
          this.field_0x0.removeCurrent();        // 0x4449c6..0x4449c8: mov ecx, esi; call sub_41f670
          if (ebx !== 0) {                  // 0x4449cd..0x4449cf: test ebx, ebx; je 0x4449d9
            ebx.destroy(0x1);      // 0x4449d1..0x4449d7: push 1; mov ecx, ebx; call [vt+0] (deleting dtor)
          }
          ebx = this.field_0x0.navigate(0x4); // 0x4449d9..0x4449e2: push 4; mov ecx, esi; call sub_41f3c2; mov ebx, eax
          eax = ebx;
        } while (ebx !== 0);                // 0x4449e4..0x4449e6: test ebx, ebx; jne 0x4449c6
      }
      return eax;                           // 0x4449e8..0x4449eb: ret
    }

    // Port of sub_444a21 — PseudoC-result/sub_444a21.c; ghidra fcn.00444a21.c; disasm 0x444a21
    // Find by id. __thiscall (ecx = this), 1 stack slot (ret 4): s0 = id (only the low word is read).
    // Returns the first item whose sub_419080 low word equals id, else 0.
    /** Returns the first item whose 16-bit id equals id, or 0. */
    findItemById(id: any): any {
      const di = id & 0xffff;             // 0x444a29: mov di, word [ebp+8]
      let ebx: any = this.getFirstOrNextItem(0x1);       // 0x444a2d..0x444a36: push 1; mov ecx, esi; call sub_444a70; mov ebx, eax
      // 0x444a38..0x444a3a: test ebx, ebx; jne 0x444a45
      while (ebx !== 0) {
        // 0x444a45..0x444a4c: mov ecx, ebx; call sub_419080; cmp ax, di
        if ((sub_419080(ebx) & 0xffff) === di) { // 0x444a4f: jne 0x444a5a
          return ebx;                       // 0x444a51..0x444a57: mov eax, ebx; ret 4
        }
        ebx = this.getFirstOrNextItem(0x0);         // 0x444a5a..0x444a63: push 0; mov ecx, esi; call sub_444a70; mov ebx, eax
        // 0x444a65..0x444a69: test ebx, ebx; jne 0x444a45; jmp 0x444a3c
      }
      return 0;                             // 0x444a3c..0x444a42: xor eax, eax; ret 4
    }

    // Port of sub_444a70 — PseudoC-result/sub_444a70.c; ghidra fcn.00444a70.c; disasm 0x444a70
    // First/next. __thiscall (ecx = this), 1 stack slot (ret 4): s0 != 0 → first item (mode 4), else next (mode 5).
    /** Returns the first list item if fromStart is nonzero, else the next item. */
    getFirstOrNextItem(fromStart: any): any {
      if (fromStart !== 0) {                     // 0x444a77..0x444a7b: cmp dword [ebp+8], 0; je 0x444a8d
        return this.field_0x0.navigate(0x4); // 0x444a7d..0x444a8a: push 4; mov ecx, [ebp-4]; call sub_41f3c2; ret 4
      }
      return this.field_0x0.navigate(0x5); // 0x444a8d..0x444a9a: push 5; mov ecx, [ebp-4]; call sub_41f3c2; ret 4
    }
}

// Port of sub_444980 — PseudoC-result/sub_444980.c; ghidra fcn.00444980.c; disasm 0x444980
// Append. __thiscall (ecx = this), 1 stack slot (ret 4): s0 = item. If the insert fails the item is deleted.
// Returns the eax of the last call made.
export function sub_444980(arg1: any, arg2: any) {
  const var_4 = arg1;                   // 0x444985: mov [ebp-4], ecx
  const ebx = arg2;                     // 0x444988: mov ebx, [ebp+8]
  // 0x44498b..0x444991: push ebx; push 8; mov ecx, [ebp-4]; call sub_41f3e0
  let eax: any = var_4.field_0x0.insertItem(0x8, ebx);
  if ((eax & 0xffff) !== 0x1) {         // 0x444996..0x44499a: cmp ax, 1; je 0x4449a8
    if (ebx !== 0) {                    // 0x44499c..0x44499e: test ebx, ebx; je 0x4449a8
      eax = ebx.vt0(0x1);  // 0x4449a0..0x4449a6: push 1; mov ecx, ebx; call [vt+0] (deleting dtor)
    }
  }
  return eax;                           // 0x4449a8..0x4449ac: ret 4
}

