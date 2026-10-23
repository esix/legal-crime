// A record of a game session the player was kicked from (extends CRefItem): session id, host name (16-byte
// buffer), port and the tick count at creation.
// Original: vtable 0x491440, size 0x24.
// <imports>
import { CRefItem, setClass } from "./classes.ts";
import { crtOperatorDelete, memset, strcpy } from "./crt.js";
import { readTickCount } from "./gameTime.js";
// </imports>

export class CKickedGameEntry extends CRefItem {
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
        const hostBuf = this.hostName;
        memset(hostBuf, 0, 0x10);
        // UNVERIFIED: the original can overflow the 16-byte hostName here (unbounded strcpy of host).
        strcpy(hostBuf, host);
        this.port = (portNum << 16) >> 16;
        this.timestamp = readTickCount() | 0;
        return this;
    }
}

