// Abstract base of CCUDPGameCommunication, the game's network transport. No fields; the methods here are the
// defaults it inherits or overrides.
//
// The network in a nutshell: three channels, all UDP. None of it runs in the browser (sockets are not ported), so
// the replays check none of this code: compare a change here with the original.
//  1. The list server (NET_PORT.LIST_SERVER): CCListCommunication owns the socket, its receive thread and the in/out
//     queues of binary CDatagram messages (DATAGRAM_TYPE); CListServerLink (embedded in CApp) stamps messages with a
//     sequence number and resends them until the server's SERVER_ACK; application/listServer.ts drains the incoming
//     queue and dispatches it to the screens and lists.
//  2. The lobby chat (NET_PORT.LOBBY): the start-net screen (CStartNetScreen with the list helpers of lobby.ts) talks
//     to a chat server in the same datagram format, through the list communication's queue; CPendingLobbyMessage
//     resends each message until its LOBBY_ACK.
//  3. Game traffic (NET_PORT.GAME): a GameCommunication, either the peer-to-peer comm CCUDPGameCommunication (every
//     player, the host too, has one, with a CNetPlayerSlot per player; the host is player 1) or the server comm
//     CCUDPGameServerComm (one link to a game server). They carry text CPackets: "-1 <type> ..." CONTROL_MSG (the
//     game setup and session messages), "-2 <type> ..." LINK_CONTROL_MSG (the peer-to-peer comm's link control: join,
//     player table, drop, relay) and "<factory id> ..." (the game's controls and commands, CGameOutput_Text).
//     application/netSession.ts starts a session and dispatches the CONTROL_MSGs.
//
// Turns (the lockstep model of a network game; the world is in relay mode, CWorld.isRelayMode):
//  - CWorld.issueCommand does not run a command: it writes it to the command stream (CGameOutput_Text, one packet
//    per command, sendPacket) and deletes it. The peer-to-peer comm broadcasts the packet to every slot, this
//    player's own slot included, so even the sender's command comes back from the network.
//  - Each period (game hour) CTurnSyncTimer issues one CTurnAckControl (TURN_ACK) carrying the current sync phase.
//  - The peer-to-peer comm's thread hands setup controls (CPacket.isSetupControl) straight to gamePacketQueue and
//    holds every other game packet in its sender's slot (routeGamePacket). Once every in-game slot holds a TURN_ACK,
//    advanceTurnIfAllReady moves each slot's packets up to its TURN_ACK into gamePacketQueue, in slot order, deletes
//    the TURN_ACKs and queues a TURN_BEGIN it builds itself for (phase + 1) % 0x80. With a server comm, the TURN_BEGIN
//    packets come from the game server.
//  - CTurnSyncTimer reads the queued commands (CWorld.receiveRelayedCommand, through CGameInput_Packet) until the sync
//    phase changes: controls run at once, commands are scheduled for the next game hour. The TURN_BEGIN control
//    calls CWorld.beginLockstepTurn, which ignores a phase the world already has, and the next runSchedulerTick
//    advances the scheduler one hour.
// Single player has no comm: there the world starts its own turns (CWorld.markLocalTurnDoneAndBroadcastNext, when
// CTurnSyncTimer's sync interval runs out).
// Original: vtable 0x48d86c, size 0x4.
// <imports>
import { initLayout } from "../runtime/layouts.ts";
import { setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.ts";
import type { CPacket } from "./classes.ts";
// </imports>

/**
 * What the game uses of its comm object (CApp.gameComm): the peer-to-peer comm CCUDPGameCommunication, or the
 * server comm CCUDPGameServerComm when the game goes through a game server. The original makes the setMaxPlayers,
 * deactivatePlayer, getCommStatus and getCommError calls through CGameCommunication's vtable, which
 * CCUDPGameServerComm does not share (see there): on a server comm those four slots set the keep-alive interval, set
 * the send window, return the send window and do nothing. The return types cover both meanings.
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
    /** Peer-to-peer comm: store the player count (the mutex result, 0 when not taken). Server comm: set the keep-alive interval. */
    setMaxPlayers(count: number): number;
    /** Peer-to-peer comm: take the player's slots out of the game (the unlock result). Server comm: set the send window. */
    deactivatePlayer(playerId: number): number;
    /** Peer-to-peer comm: always 0. Server comm: the send window. */
    getCommStatus(): number;
    /** Peer-to-peer comm: always 0. Server comm: an empty function, whose stale return value is undefined here. */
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

