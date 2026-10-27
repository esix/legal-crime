// On-screen message log: a list of at most 20 CMessageLogEntry items (text, creation tick, map cell, kind),
// embedded in CGameEndScreen and the game screen. Messages expire after 15 seconds.
// List navigation modes: 4 = first, 5 = next; insert mode 8 = append.
// Original: size 0x10, no vtable.
// <imports>
import { initLayout } from "../runtime/layouts.ts";
import { cbyte, int16, uint16 } from "../runtime/mem.ts";
import { CMessageLogEntry } from "./classes.ts";
import { readTickCount } from "./gameTime.ts";
import { LIST_INSERT } from "./ids.ts";
// </imports>
import type { CList } from "./classes.ts";
import type { CText } from "../host/draw.ts";

// CMsgLog has no vtable; its member functions are methods of this class (create one with new CMsgLog()).
export class CMsgLog {
    declare messages: CList<CMessageLogEntry>;
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_43c505 at 0x43c505
    /** Constructs the embedded empty message list; returns this. */
    initMsgLog(): this {
      this.messages.initList();
      return this;
    }

    // Original: sub_43c520 at 0x43c520
    /** Removes and deletes every message, then resets the list. */
    clearMessages() {
      let msgItem = this.messages.moveFirst();
      if (msgItem !== 0) {
        do {
          this.messages.removeCurrent();
          if ((msgItem as CMessageLogEntry | 0) !== 0) {
            msgItem.destroy(1);
          }
          msgItem = this.messages.moveFirst();
        } while (msgItem !== 0);
      }
      return this.messages.destroyList();
    }

    // Original: sub_43c563 at 0x43c563
    // `location` is a packed map cell (two 16-bit words). An empty text is ignored and returns 0.
    /** Appends a non-empty message, trimming to 20 entries; returns 0 ok, 1 alloc fail, 2 append fail. */
    addMessage(text: CText | 0, location: number, kind: number) {
      if (text === 0) {
        return 0;
      }
      // text is a string or a byte view: read through cbyte
      if (cbyte(text, 0) === 0) {
        return 0;
      }
      let msgItem: CMessageLogEntry | 0 = new CMessageLogEntry().initMessageLogEntry(text, location, kind);
      if (!msgItem) {
        return 1;
      }
      if (uint16(this.messages.insertItem(LIST_INSERT.BACK, msgItem)) !== 1) {
        if ((msgItem as CMessageLogEntry | 0) !== 0) {
          msgItem.destroy(1);
        }
        return 2;
      }
      if (int16(this.messages.getCount()) > 0x14) {
        do {
          msgItem = this.messages.moveFirst();
          this.messages.removeCurrent();
          if (msgItem !== 0) {
            msgItem.destroy(1);
          }
        } while (int16(this.messages.getCount()) > 0x14);
      }
      return 0;
    }

    // Original: sub_43c688 at 0x43c688
    // (The original returns the text, or 0 when there is none, and stores the kind through a pointer.)
    /** Returns the first or next message (its text and kind), or null when there is none. */
    iterateMessages(fromFirst: number): { text: string; kind: number } | null {
      if (uint16(this.messages.getCount()) === 0) {
        return null;
      }
      let msgItem;
      if (fromFirst !== 0) {
        msgItem = this.messages.moveFirst();
      } else {
        msgItem = this.messages.moveNext();
      }
      if (msgItem === 0) {
        return null;
      }
      const kind = msgItem.getMessageKind();
      return { text: msgItem.getMessageText(), kind };
    }

    // Original: sub_43c6e0 at 0x43c6e0
    // Drops leading items whose creation tick + 15000 ms is below the current tick.
    /** Drops leading messages older than 15 seconds. */
    expireOldMessages() {
      const now = readTickCount();
      let value: any = this.messages.moveFirst();
      let msgItem: CMessageLogEntry | 0 = value;
      if (msgItem !== 0) {
        do {
          value = (msgItem.getCreationTick() + 0x3a98) | 0;
          if (value >= (now | 0)) break;
          this.messages.removeCurrent();
          if ((msgItem as CMessageLogEntry | 0) !== 0) {
            msgItem.destroy(1);
          }
          value = this.messages.moveFirst();
          msgItem = value;
        } while (msgItem !== 0);
      }
      return value;
    }

    // Original: sub_43c620 at 0x43c620
    /** Returns the map cell stored with the index-th message, or -1 if none. */
    getMessageCell(index: number) {
      let location = -1;
      if (int16(this.messages.getCount()) > index) {
        let i = 0;
        let msgItem = this.messages.moveFirst();
        if (index > i && msgItem !== 0) {
          do {
            msgItem = this.messages.moveNext();
            i = (i + 1) | 0;
            if (i >= index) break;
          } while (msgItem !== 0);
        }

        if (msgItem !== 0) {
          location = msgItem.getMessageLocation() | 0;
        }
      }
      return location;
    }
}

