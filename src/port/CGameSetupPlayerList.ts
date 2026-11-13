// The roster of a network game being set up (CGameSetupPlayer items), wrapping a CList in `items`. Instances live in
// CApp (the players of the game that starts), CJoinGameScreen and CNewGameScreen. (The chat lobby of the start-net
// screen is something else: lobby.ts, CLobbyPlayer, CLobbyChatLine.)
// Original: size 0x10, no vtable.
// <imports>
import { G } from "../runtime/globals.ts";
import { int16 } from "../runtime/mem.ts";
import { Beep } from "../runtime/win32.ts";
import { playGameSound } from "./app.ts";
import { CGameSetupPlayer, CList, CONTROL_MSG } from "./classes.ts";
import { LIST_INSERT } from "./ids.ts";
import { MENU_SOUND } from "./soundIds.ts";
import type { CPacket } from "./classes.ts";
// </imports>

// CGameSetupPlayerList has no vtable; its member functions are methods of this class (create one with
// new CGameSetupPlayerList()).
export class CGameSetupPlayerList {
    items: CList<CGameSetupPlayer> = new CList();   // +0x00 CList

    // Original: sub_444920 at 0x444920
    /** Constructor (CGameSetupPlayerList): initializes the embedded CList. */
    initSetupPlayerList(): this {
        this.items.initList();          // CList init
        return this;
    }

    // Original: sub_444936 at 0x444936
    /** Destructor (CGameSetupPlayerList): pops and deletes every item, then destroys the CList. */
    destroySetupPlayerList() {
        // (the original drains the list with an inline loop: the calls of CList.deleteAllItems)
        this.items.deleteAllItems();
        this.items.destroyList();
        return;
    }

    // Original: sub_4449b0 at 0x4449b0
    /** Pops and deletes every item, keeping the list itself alive. */
    clearItems() {
        this.items.deleteAllItems();               // the original's inline loop makes the same calls
    }

    // Original: sub_444a21 at 0x444a21
    /**
     * Returns the first item whose 16-bit id equals id, or 0.
     *
     * Only the low word of id is compared.
     */
    findItemById(id: number) {
        const key = id & 0xffff;
        let item = this.getFirstOrNextItem(1);
        while (item !== 0) {
            if ((item.getPlayerId() & 0xffff) === key) {
                return item;
            }
            item = this.getFirstOrNextItem(0);
        }
        return 0;
    }

    // Original: sub_444a70 at 0x444a70
    /** Returns the first list item if fromStart is nonzero, else the next item. */
    getFirstOrNextItem(fromStart: number) {
        if (fromStart !== 0) {
            return this.items.moveFirst();
        }
        return this.items.moveNext();
    }

    // Original: sub_444980 at 0x444980
    /** Appends the item to the list. */
    appendItem(item: CGameSetupPlayer): void {
        this.items.insertItem(LIST_INSERT.BACK, item);
    }

    // Original: sub_4449f0 at 0x4449f0
    /** Unlinks the first list item and deletes it, if the list is non-empty. */
    deleteFirstItem(): void {
        const item = this.items.moveFirst();
        if (item !== 0) {
            this.items.removeCurrent();
            item.destroy(1);
        }
    }

    // Original: sub_444aa0 at 0x444aa0
    /**
     * Routes a packet to matching player items, removing on NOTICE or appending a new item.
     *
     * Takes ownership of the packet. For a NOTICE packet, parses it and requires id >= 1; then walks the list: a
     * NOTICE packet whose id matches an item removes and deletes that item; other packets are offered to each item
     * and consumed when one accepts. If nothing consumed it, a new CGameSetupPlayer is built from the packet and
     * appended (with a sound/beep when the list was non-empty). The packet is deleted when not kept.
     */
    applyPlayerPacket(packet: CPacket): void {
        let msg: CPacket | 0 = packet;
        // Original bug: the id is never written in the original. readNoticeMessage overwrites the pointer it gets for
        // it with 0 and stores its trailing atoi result through that NULL pointer, so both reads of the id see stack
        // garbage. It is kept as 0 here, so every NOTICE packet fails the id >= 1 check and is deleted.
        const noticeId = 0;
        let item: CGameSetupPlayer | 0;
        dropPacket: {
            if (msg.getControlMessageType() === CONTROL_MSG.NOTICE) {
                if (msg.readNoticeMessage().ok === 0) {
                    break dropPacket;
                }
                if (int16(noticeId) < 1) {
                    break dropPacket;
                }
            }
            item = this.items.moveFirst();
            for (;;) {
                if (item === 0) {
                    if (msg === 0) {
                        return;
                    }
                    if (msg.getControlMessageType() === CONTROL_MSG.NOTICE) {
                        break dropPacket;
                    }
                    item = new CGameSetupPlayer();
                    item = item.initGameSetupPlayer(msg);
                    if (int16(this.items.getCount()) > 0) {
                        if (G.app.isAppActive() !== 0) {
                            playGameSound(MENU_SOUND.NEW_GAMER, 0);
                        } else {
                            Beep(1500, 250);
                        }
                    }
                    this.items.insertItem(LIST_INSERT.BACK, item);
                    return;
                }
                if ((msg as CPacket).getControlMessageType() !== CONTROL_MSG.NOTICE) {
                    if (item.updateFromPacket(msg as CPacket)) {
                        msg = 0;
                        item = 0;
                        continue;
                    }
                } else if (item.getPlayerId() === noticeId) {
                    this.items.removeCurrent();
                    item.destroy(1);
                    // msg is still the packet: it is cleared only just before the loop top returns
                    (msg as CPacket).destroy(1);
                    return;
                }
                item = this.items.moveNext();
            }
        }
        msg.destroy(1);
    }

    // Original: sub_444c20 at 0x444c20
    /**
     * Returns 1 if the list is non-empty and every item's ready flag is set, else 0.
     *
     * The count is read as a signed low word.
     */
    areAllItemsReady() {
        let allReady = 1;
        if (int16(this.items.getCount()) < 1) {
            return 0;
        }
        let item: CGameSetupPlayer | 0 = this.items.moveFirst();
        while (item !== 0) {
            if (item.getReadyFlag() === 0) {
                allReady = 0;
            }
            item = this.items.moveNext();
        }
        return allReady;
    }

    // Original: sub_444c75 at 0x444c75
    /**
     * Deletes player items not marked present, then clears the present flag on the rest.
     *
     * Restarts from the first item after each removal.
     */
    pruneStaleItems(): void {
        let item = this.items.moveFirst();
        while (item !== 0) {
            if (!item.isPresent()) {
                this.items.removeCurrent();
                item.destroy(1);
                item = this.items.moveFirst();
            } else {
                item = this.items.moveNext();
            }
        }
        for (item = this.items.moveFirst(); item !== 0; item = this.items.moveNext()) {
            item.clearPresent();
        }
    }

    // Original: sub_444cf0 at 0x444cf0
    /** Unlinks and returns the first item of the player list (not deleted), or 0. */
    popFirstItem() {
        const item = this.items.moveFirst();
        this.items.removeCurrent();
        return item;
    }
}

