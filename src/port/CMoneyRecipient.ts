// One row of the money-transfer window: a player from world list 2 plus its checked flag. Base CRefItem.
// Original: vtable 0x491358, size 0x10.
// <imports>
import { CRefItem, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
// </imports>
import type { CAIPlayer } from "./classes.ts";

// vtable 0x491358
export class CMoneyRecipient extends CRefItem {
    // Original: sub_463520 at 0x463520
    // Deleting destructor.
    destroy(flags: any) {
            setClass(this, CMoneyRecipient);
            this.destructRefItem();
            if ((flags & 1) !== 0) {
                crtOperatorDelete(this);
            }
        return this;
    }

    // Original: sub_462990 at 0x462990
    /** Returns the name of the recipient player. */
    getPlayerName() {
        const ecx2 = this.player;
        return ecx2.getName();
    }

    // Original: sub_463550 at 0x463550
    /** Returns the recipient's checked flag in the money-transfer window. */
    isRecipientChecked() {
        return this.checked;
    }

    // Original: sub_462960 at 0x462960
    // Returns this.
    /** Constructor (CMoneyRecipient). */
    initMoneyRecipient(playerObj: CAIPlayer): any {
        this.initRefItem(0);               // CRefItem tag 0
        setClass(this, CMoneyRecipient);
        this.player = playerObj;
        this.checked = 0;
        return this;
    }
}

