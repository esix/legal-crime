// The app's list of network game sessions (CGameSessionInfo records), kept sorted by one of six sort modes and
// updated from game-list packets. Embedded in CApp.
// Original: size 0x14, no vtable.
// <imports>
import { G } from "../runtime/globals.js";
import { ro_u32 } from "../runtime/image.js";
import { initLayout } from "../runtime/layouts.js";
import { int16, ugt } from "../runtime/mem.js";
import { Beep } from "../runtime/win32.js";
import { playGameSound } from "./app.js";
import { CGameSessionInfo, CList } from "./classes.ts";
import { strcmp } from "./crt.js";
// </imports>

// CGameList has no vtable; its member functions are methods of this class (create one with new CGameList()).
export class CGameList {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_43e0b0 at 0x43e0b0
    // Returns this.
    /** Constructor: initializes the record list and sets sort mode to 0. */
    initSortedList(): any {
      this.gameRecords.initList();
      this.sortMode = 0;
      return this;
    }

    // Original: sub_43e0d0 at 0x43e0d0
    /** Destructor: deletes every record, then destroys the list. */
    destroySortedList() {
      let record = this.gameRecords.navigate(4);
      if (record !== 0) {
        do {
          this.gameRecords.removeCurrent();
          if (record !== 0) {
            record.destroy(1);
          }
          record = this.gameRecords.navigate(4);
        } while (record !== 0);
      }
      this.gameRecords.destroyList();
      return; // the original returns a stale value
    }

    // Original: sub_436cb0 at 0x436cb0
    /** Returns the number of game records in the list (int16, sign-extended). */
    getItemCount() {
      const count = this.gameRecords.getCount();
      return int16(count);
    }

    // Original: sub_436e20 at 0x436e20
    /** Returns the current sort mode. */
    getSortMode() {
      return this.sortMode;
    }

    // Original: sub_43e113 at 0x43e113
    // Returns the result of the last call made (the list insert or the item's deleting destructor).
    /** Inserts a game record at its position for the current sort mode; deletes it if insert fails. */
    insertSorted(item: any) {
      let atHead = 1;
      let result;
      let target;                           // insert site reached: 0x43e139 (insert mode 8), 0x43e1b3 (mode 6), 0x43e2d8 (mode 4)
      let cur = this.gameRecords.navigate(4);
      if (cur === 0) {
        target = 0x43e139;
      } else {
        for (;;) {
          const sortKind = this.sortMode;
          let greater = false;              // true: item sorts before cur
          if (!ugt(sortKind, 5)) {
            // The original dispatches through the 6-entry jump table at 0x48d608.
            switch (ro_u32(0x48d608 + Math.imul(sortKind, 4))) {
              case 0x43e16d: {
                const itemKey = item.getHostLocation();
                const curKey = cur.getHostLocation();
                let order = strcmp(curKey, itemKey);
                if (order === 0) {
                  const t1 = item.getHostPlayerName();
                  const t0 = cur.getHostPlayerName();
                  order = strcmp(t0, t1);
                }
                greater = order > 0;
                break;
              }
              case 0x43e1f9: {
                const itemKey = item.getSessionVersionText();
                const curKey = cur.getSessionVersionText();
                result = strcmp(curKey, itemKey);
                greater = result > 0;
                break;
              }
              case 0x43e21a: {
                const itemKey = item.getHostPlayerName();
                const curKey = cur.getHostPlayerName();
                let order = strcmp(curKey, itemKey);
                if (order === 0) {
                  const t1 = item.getHostLocation();
                  const t0 = cur.getHostLocation();
                  order = strcmp(t0, t1);
                }
                greater = order > 0;
                break;
              }
              case 0x43e25c: {
                const itemKey = item.getSessionDescription();
                const curKey = cur.getSessionDescription();
                result = strcmp(curKey, itemKey);
                greater = result > 0;
                break;
              }
              case 0x43e27e: {
                const itemKey = item.getSessionComment();
                const curKey = cur.getSessionComment();
                result = strcmp(curKey, itemKey);
                greater = result > 0;
                break;
              }
              case 0x43e2a0: {
                const itemKey = G.data_488c10[int16(item.getSessionGameOption())];
                const curKey = G.data_488c10[int16(cur.getSessionGameOption())];
                result = strcmp(curKey, itemKey);
                greater = result > 0;
                break;
              }
              default:
                throw new Error('sub_43e113: unexpected jump target in table 0x48d608'); // UNVERIFIED: unreachable (table verified)
            }
          }
          if (greater) {
            target = (atHead !== 0) ? 0x43e2d8 : 0x43e1b3;
            break;
          }
          atHead = 0;
          cur = this.gameRecords.navigate(5);
          if (cur === 0) {
            target = 0x43e139;
            break;
          }
        }
      }
      if (target === 0x43e139) {
        result = this.gameRecords.insertItem(8, item);
        if ((result & 0xffff) === 1) {
          return result;
        }
      } else if (target === 0x43e1b3) {
        result = this.gameRecords.insertItem(6, item);
        if ((result & 0xffff) === 1) {
          return result;
        }
      } else {
        result = this.gameRecords.insertItem(4, item);
        if ((result & 0xffff) === 1) {
          return result;
        }

      }
      if (item !== 0) {
        result = item.destroy(1);
      }
      return result;
    }

    // Original: sub_43e2f2 at 0x43e2f2
    /** Removes the record at the list cursor. */
    removeCurrentItem() {
      return this.gameRecords.removeCurrent();
    }

    // Original: sub_43e305 at 0x43e305
    /** Returns the first record when first is nonzero, otherwise the next record. */
    getFirstOrNextItem(first: any) {
      if (first !== 0) {
        return this.gameRecords.navigate(4);
      }
      return this.gameRecords.navigate(5);
    }

    // Original: sub_43e332 at 0x43e332
    // Type 0x7a: update matching items or insert a new CGameSessionInfo (with a sound / Beep); type 0x7b: remove
    // matching items; the packet is deleted unless it was consumed. Returns the result of the last call made.
    /** Handles 0x7a (add/update game record, with sound) and 0x7b (remove record) packets. */
    handleGameListPacket(packet: any) {
      let pkt = packet;
      let record;
      let result = pkt.getMessageType();
      if (result === 0x7a) {
        record = this.gameRecords.navigate(4);
        result = record;
        while (record !== 0) {
          result = record.refreshSessionFromPacket(pkt);
          if (result !== 0) {
            pkt = 0;
            record = 0;
          } else {
            record = this.gameRecords.navigate(5);
            result = record;
          }
        }
        if (pkt === 0) {
          result = this.sortMode;
          if (result > 2) {
            this.setSortMode(result);
            // UNVERIFIED: setSortMode returns nothing, so the original returns a stale value here; not representable.
            return;
          }
          return result;
        }

        if (G.data_477994.isGameScreenActive() === 0) {
          if (G.data_477994.isAppActive() !== 0) {
            playGameSound(0x16, 0);
          } else {
            Beep(0x3e8, 0xfa);
          }
        }

        record = new CGameSessionInfo();
        result = record;
        record = record.initGameSessionInfo(pkt);
        result = record;
        if (record !== 0) {
          return this.insertSorted(record);
        }

      } else if (result === 0x7b) {
        record = this.gameRecords.navigate(4);
        result = record;
        while (record !== 0) {
          result = record.matchesSessionPacket(pkt);
          if (result !== 0) {
            result = this.removeCurrentItem();
            record = 0;
          } else {
            record = this.gameRecords.navigate(5);
            result = record;
          }
        }
      }
      // any other packet type falls through to here
      if (pkt !== 0) {
        result = pkt.destroy(1);
      }
      return result;
    }

    // Original: sub_43e465 at 0x43e465
    // Moves every item into a temporary list, then re-inserts each through insertSorted.
    /** Changes the sort mode and re-inserts every record in the new order. */
    setSortMode(mode: any) {
      const tmpList = new CList(); // stack-local CList in the original
      tmpList.initList();
      if ((this.sortMode | 0) !== (mode | 0)) {
        this.sortMode = mode | 0;
        let record = this.gameRecords.navigate(4);
        if (record !== 0) {
          do {
            this.gameRecords.removeCurrent();
            const status = tmpList.insertItem(8, record);
            if ((status & 0xffff) !== 1) {
              if (record !== 0) {
                record.destroy(1);
              }
            }
            record = this.gameRecords.navigate(4);
          } while (record !== 0);
        }
        record = tmpList.navigate(4);
        if (record !== 0) {
          do {
            tmpList.removeCurrent();
            this.insertSorted(record);
            record = tmpList.navigate(4);
          } while (record !== 0);
        }
      }
      tmpList.destroyList();
      return; // the original returns a stale value
    }
}

