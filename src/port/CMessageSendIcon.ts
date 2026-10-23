// CMessageSendIcon — vtable 0x48e390, size 0x18 (docs/specs/structs/Network.md §CMessageSendIcon).
// Base CRefItem (tag 0); int32 fields +0x8, +0xc, +0x10, +0x14.
// sub_45d0e6: [this+0xc] is passed as ecx to sub_43aef0 (CWorld_part2.js: returns this->field_0x1a[k], a CObList),
// whose vtable slot +0 is the CObList iterator called with two stack slots (mode, 0), as in CWorld_part2.js.
// <imports>
import { CRefItem, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
// </imports>
import type { CAIPlayer, CWorld } from "./classes.ts";

// vtable 0x48e390
export class CMessageSendIcon extends CRefItem {
    // Original: sub_45dca0 at 0x45dca0
    // Deleting dtor (vtable 0x48e390 slot +0). __thiscall (ecx = this), 1 stack slot (ret 0x4): s0 = flags.
    destroy(flags: number) {
            setClass(this, CMessageSendIcon);
            this.destructRefItem();
            if ((flags & 1) !== 0) {
                crtOperatorDelete(this);
            }
        return this;
    }

    // Original: sub_45d0e6 at 0x45d0e6
    // __thiscall (ecx = this), plain `ret`. If +0x8 is non-null and is found in list 2 of the object at +0xc,
    // returns +0x8's virtual +0x74 result; else 0.
    /** Returns the player's name if the player is still in the world's player list, else 0. */
    getPlayerNameIfPresent() {
        if (this.player === 0) {
            return 0;
        }
        // Stack sharing: sub_43aef0 pops only the `push 0x2` slot (ret 4); the slots pushed at 0x45d0f6 (4)
        // and 0x45d0f4 (0) are the arguments of the following virtual call.
        const list = this.world.getCategoryList(2);
        // args 4, 0 from 0x45d0f6/0x45d0f4
        let item = list.seek(4, 0);
        if (item !== 0 && this.player !== item) {
            do {
                item = list.seek(5, 0);
                if (item === 0) {
                    break;
                }
            } while (this.player !== item);
        }
        const ecx2 = this.player;
        if (ecx2 === item) {
            return ecx2.getName();
        }
        return 0;
    }

    // Original: sub_45dcd0 at 0x45dcd0
    // Setter. __thiscall (ecx = this), 2 stack slots (ret 0x8): s0 → +0x10, s1 → +0x14. Returns s1 (last eax).
    /** Sets the message-window icon position (+0x10 x, +0x14 y); returns y. */
    setIconPosition(x: number, y: number) {
        this.iconX = x | 0;
        this.iconY = y | 0;
        return y | 0;
    }

    // Original: sub_45dcf0 at 0x45dcf0
    // Getter. __thiscall (ecx = this), plain `ret`. Returns +0x14.
    /** Returns the icon's y position (+0x14). */
    getIconY() {
        return this.iconY;
    }

    // Original: sub_45dd10 at 0x45dd10
    // Getter. __thiscall (ecx = this), plain `ret`. Returns +0x10.
    /** Returns the icon's x position (+0x10). */
    getIconX() {
        return this.iconX;
    }

    // Original: sub_45d0b0 at 0x45d0b0
    // Ctor. __thiscall (ecx = this), 2 stack slots (ret 0x8): s0 → +0x8, s1 → +0xc.
    /** Constructor (CMessageSendIcon). */
    initMessageSendIcon(playerObj: CAIPlayer, worldObj: CWorld): any {
        this.initRefItem(0);                 // CRefItem tag 0
        setClass(this, CMessageSendIcon);
        // +0x8/+0xc hold object pointers (the only caller, sub_45d146 0x45d1dd..0x45d1e0, pushes ebx = a list item whose
        // vtable +0x54 it calls, and [this+0x8]); _layouts.json types them i32, but `| 0` would turn the reference into 0,
        // so the pointer is stored as-is (§2 pointer row).
        this.player = playerObj;
        this.world = worldObj;
        this.iconX = 0x190;
        this.iconY = 0x12c;
        return this;
    }
}

