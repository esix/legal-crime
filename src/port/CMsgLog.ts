// On-screen message log: a list of at most 20 CMessageLogEntry items (text, creation tick, map cell, kind),
// embedded in CGameEndScreen and the game screen. Messages expire after 15 seconds.
// Original: size 0x10, no vtable.
// <imports>
import { cbyte, int16 } from "../runtime/mem.ts";
import { CList, CMessageLogEntry } from "./classes.ts";
import { readTickCount } from "./gameTime.ts";
import { LIST_INSERT } from "./ids.ts";
import type { PackedPos } from "./world/pos.ts";
// </imports>
import type { CText } from "../runtime/mem.ts";

// CMsgLog has no vtable; its member functions are methods of this class (create one with new CMsgLog()).
export class CMsgLog {
    messages: CList<CMessageLogEntry> = new CList();   // +0x00 CList

    // Original: sub_43c505 at 0x43c505
    /** Constructor (CMsgLog): constructs the embedded empty message list. */
    initMsgLog(): this {
        this.messages.initList();
        return this;
    }

    // Original: sub_43c520 at 0x43c520
    /** Removes and deletes every message, then resets the list. */
    clearMessages() {
        this.messages.deleteAllItems();                // (inlined in the original)
        this.messages.destroyList();
    }

    // Original: sub_43c563 at 0x43c563
    /**
     * Appends a non-empty message, trimming to 20 entries.
     *
     * `location` is a packed map cell (two 16-bit words). An empty text is ignored.
     */
    addMessage(text: CText | 0, location: PackedPos, kind: number) {
        if (text === 0) {
            return;
        }
        // text is a string or a byte view: read through cbyte
        if (cbyte(text, 0) === 0) {
            return;
        }
        let msgItem: CMessageLogEntry | 0 = new CMessageLogEntry().initMessageLogEntry(text, location, kind);
        this.messages.insertItem(LIST_INSERT.BACK, msgItem);
        while (int16(this.messages.getCount()) > 20) {
            msgItem = this.messages.moveFirst();
            this.messages.removeCurrent();
            if (msgItem !== 0) {
                msgItem.destroy(1);
            }
        }
    }

    // Original: sub_43c688 at 0x43c688
    /**
     * Returns the first or next message (its text and kind), or null when there is none.
     *
     * (The original returns the text, or 0 when there is none, and stores the kind through a pointer.)
     */
    iterateMessages(fromFirst: number): { text: string; kind: number } | null {
        if (this.messages.getCount() === 0) {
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
    /**
     * Drops leading messages older than 15 seconds.
     *
     * Older means creation tick + 15000 ms below the current tick.
     */
    expireOldMessages(): void {
        const now = readTickCount();
        let msgItem: CMessageLogEntry | 0 = this.messages.moveFirst();
        while (msgItem !== 0) {
            const expiryTick = (msgItem.getCreationTick() + 15000) | 0;
            if (expiryTick >= (now | 0)) break;
            this.messages.removeCurrent();
            msgItem.destroy(1);
            msgItem = this.messages.moveFirst();
        }
    }

    // Original: sub_43c620 at 0x43c620
    /** Returns the map cell stored with the index-th message, or -1 if none. */
    getMessageCell(index: number): PackedPos {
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

