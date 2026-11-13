// The server comm: the client side of the UDP game connection to a game server (see the network map in
// CGameCommunication.ts), a reliable, sequenced packet channel over a UDP socket. A network thread sends
// pings, receives datagrams, orders them by sequence number, resends unacknowledged packets and fills the game
// and message inboxes. All queues are guarded by a mutex.
// Its datagram header is the peer-to-peer comm's with the sequence and ack dwords in network byte order
// (htonl / ntohl); CCUDPGameCommunication sends them in host order, so the two are not wire-compatible.
// Only one path creates it: joining a game of the next, even version (CApp.shouldUseServerComm). Hosting never does,
// and no game server is part of this code.
// Original: vtable 0x491780, size 0x208, root class.
// <imports>
import { int16, int8, localRef, pack16, rd32, setLo16, wr32 } from "../runtime/mem.ts";
import {
    CloseHandle, CreateMutexA, GetLastError, ReleaseMutex, Sleep, WSACleanup, WaitForSingleObject, bind, closesocket,
    gethostbyname, gethostname, htonl, htons, inet_addr, ntohl, ntohs, recvfrom, sendto
} from "../runtime/win32.ts";
import {
    CList, LINK_CONTROL_MSG, CONTROL_MSG, CPacket, CPacketAck, INITIAL_ROUND_TRIP_MS, NO_PING_STAMP, PING_RING_SIZE,
    setClass, SockAddrIn
} from "./classes.ts";
import { cString, crtBeginThread, crtEndThread, crtOperatorDelete, memmove } from "./crt.ts";
import { readTickCount } from "./gameTime.ts";
import { LIST_INSERT } from "./ids.ts";
import { isSequenceAtOrBefore, isSequenceBefore, isSequenceSuccessor } from "./packets.ts";
import {
    AF_INET, clearSockAddr, lookupLocalHost, NET_PORT, setSinAddr, setSocketNonBlocking, startUdpSocket
} from "./sockets.ts";
import { appendErrorLog } from "./textLog.ts";
import { doNothing } from "./trivial.ts";
import type { GameCommunication } from "./classes.ts";
import type { HostEnt } from "./sockets.ts";
// </imports>

// Timings, in ms.
const PING_INTERVAL_MS = 1000;
const RESEND_AFTER_MS = 1500;             // an unacknowledged packet is resent after this (findPacketToResend)
const LOOP_SLEEP_MS = 10;                 // the network thread's pause between rounds
const MUTEX_WAIT_MS = 2500;
const STOP_WAIT_MS = 5000;
// The constructor's tuning: keep-alive interval and resend timeouts (by resend count; never read in this class).
const DEFAULT_KEEPALIVE_MS = 1500;
const DEFAULT_RETRY0_MS = 99;
const DEFAULT_RETRY_MS = 2000;

// Original: sub_4654a1 at 0x4654a1
/**
 * Server comm thread entry: runs the object's loop, then ends the thread.
 *
 * Thread procedure started by start(). Runs the network thread's loop, then _endthread (does not return).
 */
export function runUdpServerCommThread(comm: CCUDPGameServerComm) {
    comm.runThreadLoop();
    crtEndThread();
    return; // not reached: crtEndThread does not return
}

// vtable 0x491780
export class CCUDPGameServerComm implements GameCommunication {
    socket = 0;                                         // +0x04 SOCKET, -1 when closed
    serverPort = 0;                                     // +0x08
    mutex = 0;                                          // +0x0c mutex HANDLE, 0 when none
    threadHandle = 0;                                   // +0x10 thread handle from _beginthread, -1 on failure
    localAddress = new SockAddrIn();                    // +0x14 SOCKADDR_IN
    serverAddress = new SockAddrIn();                   // +0x24 SOCKADDR_IN
    serverHostName = "";                                // +0x34 int8[256]
    nextSendSequence = 0;                               // +0x134
    receiveSequence = 0;                                // +0x138
    queuedGamePacketCount = 0;                          // +0x13c
    // Written (constructor, setKeepAliveInterval), never read: no keep-alives are sent
    keepAliveInterval = 0;                              // +0x140
    retryTimeouts = new Int32Array(3);                  // +0x144 int32[3]
    sendWindow = 0;                                     // +0x150
    receiveQueue: CList<CPacketAck> = new CList();      // +0x154 CList
    sendQueue: CList<CPacketAck> = new CList();         // +0x164 CList
    gamePacketInbox: CList<CPacketAck> = new CList();   // +0x174 CList
    messagePacketInbox: CList<CPacket> = new CList();   // +0x184 CList, of CPacketAck and CPacket
    awaitingAckList: CList<CPacketAck> = new CList();   // +0x194 CList
    localPlayerId = 0;                                  // +0x1a4 int8
    maxPlayers = 0;                                     // +0x1a6 int16
    isThreadRunning = 0;                                // +0x1a8
    isPingEnabled = 0;                                  // +0x1ac
    lastPingTick = 0;                                   // +0x1b0
    roundTripSamples = new Int32Array(10);              // +0x1b4 int32[10]
    pingSentTicks = new Int32Array(10);                 // +0x1dc int32[10]
    pingRingIndex = 0;                                  // +0x204

    // Original: sub_4651e4 at 0x4651e4
    /** Constructor (CCUDPGameServerComm). */
    initCUDPGameServerComm(): this {
        this.receiveQueue.initList();
        this.sendQueue.initList();
        this.gamePacketInbox.initList();
        this.messagePacketInbox.initList();
        this.awaitingAckList.initList();
        setClass(this, CCUDPGameServerComm);
        this.socket = -1;
        this.serverPort = 0;
        this.mutex = 0;
        this.mutex = CreateMutexA(0, 0, 0) | 0;
        this.isThreadRunning = 0;
        this.threadHandle = 0;
        this.serverHostName = "";
        this.keepAliveInterval = DEFAULT_KEEPALIVE_MS;
        this.retryTimeouts[0] = DEFAULT_RETRY0_MS;
        this.retryTimeouts[1] = DEFAULT_RETRY_MS;
        this.retryTimeouts[2] = DEFAULT_RETRY_MS;
        this.sendWindow = 2;
        this.localPlayerId = 0;
        this.maxPlayers = 2;
        this.isPingEnabled = 1;
        this.lastPingTick = -PING_INTERVAL_MS;              // so the first ping is due at once
        let i = 0;
        do {
            const idx = int16(i);
            this.roundTripSamples[idx] = INITIAL_ROUND_TRIP_MS;
            this.pingSentTicks[idx] = NO_PING_STAMP;
            i = (i + 1) & 0xffff;
        } while (i < PING_RING_SIZE);
        this.nextSendSequence = 1;
        this.receiveSequence = 0;
        this.queuedGamePacketCount = 0;
        return this;
    }

    // Original: sub_466400 at 0x466400
    /** Deleting destructor (CCUDPGameServerComm): frees memory when flags bit 0 set. */
    destroy(flags: number) {
        this.destructCUDPGameServerComm();
        if ((flags & 1) !== 0) {
            crtOperatorDelete(this);
        }
        return this;
    }

    // Original: sub_4652f1 at 0x4652f1
    /**
     * Destructor (CCUDPGameServerComm): does not free the object.
     *
     * Stops the thread, drains the five queues (deleting each item), closes the socket and the mutex, then destroys
     * the five CLists.
     */
    destructCUDPGameServerComm(): void {
        setClass(this, CCUDPGameServerComm);
        CCUDPGameServerComm.prototype.stop.call(this);
        // receiveQueue
        // (the original drains the list with an inline loop: the calls of CList.deleteAllItems)
        this.receiveQueue.deleteAllItems();
        // gamePacketInbox
        this.gamePacketInbox.deleteAllItems();
        // messagePacketInbox
        this.messagePacketInbox.deleteAllItems();
        // sendQueue
        this.sendQueue.deleteAllItems();
        // awaitingAckList
        this.awaitingAckList.deleteAllItems();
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
        this.awaitingAckList.destroyList();
        this.messagePacketInbox.destroyList();
        this.gamePacketInbox.destroyList();
        this.sendQueue.destroyList();
        this.receiveQueue.destroyList();
        return;
    }

    // Original: sub_4654b3 at 0x4654b3
    /**
     * WSAStartup, create and bind the UDP socket; returns 0 or an error code.
     *
     * WSAStartup asks for version 1.1; the local host address goes into localAddress (gethostname/gethostbyname) and
     * the socket is bound to port htons(NET_PORT.GAME) (the loop tries only that port). Returns 0 on success (or when
     * the socket already exists), 1 (WSAStartup failed), 2 (wrong Winsock version), 3 (socket/host/bind failure).
     */
    openSocket() {
        // WSADATA (0x190 bytes), raw buffer
        const wsaData = new Uint8Array(0x190);
        const hostAddr = new Uint8Array(4);                   // copy of the first host address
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
            // Copies h_addr_list[0] into the address field.
            // Assumption: HOSTENT is the host stub's object.
            setSinAddr(this.localAddress, hostEnt.h_addr_list[0], int16(hostEnt.h_length));
            memmove(hostAddr, hostEnt.h_addr_list[0], 4);
            let bound = false;
            let portNum: number = NET_PORT.GAME;
            do {
                this.localAddress.sinPort = htons(portNum) & 0xffff;
                rc = bind(this.socket, this.localAddress, 0x10);
                if (rc === 0) {
                    bound = true;
                }
                portNum = setLo16(portNum, portNum + 1);
                if (bound) break;
            } while ((portNum & 0xffff) < NET_PORT.GAME + 1);
            if (bound) {
                // ntohs reads only the low 16 bits, so the port word is passed.
                rc = ntohs(this.localAddress.sinPort);
                if ((rc & 0xffff) > NET_PORT.GAME) {
                    rc = ntohs(this.localAddress.sinPort) & 0xffff;
                    // "Default port is not selected!"
                    appendErrorLog("Default port is not selected!", rc);
                }
                return 0;
            }
        }
        closesocket(this.socket);
        WSACleanup();
        return 3;
    }

    // Original: sub_465670 at 0x465670
    /**
     * Resolves server address, queues hello packet, starts the network thread.
     *
     * hostName 0 = local host. Copies the host name to serverHostName, builds serverAddress (inet_addr of the
     * name, or the local host's first address), queues a join-request CPacketAck through sendPacket, makes the
     * socket non-blocking and starts the network thread (runUdpServerCommThread).
     * Returns 0 on success, 1 (gethostname), 2 (gethostbyname), 3 (inet_addr), 5 (ioctlsocket), 6 (thread start).
     */
    start(hostName: string | 0, port: number) {
        const hostNameBuf = new Uint8Array(0x100);
        if (hostName !== 0) {
            this.serverHostName = cString(hostName);
        }
        this.serverPort = port | 0;
        clearSockAddr(this.serverAddress);
        this.serverAddress.sinFamily = AF_INET;
        this.serverAddress.sinPort = htons(this.serverPort) & 0xffff;
        // gethostname's status, gethostbyname's HOSTENT or 0, then a status and the thread handle. (number includes
        // that 0, so the test for 0 does not narrow result to HostEnt: hence the casts below.)
        let result: number | HostEnt;
        if (hostName !== 0) {
            this.serverAddress.sinAddr = inet_addr(this.serverHostName) >>> 0;
        } else {
            result = gethostname(hostNameBuf, 0xff);
            if ((result | 0) === -1) {
                return 1;
            }
            result = gethostbyname(hostNameBuf);
            if (result === 0) {
                return 2;
            }
            // Copies h_addr_list[0] into the address field.
            // Assumption: HOSTENT is the host stub's object.
            setSinAddr(this.serverAddress, (result as HostEnt).h_addr_list[0], int16((result as HostEnt).h_length));
        }
        if ((this.serverAddress.sinAddr | 0) === -1) {
            return 3;
        }
        const joinPacket = new CPacketAck().initPacketAck();
        joinPacket.buildJoinRequest();
        this.sendPacket(joinPacket);
        result = setSocketNonBlocking(this.socket);
        if ((result | 0) === -1) {
            return 5;
        }
        // thread procedure address (runUdpServerCommThread)
        result = crtBeginThread(runUdpServerCommThread, 0, this);
        this.threadHandle = result | 0;
        if ((result | 0) === -1) {
            closesocket(this.socket);
            WSACleanup();
            this.socket = -1;
            return 6;
        }
        return 0;
    }

    // Original: sub_4657d0 at 0x4657d0
    /**
     * Pops the next queued game packet as a new CPacket, or 0.
     *
     * Under the mutex, pops the first item of gamePacketInbox; if it is a TURN_BEGIN packet ("5 ..."),
     * queuedGamePacketCount is decremented (when nonzero). Returns a new CPacket holding a copy of the item's payload
     * (the item is deleted), or 0 when the inbox is empty. (The original stores the packet through a pointer and
     * returns 1.)
     */
    receiveGamePacket(): CPacket | 0 {
        let result = this.lock();
        if (!result) {
            return 0;
        }
        const inPacket = this.gamePacketInbox.moveFirst();
        if (inPacket === 0) {
            this.unlock();
            return 0;
        }
        result = inPacket.isTurnBegin();
        if (result && this.queuedGamePacketCount !== 0) {
            this.queuedGamePacketCount = (this.queuedGamePacketCount - 1) | 0;
        }
        const packet = new CPacket().initPacket();
        const len = inPacket.getPayloadLength();
        const data = inPacket.getPayloadBuffer();
        packet.setPayloadBytes(data, len);
        this.gamePacketInbox.removeCurrent();
        inPacket.destroy(1);
        this.unlock();
        return packet;
    }

    // Original: sub_465897 at 0x465897
    /**
     * Pops the next queued control/message packet as a new CPacket, or 0.
     *
     * Same as receiveGamePacket for messagePacketInbox, without the TURN_BEGIN counter.
     */
    receiveMessagePacket(): CPacket | 0 {
        const locked = this.lock();
        if (!locked) {
            return 0;
        }
        const inbox = this.messagePacketInbox;
        const inPacket = inbox.moveFirst();
        if (inPacket === 0) {
            this.unlock();
            return 0;
        }
        const packet = new CPacket().initPacket();
        const len = inPacket.getPayloadLength();
        const data = inPacket.getPayloadBuffer();
        packet.setPayloadBytes(data, len);
        inbox.removeCurrent();
        inPacket.destroy(1);
        this.unlock();
        return packet;
    }

    // Original: sub_465b81 at 0x465b81
    /**
     * Network thread loop: pings, receive, dispatch, send and resend packets.
     *
     * Sets isThreadRunning and loops while it is nonzero: under the mutex, sends a ping CPacketAck every 1000 ms when
     * isPingEnabled is set (recorded with recordPingSent), receives all pending datagrams, dispatches the in-order
     * packets (control / message / game), sends the outgoing packets (moving each sent one to the awaiting-ack list)
     * and resends overdue ones; then Sleep(LOOP_SLEEP_MS).
     */
    runThreadLoop(): void {
        this.isThreadRunning = 1;
        // (the original then tests the flag it has just set)
        do {
            if (this.lock()) {
                this.runRound();
                this.unlock();
            }
            Sleep(LOOP_SLEEP_MS);
        } while (this.isThreadRunning !== 0);
    }

    /**
     * Runs one round of the network thread, with the mutex held.
     *
     * Split from: CCUDPGameServerComm.runThreadLoop (sub_465b81).
     */
    private runRound(): void {
        if (this.isPingEnabled !== 0 && (readTickCount() | 0) > ((this.lastPingTick + PING_INTERVAL_MS) | 0)) {
            let ping = new CPacketAck().initPacketAck();
            const now = readTickCount();
            this.lastPingTick = now | 0;
            ping.buildPingRequest(this.localPlayerId & 0xff, now);
            ping.setHeader(0, 0, this.receiveSequence);
            this.transmitToServer(ping);
            this.recordPingSent(this.lastPingTick);
        }
        // receive every pending datagram
        for (let received = this.receiveDatagram(); received !== 0; received = this.receiveDatagram()) {
            this.acceptIncomingPacket(received);
        }
        // dispatch the queued messages
        let packet: CPacketAck | 0 = this.popInOrderPacket();
        while (packet !== 0) {
            if (packet.isLinkControlMessage()) {
                this.applyControlPacket(packet);
            } else if (packet.isTextControlMessage()) {
                this.enqueueMessagePacket(packet);
            } else {
                this.enqueueGamePacket(packet);
            }
            packet = this.popInOrderPacket();
        }
        // send the outgoing packets, moving each one sent to the awaiting-ack list
        packet = this.peekOutgoingPacket();
        if (packet !== 0) {
            for (;;) {
                if (!this.transmitToServer(packet)) break;
                this.moveSentToAwaitingAck();
                packet = this.peekOutgoingPacket();
                if (packet === 0) break;
            }
        }
        // resend overdue packets
        for (;;) {
            packet = this.findPacketToResend();
            if (packet === 0) break;
            if (!this.transmitToServer(packet)) break;
            // empty function
            doNothing();
        }
    }

    // Original: sub_465e00 at 0x465e00
    /**
     * Clears run flag and waits up to 5 s for the network thread.
     *
     * Only while isThreadRunning is set. On WAIT_FAILED it logs "CCUDPGameServerComm::Stop wait failed" with
     * GetLastError().
     */
    stop() {
        if (this.isThreadRunning !== 0) {
            this.isThreadRunning = 0;
            const waitResult = WaitForSingleObject(this.threadHandle, STOP_WAIT_MS);
            if ((waitResult | 0) === -1) {
                const err = GetLastError();
                // "CCUDPGameServerComm::Stop wait failed"
                appendErrorLog("CCUDPGameServerComm::Stop wait failed", err);
            }
        }
        return;
    }

    // Original: sub_465e43 at 0x465e43
    /**
     * Wraps packet in a sequenced CPacketAck and queues it for sending.
     *
     * Under the mutex, builds a CPacketAck copy of packet stamped with nextSendSequence (then incremented modulo
     * 0xffffffff), id 0 and ack receiveSequence, and appends it to sendQueue. Returns 1, or 0 if the mutex was not
     * acquired.
     */
    sendPacket(packet: CPacket): 0 | 1 {
        const locked = this.lock();
        if (!locked) {
            return 0;
        }
        let ackPacket = new CPacketAck().initPacketAck();
        ackPacket.assignPayloadFrom(packet);
        ackPacket.setHeader(this.nextSendSequence, 0, this.receiveSequence);
        this.nextSendSequence = (this.nextSendSequence + 1) | 0;
        this.nextSendSequence = ((this.nextSendSequence >>> 0) % 0xffffffff) | 0;
        this.sendQueue.insertItem(LIST_INSERT.BACK, ackPacket);
        this.unlock();
        return 1;
    }

    // Original: sub_465ed7 at 0x465ed7
    /**
     * Stores resend timeout for retry index (0..2).
     *
     * index is read as int16. Stores ms into retryTimeouts[index] when index < 3 (signed 16-bit compare).
     */
    setRetryTimeout(index: number, ms: number) {
        const idx = int16(index);
        if (idx >= 3) {
            return;
        }
        // Original bug: a negative index makes the original write before retryTimeouts (into keepAliveInterval and
        // lower fields); ported literally as an out-of-range Int32Array index, whose store is dropped.
        this.retryTimeouts[idx] = ms;
    }

    // Original: sub_465f33 at 0x465f33
    /** Sets keep-alive interval field (default 1500 ms). */
    setKeepAliveInterval(ms: number) {
        this.keepAliveInterval = ms | 0;
    }

    // Original: sub_465f50 at 0x465f50
    /** Sets in-flight packet window (default 2). */
    setSendWindow(count: number) {
        this.sendWindow = count | 0;
    }

    // Original: sub_465f70 at 0x465f70
    /** Returns in-flight packet window. */
    getSendWindow() {
        return this.sendWindow;
    }

    // The game makes these four GameCommunication calls through CGameCommunication's vtable slots 0x34, 0x3c, 0x40
    // and 0x44, but this class has its own vtable (0x491780), whose entries there are the methods below. Its own
    // max-player setter (sub_465fb0) and retry timeout getter (sub_465f00), at slots 0x38 and 0x30, are never called.

    /** Slot 0x34: sets the keep-alive interval, not the player count. */
    setMaxPlayers(count: number) {
        this.setKeepAliveInterval(count);
    }

    /** Slot 0x3c: sets the send window to the player id. */
    deactivatePlayer(playerId: number) {
        this.setSendWindow(playerId);
    }

    /** Slot 0x40: the send window. */
    getCommStatus() {
        return this.getSendWindow();
    }

    // Original: sub_466430 at 0x466430 (an empty function)
    /**
     * Slot 0x44: does nothing.
     *
     * Original bug: the function is `ret 4`, but queryCommError (sub_408d10) pushes no argument, so that caller pops
     * the wrong values and returns to a wrong address. Here it returns undefined, which queryCommError's callers read
     * as 0.
     */
    getCommError() {
        return;
    }

    // Original: sub_465fd8 at 0x465fd8
    /** Returns average server round-trip time; player id ignored. */
    getPlayerPing(playerId: number) {
        // playerId is not read.
        return this.getAverageRoundTrip();
    }

    // Original: sub_466334 at 0x466334
    /**
     * Average of the PING_RING_SIZE round-trip time samples.
     *
     * Signed division. The ping ring is CNetPlayerSlot's (see there).
     */
    getAverageRoundTrip() {
        let sum = 0;
        let i = 0;
        const count = PING_RING_SIZE;
        do {
            sum = (sum + this.roundTripSamples[i]) | 0;
            i = i + 1;
        } while (count > i);
        return (sum / PING_RING_SIZE) | 0;
    }

    // Original: sub_466368 at 0x466368
    /**
     * Stores ping timestamp into the 10-entry ring and advances index.
     *
     * Stores timestamp into pingSentTicks[pingRingIndex] and advances pingRingIndex = (pingRingIndex + 1) %
     * PING_RING_SIZE.
     */
    recordPingSent(timestamp: number) {
        this.pingSentTicks[this.pingRingIndex] = timestamp;
        this.pingRingIndex = (this.pingRingIndex + 1) | 0;
        this.pingRingIndex = this.pingRingIndex % PING_RING_SIZE;
    }

    // Original: sub_466395 at 0x466395
    /**
     * Matches the echoed ping timestamp, stores a round-trip time sample.
     *
     * Finds the pingSentTicks slot equal to the echoed timestamp; stores now - stamp into the matching
     * roundTripSamples slot and resets the pingSentTicks slot to NO_PING_STAMP.
     */
    recordPingReply(timestamp: number) {
        let i = 0;
        const count = PING_RING_SIZE;
        let value: number;
        do {
            value = this.pingSentTicks[i];
            if ((value | 0) === (timestamp | 0)) {
                const now = readTickCount();
                value = (now - this.pingSentTicks[i]) | 0;
                this.roundTripSamples[i] = value;
                this.pingSentTicks[i] = NO_PING_STAMP;
                return;
            }
            i = i + 1;
        } while (count > i);
    }

    // Original: sub_465940 at 0x465940
    /**
     * Receives one datagram (recvfrom) as a new CPacketAck; returns it, or 0 when nothing was read.
     *
     * Reads up to 0x10a bytes into a new CPacketAck (constructed with the sender SOCKADDR_IN by value) whose
     * sequence/id/ack come from the 9-byte header (ntohl dword, byte, ntohl dword: byte-swapped, unlike the
     * peer-to-peer comm's) and whose payload is the rest.
     * (The original stores the packet through a pointer and returns 1.)
     */
    receiveDatagram(): CPacketAck | 0 {
        const fromLen = localRef(0x10);
        const fromAddr = new SockAddrIn();                    // sender address
        const recvBuf = new Uint8Array(0x10a);
        let playerId = 0;                                      // header byte
        const bytesRead = recvfrom(this.socket, recvBuf, 0x10a, 0, fromAddr, fromLen) | 0;
        if (bytesRead <= 0) {
            return 0;
        }
        const packet = new CPacketAck().initPacketAckFromAddr(pack16(fromAddr.sinFamily, fromAddr.sinPort), fromAddr.sinAddr | 0,
            rd32(fromAddr.sinZero, 0), rd32(fromAddr.sinZero, 4));
        const sequence = ntohl(rd32(recvBuf, 0));
        playerId = recvBuf[4];
        const ackNumber = ntohl(rd32(recvBuf, 5));
        // In the original the upper three bytes of the id argument are uninitialised; setHeader reads only the low
        // byte, so the byte is passed.
        packet.setHeader(sequence, playerId, ackNumber);
        if (bytesRead > 9) {
            packet.setPayloadBytes(recvBuf.subarray(9), (bytesRead - 9) | 0);
        }
        return packet;
    }

    // Original: sub_465a13 at 0x465a13
    /** Releases the comm mutex. */
    unlock() {
        ReleaseMutex(this.mutex);
    }

    // Original: sub_465a30 at 0x465a30
    /**
     * Waits up to 2500 ms for the comm mutex; returns 1 if acquired, else 0.
     *
     * Returns 1 if the mutex exists and WaitForSingleObject returns WAIT_OBJECT_0 (0), else 0.
     */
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

    // Original: sub_465a60 at 0x465a60
    /**
     * Applies a link control packet: JOIN_ACCEPTED sets own id, GAME_FULL queues a message; deletes it.
     *
     * Link control message: JOIN_ACCEPTED stores the parsed id byte in localPlayerId; GAME_FULL queues a new
     * CONTROL_MSG.GAME_FULL ("-1 10") CPacket on messagePacketInbox; PLAYER_DROPPED and the others do nothing.
     */
    applyControlPacket(packet: CPacketAck): void {
        const type = packet.parseControlType();
        if (type === LINK_CONTROL_MSG.JOIN_ACCEPTED) {
            this.localPlayerId = int8(packet.readControlPlayerId());
        } else if (type === LINK_CONTROL_MSG.GAME_FULL) {
            const newPacket = new CPacket().initPacket();
            newPacket.writeGameFullMessage();
            this.messagePacketInbox.insertItem(LIST_INSERT.BACK, newPacket);
        }
        packet.destroy(1);
    }

    // Original: sub_465b00 at 0x465b00
    /** Appends a message packet to the message inbox. */
    enqueueMessagePacket(packet: CPacketAck): void {
        this.messagePacketInbox.insertItem(LIST_INSERT.BACK, packet);
    }

    // Original: sub_465b35 at 0x465b35
    /**
     * Counts TURN_BEGIN packets, appends to the game inbox.
     *
     * A TURN_BEGIN packet reads "5 ..."; the count is queuedGamePacketCount.
     */
    enqueueGamePacket(packet: CPacketAck): void {
        if (packet.isTurnBegin()) {
            this.queuedGamePacketCount = (this.queuedGamePacketCount + 1) | 0;
        }
        this.gamePacketInbox.insertItem(LIST_INSERT.BACK, packet);
    }

    // Original: sub_465d46 at 0x465d46
    /**
     * Serializes header+payload and sendto()s it to the server; marks sent, returns 1 on success.
     *
     * Builds the datagram [htonl(seq) dword, id byte, htonl(ack) dword, payload] in a stack buffer and sendto()s it to
     * serverAddress. On success stamps the packet's send time and returns 1, else 0.
     */
    transmitToServer(packet: CPacketAck): 0 | 1 {
        const sendBuf = new Uint8Array(0x10c);
        let value = packet.getSequence();
        value = htonl(value);
        wr32(sendBuf, 0, value);
        value = packet.getPlayerId();
        sendBuf[4] = value & 0xff;
        value = packet.getAckNumber();
        value = htonl(value);
        wr32(sendBuf, 5, value);
        const len = packet.getPayloadLength();
        const data = packet.getPayloadBuffer();
        // Original bug: when the payload length exceeds 0x103 the original overflows the 0x103-byte tail of the stack
        // buffer here (the length is stored unclamped).
        memmove(sendBuf.subarray(9), data, len);
        const sendLength = (packet.getPayloadLength() + 9) | 0;
        value = sendto(this.socket, sendBuf, sendLength, 0, this.serverAddress, 0x10);
        if ((value | 0) <= 0) {
            return 0;
        }
        packet.stampSendTimes();
        return 1;
    }

    // Original: sub_465ff0 at 0x465ff0
    /**
     * Handles ping replies, trims acked sends, inserts new packets in sequence order and advances seq.
     *
     * Called from the network thread loop for each received datagram.
     * A CONTROL_MSG.PING_REPLY message is forwarded to recordPingReply with its second number. Otherwise the
     * CPacketAck header is read, awaitingAckList is trimmed, and a packet with a new sequence number is inserted into
     * receiveQueue in order; then receiveSequence is advanced over consecutive items. A duplicate / old packet is
     * deleted.
     */
    acceptIncomingPacket(packet: CPacketAck): void {
        if (packet.isTextControlMessage() && packet.getControlMessageType() === CONTROL_MSG.PING_REPLY) {
            // Original bug: when the stamp does not parse, the original uses stack garbage; 0 here.
            this.recordPingReply(packet.readPingReplyMessage().echoedTick ?? 0);
            return;
        }
        const { sequence, ackSequence } = packet.readHeader();
        this.releaseAckedPackets(ackSequence);
        if (!isSequenceAtOrBefore(sequence, this.receiveSequence)) {
            let queued: CPacketAck | 0;
            const queue = this.receiveQueue;
            queued = queue.moveFirst();
            if (queued !== 0 && isSequenceBefore(queued.getSequence(), sequence)) {
                for (;;) {
                    queued = queue.moveNext();
                    if (queued === 0) break;
                    if (!isSequenceBefore(queued.getSequence(), sequence)) break;
                }
            }
            let isDuplicate = false;
            if (queued === 0) {
                this.receiveQueue.insertItem(LIST_INSERT.BACK, packet);
            } else {
                if ((queued.getSequence() | 0) === (sequence | 0)) {
                    isDuplicate = true;
                } else {
                    this.receiveQueue.insertItem(LIST_INSERT.BEFORE, packet);
                }
            }
            if (!isDuplicate) {
                for (queued = queue.moveFirst(); queued !== 0; queued = queue.moveNext()) {
                    if (isSequenceSuccessor(queued.getSequence(), this.receiveSequence)) {
                        this.receiveSequence = (this.receiveSequence + 1) | 0;
                        this.receiveSequence = ((this.receiveSequence >>> 0) % 0xffffffff) | 0;
                    }
                }
                return;
            }
        }
        packet.destroy(1);
    }

    // Original: sub_466172 at 0x466172
    /** Removes and returns the head of the receive list if its sequence is due, else 0. */
    popInOrderPacket() {
        const queue = this.receiveQueue;
        const packet = queue.moveFirst();
        if (packet !== 0) {
            const inOrder = isSequenceAtOrBefore(packet.getSequence(), this.receiveSequence);
            if (inOrder) {
                queue.removeCurrent();
                return packet;
            }
        }
        return 0;
    }

    // Original: sub_4661c3 at 0x4661c3
    /** Returns the head of the outgoing send queue without removing it. */
    peekOutgoingPacket() {
        return this.sendQueue.moveFirst();
    }

    // Original: sub_4661e0 at 0x4661e0
    /** Timestamps the outgoing queue head and moves it to the awaiting-ack list. */
    moveSentToAwaitingAck(): void {
        const sendQ = this.sendQueue;
        const packet = sendQ.moveFirst();
        if (packet !== 0) {
            packet.stampSendTimes();
            sendQ.removeCurrent();
            this.awaitingAckList.insertItem(LIST_INSERT.BACK, packet);
        }
    }

    // Original: sub_466221 at 0x466221
    /**
     * Returns the first awaiting-ack packet older than RESEND_AFTER_MS (re-timestamped), else 0.
     *
     * Signed time compare.
     */
    findPacketToResend() {
        const ackList = this.awaitingAckList;
        let packet = ackList.moveFirst();
        if (packet === 0) {
            return 0;
        }
        for (;;) {
            const now = readTickCount();
            const lastSend = packet.getLastSendTick();
            const dueTick = (lastSend + RESEND_AFTER_MS) | 0;
            if ((now | 0) > dueTick) break;
            packet = ackList.moveNext();
            if (packet === 0) {
                return 0;
            }
        }
        packet.stampSendTimes();
        return packet;
    }

    // Original: sub_466290 at 0x466290
    /**
     * Removes awaiting-ack packets whose sequence is <= the acknowledged sequence.
     *
     * Original bug: the acknowledged packets are only unlinked, never deleted (a leak); the peer-to-peer twin,
     * CNetPlayerSlot.acknowledgeUpTo, deletes them.
     */
    releaseAckedPackets(ackSequence: number): void {
        const list = this.awaitingAckList;
        let packet = list.moveFirst();
        if (packet !== 0 && isSequenceAtOrBefore(packet.getSequence(), ackSequence)) {
            for (;;) {
                list.removeCurrent();
                packet = list.moveFirst();
                if (packet === 0) break;
                if (!isSequenceAtOrBefore(packet.getSequence(), ackSequence)) break;
            }
        }
    }
}

