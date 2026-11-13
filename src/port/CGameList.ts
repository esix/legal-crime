// The app's list of network game sessions (CGameSessionInfo records), kept sorted by one of six sort modes and
// updated from game-list packets. Embedded in CApp. CServerList is its twin (the same insert, re-sort and destructor
// code over server entries).
// Original: size 0x14, no vtable.
// <imports>
import { G } from "../runtime/globals.ts";
import { int16 } from "../runtime/mem.ts";
import { Beep } from "../runtime/win32.ts";
import { playGameSound } from "./app.ts";
import { CGameSessionInfo, CList, DATAGRAM_TYPE } from "./classes.ts";
import { strcmp } from "./crt.ts";
import { LIST_INSERT } from "./ids.ts";
import { MENU_SOUND } from "./soundIds.ts";
import type { CDatagram } from "./classes.ts";
// </imports>

/** CGameList.sortMode: the key the game sessions are sorted by (the start-net screen's column headers set it). */
export const GAME_SORT = {
    /** Host location, then host player name. */
    HOST_LOCATION: 0,
    /** Session version text. */
    VERSION: 1,
    /** Host player name, then host location. */
    HOST_NAME: 2,
    /** CGameSessionInfo.mapName (see the Assumption there). */
    MAP_NAME: 3,
    /** CGameSessionInfo.description (see the Assumption there). */
    DESCRIPTION: 4,
    /** Game type name. */
    GAME_TYPE: 5,
} as const;

// CGameList has no vtable; its member functions are methods of this class (create one with new CGameList()).
export class CGameList {
    gameRecords: CList<CGameSessionInfo> = new CList();   // +0x00 CList
    sortMode = 0;                                         // +0x10

    // Original: sub_43e0b0 at 0x43e0b0
    /** Constructor (CGameList): initializes the record list and sets sort mode to 0. */
    initSortedList(): this {
        this.gameRecords.initList();
        this.sortMode = 0;
        return this;
    }

    // Original: sub_43e0d0 at 0x43e0d0
    /** Destructor (CGameList): deletes every record, then destroys the list. */
    destroySortedList() {
        // (the original drains the list with an inline loop: the calls of CList.deleteAllItems)
        this.gameRecords.deleteAllItems();
        this.gameRecords.destroyList();
        return;
    }

    // Original: sub_436cb0 at 0x436cb0
    /** Returns the number of game records in the list (int16, sign-extended). */
    getItemCount() {
        const count = this.gameRecords.getCount();
        return int16(count);
    }

    // Original: sub_436e20 at 0x436e20
    /** Returns the current sort mode. */
    getSortMode() {
        return this.sortMode;
    }

    // Original: sub_43e113 at 0x43e113
    /** Inserts a game record at its position for the current sort mode. */
    insertSorted(item: CGameSessionInfo) {
        let atHead = true;
        // where the item goes: BACK (no record sorts after it), else before the first record it sorts before (FRONT
        // when that is the head, BEFORE the cursor otherwise)
        let insertMode;
        let cur = this.gameRecords.moveFirst();
        if (cur === 0) {
            insertMode = LIST_INSERT.BACK;
        } else {
            for (;;) {
                const sortKind = this.sortMode;
                let greater = false;              // true: item sorts before cur
                if (sortKind <= GAME_SORT.GAME_TYPE) {
                    switch (sortKind) {
                        case GAME_SORT.HOST_LOCATION: {
                            const itemKey = item.getHostLocation();
                            const curKey = cur.getHostLocation();
                            let order = strcmp(curKey, itemKey);
                            if (order === 0) {
                                const itemName = item.getHostPlayerName();
                                const curName = cur.getHostPlayerName();
                                order = strcmp(curName, itemName);
                            }
                            greater = order > 0;
                            break;
                        }
                        case GAME_SORT.VERSION: {
                            const itemKey = item.getSessionVersionText();
                            const curKey = cur.getSessionVersionText();
                            greater = strcmp(curKey, itemKey) > 0;
                            break;
                        }
                        case GAME_SORT.HOST_NAME: {
                            const itemKey = item.getHostPlayerName();
                            const curKey = cur.getHostPlayerName();
                            let order = strcmp(curKey, itemKey);
                            if (order === 0) {
                                const itemLocation = item.getHostLocation();
                                const curLocation = cur.getHostLocation();
                                order = strcmp(curLocation, itemLocation);
                            }
                            greater = order > 0;
                            break;
                        }
                        case GAME_SORT.MAP_NAME: {
                            const itemKey = item.getSessionMapName();
                            const curKey = cur.getSessionMapName();
                            greater = strcmp(curKey, itemKey) > 0;
                            break;
                        }
                        case GAME_SORT.DESCRIPTION: {
                            const itemKey = item.getSessionDescription();
                            const curKey = cur.getSessionDescription();
                            greater = strcmp(curKey, itemKey) > 0;
                            break;
                        }
                        case GAME_SORT.GAME_TYPE: {
                            const itemKey = G.gameTypeNames[int16(item.getSessionGameOption())];
                            const curKey = G.gameTypeNames[int16(cur.getSessionGameOption())];
                            greater = strcmp(curKey, itemKey) > 0;
                            break;
                        }
                        default:                      // not a GAME_SORT value (never stored: every setSortMode caller passes one)
                            throw new Error("CGameList.insertSorted: bad sort mode " + sortKind);
                    }
                }
                if (greater) {
                    insertMode = atHead ? LIST_INSERT.FRONT : LIST_INSERT.BEFORE;
                    break;
                }
                atHead = false;
                cur = this.gameRecords.moveNext();
                if (cur === 0) {
                    insertMode = LIST_INSERT.BACK;
                    break;
                }
            }
        }
        this.gameRecords.insertItem(insertMode, item);
    }

    // Original: sub_43e2f2 at 0x43e2f2
    /** Removes the record at the list cursor. */
    removeCurrentItem() {
        this.gameRecords.removeCurrent();
    }

    // Original: sub_43e305 at 0x43e305
    /** Returns the first record when first is nonzero, otherwise the next record. */
    getFirstOrNextItem(first: number) {
        if (first !== 0) {
            return this.gameRecords.moveFirst();
        }
        return this.gameRecords.moveNext();
    }

    /**
     * Returns the chosen session (isSessionChosen != 0), or 0.
     *
     * Split from: startNetSession (sub_41c250), by way of joinNetSession, and CJoinGameScreen.handleNetworkPacket
     * (sub_4187d7) and updateJoinHandshake (sub_418b30), which each repeat the search inline (the same calls).
     */
    findChosenSession(): CGameSessionInfo | 0 {
        let session = this.getFirstOrNextItem(1);
        if (session !== 0 && session.isSessionChosen() === 0) {
            for (;;) {
                session = this.getFirstOrNextItem(0);
                if (session === 0) break;
                if (session.isSessionChosen() !== 0) break;
            }
        }
        return session;
    }

    // Original: sub_43e332 at 0x43e332
    /**
     * Handles LIST_RECORD (add/update game record, with sound) and LIST_REMOVE (remove record) packets.
     *
     * LIST_RECORD: update matching items or insert a new CGameSessionInfo (with a sound / Beep); LIST_REMOVE: remove
     * matching items; the packet is deleted unless it was consumed.
     */
    handleGameListPacket(packet: CDatagram): void {
        let pkt: CDatagram | 0 = packet;
        let record: CGameSessionInfo | 0;
        const msgType = pkt.getMessageType();
        if (msgType === DATAGRAM_TYPE.LIST_RECORD) {
            record = this.gameRecords.moveFirst();
            while (record !== 0) {
                if (record.refreshSessionFromPacket(pkt as CDatagram)) {   // pkt becomes 0 only as the loop ends
                    pkt = 0;
                    record = 0;
                } else {
                    record = this.gameRecords.moveNext();
                }
            }
            if (pkt === 0) {
                const mode = this.sortMode;
                if (mode > GAME_SORT.HOST_NAME) {
                    // Original quirk: meant to re-sort the refreshed record, but setSortMode re-sorts only when the
                    // mode changes, so this does nothing and the record keeps its old position.
                    this.setSortMode(mode);
                    return;
                }
                return;
            }

            if (!G.app.isGameScreenActive()) {
                if (G.app.isAppActive() !== 0) {
                    playGameSound(MENU_SOUND.NEW_GAME, 0);
                } else {
                    Beep(1000, 250);
                }
            }

            record = new CGameSessionInfo().initGameSessionInfo(pkt);
            this.insertSorted(record);
            return;

        } else if (msgType === DATAGRAM_TYPE.LIST_REMOVE) {
            record = this.gameRecords.moveFirst();
            while (record !== 0) {
                if (record.matchesSessionPacket(pkt)) {
                    this.removeCurrentItem();
                    record = 0;
                } else {
                    record = this.gameRecords.moveNext();
                }
            }
        }
        // any other packet type falls through to here
        pkt.destroy(1);
    }

    // Original: sub_43e465 at 0x43e465
    /**
     * Changes the sort mode and re-inserts every record in the new order.
     *
     * Moves every item into a temporary list, then re-inserts each through insertSorted.
     */
    setSortMode(mode: number) {
        const tmpList = new CList<CGameSessionInfo>(); // stack-local CList in the original
        tmpList.initList();
        if ((this.sortMode | 0) !== (mode | 0)) {
            this.sortMode = mode | 0;
            let record = this.gameRecords.moveFirst();
            while (record !== 0) {
                this.gameRecords.removeCurrent();
                tmpList.insertItem(LIST_INSERT.BACK, record);
                record = this.gameRecords.moveFirst();
            }
            record = tmpList.moveFirst();
            while (record !== 0) {
                tmpList.removeCurrent();
                this.insertSorted(record);
                record = tmpList.moveFirst();
            }
        }
        tmpList.destroyList();
        return;
    }
}

