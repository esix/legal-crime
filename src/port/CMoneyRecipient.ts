// CMoneyRecipient — vtable 0x491358, size 0x10, base CRefItem.
// List item built by sub_4629a6 (operator new(0x10) at 0x462acd + ctor sub_462960) for each player found in
// world list 2; player (+0x8) = that player object (its vtable +0x74 is called by sub_462990), checked (+0xc) = int32 flag.
// <imports>
import { CRefItem, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
// </imports>
import type { CAIPlayer } from "./classes.ts";

// vtable 0x491358
export class CMoneyRecipient extends CRefItem {
    // Original: sub_463520 at 0x463520
    // Deleting dtor (vtable 0x491358 slot +0). __thiscall (ecx = this), 1 stack slot (ret 0x4): s0 = flags.
    destroy(flags: any) {
            setClass(this, CMoneyRecipient);
            this.destructRefItem();
            if ((flags & 1) !== 0) {
                crtOperatorDelete(this);
            }
        return this;
    }

    // Original: sub_462990 at 0x462990
    // __thiscall (ecx = this), plain `ret`. Returns the virtual +0x74 result of the object at +0x8.
    /** Returns the name of the recipient player (+0x8). */
    getPlayerName() {
        const ecx2 = this.player;
        // no stack arguments pushed
        return ecx2.getName();
    }

    // Original: sub_463550 at 0x463550
    // Getter. __thiscall (ecx = this), plain `ret`. Returns +0xc.
    /** Returns the recipient's checked flag (+0xc) in the money-transfer window. */
    isRecipientChecked() {
        return this.checked;
    }

    // Original: sub_462960 at 0x462960
    // Ctor. __thiscall (ecx = this), 1 stack slot (ret 0x4): s0 → +0x8; +0xc = 0. Returns this.
    /** Constructor (CMoneyRecipient). */
    initMoneyRecipient(playerObj: CAIPlayer): any {
        this.initRefItem(0);               // CRefItem tag 0
        setClass(this, CMoneyRecipient);
        // The value is an object pointer (sub_4629a6 0x462adb pushes the player esi; sub_462990 0x46299d loads its
        // vtable), so it is stored as the reference itself (layout lists the dword as i32; see spec_gaps).
        this.player = playerObj;
        this.checked = 0;
        return this;
    }
}

