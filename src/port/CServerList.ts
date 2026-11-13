// The list of known lobby chat servers ("Who is who" in CGameCommunication.ts), embedded in CApp (the twin of
// CGameList). Holds a CList (records) of CGameServerEntry items kept sorted by sortMode (SERVER_SORT).
// Original: size 0x14, no vtable.
// <imports>
import { CGameServerEntry, CList, DATAGRAM_TYPE } from "./classes.ts";
import { strcmp } from "./crt.ts";
import { LIST_INSERT } from "./ids.ts";
import type { CDatagram } from "./classes.ts";
// </imports>

/** CServerList.sortMode: the key the servers are sorted by; any other mode leaves the insertion order. */
export const SERVER_SORT = {
    NAME: 0,
    COMMENT: 1,
    /** The entry number, highest first. */
    NUMBER: 5,
} as const;

// CServerList has no vtable; its member functions are methods of this class (create one with new CServerList()).
export class CServerList {
    records: CList<CGameServerEntry> = new CList();   // +0x00 CList
    sortMode = 0;                                     // +0x10

    // Original: sub_45ef50 at 0x45ef50
    /** Constructor (CServerList): initializes the record list and sets sort mode to 0. */
    initSortedList(): this {
        this.records.initList();
        this.sortMode = 0;
        return this;
    }

    // Original: sub_45ef70 at 0x45ef70
    /** Destructor (CServerList): deletes every record, then destroys the list. */
    destroySortedList() {
        // (the original drains the list with an inline loop: the calls of CList.deleteAllItems)
        this.records.deleteAllItems();
        this.records.destroyList();
        return;
    }

    // Original: sub_45efb3 at 0x45efb3
    /** Inserts a record at its sorted position per the sort mode. */
    insertSorted(item: CGameServerEntry) {
        let atHead = true;
        // where the item goes: BACK (no record sorts after it), else before the first record it sorts before (FRONT
        // when that is the head, BEFORE the cursor otherwise)
        let insertMode;
        let cur = this.records.moveFirst();
        if (cur === 0) {
            insertMode = LIST_INSERT.BACK;
        } else {
            for (;;) {
                const sortKind = this.sortMode;
                let greater = false;              // true: item sorts before cur
                if (sortKind === SERVER_SORT.NAME) {
                    const itemKey = item.getEntryName();
                    const curKey = cur.getEntryName();
                    greater = strcmp(curKey, itemKey) > 0;
                } else if (sortKind === SERVER_SORT.COMMENT) {
                    const itemKey = item.getEntryComment();
                    const curKey = cur.getEntryComment();
                    greater = strcmp(curKey, itemKey) > 0;
                } else if (sortKind === SERVER_SORT.NUMBER) {
                    const itemNumber = item.getEntryNumber();
                    const curNumber = cur.getEntryNumber();
                    greater = (itemNumber | 0) > (curNumber | 0);
                }
                // any other mode: never greater
                if (greater) {
                    insertMode = atHead ? LIST_INSERT.FRONT : LIST_INSERT.BEFORE;
                    break;
                }
                atHead = false;
                cur = this.records.moveNext();
                if (cur === 0) {
                    insertMode = LIST_INSERT.BACK;
                    break;
                }
            }
        }
        this.records.insertItem(insertMode, item);
    }

    // Original: sub_45f0f8 at 0x45f0f8
    /** A LIST_RECORD packet updates or adds a matching record; other types remove matching records. */
    handleServerListPacket(packet: CDatagram) {
        let pkt: CDatagram | 0 = packet;
        let record: CGameServerEntry | 0;
        const msgType = pkt.getMessageType();
        if (msgType !== DATAGRAM_TYPE.LIST_RECORD) {
            record = this.records.moveFirst();
            while (record !== 0) {
                if (record.isPacketFromHostAddress(pkt as CDatagram)) {
                    this.records.removeCurrent();
                    pkt = 0;
                    record.destroy(1);
                    record = 0;
                } else {
                    record = this.records.moveNext();
                }
            }
            return;
        }
        record = this.records.moveFirst();
        while (record !== 0) {
            if (record.refreshHostFromPacket(pkt as CDatagram) !== 0) {
                pkt = 0;
                record = 0;
            } else {
                record = this.records.moveNext();
            }

        }
        if (pkt === 0) {
            const mode = this.sortMode;
            if (mode > SERVER_SORT.NAME) {
                // Original quirk: setSortMode re-sorts only when the mode changes, so this does nothing and the
                // refreshed record keeps its old position.
                this.setSortMode(mode);
            }
            return;
        }
        record = new CGameServerEntry().initGameServerEntry(pkt);
        this.insertSorted(record);
    }

    // Original: sub_45f1e8 at 0x45f1e8
    /**
     * Changes the sort mode and re-sorts all records by reinserting them.
     *
     * Moves every item into a temporary CList, then re-inserts each with insertSorted.
     */
    setSortMode(mode: number) {
        const tmpList = new CList<CGameServerEntry>();
        tmpList.initList();
        if ((this.sortMode | 0) !== (mode | 0)) {
            this.sortMode = mode | 0;
            let record = this.records.moveFirst();
            while (record !== 0) {
                this.records.removeCurrent();
                tmpList.insertItem(LIST_INSERT.BACK, record);
                record = this.records.moveFirst();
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

    // Original: sub_45f0b6 at 0x45f0b6
    /** Returns the first list entry when restart is nonzero, otherwise the next entry. */
    iterateEntries(restart: number) {
        if (restart !== 0) {
            return this.records.moveFirst();
        }
        return this.records.moveNext();
    }

    // Original: sub_45f0e3 at 0x45f0e3
    /** Moves the list cursor to the last entry and returns it. */
    getLastEntry() {
        return this.records.moveLast();
    }
}

