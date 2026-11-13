// One client connection of the TCP relay server (base CRefItem, tag 0): owns the socket, the relay player
// slot it was assigned and a small receive/send state machine (state 0/1/2).
// Dead code: nothing constructs it (the relay server is not ported and the game never runs it).
// Original: vtable 0x48d8d0, size 0x1c.
// <imports>
import { closesocket } from "../runtime/win32.ts";
import { CRefItem, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.ts";
import type { CRelayPlayer } from "./classes.ts";
// </imports>

// vtable 0x48d8d0
export class CTcpClientConnection extends CRefItem {
    errorCode = 0;                      // +0x08
    socket = 0;                         // +0x0c
    playerNode: CRelayPlayer | 0 = 0;   // +0x10 the constructor (not ported) sets it to 0
    server: 0 = 0;                      // +0x14 the owning TCP server, which is not ported (only zeroed)
    state = 0;                          // +0x18
    // Original: sub_445900 at 0x445900
    /** Deleting destructor (CTcpClientConnection). */
    destroy(flags: number) {
        this.destructTcpClientConnection();
        if ((flags & 1) !== 0) {
            crtOperatorDelete(this);
        }
        return this;
    }

    // Original: sub_444dc3 at 0x444dc3
    /**
     * Destructor (CTcpClientConnection): does not free the object.
     *
     * Closes the socket unless it is -1.
     */
    destructTcpClientConnection(): void {
        setClass(this, CTcpClientConnection);
        const sock = this.socket;
        if (sock !== -1) {
            closesocket(sock);
        }
        this.destructRefItem();
    }

}
