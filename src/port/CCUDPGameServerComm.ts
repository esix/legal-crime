// Client side of the UDP game connection to the game server: a reliable, sequenced packet channel over a UDP
// socket. A network thread sends keep-alives, receives datagrams, orders them by sequence number, resends
// unacknowledged packets and fills the game and message inboxes. All queues are guarded by a mutex.
// Original: vtable 0x491780, size 0x208, root class.
// <imports>
import { initLayout, zeroInit } from "../runtime/layouts.js";
import { fieldPtr, int16, localRef, pack16, rd16u, rd32, ult, wr32 } from "../runtime/mem.js";
import { CloseHandle, CreateMutexA, GetLastError, Ordinal_WSOCK32_10, Ordinal_WSOCK32_115, Ordinal_WSOCK32_116, Ordinal_WSOCK32_14, Ordinal_WSOCK32_15, Ordinal_WSOCK32_17, Ordinal_WSOCK32_2, Ordinal_WSOCK32_20, Ordinal_WSOCK32_23, Ordinal_WSOCK32_3, Ordinal_WSOCK32_52, Ordinal_WSOCK32_57, Ordinal_WSOCK32_8, Ordinal_WSOCK32_9, ReleaseMutex, Sleep, WaitForSingleObject } from "../runtime/win32.js";
import { CPacket, CPacketAck, setClass } from "./classes.ts";
import { crtBeginThread, crtEndThread, crtOperatorDelete, memmove, memset, strcpy } from "./crt.js";
import { readTickCount } from "./gameTime.js";
import { isSequenceAtOrBefore, isSequenceBefore, isSequenceSuccessor } from "./packets.js";
import { setSocketNonBlocking } from "./sockets.js";
import { appendErrorLog } from "./textLog.js";
import { doNothing } from "./trivial.js";
// </imports>

// Original: sub_4654a1 at 0x4654a1
// Thread procedure started by start(). Runs the receive/send loop, then _endthread (does not return).
/** Server comm thread entry: runs the object's loop, then ends the thread. */
export function runUdpServerCommThread(comm: any) {
  comm.runThreadLoop();
  crtEndThread();
  return;
  // not reached: crtEndThread does not return
}

// vtable 0x491780
export class CCUDPGameServerComm {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_4654b3 at 0x4654b3
    // WSAStartup(1.1), creates the UDP socket, resolves the local host address into localAddress
    // (gethostname/gethostbyname) and binds the socket to port htons(0x2a08) (the loop tries only 0x2a08). Returns 0 on success (or when the socket already exists),
    // 1 (WSAStartup failed), 2 (wrong Winsock version), 3 (socket/host/bind failure).
    /** WSAStartup, create and bind the UDP socket; returns 0 or an error code. */
    openSocket() {
      // WSADATA (0x190 bytes), raw buffer
      const wsaData = new Uint8Array(0x190);
      let hostEnt: any = 0;                                    // HOSTENT* (gethostbyname result)
      const hostNameBuf = new Uint8Array(0x100);
      const hostAddr = new Uint8Array(4);                   // copy of the first host address
      if ((this.socket | 0) !== -1) {
        return 0;
      }
      let rc: any = Ordinal_WSOCK32_115(0x101, wsaData);
      if (rc !== 0) {
        return 1;
      }
      // wVersion low byte
      if (wsaData[0] !== 1 || ((rd16u(wsaData, 0) >> 8) & 0xff) !== 1) {
        Ordinal_WSOCK32_116();
        return 2;
      }
      rc = Ordinal_WSOCK32_23(2, 2, 0);
      this.socket = rc | 0;
      if ((rc | 0) === -1) {
        Ordinal_WSOCK32_116();
        return 3;
      }
      let fail = false;
      rc = Ordinal_WSOCK32_57(hostNameBuf, 0xff);
      if ((rc | 0) === -1) {
        fail = true;
      } else {
        rc = Ordinal_WSOCK32_52(hostNameBuf);
        hostEnt = rc;
        if (rc === 0) fail = true;
      }
      if (!fail) {
        this.localAddress.field_0x0 = 2;
        // Copies h_addr_list[0] into the address field.
        // UNVERIFIED: HOSTENT is a host object. Destination is a struct field, source a host byte buffer: memmove
        // deserializes the bytes into the struct.
        memmove(fieldPtr(this.localAddress, 4), hostEnt.field_0xc[0], int16(hostEnt.field_0xa));
        memmove(hostAddr, hostEnt.field_0xc[0], 4);
        let bound = 0;
        let portNum = 0x2a08;
        do {
          this.localAddress.field_0x2 = Ordinal_WSOCK32_9(portNum) & 0xffff;
          rc = Ordinal_WSOCK32_2(this.socket, this.localAddress, 0x10);
          if (rc === 0) {
            bound = 1;
          }
          portNum = (portNum & 0xffff0000) | ((portNum + 1) & 0xffff);
          if ((bound) !== 0) break;
        } while ((portNum & 0xffff) < 0x2a09);
        if ((bound) === 0) {
          fail = true;
        } else {
          // ntohs reads only the low 16 bits, so the port word is passed.
          rc = Ordinal_WSOCK32_15(this.localAddress.field_0x2);
          if ((rc & 0xffff) > 0x2a08) {
            rc = Ordinal_WSOCK32_15(this.localAddress.field_0x2) & 0xffff;
            // "Default port is not selected!"
            appendErrorLog("Default port is not selected!", rc);
          }
          return 0;
        }
      }
      Ordinal_WSOCK32_3(this.socket);
      Ordinal_WSOCK32_116();
      return 3;
    }

    // Original: sub_465657 at 0x465657
    /** Returns 1 if the mutex handle exists (comm initialised). */
    isOpen() {
      const result = (ult(this.mutex, 1) ? -1 : 0) + 1;
      return result;
    }

    // Original: sub_465670 at 0x465670
    // hostName 0 = local host. Copies the host name to serverHostName, builds serverAddress (inet_addr of the
    // name, or the local host's first address), queues a join-request CPacketAck through sendPacket, makes the
    // socket non-blocking and starts the network thread (runUdpServerCommThread).
    // Returns 0 on success, 1 (gethostname), 2 (gethostbyname), 3 (inet_addr), 5 (ioctlsocket), 6 (thread start).
    /** Resolve server address, queue hello packet, start the network thread. */
    start(hostName: any, port: any) {
      let joinPacket: any = 0;
      const hostNameBuf = new Uint8Array(0x100);
      if (hostName !== 0) {
        // UNVERIFIED: original can overflow serverHostName (char[0x100]) here.
        strcpy(this.serverHostName, hostName);
      }
      this.serverPort = port | 0;
      memset(this.serverAddress, 0, 0x10);
      this.serverAddress.field_0x0 = 2;
      this.serverAddress.field_0x2 = Ordinal_WSOCK32_9(this.serverPort) & 0xffff;
      let result: any;
      if (hostName !== 0) {
        this.serverAddress.field_0x4 = Ordinal_WSOCK32_10(this.serverHostName) >>> 0;
      } else {
        result = Ordinal_WSOCK32_57(hostNameBuf, 0xff);
        if ((result | 0) === -1) {
          return 1;
        }
        result = Ordinal_WSOCK32_52(hostNameBuf);
        if (result === 0) {
          return 2;
        }
        // Copies h_addr_list[0] into the address field.
        // UNVERIFIED: HOSTENT is a host object. Destination is a struct field, source a host byte buffer: memmove
        // deserializes the bytes into the struct.
        memmove(fieldPtr(this.serverAddress, 4), result.field_0xc[0], int16(result.field_0xa));
      }
      if ((this.serverAddress.field_0x4 | 0) === -1) {
        return 3;
      }
      result = new CPacketAck();
      joinPacket = result;
      joinPacket = result.initPacketAck();
      joinPacket.buildJoinRequest();
      this.sendPacket(joinPacket);
      result = setSocketNonBlocking(this.socket);
      if ((result | 0) === -1) {
        return 5;
      }
      // thread procedure address (runUdpServerCommThread)
      result = crtBeginThread(0x4654a1, 0, this);
      this.threadHandle = result | 0;
      if ((result | 0) === -1) {
        Ordinal_WSOCK32_3(this.socket);
        Ordinal_WSOCK32_116();
        this.socket = -1;
        return 6;
      }
      return 0;
    }

    // Original: sub_4657d0 at 0x4657d0
    // Under the mutex, pops the first item of gamePacketInbox; if it is a "5 " packet, queuedGamePacketCount is
    // decremented (when nonzero). *outPacket = a new CPacket holding a copy of the item's payload; the item is deleted.
    // Returns 1 if an item was taken, else 0.
    /** Pop next queued game ("5 ") packet as a new CPacket; returns 1 if taken. */
    receiveGamePacket(outPacket: any) {
      let result = this.lock();
      if (result === 0) {
        return 0;
      }
      const inPacket = this.gamePacketInbox.moveFirst();
      if (inPacket === 0) {
        this.unlock();
        return 0;
      }
      result = inPacket.isTurnSequenceMessage();
      if ((result & 0xffff) !== 0 && this.queuedGamePacketCount !== 0) {
        this.queuedGamePacketCount = (this.queuedGamePacketCount - 1) | 0;
      }
      let packet = new CPacket().initPacket();
      outPacket.set(packet);
      const len = inPacket.getPayloadLength();
      const data = inPacket.getPayloadBuffer();
      outPacket.get().setPayloadBytes(data, len);
      this.gamePacketInbox.removeCurrent();
      if (inPacket !== 0) {
        inPacket.destroy(1);
      }
      this.unlock();
      return 1;
    }

    // Original: sub_465897 at 0x465897
    // Same as receiveGamePacket for messagePacketInbox, without the "5 " counter. Returns 1 if an item was taken, else 0.
    /** Pop next queued control/message packet as a new CPacket; returns 1 if taken. */
    receiveMessagePacket(outPacket: any) {
      let locked = this.lock();
      if (locked === 0) {
        return 0;
      }
      const inbox = this.messagePacketInbox;
      const inPacket = inbox.moveFirst();
      if (inPacket === 0) {
        this.unlock();
        return 0;
      }
      let packet = new CPacket().initPacket();
      outPacket.set(packet);
      const len = inPacket.getPayloadLength();
      const data = inPacket.getPayloadBuffer();
      outPacket.get().setPayloadBytes(data, len);
      inbox.removeCurrent();
      if (inPacket !== 0) {
        inPacket.destroy(1);
      }
      this.unlock();
      return 1;
    }

    // Original: sub_465b81 at 0x465b81
    // Runs on the network thread. Sets isThreadRunning and loops while it is nonzero: under the mutex, sends a ping
    // CPacketAck every 1000 ms when isPingEnabled is set (recorded with recordPingSent), receives all pending
    // datagrams, dispatches the in-order packets (control / message / game), sends the outgoing packets (moving
    // each sent one to the awaiting-ack list) and resends overdue ones; then Sleep(10).
    /** Network thread loop: keep-alives, receive, dispatch, send and resend packets. */
    runThreadLoop() {
      const packetRef = localRef(0);                         // packet pointer (out-param of receiveDatagram, then plain local)
      let result = 1;
      this.isThreadRunning = result;
      if (result === 0) {
        return;
      }
      do {
        result = this.lock();
        if (result !== 0) {
          if (this.isPingEnabled !== 0) {
            result = readTickCount();
            if ((result | 0) > ((this.lastPingTick + 0x3e8) | 0)) {
              let ping = new CPacketAck().initPacketAck();
              if (ping !== 0) {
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
          result = this.receiveDatagram(packetRef);
          if (result !== 0) {
            do {
              this.acceptIncomingPacket(packetRef.get());
              result = this.receiveDatagram(packetRef);
            } while (result !== 0);
          }
          // dispatch the queued messages
          result = this.popInOrderPacket();
          packetRef.set(result);
          if (result !== 0) {
            do {
              result = packetRef.get().isAckControlMessage();
              if (result !== 0) {
                this.applyControlPacket(packetRef.get());
              } else {
                result = packetRef.get().isTextControlMessage();
                if (result !== 0) {
                  this.enqueueMessagePacket(packetRef.get());
                } else {
                  this.enqueueGamePacket(packetRef.get());
                }
              }
              result = this.popInOrderPacket();
              packetRef.set(result);
            } while (result !== 0);
          }
          // send the outgoing packets, moving each one sent to the awaiting-ack list
          result = this.peekOutgoingPacket();
          packetRef.set(result);
          if (result !== 0) {
            for (;;) {
              result = this.transmitToServer(packetRef.get());
              if (result === 0) break;
              this.moveSentToAwaitingAck();
              result = this.peekOutgoingPacket();
              packetRef.set(result);
              if (result === 0) break;
            }
          }
          // resend overdue packets
          for (;;) {
            result = this.findPacketToResend();
            packetRef.set(result);
            if (result === 0) break;
            result = this.transmitToServer(result);
            if (result === 0) break;
            // empty function
            doNothing();
          }
          this.unlock();
        }
        Sleep(0xa);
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
        const waitResult = WaitForSingleObject(this.threadHandle, 0x1388);
        if ((waitResult | 0) === -1) {
          const err = GetLastError();
          // "CCUDPGameServerComm::Stop wait failed"
          appendErrorLog("CCUDPGameServerComm::Stop wait failed", err);
        }
      }
      return;
      // the original returns a stale value here, which no caller reads
    }

    // Original: sub_465e43 at 0x465e43
    // Under the mutex, builds a CPacketAck copy of packet stamped with nextSendSequence (then incremented modulo
    // 0xffffffff), id 0 and ack receiveSequence, and appends it to sendQueue. Returns 1, or 0 if the mutex was not acquired.
    /** Wrap packet in a sequenced CPacketAck and queue it for sending. */
    sendPacket(packet: any) {
      const locked = this.lock();
      if (locked === 0) {
        return 0;
      }
      let ackPacket = new CPacketAck().initPacketAck();
      ackPacket.assignPayloadFrom(packet);
      ackPacket.setHeader(this.nextSendSequence, 0, this.receiveSequence);
      this.nextSendSequence = (this.nextSendSequence + 1) | 0;
      this.nextSendSequence = ((this.nextSendSequence >>> 0) % 0xffffffff) | 0;
      this.sendQueue.insertItem(8, ackPacket);
      this.unlock();
      return 1;
    }

    // Original: sub_465ed7 at 0x465ed7
    // index is read as int16. Stores ms into retryTimeouts[index] when index < 3 (signed 16-bit compare).
    // Only the low 16 bits of the result are meaningful in the original.
    /** Store resend timeout for retry index (0..2). */
    setRetryTimeout(index: any, ms: any) {
      const slot = (index << 16) >> 16;
      if (slot >= 3) {
        // 16-bit result: the index; the upper half is stale in the original.
        return slot;
      }
      // UNVERIFIED: a negative index makes the original write before retryTimeouts (into keepAliveInterval and lower fields);
      // ported literally as an out-of-range Int32Array index.
      this.retryTimeouts[slot] = ms;
      // UNVERIFIED: the original returns the low 16 bits of the object pointer, which cannot be represented; the
      // object itself is returned instead.
      return this;
    }

    // Original: sub_465f00 at 0x465f00
    // index is read as int16. Returns retryTimeouts[index] when index < 2 (signed compare), else retryTimeouts[2].
    /** Return resend timeout for retry index, clamped to entry 2. */
    getRetryTimeout(index: any) {
      const idx = (index << 16) >> 16;
      if (idx < 2) {
        // UNVERIFIED: a negative index makes the original read before retryTimeouts; ported literally.
        return this.retryTimeouts[idx];
      }
      return this.retryTimeouts[2];
    }

    // Original: sub_465f33 at 0x465f33
    /** Set keep-alive interval field (default 1500 ms). */
    setKeepAliveInterval(ms: any) {
      this.keepAliveInterval = ms | 0;
      return ms;
    }

    // Original: sub_465f50 at 0x465f50
    /** Set in-flight packet window (default 2). */
    setSendWindow(count: any) {
      this.sendWindow = count | 0;
      return count;
    }

    // Original: sub_465f70 at 0x465f70
    /** Return in-flight packet window. */
    getSendWindow() {
      return this.sendWindow;
    }

    // Original: sub_465f84 at 0x465f84
    // The word is merged into the low half of the default 2, i.e. zero-extended.
    /** Returns max-player word read under the mutex, 2 if lock fails. */
    getMaxPlayers() {
      let result = 2;
      const locked = this.lock();
      if (locked !== 0) {
        result = (result & 0xffff0000) | (this.maxPlayers & 0xffff);
        this.unlock();
      }
      return result;
    }

    // Original: sub_465fb0 at 0x465fb0
    // Returns lock()'s 0, or unlock()'s result.
    /** Store max-player word under the mutex. */
    setMaxPlayers(count: any) {
      let result = this.lock();
      if (result !== 0) {
        this.maxPlayers = (count << 16) >> 16;
        result = this.unlock();
      }
      return result;
    }

    // Original: sub_465fd8 at 0x465fd8
    /** Returns average server round-trip time; player id ignored. */
    getPlayerPing(playerId: any) {
      // playerId is not read.
      return this.getAverageRoundTrip();
    }

    // Original: sub_466306 at 0x466306
    // Also 0 when the mutex wait fails.
    /** Returns 1 under the mutex when queued "5 " game packet count is nonzero. */
    hasQueuedGamePackets() {
      let result = 0;
      const locked = this.lock();
      if (locked !== 0) {
        if (this.queuedGamePacketCount !== result) {
          result = 1;
        }
        this.unlock();
      }
      return result;
    }

    // Original: sub_466334 at 0x466334
    // Signed division.
    /** Average of the 10 round-trip time samples. */
    getAverageRoundTrip() {
      let sum = 0;
      let i = 0;
      const count = 10;
      do {
        sum = (sum + this.roundTripSamples[i]) | 0;
        i = i + 1;
      } while (count > i);
      return (sum / 10) | 0;
    }

    // Original: sub_466368 at 0x466368
    // Stores timestamp into pingSentTicks[pingRingIndex] and advances pingRingIndex = (pingRingIndex + 1) % 10.
    // Returns the division quotient.
    /** Store ping timestamp into the 10-entry ring and advance index. */
    recordPingSent(timestamp: any) {
      let result = timestamp;
      const slot = this.pingRingIndex;
      this.pingSentTicks[slot] = result;
      this.pingRingIndex = (this.pingRingIndex + 1) | 0;
      result = (this.pingRingIndex / 10) | 0;
      this.pingRingIndex = this.pingRingIndex % 10;
      return result;
    }

    // Original: sub_466395 at 0x466395
    // Finds the pingSentTicks slot equal to the echoed timestamp; stores now - stamp into the matching
    // roundTripSamples slot and resets the pingSentTicks slot to -1000. Returns the stored difference, or the last
    // pingSentTicks value read when no slot matches.
    /** Match echoed ping timestamp, store round-trip time sample. */
    recordPingReply(timestamp: any) {
      let i = 0;
      const count = 10;
      let value;
      do {
        value = this.pingSentTicks[i];
        if ((value | 0) === (timestamp | 0)) {
          const now = readTickCount();
          const slot = i;
          value = (now - this.pingSentTicks[slot]) | 0;
          this.roundTripSamples[slot] = value;
          this.pingSentTicks[slot] = -1000;
          return value;
        }
        i = i + 1;
      } while (count > i);
      return value;
    }

    // Original: sub_466400 at 0x466400
    /** Deleting destructor; frees memory when flags bit 0 set. */
    destroy(flags: any) {
        this.destructCUDPGameServerComm();
        if ((flags & 1) !== 0) {
          crtOperatorDelete(this);
        }
      return this;
    }

    // Original: sub_466430 at 0x466430
    /** Empty stub; argument ignored. */
    setServerOption(value: any) {
      return; // the original returns a stale value here
    }

    // Original: sub_466440 at 0x466440
    /** Stub that always returns 1. */
    isServerConnected() {
      return 1;
    }

    // Original: sub_465940 at 0x465940
    // Reads up to 0x10a bytes; on success *outPacket = a new CPacketAck (constructed with the sender SOCKADDR_IN by
    // value) whose sequence/id/ack come from the 9-byte header (ntohl dword, byte, ntohl dword) and whose payload is
    // the rest. Returns 1 when a packet was taken, else 0.
    /** recvfrom one datagram into a new CPacketAck (*outPacket); returns 1 if one was read, else 0. */
    receiveDatagram(outPacket: any) {
      const fromLen = localRef(0x10);
      const fromAddr = zeroInit({}, 'SOCKADDR_IN');         // sender address
      const recvBuf = new Uint8Array(0x10a);
      let playerId = 0;                                      // header byte
      const bytesRead = Ordinal_WSOCK32_17(this.socket, recvBuf, 0x10a, 0, fromAddr, fromLen) | 0;
      if (bytesRead <= 0) {
        return 0;
      }
      let value = new CPacketAck().initPacketAckFromAddr(pack16(fromAddr.field_0x0, fromAddr.field_0x2), fromAddr.field_0x4 | 0,
        rd32(fromAddr.field_0x8, 0), rd32(fromAddr.field_0x8, 4));
      outPacket.set(value);
      if (value === 0) {
        return 0;
      }
      value = Ordinal_WSOCK32_14(rd32(recvBuf, 0));
      playerId = recvBuf[4];
      const ackNumber = Ordinal_WSOCK32_14(rd32(recvBuf, 5));
      // In the original the upper three bytes of the id argument are uninitialised; setHeader reads only the low
      // byte, so the byte is passed.
      outPacket.get().setHeader(value, playerId, ackNumber);
      if (bytesRead > 9) {
        outPacket.get().setPayloadBytes(recvBuf.subarray(9), (bytesRead - 9) | 0);
      }
      return 1;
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
        result = WaitForSingleObject(result, 0x9c4);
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
    applyControlPacket(packet: any) {
      let result = packet.parseControlType();
      if (result === 0xb) {
        const idRef = localRef(0);                        // byte out-param, always written by the callee
        result = packet.readControlPlayerId(idRef);
        result = (result & ~0xff) | (idRef.get() & 0xff);
        this.localPlayerId = ((result & 0xff) << 24) >> 24;
      } else if (result === 0xd) {
        result = new CPacket();
        let newPacket = result;
        if (newPacket !== 0) {
          result = newPacket.initPacket();
          newPacket = result;
        }
        if (newPacket !== 0) {
          result = newPacket.writeControlMessage10();
          result = this.messagePacketInbox.insertItem(8, newPacket);
          if ((result & 0xffff) !== 1 && newPacket !== 0) {
            result = newPacket.destroy(1);
          }
        }
      }
      if (packet !== 0) {
        result = packet.destroy(1);
      }
      return result;
    }

    // Original: sub_465b00 at 0x465b00
    // Returns the last callee's result (the only caller ignores it).
    /** Appends a message packet to the message inbox; deletes it if insert fails. */
    enqueueMessagePacket(packet: any) {
      let result = this.messagePacketInbox.insertItem(8, packet);
      if ((result & 0xffff) !== 1 && packet !== 0) {
        result = packet.destroy(1);
      }
      return result;
    }

    // Original: sub_465b35 at 0x465b35
    // Counts "5 " packets in queuedGamePacketCount. Returns the last callee's result (the only caller ignores it).
    /** Counts "5 " packets, appends to the game inbox; deletes it if insert fails. */
    enqueueGamePacket(packet: any) {
      let result: any = packet.isTurnSequenceMessage();
      if ((result & 0xffff) !== 0) {
        result = this;
        result.field_0x13c = (result.field_0x13c + 1) | 0;
      }
      result = this.gamePacketInbox.insertItem(8, packet);
      if ((result & 0xffff) !== 1 && packet !== 0) {
        result = packet.destroy(1);
      }
      return result;
    }

    // Original: sub_465d46 at 0x465d46
    // Builds the datagram [htonl(seq) dword, id byte, htonl(ack) dword, payload] in a stack buffer and sendto()s it to
    // serverAddress. On success stamps the packet's send time and returns 1, else 0.
    /** Serializes header+payload and sendto()s it to the server; marks sent, returns 1 on success. */
    transmitToServer(packet: any) {
      const sendBuf = new Uint8Array(0x10c);
      let value = packet.getSequence();
      value = Ordinal_WSOCK32_8(value);
      wr32(sendBuf, 0, value);
      value = packet.getPlayerId();
      sendBuf[4] = value & 0xff;
      value = packet.getAckNumber();
      value = Ordinal_WSOCK32_8(value);
      wr32(sendBuf, 5, value);
      const len = packet.getPayloadLength();
      const data = packet.getPayloadBuffer();
      // UNVERIFIED: original can overflow the 0x103-byte tail of the stack buffer here when the payload length
      // exceeds 0x103 (the length is stored unclamped).
      memmove(sendBuf.subarray(9), data, len);
      const n = (packet.getPayloadLength() + 9) | 0;
      value = Ordinal_WSOCK32_20(this.socket, sendBuf, n, 0, this.serverAddress, 0x10);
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
    acceptIncomingPacket(packet: any) {
      let result = packet.isTextControlMessage();
      if (result !== 0) {
        result = packet.getControlMessageType();
        if (result === 0xc) {
          const pingIdRef = localRef(0);
          const pingTickRef = localRef(0);
          packet.readPingReplyMessage(pingIdRef, pingTickRef);
          return this.recordPingReply(pingTickRef.get());
        }
      }
      const seqRef = localRef(0);                         // dword
      const idRef = localRef(0);                         // byte
      const ackRef = localRef(0);                         // dword
      packet.readHeader(seqRef, idRef, ackRef);
      this.releaseAckedPackets(ackRef.get());
      result = isSequenceAtOrBefore(seqRef.get(), this.receiveSequence);
      if ((result & 0xffff) === 0) {
        let queued;
        let list = this.receiveQueue;
        const queue = list;
        queued = list.moveFirst();
        result = queued;
        if (queued !== 0) {
          result = isSequenceBefore(queued.getSequence(), seqRef.get());
          if ((result & 0xffff) !== 0) {
            for (;;) {
              queued = queue.moveNext();
              result = queued;
              if (queued === 0) break;
              result = isSequenceBefore(queued.getSequence(), seqRef.get());
              if ((result & 0xffff) === 0) break;
            }
          }
        }
        let goto_46615a = false;
        if (queued === 0) {
          result = this.receiveQueue.insertItem(8, packet);
        } else {
          result = queued.getSequence();
          if ((result | 0) === (seqRef.get() | 0)) {
            goto_46615a = true;
          } else {
            result = this.receiveQueue.insertItem(6, packet);
          }
        }
        if (!goto_46615a) {
          list = this.receiveQueue;
          const queue2 = list;
          queued = list.moveFirst();
          result = queued;
          if (queued !== 0) {
            do {
              result = isSequenceSuccessor(queued.getSequence(), this.receiveSequence);
              if ((result & 0xffff) !== 0) {
                this.receiveSequence = (this.receiveSequence + 1) | 0;
                result = Math.floor((this.receiveSequence >>> 0) / 0xffffffff);
                this.receiveSequence = ((this.receiveSequence >>> 0) % 0xffffffff) | 0;
              }
              queued = queue2.moveNext();
              result = queued;
            } while (queued !== 0);
          }
          return result;
        }
      }
      if (packet !== 0) {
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
      let result = packet;
      if (packet !== 0) {
        packet.stampSendTimes();
        sendQ.removeCurrent();
        result = this.awaitingAckList.insertItem(8, packet);
      }
      return result;
    }

    // Original: sub_466221 at 0x466221
    // Signed time compare.
    /** Returns the first awaiting-ack packet older than 1500 ms (re-timestamped), else 0. */
    findPacketToResend() {
      const ackList = this.awaitingAckList;
      let packet = ackList.moveFirst();
      if (packet === 0) {
        return 0;
      }
      for (;;) {
        const now = readTickCount();
        const t = packet.getLastSendTick();
        const lim = (t + 0x5dc) | 0;
        if ((now | 0) > lim) break;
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
    releaseAckedPackets(ackSequence: any) {
      const list = this.awaitingAckList;
      let packet = list.moveFirst();
      let result = packet;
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
    initCUDPGameServerComm(): any {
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
      this.serverHostName[0] = 0;
      this.keepAliveInterval = 0x5dc;
      this.retryTimeouts[0] = 0x63;
      this.retryTimeouts[1] = 0x7d0;
      this.retryTimeouts[2] = 0x7d0;
      this.sendWindow = 2;
      this.localPlayerId = 0;
      this.maxPlayers = 2;
      this.isPingEnabled = 1;
      this.lastPingTick = -1000;
      let i = 0;
      do {
        const idx = (i << 16) >> 16;
        this.roundTripSamples[idx] = 0x3e8;
        this.pingSentTicks[idx] = -1000;
        i = (i + 1) & 0xffff;
      } while (i < 0xa);
      this.nextSendSequence = 1;
      this.receiveSequence = 0;
      this.queuedGamePacketCount = 0;
      return this;
    }

    // Original: sub_4652f1 at 0x4652f1
    // Stops the thread, drains the five queues (deleting each item), closes the socket and the mutex, then destroys
    // the five CLists.
    /** Destructor (CCUDPGameServerComm); does not free the object. */
    destructCUDPGameServerComm(): any {
      setClass(this, CCUDPGameServerComm);
      CCUDPGameServerComm.prototype.stop.call(this);
      // receiveQueue
      const recvQueue = this.receiveQueue;
      let item = recvQueue.moveFirst();
      if (item !== 0) {
        do {
          recvQueue.removeCurrent();
          if (item !== 0) {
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
          if (item !== 0) {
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
          if (item !== 0) {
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
          if (item !== 0) {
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
          if (item !== 0) {
            item.destroy(1);
          }
          item = ackList.moveFirst();
        } while (item !== 0);
      }
      const sock = this.socket;
      if ((sock | 0) !== -1) {
        Ordinal_WSOCK32_3(sock);
        this.socket = -1;
      }
      const h = this.mutex;
      if (h !== 0) {
        CloseHandle(h);
        this.mutex = 0;
      }
      this.awaitingAckList.destroyList();
      this.messagePacketInbox.destroyList();
      this.gamePacketInbox.destroyList();
      this.sendQueue.destroyList();
      this.receiveQueue.destroyList();
      return;
      // the original returns a stale value here
    }

    vt8(...args: any[]): any { return (this as any).getPlayerPing(...args); }   // call sites not yet resolved

    vt10(...args: any[]): any { return (this as any).isOpen(...args); }   // call sites not yet resolved

    vt14(...args: any[]): any { return (this as any).start(...args); }   // call sites not yet resolved

    vt30(...args: any[]): any { return (this as any).getRetryTimeout(...args); }   // call sites not yet resolved

    vt34(...args: any[]): any { return (this as any).setKeepAliveInterval(...args); }   // call sites not yet resolved

    vt38(...args: any[]): any { return (this as any).setMaxPlayers(...args); }   // call sites not yet resolved

    vt3c(...args: any[]): any { return (this as any).setSendWindow(...args); }   // call sites not yet resolved

    vt40(...args: any[]): any { return (this as any).getSendWindow(...args); }   // call sites not yet resolved

    vt44(...args: any[]): any { return (this as any).setServerOption(...args); }   // call sites not yet resolved

    vt58(...args: any[]): any { return (this as any).getAverageRoundTrip(...args); }   // call sites not yet resolved
}

