// The lobby news ticker of CStartNetScreen: a CList of ticker messages received from the list server, plus the
// selected index. With no received message it cycles through the eight default messages of TEXT_GROUP.TICKER.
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
    declare messages: CList<CTickerText>;
    declare selectedIndex: number;
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_45c350 at 0x45c350
    /** Constructs the list and loads the 8 default ticker messages into the global table. */
    initTickerTextList(): this {
      this.messages.initList();
      const zero = 0;
      this.selectedIndex = zero;
      // The 8 default messages are strings 0..7 of TEXT_GROUP.TICKER
      G.tickerMessages[0] = G.stringTable.getString(TEXT_GROUP.TICKER, 0);   // "Welcome to Byte Enchanters gamers heaven!"
      G.tickerMessages[1] = G.stringTable.getString(TEXT_GROUP.TICKER, 1);   // "BadgerNet: We're fast, so you can tame the Inter..."
      G.tickerMessages[2] = G.stringTable.getString(TEXT_GROUP.TICKER, 2);   // "Remember check regularly that you have latest ve..."
      G.tickerMessages[3] = G.stringTable.getString(TEXT_GROUP.TICKER, 3);   // "Read latest news. Legal Crime Bulletin Board: ht..."
      G.tickerMessages[4] = G.stringTable.getString(TEXT_GROUP.TICKER, 4);   // "Visit our web site! http://www.byteenchanters.ne..."
      G.tickerMessages[5] = G.stringTable.getString(TEXT_GROUP.TICKER, 5);   // "Try Legal Crime at Warzone"
      G.tickerMessages[6] = G.stringTable.getString(TEXT_GROUP.TICKER, 6);   // "Legal Crime rock's!"
      G.tickerMessages[7] = G.stringTable.getString(TEXT_GROUP.TICKER, 7);   // "Police cars look good!"
      return this;
    }

    // Original: sub_45c400 at 0x45c400
    /** Destructor: deletes every item in the list, then destroys the list. */
    destroyTickerTextList() {
      let messageItem = this.messages.moveFirst();
      if (messageItem !== 0) {
        do {
          this.messages.removeCurrent();
          if ((messageItem as CTickerText | 0) !== 0) {
            messageItem.destroy(1);
          }
          messageItem = this.messages.moveFirst();
        } while (messageItem !== 0);
      }
      return this.messages.destroyList();
    }

    // Original: sub_45c472 at 0x45c472
    /** Returns the selected received message, or else the next default message (round robin). */
    getCurrentMessage() {
      let index = 0;
      let messageItem = this.messages.moveFirst();
      if (messageItem !== 0 && this.selectedIndex > index) {
        for (;;) {
          index = (index + 1) | 0;
          messageItem = this.messages.moveNext();
          if (messageItem === 0) break;
          if (!(this.selectedIndex > index)) break;
        }
      }
      if (messageItem !== 0) {
        return messageItem.getMessage();
      }
      index = G.tickerMessageIndex;
      G.tickerMessageIndex = (G.tickerMessageIndex + 1) | 0;
      G.tickerMessageIndex = (G.tickerMessageIndex % 8) | 0;
      return G.tickerMessages[index];
    }

    // Original: sub_45c4e4 at 0x45c4e4
    // A duplicate record is not deleted here.
    /** Appends a CTickerText made from the record (it takes the record and deletes it) unless the same message is already listed. */
    addItemIfAbsent(item: CDatagram) {
      let record: CDatagram | 0 = item;
      let value: any = this.messages.moveFirst();
      let messageItem: CTickerText | 0 = value;
      let state = messageItem !== 0 ? 0x45c536 : 0x45c4fe;
      for (;;) {
        if (state === 0x45c536) {
          value = (messageItem as CTickerText).matchesRecord(record as CDatagram);   // record is still set in this state
          if (value === 0) {
            value = this.messages.moveNext();
            messageItem = value;
          } else {
            record = 0;
            messageItem = 0;
          }
          state = messageItem !== 0 ? 0x45c536 : 0x45c4fe;
          continue;
        }
        if (record === 0) {
          return value;
        }
        messageItem = new CTickerText().initTickerText(record);
        return this.messages.appendOrDeleteItem(messageItem as CTickerText);
      }
    }

    // Original: sub_45c563 at 0x45c563
    /** Increments the selected index, wrapping to 0 when past the item count. */
    advanceSelection() {
      this.selectedIndex = (this.selectedIndex + 1) | 0;
      const itemCount = this.messages.countItems();
      if (itemCount < this.selectedIndex) {
        this.selectedIndex = 0;
      }
      return itemCount;
    }
}

