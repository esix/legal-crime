// The list of known multiplayer game servers, embedded in CApp (the twin of CGameList). Holds a CList (records) of
// CGameServerEntry items kept sorted by sortMode (SERVER_SORT).
// Original: size 0x14, no vtable.
// <imports>
import { initLayout } from "../runtime/layouts.ts";
import { CGameServerEntry, CList, DATAGRAM_TYPE } from "./classes.ts";
import { strcmp } from "./crt.ts";
import { LIST_INSERT } from "./ids.ts";
import type { CDatagram } from "./classes.ts";
// </imports>

/** CServerList.sortMode: the key the servers are sorted by; any other mode leaves the insertion order. */
export const SERVER_SORT = {
    NAME: 0,
    COMMENT: 1,
    NUMBER: 5,                    // the entry number, highest first
} as const;

// CServerList has no vtable; its member functions are methods of this class (create one with new CServerList()).
export class CServerList {
    declare records: CList<CGameServerEntry>;
    declare sortMode: number;
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_45ef50 at 0x45ef50
    /** Constructor: initializes the record list and sets sort mode to 0. */
    initSortedList(): this {
      this.records.initList();
      this.sortMode = 0;
      return this;
    }

    // Original: sub_45ef70 at 0x45ef70
    /** Destructor: deletes every record, then destroys the list. */
    destroySortedList() {
      // (the original drains the list with an inline loop: the calls of CList.deleteAllItems)
      this.records.deleteAllItems();
      this.records.destroyList();
      return; // the original returns a stale value here
    }

    // Original: sub_45efb3 at 0x45efb3
    // Returns the result of the last call made (the insert result, or the item's destroy result).
    /** Inserts a record at its sorted position per the sort mode; deletes it if the insert fails. */
    insertSorted(item: CGameServerEntry) {
      let atHead = 1;
      let result;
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
            result = strcmp(curKey, itemKey);
            greater = result > 0;
          } else if (sortKind === SERVER_SORT.COMMENT) {
            const itemKey = item.getEntryComment();
            const curKey = cur.getEntryComment();
            result = strcmp(curKey, itemKey);
            greater = result > 0;
          } else if (sortKind === SERVER_SORT.NUMBER) {
            const itemNumber = item.getEntryNumber();
            const curNumber = cur.getEntryNumber();
            result = itemNumber;
            greater = (itemNumber | 0) > (curNumber | 0);
          }
          // any other mode: never greater
          if (greater) {
            insertMode = (atHead !== 0) ? LIST_INSERT.FRONT : LIST_INSERT.BEFORE;
            break;
          }
          atHead = 0;
          cur = this.records.moveNext();
          if (cur === 0) {
            insertMode = LIST_INSERT.BACK;
            break;
          }
        }
      }
      result = this.records.insertItem(insertMode, item);
      if ((result & 0xffff) === 1) {
        return result;
      }
      if ((item as CGameServerEntry | 0) !== 0) {
        result = item.destroy(1);
      }
      return result;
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
          if (record.isPacketFromHostAddress(pkt as CDatagram) !== 0) {
            this.records.removeCurrent();
            pkt = 0;
            record.destroy(1);
            record = 0;
          } else {
            record = this.records.moveNext();
          }
        }
        return; // the original returns a stale value here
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
          // Quirk of the original: setSortMode re-sorts only when the mode changes, so this does nothing and the
          // refreshed record keeps its old position.
          this.setSortMode(mode);
        }
        return; // the original returns a stale value here
      }
      record = new CGameServerEntry().initGameServerEntry(pkt);
      if ((record as CGameServerEntry | 0) !== 0) {
        this.insertSorted(record);
        return; // the original returns a stale value here
      }
      if ((pkt as CDatagram | 0) !== 0) {
        pkt.destroy(1);
      }
      return; // the original returns a stale value here
    }

    // Original: sub_45f1e8 at 0x45f1e8
    // Moves every item into a temporary CList, then re-inserts each with insertSorted.
    /** Changes the sort mode and re-sorts all records by reinserting them. */
    setSortMode(mode: number) {
      const tmpList = new CList<CGameServerEntry>();
      tmpList.initList();
      if ((this.sortMode | 0) !== (mode | 0)) {
        this.sortMode = mode | 0;
        let record = this.records.moveFirst();
        if (record !== 0) {
          do {
            this.records.removeCurrent();
            const status = tmpList.insertItem(LIST_INSERT.BACK, record);
            if ((status & 0xffff) !== 1) {
              record.destroy(1);
            }
            record = this.records.moveFirst();
          } while (record !== 0);
        }
        record = tmpList.moveFirst();
        if (record !== 0) {
          do {
            tmpList.removeCurrent();
            this.insertSorted(record);
            record = tmpList.moveFirst();
          } while (record !== 0);
        }
      }
      tmpList.destroyList();
      return; // the original returns a stale value here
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

