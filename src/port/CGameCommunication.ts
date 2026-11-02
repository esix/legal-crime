// Abstract base of CCUDPGameCommunication, the game's network transport. No fields; the methods here are the
// defaults it inherits or overrides.
//
// The network in a nutshell: three channels, all UDP. The code is ported; the OS calls under it are not, so none of it
// runs in the browser (see "What stops it running") and the replays check none of it: compare a change here with the
// original.
//  1. The list servers: CCListCommunication owns the socket, its network thread and the in/out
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
// The list comm is mandatory, even for a direct connection: the setup screens' network steps
// (CNewGameScreen.updateNetworkAnnouncements, CJoinGameScreen.updateJoinHandshake, which also read its client id) run
// only from the tail of dispatchListCommPackets, and onTimerMessage calls that only when a list comm exists.
//
// Who is who (the CCListCommunication fields, unless named otherwise):
//  - discovery server: discoveryServerAddress, one of the config's four addresses on NET_PORT.DISCOVERY_SERVER. It
//    answers DISCOVERY_REQUEST with the next two lists.
//  - list servers: listServerList (DISCOVERY_LIST_SERVER). The first active one becomes the CListServerLink's address.
//  - licence servers: licenceServerList (DISCOVERY_LICENCE_SERVER). Only runLicenceHandshake contacts them;
//    licenceServerAddress is the one in use.
//  - local list server: localListServerAddress, the config's LOCAL address on NET_PORT.LOCAL_LIST_SERVER, also put in
//    listServerList. When set, the outgoing queue and the keep-alive go to it instead of the list servers.
//  - lobby chat servers: CServerList's CGameServerEntry items (LIST_RECORD_KIND.SERVER_ENTRY): the entry's address
//    with NET_PORT.LOBBY.
//  - game server: CCUDPGameServerComm.serverAddress, the far end of the server comm. Unrelated to CServerList.
//
// A session on the wire:
//  1. Discovery (the list comm's thread): DISCOVERY_REQUEST, answered by DISCOVERY_COUNTS, DISCOVERY_LIST_SERVER and
//     DISCOVERY_LICENCE_SERVER. With no licence server listed, the thread posts LICENCE_UNVERIFIED and ends.
//  2. Licence: LICENCE_REQUEST, LICENCE_CHALLENGE, LICENCE_RESPONSE, LICENCE_REPLY. Without LCData.bin this is skipped
//     and the unlicensed flag set.
//  3. Login: a KEEPALIVE to the list servers, whose LIST_SERVER_STATUS marks them active; SERVER_LOGIN through the link to the
//     first active one, whose SERVER_PRESENCE connects the link. LIST_RECORDs fill the game and server lists. The
//     selected server entry gets a LOBBY_JOIN.
//  4. Host: comm.start(0, GAME), and the host's own slot gets PLAYER_ID 1. GAME_ANNOUNCE through the link, answered by
//     GAME_REGISTERED, which enables Start. PLAYER_INFO and GAME_SETTINGS go out every second.
//  5. Join: a JOIN_REQUEST datagram, answered by HOST_ADDRESS; tryJoinByAddress calls comm.start(host, port), which
//     queues the link JOIN_REQUEST. The host replies JOIN_ACCEPTED and PLAYER_ID and broadcasts PLAYER_TABLE. The joiner
//     sends PLAYER_INFO every second.
//  6. Start: the host's createNetworkGameWorld sends LIST_REMOVE, GAME_STARTED and START_GAME. Back on its own slot,
//     START_GAME makes the host send every slot ASSIGN_PLAYER_NUMBER and JOIN_CONFIRMED; joiners build their world on
//     receipt. The map and CAddPlayerControls follow as setup controls, then TURN_ACK and TURN_BEGIN as in "Turns".
//
// Turns (the lockstep model of a network game; CWorld.isNetworkGame is set):
//  - CWorld.issueCommand does not run a command: it writes it to the command stream (CGameOutput_Text, one packet
//    per command, sendPacket) and deletes it. The peer-to-peer comm broadcasts the packet to every slot, this
//    player's own slot included, so even the sender's command comes back from the network.
//  - Each period (game hour) CTurnSyncTimer issues one CTurnAckControl (TURN_ACK) carrying the current sync phase.
//  - The peer-to-peer comm's thread hands setup controls (CPacket.isSetupControl) straight to gamePacketQueue and
//    holds every other game packet in its sender's slot (routeGamePacket). Once every in-game slot holds a TURN_ACK,
//    advanceTurnIfAllReady moves each slot's packets up to its TURN_ACK into gamePacketQueue, in slot order, deletes
//    the TURN_ACKs and queues a TURN_BEGIN it builds itself for (phase + 1) % 0x80. With a server comm, the TURN_BEGIN
//    packets come from the game server.
//  - CTurnSyncTimer reads the queued commands (CWorld.receiveNetworkCommand, through CGameInput_Packet) until the sync
//    phase changes: controls run at once, commands are scheduled for the next game hour. The TURN_BEGIN control
//    calls CWorld.beginLockstepTurn, which ignores a phase the world already has, and the next runSchedulerTick
//    advances the scheduler one hour.
// Single player has no comm: there the world starts its own turns (CWorld.markLocalTurnDoneAndBroadcastNext, when
// CTurnSyncTimer's sync interval runs out).
//
// What stops it running: the first throw on the multiplayer path is CreateMutexA (initListCommunication, reached from
// menuScreens.openStartNetWithListServer), not a socket; topLevelCatch then stops the pump, so the click leaves a frozen
// canvas and a console error. Four families of stubs stand in the way:
//  - sockets: the WSOCK32 placeholders in runtime/win32.ts;
//  - byte swaps: the stand-ins of winsock.ts (initStartNetScreen calls one);
//  - synchronisation: CreateMutexA, ReleaseMutex, WaitForSingleObject and CloseHandle in host/kernel32.ts;
//  - threads: crtBeginThread and crtEndThread in crt.ts.
// The three thread bodies (CCListCommunication.runNetworkThread, the two comms' runThreadLoop) cannot simply be started:
// Sleep busy-waits (host/kernel32.ts), so a thread loop on the main thread hangs the page and no WebSocket event can
// arrive during it.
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
    /** Start the network thread (host 0 = local host): 0, or an error code 1, 2, 3, 5 or 6. */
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
    /** Average round-trip time of the player (the server comm: of the server); on the peer-to-peer comm, 0 when it has no slot for the id. */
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
      return;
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

