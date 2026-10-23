// CMsgLog.js — 16-byte message-log wrapper embedded at CGameEndScreen+0x68 and C4094b0+0x914.
// Layout: docs/specs/structs/_layouts.json "CMsgLog" (CList at +0x0); spec UIObjectsSmall.md §19.1;
// decision X5 (CList held as messages (+0x0)). The CList sits at offset 0, so every `ecx = this` handed
// to a CList routine (sub_41f2b0, sub_41f2c7, sub_41f3c2, sub_41f3e0, sub_41f670, sub_414d80)
// is arg1.messages (+0x0).
// Items are CMessageLogEntry (new(0x114) + ctor sub_43c4b0): +0x8 char[0x100] text,
// +0x108 creation tick, +0x10c dword, +0x110 dword (Network.md:1156).
// CList iteration modes for sub_41f3c2: 4 = first, 5 = next; sub_41f3e0 mode 8 = append.
// <imports>
import { initLayout } from "../runtime/layouts.js";
import { cbyte, int16, uint16 } from "../runtime/mem.js";
import { CMessageLogEntry } from "./classes.ts";
import { readTickCount } from "./free_407e51.js";
// </imports>
import type { Ref } from "../runtime/types.ts";

// CMsgLog has no vtable; its member functions are methods of this class (create one with new CMsgLog()).
export class CMsgLog {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }


    // Original: sub_43c505 at 0x43c505
    // ABI: ecx = this; plain `ret`; returns this (0x43c514: mov eax, [ebp-4]).
    /** Constructs the embedded empty message list; returns this. */
    initMsgLog(): any {
      this.messages.initList();      // CList ctor
      return this;
    }

    // Original: sub_43c520 at 0x43c520
    // ABI: ecx = this; plain `ret`. Removes and deletes every item, then clears the list.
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
    // ABI: ecx = this; s0 = text (char*); s1 = packed dword (forwarded to the item ctor, which stores its
    // two words at +0x10c/+0x10e); s2 = dword (item +0x110); ret 0xc.
    // Returns 0 (ok / empty text), 1 (allocation failed), 2 (append failed).
    /** Appends a non-empty message, trimming to 20 entries; returns 0 ok, 1 alloc fail, 2 append fail. */
    addMessage(text: any, location: number, kind: number) {
      if (text === 0) {
        return 0;
      }
      // arg2 is an image VA or a byte view: read through cbyte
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
    // ABI: ecx = this; s0 = out-param (int32*, a ref per §4); s1 = first flag; ret 0x8.
    // Returns the item's text (sub_43c7b0 = item+8) and writes item+0x110 (sub_43c790) through s0, or 0.
    /** Returns the first/next message text and writes its kind to outKind, or 0 when none. */
    iterateMessages(outKind: Ref, fromFirst: number) {
      if (uint16(this.messages.getCount()) === 0) {
        return 0;
      }
      let msgItem;
      if (fromFirst !== 0) {
        // ecx is still esi (sub_414d80 keeps ecx)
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
    // ABI: ecx = this; plain `ret`. Drops leading items whose tick (sub_43c7d0 = item+0x108) + 0x3a98
    // (15000 ms) is below the current tick (sub_408b87).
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
    // ABI: ecx = this; s0 = n ([ebp+8]); ret 0x4. Returns dword +0x10c of item n (sub_43c770), or -1.
    /** Returns the map cell stored with the index-th message, or -1 if none. */
    getMessageCell(index: any) {
      // mov word [ebp-2], ax -> dword [ebp-4] = -1
      let location = -1;
      if (int16(this.messages.getCount()) > index) {
        let i = 0;
        // ecx is still edi (sub_414d80 keeps ecx)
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

