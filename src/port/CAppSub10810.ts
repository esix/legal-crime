// CAppSub10810 — embedded struct at CApp+0x10810, size 0x14, no vtable (CApp.md §7).
// Holds a CList (field_0x0, composition per X5) of CRefItem_48e48c records (new(0xcc) + sub_45ec80) kept sorted
// by the mode in field_0x10 (0 / 1: string compare, 5: int compare).
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { initLayout } from "../runtime/layouts.js";
import { CList, CRefItem_48e48c } from "./classes.ts";
import { strcmp } from "./crt.js";
// </imports>

// CAppSub10810 has no vtable; its member functions are methods of this class (create one with new CAppSub10810()).
export class CAppSub10810 {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }


    // Port of sub_45ef50 — PseudoC-result/sub_45ef50.c; ghidra fcn.0045ef50.c; disasm 0x45ef50
    // Ctor. __fastcall (ecx = this), plain ret. Returns this.
    /** Constructor: initializes the record list and sets sort mode to 0. */
    initSortedList(): any {
      this.records.initList();            // 0x45ef56..0x45ef58: mov ecx, ebx; call sub_41f2b0 (CList init at +0)
      this.sortMode = 0;                   // 0x45ef5d: mov dword [ebx+0x10], 0
      return this;                           // 0x45ef64: mov eax, ebx
    }

    // Port of sub_45ef70 — PseudoC-result/sub_45ef70.c; ghidra fcn.0045ef70.c; disasm 0x45ef70
    // Dtor. __fastcall (ecx = this), plain ret. Pops every item (deleting dtor on each), then CList destroy.
    /** Destructor: deletes every record, then destroys the list. */
    destroySortedList(): any {
      let ebx: any = this.records.navigate(0x4); // 0x45ef77..0x45ef80: push 4; mov ecx, esi; call sub_41f3c2; mov ebx, eax
      if (ebx !== 0) {                      // 0x45ef82..0x45ef84: test ebx, ebx; je 0x45efa8
        do {
          this.records.removeCurrent();        // 0x45ef86..0x45ef88: mov ecx, esi; call sub_41f670
          if (ebx !== 0) {                  // 0x45ef8d..0x45ef8f: test ebx, ebx; je 0x45ef99
            ebx.destroy(0x1);      // 0x45ef91..0x45ef97: push 1; mov ecx, ebx; call [vt+0] (deleting dtor)
          }
          ebx = this.records.navigate(0x4); // 0x45ef99..0x45efa2: push 4; mov ecx, esi; call sub_41f3c2; mov ebx, eax
        } while (ebx !== 0);                // 0x45efa4..0x45efa6: test ebx, ebx; jne 0x45ef86
      }
      this.records.destroyList();            // 0x45efa8..0x45efaa: mov ecx, esi; call sub_41f2c7
      return; // eax not set: original returns caller's stale eax (sub_41f2c7 returns "none")
    }

    // Port of sub_45efb3 — PseudoC-result/sub_45efb3.c; ghidra fcn.0045efb3.c; disasm 0x45efb3
    // Sorted insert. __thiscall (ecx = this), 1 stack slot (ret 4): s0 = item (CRefItem_48e48c).
    // Returns the eax of the last call made (sub_41f3e0 result or the item's deleting-dtor result).
    /** Inserts a record at its sorted position per the sort mode; deletes it if the insert fails. */
    insertSorted(item: any): any {
      let var_8: any = 1;                        // 0x45efc1: mov dword [ebp-8], 1
      let eax: any;
      let target: any;                           // insert site reached: 0x45efd7 (mode 8), 0x45f02d (mode 6), 0x45f0a0 (mode 4)
      let ebx: any = this.records.navigate(0x4); // 0x45efc8..0x45efd1: push 4; mov ecx, edi; call sub_41f3c2; mov ebx, eax
      if (ebx === 0) {                      // 0x45efd3..0x45efd5: test ebx, ebx; jne 0x45eff0
        target = 0x45efd7;
      } else {
        // 0x45eff0..0x45eff3: lea ecx, [edi+0x10]; mov [ebp-4], ecx (var_4 = &edi.field_0x10)
        for (;;) {
          // 0x45eff6..0x45eff9: mov ecx, [ebp-4]; mov ecx, [ecx]
          const ecx = this.sortMode;
          let greater: any = false;              // true → 0x45f027 / 0x45f09a (item sorts before ebx); false → 0x45f04b
          if (ecx === 0) {                  // 0x45effb..0x45effd: test ecx, ecx; je 0x45f00b
            // 0x45f00b..0x45f01b: mov ecx, esi; call sub_436d30; push eax; mov ecx, ebx; call sub_436d30; push eax;
            //                     call sub_4691c0 (strcmp); add esp, 8
            const s1 = item.getEntryName();
            const s0 = ebx.getEntryName();
            eax = strcmp(s0, s1);
            greater = eax > 0;              // 0x45f023..0x45f025: test eax, eax; jle 0x45f04b (signed)
          } else if (ecx === 0x1) {         // 0x45efff..0x45f002: cmp ecx, 1; je 0x45f066
            // 0x45f066..0x45f076: mov ecx, esi; call sub_436d70; push eax; mov ecx, ebx; call sub_436d70; push eax;
            //                     call sub_4691c0 (strcmp); add esp, 8
            const s1 = item.getEntryComment();
            const s0 = ebx.getEntryComment();
            eax = strcmp(s0, s1);
            greater = eax > 0;              // 0x45f07e..0x45f080: test eax, eax; jle 0x45f04b (signed); jmp 0x45f09a
          } else if (ecx === 0x5) {         // 0x45f004..0x45f007: cmp ecx, 5; je 0x45f084
            // 0x45f084..0x45f095: mov ecx, esi; call sub_436d50; push eax; mov ecx, ebx; call sub_436d50;
            //                     mov ecx, eax; pop eax
            const a = item.getEntryNumber();
            const c = ebx.getEntryNumber();
            eax = a;
            greater = (a | 0) > (c | 0);    // 0x45f096..0x45f098: cmp eax, ecx; jle 0x45f04b (signed)
          }
          // any other mode: 0x45f009: jmp 0x45f04b
          if (greater) {
            // 0x45f027 / 0x45f09a: cmp dword [ebp-8], 0; jne 0x45f0a0 / je 0x45f02d
            target = (var_8 !== 0) ? 0x45f0a0 : 0x45f02d;
            break;
          }
          var_8 = 0;                        // 0x45f04b: mov dword [ebp-8], 0
          ebx = this.records.navigate(0x5); // 0x45f052..0x45f05b: push 5; mov ecx, edi; call sub_41f3c2; mov ebx, eax
          if (ebx === 0) {                  // 0x45f05d..0x45f061: test ebx, ebx; jne 0x45eff6; jmp 0x45efd7
            target = 0x45efd7;
            break;
          }
        }
      }
      if (target === 0x45efd7) {
        // 0x45efd7..0x45efdc: push esi; push 8; mov ecx, edi; call sub_41f3e0
        eax = this.records.insertItem(0x8, item);
        if ((eax & 0xffff) === 0x1) {       // 0x45efe1..0x45efe5: cmp ax, 1; jne 0x45f03d
          return eax;                       // 0x45efe7..0x45efed: ret 4
        }
      } else if (target === 0x45f02d) {
        // 0x45f02d..0x45f032: push esi; push 6; mov ecx, edi; call sub_41f3e0
        eax = this.records.insertItem(0x6, item);
        if ((eax & 0xffff) === 0x1) {       // 0x45f037..0x45f03b: cmp ax, 1; je 0x45efe7
          return eax;                       // 0x45efe7..0x45efed: ret 4
        }
      } else {
        // 0x45f0a0..0x45f0a5: push esi; push 4; mov ecx, edi; call sub_41f3e0
        eax = this.records.insertItem(0x4, item);
        if ((eax & 0xffff) === 0x1) {       // 0x45f0aa..0x45f0ae: cmp ax, 1; je 0x45efe7
          return eax;                       // 0x45efe7..0x45efed: ret 4
        }

        // 0x45f0b4: jmp 0x45f03d
      }
      if (item !== 0) {                      // 0x45f03d..0x45f03f: test esi, esi; je 0x45efe7
        eax = item.destroy(0x1);    // 0x45f041..0x45f047: push 1; mov ecx, esi; call [vt+0] (deleting dtor)
      }
      return eax;                           // 0x45f049 → 0x45efe7..0x45efed: ret 4
    }

    // Port of sub_45f0f8 — PseudoC-result/sub_45f0f8.c; ghidra fcn.0045f0f8.c; disasm 0x45f0f8
    // Handle a message object. __thiscall (ecx = this), 1 stack slot (ret 4): s0 = packet (CBuffer256).
    // Packet type 0x7a: update matching items or insert a new CRefItem_48e48c; other types: remove matching items.
    /** Type 0x7a packet updates or adds a matching record; other types remove matching records. */
    processGameListPacket(packet: any): any {
      let esi: any = packet;                       // 0x45f100: mov esi, [ebp+8]
      let ebx: any;
      const eax = esi.getMessageType();          // 0x45f103..0x45f105: mov ecx, esi; call sub_41f040
      if (eax !== 0x7a) {                   // 0x45f10a..0x45f10d: cmp eax, 0x7a; jne 0x45f1b7
        ebx = this.records.navigate(0x4); // 0x45f1b7..0x45f1c0: push 4; mov ecx, edi; call sub_41f3c2; mov ebx, eax
        // 0x45f1c2..0x45f1c4: test ebx, ebx; je 0x45f135
        while (ebx !== 0) {
          // 0x45f1ca..0x45f1cd: push esi; mov ecx, ebx; call sub_45edb6
          if (ebx.isPacketFromHostAddress(esi) !== 0) { // 0x45f1d2..0x45f1d4: test eax, eax; jne 0x45f184
            this.records.removeCurrent();      // 0x45f184..0x45f186: mov ecx, edi; call sub_41f670
            esi = 0;                        // 0x45f18b: xor esi, esi
            if (ebx !== 0) {                // 0x45f18d..0x45f18f: test ebx, ebx; je 0x45f199
              ebx.destroy(0x1);    // 0x45f191..0x45f197: push 1; mov ecx, ebx; call [vt+0] (deleting dtor)
            }
            ebx = 0;                        // 0x45f199: xor ebx, ebx; jmp 0x45f1c2
          } else {
            ebx = this.records.navigate(0x5); // 0x45f1d6..0x45f1df: push 5; mov ecx, edi; call sub_41f3c2; mov ebx, eax
            // 0x45f1e1: jmp 0x45f1c2
          }
        }
        return; // 0x45f135..0x45f139: ret 4 — eax not set: original returns caller's stale eax
      }
      ebx = this.records.navigate(0x4); // 0x45f113..0x45f11c: push 4; mov ecx, edi; call sub_41f3c2; mov ebx, eax
      // 0x45f11e..0x45f120: test ebx, ebx; jne 0x45f13c
      while (ebx !== 0) {
        // 0x45f13c..0x45f13f: push esi; mov ecx, ebx; call sub_45ee60
        if (ebx.refreshHostFromPacket(esi) !== 0) {   // 0x45f144..0x45f146: test eax, eax; jne 0x45f19d
          esi = 0;                          // 0x45f19d: xor esi, esi
          ebx = 0;                          // 0x45f19f: xor ebx, ebx
        } else {
          ebx = this.records.navigate(0x5); // 0x45f148..0x45f151: push 5; mov ecx, edi; call sub_41f3c2; mov ebx, eax
          // 0x45f153: jmp 0x45f1a1
        }

        // 0x45f1a1..0x45f1a5: test ebx, ebx; jne 0x45f13c; jmp 0x45f122
      }
      if (esi === 0) {                      // 0x45f122..0x45f124: test esi, esi; jne 0x45f155
        const eax_1 = this.sortMode;       // 0x45f126: mov eax, [edi+0x10]
        if (eax_1 > 0) {                    // 0x45f129..0x45f12b: test eax, eax; jle 0x45f135 (signed)
          this.setSortMode(eax_1);           // 0x45f12d..0x45f130: push eax; mov ecx, edi; call sub_45f1e8
        }
        return; // 0x45f135..0x45f139: ret 4 — eax not set: original returns caller's stale eax
      }
      // 0x45f155..0x45f162: push 0xcc; call operator new; add esp, 4; mov ebx, eax
      ebx = new CRefItem_48e48c(); // decision X2 (ctor sub_45ec80 = CRefItem_48e48c)
      if (ebx !== 0) {                      // 0x45f164..0x45f166: test ebx, ebx; je 0x45f172
        ebx = ebx.initRefItem48e48c(esi);         // 0x45f168..0x45f170: push esi; mov ecx, ebx; call sub_45ec80; mov ebx, eax
      }
      if (ebx !== 0) {                      // 0x45f172..0x45f174: test ebx, ebx; jne 0x45f1aa
        this.insertSorted(ebx);               // 0x45f1aa..0x45f1ad: push ebx; mov ecx, edi; call sub_45efb3
        return; // 0x45f1b2 → 0x45f135..0x45f139: ret 4 — eax not set: original returns caller's stale eax
      }
      if (esi !== 0) {                      // 0x45f176..0x45f178: test esi, esi; je 0x45f135
        esi.destroy(0x1);          // 0x45f17a..0x45f180: push 1; mov ecx, esi; call [vt+0] (deleting dtor)
      }
      return; // 0x45f182 → 0x45f135..0x45f139: ret 4 — eax not set: original returns caller's stale eax
    }

    // Port of sub_45f1e8 — PseudoC-result/sub_45f1e8.c; ghidra fcn.0045f1e8.c; disasm 0x45f1e8
    // Set sort mode and re-sort. __thiscall (ecx = this), 1 stack slot (ret 4): s0 = new mode.
    // Moves every item into a stack-local CList ([ebp-0x10]), then re-inserts each through sub_45efb3.
    /** Changes the sort mode and re-sorts all records by reinserting them. */
    setSortMode(mode: any): any {
      const var_10 = new CList(); // [ebp-0x10]: stack-local CList (decision X2)
      var_10.initList();                   // 0x45f1f2..0x45f1f5: lea ecx, [ebp-0x10]; call sub_41f2b0
      // 0x45f1fa..0x45f200: mov eax, [esi+0x10]; cmp eax, [ebp+8]; je 0x45f27a
      if ((this.sortMode | 0) !== (mode | 0)) {
        this.sortMode = mode | 0;          // 0x45f202..0x45f205: mov ecx, [ebp+8]; mov [esi+0x10], ecx
        let ebx: any = this.records.navigate(0x4); // 0x45f208..0x45f211: push 4; mov ecx, esi; call sub_41f3c2; mov ebx, eax
        if (ebx !== 0) {                    // 0x45f213..0x45f215: test ebx, ebx; je 0x45f24a
          do {
            this.records.removeCurrent();      // 0x45f217..0x45f219: mov ecx, esi; call sub_41f670
            // 0x45f21e..0x45f224: push ebx; push 8; lea ecx, [ebp-0x10]; call sub_41f3e0
            const ax = var_10.insertItem(0x8, ebx);
            if ((ax & 0xffff) !== 0x1) {    // 0x45f229..0x45f22d: cmp ax, 1; je 0x45f23b
              if (ebx !== 0) {              // 0x45f22f..0x45f231: test ebx, ebx; je 0x45f23b
                ebx.destroy(0x1);  // 0x45f233..0x45f239: push 1; mov ecx, ebx; call [vt+0] (deleting dtor)
              }
            }
            ebx = this.records.navigate(0x4); // 0x45f23b..0x45f244: push 4; mov ecx, esi; call sub_41f3c2; mov ebx, eax
          } while (ebx !== 0);              // 0x45f246..0x45f248: test ebx, ebx; jne 0x45f217
        }
        ebx = var_10.navigate(0x4);      // 0x45f24a..0x45f254: push 4; lea ecx, [ebp-0x10]; call sub_41f3c2; mov ebx, eax
        if (ebx !== 0) {                    // 0x45f256..0x45f258: test ebx, ebx; je 0x45f27a
          do {
            var_10.removeCurrent();             // 0x45f25a..0x45f25d: lea ecx, [ebp-0x10]; call sub_41f670
            this.insertSorted(ebx);           // 0x45f262..0x45f265: push ebx; mov ecx, esi; call sub_45efb3
            ebx = var_10.navigate(0x4);  // 0x45f26a..0x45f274: push 4; lea ecx, [ebp-0x10]; call sub_41f3c2; mov ebx, eax
          } while (ebx !== 0);              // 0x45f276..0x45f278: test ebx, ebx; jne 0x45f25a
        }
      }
      var_10.destroyList();                   // 0x45f27a..0x45f27d: lea ecx, [ebp-0x10]; call sub_41f2c7
      return; // 0x45f287: ret 4 — eax not set: original returns caller's stale eax
    }

    // Port of sub_45f0b6 — PseudoC-result/sub_45f0b6.c; ghidra fcn.0045f0b6.c; disasm 0x45f0b6
    // List iterator of CAppSub10810: s0 != 0 → first item (CList mode 4), else next item (mode 5).
    // __thiscall (ecx = CAppSub10810, CList at field_0x0 per X5), ret 0x4. Returns sub_41f3c2's eax.
    /** Returns the first list entry when restart is nonzero, otherwise the next entry. */
    iterateEntries(restart: any): any {
      // 0x45f0ba..0x45f0c1: mov [ebp-0x4], ecx; cmp dword [ebp+0x8], 0x0; je 0x45f0d3
      if (restart !== 0) {
        return this.records.navigate(0x4);            // 0x45f0c3..0x45f0c8: push 0x4; mov ecx, [ebp-0x4]; call sub_41f3c2
      }
      return this.records.navigate(0x5);              // 0x45f0d3..0x45f0d8: push 0x5; mov ecx, [ebp-0x4]; call sub_41f3c2
    }

    // Port of sub_45f0e3 — PseudoC-result/sub_45f0e3.c; ghidra fcn.0045f0e3.c; disasm 0x45f0e3
    // __thiscall (ecx = CAppSub10810, CList at field_0x0 per X5), plain `ret`. Returns sub_41f3c2(list, 8).
    /** Moves the list cursor to the last entry and returns it. */
    getLastEntry(): any {
      return this.records.navigate(0x8);              // 0x45f0e7..0x45f0ef: mov [ebp-0x4], ecx; push 0x8; mov ecx, [ebp-0x4]; call sub_41f3c2
    }
}

