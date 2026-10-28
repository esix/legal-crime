// The server comm: the client side of the UDP game connection to a game server (see the network map in
// CGameCommunication.ts), a reliable, sequenced packet channel over a UDP socket. A network thread sends
// keep-alives, receives datagrams, orders them by sequence number, resends unacknowledged packets and fills the game
// and message inboxes. All queues are guarded by a mutex.
// Its datagram header is the peer-to-peer comm's with the sequence and ack dwords in network byte order
// (htonl / ntohl); CCUDPGameCommunication sends them in host order, so the two are not wire-compatible.
// Original: vtable 0x491780, size 0x208, root class.
// <imports>
import { initLayout } from "../runtime/layouts.ts";
import { fieldPtr, int16, int8, localRef, pack16, rd16u, rd32, wr32 } from "../runtime/mem.ts";
import { CloseHandle, CreateMutexA, GetLastError, ReleaseMutex, Sleep, WSACleanup, WSAStartup, WaitForSingleObject, bind, closesocket, gethostbyname, gethostname, htonl, htons, inet_addr, ntohl, ntohs, recvfrom, sendto, socket } from "../runtime/win32.ts";
import { ACK_CONTROL_MSG, CONTROL_MSG, CPacket, CPacketAck, INITIAL_ROUND_TRIP_MS, NO_PING_STAMP, PING_RING_SIZE, setClass, SockAddrIn } from "./classes.ts";
import { cString, crtBeginThread, crtEndThread, crtOperatorDelete, memmove, memset } from "./crt.ts";
import { readTickCount } from "./gameTime.ts";
import { LIST_INSERT } from "./ids.ts";
import { isSequenceAtOrBefore, isSequenceBefore, isSequenceSuccessor } from "./packets.ts";
import { NET_PORT, setSocketNonBlocking } from "./sockets.ts";
import { appendErrorLog } from "./textLog.ts";
import { doNothing } from "./trivial.ts";
import type { CList, GameCommunication, HostEnt } from "./classes.ts";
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
// Thread procedure started by start(). Runs the receive/send loop, then _endthread (does not return).
/** Server comm thread entry: runs the object's loop, then ends the thread. */
export function runUdpServerCommThread(comm: CCUDPGameServerComm) {
  comm.runThreadLoop();
  crtEndThread();
  return; // not reached: crtEndThread does not return
}

// vtable 0x491780
export class CCUDPGameServerComm implements GameCommunication {
    declare socket: number;   // SOCKET, -1 when closed
    declare serverPort: number;
    declare mutex: number;   // mutex HANDLE, 0 when none
    declare threadHandle: number;   // thread handle from _beginthread, -1 on failure
    declare localAddress: SockAddrIn;
    declare serverAddress: SockAddrIn;
    declare serverHostName: string;
    declare nextSendSequence: number;
    declare receiveSequence: number;
    declare queuedGamePacketCount: number;
    declare keepAliveInterval: number;
    declare retryTimeouts: Int32Array;
    declare sendWindow: number;
    declare receiveQueue: CList<CPacketAck>;
    declare sendQueue: CList<CPacketAck>;
    declare gamePacketInbox: CList<CPacketAck>;
    declare messagePacketInbox: CList<CPacket>;   // of CPacketAck and CPacket
    declare awaitingAckList: CList<CPacketAck>;
    declare localPlayerId: number;
    declare maxPlayers: number;
    declare isThreadRunning: number;
    declare isPingEnabled: number;
    declare lastPingTick: number;
    declare roundTripSamples: Int32Array;
    declare pingSentTicks: Int32Array;
    declare pingRingIndex: number;
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_4654b3 at 0x4654b3
    // WSAStartup(1.1), creates the UDP socket, resolves the local host address into localAddress
    // (gethostname/gethostbyname) and binds the socket to port htons(NET_PORT.GAME) (the loop tries only that port).
    // Returns 0 on success (or when the socket already exists),
    // 1 (WSAStartup failed), 2 (wrong Winsock version), 3 (socket/host/bind failure).
    /** WSAStartup, create and bind the UDP socket; returns 0 or an error code. */
    openSocket() {
      // WSADATA (0x190 bytes), raw buffer
      const wsaData = new Uint8Array(0x190);
      let hostEnt: HostEnt | 0 = 0;                            // HOSTENT* (gethostbyname result)
      const hostNameBuf = new Uint8Array(0x100);
      const hostAddr = new Uint8Array(4);                   // copy of the first host address
      if ((this.socket | 0) !== -1) {
        return 0;
      }
      let rc: any = WSAStartup(0x101, wsaData);
      if (rc !== 0) {
        return 1;
      }
      // wVersion low byte
      if (wsaData[0] !== 1 || ((rd16u(wsaData, 0) >> 8) & 0xff) !== 1) {
        WSACleanup();
        return 2;
      }
      rc = socket(2, 2, 0);
      this.socket = rc | 0;
      if ((rc | 0) === -1) {
        WSACleanup();
        return 3;
      }
      let fail = false;
      rc = gethostname(hostNameBuf, 0xff);
      if ((rc | 0) === -1) {
        fail = true;
      } else {
        rc = gethostbyname(hostNameBuf);
        hostEnt = rc;
        if (rc === 0) fail = true;
      }
      if (!fail) {
        this.localAddress.sinFamily = 2;
        // Copies h_addr_list[0] into the address field.
        // UNVERIFIED: HOSTENT is a host object. Destination is a struct field, source a host byte buffer: memmove
        // deserializes the bytes into the struct.
        memmove(fieldPtr(this.localAddress, 4), (hostEnt as HostEnt).h_addr_list[0], int16((hostEnt as HostEnt).h_length));
        memmove(hostAddr, (hostEnt as HostEnt).h_addr_list[0], 4);
        let bound = 0;
        let portNum: number = NET_PORT.GAME;
        do {
          this.localAddress.sinPort = htons(portNum) & 0xffff;
          rc = bind(this.socket, this.localAddress, 0x10);
          if (rc === 0) {
            bound = 1;
          }
          portNum = (portNum & 0xffff0000) | ((portNum + 1) & 0xffff);
          if ((bound) !== 0) break;
        } while ((portNum & 0xffff) < NET_PORT.GAME + 1);
        if ((bound) === 0) {
          fail = true;
        } else {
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
    // hostName 0 = local host. Copies the host name to serverHostName, builds serverAddress (inet_addr of the
    // name, or the local host's first address), queues a join-request CPacketAck through sendPacket, makes the
    // socket non-blocking and starts the network thread (runUdpServerCommThread).
    // Returns 0 on success, 1 (gethostname), 2 (gethostbyname), 3 (inet_addr), 5 (ioctlsocket), 6 (thread start).
    /** Resolve server address, queue hello packet, start the network thread. */
    start(hostName: string | 0, port: number) {
      const hostNameBuf = new Uint8Array(0x100);
      if (hostName !== 0) {
        this.serverHostName = cString(hostName);
      }
      this.serverPort = port | 0;
      memset(this.serverAddress, 0, 0x10);
      this.serverAddress.sinFamily = 2;
      this.serverAddress.sinPort = htons(this.serverPort) & 0xffff;
      let result: any;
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
        // UNVERIFIED: HOSTENT is a host object. Destination is a struct field, source a host byte buffer: memmove
        // deserializes the bytes into the struct.
        memmove(fieldPtr(this.serverAddress, 4), result.h_addr_list[0], int16(result.h_length));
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
    // Under the mutex, pops the first item of gamePacketInbox; if it is a TURN_BEGIN packet ("5 ..."),
    // queuedGamePacketCount is decremented (when nonzero). Returns a new CPacket holding a copy of the item's payload (the item is deleted),
    // or 0 when the inbox is empty. (The original stores the packet through a pointer and returns 1.)
    /** Pops the next queued game packet as a new CPacket, or 0. */
    receiveGamePacket(): CPacket | 0 {
      let result = this.lock();
      if (result === 0) {
        return 0;
      }
      const inPacket = this.gamePacketInbox.moveFirst();
      if (inPacket === 0) {
        this.unlock();
        return 0;
      }
      result = inPacket.isTurnBegin();
      if ((result & 0xffff) !== 0 && this.queuedGamePacketCount !== 0) {
        this.queuedGamePacketCount = (this.queuedGamePacketCount - 1) | 0;
      }
      const packet = new CPacket().initPacket();
      const len = inPacket.getPayloadLength();
      const data = inPacket.getPayloadBuffer();
      packet.setPayloadBytes(data, len);
      this.gamePacketInbox.removeCurrent();
      if ((inPacket as CPacketAck | 0) !== 0) {
        inPacket.destroy(1);
      }
      this.unlock();
      return packet;
    }

    // Original: sub_465897 at 0x465897
    // Same as receiveGamePacket for messagePacketInbox, without the TURN_BEGIN counter.
    /** Pops the next queued control/message packet as a new CPacket, or 0. */
    receiveMessagePacket(): CPacket | 0 {
      const locked = this.lock();
      if (locked === 0) {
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
      if ((inPacket as CPacket | 0) !== 0) {
        inPacket.destroy(1);
      }
      this.unlock();
      return packet;
    }

    // Original: sub_465b81 at 0x465b81
    // Runs on the network thread. Sets isThreadRunning and loops while it is nonzero: under the mutex, sends a ping
    // CPacketAck every 1000 ms when isPingEnabled is set (recorded with recordPingSent), receives all pending
    // datagrams, dispatches the in-order packets (control / message / game), sends the outgoing packets (moving
    // each sent one to the awaiting-ack list) and resends overdue ones; then Sleep(LOOP_SLEEP_MS).
    /** Network thread loop: keep-alives, receive, dispatch, send and resend packets. */
    runThreadLoop() {
      let packet: CPacketAck | 0 = 0;
      let result: any = 1;
      this.isThreadRunning = result;
      if (result === 0) {
        return;
      }
      do {
        result = this.lock();
        if (result !== 0) {
          if (this.isPingEnabled !== 0) {
            result = readTickCount();
            if ((result | 0) > ((this.lastPingTick + PING_INTERVAL_MS) | 0)) {
              let ping = new CPacketAck().initPacketAck();
              if ((ping as CPacketAck | 0) !== 0) {
                result = readTickCount();
                this.lastPingTick = result | 0;
                ping.buildPingRequest(this.localPlayerId & 0xff, result);
                ping.setHeader(0, 0, this.receiveSequence);
                this.transmitToServer(ping);
                this.recordPingSent(this.lastPingTick);
              }
            }
          }
          // receive every pending datagram
          for (let received = this.receiveDatagram(); received !== 0; received = this.receiveDatagram()) {
            this.acceptIncomingPacket(received);
          }
          // dispatch the queued messages
          result = this.popInOrderPacket();
          packet = result;
          if (result !== 0) {
            do {
              result = (packet as CPacketAck).isAckControlMessage();
              if (result !== 0) {
                this.applyControlPacket(packet as CPacketAck);
              } else {
                result = (packet as CPacketAck).isTextControlMessage();
                if (result !== 0) {
                  this.enqueueMessagePacket(packet as CPacketAck);
                } else {
                  this.enqueueGamePacket(packet as CPacketAck);
                }
              }
              result = this.popInOrderPacket();
              packet = result;
            } while (result !== 0);
          }
          // send the outgoing packets, moving each one sent to the awaiting-ack list
          result = this.peekOutgoingPacket();
          packet = result;
          if (result !== 0) {
            for (;;) {
              result = this.transmitToServer(packet as CPacketAck);
              if (result === 0) break;
              this.moveSentToAwaitingAck();
              result = this.peekOutgoingPacket();
              packet = result;
              if (result === 0) break;
            }
          }
          // resend overdue packets
          for (;;) {
            result = this.findPacketToResend();
            packet = result;
            if (result === 0) break;
            result = this.transmitToServer(result);
            if (result === 0) break;
            // empty function
            doNothing();
          }
          this.unlock();
        }
        Sleep(LOOP_SLEEP_MS);
      } while (this.isThreadRunning !== 0);
      // UNVERIFIED: the original returns whatever Sleep left; the only caller ignores it, so nothing is returned
      // here.
      return;
    }

    // Original: sub_465e00 at 0x465e00
    // If isThreadRunning is set, clears it and waits up to 5000 ms for the thread; on WAIT_FAILED logs
    // "CCUDPGameServerComm::Stop wait failed" with GetLastError().
    /** Clear run flag and wait up to 5 s for the network thread. */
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
      return; // the original returns a stale value here, which no caller reads
    }

    // Original: sub_465e43 at 0x465e43
    // Under the mutex, builds a CPacketAck copy of packet stamped with nextSendSequence (then incremented modulo
    // 0xffffffff), id 0 and ack receiveSequence, and appends it to sendQueue. Returns 1, or 0 if the mutex was not acquired.
    /** Wrap packet in a sequenced CPacketAck and queue it for sending. */
    sendPacket(packet: CPacket) {
      const locked = this.lock();
      if (locked === 0) {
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
    // index is read as int16. Stores ms into retryTimeouts[index] when index < 3 (signed 16-bit compare).
    // Only the low 16 bits of the result are meaningful in the original.
    /** Store resend timeout for retry index (0..2). */
    setRetryTimeout(index: number, ms: number) {
      const idx = (index << 16) >> 16;
      if (idx >= 3) {
        // 16-bit result: the index; the upper half is stale in the original.
        return idx;
      }
      // UNVERIFIED: a negative index makes the original write before retryTimeouts (into keepAliveInterval and lower fields);
      // ported literally as an out-of-range Int32Array index.
      this.retryTimeouts[idx] = ms;
      // UNVERIFIED: the original returns the low 16 bits of the object pointer, which cannot be represented; the
      // object itself is returned instead.
      return this;
    }

    // Original: sub_465f33 at 0x465f33
    /** Set keep-alive interval field (default 1500 ms). */
    setKeepAliveInterval(ms: number) {
      this.keepAliveInterval = ms | 0;
      return ms;
    }

    // Original: sub_465f50 at 0x465f50
    /** Set in-flight packet window (default 2). */
    setSendWindow(count: number) {
      this.sendWindow = count | 0;
      return count;
    }

    // Original: sub_465f70 at 0x465f70
    /** Return in-flight packet window. */
    getSendWindow() {
      return this.sendWindow;
    }

    // The game makes these four GameCommunication calls through CGameCommunication's vtable slots 0x34, 0x3c, 0x40
    // and 0x44, but this class has its own vtable (0x491780), whose entries there are the methods below. Its own
    // max-player setter (sub_465fb0) and retry timeout getter (sub_465f00), at slots 0x38 and 0x30, are never called.

    /** Slot 0x34: sets the keep-alive interval, not the player count. */
    setMaxPlayers(count: number) {
      return this.setKeepAliveInterval(count);
    }

    /** Slot 0x3c: sets the send window to the player id. */
    deactivatePlayer(playerId: number) {
      return this.setSendWindow(playerId);
    }

    /** Slot 0x40: the send window. */
    getCommStatus() {
      return this.getSendWindow();
    }

    // Original: sub_466430 at 0x466430 (an empty function)
    /** Slot 0x44: does nothing. */
    getCommError() {
      return; // the original returns a stale value here
    }

    // Original: sub_465fd8 at 0x465fd8
    /** Returns average server round-trip time; player id ignored. */
    getPlayerPing(playerId: number) {
      // playerId is not read.
      return this.getAverageRoundTrip();
    }

    // Original: sub_466334 at 0x466334
    // Signed division. The ping ring is CNetPlayerSlot's (see there).
    /** Average of the PING_RING_SIZE round-trip time samples. */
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
    // Stores timestamp into pingSentTicks[pingRingIndex] and advances pingRingIndex = (pingRingIndex + 1) %
    // PING_RING_SIZE.
    // Returns the division quotient.
    /** Store ping timestamp into the 10-entry ring and advance index. */
    recordPingSent(timestamp: number) {
      this.pingSentTicks[this.pingRingIndex] = timestamp;
      this.pingRingIndex = (this.pingRingIndex + 1) | 0;
      const quotient = (this.pingRingIndex / PING_RING_SIZE) | 0;
      this.pingRingIndex = this.pingRingIndex % PING_RING_SIZE;
      return quotient;
    }

    // Original: sub_466395 at 0x466395
    // Finds the pingSentTicks slot equal to the echoed timestamp; stores now - stamp into the matching
    // roundTripSamples slot and resets the pingSentTicks slot to NO_PING_STAMP. Returns the stored difference, or the last
    // pingSentTicks value read when no slot matches.
    /** Match echoed ping timestamp, store round-trip time sample. */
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
          return value;
        }
        i = i + 1;
      } while (count > i);
      return value;
    }

    // Original: sub_466400 at 0x466400
    /** Deleting destructor; frees memory when flags bit 0 set. */
    destroy(flags: number) {
        this.destructCUDPGameServerComm();
        if ((flags & 1) !== 0) {
          crtOperatorDelete(this);
        }
      return this;
    }

    // Original: sub_465940 at 0x465940
    // Reads up to 0x10a bytes into a new CPacketAck (constructed with the sender SOCKADDR_IN by value) whose
    // sequence/id/ack come from the 9-byte header (ntohl dword, byte, ntohl dword: byte-swapped, unlike the
    // peer-to-peer comm's) and whose payload is the rest.
    // (The original stores the packet through a pointer and returns 1.)
    /** Receives one datagram (recvfrom) as a new CPacketAck; returns it, or 0 when nothing was read. */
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
    /** Releases the comm mutex; returns ReleaseMutex's result. */
    unlock() {
      const result = ReleaseMutex(this.mutex);
      return result;
    }

    // Original: sub_465a30 at 0x465a30
    // Returns 1 if the mutex exists and WaitForSingleObject returns WAIT_OBJECT_0 (0), else 0.
    /** Waits up to 2500 ms for the comm mutex; returns 1 if acquired, else 0. */
    lock() {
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
    // Control message: type 0xb stores the parsed id byte in localPlayerId; type 0xd queues a new "-1 10" CPacket
    // on messagePacketInbox (deleted if the insert fails); 0xe and others do nothing. The packet is always deleted.
    // Returns the last callee's result (tracked below; the only caller ignores it).
    /** Applies a control packet: type 0xb sets own id, 0xd queues a reply message; deletes it. */
    applyControlPacket(packet: CPacketAck) {
      let result = packet.parseControlType();
      if (result === ACK_CONTROL_MSG.JOIN_ACCEPTED) {
        result = packet.readControlPlayerId();
        this.localPlayerId = int8(result);
      } else if (result === ACK_CONTROL_MSG.GAME_FULL) {
        result = new CPacket();
        let newPacket = result;
        if (newPacket !== 0) {
          result = newPacket.initPacket();
          newPacket = result;
        }
        if (newPacket !== 0) {
          result = newPacket.writeGameFullMessage();
          result = this.messagePacketInbox.insertItem(LIST_INSERT.BACK, newPacket);
          if ((result & 0xffff) !== 1 && newPacket !== 0) {
            result = newPacket.destroy(1);
          }
        }
      }
      if ((packet as CPacketAck | 0) !== 0) {
        result = packet.destroy(1);
      }
      return result;
    }

    // Original: sub_465b00 at 0x465b00
    // Returns the last callee's result (the only caller ignores it).
    /** Appends a message packet to the message inbox; deletes it if insert fails. */
    enqueueMessagePacket(packet: CPacketAck) {
      let result: any = this.messagePacketInbox.insertItem(LIST_INSERT.BACK, packet);
      if ((result & 0xffff) !== 1 && (packet as CPacketAck | 0) !== 0) {
        result = packet.destroy(1);
      }
      return result;
    }

    // Original: sub_465b35 at 0x465b35
    // Counts TURN_BEGIN packets ("5 ...") in queuedGamePacketCount. Returns the last callee's result (the only caller
    // ignores it).
    /** Counts TURN_BEGIN packets, appends to the game inbox; deletes it if insert fails. */
    enqueueGamePacket(packet: CPacketAck) {
      let result: any = packet.isTurnBegin();
      if ((result & 0xffff) !== 0) {
        this.queuedGamePacketCount = (this.queuedGamePacketCount + 1) | 0;
      }
      result = this.gamePacketInbox.insertItem(LIST_INSERT.BACK, packet);
      if ((result & 0xffff) !== 1 && (packet as CPacketAck | 0) !== 0) {
        result = packet.destroy(1);
      }
      return result;
    }

    // Original: sub_465d46 at 0x465d46
    // Builds the datagram [htonl(seq) dword, id byte, htonl(ack) dword, payload] in a stack buffer and sendto()s it to
    // serverAddress. On success stamps the packet's send time and returns 1, else 0.
    /** Serializes header+payload and sendto()s it to the server; marks sent, returns 1 on success. */
    transmitToServer(packet: CPacketAck) {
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
      // UNVERIFIED: original can overflow the 0x103-byte tail of the stack buffer here when the payload length
      // exceeds 0x103 (the length is stored unclamped).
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
    // Called from the network thread loop for each received datagram.
    // A type-0xc message (ping reply) is forwarded to recordPingReply with its second number. Otherwise the
    // CPacketAck header is read, awaitingAckList is trimmed, and a packet with a new sequence number is inserted into
    // receiveQueue in order; then receiveSequence is advanced over consecutive items. A duplicate / old packet is
    // deleted.
    /** Handles ping replies, trims acked sends, inserts new packets in sequence order and advances seq. */
    acceptIncomingPacket(packet: CPacketAck) {
      let result: any = packet.isTextControlMessage();
      if (result !== 0) {
        result = packet.getControlMessageType();
        if (result === CONTROL_MSG.PING_REPLY) {
          // UNVERIFIED: when the stamp does not parse, the original uses stack garbage; 0 here.
          return this.recordPingReply(packet.readPingReplyMessage().echoedTick ?? 0);
        }
      }
      const { sequence, ackSequence } = packet.readHeader();
      this.releaseAckedPackets(ackSequence);
      result = isSequenceAtOrBefore(sequence, this.receiveSequence);
      if ((result & 0xffff) === 0) {
        let queued: CPacketAck | 0;
        const queue = this.receiveQueue;
        queued = queue.moveFirst();
        result = queued;
        if (queued !== 0) {
          result = isSequenceBefore(queued.getSequence(), sequence);
          if ((result & 0xffff) !== 0) {
            for (;;) {
              queued = queue.moveNext();
              result = queued;
              if (queued === 0) break;
              result = isSequenceBefore(queued.getSequence(), sequence);
              if ((result & 0xffff) === 0) break;
            }
          }
        }
        let isDuplicate = false;
        if (queued === 0) {
          result = this.receiveQueue.insertItem(LIST_INSERT.BACK, packet);
        } else {
          result = queued.getSequence();
          if ((result | 0) === (sequence | 0)) {
            isDuplicate = true;
          } else {
            result = this.receiveQueue.insertItem(LIST_INSERT.BEFORE, packet);
          }
        }
        if (!isDuplicate) {
          queued = queue.moveFirst();
          result = queued;
          if (queued !== 0) {
            do {
              result = isSequenceSuccessor(queued.getSequence(), this.receiveSequence);
              if ((result & 0xffff) !== 0) {
                this.receiveSequence = (this.receiveSequence + 1) | 0;
                result = Math.floor((this.receiveSequence >>> 0) / 0xffffffff);
                this.receiveSequence = ((this.receiveSequence >>> 0) % 0xffffffff) | 0;
              }
              queued = queue.moveNext();
              result = queued;
            } while (queued !== 0);
          }
          return result;
        }
      }
      if ((packet as CPacketAck | 0) !== 0) {
        result = packet.destroy(1);
      }
      return result;
    }

    // Original: sub_466172 at 0x466172
    /** Removes and returns the head of the receive list if its sequence is due, else 0. */
    popInOrderPacket() {
      const queue = this.receiveQueue;
      const packet = queue.moveFirst();
      if (packet !== 0) {
        const inOrder = isSequenceAtOrBefore(packet.getSequence(), this.receiveSequence);
        if ((inOrder & 0xffff) !== 0) {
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
    // Returns 0 (empty list) or insertItem's result.
    /** Timestamps the outgoing queue head and moves it to the awaiting-ack list. */
    moveSentToAwaitingAck() {
      const sendQ = this.sendQueue;
      const packet = sendQ.moveFirst();
      let result: any = packet;
      if (packet !== 0) {
        packet.stampSendTimes();
        sendQ.removeCurrent();
        result = this.awaitingAckList.insertItem(LIST_INSERT.BACK, packet);
      }
      return result;
    }

    // Original: sub_466221 at 0x466221
    // Signed time compare.
    /** Returns the first awaiting-ack packet older than RESEND_AFTER_MS (re-timestamped), else 0. */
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
    // Returns the last navigate / isSequenceAtOrBefore result.
    /** Removes awaiting-ack packets whose sequence is <= the acknowledged sequence. */
    releaseAckedPackets(ackSequence: number) {
      const list = this.awaitingAckList;
      let packet = list.moveFirst();
      let result: any = packet;
      if (packet !== 0) {
        result = isSequenceAtOrBefore(packet.getSequence(), ackSequence);
        if ((result & 0xffff) !== 0) {
          for (;;) {
            list.removeCurrent();
            packet = list.moveFirst();
            result = packet;
            if (packet === 0) break;
            result = isSequenceAtOrBefore(packet.getSequence(), ackSequence);
            if ((result & 0xffff) === 0) break;
          }
        }
      }
      return result;
    }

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
        const idx = (i << 16) >> 16;
        this.roundTripSamples[idx] = INITIAL_ROUND_TRIP_MS;
        this.pingSentTicks[idx] = NO_PING_STAMP;
        i = (i + 1) & 0xffff;
      } while (i < PING_RING_SIZE);
      this.nextSendSequence = 1;
      this.receiveSequence = 0;
      this.queuedGamePacketCount = 0;
      return this;
    }

    // Original: sub_4652f1 at 0x4652f1
    // Stops the thread, drains the five queues (deleting each item), closes the socket and the mutex, then destroys
    // the five CLists.
    /** Destructor (CCUDPGameServerComm); does not free the object. */
    destructCUDPGameServerComm(): void {
      setClass(this, CCUDPGameServerComm);
      CCUDPGameServerComm.prototype.stop.call(this);
      // receiveQueue
      const recvQueue = this.receiveQueue;
      let item: CPacket | 0 = recvQueue.moveFirst();
      if (item !== 0) {
        do {
          recvQueue.removeCurrent();
          if ((item as CPacket | 0) !== 0) {
            item.destroy(1);
          }
          item = recvQueue.moveFirst();
        } while (item !== 0);
      }
      // gamePacketInbox
      const gameInbox = this.gamePacketInbox;
      item = gameInbox.moveFirst();
      if (item !== 0) {
        do {
          gameInbox.removeCurrent();
          if ((item as CPacket | 0) !== 0) {
            item.destroy(1);
          }
          item = gameInbox.moveFirst();
        } while (item !== 0);
      }
      // messagePacketInbox
      const msgInbox = this.messagePacketInbox;
      item = msgInbox.moveFirst();
      if (item !== 0) {
        do {
          msgInbox.removeCurrent();
          if ((item as CPacket | 0) !== 0) {
            item.destroy(1);
          }
          item = msgInbox.moveFirst();
        } while (item !== 0);
      }
      // sendQueue
      const sendQ = this.sendQueue;
      item = sendQ.moveFirst();
      if (item !== 0) {
        do {
          sendQ.removeCurrent();
          if ((item as CPacket | 0) !== 0) {
            item.destroy(1);
          }
          item = sendQ.moveFirst();
        } while (item !== 0);
      }
      // awaitingAckList
      const ackList = this.awaitingAckList;
      item = ackList.moveFirst();
      if (item !== 0) {
        do {
          ackList.removeCurrent();
          if ((item as CPacket | 0) !== 0) {
            item.destroy(1);
          }
          item = ackList.moveFirst();
        } while (item !== 0);
      }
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
      return; // the original returns a stale value here
    }
}

