// One row of the money-transfer window: a player from WORLD_LIST.PLAYERS plus its checked flag. Base CRefItem.
// Original: vtable 0x491358, size 0x10.
// <imports>
import { NULL } from "../runtime/mem.ts";
import { CRefItem, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.ts";
// </imports>
import type { CPlayer } from "./classes.ts";

// vtable 0x491358
export class CMoneyRecipient extends CRefItem {
    player: CPlayer = NULL;   // +0x08 set by the constructor, never cleared
    checked = 0;              // +0x0c
    // Original: sub_463520 at 0x463520
    // Deleting destructor.
    destroy(flags: number) {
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
        return this.player.getName();
    }

    // Original: sub_463550 at 0x463550
    /** Returns the recipient's checked flag in the money-transfer window. */
    isRecipientChecked() {
        return this.checked;
    }

    // Original: sub_462960 at 0x462960
    // Returns this.
    /** Constructor (CMoneyRecipient). */
    initMoneyRecipient(playerObj: CPlayer): this {
        this.initRefItem(0);               // CRefItem tag 0
        setClass(this, CMoneyRecipient);
        this.player = playerObj;
        this.checked = 0;
        return this;
    }

    // Original: sub_463570 at 0x463570
    /** Returns the recipient player object of this money-transfer list entry. */
    getRecipientPlayer() {
        return this.player;
    }

    // Original: sub_463590 at 0x463590
    /** Sets the recipient's checked flag in the money-transfer window; returns it. */
    setRecipientChecked(checked: number) {
        this.checked = checked | 0;
        return checked | 0;
    }
}

