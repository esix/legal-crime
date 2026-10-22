// CNameList_45c350.js — player-name pool embedded at CStartNetScreen+0xc8 (0x14 bytes).
// Layout: docs/specs/structs/_layouts.json "CNameList_45c350" (CList at +0x0, int32 at +0x10);
// spec UIObjectsBig.md:565, :597 (CList held as names (+0x0)).
// The CList sits at offset 0, so every `ecx = this` handed to a CList routine is arg1.names (+0x0).
// <imports>
import { G } from "../runtime/globals.js";
import { initLayout, zeroInit } from "../runtime/layouts.js";
import { crtOperatorNew } from "./crt.js";
import { nameItemMatchesRecord } from "./free_457d79.js";
// </imports>

// CNameList_45c350 has no vtable; its member functions are methods of this class (create one with new CNameList_45c350()).
export class CNameList_45c350 {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }


    // Original: sub_45c350 at 0x45c350
    // ABI: ecx = this; plain `ret`; returns this.
    /** Constructs the list and loads the 8 default player-name strings into the global table. */
    initNameList(): any {
      this.names.initList();                         // CList ctor (ecx = this+0)
      const zero = 0;
      this.selectedIndex = zero;
      // data_4e3a08[i] = sub_467000(0x4a0cc0, 0, i), i = 0..7 (string group 0)
      G.data_4e3a08[0] = G.data_4a0cc0.getString(0, 0);
      G.data_4e3a08[1] = G.data_4a0cc0.getString(0, 1);   // 0x45c373..0x45c381 (data_4e3a0c)
      G.data_4e3a08[2] = G.data_4a0cc0.getString(0, 2);   // 0x45c386..0x45c394 (data_4e3a10)
      G.data_4e3a08[3] = G.data_4a0cc0.getString(0, 3);   // 0x45c399..0x45c3a7 (data_4e3a14)
      G.data_4e3a08[4] = G.data_4a0cc0.getString(0, 4);   // 0x45c3ac..0x45c3ba (data_4e3a18)
      G.data_4e3a08[5] = G.data_4a0cc0.getString(0, 5);   // 0x45c3bf..0x45c3cd (data_4e3a1c)
      G.data_4e3a08[6] = G.data_4a0cc0.getString(0, 6);   // 0x45c3d2..0x45c3e0 (data_4e3a20)
      G.data_4e3a08[7] = G.data_4a0cc0.getString(0, 7);   // 0x45c3e5..0x45c3f3 (data_4e3a24)
      return this;
    }

    // Original: sub_45c400 at 0x45c400
    // ABI: ecx = this; plain `ret`. Destroys every item, then the list.
    /** Destructor: deletes every item in the list, then destroys the list. */
    destroyNameList(): any {
      let nameItem: any = this.names.navigate(4);
      if (nameItem !== 0) {
        do {
          this.names.removeCurrent();
          if (nameItem !== 0) {
            nameItem.destroy(1);
          }
          nameItem = this.names.navigate(4);
        } while (nameItem !== 0);
      }
      return this.names.destroyList();
    }

    // Original: sub_45c472 at 0x45c472
    // ABI: ecx = this; plain `ret`. Returns the name of entry #(+0x10), or a round-robin default name.
    /** Returns the selected entry name, or a round-robin default name if none. */
    getCurrentName(): any {
      let index: any = 0;
      let nameItem: any = this.names.navigate(4);
      if (nameItem !== 0 && this.selectedIndex > index) {
        for (;;) {
          index = (index + 1) | 0;
          nameItem = this.names.navigate(5);
          if (nameItem === 0) break;
          if (!(this.selectedIndex > index)) break;
        }
      }
      if (nameItem !== 0) {
        return nameItem.getName();
      }
      index = G.data_48e230;
      G.data_48e230 = (G.data_48e230 + 1) | 0;
      G.data_48e230 = (G.data_48e230 % 8) | 0;
      return G.data_4e3a08[index];
    }

    // Original: sub_45c4e4 at 0x45c4e4
    // ABI: ecx = this, s0 = item (vtable object; deleted via slot 0 if not inserted); ret 0x4.
    /** Appends a new ref item for the item unless a duplicate exists, else deletes it. */
    addItemIfAbsent(item: any): any {
      let record: any = item;
      let value: any = this.names.navigate(4);
      let nameItem: any = value;
      let state: any = nameItem !== 0 ? 0x45c536 : 0x45c4fe;
      for (;;) {
        if (state === 0x45c536) {
          value = nameItemMatchesRecord(nameItem, record);
          if (value === 0) {
            value = this.names.navigate(5);
            nameItem = value;
          } else {
            record = 0;
            nameItem = 0;
          }
          state = nameItem !== 0 ? 0x45c536 : 0x45c4fe;
          continue;
        }
        if (record === 0) {
          return value;
        }
        value = crtOperatorNew(0x108);                         // operator new(0x108)
        nameItem = value;
        if (nameItem !== 0) {
          zeroInit(nameItem, 'CRefItem_48e234');              // new memory is zero-filled
          value = nameItem.initRefItem48e234(record);
          nameItem = value;
        }
        if (nameItem !== 0) {
          // sub_45c443 hands its ecx to the CList routine sub_41f3e0, so ecx is the CList at this+0.
          value = this.names.appendOrDeleteItem(nameItem);
          return value;
        }
        if (record !== 0) {
          value = record.destroy(1);
        }
        return value;
      }
    }

    // Original: sub_45c563 at 0x45c563
    // ABI: ecx = this; plain `ret`. Advances the selected index (+0x10), wrapping past the item count.
    /** Increments the selected index, wrapping to 0 when past the item count. */
    advanceSelection(): any {
      this.selectedIndex = (this.selectedIndex + 1) | 0;
      // count via sub_414d80 -> CList +0xc
      const itemCount = this.names.countItems();
      if (itemCount < this.selectedIndex) {
        this.selectedIndex = 0;
      }
      return itemCount;
    }
}

