// A lobby news-ticker message (an item of CTickerTextList): a char[0x100] text filled from a CDatagram record of
// type 0xb.
// Extends CRefItem (tag 0).
// Original: vtable 0x48e234, size 0x108.
// <imports>
import { CRefItem, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.ts";
import type { CDatagram } from "./classes.ts";
// </imports>

// vtable 0x48e234
export class CTickerText extends CRefItem {
    declare messageText: string;
    // Original: sub_45c590 at 0x45c590
    // Deleting destructor.
    destroy(flags: number) {
            setClass(this, CTickerText);
            this.destructRefItem();
            if ((flags & 1) !== 0) {
                crtOperatorDelete(this);
            }
        return this;
    }

    // Original: sub_45c2c0 at 0x45c2c0
    // Takes ownership of the CDatagram and deletes it.
    /** Constructor (CTickerText). */
    initTickerText(packet: CDatagram): this {
        this.initRefItem(0);                 // CRefItem tag 0
        setClass(this, CTickerText);
        this.messageText = packet.readTickerMessage() ?? this.messageText;
        if ((packet as CDatagram | 0) !== 0) {
            packet.destroy(1);
        }
        return this;
    }

    // Original: sub_45c5c0 at 0x45c5c0
    /** Returns the message text. */
    getMessage() {
        return this.messageText;
    }

    // Original: sub_45c2f8 at 0x45c2f8
    /** Returns 1 if the record's extracted text equals this message, else 0. */
    matchesRecord(record: CDatagram) {
      const text = record.readTickerMessage();
      if (text !== null && text === this.messageText) {
        return 1;
      }
      return 0;
    }
}

