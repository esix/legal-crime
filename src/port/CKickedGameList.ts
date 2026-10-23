// CKickedGameList — embedded struct at CApp+0x10834, size 0x10, no vtable (CApp.md §9).
// Holds a CList (entries (+0x0), composition per X5) of CKickedGameEntry records (new(0x24) + sub_464160): sessions the
// player was kicked from, checked before joining (sub_464280) and expired after 0x927c0 ms (sub_464307).
// <imports>
import { initLayout } from "../runtime/layouts.js";
import { CKickedGameEntry } from "./classes.ts";
import { strcmp } from "./crt.js";
import { readTickCount } from "./free_407e51.js";
import { getGameRecordId } from "./free_4167a0.js";
// </imports>

// CKickedGameList has no vtable; its member functions are methods of this class (create one with new CKickedGameList()).
export class CKickedGameList {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }


    // Original: sub_4641b4 at 0x4641b4
    // Ctor. __fastcall (ecx = this), plain ret. Returns this.
    /** Constructor: initializes the kicked-games list; returns this. */
    initKickedGameList(): any {
      this.entries.initList();          // CList init at +0
      return this;
    }

    // Original: sub_4641d0 at 0x4641d0
    // Dtor. __fastcall (ecx = this), plain ret. Pops every item (deleting dtor on each), then CList destroy.
    /** Destructor: deletes every entry, then destroys the list. */
    destroyKickedGameList() {
      let entry = this.entries.navigate(4);
      if (entry !== 0) {
        do {
          this.entries.removeCurrent();
          if (entry !== 0) {
            entry.destroy(1);
          }
          entry = this.entries.navigate(4);
        } while (entry !== 0);
      }
      this.entries.destroyList();
      return; // eax not set: original returns caller's stale eax (sub_41f2c7 returns "none")
    }

    // Original: sub_464213 at 0x464213
    // Append. __thiscall (ecx = this), 1 stack slot (ret 4): s0 = message object.
    // Returns the eax of the last call made (0 when the record could not be built).
    /** Records being kicked from the session (id, host name, port). */
    recordKick(session: any) {
      let result;
      let entry: any = new CKickedGameEntry(); // decision X2 (ctor sub_464160 = CKickedGameEntry)
      result = entry;
      const port = session.getSessionPort();
      const hostName = session.getSessionHostName();
      const sessionId = getGameRecordId(session);
      entry = entry.initKickedGameEntry(sessionId, hostName, port);
      result = entry;
      if (entry !== 0) {
        result = this.entries.insertItem(8, entry);
        if ((result & 0xffff) !== 1) {
          if (entry !== 0) {
            result = entry.destroy(1);
          }
        }
      }
      return result;
    }

    // Original: sub_464280 at 0x464280
    // Find duplicate. __thiscall (ecx = this), 1 stack slot (ret 4): s0 = message object.
    // Returns 1 if an item matches (sub_4643e0 == sub_4191a0, 16-bit sub_464400 == sub_4643a0, equal strings), else 0.
    /** Returns 1 if the session (id, host name, port) is on the kicked list, else 0. */
    isKickedFrom(session: any) {
      let entry = this.entries.navigate(4);
      while (entry !== 0) {
        const entryId = entry.getHistorySessionId();
        const msgId = getGameRecordId(session);
        if ((entryId | 0) === (msgId | 0)) {
          const entryPort = entry.getHistorySessionPort();
          const msgPort = session.getSessionPort();
          if ((entryPort & 0xffff) === (msgPort & 0xffff)) {
            // ecx still = esi (set at 0x4642c1; sub_4643a0 does not modify ecx)
            const msgHost = session.getSessionHostName();
            const entryHost = entry.getHistoryHostName();
            if (strcmp(entryHost, msgHost) === 0) {
              return 1;
            }
          }
        }
        entry = this.entries.navigate(5);
      }
      return 0;
    }

    // Original: sub_464307 at 0x464307
    // Expire. __fastcall (ecx = this), plain ret. Deletes every item whose sub_464440 time + 0x927c0 < GetTickCount
    // (signed compare). Every return has eax = the last sub_41f3c2 result (0).
    /** Deletes entries older than 600000 ms (ten minutes). */
    expireOldEntries() {
      let entry = this.entries.navigate(4);
      let result = entry;
      while (entry !== 0) {
        const t = readTickCount();
        const expiry = (entry.getHistoryTimestamp() + 0x927c0) | 0;
        if ((t | 0) > expiry) {
          this.entries.removeCurrent();
          if (entry !== 0) {
            entry.destroy(1);
          }
          entry = this.entries.navigate(4);
          result = entry;
        } else {
          entry = this.entries.navigate(5);
          result = entry;
        }

      }
      return result;
    }
}

