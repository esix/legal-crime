// A record of a game session the player was kicked from (extends CRefItem): session id, host name (16-byte
// buffer), port and the tick count at creation.
// Original: vtable 0x491440, size 0x24.
// <imports>
import { CRefItem, setClass } from "./classes.ts";
import { cString, crtOperatorDelete } from "./crt.js";
import { readTickCount } from "./gameTime.js";
// </imports>

export class CKickedGameEntry extends CRefItem {
    declare sessionId: number;
    declare hostName: string;
    declare port: number;
    declare timestamp: number;
    // Original: sub_464370 at 0x464370
    // Deleting destructor.
    destroy(flags: any) {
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
    initKickedGameEntry(id: any, host: any, portNum: any): any {
        this.initRefItem(0);               // CRefItem tag 0
        setClass(this, CKickedGameEntry);
        this.sessionId = id | 0;
        this.hostName = cString(host);
        this.port = (portNum << 16) >> 16;
        this.timestamp = readTickCount() | 0;
        return this;
    }

    // Original: sub_4643e0 at 0x4643e0
    /** Returns the session id (+0x8) stored in this message-history record. */
    getHistorySessionId() {
        return this.sessionId;
    }

    // Original: sub_464400 at 0x464400
    // The original leaves garbage in the upper 16 bits; the only caller compares the low 16 bits.
    /** Returns the 16-bit port (+0x1c) stored in this message-history record. */
    getHistorySessionPort() {
        return this.port;
    }

    // Original: sub_464420 at 0x464420
    // Returns the embedded char[0x10].
    /** Returns the host name buffer (+0xc) stored in this message-history record. */
    getHistoryHostName() {
        return this.hostName;
    }

    // Original: sub_464440 at 0x464440
    // CKickedGameEntry accessor; the caller adds 0x927c0 (10 minutes).
    /** Returns the GetTickCount time (+0x20) when this message-history record was made. */
    getHistoryTimestamp() {
        return this.timestamp;
    }
}

