// CAppSub68 — embedded struct at CApp+0x68, size 0x14, no vtable (CApp.md §2).
// Holds a CList (gameRecords (+0x0), composition per X5) of CRefItem_48d620 records (new(0x11c) + sub_43dee0), kept sorted
// by the mode in sortMode (+0x10) (0..5, dispatched through the jump table at image 0x48d608 in sub_43e113).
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


    // Original: sub_43e0b0 at 0x43e0b0
    // Ctor. __fastcall (ecx = this), plain ret. Returns this.
    /** Constructor: initializes the record list and sets sort mode to 0. */
    initSortedList(): any {
      this.gameRecords.initList();            // CList init at +0
      this.sortMode = 0;
      return this;
    }

    // Original: sub_43e0d0 at 0x43e0d0
    // Dtor. __fastcall (ecx = this), plain ret. Pops every item (deleting dtor on each), then CList destroy.
    /** Destructor: deletes every record, then destroys the list. */
    destroySortedList(): any {
      let record: any = this.gameRecords.navigate(0x4);
      if (record !== 0) {
        do {
          this.gameRecords.removeCurrent();
          if (record !== 0) {
            record.destroy(0x1);
          }
          record = this.gameRecords.navigate(0x4);
        } while (record !== 0);
      }
      this.gameRecords.destroyList();
      return; // eax not set: original returns caller's stale eax (sub_41f2c7 returns "none")
    }

    // Original: sub_436cb0 at 0x436cb0
    // Item count. __fastcall (ecx = this), plain ret. Returns the CList int16 count sign-extended (cwde).
    /** Returns the number of game records in the list (int16, sign-extended). */
    getItemCount(): any {
      const count = this.gameRecords.getCount();
      return lo16s(count);
    }

    // Original: sub_436e20 at 0x436e20
    // __fastcall (ecx = this), plain ret. Returns sortMode (+0x10) (sort mode).
    /** Returns the current sort mode (sortMode (+0x10)). */
    getSortMode(): any {
      return this.sortMode;
    }

    // Original: sub_43e113 at 0x43e113
    // Sorted insert by mode. __thiscall (ecx = this), 1 stack slot (ret 4): s0 = item (CRefItem_48d620).
    // Returns the eax of the last call made (sub_41f3e0 result or the item's deleting-dtor result).
    /** Inserts a game record at its position for the current sort mode; deletes it if insert fails. */
    insertSorted(item: any): any {
      let atHead: any = 1;
      let result: any;
      let target: any;                           // insert site reached: 0x43e139 (mode 8), 0x43e1b3 (mode 6), 0x43e2d8 (mode 4)
      let cur: any = this.gameRecords.navigate(0x4);
      if (cur === 0) {
        target = 0x43e139;
      } else {
        // var_4 = &var_c.sortMode (+0x10)
        for (;;) {
          const sortKind = this.sortMode;
          let greater: any = false;              // true → 0x43e1a9 / 0x43e2ce (item sorts before esi); false → 0x43e1d9
          if (!ugt(sortKind, 0x5)) {
            // jmp dword [4*ebx + 0x48d608]. Table (image 0x48d608, 6 dwords):
            switch (ro_u32(0x48d608 + Math.imul(sortKind, 4))) {
              case 0x43e16d: {
                const itemKey = item.getHostLocation();
                const curKey = cur.getHostLocation();
                let order: any = strcmp(curKey, itemKey);
                if (order === 0) {
                  const t1 = item.getHostPlayerName();
                  const t0 = cur.getHostPlayerName();
                  order = strcmp(t0, t1);
                }
                greater = order > 0;
                break;                      // same test as 0x43e2ce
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
                let order: any = strcmp(curKey, itemKey);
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
                const itemKey = G.data_488c10[lo16s(item.getSessionGameOption())];
                const curKey = G.data_488c10[lo16s(cur.getSessionGameOption())];
                result = strcmp(curKey, itemKey);
                greater = result > 0;          // fall into 0x43e2ce
                break;
              }
              default:
                throw new Error('sub_43e113: unexpected jump target in table 0x48d608'); // UNVERIFIED: unreachable (table verified)
            }
          }
          if (greater) {
            // je 0x43e1b3 / jne 0x43e2d8
            target = (atHead !== 0) ? 0x43e2d8 : 0x43e1b3;
            break;
          }
          atHead = 0;
          cur = this.gameRecords.navigate(0x5);
          if (cur === 0) {
            target = 0x43e139;
            break;
          }
        }
      }
      if (target === 0x43e139) {
        result = this.gameRecords.insertItem(0x8, item);
        if ((result & 0xffff) === 0x1) {
          return result;
        }
      } else if (target === 0x43e1b3) {
        result = this.gameRecords.insertItem(0x6, item);
        if ((result & 0xffff) === 0x1) {
          return result;
        }
      } else {
        result = this.gameRecords.insertItem(0x4, item);
        if ((result & 0xffff) === 0x1) {
          return result;
        }

      }
      if (item !== 0) {
        result = item.destroy(0x1);
      }
      return result;                           // 0x43e1d4 → 0x43e14a..0x43e150: ret 4
    }

    // Original: sub_43e2f2 at 0x43e2f2
    // Remove the item at the cursor. __fastcall (ecx = this), plain ret. Returns sub_41f670's eax.
    /** Removes the record at the list cursor. */
    removeCurrentItem(): any {
      return this.gameRecords.removeCurrent();
    }

    // Original: sub_43e305 at 0x43e305
    // First/next. __thiscall (ecx = this), 1 stack slot (ret 4): s0 != 0 → first item (mode 4), else next (mode 5).
    /** Returns the first record when first is nonzero, otherwise the next record. */
    getFirstOrNextItem(first: any): any {
      if (first !== 0) {
        return this.gameRecords.navigate(0x4);
      }
      return this.gameRecords.navigate(0x5);
    }

    // Original: sub_43e332 at 0x43e332
    // Handle a message object. __thiscall (ecx = this), 1 stack slot (ret 4): s0 = packet (CBuffer256).
    // Type 0x7a: update matching items or insert a new CRefItem_48d620 (with a sound / Beep); type 0x7b: remove
    // matching items; the packet is deleted unless it was consumed. Returns the eax of the last call made.
    /** Handles 0x7a (add/update game record, with sound) and 0x7b (remove record) packets. */
    handleGameListPacket(packet: any): any {
      let pkt: any = packet;
      let record: any;
      let result: any = pkt.getMessageType();
      if (result === 0x7a) {
        record = this.gameRecords.navigate(0x4);
        result = record;
        while (record !== 0) {
          result = record.refreshSessionFromPacket(pkt);
          if (result !== 0) {
            pkt = 0;
            record = 0;
          } else {
            record = this.gameRecords.navigate(0x5);
            result = record;
          }
        }
        if (pkt === 0) {
          result = this.sortMode;
          if (result > 0x2) {
            this.setSortMode(result);
            // UNVERIFIED: sub_43e465 returns "none", so eax here is its stale eax; not representable.
            return;                         // 0x43e373 → 0x43e394..0x43e398: ret 4
          }
          return result;
        }

        if (G.data_477994.isGameScreenActive() === 0) {
          if (G.data_477994.isAppActive() !== 0) {
            playGameSound(0x16, 0x0);
          } else {
            Beep(0x3e8, 0xfa);
          }
        }

        record = new CRefItem_48d620(); // decision X2 (ctor sub_43dee0 = CRefItem_48d620)
        result = record;
        record = record.initRefItem48d620(pkt);
        result = record;
        if (record !== 0) {
          return this.insertSorted(record);
        }

      } else if (result === 0x7b) {
        record = this.gameRecords.navigate(0x4);
        result = record;
        while (record !== 0) {
          result = record.matchesSessionPacket(pkt);
          if (result !== 0) {
            result = this.removeCurrentItem();
            record = 0;
          } else {
            record = this.gameRecords.navigate(0x5);
            result = record;
          }
        }
      }
      // any other packet type: 0x43e34e: jmp 0x43e388
      if (pkt !== 0) {
        result = pkt.destroy(0x1);
      }
      return result;
    }

    // Original: sub_43e465 at 0x43e465
    // Set sort mode and re-sort. __thiscall (ecx = this), 1 stack slot (ret 4): s0 = new mode.
    // Moves every item into a stack-local CList ([ebp-0x10]), then re-inserts each through sub_43e113.
    /** Changes the sort mode and re-inserts every record in the new order. */
    setSortMode(mode: any): any {
      const tmpList = new CList(); // [ebp-0x10]: stack-local CList
      tmpList.initList();
      if ((this.sortMode | 0) !== (mode | 0)) {
        this.sortMode = mode | 0;
        let record: any = this.gameRecords.navigate(0x4);
        if (record !== 0) {
          do {
            this.gameRecords.removeCurrent();
            const status = tmpList.insertItem(0x8, record);
            if ((status & 0xffff) !== 0x1) {
              if (record !== 0) {
                record.destroy(0x1);
              }
            }
            record = this.gameRecords.navigate(0x4);
          } while (record !== 0);
        }
        record = tmpList.navigate(0x4);
        if (record !== 0) {
          do {
            tmpList.removeCurrent();
            this.insertSorted(record);
            record = tmpList.navigate(0x4);
          } while (record !== 0);
        }
      }
      tmpList.destroyList();
      return; // 0x43e4ff..: ret 4 — eax not set: original returns caller's stale eax
    }
}

