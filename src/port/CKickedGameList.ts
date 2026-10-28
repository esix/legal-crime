// List of network sessions the player was kicked from (CKickedGameEntry records), checked before joining a game;
// entries expire after ten minutes. Embedded in CApp.
// Original: size 0x10, no vtable.
// <imports>
import { initLayout } from "../runtime/layouts.ts";
import { CKickedGameEntry } from "./classes.ts";
import type { CGameSessionInfo, CList } from "./classes.ts";
import { strcmp } from "./crt.ts";
import { readTickCount } from "./gameTime.ts";
import { LIST_INSERT } from "./ids.ts";
// </imports>

// A kick is remembered this long.
const KICK_MEMORY_MS = 600000;

// CKickedGameList has no vtable; its member functions are methods of this class (create one with new CKickedGameList()).
export class CKickedGameList {
    declare entries: CList<CKickedGameEntry>;
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_4641b4 at 0x4641b4
    /** Constructor: initializes the kicked-games list; returns this. */
    initKickedGameList(): this {
      this.entries.initList();
      return this;
    }

    // Original: sub_4641d0 at 0x4641d0
    /** Destructor: deletes every entry, then destroys the list. */
    destroyKickedGameList() {
      let entry = this.entries.moveFirst();
      if (entry !== 0) {
        do {
          this.entries.removeCurrent();
          if ((entry as CKickedGameEntry | 0) !== 0) {
            entry.destroy(1);
          }
          entry = this.entries.moveFirst();
        } while (entry !== 0);
      }
      this.entries.destroyList();
      return; // the original returns no value here
    }

    // Original: sub_464213 at 0x464213
    // Returns the result of the last call made (0 when the record could not be built).
    /** Records being kicked from the session (id, host name, port). */
    recordKick(session: CGameSessionInfo) {
      let result: any;
      let entry: any = new CKickedGameEntry();
      const port = session.getSessionPort();
      const hostName = session.getSessionHostName();
      const sessionId = session.getSessionId();
      entry = entry.initKickedGameEntry(sessionId, hostName, port);
      result = entry;
      if (entry !== 0) {
        result = this.entries.insertItem(LIST_INSERT.BACK, entry);
        if ((result & 0xffff) !== 1) {
          if (entry !== 0) {
            result = entry.destroy(1);
          }
        }
      }
      return result;
    }

    // Original: sub_464280 at 0x464280
    /** Returns 1 if the session (id, host name, port) is on the kicked list, else 0. */
    isKickedFrom(session: CGameSessionInfo) {
      let entry = this.entries.moveFirst();
      while (entry !== 0) {
        const entryId = entry.getKickedSessionId();
        const msgId = session.getSessionId();
        if ((entryId | 0) === (msgId | 0)) {
          const entryPort = entry.getKickedPort();
          const msgPort = session.getSessionPort();
          if ((entryPort & 0xffff) === (msgPort & 0xffff)) {
            const msgHost = session.getSessionHostName();
            const entryHost = entry.getKickedHostName();
            if (strcmp(entryHost, msgHost) === 0) {
              return 1;
            }
          }
        }
        entry = this.entries.moveNext();
      }
      return 0;
    }

    // Original: sub_464307 at 0x464307
    // The timestamp comparison is signed.
    /** Deletes entries older than KICK_MEMORY_MS (ten minutes). */
    expireOldEntries() {
      let entry = this.entries.moveFirst();
      let result = entry;
      while (entry !== 0) {
        const t = readTickCount();
        const expiry = (entry.getKickTick() + KICK_MEMORY_MS) | 0;
        if ((t | 0) > expiry) {
          this.entries.removeCurrent();
          if ((entry as CKickedGameEntry | 0) !== 0) {
            entry.destroy(1);
          }
          entry = this.entries.moveFirst();
          result = entry;
        } else {
          entry = this.entries.moveNext();
          result = entry;
        }

      }
      return result;
    }
}

