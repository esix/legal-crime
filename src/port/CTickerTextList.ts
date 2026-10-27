// Player-name pool embedded in CStartNetScreen: a CList of names plus the selected index.
// Original: size 0x14, no vtable.
// <imports>
import { G } from "../runtime/globals.ts";
import { initLayout } from "../runtime/layouts.ts";
import { CTickerText } from "./classes.ts";
import { TEXT_GROUP } from "./textGroups.ts";
// </imports>
import type { CDatagram, CList } from "./classes.ts";

// CTickerTextList has no vtable; its member functions are methods of this class (create one with new CTickerTextList()).
export class CTickerTextList {
    declare names: CList<CTickerText>;
    declare selectedIndex: number;
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_45c350 at 0x45c350
    /** Constructs the list and loads the 8 default player-name strings into the global table. */
    initTickerTextList(): this {
      this.names.initList();
      const zero = 0;
      this.selectedIndex = zero;
      // The 8 default names are strings 0..7 of TEXT_GROUP.TICKER
      G.tickerNames[0] = G.stringTable.getString(TEXT_GROUP.TICKER, 0);   // "Welcome to Byte Enchanters gamers heaven!"
      G.tickerNames[1] = G.stringTable.getString(TEXT_GROUP.TICKER, 1);   // "BadgerNet: We're fast, so you can tame the Inter..."
      G.tickerNames[2] = G.stringTable.getString(TEXT_GROUP.TICKER, 2);   // "Remember check regularly that you have latest ve..."
      G.tickerNames[3] = G.stringTable.getString(TEXT_GROUP.TICKER, 3);   // "Read latest news. Legal Crime Bulletin Board: ht..."
      G.tickerNames[4] = G.stringTable.getString(TEXT_GROUP.TICKER, 4);   // "Visit our web site! http://www.byteenchanters.ne..."
      G.tickerNames[5] = G.stringTable.getString(TEXT_GROUP.TICKER, 5);   // "Try Legal Crime at Warzone"
      G.tickerNames[6] = G.stringTable.getString(TEXT_GROUP.TICKER, 6);   // "Legal Crime rock's!"
      G.tickerNames[7] = G.stringTable.getString(TEXT_GROUP.TICKER, 7);   // "Police cars look good!"
      return this;
    }

    // Original: sub_45c400 at 0x45c400
    /** Destructor: deletes every item in the list, then destroys the list. */
    destroyTickerTextList() {
      let nameItem = this.names.moveFirst();
      if (nameItem !== 0) {
        do {
          this.names.removeCurrent();
          if ((nameItem as CTickerText | 0) !== 0) {
            nameItem.destroy(1);
          }
          nameItem = this.names.moveFirst();
        } while (nameItem !== 0);
      }
      return this.names.destroyList();
    }

    // Original: sub_45c472 at 0x45c472
    /** Returns the selected entry name, or a round-robin default name if none. */
    getCurrentName() {
      let index = 0;
      let nameItem = this.names.moveFirst();
      if (nameItem !== 0 && this.selectedIndex > index) {
        for (;;) {
          index = (index + 1) | 0;
          nameItem = this.names.moveNext();
          if (nameItem === 0) break;
          if (!(this.selectedIndex > index)) break;
        }
      }
      if (nameItem !== 0) {
        return nameItem.getName();
      }
      index = G.tickerNameIndex;
      G.tickerNameIndex = (G.tickerNameIndex + 1) | 0;
      G.tickerNameIndex = (G.tickerNameIndex % 8) | 0;
      return G.tickerNames[index];
    }

    // Original: sub_45c4e4 at 0x45c4e4
    // A duplicate record is not deleted here.
    /** Appends a CTickerText made from the record (it takes the record and deletes it) unless one with the same name exists. */
    addItemIfAbsent(item: CDatagram) {
      let record: CDatagram | 0 = item;
      let value: any = this.names.moveFirst();
      let nameItem: CTickerText | 0 = value;
      let state = nameItem !== 0 ? 0x45c536 : 0x45c4fe;
      for (;;) {
        if (state === 0x45c536) {
          value = (nameItem as CTickerText).matchesRecord(record as CDatagram);   // record is still set in this state
          if (value === 0) {
            value = this.names.moveNext();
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
        nameItem = new CTickerText().initTickerText(record);
        return this.names.appendOrDeleteItem(nameItem as CTickerText);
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

