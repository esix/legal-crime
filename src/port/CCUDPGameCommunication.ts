// The peer-to-peer comm: the UDP implementation of CGameCommunication for network play without a game server (see
// the network map in CGameCommunication.ts). A socket, a network thread (runThreadLoop: it sends, resends, receives,
// advances the lockstep turn and drops silent players) and a mutex guarding the
// packet queues and the list of CNetPlayerSlot peers. Every player, the host (player 1) included, talks to every
// other one; the slot list also holds a slot for this player itself.
// Datagrams are [dword sequence][byte player id][dword ack number][payload] in host byte order; the server comm
// (CCUDPGameServerComm) byte-swaps the two dwords, so the two transports cannot talk to each other.
// SOCKADDR_IN values are struct objects (+0x0 family, +0x2 port, +0x4 addr, +0x8 zero[8]); one passed by value is
// passed as pack16(family, port), addr and the two sin_zero dwords. A HOSTENT has h_length (int16) and h_addr_list
// (Array of buffers). Out-params are refs from mem.ts.
// Original: vtable 0x48dee4, size 0x2c8.
// <imports>
import { G } from "../runtime/globals.ts";
import { int16, int8, localRef, pack16, rd32, setLo16, uint8, wr32 } from "../runtime/mem.ts";
import {
    CloseHandle, CreateMutexA, GetLastError, ReleaseMutex, Sleep, WSACleanup, WaitForSingleObject, bind, closesocket,
    gethostbyname, gethostname, htons, inet_addr, ntohs, recvfrom, sendto
} from "../runtime/win32.ts";
import {
    CList, LINK_CONTROL_MSG, CGameCommunication, CNetPlayerSlot, CONTROL_MSG, CPacket, CPacketAck, setClass, SockAddrIn
} from "./classes.ts";
import { cString, crtBeginThread, crtEndThread, crtOperatorDelete, memmove } from "./crt.ts";
import { readTickCount } from "./gameTime.ts";
import { LIST_INSERT } from "./ids.ts";
import {
    AF_INET, clearSockAddr, copySockAddr, lookupLocalHost, NET_PORT, setSinAddr, setSocketNonBlocking, startUdpSocket
} from "./sockets.ts";
import { appendErrorLog } from "./textLog.ts";
import type { GameCommunication } from "./classes.ts";
import type { HostEnt } from "./sockets.ts";
// </imports>

// Timings, in ms.
const PING_INTERVAL_MS = 1000;            // while pings are enabled and there is more than one slot
const DROP_SILENCE_MS = 60000;            // a connected slot silent this long is dropped
const STATS_PERIOD_MS = 300000;           // the traffic statistics restart after this
const LOOP_SLEEP_MS = 10;                 // the network thread's pause between rounds
const MUTEX_WAIT_MS = 2500;
const STOP_WAIT_MS = 5000;
// The constructor's tuning (netSession sets its own): keep-alive interval and resend timeouts by resend count.
const DEFAULT_KEEPALIVE_MS = 1500;
const DEFAULT_RETRY0_MS = 99;
const DEFAULT_RETRY_MS = 2000;

/**
 * Whether this player's turn is past the drop turn, modulo 0x80 (the case handlePlayerDroppedNotice relays a dropped
 * player's archived turn packets in): 0 follows 0x7f, and 0x7f does not follow 0.
 */
function isPastDropTurn(curTurn: number, dropTurn: number): boolean {
    if (dropTurn === 0x7f && curTurn === 0) {
        return true;
    }
    if (curTurn <= dropTurn) {
        return false;
    }
    return dropTurn !== 0 || curTurn !== 0x7f;
}

// Original: sub_4584a0 at 0x4584a0
/** Network thread entry: runs the communication object's loop, then ends the thread. */
export function runUdpCommNetworkThread(comm: CCUDPGameCommunication) {
    comm.runThreadLoop();
    crtEndThread();
    // unreachable after _endthread
    return;
}

// vtable 0x48dee4
export class CCUDPGameCommunication extends CGameCommunication implements GameCommunication {
    socket = 0;                                         // +0x04 SOCKET, -1 when closed
    hostName = "";                                      // +0x08 int8[256]
    port = 0;                                           // +0x108
    mutex = 0;                                          // +0x10c mutex HANDLE, 0 when none
    threadHandle = 0;                                   // +0x110 thread handle from _beginthread, -1 on failure
    keepAliveInterval = 0;                              // +0x114
    retryTimeouts = new Int32Array(3);                  // +0x118 int32[3]
    sendWindow = 0;                                     // +0x124
    statsStartTick = 0;                                 // +0x128
    bytesReceived = 0;                                  // +0x12c
    bytesSent = 0;                                      // +0x130
    packetsSent = 0;                                    // +0x134
    packetsReceived = 0;                                // +0x138
    resendCount = 0;                                    // +0x13c
    turnCount = 0;                                      // +0x140
    maxTurnElapsed = 0;                                 // +0x144
    creationTick = 0;                                   // +0x148
    unusedStat14c = 0;                                  // +0x14c
    statsState = 0;                                     // +0x150
    keepAlivesSent = 0;                                 // +0x154
    unusedPacketList: CList<CPacket> = new CList();     // +0x158 CList, only constructed and drained
    gamePacketQueue: CList<CPacketAck> = new CList();   // +0x168 CList
    messagePacketQueue: CList<CPacket> = new CList();   // +0x178 CList, of CPacketAck and CPacket
    playerSlots: CList<CNetPlayerSlot> = new CList();   // +0x188 CList
    nextPlayerId = 0;                                   // +0x198
    playerTableParam = 0;                               // +0x19c
    isThreadRunning = 0;                                // +0x1a0
    localPlayerId = 0;                                  // +0x2a8 int8
    turnSequence = 0;                                   // +0x2a9 int8
    localAddress = new SockAddrIn();                    // +0x2ac SOCKADDR_IN
    maxPlayers = 0;                                     // +0x2bc int16
    isPingEnabled = 0;                                  // +0x2c0
    lastPingTick = 0;                                   // +0x2c4
    // Original: sub_458200 at 0x458200
    /** Constructor (CCUDPGameCommunication). */
    initCUDPGameCommunication(): this {
        this.initGameCommunication();
        this.unusedPacketList.initList();
        this.gamePacketQueue.initList();
        this.messagePacketQueue.initList();
        this.playerSlots.initList();
        setClass(this, CCUDPGameCommunication);
        this.socket = -1;
        this.hostName = "";
        this.port = 0;
        this.mutex = 0;
        // CreateMutexA(NULL, FALSE, NULL)
        this.mutex = CreateMutexA(0, 0, 0);              // HANDLE: host object
        this.isThreadRunning = 0;
        this.localPlayerId = 0;
        this.nextPlayerId = 2;
        this.threadHandle = 0;
        this.turnSequence = 0x7f;
        this.keepAliveInterval = DEFAULT_KEEPALIVE_MS;
        this.retryTimeouts[0] = DEFAULT_RETRY0_MS;
        this.retryTimeouts[1] = DEFAULT_RETRY_MS;
        this.retryTimeouts[2] = DEFAULT_RETRY_MS;
        this.sendWindow = 2;
        this.statsStartTick = readTickCount() | 0;
        this.bytesReceived = 0;
        this.bytesSent = 0;
        this.packetsSent = 0;
        this.packetsReceived = 0;
        this.resendCount = 0;
        this.turnCount = 0;
        this.maxTurnElapsed = 0;
        this.creationTick = readTickCount() | 0;
        this.unusedStat14c = 0;
        this.statsState = 0;
        this.keepAlivesSent = 0;
        this.maxPlayers = 2;
        this.isPingEnabled = 1;
        this.lastPingTick = -PING_INTERVAL_MS;              // so the first ping is due at once
        G.udpGameComm = this;
        // Original bug: playerTableParam is never written in the original (operator new does not zero memory, so the
        // original reads heap garbage there); it stays at its initial 0.
        return this;
    }

    // Original: sub_45b3a0 at 0x45b3a0
    /** Deleting destructor (CCUDPGameCommunication). */
    destroy(flags: number) {
        this.destructCUDPGameCommunication();
        if ((flags & 1) !== 0) {
            crtOperatorDelete(this);
        }
        return this;
    }

    // Original: sub_458364 at 0x458364
    /**
     * Destructor (CCUDPGameCommunication): does not free the object.
     *
     * Stops the thread, deletes the items of the three packet lists, closes the socket and the mutex, destroys the
     * four CLists and runs the base destructor.
     */
    destructCUDPGameCommunication(): void {
        setClass(this, CCUDPGameCommunication);
        CCUDPGameCommunication.prototype.stop.call(this);
        // ---- unusedPacketList
        // (the original drains the list with an inline loop: the calls of CList.deleteAllItems)
        this.unusedPacketList.deleteAllItems();
        // ---- gamePacketQueue
        this.gamePacketQueue.deleteAllItems();
        // ---- messagePacketQueue
        this.messagePacketQueue.deleteAllItems();
        const sock = this.socket;
        if ((sock | 0) !== -1) {
            closesocket(sock);
            this.socket = -1;
        }
        const mutex = this.mutex;
        if (mutex !== 0) {
            CloseHandle(mutex);
            this.mutex = 0;
        }
        this.playerSlots.destroyList();
        this.messagePacketQueue.destroyList();
        this.gamePacketQueue.destroyList();
        this.unusedPacketList.destroyList();
        this.destructGameCommunication();
    }

    // Original: sub_4584b2 at 0x4584b2
    /**
     * WSAStartup(1.1), creates the UDP socket, stores the local host address into localAddress, binds the socket to
     * the first free local port in [NET_PORT.GAME, NET_PORT.GAME + 1) and stores that port in localAddress.
     *
     * Returns 0 on success (or when the socket already exists), 1/2/3 at the failure points.
     */
    openSocket() {
        // WSADATA (0x190 bytes), a raw buffer.
        const wsaData = new Uint8Array(0x190);
        const addrBytes = new Uint8Array(4);                   // written once, never read
        const bindAddr = new SockAddrIn();
        if ((this.socket | 0) !== -1) {
            return 0;
        }
        const status = startUdpSocket(this, wsaData);
        if (status !== 0) {
            return status;
        }
        const hostEnt = lookupLocalHost();
        if (hostEnt !== 0) {
            let rc: number;
            this.localAddress.sinFamily = AF_INET;
            // copy h_addr_list[0] into sin_addr
            setSinAddr(this.localAddress, hostEnt.h_addr_list[0], int16(hostEnt.h_length));
            bindAddr.sinFamily = AF_INET;
            bindAddr.sinAddr = 0;
            // Divergence: sin_zero is never written in the original (stack garbage); it stays at its initial 0.
            memmove(addrBytes, hostEnt.h_addr_list[0], 4);
            let bound = false;
            let portNo: number = NET_PORT.GAME;
            do {
                bindAddr.sinPort = htons(portNo) & 0xffff;
                rc = bind(this.socket, bindAddr, 0x10);
                if (rc === 0) {
                    bound = true;
                }
                portNo = setLo16(portNo, portNo + 1);
                if (bound) break;
            } while ((portNo & 0xffff) < NET_PORT.GAME + 1);
            if (bound) {
                // ntohs
                rc = ntohs(bindAddr.sinPort);
                if ((rc & 0xffff) > NET_PORT.GAME) {
                    rc = ntohs(bindAddr.sinPort) & 0xffff;
                    // "Default port is not selected!"
                    appendErrorLog("Default port is not selected!", rc);
                }
                const boundPort = bindAddr.sinPort;
                this.localAddress.sinPort = boundPort & 0xffff;
                return 0;
            }
        }
        closesocket(this.socket);
        WSACleanup();
        return 3;
    }

    // Original: sub_4586a8 at 0x4586a8
    /**
     * Starts the session: the host's player slot, then the network thread.
     *
     * hostName 0 means this machine hosts the game. Builds the host address (the local host address when hosting,
     * else inet_addr(hostName)), creates the player slot for the host (id 1) and queues its first packet, makes
     * the socket non-blocking and starts the network thread. Returns 0 on success, 1, 2, 3, 5 or 6 at the failure
     * points.
     */
    start(hostName: string | 0, port: number) {
        const hostAddr = new SockAddrIn();
        const hostNameBuf = new Uint8Array(0x100);
        if (hostName !== 0) {
            this.hostName = cString(hostName);
        }
        this.port = port | 0;
        clearSockAddr(hostAddr);
        hostAddr.sinFamily = AF_INET;
        hostAddr.sinPort = htons(this.port) & 0xffff;
        // gethostname's status and gethostbyname's HOSTENT or 0, or inet_addr's address, then a status and the thread
        // handle. (number includes that 0, so the test for 0 does not narrow result to HostEnt: hence the casts below.)
        let result: number | HostEnt;
        if (hostName === 0) {
            result = gethostname(hostNameBuf, 0xff);
            if ((result | 0) === -1) {
                return 1;
            }
            result = gethostbyname(hostNameBuf);
            if (result === 0) {
                return 2;
            }
            // copy h_addr_list[0] into sin_addr
            setSinAddr(hostAddr, (result as HostEnt).h_addr_list[0], int16((result as HostEnt).h_length));
        } else {
            result = inet_addr(this.hostName);
            hostAddr.sinAddr = result >>> 0;
        }
        if ((hostAddr.sinAddr | 0) === -1) {
            return 3;
        }
        if (hostName === 0) {
            this.localPlayerId = 1;
            let hostSlot = new CNetPlayerSlot().initNetPlayerSlot(1, pack16(hostAddr.sinFamily, hostAddr.sinPort), hostAddr.sinAddr | 0,
                rd32(hostAddr.sinZero, 0), rd32(hostAddr.sinZero, 4), 1);
            this.playerSlots.insertItem(LIST_INSERT.BACK, hostSlot);
            let idPkt = new CPacketAck().initPacketAck();
            idPkt.writePlayerIdMessage(1);
            hostSlot.sendPacket(idPkt);
        } else {
            let hostSlot = new CNetPlayerSlot().initNetPlayerSlotFromHost(1, hostName, port, 0);
            this.playerSlots.insertItem(LIST_INSERT.BACK, hostSlot);
            let joinPkt = new CPacketAck().initPacketAck();
            joinPkt.buildJoinRequest();
            hostSlot.sendPacket(joinPkt);
        }
        result = setSocketNonBlocking(this.socket);
        if ((result | 0) === -1) {
            return 5;
        }
        // thread procedure: runUdpCommNetworkThread
        result = crtBeginThread(runUdpCommNetworkThread, 0, this);
        this.threadHandle = result;
        if ((result | 0) === -1) {
            closesocket(this.socket);
            WSACleanup();
            this.socket = -1;
            return 6;
        }
        return 0;
    }

    // Original: sub_458900 at 0x458900
    /**
     * Under the mutex, takes the first item of gamePacketQueue, copies its payload into a new CPacket and deletes
     * the item.
     *
     * Returns the packet, or 0. (The original stores the packet through a pointer and returns 1.)
     */
    receiveGamePacket(): CPacket | 0 {
        const locked = this.lock();
        if (!locked) {
            return 0;
        }
        const queue = this.gamePacketQueue;
        const queued = queue.moveFirst();
        if (queued === 0) {
            this.unlock();
            return 0;
        }
        const packet = new CPacket().initPacket();
        const len = queued.getPayloadLength();
        const data = queued.getPayloadBuffer();
        packet.setPayloadBytes(data, len);
        queue.removeCurrent();
        queued.destroy(1);
        this.unlock();
        return packet;
    }

    // Original: sub_4589b0 at 0x4589b0
    /** Same as receiveGamePacket for messagePacketQueue. */
    receiveMessagePacket(): CPacket | 0 {
        const locked = this.lock();
        if (!locked) {
            return 0;
        }
        const queue = this.messagePacketQueue;
        const queued = queue.moveFirst();
        if (queued === 0) {
            this.unlock();
            return 0;
        }
        const packet = new CPacket().initPacket();
        const len = queued.getPayloadLength();
        const data = queued.getPayloadBuffer();
        packet.setPayloadBytes(data, len);
        queue.removeCurrent();
        queued.destroy(1);
        this.unlock();
        return packet;
    }

    // Original: sub_458b83 at 0x458b83
    /** Spins until the mutex is taken, then takes every player slot with this id out of the game. */
    deactivatePlayer(playerId: number) {
        let result;
        do {
            result = this.lock();
        } while (result === 0);
        const slots = this.playerSlots;
        let slot = slots.moveFirst();
        if (slot !== 0) {
            const id = int16(playerId);
            do {
                result = slot.getPlayerId();
                result = result & 0xff;
                if (result === id) {
                    slot.setInGame(0);
                }
                slot = slots.moveNext();
            } while (slot !== 0);
        }
        this.unlock();
    }

    // Original: sub_458bf2 at 0x458bf2
    /** Returns player slot whose SOCKADDR_IN address/port match, else 0. */
    findSlotByAddress(address: SockAddrIn) {
        const slots = this.playerSlots;
        let slot = slots.moveFirst();
        if (slot === 0) {
            return 0;
        }
        while (slot !== 0) {
            const slotAddr = slot.getAddress();
            if ((address.sinAddr >>> 0) === (slotAddr.sinAddr >>> 0) && address.sinPort === slotAddr.sinPort) {
                return slot;
            }
            slot = slots.moveNext();
        }
        return 0;
    }

    // Original: sub_458c70 at 0x458c70
    /**
     * Returns player slot with the given id byte, else 0.
     *
     * Only the low byte of the id is compared.
     */
    findSlotById(playerId: number) {
        const slots = this.playerSlots;
        let slot = slots.moveFirst();
        if (slot === 0) {
            return 0;
        }
        while (slot !== 0) {
            const id = slot.getPlayerId();
            if (id === (playerId & 0xff)) {
                return slot;
            }
            slot = slots.moveNext();
        }
        return 0;
    }

    // Original: sub_458cc8 at 0x458cc8
    /** Returns the embedded player-slot CList. */
    getSlotList() {
        return this.playerSlots;
    }

    // Original: sub_4595d0 at 0x4595d0
    /**
     * The loop of the network thread.
     *
     * Sets isThreadRunning and loops while it is set: under the mutex it sends the periodic ping (every
     * PING_INTERVAL_MS when enabled and there is more than one slot), dispatches received datagrams, drains every
     * slot's received and outgoing packets, resends unacknowledged packets, sends keep-alives, advances the turn, drops
     * slots silent for DROP_SILENCE_MS and posts their drop notices; then Sleep(LOOP_SLEEP_MS).
     */
    runThreadLoop(): void {
        this.isThreadRunning = 1;
        const srcAddr = new SockAddrIn();
        const addrOut = new SockAddrIn();
        do {
            if (this.lock()) {
                this.runRound(srcAddr, addrOut);
                this.unlock();
            }
            Sleep(LOOP_SLEEP_MS);
        } while (this.isThreadRunning !== 0);
    }

    /**
     * Runs one round of the network thread, with the mutex held.
     *
     * srcAddr and addrOut are the thread's two scratch addresses.
     *
     * Split from: CCUDPGameCommunication.runThreadLoop (sub_4595d0).
     */
    private runRound(srcAddr: SockAddrIn, addrOut: SockAddrIn): void {
        this.sendPingIfDue();
        this.receivePendingDatagrams(srcAddr, addrOut);
        this.dispatchReceivedPackets();
        this.flushOutgoingPackets();
        const activeCount = this.resendAndKeepAlive();
        this.advanceTurnIfAllReady();
        this.applyDropRule(activeCount);
        if ((readTickCount() | 0) > ((this.statsStartTick + STATS_PERIOD_MS) | 0)) {
            this.resetStats();
        }
    }

    /**
     * Records the ping time in every slot and broadcasts a ping every PING_INTERVAL_MS, when enabled and there is more
     * than one slot.
     *
     * Split from: CCUDPGameCommunication.runThreadLoop (sub_4595d0), by way of runRound.
     */
    private sendPingIfDue(): void {
        if (this.isPingEnabled !== 0 && int16(this.playerSlots.getCount()) > 1 &&
            (readTickCount() | 0) > ((this.lastPingTick + PING_INTERVAL_MS) | 0)) {
            const pingPkt = new CPacketAck().initPacketAck();
            this.lastPingTick = readTickCount() | 0;
            let slot = this.playerSlots.moveFirst();
            if (slot !== 0) {
                const slots = this.playerSlots;
                do {
                    slot.recordPingSent(this.lastPingTick);
                    slot = slots.moveNext();
                } while (slot !== 0);
            }
            pingPkt.buildPingRequest(uint8(this.localPlayerId), this.lastPingTick);
            this.broadcastPacket(pingPkt);
        }
    }

    /**
     * Drains the socket.
     *
     * A datagram from a connected slot goes to that slot's received packets; one from an unknown address is dispatched
     * if it is a link JOIN_REQUEST; every other one is deleted.
     *
     * Split from: CCUDPGameCommunication.runThreadLoop (sub_4595d0), by way of runRound.
     */
    private receivePendingDatagrams(srcAddr: SockAddrIn, addrOut: SockAddrIn): void {
        let packet: CPacketAck | 0;
        while ((packet = this.receiveDatagram()) !== 0) {
            const fromAddr = packet.copyAddressTo(addrOut);
            copySockAddr(srcAddr, fromAddr);
            const slot = this.findSlotByAddress(srcAddr);
            if (slot === 0) {
                if (packet.isLinkControlMessage() && packet.parseControlType() === LINK_CONTROL_MSG.JOIN_REQUEST) {
                    this.dispatchControlPacket(packet);
                } else {
                    packet.destroy(1);
                }
            } else if (slot.isConnected() !== 0) {
                slot.receivePacket(packet);
            } else {
                packet.destroy(1);
            }
        }
    }

    /**
     * Takes one received packet per slot per pass, until a pass finds none: link control (dispatchControlPacket), text
     * control (routeMessagePacket) or a game packet (routeGamePacket).
     *
     * Original quirk: the dispatchers move this walk's cursor (playerSlots has one cursor, see CList). For
     * JOIN_REQUEST, JOIN_ACCEPTED, PLAYER_TABLE, PLAYER_DROPPED, RELAY, a NOTICE and the host's START_GAME, a search
     * (findSlotById, findSlotByAddress) leaves it on the slot it found or on the tail, and a broadcast, a new slot or a
     * full walk leaves it on the tail. The pass then goes on after that slot (skipping or revisiting slots), or ends.
     * Passes repeat while a packet was taken, so every packet is still dispatched; only the order across slots changes.
     *
     * Split from: CCUDPGameCommunication.runThreadLoop (sub_4595d0), by way of runRound.
     */
    private dispatchReceivedPackets(): void {
        const slots = this.playerSlots;
        let anyReceived = false;                               // an int16 flag in the original
        do {
            anyReceived = false;
            for (let slot = this.playerSlots.moveFirst(); slot !== 0; slot = slots.moveNext()) {
                const packet = slot.popReceivedPacket();
                if (packet !== 0) {
                    anyReceived = true;
                    if (packet.isLinkControlMessage()) {
                        this.dispatchControlPacket(packet);
                    } else if (packet.isTextControlMessage()) {
                        this.routeMessagePacket(packet);
                    } else {
                        this.routeGamePacket(slot, packet);
                    }
                }
            }
        } while (anyReceived);
    }

    /**
     * Sends one outgoing packet per slot per pass, until a pass finds none or a send fails.
     *
     * Split from: CCUDPGameCommunication.runThreadLoop (sub_4595d0), by way of runRound.
     */
    private flushOutgoingPackets(): void {
        const slots = this.playerSlots;
        let anySent = false;                                   // an int16 flag in the original
        do {
            anySent = false;
            let slot = this.playerSlots.moveFirst();
            while (slot !== 0) {
                const packet = slot.peekOutgoingPacket();
                if (packet !== 0) {
                    anySent = true;
                    if (!this.transmitPacketToSlot(packet, slot)) {
                        anySent = false;
                        break;
                    }
                    slot.markHeadSent();
                }
                slot = slots.moveNext();
            }
        } while (anySent);
    }

    /**
     * Resends each slot's overdue packets, and sends it a keep-alive when nothing was sent to it for keepAliveInterval.
     *
     * Returns the number of connected in-game slots (the drop rule's activeCount).
     *
     * Split from: CCUDPGameCommunication.runThreadLoop (sub_4595d0), by way of runRound.
     */
    private resendAndKeepAlive(): number {
        let activeCount = 0;                                     // int16 count
        for (let slot = this.playerSlots.moveFirst(); slot !== 0; slot = this.playerSlots.moveNext()) {
            if (slot.isConnected() !== 0 && slot.isInGame() !== 0) {
                activeCount = int16(activeCount + 1);
            }
            let packet = slot.findPacketToResend(this);
            while (packet !== 0) {
                packet.setAckNumber(slot.getAckSequence());
                packet.incrementResendCount();
                if (slot.getPlayerId() !== uint8(this.localPlayerId)) {
                    this.resendCount = (this.resendCount + 1) | 0;
                }
                if (this.transmitPacketToSlot(packet, slot)) {
                    slot.touchSendTime();
                }
                packet = slot.findPacketToResend(this);
            }
            const now = readTickCount();
            const keepAliveDue = (slot.getLastSendTime() + this.keepAliveInterval) | 0;
            if ((now | 0) > keepAliveDue) {
                const keepAlive = new CPacketAck().initPacketAck();
                const ackSeq = slot.getAckSequence();
                // localPlayerId is used as a byte
                keepAlive.setHeader(0, this.localPlayerId, ackSeq);
                if (slot.getPlayerId() !== uint8(this.localPlayerId)) {
                    this.keepAlivesSent = (this.keepAlivesSent + 1) | 0;
                }
                if (this.transmitPacketToSlot(keepAlive, slot)) {
                    slot.touchSendTime();
                }
                keepAlive.destroy(1);
            }
        }
        return activeCount;
    }

    /**
     * Applies the drop rule.
     *
     * A connected slot silent for DROP_SILENCE_MS is disconnected here (dropPlayer broadcasts a PLAYER_DROPPED notice
     * if this player's own slot is in the game). A disconnected slot is removed, and a DROP_PLAYER message queued for
     * the game, only once it holds at least activeCount - 1 drop notices (activeCount: the connected in-game slots) and
     * its drop turn is the current turn.
     * Original quirk: dropPlayer moves this walk's cursor (playerSlots has one cursor, see CList): its findSlotById
     * leaves it on this player's own slot (on the tail when there is none), and its broadcast, when that slot is in the
     * game, on the tail. The walk then goes on after the own slot (skipping or revisiting slots), or stops; the next
     * call starts from the first slot again.
     *
     * Split from: CCUDPGameCommunication.runThreadLoop (sub_4595d0), by way of runRound.
     */
    private applyDropRule(activeCount: number): void {
        let slot = this.playerSlots.moveFirst();
        if (slot !== 0) {
            const dropQuorum = activeCount - 1;
            const slots = this.playerSlots;
            do {
                if (slot.isConnected() !== 0) {
                    const now = readTickCount();
                    const silenceLimit = (slot.getLastReceiveTime() + DROP_SILENCE_MS) | 0;
                    if ((now | 0) > silenceLimit) {
                        slot.setDropTurn(this.turnSequence);
                        this.dropPlayer(slot, 0);
                        slot = slots.moveNext();
                        continue;
                    }
                }
                if (slot.isConnected() !== 0 || int16(slot.getDropNoticeCount()) < dropQuorum ||
                    (slot.getDropTurn() | 0) !== int8(this.turnSequence)) {
                    slot = slots.moveNext();
                } else {
                    const dropNotice = new CPacket().initPacket();
                    const dropReason = slot.getDropReason();
                    const playerId = slot.getPlayerId() & 0xff;
                    dropNotice.writeDropPlayerMessage(playerId, dropReason);
                    this.messagePacketQueue.insertItem(LIST_INSERT.BACK, dropNotice);
                    slots.removeCurrent();
                    slot.destroy(1);
                    slot = slots.moveFirst();
                }
            } while (slot !== 0);
        }
    }

    // Original: sub_459bb0 at 0x459bb0
    /**
     * Disconnects the slot, broadcasts a drop notice, discards its pending turn packets.
     *
     * The slot is marked disconnected with the drop reason; the drop notice (slot id, turn sequence, reason) goes out
     * only if this player's own slot is in the game. Returns 0.
     */
    dropPlayer(slot: CNetPlayerSlot, reason: number) {
        slot.setConnected(0);
        slot.setDropReason(reason);
        const localSlot = this.findSlotById(this.localPlayerId);
        if (localSlot !== 0 && localSlot.isInGame() !== 0) {
            const notice = new CPacketAck().initPacketAck();
            const playerId = slot.getPlayerId();
            notice.buildPlayerDroppedNotice(playerId, this.turnSequence, reason);
            this.broadcastPacket(notice);
        }
        let turnPacket = slot.popTurnPacket();
        while (turnPacket !== 0) {
            turnPacket.destroy(1);
            turnPacket = slot.popTurnPacket();
        }
        return 0;
    }

    // Original: sub_459dc0 at 0x459dc0
    /**
     * If the thread loop runs, clears the flag and waits up to STOP_WAIT_MS for the thread; on WAIT_FAILED logs
     * "CCUDPGameCommunication::Stop wait failed" with GetLastError.
     */
    stop() {
        if (this.isThreadRunning !== 0) {
            this.isThreadRunning = 0;
            const waitResult = WaitForSingleObject(this.threadHandle, STOP_WAIT_MS);
            if ((waitResult | 0) === -1) {
                appendErrorLog("CCUDPGameCommunication::Stop wait failed", GetLastError());
            }
        }
        return;
    }

    // Original: sub_459e06 at 0x459e06
    /**
     * Under the mutex, wraps the packet in a new CPacketAck and broadcasts it.
     *
     * Returns 1, or 0 if the lock failed.
     */
    sendPacket(packet: CPacket): 0 | 1 {
        if (!this.lock()) {
            return 0;
        }
        let copy = new CPacketAck().initPacketAck();
        copy.assignPayloadFrom(packet);
        this.broadcastPacket(copy);
        this.unlock();
        return 1;
    }

    // Original: sub_459e60 at 0x459e60
    /** Stores ms into retryTimeouts when the int16 index is < 3. */
    setRetryTimeout(index: number, ms: number) {
        const idx = int16(index);
        if (idx < 3) {
            // Original bug: a negative index writes before the array in the original; the typed array ignores it.
            this.retryTimeouts[idx] = ms | 0;
        }
    }

    // Original: sub_459e87 at 0x459e87
    /**
     * Returns resend timeout for retry index, clamped to entry 2.
     *
     * The index is compared as int16.
     */
    getRetryTimeout(index: number) {
        const idx = int16(index);
        if (idx < 2) {
            // Original bug: a negative index reads before the array in the original; the typed array yields no element.
            return this.retryTimeouts[idx];
        }
        return this.retryTimeouts[2];
    }

    // Original: sub_459ec0 at 0x459ec0
    /** Resets traffic statistics and start time; state 1 becomes 2. */
    resetStats() {
        this.statsStartTick = readTickCount() | 0;
        this.bytesReceived = 0;
        this.bytesSent = 0;
        this.packetsSent = 0;
        this.packetsReceived = 0;
        this.resendCount = 0;
        this.turnCount = 0;
        this.maxTurnElapsed = 0;
        this.unusedStat14c = 0;
        this.keepAlivesSent = 0;
        if (this.statsState === 1) {
            this.statsState = 2;
        }
    }

    // Original: sub_459f20 at 0x459f20
    setKeepAliveInterval(ms: number) {
        this.keepAliveInterval = ms | 0;
    }

    // Original: sub_459f40 at 0x459f40
    setSendWindow(count: number) {
        this.sendWindow = count | 0;
    }

    // Original: sub_459f60 at 0x459f60
    /** Returns max unacknowledged packets in flight. */
    getSendWindow() {
        return this.sendWindow;
    }

    // Original: sub_459fa0 at 0x459fa0
    /** Stored under the mutex; not stored if the lock failed. */
    setMaxPlayers(count: number) {
        if (this.lock()) {
            this.maxPlayers = int16(count);
            this.unlock();
        }
    }

    // Original: sub_459fc8 at 0x459fc8
    /** Returns the slot's average round-trip time, or 0 if there is no such slot. */
    getPlayerPing(playerId: number) {
        const slot = this.findSlotById(playerId);
        if (slot === 0) {
            return 0;
        }
        return slot.getAverageRoundTrip();
    }

    // Original: sub_458a60 at 0x458a60
    /**
     * Receives one datagram (recvfrom) as a new CPacketAck, updating the receive stats; returns it, or 0.
     *
     * Receives up to 0x10a bytes. Datagram header: dword [0..3], sender id byte [4], dword [5..8], in host byte order
     * (unlike the server comm's); payload from byte 9. Datagrams from other players add (length + 0x14) to
     * bytesReceived and count in packetsReceived. (The original stores the packet through a pointer and returns 1.)
     */
    receiveDatagram(): CPacketAck | 0 {
        const fromLenRef = localRef(0x10);
        const fromAddr = new SockAddrIn();
        const recvBuf = new Uint8Array(0x10a);
        let result = recvfrom(this.socket, recvBuf, 0x10a, 0, fromAddr, fromLenRef);
        const recvLen = result | 0;
        if (recvLen <= 0) {
            return 0;
        }
        const packet = new CPacketAck().initPacketAckFromAddr(pack16(fromAddr.sinFamily, fromAddr.sinPort), fromAddr.sinAddr | 0,
            rd32(fromAddr.sinZero, 0), rd32(fromAddr.sinZero, 4));
        const senderId = recvBuf[4];
        packet.setHeader(rd32(recvBuf, 0), senderId, rd32(recvBuf, 5));
        if (recvLen > 9) {
            packet.setPayloadBytes(recvBuf.subarray(9), (recvLen - 9) | 0);
        }
        const localId = this.localPlayerId;
        if ((localId & 0xff) !== senderId) {
            this.bytesReceived = (this.bytesReceived + ((recvLen + 0x14) | 0)) | 0;
            this.packetsReceived = (this.packetsReceived + 1) | 0;
        }
        return packet;
    }

    // Original: sub_458b36 at 0x458b36
    /** Releases the comm mutex. */
    unlock() {
        ReleaseMutex(this.mutex);
    }

    // Original: sub_458b50 at 0x458b50
    /** Waits up to 2500 ms for the comm mutex; returns 1 if acquired, else 0. */
    lock(): 0 | 1 {
        let result = this.mutex;
        if (result !== 0) {
            result = WaitForSingleObject(result, MUTEX_WAIT_MS);
            if (result === 0) {
                return 1;
            }
        }
        return 0;
    }

    // Original: sub_458ce0 at 0x458ce0
    /**
     * Dispatches the link control types (join, accept, player table, drops, relays); deletes the packet.
     *
     * Other types only delete the packet. By type:
     *   JOIN_REQUEST: unknown sender → new player slot (or a GAME_FULL reply when maxPlayers slots exist);
     *   JOIN_ACCEPTED: own id; PLAYER_TABLE; GAME_FULL: a GAME_FULL message queued in messagePacketQueue;
     *   PLAYER_DROPPED: a drop notice; RELAY: a relayed turn packet of a dropped player.
     * (The original switches through a jump table on type - JOIN_REQUEST; parseControlType returns an int32, so a
     * switch on the type takes the same case.)
     */
    dispatchControlPacket(packet: CPacketAck): void {
        switch (packet.parseControlType()) {
            case LINK_CONTROL_MSG.JOIN_REQUEST:
                this.admitJoiningPlayer(packet);
                break;
            case LINK_CONTROL_MSG.JOIN_ACCEPTED:
                this.addOwnSlotOnJoinAccepted(packet);
                break;
            case LINK_CONTROL_MSG.PLAYER_TABLE:
                packet.applyPlayerTable(this, this.localPlayerId);
                break;
            case LINK_CONTROL_MSG.GAME_FULL: {
                const message = new CPacket().initPacket();
                message.writeGameFullMessage();
                this.messagePacketQueue.insertItem(LIST_INSERT.BACK, message);
                break;
            }
            case LINK_CONTROL_MSG.PLAYER_DROPPED:
                this.handlePlayerDroppedNotice(packet);
                break;
            case LINK_CONTROL_MSG.RELAY:
                this.queueRelayedTurnPacket(packet);
                break;
        }
        packet.destroy(1);
    }

    /**
     * Sends the host's answer to a link JOIN_REQUEST (step 5 of the session order in CGameCommunication.ts).
     *
     * An unknown sender gets a new player slot with the next player id, JOIN_ACCEPTED and PLAYER_ID, and every slot the
     * new PLAYER_TABLE; with maxPlayers slots, the sender gets a GAME_FULL reply instead.
     *
     * Split from: CCUDPGameCommunication.dispatchControlPacket (sub_458ce0).
     */
    private admitJoiningPlayer(packet: CPacketAck): void {
        const senderAddr = new SockAddrIn();
        const sender = packet.copyAddressTo(senderAddr);
        if (this.findSlotByAddress(sender) !== 0) return;         // a known player: nothing to do
        const slots = this.playerSlots;
        if (int16(slots.getCount()) >= int16(this.maxPlayers)) {
            // ---- game full
            const fullReply = new CPacketAck().initPacketAck();
            fullReply.buildGameFullReply();
            this.sendUnsequencedReply(fullReply, packet);
            fullReply.destroy(1);
            return;
        }
        const slotMemory = new CNetPlayerSlot();
        const localId = this.localPlayerId;
        const peerAddr = new SockAddrIn();
        const addr = packet.copyAddressTo(peerAddr);
        // the SOCKADDR_IN by value (4 dwords)
        const newSlot = slotMemory.initNetPlayerSlot(this.nextPlayerId, pack16(addr.sinFamily, addr.sinPort),
            addr.sinAddr | 0, rd32(addr.sinZero, 0), rd32(addr.sinZero, 4), localId);
        slots.insertItem(LIST_INSERT.BACK, newSlot);
        let acceptPkt = new CPacketAck().initPacketAck();
        acceptPkt.buildJoinAccepted(this.nextPlayerId);
        newSlot.sendPacket(acceptPkt);
        let idPkt = new CPacketAck().initPacketAck();
        idPkt.writePlayerIdMessage(this.nextPlayerId);
        newSlot.sendPacket(idPkt);
        this.nextPlayerId = (this.nextPlayerId + 1) | 0;
        let tablePkt = new CPacketAck().initPacketAck();
        // Original bug: playerTableParam is never written in the original (uninitialised heap); it is 0 here.
        tablePkt.buildPlayerTable(this.playerTableParam, slots);
        this.broadcastPacket(tablePkt);
        newSlot.setAckSequence(packet.getSequence());
    }

    /**
     * Handles JOIN_ACCEPTED on the joiner's side: the new id goes to the first slot (the link to the host, as its
     * sender id), to a new slot for this player itself and to localPlayerId.
     *
     * Split from: CCUDPGameCommunication.dispatchControlPacket (sub_458ce0).
     */
    private addOwnSlotOnJoinAccepted(packet: CPacketAck): void {
        const playerId = packet.readControlPlayerId();
        const slots = this.playerSlots;
        // Called on the first list item even when the list is empty (NULL), as in the original.
        (slots.moveFirst() as CNetPlayerSlot).setSenderId(playerId);
        const slotMemory = new CNetPlayerSlot();
        const localAddr = new SockAddrIn();
        const addr = this.copyLocalAddress(localAddr);
        // the id byte, then the SOCKADDR_IN by value
        const ownSlot = slotMemory.initNetPlayerSlot(playerId, pack16(addr.sinFamily, addr.sinPort), addr.sinAddr | 0,
            rd32(addr.sinZero, 0), rd32(addr.sinZero, 4), playerId);
        slots.insertItem(LIST_INSERT.BACK, ownSlot);
        this.localPlayerId = int8(playerId);
    }

    /**
     * Handles a PLAYER_DROPPED notice: it is ignored when this player sent it, when the dropped slot is unknown, or
     * when this player's own slot is not in the game.
     *
     * Otherwise it counts in the dropped slot's dropNoticeCount (see applyDropRule) and disconnects the slot if it was
     * still connected. Unless the notice's drop turn is the current turn, a player past it relays the dropped player's
     * archived packets to the notice's sender, and any other takes it as the slot's drop turn.
     *
     * Split from: CCUDPGameCommunication.dispatchControlPacket (sub_458ce0).
     */
    private handlePlayerDroppedNotice(packet: CPacketAck): void {
        // Original bug: if the sscanf assigns fewer fields the original keeps stack garbage; 0 here.
        const drop = packet.readPlayerDroppedNotice();
        const droppedSlot = this.findSlotById(drop.slotId);
        // The original calls through localSlot and senderSlot below without a NULL test.
        const localSlot = this.findSlotById(this.localPlayerId) as CNetPlayerSlot;
        const senderSlot = this.findSlotById(packet.getPlayerId() & 0xff) as CNetPlayerSlot;
        if (packet.getPlayerId() === this.localPlayerId) return;
        if (droppedSlot === 0) return;
        if (localSlot.isInGame() === 0) return;
        droppedSlot.incrementDropNoticeCount();
        if (droppedSlot.isConnected() !== 0) {
            this.dropPlayer(droppedSlot, drop.reason);
            droppedSlot.setDropTurn(this.turnSequence);
        }
        const curTurn = int8(this.turnSequence);
        const dropTurn = int8(drop.dropTurn);            // signed compares below
        if (curTurn === dropTurn) return;
        if (isPastDropTurn(curTurn, dropTurn)) {
            let archived = droppedSlot.nextArchivedPacket(1);
            if (archived === 0) return;
            for (;;) {
                const relay = new CPacketAck().initPacketAck();
                relay.buildRelayedPacket(this.localPlayerId, drop.slotId, archived as CPacketAck);
                senderSlot.sendPacket(relay);
                archived = droppedSlot.nextArchivedPacket(0);
                if (archived === 0) break;
            }
        } else {
            droppedSlot.setDropTurn(drop.dropTurn);
        }
    }

    /**
     * Handles a turn packet of a dropped player, relayed by another player.
     *
     * Ignored when either slot is unknown or the dropped slot's drop turn is the current turn. The first relayer
     * becomes the slot's recovery peer: only its packets are queued in the slot, the others are deleted.
     *
     * Split from: CCUDPGameCommunication.dispatchControlPacket (sub_458ce0).
     */
    private queueRelayedTurnPacket(packet: CPacketAck): void {
        const relayed = packet.unwrapRelayedPacket();
        const turnPacket = relayed.packet;
        const srcSlot = this.findSlotById(relayed.recoveryPeerId);
        const droppedSlot = this.findSlotById(relayed.slotId);
        if (droppedSlot === 0) return;
        if (srcSlot === 0) return;
        if ((droppedSlot.getDropTurn() | 0) === int8(this.turnSequence)) return;
        if (droppedSlot.getRecoveryPeerId() === 0) {
            droppedSlot.setRecoveryPeerId(relayed.recoveryPeerId);
        }
        if ((droppedSlot.getRecoveryPeerId() & 0xff) === relayed.recoveryPeerId) {
            droppedSlot.queueTurnPacket(turnPacket as CPacketAck);   // no NULL test in the original
            return;
        }
        if (turnPacket === 0) return;
        turnPacket.destroy(1);
    }

    // Original: sub_459154 at 0x459154
    /**
     * Drops pings; the host answers START_GAME with each slot's player-number controls; else queues the message.
     *
     * PING and PING_REPLY messages are dropped. START_GAME clears isPingEnabled; on the host (player 1) START_GAME
     * instead sends every player slot its ASSIGN_PLAYER_NUMBER and JOIN_CONFIRMED control packets (with the slot's
     * id) and drops the packet. A NOTICE (a player leaving) first drops the player whose address sent it. Otherwise
     * the packet is queued in messagePacketQueue.
     */
    routeMessagePacket(packet: CPacketAck): void {
        let drop = false;
        if (packet.getControlMessageType() === CONTROL_MSG.PING) {
            drop = true;
        } else {
            if (packet.getControlMessageType() === CONTROL_MSG.PING_REPLY) drop = true;
        }
        if (drop) {
            packet.destroy(1);
            return;
        }
        if (packet.getControlMessageType() === CONTROL_MSG.START_GAME) {
            this.isPingEnabled = 0;
        }
        let slot: CNetPlayerSlot | 0;
        if (packet.getControlMessageType() === CONTROL_MSG.START_GAME && this.localPlayerId === 1) {
            // ---- host, message 0
            const slots = this.playerSlots;
            slot = slots.moveFirst();
            if (slot !== 0) {
                for (;;) {
                    const assignPkt = new CPacketAck().initPacketAck();
                    assignPkt.buildAssignPlayerNumberControl(slot.getPlayerId() & 0xff);
                    slot.sendPacket(assignPkt);
                    const confirmPkt = new CPacketAck().initPacketAck();
                    confirmPkt.buildJoinConfirmedControl(slot.getPlayerId() & 0xff);
                    slot.sendPacket(confirmPkt);
                    slot = slots.moveNext();
                    if (slot === 0) break;
                }
            }
        } else {
            if (packet.getControlMessageType() === CONTROL_MSG.NOTICE) {
                const senderAddr = new SockAddrIn();
                const addrCopy = new SockAddrIn();
                const fromAddr = packet.copyAddressTo(senderAddr);
                copySockAddr(addrCopy, fromAddr);
                slot = this.findSlotByAddress(addrCopy);
                if (slot !== 0 && slot.isConnected() !== 0) {
                    this.dropPlayer(slot, 1);
                    slot.setDropTurn(this.turnSequence);
                }
            }
            this.messagePacketQueue.insertItem(LIST_INSERT.BACK, packet);
            return;
        }
        packet.destroy(1);
    }

    // Original: sub_459300 at 0x459300
    /**
     * Queues a setup control (CPacket.isSetupControl) in gamePacketQueue at once; holds any other game packet in the
     * sender's slot until advanceTurnIfAllReady releases its turn (see "Turns" in CGameCommunication.ts).
     */
    routeGamePacket(playerSlot: CNetPlayerSlot, packet: CPacketAck): void {
        if (packet.isSetupControl()) {
            this.gamePacketQueue.insertItem(LIST_INSERT.BACK, packet);
            return;
        }
        playerSlot.queueTurnPacket(packet);
    }

    // Original: sub_4593c1 at 0x4593c1
    /** Copies the stored SOCKADDR_IN into outAddress and returns it. */
    copyLocalAddress(outAddress: SockAddrIn) {
        copySockAddr(outAddress, this.localAddress);
        return outAddress;
    }

    // Original: sub_4593e5 at 0x4593e5
    /**
     * When all slots are ready, drains their packets, bumps the turn sequence and updates stats.
     *
     * Each in-game slot's turn packets go into gamePacketQueue up to its TURN_ACK packet, whose sync phase gives the
     * new turn sequence and which is deleted. Then this player's TURN_BEGIN packet for (seq + 1) % 0x80 is queued,
     * before the statistics update.
     */
    advanceTurnIfAllReady() {
        let allReady = true;                                     // an int16 flag in the original
        // Original bug: if no TURN_ACK packet was found, the original reads an uninitialised local here; 0 here.
        let turnSequence = 0;                                    // the sync phase of the last TURN_ACK read
        const slots = this.playerSlots;
        let item = slots.moveFirst();
        for (; item !== 0; item = slots.moveNext()) {
            if (item.isTurnReady() === 0) {
                allReady = false;
            }
        }
        if (!allReady) {
            return;
        }
        for (item = slots.moveFirst(); item !== 0; item = slots.moveNext()) {
            item.clearTurnHistory();
        }
        item = slots.moveFirst();
        if (item !== 0) {
            const queue = this.gamePacketQueue;
            do {
                if (item.isInGame() !== 0) {
                    // A ready slot holds a TURN_ACK packet; the original pops without NULL tests.
                    let turnPacket = item.popTurnPacket() as CPacketAck;
                    while (!turnPacket.isTurnAck()) {
                        item.archiveTurnPacket(turnPacket);
                        queue.insertItem(LIST_INSERT.BACK, turnPacket);
                        turnPacket = item.popTurnPacket() as CPacketAck;
                    }
                    item.archiveTurnPacket(turnPacket);
                    turnSequence = turnPacket.readTurnAckPhase();
                    turnPacket.destroy(1);
                }
                item = slots.moveNext();
            } while (item !== 0);
        }
        this.turnSequence = int8(turnSequence);
        const turnSequencePacket = new CPacketAck().initPacketAck();
        const nextSeq = ((int8(turnSequence) + 1) % 0x80) | 0;
        turnSequencePacket.buildTurnBeginControl(uint8(this.localPlayerId), nextSeq);
        this.gamePacketQueue.insertItem(LIST_INSERT.BACK, turnSequencePacket);
        this.turnCount = (this.turnCount + 1) | 0;
        if (((readTickCount() - this.creationTick) | 0) > (this.maxTurnElapsed | 0)) {
            this.maxTurnElapsed = (readTickCount() - this.creationTick) | 0;
        }
        if (this.statsState === 0) {
            this.statsState = 1;
        }
    }

    // Original: sub_459d30 at 0x459d30
    /**
     * Sends packet's payload with a fixed header to addressSource's address.
     *
     * The datagram is [dword 1][byte 2][dword 0][payload], sent with sendto.
     */
    sendUnsequencedReply(packet: CPacketAck, addressSource: CPacketAck) {
        // written at mixed widths as raw bytes
        const sendBuf = new Uint8Array(0x10c);
        wr32(sendBuf, 0, 1);
        sendBuf[4] = 2;
        wr32(sendBuf, 5, 0);
        const len = packet.getPayloadLength();
        const src = packet.getPayloadBuffer();
        // Original bug: when len > 0x103 the original overflows the 0x103-byte payload area of its stack buffer.
        memmove(sendBuf.subarray(9), src, len);
        const addrOut = new SockAddrIn();
        const to = addressSource.copyAddressTo(addrOut);
        const sendLength = (packet.getPayloadLength() + 9) | 0;
        sendto(this.socket, sendBuf, sendLength, 0, to, 0x10);
    }

    // Original: sub_459340 at 0x459340
    /** Queues a copy of the packet to every player slot, then deletes the original. */
    broadcastPacket(packet: CPacketAck): void {
        const slots = this.playerSlots;
        for (let slot = slots.moveFirst(); slot !== 0; slot = slots.moveNext()) {
            let copy = new CPacketAck().initPacketAck();
            copy.assignFromPacketAck(packet);
            slot.sendPacket(copy);
        }
        packet.destroy(1);
    }

    // Original: sub_459c60 at 0x459c60
    /**
     * Sends the packet as a datagram to the slot's address and updates byte/packet stats.
     *
     * Datagram: [dword sequence][byte player id][dword ack number][payload]. Returns 0 if sendto returned <= 0.
     * Traffic to other players adds (length + 0x1d) to bytesSent and counts in packetsSent.
     */
    transmitPacketToSlot(packet: CPacketAck, slot: CNetPlayerSlot): 0 | 1 {
        // written at mixed widths as raw bytes
        const sendBuf = new Uint8Array(0x10c);
        wr32(sendBuf, 0, packet.getSequence());
        sendBuf[4] = packet.getPlayerId() & 0xff;
        wr32(sendBuf, 5, packet.getAckNumber());
        const len = packet.getPayloadLength();
        const src = packet.getPayloadBuffer();
        // Original bug: when len > 0x103 the original overflows the 0x103-byte payload area of its stack buffer.
        memmove(sendBuf.subarray(9), src, len);
        const to = slot.getAddress();
        const sendLength = (packet.getPayloadLength() + 9) | 0;
        const sent = sendto(this.socket, sendBuf, sendLength, 0, to, 0x10);
        if ((sent | 0) <= 0) {
            return 0;
        }
        if (slot.getPlayerId() !== uint8(this.localPlayerId)) {
            this.bytesSent = (this.bytesSent + ((packet.getPayloadLength() + 0x1d) | 0)) | 0;
            this.packetsSent = (this.packetsSent + 1) | 0;
        }
        packet.stampSendTimes();
        return 1;
    }
}

