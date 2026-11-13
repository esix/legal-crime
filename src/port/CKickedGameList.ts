// List of network sessions the player was kicked from (CKickedGameEntry records), checked before joining a game;
// entries expire after ten minutes. Embedded in CApp.
// Original: size 0x10, no vtable.
// <imports>
import { CKickedGameEntry, CList } from "./classes.ts";
import type { CGameSessionInfo } from "./classes.ts";
import { strcmp } from "./crt.ts";
import { readTickCount } from "./gameTime.ts";
import { LIST_INSERT } from "./ids.ts";
// </imports>

// A kick is remembered this long.
const KICK_MEMORY_MS = 600000;

// CKickedGameList has no vtable; its member functions are methods of this class (create one with new
// CKickedGameList()).
export class CKickedGameList {
    entries: CList<CKickedGameEntry> = new CList();   // +0x00 CList

    // Original: sub_4641b4 at 0x4641b4
    /** Constructor (CKickedGameList): initializes the kicked-games list. */
    initKickedGameList(): this {
        this.entries.initList();
        return this;
    }

    // Original: sub_4641d0 at 0x4641d0
    /** Destructor (CKickedGameList): deletes every entry, then destroys the list. */
    destroyKickedGameList() {
        // (the original drains the list with an inline loop: the calls of CList.deleteAllItems)
        this.entries.deleteAllItems();
        this.entries.destroyList();
        return;
    }

    // Original: sub_464213 at 0x464213
    /** Records being kicked from the session (id, host name, port). */
    recordKick(session: CGameSessionInfo): void {
        const newEntry = new CKickedGameEntry();
        const port = session.getSessionPort();
        const hostName = session.getSessionHostName();
        const sessionId = session.getSessionId();
        const entry = newEntry.initKickedGameEntry(sessionId, hostName, port);
        this.entries.insertItem(LIST_INSERT.BACK, entry);
    }

    // Original: sub_464280 at 0x464280
    /** Returns 1 if the session (id, host name, port) is on the kicked list, else 0. */
    isKickedFrom(session: CGameSessionInfo): 0 | 1 {
        let entry = this.entries.moveFirst();
        while (entry !== 0) {
            const entryId = entry.getKickedSessionId();
            const msgId = session.getSessionId();
            if ((entryId | 0) === (msgId | 0)) {
                const entryPort = entry.getKickedPort();
                const msgPort = session.getSessionPort();
                if (entryPort === msgPort) {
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
    /**
     * Deletes entries older than KICK_MEMORY_MS (ten minutes).
     *
     * The timestamp comparison is signed.
     */
    expireOldEntries(): void {
        let entry = this.entries.moveFirst();
        while (entry !== 0) {
            const t = readTickCount();
            const expiry = (entry.getKickTick() + KICK_MEMORY_MS) | 0;
            if ((t | 0) > expiry) {
                this.entries.removeCurrent();
                entry.destroy(1);
                entry = this.entries.moveFirst();
            } else {
                entry = this.entries.moveNext();
            }
        }
    }
}

