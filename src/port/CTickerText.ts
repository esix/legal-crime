// CTickerText — vtable 0x48e234, size 0x108 (docs/specs/structs/Network.md §CTickerText).
// Base CRefItem (tag 0); nameText (+0x8) = embedded char[0x100] (Int8Array(256) per _layouts.json), filled from a
// CDatagram record (type 0xb) by sub_43f5f0.
// <imports>
import { CRefItem, setClass } from "./classes.ts";
import { crtOperatorDelete, strcmp } from "./crt.js";
// </imports>

// vtable 0x48e234
export class CTickerText extends CRefItem {
    // Original: sub_45c590 at 0x45c590
    // Deleting dtor (vtable 0x48e234 slot +0). __thiscall (ecx = this), 1 stack slot (ret 0x4): s0 = flags.
    destroy(flags: any) {
            setClass(this, CTickerText);
            this.destructRefItem();
            if ((flags & 1) !== 0) {
                crtOperatorDelete(this);
            }
        return this;
    }

    // Original: sub_45c2c0 at 0x45c2c0
    // Ctor. __thiscall (ecx = this), 1 stack slot (ret 0x4): s0 = CDatagram* (deleted here).
    /** Constructor (CTickerText). */
    initTickerText(packet: any): any {
        this.initRefItem(0);                 // CRefItem tag 0
        setClass(this, CTickerText);
        // (&this+0x8 = the char[0x100] array itself, _conventions.md §12b)
        packet.readMsg0bText(this.nameText);
        if (packet !== 0) {
            packet.destroy(1);
        }
        return this;
    }

    // Original: sub_45c5c0 at 0x45c5c0
    // Getter. __thiscall (ecx = this), plain `ret`. Returns &this+0x8 (the char[0x100] array itself, §12b).
    /** Returns the embedded name string at +0x8. */
    getName() {
        return this.nameText;
    }

    // Original: sub_45c2f8 at 0x45c2f8
    // __thiscall (ecx = CTickerText list item, spilled @0x45c301), 1 stack slot (ret 4): s0 = the CDatagram
    // record passed to sub_45c4e4 (only caller, @0x45c539). Extracts the record's text (sub_43f5f0) into a stack
    // char[0x100] and returns 1 if it equals the item's name (+0x8, strcmp sub_4691c0 == 0), else 0.
    /** Returns 1 if the record's extracted text equals the list item's name, else 0. */
    matchesRecord(record: any) {
      const name = new Int8Array(0x100);              // [ebp-0x100]: stack char[0x100] (uninitialised in the original)
      let result = record.readMsg0bText(name);
      if (result !== 0) {
        result = strcmp(name, this.nameText);
        if (result === 0) {
          return 1;
        }
      }
      return 0;
    }
}

