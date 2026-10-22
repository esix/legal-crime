// CAppSub10810 — embedded struct at CApp+0x10810, size 0x14, no vtable (CApp.md §7).
// Holds a CList (records (+0x0), composition per X5) of CRefItem_48e48c records (new(0xcc) + sub_45ec80) kept sorted
// by the mode in sortMode (+0x10) (0 / 1: string compare, 5: int compare).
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


    // Original: sub_45ef50 at 0x45ef50
    // Ctor. __fastcall (ecx = this), plain ret. Returns this.
    /** Constructor: initializes the record list and sets sort mode to 0. */
    initSortedList(): any {
      this.records.initList();            // CList init at +0
      this.sortMode = 0;
      return this;
    }

    // Original: sub_45ef70 at 0x45ef70
    // Dtor. __fastcall (ecx = this), plain ret. Pops every item (deleting dtor on each), then CList destroy.
    /** Destructor: deletes every record, then destroys the list. */
    destroySortedList(): any {
      let record: any = this.records.navigate(0x4);
      if (record !== 0) {
        do {
          this.records.removeCurrent();
          if (record !== 0) {
            record.destroy(0x1);
          }
          record = this.records.navigate(0x4);
        } while (record !== 0);
      }
      this.records.destroyList();
      return; // eax not set: original returns caller's stale eax (sub_41f2c7 returns "none")
    }

    // Original: sub_45efb3 at 0x45efb3
    // Sorted insert. __thiscall (ecx = this), 1 stack slot (ret 4): s0 = item (CRefItem_48e48c).
    // Returns the eax of the last call made (sub_41f3e0 result or the item's deleting-dtor result).
    /** Inserts a record at its sorted position per the sort mode; deletes it if the insert fails. */
    insertSorted(item: any): any {
      let atHead: any = 1;
      let result: any;
      let target: any;                           // insert site reached: 0x45efd7 (mode 8), 0x45f02d (mode 6), 0x45f0a0 (mode 4)
      let cur: any = this.records.navigate(0x4);
      if (cur === 0) {
        target = 0x45efd7;
      } else {
        // var_4 = &edi.sortMode (+0x10)
        for (;;) {
          const sortKind = this.sortMode;
          let greater: any = false;              // true → 0x45f027 / 0x45f09a (item sorts before ebx); false → 0x45f04b
          if (sortKind === 0) {
            const itemKey = item.getEntryName();
            const curKey = cur.getEntryName();
            result = strcmp(curKey, itemKey);
            greater = result > 0;
          } else if (sortKind === 0x1) {
            const itemKey = item.getEntryComment();
            const curKey = cur.getEntryComment();
            result = strcmp(curKey, itemKey);
            greater = result > 0;
          } else if (sortKind === 0x5) {
            const a = item.getEntryNumber();
            const c = cur.getEntryNumber();
            result = a;
            greater = (a | 0) > (c | 0);
          }
          // any other mode: 0x45f009: jmp 0x45f04b
          if (greater) {
            // jne 0x45f0a0 / je 0x45f02d
            target = (atHead !== 0) ? 0x45f0a0 : 0x45f02d;
            break;
          }
          atHead = 0;
          cur = this.records.navigate(0x5);
          if (cur === 0) {
            target = 0x45efd7;
            break;
          }
        }
      }
      if (target === 0x45efd7) {
        result = this.records.insertItem(0x8, item);
        if ((result & 0xffff) === 0x1) {
          return result;
        }
      } else if (target === 0x45f02d) {
        result = this.records.insertItem(0x6, item);
        if ((result & 0xffff) === 0x1) {
          return result;
        }
      } else {
        result = this.records.insertItem(0x4, item);
        if ((result & 0xffff) === 0x1) {
          return result;
        }

      }
      if (item !== 0) {
        result = item.destroy(0x1);
      }
      return result;                           // 0x45f049 → 0x45efe7..0x45efed: ret 4
    }

    // Original: sub_45f0f8 at 0x45f0f8
    // Handle a message object. __thiscall (ecx = this), 1 stack slot (ret 4): s0 = packet (CBuffer256).
    // Packet type 0x7a: update matching items or insert a new CRefItem_48e48c; other types: remove matching items.
    /** Type 0x7a packet updates or adds a matching record; other types remove matching records. */
    processGameListPacket(packet: any): any {
      let pkt: any = packet;
      let record: any;
      const msgType = pkt.getMessageType();
      if (msgType !== 0x7a) {
        record = this.records.navigate(0x4);
        while (record !== 0) {
          if (record.isPacketFromHostAddress(pkt) !== 0) {
            this.records.removeCurrent();
            pkt = 0;
            if (record !== 0) {
              record.destroy(0x1);
            }
            record = 0;
          } else {
            record = this.records.navigate(0x5);
          }
        }
        return; // eax not set: original returns caller's stale eax
      }
      record = this.records.navigate(0x4);
      while (record !== 0) {
        if (record.refreshHostFromPacket(pkt) !== 0) {
          pkt = 0;
          record = 0;
        } else {
          record = this.records.navigate(0x5);
        }

      }
      if (pkt === 0) {
        const mode = this.sortMode;
        if (mode > 0) {
          this.setSortMode(mode);
        }
        return; // eax not set: original returns caller's stale eax
      }
      record = new CRefItem_48e48c().initRefItem48e48c(pkt); // decision X2 (ctor sub_45ec80 = CRefItem_48e48c)
      if (record !== 0) {
        this.insertSorted(record);
        return; // 0x45f1b2 → 0x45f135..0x45f139: ret 4 — eax not set: original returns caller's stale eax
      }
      if (pkt !== 0) {
        pkt.destroy(0x1);
      }
      return; // 0x45f182 → 0x45f135..0x45f139: ret 4 — eax not set: original returns caller's stale eax
    }

    // Original: sub_45f1e8 at 0x45f1e8
    // Set sort mode and re-sort. __thiscall (ecx = this), 1 stack slot (ret 4): s0 = new mode.
    // Moves every item into a stack-local CList ([ebp-0x10]), then re-inserts each through sub_45efb3.
    /** Changes the sort mode and re-sorts all records by reinserting them. */
    setSortMode(mode: any): any {
      const tmpList = new CList(); // [ebp-0x10]: stack-local CList
      tmpList.initList();
      if ((this.sortMode | 0) !== (mode | 0)) {
        this.sortMode = mode | 0;
        let record: any = this.records.navigate(0x4);
        if (record !== 0) {
          do {
            this.records.removeCurrent();
            const status = tmpList.insertItem(0x8, record);
            if ((status & 0xffff) !== 0x1) {
              if (record !== 0) {
                record.destroy(0x1);
              }
            }
            record = this.records.navigate(0x4);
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
      return; // eax not set: original returns caller's stale eax
    }

    // Original: sub_45f0b6 at 0x45f0b6
    // List iterator of CAppSub10810: s0 != 0 → first item (CList mode 4), else next item (mode 5).
    // __thiscall (ecx = CAppSub10810, CList at records (+0x0) per X5), ret 0x4. Returns sub_41f3c2's eax.
    /** Returns the first list entry when restart is nonzero, otherwise the next entry. */
    iterateEntries(restart: any): any {
      if (restart !== 0) {
        return this.records.navigate(0x4);
      }
      return this.records.navigate(0x5);
    }

    // Original: sub_45f0e3 at 0x45f0e3
    // __thiscall (ecx = CAppSub10810, CList at records (+0x0) per X5), plain `ret`. Returns sub_41f3c2(list, 8).
    /** Moves the list cursor to the last entry and returns it. */
    getLastEntry(): any {
      return this.records.navigate(0x8);
    }
}

