// CObjList444920 — CList wrapper with its own method family, size 0x10, no vtable (CApp.md §8).
// The CList is items (+0x0) (composition per X5). Instances: CApp+0x10824, obj(sub_417860)+0xfc,
// obj(sub_424360)+0x480.
// <imports>
import { G } from "../runtime/globals.js";
import { initLayout } from "../runtime/layouts.js";
import { i16, localRef } from "../runtime/mem.js";
import { Beep } from "../runtime/win32.js";
import { CRefItem_48d8c4 } from "./classes.ts";
import { playGameSound } from "./free_407e51.js";
import { parseNoticeMessage } from "./free_4431c0.js";
// </imports>

// CObjList444920 has no vtable; its member functions are methods of this class (create one with new CObjList444920()).
export class CObjList444920 {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }


    // Original: sub_444920 at 0x444920
    // Ctor. __fastcall (ecx = this), plain ret. Returns this.
    /** Constructor: initializes the embedded CList; returns this. */
    initObjList(): any {
      this.items.initList();          // 0x444927..0x44492a: mov ecx, [ebp-4]; call sub_41f2b0 (CList init at +0)
      return this;                         // 0x44492f: mov eax, [ebp-4]
    }

    // Original: sub_444936 at 0x444936
    // Dtor. __fastcall (ecx = this), plain ret. Pops every item (deleting dtor on each), then CList destroy.
    /** Destructor: pops and deletes every item, then destroys the CList. */
    destroyObjList(): any {
      let item: any = this.items.navigate(0x4); // 0x44493d..0x444946: push 4; mov ecx, esi; call sub_41f3c2; mov ebx, eax
      if (item !== 0) {                      // 0x444948..0x44494a: test ebx, ebx; je 0x44496e
        do {
          this.items.removeCurrent();        // 0x44494c..0x44494e: mov ecx, esi; call sub_41f670
          if (item !== 0) {                  // 0x444953..0x444955: test ebx, ebx; je 0x44495f
            item.destroy(0x1);      // 0x444957..0x44495d: push 1; mov ecx, ebx; call [vt+0] (deleting dtor)
          }
          item = this.items.navigate(0x4); // 0x44495f..0x444968: push 4; mov ecx, esi; call sub_41f3c2; mov ebx, eax
        } while (item !== 0);                // 0x44496a..0x44496c: test ebx, ebx; jne 0x44494c
      }
      this.items.destroyList();            // 0x44496e..0x444970: mov ecx, esi; call sub_41f2c7
      return; // eax not set: original returns caller's stale eax (sub_41f2c7 returns "none")
    }

    // Original: sub_4449b0 at 0x4449b0
    // Clear. __fastcall (ecx = this), plain ret. Pops every item (deleting dtor on each); the CList stays alive.
    // eax at return = the last sub_41f3c2 result (0).
    /** Pops and deletes every item, keeping the list itself alive. */
    clearItems(): any {
      let item: any = this.items.navigate(0x4); // 0x4449b7..0x4449c0: push 4; mov ecx, esi; call sub_41f3c2; mov ebx, eax
      let result: any = item;
      if (item !== 0) {                      // 0x4449c2..0x4449c4: test ebx, ebx; je 0x4449e8
        do {
          this.items.removeCurrent();        // 0x4449c6..0x4449c8: mov ecx, esi; call sub_41f670
          if (item !== 0) {                  // 0x4449cd..0x4449cf: test ebx, ebx; je 0x4449d9
            item.destroy(0x1);      // 0x4449d1..0x4449d7: push 1; mov ecx, ebx; call [vt+0] (deleting dtor)
          }
          item = this.items.navigate(0x4); // 0x4449d9..0x4449e2: push 4; mov ecx, esi; call sub_41f3c2; mov ebx, eax
          result = item;
        } while (item !== 0);                // 0x4449e4..0x4449e6: test ebx, ebx; jne 0x4449c6
      }
      return result;                           // 0x4449e8..0x4449eb: ret
    }

    // Original: sub_444a21 at 0x444a21
    // Find by id. __thiscall (ecx = this), 1 stack slot (ret 4): s0 = id (only the low word is read).
    // Returns the first item whose sub_419080 low word equals id, else 0.
    /** Returns the first item whose 16-bit id equals id, or 0. */
    findItemById(id: any): any {
      const key = id & 0xffff;             // 0x444a29: mov di, word [ebp+8]
      let item: any = this.getFirstOrNextItem(0x1);       // 0x444a2d..0x444a36: push 1; mov ecx, esi; call sub_444a70; mov ebx, eax
      // 0x444a38..0x444a3a: test ebx, ebx; jne 0x444a45
      while (item !== 0) {
        // 0x444a45..0x444a4c: mov ecx, ebx; call sub_419080; cmp ax, di
        if ((item.getPlayerId() & 0xffff) === key) { // 0x444a4f: jne 0x444a5a
          return item;                       // 0x444a51..0x444a57: mov eax, ebx; ret 4
        }
        item = this.getFirstOrNextItem(0x0);         // 0x444a5a..0x444a63: push 0; mov ecx, esi; call sub_444a70; mov ebx, eax
        // 0x444a65..0x444a69: test ebx, ebx; jne 0x444a45; jmp 0x444a3c
      }
      return 0;                             // 0x444a3c..0x444a42: xor eax, eax; ret 4
    }

    // Original: sub_444a70 at 0x444a70
    // First/next. __thiscall (ecx = this), 1 stack slot (ret 4): s0 != 0 → first item (mode 4), else next (mode 5).
    /** Returns the first list item if fromStart is nonzero, else the next item. */
    getFirstOrNextItem(fromStart: any): any {
      if (fromStart !== 0) {                     // 0x444a77..0x444a7b: cmp dword [ebp+8], 0; je 0x444a8d
        return this.items.navigate(0x4); // 0x444a7d..0x444a8a: push 4; mov ecx, [ebp-4]; call sub_41f3c2; ret 4
      }
      return this.items.navigate(0x5); // 0x444a8d..0x444a9a: push 5; mov ecx, [ebp-4]; call sub_41f3c2; ret 4
    }

    // Original: sub_444980 at 0x444980
    // Append. __thiscall (ecx = this), 1 stack slot (ret 4): s0 = item. If the insert fails the item is deleted.
    // Returns the eax of the last call made.
    /** Appends the item to the list; deletes it if the insert fails. */
    appendItem(item: any): any {
      // 0x44498b..0x444991: push ebx; push 8; mov ecx, [ebp-4]; call sub_41f3e0
      let result: any = this.items.insertItem(0x8, item);
      if ((result & 0xffff) !== 0x1) {         // 0x444996..0x44499a: cmp ax, 1; je 0x4449a8
        if (item !== 0) {                    // 0x44499c..0x44499e: test ebx, ebx; je 0x4449a8
          result = item.destroy(0x1);  // 0x4449a0..0x4449a6: push 1; mov ecx, ebx; call [vt+0] (deleting dtor)
        }
      }
      return result;                           // 0x4449a8..0x4449ac: ret 4
    }

    // Original: sub_4449f0 at 0x4449f0
    // X5 choice: wrapper-typed (uses ecx.items (+0x0) for the CList). Every caller passes a CObjList444920 (CJoinGameScreen
    // +0xfc / CNewGameScreen +0x480): 0x418489, 0x42590f.
    // __fastcall (ecx = CObjList444920), plain ret. Pops the first item (CList mode 4 + sub_41f670) and deletes it.
    // Returns the eax of the last call made.
    /** Unlinks the first list item and deletes it, if the list is non-empty. */
    deleteFirstItem(): any {
      let result: any = this.items.navigate(0x4);           // 0x4449f8..0x4449fd: push 4; mov ecx, [ebp-4]; call sub_41f3c2
      const item = result;                                      // 0x444a02: mov ebx, eax
      if (item !== 0) {                                      // 0x444a04..0x444a06: test ebx, ebx; je 0x444a1c
        result = this.items.removeCurrent();                  // 0x444a08..0x444a0b: mov ecx, [ebp-4]; call sub_41f670
        if (item !== 0) {                                    // 0x444a10..0x444a12: test ebx, ebx; je 0x444a1c
          result = item.destroy(0x1);                  // 0x444a14..0x444a1a: push 1; mov ecx, ebx; call [[ebx]] (deleting dtor)
        }
      }
      return result;                                           // 0x444a1c..0x444a20: ret
    }

    // Original: sub_444aa0 at 0x444aa0
    // X5 choice: wrapper-typed (uses ecx.items (+0x0) for the CList). Every caller passes a CObjList444920 (CJoinGameScreen
    // +0xfc / CNewGameScreen +0x480): 0x418845 (+0xfc), 0x4262d0 (+0x480).
    // __thiscall (ecx = CObjList444920), 1 stack slot (ret 4): s0 = CPacket (ownership passes to this function).
    // For a type-7 packet, parses it with sub_443550 and requires id >= 1; then walks the list: a type-7 packet
    // whose id matches an item removes and deletes that item; other packets are offered to each item
    // (sub_4448c0) and consumed when one accepts. If nothing consumed it, a new CRefItem_48d8c4 is built from the
    // packet and appended (with a sound/beep when the list was non-empty). The packet is deleted when not kept.
    // Returns the eax of the last call made on the exit path taken.
    /** Routes a packet to matching player items, removing on type 7 or appending a new item. */
    applyPlayerPacket(packet: any): any {
      let msg: any = packet;                                         // 0x444aab: mov esi, [ebp+0x8]
      // Stack locals passed to sub_443550: [ebp-0x70] char buffer up to [ebp-0x54] (0x1c bytes),
      // [ebp-0x54] char buffer up to [ebp-0x2] (0x52 bytes), [ebp-0x2] int16 out-param.
      const nameBuf = new Uint8Array(0x1c);                  // raw stack buffer
      const textBuf = new Uint8Array(0x52);                  // raw stack buffer
      // UNVERIFIED: [ebp-0x2] is never written in the original. sub_443550 overwrites its own third argument slot
      // with 0 (@0x44367b) and stores its trailing atoi result through that NULL pointer (@0x4436ab), so the
      // address pushed at 0x444aba is never used. Both reads of the word (cmp @0x444ad5 and cmp ax @0x444b49)
      // see stack garbage. It is kept as 0 here, so every type-7 packet takes the jl at 0x444ada to 0x444b64
      // and is deleted.
      const idRef = localRef(0);
      let res: any;
      let item: any;
      b64: {
        res = msg.getControlMessageType();                              // 0x444aae..0x444ab0: mov ecx, esi; call sub_443fd0
        if (res === 0x7) {                                  // 0x444ab5..0x444ab8: cmp eax, 7; jne 0x444ae0
          // 0x444aba..0x444ac8: push &[ebp-0x2]; push &[ebp-0x54]; push &[ebp-0x70]; mov ecx, esi; call sub_443550
          res = parseNoticeMessage(msg, nameBuf, textBuf, idRef);
          if (res === 0) {                                  // 0x444acd..0x444acf: test eax, eax; je 0x444b64
            break b64;
          }
          if (i16(idRef.get()) < 0x1) {                     // 0x444ad5..0x444ada: cmp word [ebp-0x2], 1; jl 0x444b64
            break b64;
          }
        }
        res = this.items.navigate(0x4);               // 0x444ae0..0x444ae4: push 4; mov ecx, edi; call sub_41f3c2
        item = res;                                          // 0x444ae9: mov ebx, eax
        for (;;) {
          if (item === 0) {                                  // 0x444aeb..0x444aed: test ebx, ebx; jne 0x444b32
            // 0x444aef
            if (msg === 0) {                                // 0x444aef..0x444af1: test esi, esi; je 0x444b29
              return res;                                   // 0x444b29..0x444b2f: ret 4
            }
            res = msg.getControlMessageType();                          // 0x444af3..0x444af5: mov ecx, esi; call sub_443fd0
            if (res === 0x7) {                              // 0x444afa..0x444afd: cmp eax, 7; je 0x444b64
              break b64;
            }
            // 0x444aff..0x444b06: push 0x64; call sub_46a378 (operator new); add esp, 4
            res = new CRefItem_48d8c4();
            item = res;                                      // 0x444b09: mov ebx, eax
            if (item !== 0) {                                // 0x444b0b..0x444b0d: test ebx, ebx; je 0x444b19
              res = item.initRefItem48d8c4(msg);                   // 0x444b0f..0x444b12: push esi; mov ecx, ebx; call sub_444860
              item = res;                                    // 0x444b17: mov ebx, eax
            }
            if (item === 0) {                                // 0x444b19..0x444b1b: test ebx, ebx; jne 0x444b79
              if (msg !== 0) {                              // 0x444b1d..0x444b1f: test esi, esi; je 0x444b29
                res = msg.destroy(0x1);            // 0x444b21..0x444b27: push 1; mov ecx, esi; call [[esi]] (deleting dtor)
              }
              return res;                                   // 0x444b29..0x444b2f: ret 4
            }
            // 0x444b79
            res = this.items.getCount();                // 0x444b79..0x444b7b: mov ecx, edi; call sub_414d80
            if (i16(res) > 0) {                             // 0x444b80..0x444b85: xor ecx, ecx; cmp ax, cx; jle 0x444bb4
              res = G.data_477994.isAppActive();              // 0x444b87..0x444b8d: mov ecx, [0x477994]; call sub_43e560
              if (res !== 0) {                              // 0x444b92..0x444b94: test eax, eax; je 0x444ba4
                playGameSound(0x17, 0x0);                      // 0x444b96..0x444b9f: push 0; push 0x17; call sub_408a92; add esp, 8
                // eax not set by sub_408a92 (returns "none"): eax stays sub_43e560's result here.
              } else {
                res = Beep(0x5dc, 0xfa);                    // 0x444ba4..0x444bae: push 0xfa; push 0x5dc; call [0x401edc] (Beep)
              }
            }
            // 0x444bb4..0x444bb9: push ebx; push 8; mov ecx, edi; call sub_41f3e0
            res = this.items.insertItem(0x8, item);
            if ((res & 0xffff) === 0x1) {                   // 0x444bbe..0x444bc2: cmp ax, 1; je 0x444b29
              return res;
            }
            if (item === 0) {                                // 0x444bc8..0x444bca: test ebx, ebx; je 0x444b29
              return res;
            }
            res = item.destroy(0x1);                // 0x444bd0..0x444bd6: push 1; mov ecx, ebx; call [[ebx]] (deleting dtor)
            return res;                                     // 0x444bd8: jmp 0x444b29
          }
          // 0x444b32
          res = msg.getControlMessageType();                            // 0x444b32..0x444b34: mov ecx, esi; call sub_443fd0
          if (res !== 0x7) {                                // 0x444b39..0x444b3c: cmp eax, 7; jne 0x444c05
            res = item.updateFromPacket(msg);                     // 0x444c05..0x444c08: push esi; mov ecx, ebx; call sub_4448c0
            if (res !== 0) {                                // 0x444c0d..0x444c0f: test eax, eax; je 0x444b53
              msg = 0;                                      // 0x444c15: xor esi, esi
              item = 0;                                      // 0x444c17: xor ebx, ebx
              continue;                                     // 0x444c19: jmp 0x444b5e (test ebx, ebx → 0x444aef)
            }
          } else {
            res = item.getPlayerId();                          // 0x444b42..0x444b44: mov ecx, ebx; call sub_419080
            if ((res & 0xffff) === (idRef.get() & 0xffff)) { // 0x444b49..0x444b4d: cmp ax, word [ebp-0x2]; je 0x444bdd
              res = this.items.removeCurrent();              // 0x444bdd..0x444bdf: mov ecx, edi; call sub_41f670
              if (item !== 0) {                              // 0x444be4..0x444be6: test ebx, ebx; je 0x444bf0
                res = item.destroy(0x1);            // 0x444be8..0x444bee: push 1; mov ecx, ebx; call [[ebx]] (deleting dtor)
              }
              if (msg !== 0) {                              // 0x444bf0..0x444bf2: test esi, esi; je 0x444bfc
                res = msg.destroy(0x1);            // 0x444bf4..0x444bfa: push 1; mov ecx, esi; call [[esi]] (deleting dtor)
              }
              return res;                                   // 0x444bfc..0x444c02: ret 4
            }
          }
          // 0x444b53
          res = this.items.navigate(0x5);             // 0x444b53..0x444b57: push 5; mov ecx, edi; call sub_41f3c2
          item = res;                                        // 0x444b5c: mov ebx, eax
        }                                                   // 0x444b5e..0x444b62: test ebx, ebx; jne 0x444b32; jmp 0x444aef
      }
      // 0x444b64
      if (msg !== 0) {                                      // 0x444b64..0x444b66: test esi, esi; je 0x444b70
        res = msg.destroy(0x1);                    // 0x444b68..0x444b6e: push 1; mov ecx, esi; call [[esi]] (deleting dtor)
      }
      return res;                                           // 0x444b70..0x444b76: ret 4
    }

    // Original: sub_444c20 at 0x444c20
    // X5 choice: wrapper-typed (uses ecx.items (+0x0) for the CList). Every caller passes a CObjList444920 (CJoinGameScreen
    // +0xfc / CNewGameScreen +0x480): 0x424c9b (+0x480).
    // __fastcall (ecx = CObjList444920), plain ret. Returns 0 if the list count (low word, signed) is < 1;
    // otherwise 1 if every item's sub_4190e0 low word is nonzero, else 0.
    /** Returns 1 if the list is non-empty and every item's ready flag is set, else 0. */
    areAllItemsReady(): any {
      let allReady: any = 1;                                          // 0x444c28: mov edi, 0x1
      let result: any = this.items.getCount();                  // 0x444c2d..0x444c2f: mov ecx, esi; call sub_414d80
      if (i16(result) < i16(allReady)) {                            // 0x444c34..0x444c37: cmp ax, di; jge 0x444c40 (signed)
        return 0;                                           // 0x444c39..0x444c3f: xor eax, eax; ret
      }
      result = this.items.navigate(0x4);                 // 0x444c40..0x444c44: push 4; mov ecx, esi; call sub_41f3c2
      let item: any = result;                                        // 0x444c49: mov ebx, eax
      while (item !== 0) {                                   // 0x444c4b..0x444c4d: test ebx, ebx; jne 0x444c56
        result = item.getReadyFlag();                              // 0x444c56..0x444c58: mov ecx, ebx; call sub_4190e0
        if ((result & 0xffff) === 0) {                         // 0x444c5d..0x444c60: test ax, ax; jne 0x444c64
          allReady = 0;                                          // 0x444c62: xor edi, edi
        }
        result = this.items.navigate(0x5);               // 0x444c64..0x444c68: push 5; mov ecx, esi; call sub_41f3c2
        item = result;                                          // 0x444c6d: mov ebx, eax
      }                                                     // 0x444c6f..0x444c73: test ebx, ebx; jne 0x444c56; jmp 0x444c4f
      return allReady;                                           // 0x444c4f..0x444c55: mov eax, edi; ret
    }
}

