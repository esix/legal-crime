// Player-name pool embedded in CStartNetScreen: a CList of names plus the selected index.
// Original: size 0x14, no vtable.
// <imports>
import { G } from "../runtime/globals.js";
import { initLayout, zeroInit } from "../runtime/layouts.js";
import { crtOperatorNew } from "./crt.js";
// </imports>

// CTickerTextList has no vtable; its member functions are methods of this class (create one with new CTickerTextList()).
export class CTickerTextList {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_45c350 at 0x45c350
    /** Constructs the list and loads the 8 default player-name strings into the global table. */
    initTickerTextList(): any {
      this.names.initList();
      const zero = 0;
      this.selectedIndex = zero;
      // The 8 default names are strings 0..7 of string group 0
      G.data_4e3a08[0] = G.data_4a0cc0.getString(0, 0);
      G.data_4e3a08[1] = G.data_4a0cc0.getString(0, 1);
      G.data_4e3a08[2] = G.data_4a0cc0.getString(0, 2);
      G.data_4e3a08[3] = G.data_4a0cc0.getString(0, 3);
      G.data_4e3a08[4] = G.data_4a0cc0.getString(0, 4);
      G.data_4e3a08[5] = G.data_4a0cc0.getString(0, 5);
      G.data_4e3a08[6] = G.data_4a0cc0.getString(0, 6);
      G.data_4e3a08[7] = G.data_4a0cc0.getString(0, 7);
      return this;
    }

    // Original: sub_45c400 at 0x45c400
    /** Destructor: deletes every item in the list, then destroys the list. */
    destroyTickerTextList() {
      let nameItem = this.names.navigate(4);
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
    /** Returns the selected entry name, or a round-robin default name if none. */
    getCurrentName() {
      let index = 0;
      let nameItem = this.names.navigate(4);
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
    /** Appends a new ref item for the item unless a duplicate exists, else deletes it. */
    addItemIfAbsent(item: any) {
      let record = item;
      let value = this.names.navigate(4);
      let nameItem = value;
      let state = nameItem !== 0 ? 0x45c536 : 0x45c4fe;
      for (;;) {
        if (state === 0x45c536) {
          value = nameItem.matchesRecord(record);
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
        value = crtOperatorNew(0x108);
        nameItem = value;
        if (nameItem !== 0) {
          zeroInit(nameItem, 'CTickerText');              // new memory is zero-filled
          value = nameItem.initTickerText(record);
          nameItem = value;
        }
        if (nameItem !== 0) {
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
    /** Increments the selected index, wrapping to 0 when past the item count. */
    advanceSelection() {
      this.selectedIndex = (this.selectedIndex + 1) | 0;
      const itemCount = this.names.countItems();
      if (itemCount < this.selectedIndex) {
        this.selectedIndex = 0;
      }
      return itemCount;
    }
}

