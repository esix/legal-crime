// CAppSub10834 — embedded struct at CApp+0x10834, size 0x10, no vtable (CApp.md §9).
// Holds a CList (entries (+0x0), composition per X5) of CRefItem_491440 records (new(0x24) + sub_464160): a message
// history used for duplicate detection (sub_464280) and expired after 0x927c0 ms (sub_464307).
// <imports>
import { initLayout } from "../runtime/layouts.js";
import { CRefItem_491440 } from "./classes.ts";
import { strcmp } from "./crt.js";
import { readTickCount } from "./free_407e51.js";
import { getGameRecordId } from "./free_4167a0.js";
// </imports>

// CAppSub10834 has no vtable; its member functions are methods of this class (create one with new CAppSub10834()).
export class CAppSub10834 {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }


    // Original: sub_4641b4 at 0x4641b4
    // Ctor. __fastcall (ecx = this), plain ret. Returns this.
    /** Constructor: initializes the message history list; returns this. */
    initMessageHistory(): any {
      this.entries.initList();          // CList init at +0
      return this;
    }

    // Original: sub_4641d0 at 0x4641d0
    // Dtor. __fastcall (ecx = this), plain ret. Pops every item (deleting dtor on each), then CList destroy.
    /** Destructor: deletes every history entry, then destroys the list. */
    destroyMessageHistory(): any {
      let entry: any = this.entries.navigate(0x4);
      if (entry !== 0) {
        do {
          this.entries.removeCurrent();
          if (entry !== 0) {
            entry.destroy(0x1);
          }
          entry = this.entries.navigate(0x4);
        } while (entry !== 0);
      }
      this.entries.destroyList();
      return; // eax not set: original returns caller's stale eax (sub_41f2c7 returns "none")
    }

    // Original: sub_464213 at 0x464213
    // Append. __thiscall (ecx = this), 1 stack slot (ret 4): s0 = message object.
    // Returns the eax of the last call made (0 when the record could not be built).
    /** Appends a history entry built from the message's id, sequence and text. */
    recordMessage(message: any): any {
      let result: any;
      let entry: any = new CRefItem_491440(); // decision X2 (ctor sub_464160 = CRefItem_491440)
      result = entry;
      const port = message.getSessionPort();
      const hostName = message.getSessionHostName();
      const sessionId = getGameRecordId(message);
      entry = entry.initRefItem491440(sessionId, hostName, port);
      result = entry;
      if (entry !== 0) {
        result = this.entries.insertItem(0x8, entry);
        if ((result & 0xffff) !== 0x1) {
          if (entry !== 0) {
            result = entry.destroy(0x1);
          }
        }
      }
      return result;
    }

    // Original: sub_464280 at 0x464280
    // Find duplicate. __thiscall (ecx = this), 1 stack slot (ret 4): s0 = message object.
    // Returns 1 if an item matches (sub_4643e0 == sub_4191a0, 16-bit sub_464400 == sub_4643a0, equal strings), else 0.
    /** Returns 1 if a history entry matches the message's id, sequence and text, else 0. */
    isDuplicateMessage(message: any): any {
      let entry: any = this.entries.navigate(0x4);
      while (entry !== 0) {
        const entryId = entry.getHistorySessionId();
        const msgId = getGameRecordId(message);
        if ((entryId | 0) === (msgId | 0)) {
          const entryPort = entry.getHistorySessionPort();
          const msgPort = message.getSessionPort();
          if ((entryPort & 0xffff) === (msgPort & 0xffff)) {
            // ecx still = esi (set at 0x4642c1; sub_4643a0 does not modify ecx)
            const msgHost = message.getSessionHostName();
            const entryHost = entry.getHistoryHostName();
            if (strcmp(entryHost, msgHost) === 0) {
              return 1;
            }
          }
        }
        entry = this.entries.navigate(0x5);
      }
      return 0;
    }

    // Original: sub_464307 at 0x464307
    // Expire. __fastcall (ecx = this), plain ret. Deletes every item whose sub_464440 time + 0x927c0 < GetTickCount
    // (signed compare). Every return has eax = the last sub_41f3c2 result (0).
    /** Deletes history entries older than 600000 ms. */
    expireOldEntries(): any {
      let entry: any = this.entries.navigate(0x4);
      let result: any = entry;
      while (entry !== 0) {
        const t = readTickCount();
        const expiry = (entry.getHistoryTimestamp() + 0x927c0) | 0;
        if ((t | 0) > expiry) {
          this.entries.removeCurrent();
          if (entry !== 0) {
            entry.destroy(0x1);
          }
          entry = this.entries.navigate(0x4);
          result = entry;
        } else {
          entry = this.entries.navigate(0x5);
          result = entry;
        }

      }
      return result;
    }
}

