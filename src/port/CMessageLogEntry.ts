// One entry of the app's on-screen message log: text, location, kind (picks the color) and creation tick.
// Base CRefItem (tag 1). The text is a fixed char[0x100] buffer.
// Original: vtable 0x48d48c, size 0x114.
// <imports>
import { CRefItem, setClass } from "./classes.ts";
import { cString, crtOperatorDelete } from "./crt.ts";
import { readTickCount } from "./gameTime.ts";
import { posX, posY, withPosX, withPosY } from "./world/pos.ts";
import type { PackedPos } from "./world/pos.ts";
// </imports>
import type { CText } from "../runtime/mem.ts";

// vtable 0x48d48c
export class CMessageLogEntry extends CRefItem {
    text = "";          // +0x08 int8[256]
    creationTick = 0;   // +0x108
    location: PackedPos = 0; // +0x10c two 16-bit words
    messageKind = 0;    // +0x110 MESSAGE_KIND
    // Original: sub_43c740 at 0x43c740
    /** Deleting destructor (CMessageLogEntry). */
    destroy(flags: number) {
            setClass(this, CMessageLogEntry);
            this.destructRefItem();                                      // CRefItem dtor
            if ((flags & 1) !== 0) {
                crtOperatorDelete(this);
            }
        return this;
    }

    // Original: sub_43c790 at 0x43c790
    /** Returns the message kind (MESSAGE_KIND) used to pick its color. */
    getMessageKind() {
        return this.messageKind;
    }

    // Original: sub_43c7b0 at 0x43c7b0
    /** Returns the message text. */
    getMessageText() {
        return this.text;
    }

    // Original: sub_43c7d0 at 0x43c7d0
    /** Returns the GetTickCount value recorded when the message was created. */
    getCreationTick() {
        return this.creationTick;
    }

    // Original: sub_43c4b0 at 0x43c4b0
    /**
     * Constructor (CMessageLogEntry).
     *
     * packedLoc is stored as two 16-bit words.
     */
    initMessageLogEntry(srcText: CText, packedLoc: PackedPos, kind: number): this {
        this.initRefItem(1);                                       // CRefItem ctor, tag 1
        setClass(this, CMessageLogEntry);
        // The text is a char[0x100], so it keeps at most 0xff characters (cp1251: one byte each), as the reference
        // port does. Original bug: the original's unbounded strcpy overflows the buffer for longer texts.
        this.text = cString(srcText).slice(0, 0xff);
        this.location = withPosX(this.location, posX(packedLoc));
        this.location = withPosY(this.location, posY(packedLoc));
        this.messageKind = kind | 0;
        this.creationTick = readTickCount() | 0;
        return this;
    }

    // Original: sub_43c770 at 0x43c770
    /** Returns the packed map location stored with a message-log entry. */
    getMessageLocation(): PackedPos {
        return this.location;
    }
}

