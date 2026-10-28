// The app's list of network game sessions (CGameSessionInfo records), kept sorted by one of six sort modes and
// updated from game-list packets. Embedded in CApp. CServerList is its twin (the same insert, re-sort and destructor
// code over server entries).
// Original: size 0x14, no vtable.
// <imports>
import { G } from "../runtime/globals.ts";
import { initLayout } from "../runtime/layouts.ts";
import { int16, ugt } from "../runtime/mem.ts";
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
    HOST_LOCATION: 0,             // host location, then host player name
    VERSION: 1,                   // session version text
    HOST_NAME: 2,                 // host player name, then host location
    DESCRIPTION: 3,
    COMMENT: 4,
    GAME_TYPE: 5,                 // game type name
} as const;

// CGameList has no vtable; its member functions are methods of this class (create one with new CGameList()).
export class CGameList {
    declare gameRecords: CList<CGameSessionInfo>;
    declare sortMode: number;
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_43e0b0 at 0x43e0b0
    // Returns this.
    /** Constructor: initializes the record list and sets sort mode to 0. */
    initSortedList(): this {
      this.gameRecords.initList();
      this.sortMode = 0;
      return this;
    }

    // Original: sub_43e0d0 at 0x43e0d0
    /** Destructor: deletes every record, then destroys the list. */
    destroySortedList() {
      // (the original drains the list with an inline loop: the calls of CList.deleteAllItems)
      this.gameRecords.deleteAllItems();
      this.gameRecords.destroyList();
      return; // the original returns a stale value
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
    // Returns the result of the last call made (the list insert or the item's deleting destructor).
    /** Inserts a game record at its position for the current sort mode; deletes it if insert fails. */
    insertSorted(item: CGameSessionInfo) {
      let atHead = 1;
      let result;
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
          if (!ugt(sortKind, GAME_SORT.GAME_TYPE)) {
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
                result = strcmp(curKey, itemKey);
                greater = result > 0;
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
              case GAME_SORT.DESCRIPTION: {
                const itemKey = item.getSessionDescription();
                const curKey = cur.getSessionDescription();
                result = strcmp(curKey, itemKey);
                greater = result > 0;
                break;
              }
              case GAME_SORT.COMMENT: {
                const itemKey = item.getSessionComment();
                const curKey = cur.getSessionComment();
                result = strcmp(curKey, itemKey);
                greater = result > 0;
                break;
              }
              case GAME_SORT.GAME_TYPE: {
                const itemKey = G.gameTypeNames[int16(item.getSessionGameOption())];
                const curKey = G.gameTypeNames[int16(cur.getSessionGameOption())];
                result = strcmp(curKey, itemKey);
                greater = result > 0;
                break;
              }
              default:                      // not an int32 (never stored: setSortMode stores mode | 0)
                throw new Error('CGameList.insertSorted: bad sort mode ' + sortKind);
            }
          }
          if (greater) {
            insertMode = (atHead !== 0) ? LIST_INSERT.FRONT : LIST_INSERT.BEFORE;
            break;
          }
          atHead = 0;
          cur = this.gameRecords.moveNext();
          if (cur === 0) {
            insertMode = LIST_INSERT.BACK;
            break;
          }
        }
      }
      result = this.gameRecords.insertItem(insertMode, item);
      if ((result & 0xffff) === 1) {
        return result;
      }
      if ((item as CGameSessionInfo | 0) !== 0) {
        result = item.destroy(1);
      }
      return result;
    }

    // Original: sub_43e2f2 at 0x43e2f2
    /** Removes the record at the list cursor. */
    removeCurrentItem() {
      return this.gameRecords.removeCurrent();
    }

    // Original: sub_43e305 at 0x43e305
    /** Returns the first record when first is nonzero, otherwise the next record. */
    getFirstOrNextItem(first: number) {
      if (first !== 0) {
        return this.gameRecords.moveFirst();
      }
      return this.gameRecords.moveNext();
    }

    // The chosen session (isSessionChosen != 0), or 0. Not an original function: the search that startNetSession and
    // CJoinGameScreen repeat inline (the same calls).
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
    // LIST_RECORD: update matching items or insert a new CGameSessionInfo (with a sound / Beep); LIST_REMOVE: remove
    // matching items; the packet is deleted unless it was consumed. Returns the result of the last call made.
    /** Handles LIST_RECORD (add/update game record, with sound) and LIST_REMOVE (remove record) packets. */
    handleGameListPacket(packet: CDatagram) {
      let pkt: CDatagram | 0 = packet;
      let record: CGameSessionInfo | 0;
      let result: any = pkt.getMessageType();   // any: the message type, then records, the sort mode and call results
      if (result === DATAGRAM_TYPE.LIST_RECORD) {
        record = this.gameRecords.moveFirst();
        result = record;
        while (record !== 0) {
          result = record.refreshSessionFromPacket(pkt as CDatagram);   // pkt becomes 0 only as the loop ends
          if (result !== 0) {
            pkt = 0;
            record = 0;
          } else {
            record = this.gameRecords.moveNext();
            result = record;
          }
        }
        if (pkt === 0) {
          result = this.sortMode;
          if (result > GAME_SORT.HOST_NAME) {
            // Quirk of the original: meant to re-sort the refreshed record, but setSortMode re-sorts only when the
            // mode changes, so this does nothing and the record keeps its old position.
            this.setSortMode(result);
            // Divergence: setSortMode returns nothing, so the original returns a stale value here, which cannot be
            // represented; the port returns nothing.
            return;
          }
          return result;
        }

        if (G.app.isGameScreenActive() === 0) {
          if (G.app.isAppActive() !== 0) {
            playGameSound(MENU_SOUND.NEW_GAME, 0);
          } else {
            Beep(0x3e8, 0xfa);
          }
        }

        record = new CGameSessionInfo().initGameSessionInfo(pkt);
        result = record;
        if ((record as CGameSessionInfo | 0) !== 0) {
          return this.insertSorted(record);
        }

      } else if (result === DATAGRAM_TYPE.LIST_REMOVE) {
        record = this.gameRecords.moveFirst();
        result = record;
        while (record !== 0) {
          result = record.matchesSessionPacket(pkt);
          if (result !== 0) {
            result = this.removeCurrentItem();
            record = 0;
          } else {
            record = this.gameRecords.moveNext();
            result = record;
          }
        }
      }
      // any other packet type falls through to here
      if ((pkt as CDatagram | 0) !== 0) {
        result = pkt.destroy(1);
      }
      return result;
    }

    // Original: sub_43e465 at 0x43e465
    // Moves every item into a temporary list, then re-inserts each through insertSorted.
    /** Changes the sort mode and re-inserts every record in the new order. */
    setSortMode(mode: number) {
      const tmpList = new CList<CGameSessionInfo>(); // stack-local CList in the original
      tmpList.initList();
      if ((this.sortMode | 0) !== (mode | 0)) {
        this.sortMode = mode | 0;
        let record = this.gameRecords.moveFirst();
        if (record !== 0) {
          do {
            this.gameRecords.removeCurrent();
            const status = tmpList.insertItem(LIST_INSERT.BACK, record);
            if ((status & 0xffff) !== 1) {
              record.destroy(1);
            }
            record = this.gameRecords.moveFirst();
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
      return; // the original returns a stale value
    }
}

