// CAppSub68 — embedded struct at CApp+0x68, size 0x14, no vtable (CApp.md §2).
// Holds a CList (field_0x0, composition per X5) of CRefItem_48d620 records (new(0x11c) + sub_43dee0), kept sorted
// by the mode in field_0x10 (0..5, dispatched through the jump table at image 0x48d608 in sub_43e113).
// Faithful port; see docs/specs/structs/_conventions.md.
//
// Representations used in this file:
//  - G.data_477994 is the CApp pointer (ecx of CApp::sub_43e540 / sub_43e560).
//  - G.data_488c10 is the mutable char*[6] array at 0x488c10 (_globals.md; written by sub_433db0).
//  - Import 0x401edc = Beep (crt-library.md import table).
// <imports>
import { G } from "../runtime/globals.js";
import { ro_u32 } from "../runtime/image.js";
import { initLayout } from "../runtime/layouts.js";
import { lo16s, ugt } from "../runtime/mem.js";
import { Beep } from "../runtime/win32.js";
import { CList, CRefItem_48d620 } from "./classes.ts";
import { strcmp } from "./crt.js";
import { playGameSound } from "./free_407e51.js";
// </imports>

// CAppSub68 has no vtable; its member functions are methods of this class (create one with new CAppSub68()).
export class CAppSub68 {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }


    // Port of sub_43e0b0 — PseudoC-result/sub_43e0b0.c; ghidra fcn.0043e0b0.c; disasm 0x43e0b0
    // Ctor. __fastcall (ecx = this), plain ret. Returns this.
    /** Constructor: initializes the record list and sets sort mode to 0. */
    initSortedList(): any {
      this.gameRecords.initList();            // 0x43e0b6..0x43e0b8: mov ecx, ebx; call sub_41f2b0 (CList init at +0)
      this.sortMode = 0;                   // 0x43e0bd: mov dword [ebx+0x10], 0
      return this;                           // 0x43e0c4: mov eax, ebx
    }

    // Port of sub_43e0d0 — PseudoC-result/sub_43e0d0.c; ghidra fcn.0043e0d0.c; disasm 0x43e0d0
    // Dtor. __fastcall (ecx = this), plain ret. Pops every item (deleting dtor on each), then CList destroy.
    /** Destructor: deletes every record, then destroys the list. */
    destroySortedList(): any {
      let ebx: any = this.gameRecords.navigate(0x4); // 0x43e0d7..0x43e0e0: push 4; mov ecx, esi; call sub_41f3c2; mov ebx, eax
      if (ebx !== 0) {                      // 0x43e0e2..0x43e0e4: test ebx, ebx; je 0x43e108
        do {
          this.gameRecords.removeCurrent();        // 0x43e0e6..0x43e0e8: mov ecx, esi; call sub_41f670
          if (ebx !== 0) {                  // 0x43e0ed..0x43e0ef: test ebx, ebx; je 0x43e0f9
            ebx.destroy(0x1);      // 0x43e0f1..0x43e0f7: push 1; mov ecx, ebx; call [vt+0] (deleting dtor)
          }
          ebx = this.gameRecords.navigate(0x4); // 0x43e0f9..0x43e102: push 4; mov ecx, esi; call sub_41f3c2; mov ebx, eax
        } while (ebx !== 0);                // 0x43e104..0x43e106: test ebx, ebx; jne 0x43e0e6
      }
      this.gameRecords.destroyList();            // 0x43e108..0x43e10a: mov ecx, esi; call sub_41f2c7
      return; // eax not set: original returns caller's stale eax (sub_41f2c7 returns "none")
    }

    // Port of sub_436cb0 — PseudoC-result/sub_436cb0.c; ghidra fcn.00436cb0.c; disasm 0x436cb0
    // Item count. __fastcall (ecx = this), plain ret. Returns the CList int16 count sign-extended (cwde).
    /** Returns the number of game records in the list (int16, sign-extended). */
    getItemCount(): any {
      const ax = this.gameRecords.getCount(); // 0x436cb7..0x436cba: mov ecx, [ebp-4]; call sub_414d80 (ax = word [+0xc])
      return lo16s(ax);                     // 0x436cbf: cwde
    }

    // Port of sub_436e20 — PseudoC-result/sub_436e20.c; ghidra fcn.00436e20.c; disasm 0x436e20
    // __fastcall (ecx = this), plain ret. Returns field_0x10 (sort mode).
    /** Returns the current sort mode (field_0x10). */
    getSortMode(): any {
      return this.sortMode;              // 0x436e27..0x436e2a: mov eax, [ebp-4]; mov eax, [eax+0x10]
    }

    // Port of sub_43e113 — PseudoC-result/sub_43e113.c; ghidra fcn.0043e113.c; disasm 0x43e113
    // Sorted insert by mode. __thiscall (ecx = this), 1 stack slot (ret 4): s0 = item (CRefItem_48d620).
    // Returns the eax of the last call made (sub_41f3e0 result or the item's deleting-dtor result).
    /** Inserts a game record at its position for the current sort mode; deletes it if insert fails. */
    insertSorted(item: any): any {
      let var_8: any = 1;                        // 0x43e122: mov dword [ebp-8], 1
      let eax: any;
      let target: any;                           // insert site reached: 0x43e139 (mode 8), 0x43e1b3 (mode 6), 0x43e2d8 (mode 4)
      let esi: any = this.gameRecords.navigate(0x4); // 0x43e129..0x43e133: push 4; mov ecx, [ebp-0xc]; call sub_41f3c2; mov esi, eax
      if (esi === 0) {                      // 0x43e135..0x43e137: test esi, esi; jne 0x43e153
        target = 0x43e139;
      } else {
        // 0x43e153..0x43e159: mov ecx, [ebp-0xc]; add ecx, 0x10; mov [ebp-4], ecx (var_4 = &var_c.field_0x10)
        for (;;) {
          const ebx = this.sortMode;     // 0x43e15c..0x43e15f: mov ecx, [ebp-4]; mov ebx, [ecx]
          let greater: any = false;              // true → 0x43e1a9 / 0x43e2ce (item sorts before esi); false → 0x43e1d9
          if (!ugt(ebx, 0x5)) {             // 0x43e161..0x43e164: cmp ebx, 5; ja 0x43e1d9 (unsigned)
            // 0x43e166: jmp dword [4*ebx + 0x48d608]. Table (image 0x48d608, 6 dwords):
            // 0x43e16d, 0x43e1f9, 0x43e21a, 0x43e25c, 0x43e27e, 0x43e2a0
            switch (ro_u32(0x48d608 + Math.imul(ebx, 4))) {
              case 0x43e16d: {
                // 0x43e16d..0x43e182: mov ecx, edi; call sub_436e60; push eax; mov ecx, esi; call sub_436e60; push eax;
                //                     call sub_4691c0 (strcmp); add esp, 8
                const s1 = item.getHostLocation();
                const s0 = esi.getHostLocation();
                let ebx_1: any = strcmp(s0, s1); // 0x43e185: mov ebx, eax
                if (ebx_1 === 0) {          // 0x43e187..0x43e189: test ebx, ebx; jne 0x43e1a5
                  // 0x43e18b..0x43e1a2: mov ecx, edi; call sub_436e40; push eax; mov ecx, esi; call sub_436e40; push eax;
                  //                     call sub_4691c0; mov ebx, eax; add esp, 8
                  const t1 = item.getHostPlayerName();
                  const t0 = esi.getHostPlayerName();
                  ebx_1 = strcmp(t0, t1);
                }
                greater = ebx_1 > 0;        // 0x43e1a5..0x43e1a7: test ebx, ebx; jle 0x43e1d9 (signed)
                break;                      // 0x43e1a9: cmp dword [ebp-8], 0; jne 0x43e2d8 (same test as 0x43e2ce)
              }
              case 0x43e1f9: {
                // 0x43e1f9..0x43e20e: mov ecx, edi; call sub_436f00; push eax; mov ecx, esi; call sub_436f00; push eax;
                //                     call sub_4691c0; add esp, 8
                const s1 = item.getSessionVersionText();
                const s0 = esi.getSessionVersionText();
                eax = strcmp(s0, s1);
                greater = eax > 0;          // 0x43e211..0x43e215: test eax, eax; jle 0x43e1d9 (signed); jmp 0x43e2ce
                break;
              }
              case 0x43e21a: {
                // 0x43e21a..0x43e232: mov ecx, edi; call sub_436e40; push eax; mov ecx, esi; call sub_436e40; push eax;
                //                     call sub_4691c0; add esp, 8; mov ebx, eax
                const s1 = item.getHostPlayerName();
                const s0 = esi.getHostPlayerName();
                let ebx_1: any = strcmp(s0, s1);
                if (ebx_1 === 0) {          // 0x43e234..0x43e236: test ebx, ebx; jne 0x43e252
                  // 0x43e238..0x43e24f: mov ecx, edi; call sub_436e60; push eax; mov ecx, esi; call sub_436e60; push eax;
                  //                     call sub_4691c0; mov ebx, eax; add esp, 8
                  const t1 = item.getHostLocation();
                  const t0 = esi.getHostLocation();
                  ebx_1 = strcmp(t0, t1);
                }
                greater = ebx_1 > 0;        // 0x43e252..0x43e25a: test ebx, ebx; jle 0x43e1d9 (signed); jmp 0x43e2ce
                break;
              }
              case 0x43e25c: {
                // 0x43e25c..0x43e271: mov ecx, edi; call sub_436e80; push eax; mov ecx, esi; call sub_436e80; push eax;
                //                     call sub_4691c0; add esp, 8
                const s1 = item.getSessionDescription();
                const s0 = esi.getSessionDescription();
                eax = strcmp(s0, s1);
                greater = eax > 0;          // 0x43e274..0x43e27c: test eax, eax; jle 0x43e1d9 (signed); jmp 0x43e2ce
                break;
              }
              case 0x43e27e: {
                // 0x43e27e..0x43e293: mov ecx, edi; call sub_426a70; push eax; mov ecx, esi; call sub_426a70; push eax;
                //                     call sub_4691c0; add esp, 8
                const s1 = item.getSessionComment();
                const s0 = esi.getSessionComment();
                eax = strcmp(s0, s1);
                greater = eax > 0;          // 0x43e296..0x43e29e: test eax, eax; jle 0x43e1d9 (signed); jmp 0x43e2ce
                break;
              }
              case 0x43e2a0: {
                // 0x43e2a0..0x43e2a8: mov ecx, edi; call sub_436ee0; cwde; push dword [4*eax + 0x488c10]
                const s1 = G.data_488c10[lo16s(item.getSessionGameOption())];
                // 0x43e2af..0x43e2b7: mov ecx, esi; call sub_436ee0; cwde; push dword [4*eax + 0x488c10]
                const s0 = G.data_488c10[lo16s(esi.getSessionGameOption())];
                eax = strcmp(s0, s1);   // 0x43e2be..0x43e2c3: call sub_4691c0; add esp, 8
                greater = eax > 0;          // 0x43e2c6..0x43e2c8: test eax, eax; jle 0x43e1d9 (signed); fall into 0x43e2ce
                break;
              }
              default:
                throw new Error('sub_43e113: unexpected jump target in table 0x48d608'); // UNVERIFIED: unreachable (table verified)
            }
          }
          if (greater) {
            // 0x43e2ce / 0x43e1a9: cmp dword [ebp-8], 0; je 0x43e1b3 / jne 0x43e2d8
            target = (var_8 !== 0) ? 0x43e2d8 : 0x43e1b3;
            break;
          }
          var_8 = 0;                        // 0x43e1d9: mov dword [ebp-8], 0
          esi = this.gameRecords.navigate(0x5); // 0x43e1e0..0x43e1ea: push 5; mov ecx, [ebp-0xc]; call sub_41f3c2; mov esi, eax
          if (esi === 0) {                  // 0x43e1ec..0x43e1f4: test esi, esi; jne 0x43e15c; jmp 0x43e139
            target = 0x43e139;
            break;
          }
        }
      }
      if (target === 0x43e139) {
        // 0x43e139..0x43e13f: push edi; push 8; mov ecx, [ebp-0xc]; call sub_41f3e0
        eax = this.gameRecords.insertItem(0x8, item);
        if ((eax & 0xffff) === 0x1) {       // 0x43e144..0x43e148: cmp ax, 1; jne 0x43e1c4
          return eax;                       // 0x43e14a..0x43e150: ret 4
        }
      } else if (target === 0x43e1b3) {
        // 0x43e1b3..0x43e1b9: push edi; push 6; mov ecx, [ebp-0xc]; call sub_41f3e0
        eax = this.gameRecords.insertItem(0x6, item);
        if ((eax & 0xffff) === 0x1) {       // 0x43e1be..0x43e1c2: cmp ax, 1; je 0x43e14a
          return eax;                       // 0x43e14a..0x43e150: ret 4
        }
      } else {
        // 0x43e2d8..0x43e2de: push edi; push 4; mov ecx, [ebp-0xc]; call sub_41f3e0
        eax = this.gameRecords.insertItem(0x4, item);
        if ((eax & 0xffff) === 0x1) {       // 0x43e2e3..0x43e2e7: cmp ax, 1; je 0x43e14a
          return eax;                       // 0x43e14a..0x43e150: ret 4
        }

        // 0x43e2ed: jmp 0x43e1c4
      }
      if (item !== 0) {                      // 0x43e1c4..0x43e1c6: test edi, edi; je 0x43e14a
        eax = item.destroy(0x1);    // 0x43e1cc..0x43e1d2: push 1; mov ecx, edi; call [vt+0] (deleting dtor)
      }
      return eax;                           // 0x43e1d4 → 0x43e14a..0x43e150: ret 4
    }

    // Port of sub_43e2f2 — PseudoC-result/sub_43e2f2.c; ghidra fcn.0043e2f2.c; disasm 0x43e2f2
    // Remove the item at the cursor. __fastcall (ecx = this), plain ret. Returns sub_41f670's eax.
    /** Removes the record at the list cursor. */
    removeCurrentItem(): any {
      return this.gameRecords.removeCurrent();   // 0x43e2f9..0x43e2fc: mov ecx, [ebp-4]; call sub_41f670
    }

    // Port of sub_43e305 — PseudoC-result/sub_43e305.c; ghidra fcn.0043e305.c; disasm 0x43e305
    // First/next. __thiscall (ecx = this), 1 stack slot (ret 4): s0 != 0 → first item (mode 4), else next (mode 5).
    /** Returns the first record when first is nonzero, otherwise the next record. */
    getFirstOrNextItem(first: any): any {
      if (first !== 0) {                     // 0x43e30c..0x43e310: cmp dword [ebp+8], 0; je 0x43e322
        return this.gameRecords.navigate(0x4); // 0x43e312..0x43e31f: push 4; mov ecx, [ebp-4]; call sub_41f3c2; ret 4
      }
      return this.gameRecords.navigate(0x5); // 0x43e322..0x43e32f: push 5; mov ecx, [ebp-4]; call sub_41f3c2; ret 4
    }

    // Port of sub_43e332 — PseudoC-result/sub_43e332.c; ghidra fcn.0043e332.c; disasm 0x43e332
    // Handle a message object. __thiscall (ecx = this), 1 stack slot (ret 4): s0 = packet (CBuffer256).
    // Type 0x7a: update matching items or insert a new CRefItem_48d620 (with a sound / Beep); type 0x7b: remove
    // matching items; the packet is deleted unless it was consumed. Returns the eax of the last call made.
    /** Handles 0x7a (add/update game record, with sound) and 0x7b (remove record) packets. */
    handleGameListPacket(packet: any): any {
      let edi: any = packet;                       // 0x43e33a: mov edi, [ebp+8]
      let ebx: any;
      let eax: any = edi.getMessageType();            // 0x43e33d..0x43e33f: mov ecx, edi; call sub_41f040
      if (eax === 0x7a) {                   // 0x43e344..0x43e347: cmp eax, 0x7a; je 0x43e350
        ebx = this.gameRecords.navigate(0x4); // 0x43e350..0x43e359: push 4; mov ecx, esi; call sub_41f3c2; mov ebx, eax
        eax = ebx;
        // 0x43e35b..0x43e35d: test ebx, ebx; jne 0x43e39b
        while (ebx !== 0) {
          // 0x43e39b..0x43e39e: push edi; mov ecx, ebx; call sub_43dff1
          eax = ebx.refreshSessionFromPacket(edi);
          if (eax !== 0) {                  // 0x43e3a3..0x43e3a5: test eax, eax; jne 0x43e442
            edi = 0;                        // 0x43e442: xor edi, edi
            ebx = 0;                        // 0x43e444: xor ebx, ebx
          } else {
            ebx = this.gameRecords.navigate(0x5); // 0x43e3ab..0x43e3b4: push 5; mov ecx, esi; call sub_41f3c2; mov ebx, eax
            eax = ebx;
            // 0x43e3b6: jmp 0x43e446
          }
          // 0x43e446..0x43e44e: test ebx, ebx; jne 0x43e39b; jmp 0x43e35f
        }
        if (edi === 0) {                    // 0x43e35f..0x43e361: test edi, edi; jne 0x43e3bb
          eax = this.sortMode;             // 0x43e363: mov eax, [esi+0x10]
          if (eax > 0x2) {                  // 0x43e366..0x43e369: cmp eax, 2; jle 0x43e394 (signed)
            this.setSortMode(eax);           // 0x43e36b..0x43e36e: push eax; mov ecx, esi; call sub_43e465
            // UNVERIFIED: sub_43e465 returns "none" (_abi.json), so eax here is its stale eax; not representable.
            return;                         // 0x43e373 → 0x43e394..0x43e398: ret 4
          }
          return eax;                       // 0x43e394..0x43e398: ret 4
        }

        // 0x43e3bb..0x43e3c1: mov ecx, [0x477994]; call sub_43e540
        if (G.data_477994.isGameScreenActive() === 0) { // 0x43e3c6..0x43e3c8: test eax, eax; jne 0x43e3f7
          // 0x43e3ca..0x43e3d0: mov ecx, [0x477994]; call sub_43e560
          if (G.data_477994.isAppActive() !== 0) { // 0x43e3d5..0x43e3d7: test eax, eax; je 0x43e3e7
            playGameSound(0x16, 0x0);          // 0x43e3d9..0x43e3e2: push 0; push 0x16; call sub_408a92; add esp, 8
          } else {
            Beep(0x3e8, 0xfa);              // 0x43e3e7..0x43e3f1: push 0xfa; push 0x3e8; call [0x401edc] (Beep)
          }
        }

        // 0x43e3f7..0x43e404: push 0x11c; call operator new; add esp, 4; mov ebx, eax
        ebx = new CRefItem_48d620(); // decision X2 (ctor sub_43dee0 = CRefItem_48d620)
        eax = ebx;
        if (ebx !== 0) {                    // 0x43e406..0x43e408: test ebx, ebx; je 0x43e414
          ebx = ebx.initRefItem48d620(edi);       // 0x43e40a..0x43e412: push edi; mov ecx, ebx; call sub_43dee0; mov ebx, eax
          eax = ebx;
        }
        if (ebx !== 0) {                    // 0x43e414..0x43e416: test ebx, ebx; je 0x43e388
          return this.insertSorted(ebx);      // 0x43e41c..0x43e424: push ebx; mov ecx, esi; call sub_43e113; jmp 0x43e394
        }

        // 0x43e416: je 0x43e388
      } else if (eax === 0x7b) {            // 0x43e349..0x43e34c: cmp eax, 0x7b; je 0x43e375
        ebx = this.gameRecords.navigate(0x4); // 0x43e375..0x43e37e: push 4; mov ecx, esi; call sub_41f3c2; mov ebx, eax
        eax = ebx;
        // 0x43e380..0x43e382: test ebx, ebx; jne 0x43e429
        while (ebx !== 0) {
          // 0x43e429..0x43e42c: push edi; mov ecx, ebx; call sub_43e080
          eax = ebx.matchesSessionPacket(edi);
          if (eax !== 0) {                  // 0x43e431..0x43e433: test eax, eax; jne 0x43e453
            eax = this.removeCurrentItem();          // 0x43e453..0x43e455: mov ecx, esi; call sub_43e2f2
            ebx = 0;                        // 0x43e45a: xor ebx, ebx
          } else {
            ebx = this.gameRecords.navigate(0x5); // 0x43e435..0x43e43e: push 5; mov ecx, esi; call sub_41f3c2; mov ebx, eax
            eax = ebx;
            // 0x43e440: jmp 0x43e45c
          }
          // 0x43e45c..0x43e460: test ebx, ebx; jne 0x43e429; jmp 0x43e388
        }
      }
      // any other packet type: 0x43e34e: jmp 0x43e388
      if (edi !== 0) {                      // 0x43e388..0x43e38a: test edi, edi; je 0x43e394
        eax = edi.destroy(0x1);    // 0x43e38c..0x43e392: push 1; mov ecx, edi; call [vt+0] (deleting dtor)
      }
      return eax;                           // 0x43e394..0x43e398: ret 4
    }

    // Port of sub_43e465 — PseudoC-result/sub_43e465.c; ghidra fcn.0043e465.c; disasm 0x43e465
    // Set sort mode and re-sort. __thiscall (ecx = this), 1 stack slot (ret 4): s0 = new mode.
    // Moves every item into a stack-local CList ([ebp-0x10]), then re-inserts each through sub_43e113.
    /** Changes the sort mode and re-inserts every record in the new order. */
    setSortMode(mode: any): any {
      const var_10 = new CList(); // [ebp-0x10]: stack-local CList (decision X2)
      var_10.initList();                   // 0x43e46f..0x43e472: lea ecx, [ebp-0x10]; call sub_41f2b0
      // 0x43e477..0x43e47d: mov eax, [esi+0x10]; cmp eax, [ebp+8]; je 0x43e4f7
      if ((this.sortMode | 0) !== (mode | 0)) {
        this.sortMode = mode | 0;          // 0x43e47f..0x43e482: mov ecx, [ebp+8]; mov [esi+0x10], ecx
        let ebx: any = this.gameRecords.navigate(0x4); // 0x43e485..0x43e48e: push 4; mov ecx, esi; call sub_41f3c2; mov ebx, eax
        if (ebx !== 0) {                    // 0x43e490..0x43e492: test ebx, ebx; je 0x43e4c7
          do {
            this.gameRecords.removeCurrent();      // 0x43e494..0x43e496: mov ecx, esi; call sub_41f670
            // 0x43e49b..0x43e4a1: push ebx; push 8; lea ecx, [ebp-0x10]; call sub_41f3e0
            const ax = var_10.insertItem(0x8, ebx);
            if ((ax & 0xffff) !== 0x1) {    // 0x43e4a6..0x43e4aa: cmp ax, 1; je 0x43e4b8
              if (ebx !== 0) {              // 0x43e4ac..0x43e4ae: test ebx, ebx; je 0x43e4b8
                ebx.destroy(0x1);  // 0x43e4b0..0x43e4b6: push 1; mov ecx, ebx; call [vt+0] (deleting dtor)
              }
            }
            ebx = this.gameRecords.navigate(0x4); // 0x43e4b8..0x43e4c1: push 4; mov ecx, esi; call sub_41f3c2; mov ebx, eax
          } while (ebx !== 0);              // 0x43e4c3..0x43e4c5: test ebx, ebx; jne 0x43e494
        }
        ebx = var_10.navigate(0x4);      // 0x43e4c7..0x43e4d1: push 4; lea ecx, [ebp-0x10]; call sub_41f3c2; mov ebx, eax
        if (ebx !== 0) {                    // 0x43e4d3..0x43e4d5: test ebx, ebx; je 0x43e4f7
          do {
            var_10.removeCurrent();             // 0x43e4d7..0x43e4da: lea ecx, [ebp-0x10]; call sub_41f670
            this.insertSorted(ebx);           // 0x43e4df..0x43e4e2: push ebx; mov ecx, esi; call sub_43e113
            ebx = var_10.navigate(0x4);  // 0x43e4e7..0x43e4f1: push 4; lea ecx, [ebp-0x10]; call sub_41f3c2; mov ebx, eax
          } while (ebx !== 0);              // 0x43e4f3..0x43e4f5: test ebx, ebx; jne 0x43e4d7
        }
      }
      var_10.destroyList();                   // 0x43e4f7..0x43e4fa: lea ecx, [ebp-0x10]; call sub_41f2c7
      return; // 0x43e4ff..: ret 4 — eax not set: original returns caller's stale eax
    }
}

