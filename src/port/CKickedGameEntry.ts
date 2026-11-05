// A record of a game session the player was kicked from (extends CRefItem): session id, host name (16-byte
// buffer), port and the tick count at creation.
// Original: vtable 0x491440, size 0x24.
// <imports>
import { int16 } from "../runtime/mem.ts";
import { CRefItem, setClass } from "./classes.ts";
import { cString, crtOperatorDelete } from "./crt.ts";
import { readTickCount } from "./gameTime.ts";
// </imports>

export class CKickedGameEntry extends CRefItem {
    sessionId = 0;   // +0x08
    hostName = "";   // +0x0c int8[16]
    port = 0;        // +0x1c int16
    timestamp = 0;   // +0x20
    // Original: sub_464370 at 0x464370
    // Deleting destructor.
    destroy(flags: number) {
            setClass(this, CKickedGameEntry);
            this.destructRefItem();
            if ((flags & 1) !== 0) {
                crtOperatorDelete(this);
            }
        return this;
    }

    // Original: sub_464160 at 0x464160
    // Copies host into hostName and keeps the low 16 bits of portNum. Returns this.
    /** Constructor (CKickedGameEntry). */
    initKickedGameEntry(id: number, host: string, portNum: number): this {
        this.initRefItem(0);               // CRefItem tag 0
        setClass(this, CKickedGameEntry);
        this.sessionId = id | 0;
        this.hostName = cString(host);
        this.port = int16(portNum);
        this.timestamp = readTickCount() | 0;
        return this;
    }

    // Original: sub_4643e0 at 0x4643e0
    /** Returns the session id (+0x8) of this kicked-game record. */
    getKickedSessionId() {
        return this.sessionId;
    }

    // Original: sub_464400 at 0x464400
    // The original leaves garbage in the upper 16 bits; the only caller compares the low 16 bits.
    /** Returns the 16-bit port (+0x1c) of this kicked-game record. */
    getKickedPort() {
        return this.port;
    }

    // Original: sub_464420 at 0x464420
    // Returns the embedded char[0x10].
    /** Returns the host name buffer (+0xc) of this kicked-game record. */
    getKickedHostName() {
        return this.hostName;
    }

    // Original: sub_464440 at 0x464440
    // The caller (CKickedGameList.expireOldEntries) adds its KICK_MEMORY_MS (10 minutes).
    /** Returns the GetTickCount time (+0x20) when this kicked-game record was made. */
    getKickTick() {
        return this.timestamp;
    }
}

