// The list of players in a network game lobby (CGameSetupPlayer items), wrapping a CList in `items`.
// Instances live in CApp, CJoinGameScreen and CNewGameScreen.
// Original: size 0x10, no vtable.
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
    /** Constructor: initializes the embedded CList; returns this. */
    initObjList(): any {
      this.items.initList();          // CList init
      return this;
    }

    // Original: sub_444936 at 0x444936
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
      return; // the original returns no value
    }

    // Original: sub_4449b0 at 0x4449b0
    // Returns the last list-call result (0).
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
    // Only the low word of id is compared.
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
    /** Returns the first list item if fromStart is nonzero, else the next item. */
    getFirstOrNextItem(fromStart: number) {
      if (fromStart !== 0) {
        return this.items.navigate(4);
      }
      return this.items.navigate(5);
    }

    // Original: sub_444980 at 0x444980
    // Returns the result of the last call made.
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
    // Returns the result of the last call made.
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
    // Takes ownership of the packet. For a type-7 packet, parses it and requires id >= 1; then walks the list: a
    // type-7 packet whose id matches an item removes and deletes that item; other packets are offered to each item
    // and consumed when one accepts. If nothing consumed it, a new CGameSetupPlayer is built from the packet and
    // appended (with a sound/beep when the list was non-empty). The packet is deleted when not kept.
    // Returns the result of the last call made on the exit path taken.
    /** Routes a packet to matching player items, removing on type 7 or appending a new item. */
    applyPlayerPacket(packet: any) {
      let msg = packet;
      // Buffers for readNoticeMessage: name (0x1c bytes), text (0x52 bytes) and an int16 id out-param.
      const nameBuf = new Uint8Array(0x1c);                  // raw stack buffer
      const textBuf = new Uint8Array(0x52);                  // raw stack buffer
      // UNVERIFIED: the id is never written in the original. readNoticeMessage overwrites its own third argument
      // with 0 and stores its trailing atoi result through that NULL pointer, so the address passed here is never
      // used. Both reads of the id see stack garbage. It is kept as 0 here, so every type-7 packet fails the
      // id >= 1 check and is deleted.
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
                // playGameSound returns nothing: res keeps the isAppActive result.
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
              continue;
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
    // Returns 0 if the list count (low word, signed) is < 1; otherwise 1 if every item's ready flag (low word) is
    // nonzero, else 0.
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
    // Restarts from the first item after each removal. Returns the final list-call result (0).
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
    /** Unlinks and returns the first item of the player list (not deleted), or 0. */
    popFirstItem() {
      const item = this.items.navigate(4);
      this.items.removeCurrent();
      return item;
    }
}

