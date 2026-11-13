// A player's icon in the alliance window: the player, the world, and the icon position. Extends CRefItem (tag 0).
// Twin of CMessageSendIcon (the send-message window's icon).
// Original: vtable 0x48e228, size 0x18.
// <imports>
import { NULL } from "../runtime/mem.ts";
import { CRefItem, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.ts";
import { LIST_OP, WORLD_LIST } from "./ids.ts";
// </imports>
import type { CPlayer, CWorld } from "./classes.ts";

// vtable 0x48e228
export class CAllyWindowIcon extends CRefItem {
    player: CPlayer | 0 = 0;   // +0x08
    world: CWorld = NULL;      // +0x0c set by the constructor, never cleared
    iconX = 0;                 // +0x10
    iconY = 0;                 // +0x14
    // Original: sub_45b700 at 0x45b700
    /** Constructor (CAllyWindowIcon). */
    initAllyWindowIcon(playerObj: CPlayer, worldObj: CWorld): this {
        this.initRefItem(0);
        setClass(this, CAllyWindowIcon);
        this.player = playerObj;
        this.world = worldObj;
        this.iconX = 400;
        this.iconY = 300;
        return this;
    }

    // Original: sub_45c210 at 0x45c210
    /** Deleting destructor (CAllyWindowIcon). */
    destroy(flags: number) {
        setClass(this, CAllyWindowIcon);
        this.destructRefItem();
        if ((flags & 1) !== 0) {
            crtOperatorDelete(this);
        }
        return this;
    }

    // Original: sub_45b736 at 0x45b736
    /** Returns the player's name if the player is still in the world's player list, else 0. */
    getPlayerNameIfPresent() {
        if (this.player === 0) {
            return 0;
        }
        const list = this.world.getCategoryList(WORLD_LIST.PLAYERS);
        let item = list.seek(LIST_OP.FIRST, 0);
        while (item !== 0 && this.player !== item) {
            item = list.seek(LIST_OP.NEXT, 0);
        }
        const owner = this.player;
        if (owner !== item) {
            return 0;
        }
        return owner.getName();
    }

    // Original: sub_45c240 at 0x45c240
    /** Sets the alliance-window icon position. */
    setIconPosition(x: number, y: number) {
        this.iconX = x | 0;
        this.iconY = y | 0;
    }

    // Original: sub_45c260 at 0x45c260
    /** Returns the icon's y position. */
    getIconY() {
        return this.iconY;
    }

    // Original: sub_45c280 at 0x45c280
    /** Returns the icon's x position. */
    getIconX() {
        return this.iconX;
    }

    // Original: sub_45c2a0 at 0x45c2a0
    /** Returns the player object represented by this alliance-window icon. */
    getPlayer() {
        return this.player;
    }
}

