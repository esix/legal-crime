// Abstract base of CCUDPGameCommunication, the game's network transport. No fields; the methods here are the
// defaults it inherits or overrides.
// Original: vtable 0x48d86c, size 0x4.
// <imports>
import { initLayout } from "../runtime/layouts.js";
import { setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
// </imports>

/**
 * What the game uses of its comm object (CApp.gameComm): a CCUDPGameCommunication, or a CCUDPGameServerComm when it
 * hosts through a relay server. The original makes the setMaxPlayers, deactivatePlayer, getCommStatus and
 * getCommError calls through CGameCommunication's vtable, which CCUDPGameServerComm does not share (see there).
 */
export interface GameCommunication {
    openSocket(): any;
    start(host: any, port: any): any;
    stop(): any;
    destroy(flags: any): any;
    sendPacket(packet: any): any;
    receiveGamePacket(): any;
    receiveMessagePacket(): any;
    getPlayerPing(playerId: any): any;
    setMaxPlayers(count: any): any;
    deactivatePlayer(playerId: any): any;
    getCommStatus(): any;
    getCommError(): any;
}

// vtable 0x48d86c
export class CGameCommunication {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_4447d0 at 0x4447d0
    /** Return average round-trip time of the given player's slot, or 0. */
    getPlayerPing(playerId: any) {
      return 0;
    }

    // Original: sub_4447e0 at 0x4447e0
    /** Store the max-player count under the mutex (base: no-op). */
    setMaxPlayers(count: any) {
      return; // the original returns a stale value here
    }

    // Original: sub_4447f0 at 0x4447f0
    /** Stub that always returns 0. */
    getCommStatus() {
      return 0;
    }

    // Original: sub_444800 at 0x444800
    /** Stub that always returns 0. */
    getCommError() {
      return 0;
    }

    // Original: sub_444810 at 0x444810
    /** Deleting destructor; frees memory when flags bit 0 set. */
    destroy(flags: any) {
        this.destructGameCommunication();
        if ((flags & 1) !== 0) {
          crtOperatorDelete(this);
        }
      return this;
    }

    // Original: sub_444770 at 0x444770
    /** Constructor (CGameCommunication). */
    initGameCommunication(): any {
      setClass(this, CGameCommunication);
      return this;
    }

    // Original: sub_444840 at 0x444840
    /** Destructor (CGameCommunication); does not free the object. */
    destructGameCommunication(): any {
      setClass(this, CGameCommunication);
      return this;
    }
}

