// A ticker text list item: a char[0x100] name filled from a CDatagram record of type 0xb.
// Extends CRefItem (tag 0).
// Original: vtable 0x48e234, size 0x108.
// <imports>
import { CRefItem, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.ts";
import type { CDatagram } from "./classes.ts";
// </imports>

// vtable 0x48e234
export class CTickerText extends CRefItem {
    declare nameText: string;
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
        this.nameText = packet.readTickerName() ?? this.nameText;
        if ((packet as CDatagram | 0) !== 0) {
            packet.destroy(1);
        }
        return this;
    }

    // Original: sub_45c5c0 at 0x45c5c0
    /** Returns the name. */
    getName() {
        return this.nameText;
    }

    // Original: sub_45c2f8 at 0x45c2f8
    /** Returns 1 if the record's extracted text equals the list item's name, else 0. */
    matchesRecord(record: CDatagram) {
      const name = record.readTickerName();
      if (name !== null && name === this.nameText) {
        return 1;
      }
      return 0;
    }
}

