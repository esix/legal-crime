// On-screen message log: a list of at most 20 CMessageLogEntry items (text, creation tick, map cell, kind),
// embedded in CGameEndScreen and the game screen. Messages expire after 15 seconds.
// List navigation modes: 4 = first, 5 = next; insert mode 8 = append.
// Original: size 0x10, no vtable.
// <imports>
import { initLayout } from "../runtime/layouts.js";
import { cbyte, int16, uint16 } from "../runtime/mem.js";
import { CMessageLogEntry } from "./classes.ts";
import { readTickCount } from "./gameTime.js";
// </imports>
import type { Ref } from "../runtime/types.ts";

// CMsgLog has no vtable; its member functions are methods of this class (create one with new CMsgLog()).
export class CMsgLog {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_43c505 at 0x43c505
    /** Constructs the embedded empty message list; returns this. */
    initMsgLog(): any {
      this.messages.initList();
      return this;
    }

    // Original: sub_43c520 at 0x43c520
    /** Removes and deletes every message, then resets the list. */
    clearMessages() {
      let msgItem = this.messages.navigate(4);
      if (msgItem !== 0) {
        do {
          this.messages.removeCurrent();
          if (msgItem !== 0) {
            msgItem.destroy(1);
          }
          msgItem = this.messages.navigate(4);
        } while (msgItem !== 0);
      }
      return this.messages.destroyList();
    }

    // Original: sub_43c563 at 0x43c563
    // `location` is a packed map cell (two 16-bit words). An empty text is ignored and returns 0.
    /** Appends a non-empty message, trimming to 20 entries; returns 0 ok, 1 alloc fail, 2 append fail. */
    addMessage(text: any, location: number, kind: number) {
      if (text === 0) {
        return 0;
      }
      // text is an image address or a byte view: read through cbyte
      if (cbyte(text, 0) === 0) {
        return 0;
      }
      let msgItem = new CMessageLogEntry().initMessageLogEntry(text, location, kind);
      if (!msgItem) {
        return 1;
      }
      if (uint16(this.messages.insertItem(8, msgItem)) !== 1) {
        if (msgItem !== 0) {
          msgItem.destroy(1);
        }
        return 2;
      }
      if (int16(this.messages.getCount()) > 0x14) {
        do {
          msgItem = this.messages.navigate(4);
          this.messages.removeCurrent();
          if (msgItem !== 0) {
            msgItem.destroy(1);
          }
        } while (int16(this.messages.getCount()) > 0x14);
      }
      return 0;
    }

    // Original: sub_43c688 at 0x43c688
    /** Returns the first/next message text and writes its kind to outKind, or 0 when none. */
    iterateMessages(outKind: Ref, fromFirst: number) {
      if (uint16(this.messages.getCount()) === 0) {
        return 0;
      }
      let msgItem;
      if (fromFirst !== 0) {
        msgItem = this.messages.navigate(4);
      } else {
        msgItem = this.messages.navigate(5);
      }
      if (msgItem === 0) {
        return 0;
      }
      outKind.set(msgItem.getMessageKind());
      return msgItem.getMessageText();
    }

    // Original: sub_43c6e0 at 0x43c6e0
    // Drops leading items whose creation tick + 15000 ms is below the current tick.
    /** Drops leading messages older than 15 seconds. */
    expireOldMessages() {
      const now = readTickCount();
      let value = this.messages.navigate(4);
      let msgItem = value;
      if (msgItem !== 0) {
        do {
          value = (msgItem.getCreationTick() + 0x3a98) | 0;
          if (value >= (now | 0)) break;
          this.messages.removeCurrent();
          if (msgItem !== 0) {
            msgItem.destroy(1);
          }
          value = this.messages.navigate(4);
          msgItem = value;
        } while (msgItem !== 0);
      }
      return value;
    }

    // Original: sub_43c620 at 0x43c620
    /** Returns the map cell stored with the index-th message, or -1 if none. */
    getMessageCell(index: any) {
      let location = -1;
      if (int16(this.messages.getCount()) > index) {
        let i = 0;
        let msgItem = this.messages.navigate(4);
        if (index > i && msgItem !== 0) {
          do {
            msgItem = this.messages.navigate(5);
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

