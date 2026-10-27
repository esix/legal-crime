// Abstract base of CCUDPGameCommunication, the game's network transport. No fields; the methods here are the
// defaults it inherits or overrides.
// Original: vtable 0x48d86c, size 0x4.
// <imports>
import { initLayout } from "../runtime/layouts.ts";
import { setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.ts";
import type { CPacket } from "./classes.ts";
// </imports>

/**
 * What the game uses of its comm object (CApp.gameComm): a CCUDPGameCommunication, or a CCUDPGameServerComm when it
 * hosts through a relay server. The original makes the setMaxPlayers, deactivatePlayer, getCommStatus and
 * getCommError calls through CGameCommunication's vtable, which CCUDPGameServerComm does not share (see there): on a
 * server comm those four slots set the keep-alive interval, set the send window, return the send window and do
 * nothing. The return types cover both meanings.
 */
export interface GameCommunication {
    /** WSAStartup, create and bind the socket: 0, or an error code 1..3. */
    openSocket(): number;
    /** Start the network thread (host 0 = local host): 0, or an error code 1..6. */
    start(host: string | 0, port: number): number;
    /** Stop the network thread. */
    stop(): void;
    /** Deleting destructor (frees the object when flags bit 0 is set); returns the object. */
    destroy(flags: number): this;
    /** Queue a copy of the packet: 1, or 0 when the mutex was not taken. */
    sendPacket(packet: CPacket): number;
    /** The next queued game packet as a new CPacket, or 0. */
    receiveGamePacket(): CPacket | 0;
    /** The next queued message/control packet as a new CPacket, or 0. */
    receiveMessagePacket(): CPacket | 0;
    /** Average round-trip time of the player (the server comm: of the server), 0 when unknown. */
    getPlayerPing(playerId: number): number;
    /** Client: store the player count (the mutex result, 0 when not taken). Server: set the keep-alive interval. */
    setMaxPlayers(count: number): number;
    /** Client: take the player's slots out of the game (the unlock result). Server: set the send window. */
    deactivatePlayer(playerId: number): number;
    /** Client: always 0. Server: the send window. */
    getCommStatus(): number;
    /** Client: always 0. Server: an empty function, whose stale return value is undefined here. */
    getCommError(): number | void;
}

// vtable 0x48d86c
export class CGameCommunication {
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_4447d0 at 0x4447d0
    /** Return average round-trip time of the given player's slot, or 0. */
    getPlayerPing(playerId: number) {
      return 0;
    }

    // Original: sub_4447e0 at 0x4447e0
    /** Store the max-player count under the mutex (base: no-op). */
    setMaxPlayers(count: number) {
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
    destroy(flags: number) {
        this.destructGameCommunication();
        if ((flags & 1) !== 0) {
          crtOperatorDelete(this);
        }
      return this;
    }

    // Original: sub_444770 at 0x444770
    /** Constructor (CGameCommunication). */
    initGameCommunication(): this {
      setClass(this, CGameCommunication);
      return this;
    }

    // Original: sub_444840 at 0x444840
    /** Destructor (CGameCommunication); does not free the object. */
    destructGameCommunication(): this {
      setClass(this, CGameCommunication);
      return this;
    }
}

