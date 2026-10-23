// CLobbyPlayerList — CList wrapper with its own method family, size 0x10, no vtable (CApp.md §8).
// The CList is items (+0x0) (composition per X5). Instances: CApp+0x10824, obj(sub_417860)+0xfc,
// obj(sub_424360)+0x480.
// <imports>
import { G } from "../runtime/globals.js";
import { initLayout } from "../runtime/layouts.js";
import { int16, localRef } from "../runtime/mem.js";
import { Beep } from "../runtime/win32.js";
import { playGameSound } from "./app.js";
import { CGameSetupPlayer } from "./classes.ts";
// </imports>

// CLobbyPlayerList has no vtable; its member functions are methods of this class (create one with new CLobbyPlayerList()).
export class CLobbyPlayerList {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_444920 at 0x444920
    // Ctor. __fastcall (ecx = this), plain ret. Returns this.
    /** Constructor: initializes the embedded CList; returns this. */
    initObjList(): any {
      this.items.initList();          // CList init at +0
      return this;
    }

    // Original: sub_444936 at 0x444936
    // Dtor. __fastcall (ecx = this), plain ret. Pops every item (deleting dtor on each), then CList destroy.
    /** Destructor: pops and deletes every item, then destroys the CList. */
    destroyObjList() {
      let item = this.items.navigate(4);
      if (item !== 0) {
        do {
          this.items.removeCurrent();
          if (item !== 0) {
            item.destroy(1);
          }
          item = this.items.navigate(4);
        } while (item !== 0);
      }
      this.items.destroyList();
      return; // eax not set: original returns caller's stale eax (sub_41f2c7 returns "none")
    }

    // Original: sub_4449b0 at 0x4449b0
    // Clear. __fastcall (ecx = this), plain ret. Pops every item (deleting dtor on each); the CList stays alive.
    // eax at return = the last sub_41f3c2 result (0).
    /** Pops and deletes every item, keeping the list itself alive. */
    clearItems() {
      let item = this.items.navigate(4);
      let result = item;
      if (item !== 0) {
        do {
          this.items.removeCurrent();
          if (item !== 0) {
            item.destroy(1);
          }
          item = this.items.navigate(4);
          result = item;
        } while (item !== 0);
      }
      return result;
    }

    // Original: sub_444a21 at 0x444a21
    // Find by id. __thiscall (ecx = this), 1 stack slot (ret 4): s0 = id (only the low word is read).
    // Returns the first item whose sub_419080 low word equals id, else 0.
    /** Returns the first item whose 16-bit id equals id, or 0. */
    findItemById(id: number) {
      const key = id & 0xffff;
      let item = this.getFirstOrNextItem(1);
      while (item !== 0) {
        if ((item.getPlayerId() & 0xffff) === key) {
          return item;
        }
        item = this.getFirstOrNextItem(0);
      }
      return 0;
    }

    // Original: sub_444a70 at 0x444a70
    // First/next. __thiscall (ecx = this), 1 stack slot (ret 4): s0 != 0 → first item (mode 4), else next (mode 5).
    /** Returns the first list item if fromStart is nonzero, else the next item. */
    getFirstOrNextItem(fromStart: number) {
      if (fromStart !== 0) {
        return this.items.navigate(4);
      }
      return this.items.navigate(5);
    }

    // Original: sub_444980 at 0x444980
    // Append. __thiscall (ecx = this), 1 stack slot (ret 4): s0 = item. If the insert fails the item is deleted.
    // Returns the eax of the last call made.
    /** Appends the item to the list; deletes it if the insert fails. */
    appendItem(item: any) {
      let result = this.items.insertItem(8, item);
      if ((result & 0xffff) !== 1) {
        if (item !== 0) {
          result = item.destroy(1);
        }
      }
      return result;
    }

    // Original: sub_4449f0 at 0x4449f0
    // X5 choice: wrapper-typed (uses ecx.items (+0x0) for the CList). Every caller passes a CLobbyPlayerList (CJoinGameScreen
    // +0xfc / CNewGameScreen +0x480): 0x418489, 0x42590f.
    // __fastcall (ecx = CLobbyPlayerList), plain ret. Pops the first item (CList mode 4 + sub_41f670) and deletes it.
    // Returns the eax of the last call made.
    /** Unlinks the first list item and deletes it, if the list is non-empty. */
    deleteFirstItem() {
      let result = this.items.navigate(4);
      const item = result;
      if (item !== 0) {
        result = this.items.removeCurrent();
        if (item !== 0) {
          result = item.destroy(1);
        }
      }
      return result;
    }

    // Original: sub_444aa0 at 0x444aa0
    // X5 choice: wrapper-typed (uses ecx.items (+0x0) for the CList). Every caller passes a CLobbyPlayerList (CJoinGameScreen
    // +0xfc / CNewGameScreen +0x480): 0x418845 (+0xfc), 0x4262d0 (+0x480).
    // __thiscall (ecx = CLobbyPlayerList), 1 stack slot (ret 4): s0 = CPacket (ownership passes to this function).
    // For a type-7 packet, parses it with sub_443550 and requires id >= 1; then walks the list: a type-7 packet
    // whose id matches an item removes and deletes that item; other packets are offered to each item
    // (sub_4448c0) and consumed when one accepts. If nothing consumed it, a new CGameSetupPlayer is built from the
    // packet and appended (with a sound/beep when the list was non-empty). The packet is deleted when not kept.
    // Returns the eax of the last call made on the exit path taken.
    /** Routes a packet to matching player items, removing on type 7 or appending a new item. */
    applyPlayerPacket(packet: any) {
      let msg = packet;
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
      let res;
      let item: any;
      b64: {
        res = msg.getControlMessageType();
        if (res === 7) {
          res = msg.readNoticeMessage(nameBuf, textBuf, idRef);
          if (res === 0) {
            break b64;
          }
          if (int16(idRef.get()) < 1) {
            break b64;
          }
        }
        res = this.items.navigate(4);
        item = res;
        for (;;) {
          if (item === 0) {
            if (msg === 0) {
              return res;
            }
            res = msg.getControlMessageType();
            if (res === 7) {
              break b64;
            }
            res = new CGameSetupPlayer();
            item = res;
            if (item !== 0) {
              res = item.initGameSetupPlayer(msg);
              item = res;
            }
            if (item === 0) {
              if (msg !== 0) {
                res = msg.destroy(1);
              }
              return res;
            }
            res = this.items.getCount();
            if (int16(res) > 0) {
              res = G.data_477994.isAppActive();
              if (res !== 0) {
                playGameSound(0x17, 0);
                // eax not set by sub_408a92 (returns "none"): eax stays sub_43e560's result here.
              } else {
                res = Beep(0x5dc, 0xfa);
              }
            }
            res = this.items.insertItem(8, item);
            if ((res & 0xffff) === 1) {
              return res;
            }
            if (item === 0) {
              return res;
            }
            res = item.destroy(1);
            return res;
          }
          res = msg.getControlMessageType();
          if (res !== 7) {
            res = item.updateFromPacket(msg);
            if (res !== 0) {
              msg = 0;
              item = 0;
              continue;                                     // test ebx, ebx → 0x444aef
            }
          } else {
            res = item.getPlayerId();
            if ((res & 0xffff) === (idRef.get() & 0xffff)) {
              res = this.items.removeCurrent();
              if (item !== 0) {
                res = item.destroy(1);
              }
              if (msg !== 0) {
                res = msg.destroy(1);
              }
              return res;
            }
          }
          res = this.items.navigate(5);
          item = res;
        }
      }
      if (msg !== 0) {
        res = msg.destroy(1);
      }
      return res;
    }

    // Original: sub_444c20 at 0x444c20
    // X5 choice: wrapper-typed (uses ecx.items (+0x0) for the CList). Every caller passes a CLobbyPlayerList (CJoinGameScreen
    // +0xfc / CNewGameScreen +0x480): 0x424c9b (+0x480).
    // __fastcall (ecx = CLobbyPlayerList), plain ret. Returns 0 if the list count (low word, signed) is < 1;
    // otherwise 1 if every item's sub_4190e0 low word is nonzero, else 0.
    /** Returns 1 if the list is non-empty and every item's ready flag is set, else 0. */
    areAllItemsReady() {
      let allReady = 1;
      let result = this.items.getCount();
      if (int16(result) < allReady) {
        return 0;
      }
      result = this.items.navigate(4);
      let item = result;
      while (item !== 0) {
        result = item.getReadyFlag();
        if ((result & 0xffff) === 0) {
          allReady = 0;
        }
        result = this.items.navigate(5);
        item = result;
      }
      return allReady;
    }

    // Original: sub_444c75 at 0x444c75
    // X5 choice: wrapper-typed (uses ecx.field_0x0 for the CList). Every caller passes a CLobbyPlayerList (CJoinGameScreen
    // +0xfc / CNewGameScreen +0x480): 0x418ed8 (+0xfc), 0x426481 (+0x480).
    // __fastcall (ecx = CLobbyPlayerList), plain ret. Removes and deletes every item whose sub_444d50 returns 0
    // (restarting from the first item after each removal), then calls sub_444d70 on every remaining item.
    // Returns the final sub_41f3c2 result (0).
    /** Deletes player items not marked present, then clears the present flag on the rest. */
    pruneStaleItems() {
      let result = this.items.navigate(4);
      let item = result;
      for (;;) {
        if (item === 0) {
          result = this.items.navigate(4);
          item = result;
          if (item !== 0) {
            do {
              item.clearPresent();
              result = this.items.navigate(5);
              item = result;
            } while (item !== 0);
          }
          return result;
        }
        result = item.isPresent();
        if (result === 0) {
          this.items.removeCurrent();
          if (item !== 0) {
            item.destroy(1);
          }
          result = this.items.navigate(4);
          item = result;
        } else {
          result = this.items.navigate(5);
          item = result;
        }
      }
    }

    // Original: sub_444cf0 at 0x444cf0
    // X5 choice: wrapper-typed (uses ecx.field_0x0 for the CList). Every caller passes a CLobbyPlayerList (CJoinGameScreen
    // +0xfc / CNewGameScreen +0x480): 0x41e38e, 0x41e459, 0x41e546, 0x41e57c (sub_41f0e0 / sub_41f160 results).
    // __fastcall (ecx = CLobbyPlayerList), plain ret. Pops the first item (not deleted) and returns it (0 if empty).
    /** Unlinks and returns the first item of the player list (not deleted), or 0. */
    popFirstItem() {
      const item = this.items.navigate(4);
      this.items.removeCurrent();
      return item;
    }
}

