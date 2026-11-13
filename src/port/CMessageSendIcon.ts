// A player icon in the send-message window (extends CRefItem): the player it stands for, the world, and the
// icon's screen position. Twin of CAllyWindowIcon (the alliance window's icon).
// Original: vtable 0x48e390, size 0x18.
// <imports>
import { NULL } from "../runtime/mem.ts";
import { CRefItem, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.ts";
import { LIST_OP, WORLD_LIST } from "./ids.ts";
// </imports>
import type { CPlayer, CWorld } from "./classes.ts";

export class CMessageSendIcon extends CRefItem {
    player: CPlayer | 0 = 0;   // +0x08
    world: CWorld = NULL;      // +0x0c set by the constructor, never cleared
    iconX = 0;                 // +0x10
    iconY = 0;                 // +0x14
    // Original: sub_45d0b0 at 0x45d0b0
    /** Constructor (CMessageSendIcon). */
    initMessageSendIcon(playerObj: CPlayer, worldObj: CWorld): this {
        this.initRefItem(0);                 // tag 0
        setClass(this, CMessageSendIcon);
        // player and world are object references, stored as-is (no `| 0`).
        this.player = playerObj;
        this.world = worldObj;
        this.iconX = 400;
        this.iconY = 300;
        return this;
    }

    // Original: sub_45dca0 at 0x45dca0
    /** Deleting destructor (CMessageSendIcon). */
    destroy(flags: number) {
            setClass(this, CMessageSendIcon);
            this.destructRefItem();
            if ((flags & 1) !== 0) {
                crtOperatorDelete(this);
            }
        return this;
    }

    // Original: sub_45d0e6 at 0x45d0e6
    /** Returns the player's name if the player is still in the world's player list, else 0. */
    getPlayerNameIfPresent() {
        if (this.player === 0) {
            return 0;
        }
        const list = this.world.getCategoryList(WORLD_LIST.PLAYERS);
        let item = list.seek(LIST_OP.FIRST, 0);
        if (item !== 0 && this.player !== item) {
            do {
                item = list.seek(LIST_OP.NEXT, 0);
                if (item === 0) {
                    break;
                }
            } while (this.player !== item);
        }
        const player = this.player;
        if (player === item) {
            return player.getName();
        }
        return 0;
    }

    // Original: sub_45dcd0 at 0x45dcd0
    /** Sets the message-window icon position. */
    setIconPosition(x: number, y: number) {
        this.iconX = x | 0;
        this.iconY = y | 0;
    }

    // Original: sub_45dcf0 at 0x45dcf0
    /** Returns the icon's y position. */
    getIconY() {
        return this.iconY;
    }

    // Original: sub_45dd10 at 0x45dd10
    /** Returns the icon's x position. */
    getIconX() {
        return this.iconX;
    }

    // Original: sub_45dd30 at 0x45dd30
    /** Returns the player object of this icon. */
    getPlayer() {
        return this.player;
    }
}

