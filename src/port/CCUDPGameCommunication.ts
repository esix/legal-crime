// The peer-to-peer comm: the UDP implementation of CGameCommunication for network play without a game server (see
// the network map in CGameCommunication.ts). A socket, a receive thread (runThreadLoop) and a mutex guarding the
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
import { fieldPtr, int16, int8, localRef, pack16, rd16u, rd32, uint8, wr32 } from "../runtime/mem.ts";
import { CloseHandle, CreateMutexA, GetLastError, ReleaseMutex, Sleep, WSACleanup, WSAStartup, WaitForSingleObject, bind, closesocket, gethostbyname, gethostname, htons, inet_addr, ntohs, recvfrom, sendto, socket } from "../runtime/win32.ts";
import { ACK_CONTROL_MSG, CGameCommunication, CNetPlayerSlot, CONTROL_MSG, CPacket, CPacketAck, setClass, SockAddrIn } from "./classes.ts";
import { cString, crtBeginThread, crtEndThread, crtOperatorDelete, memmove, memset } from "./crt.ts";
import { readTickCount } from "./gameTime.ts";
import { LIST_INSERT } from "./ids.ts";
import { NET_PORT, setSocketNonBlocking } from "./sockets.ts";
import { appendErrorLog } from "./textLog.ts";
import type { CList, GameCommunication, HostEnt } from "./classes.ts";
// </imports>

// Timings, in ms.
const PING_INTERVAL_MS = 1000;            // while pings are enabled and there is more than one slot
const DROP_SILENCE_MS = 60000;            // a connected slot silent this long is dropped
const STATS_PERIOD_MS = 300000;           // the traffic statistics restart after this
const LOOP_SLEEP_MS = 10;                 // the receive thread's pause between rounds
const MUTEX_WAIT_MS = 2500;
const STOP_WAIT_MS = 5000;
// The constructor's tuning (netSession sets its own): keep-alive interval and resend timeouts by resend count.
const DEFAULT_KEEPALIVE_MS = 1500;
const DEFAULT_RETRY0_MS = 99;
const DEFAULT_RETRY_MS = 2000;

// Original: sub_4584a0 at 0x4584a0
/** Receive thread entry: runs the communication object's loop, then ends the thread. */
export function runUdpCommReceiveThread(comm: CCUDPGameCommunication) {
  comm.runThreadLoop();
  crtEndThread();
  // unreachable after _endthread
  return;                                             // the original returns a stale value
}

// vtable 0x48dee4
export class CCUDPGameCommunication extends CGameCommunication implements GameCommunication {
    declare socket: number;   // SOCKET, -1 when closed
    declare hostName: string;
    declare port: number;
    declare mutex: number;   // mutex HANDLE, 0 when none
    declare threadHandle: number;   // thread handle from _beginthread, -1 on failure
    declare keepAliveInterval: number;
    declare retryTimeouts: Int32Array;
    declare sendWindow: number;
    declare statsStartTick: number;
    declare bytesReceived: number;
    declare bytesSent: number;
    declare packetsSent: number;
    declare packetsReceived: number;
    declare resendCount: number;
    declare turnCount: number;
    declare maxTurnElapsed: number;
    declare creationTick: number;
    declare unusedStat14c: number;
    declare statsState: number;
    declare keepAlivesSent: number;
    declare unusedPacketList: CList;
    declare gamePacketQueue: CList<CPacketAck>;
    declare messagePacketQueue: CList<CPacket>;   // of CPacketAck and CPacket
    declare playerSlots: CList<CNetPlayerSlot>;
    declare nextPlayerId: number;
    declare playerTableParam: number;
    declare isThreadRunning: number;
    declare localPlayerId: number;
    declare turnSequence: number;
    declare localAddress: SockAddrIn;
    declare maxPlayers: number;
    declare isPingEnabled: number;
    declare lastPingTick: number;
    // Original: sub_4584b2 at 0x4584b2
    // WSAStartup(1.1), creates the UDP socket, stores the local host address into localAddress, binds the socket to
    // the first free local port in [NET_PORT.GAME, NET_PORT.GAME + 1) and stores that port in localAddress.
    // Returns 0 on success (or when the socket already exists), 1/2/3 at the failure points.
    openSocket() {
      // WSADATA (0x190 bytes); no W32_WSADATA layout exists, so it is a raw buffer.
      const wsaData = new Uint8Array(0x190);
      const hostNameBuf = new Uint8Array(0x100);
      let hostEnt: HostEnt | 0 = 0;                            // gethostbyname result
      const addrBytes = new Uint8Array(4);                   // written once, never read
      const bindAddr = new SockAddrIn();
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
      rc = gethostname(hostNameBuf, 0xff);
      let fail = false;
      if ((rc | 0) === -1) {
        fail = true;
      } else {
        rc = gethostbyname(hostNameBuf);
        hostEnt = rc;
        if (rc === 0) fail = true;
      }
      if (!fail) {
        this.localAddress.sinFamily = 2;
        // copy h_addr_list[0] into sin_addr
        // The h_length host bytes are deserialized into sin_addr (and on into sin_zero when h_length > 4) by
        // memmove's struct<->bytes rule.
        memmove(fieldPtr(this.localAddress, 4), (hostEnt as HostEnt).h_addr_list[0], int16((hostEnt as HostEnt).h_length));
        bindAddr.sinFamily = 2;
        bindAddr.sinAddr = 0;
        // UNVERIFIED: sin_zero is never written in the original (stack garbage); it stays 0 from zeroInit.
        memmove(addrBytes, (hostEnt as HostEnt).h_addr_list[0], 4);
        let bound = 0;
        let portNo: number = NET_PORT.GAME;
        do {
          bindAddr.sinPort = htons(portNo) & 0xffff;
          rc = bind(this.socket, bindAddr, 0x10);
          if (rc === 0) {
            bound = 1;
          }
          portNo = (portNo & 0xffff0000) | ((portNo + 1) & 0xffff);
          if ((bound) !== 0) break;
        } while ((portNo & 0xffff) < NET_PORT.GAME + 1);
        if ((bound) !== 0) {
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
    // hostName 0 means this machine hosts the game. Builds the server address (the local host address when hosting,
    // else inet_addr(hostName)), creates the player slot for the server (id 1) and queues its first packet, makes
    // the socket non-blocking and starts the receive thread. Returns 0 on success, 1..6 at the failure points.
    start(hostName: string | 0, port: number) {
      const serverAddr = new SockAddrIn();
      const hostNameBuf = new Uint8Array(0x100);
      if (hostName !== 0) {
        this.hostName = cString(hostName);
      }
      this.port = port | 0;
      memset(serverAddr, 0, 0x10);
      serverAddr.sinFamily = 2;
      serverAddr.sinPort = htons(this.port) & 0xffff;
      let result: any;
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
        // The h_length host bytes are deserialized into sin_addr (and on into sin_zero when h_length > 4) by
        // memmove's struct<->bytes rule.
        memmove(fieldPtr(serverAddr, 4), result.h_addr_list[0], int16(result.h_length));
      } else {
        result = inet_addr(this.hostName);
        serverAddr.sinAddr = result >>> 0;
      }
      if ((serverAddr.sinAddr | 0) === -1) {
        return 3;
      }
      if (hostName === 0) {
        this.localPlayerId = 1;
        let hostSlot = new CNetPlayerSlot().initNetPlayerSlot(1, pack16(serverAddr.sinFamily, serverAddr.sinPort), serverAddr.sinAddr | 0,
          rd32(serverAddr.sinZero, 0), rd32(serverAddr.sinZero, 4), 1);
        if ((hostSlot as CNetPlayerSlot | 0) === 0) {
          return 4;
        }
        this.playerSlots.insertItem(LIST_INSERT.BACK, hostSlot);
        let idPkt = new CPacketAck().initPacketAck();
        // called even when NULL, as in the original
        idPkt.writePlayerIdMessage(1);
        hostSlot.sendPacket(idPkt);
      } else {
        let serverSlot = new CNetPlayerSlot().initNetPlayerSlotFromHost(1, hostName, port, 0);
        if ((serverSlot as CNetPlayerSlot | 0) === 0) {
          return 4;
        }
        this.playerSlots.insertItem(LIST_INSERT.BACK, serverSlot);
        let joinPkt = new CPacketAck().initPacketAck();
        joinPkt.buildJoinRequest();                                // even when NULL
        serverSlot.sendPacket(joinPkt);
      }
      result = setSocketNonBlocking(this.socket);
      if ((result | 0) === -1) {
        return 5;
      }
      // thread procedure: runUdpCommReceiveThread
      result = crtBeginThread(runUdpCommReceiveThread, 0, this);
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
    // Under the mutex, takes the first item of gamePacketQueue, copies its payload into a new CPacket and deletes
    // the item. Returns the packet, or 0. (The original stores the packet through a pointer and returns 1.)
    receiveGamePacket(): CPacket | 0 {
      const locked = this.lock();
      if (locked === 0) {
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
      if ((queued as CPacketAck | 0) !== 0) {
        queued.destroy(1);
      }
      this.unlock();
      return packet;
    }

    // Original: sub_4589b0 at 0x4589b0
    // Same as receiveGamePacket for messagePacketQueue.
    receiveMessagePacket(): CPacket | 0 {
      const locked = this.lock();
      if (locked === 0) {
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
      if ((queued as CPacket | 0) !== 0) {
        queued.destroy(1);
      }
      this.unlock();
      return packet;
    }

    // Original: sub_458b83 at 0x458b83
    // Spins until the mutex is taken, then takes every player slot with this id out of the game. Returns the
    // unlock result.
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
      result = this.unlock();
      return result;
    }

    // Original: sub_458bf2 at 0x458bf2
    /** Return player slot whose SOCKADDR_IN address/port match, else 0. */
    findSlotByAddress(address: SockAddrIn) {
      const slots = this.playerSlots;
      let slot = slots.moveFirst();
      if (slot === 0) {
        return 0;
      }
      do {
        const slotAddr = slot.getAddress();
        if ((address.sinAddr >>> 0) === (slotAddr.sinAddr >>> 0)) {
          if ((address.sinPort & 0xffff) === (slotAddr.sinPort & 0xffff)) {
            return slot;
          }
        }
        slot = slots.moveNext();
      } while (slot !== 0);
      return 0;
    }

    // Original: sub_458c70 at 0x458c70
    // Only the low byte of the id is compared.
    /** Return player slot with the given id byte, else 0. */
    findSlotById(playerId: number) {
      const slots = this.playerSlots;
      let slot = slots.moveFirst();
      if (slot === 0) {
        return 0;
      }
      do {
        const id = slot.getPlayerId();
        if ((id & 0xff) === (playerId & 0xff)) {
          return slot;
        }
        slot = slots.moveNext();
      } while (slot !== 0);
      return 0;
    }

    // Original: sub_458cc8 at 0x458cc8
    /** Return the embedded player-slot CList (+0x188). */
    getSlotList() {
      return this.playerSlots;
    }

    // Original: sub_4595d0 at 0x4595d0
    // The receive/ack loop of the receive thread. Sets isThreadRunning and loops while it is set: under the mutex
    // it sends the periodic ping (every PING_INTERVAL_MS when enabled and there is more than one slot), dispatches
    // received datagrams, drains every slot's received and outgoing packets, resends unacknowledged packets, sends
    // keep-alives, advances the turn, drops slots silent for DROP_SILENCE_MS and posts their drop notices; then
    // Sleep(LOOP_SLEEP_MS).
    // Returns a pointer to isThreadRunning (fieldPtr), as the original does.
    runThreadLoop() {
      this.isThreadRunning = 1;
      let packet: CPacketAck | 0 = 0;
      const srcAddr = new SockAddrIn();
      const addrOut = new SockAddrIn();
      let activeCount = 0;                                     // int16 count (always set before use)
      let dropQuorum = 0;
      let slot: CNetPlayerSlot | 0 = 0;
      let slots: CList<CNetPlayerSlot> | 0 = 0;
      do {
        if (this.lock() !== 0) {
          if (this.isPingEnabled !== 0 && int16(this.playerSlots.getCount()) > 1 &&
              (readTickCount() | 0) > ((this.lastPingTick + PING_INTERVAL_MS) | 0)) {
            const pingPkt = new CPacketAck().initPacketAck();
            if ((pingPkt as CPacketAck | 0) !== 0) {
              this.lastPingTick = readTickCount() | 0;
              slot = this.playerSlots.moveFirst();
              if (slot !== 0) {
                slots = this.playerSlots;
                do {
                  slot.recordPingSent(this.lastPingTick);
                  slot = slots.moveNext();
                } while (slot !== 0);
              }
              pingPkt.buildPingRequest(uint8(this.localPlayerId), this.lastPingTick);
              this.broadcastPacket(pingPkt);
            }
          }
          if ((packet = this.receiveDatagram()) !== 0) {
            do {
              const fromAddr = packet.copyAddressTo(addrOut);
              // copy the 16-byte SOCKADDR_IN
              srcAddr.sinFamily = fromAddr.sinFamily;
              srcAddr.sinPort = fromAddr.sinPort;
              srcAddr.sinAddr = fromAddr.sinAddr;
              srcAddr.sinZero.set(fromAddr.sinZero);
              slot = this.findSlotByAddress(srcAddr);
              if (slot === 0) {
                if (packet.isAckControlMessage() !== 0 && packet.parseControlType() === ACK_CONTROL_MSG.JOIN_REQUEST) {
                  this.dispatchControlPacket(packet);
                } else if ((packet as CPacketAck | 0) !== 0) {
                  packet.destroy(1);
                }
              } else if ((slot.isConnected() & 0xffff) !== 0) {
                slot.receivePacket(packet);
              } else if ((packet as CPacketAck | 0) !== 0) {
                packet.destroy(1);
              }
            } while ((packet = this.receiveDatagram()) !== 0);
          }
          slots = this.playerSlots;
          let anyReceived = 0;                                   // int16 flag
          do {
            anyReceived = 0;
            slot = this.playerSlots.moveFirst();
            if (slot !== 0) {
              do {
                packet = slot.popReceivedPacket();
                if (packet !== 0) {
                  anyReceived = 1;
                  if (packet.isAckControlMessage() !== 0) {
                    this.dispatchControlPacket(packet);
                  } else if (packet.isTextControlMessage() !== 0) {
                    this.routeMessagePacket(packet);
                  } else {
                    this.routeGamePacket(slot, packet);
                  }
                }
                slot = slots.moveNext();
              } while (slot !== 0);
            }
          } while ((anyReceived & 0xffff) !== 0);
          slots = this.playerSlots;
          let anySent = 0;                                       // int16 flag
          do {
            anySent = 0;
            slot = this.playerSlots.moveFirst();
            while (slot !== 0) {
              packet = slot.peekOutgoingPacket();
              if (packet !== 0) {
                anySent = 1;
                if (this.transmitPacketToSlot(packet, slot) === 0) {
                  anySent = 0;
                  break;
                }
                slot.markHeadSent();
              }
              slot = slots.moveNext();
            }
          } while ((anySent & 0xffff) !== 0);
          activeCount = 0;
          slot = this.playerSlots.moveFirst();
          if (slot !== 0) {
            do {
              if ((slot.isConnected() & 0xffff) !== 0 && (slot.isInGame() & 0xffff) !== 0) {
                activeCount = int16(activeCount + 1);
              }
              packet = slot.findPacketToResend(this);
              if (packet !== 0) {
                do {
                  packet.setAckNumber(slot.getAckSequence());
                  packet.incrementResendCount();
                  if ((slot.getPlayerId() & 0xff) !== uint8(this.localPlayerId)) {
                    this.resendCount = (this.resendCount + 1) | 0;
                  }
                  if (this.transmitPacketToSlot(packet, slot) !== 0) {
                    slot.touchSendTime();
                  }
                  packet = slot.findPacketToResend(this);
                } while (packet !== 0);
              }
              const now = readTickCount();
              const keepAliveDue = (slot.getLastSendTime() + this.keepAliveInterval) | 0;
              if ((now | 0) > keepAliveDue) {
                const keepAlive = new CPacketAck().initPacketAck();
                const ackSeq = slot.getAckSequence();
                // localPlayerId is used as a byte
                keepAlive.setHeader(0, this.localPlayerId, ackSeq);
                if ((slot.getPlayerId() & 0xff) !== uint8(this.localPlayerId)) {
                  this.keepAlivesSent = (this.keepAlivesSent + 1) | 0;
                }
                if (this.transmitPacketToSlot(keepAlive, slot) !== 0) {
                  slot.touchSendTime();
                }
                if ((keepAlive as CPacketAck | 0) !== 0) {
                  keepAlive.destroy(1);
                }
              }
              slot = this.playerSlots.moveNext();
            } while (slot !== 0);
          }
          this.advanceTurnIfAllReady();
          slot = this.playerSlots.moveFirst();
          if (slot !== 0) {
            dropQuorum = activeCount - 1;
            slots = this.playerSlots;
            do {
              if ((slot.isConnected() & 0xffff) !== 0) {
                const now = readTickCount();
                const silenceLimit = (slot.getLastReceiveTime() + DROP_SILENCE_MS) | 0;
                if ((now | 0) > silenceLimit) {
                  slot.setDropTurn(this.turnSequence);
                  this.dropPlayer(slot, 0);
                  slot = slots.moveNext();
                  continue;
                }
              }
              if ((slot.isConnected() & 0xffff) !== 0 || int16(slot.getDropNoticeCount()) < dropQuorum ||
                  (slot.getDropTurn() | 0) !== int8(this.turnSequence)) {
                slot = slots.moveNext();
              } else {
                const dropNotice = new CPacket().initPacket();
                const dropReason = slot.getDropReason();
                const playerId = slot.getPlayerId() & 0xff;
                dropNotice.writeValuePairMessage(playerId, dropReason);
                this.messagePacketQueue.insertItem(LIST_INSERT.BACK, dropNotice);
                slots.removeCurrent();
                if ((slot as CNetPlayerSlot | 0) !== 0) {
                  slot.destroy(1);
                }
                slot = slots.moveFirst();
              }
            } while (slot !== 0);
          }
          if ((readTickCount() | 0) > ((this.statsStartTick + STATS_PERIOD_MS) | 0)) {
            this.resetStats();
          }
          this.unlock();
        }
        Sleep(LOOP_SLEEP_MS);
      } while (this.isThreadRunning !== 0);
      return fieldPtr(this, 0x1a0);
    }

    // Original: sub_459bb0 at 0x459bb0
    // Marks the slot disconnected with the drop reason; if this player's own slot is in the game, broadcasts a
    // drop notice (slot id, turn sequence, reason). Then deletes every turn packet the slot still holds. Returns 0.
    /** Disconnect slot, broadcast drop notice, discard its pending turn packets. */
    dropPlayer(slot: CNetPlayerSlot, reason: number) {
      slot.setConnected(0);
      slot.setDropReason(reason);
      const localSlot = this.findSlotById(this.localPlayerId);
      if (localSlot !== 0 && (localSlot.isInGame() & 0xffff) !== 0) {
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
    // If the thread loop runs, clears the flag and waits up to STOP_WAIT_MS for the thread; on WAIT_FAILED logs
    // "CCUDPGameCommunication::Stop wait failed" with GetLastError.
    stop() {
      if (this.isThreadRunning !== 0) {
        this.isThreadRunning = 0;
        const waitResult = WaitForSingleObject(this.threadHandle, STOP_WAIT_MS);
        if ((waitResult | 0) === -1) {
          appendErrorLog("CCUDPGameCommunication::Stop wait failed", GetLastError());
        }
      }
      return;                                             // the original returns a stale value
    }

    // Original: sub_459e06 at 0x459e06
    // Under the mutex, wraps the packet in a new CPacketAck and broadcasts it. Returns 1, or 0 if the lock failed.
    sendPacket(packet: CPacket) {
      if (this.lock() === 0) {
        return 0;
      }
      let copy = new CPacketAck().initPacketAck();
      copy.assignPayloadFrom(packet);
      this.broadcastPacket(copy);
      this.unlock();
      return 1;
    }

    // Original: sub_459e60 at 0x459e60
    // Stores ms into retryTimeouts when the int16 index is < 3.
    setRetryTimeout(index: number, ms: number) {
      const idx = int16(index);
      if (idx < 3) {
        // UNVERIFIED: a negative index writes before the array in the original; the typed array ignores it.
        this.retryTimeouts[idx] = ms | 0;
        // UNVERIFIED: the original returns the low 16 bits of the object address here; the port returns the object.
        // No caller reads it.
        return this;
      }
      return idx & 0xffff;
    }

    // Original: sub_459e87 at 0x459e87
    // The index is compared as int16.
    /** Return resend timeout for retry index, clamped to entry 2. */
    getRetryTimeout(index: number) {
      const idx = int16(index);
      if (idx < 2) {
        // UNVERIFIED: a negative index reads before the array in the original; the typed array yields no element.
        return this.retryTimeouts[idx];
      }
      return this.retryTimeouts[2];
    }

    // Original: sub_459ec0 at 0x459ec0
    // Returns 0.
    /** Reset traffic statistics and start time; state 1 becomes 2. */
    resetStats() {
      this.statsStartTick = readTickCount() | 0;
      const zero = 0;
      this.bytesReceived = zero;
      this.bytesSent = zero;
      this.packetsSent = zero;
      this.packetsReceived = zero;
      this.resendCount = zero;
      this.turnCount = zero;
      this.maxTurnElapsed = zero;
      this.unusedStat14c = zero;
      this.keepAlivesSent = zero;
      if (this.statsState === 1) {
        this.statsState = 2;
      }
      return zero;
    }

    // Original: sub_459f20 at 0x459f20
    // Returns ms.
    setKeepAliveInterval(ms: number) {
      this.keepAliveInterval = ms | 0;
      return ms;
    }

    // Original: sub_459f40 at 0x459f40
    // Returns count.
    setSendWindow(count: number) {
      this.sendWindow = count | 0;
      return count;
    }

    // Original: sub_459f60 at 0x459f60
    /** Return max unacknowledged packets in flight (+0x124). */
    getSendWindow() {
      return this.sendWindow;
    }

    // Original: sub_459fa0 at 0x459fa0
    // Stored under the mutex. Returns 0 if the lock failed, else the unlock result.
    setMaxPlayers(count: number) {
      let result = this.lock();
      if (result !== 0) {
        this.maxPlayers = int16(count);
        result = this.unlock();
      }
      return result;
    }

    // Original: sub_459fc8 at 0x459fc8
    // Returns the slot's average round-trip time, or 0 if there is no such slot.
    getPlayerPing(playerId: number) {
      const slot = this.findSlotById(playerId);
      if (slot === 0) {
        return 0;
      }
      return slot.getAverageRoundTrip();
    }

    // Original: sub_45b3a0 at 0x45b3a0
    // Deleting destructor. Returns this.
    destroy(flags: number) {
        this.destructCUDPGameCommunication();
        if ((flags & 1) !== 0) {
          crtOperatorDelete(this);
        }
      return this;
    }

    // Original: sub_458a60 at 0x458a60
    // Receives up to 0x10a bytes. Datagram header: dword [0..3], sender id byte [4], dword [5..8], in host byte order
    // (unlike the server comm's); payload from byte 9. Datagrams from other players add (length + 0x14) to bytesReceived and count in packetsReceived.
    // (The original stores the packet through a pointer and returns 1.)
    /** Receives one datagram (recvfrom) as a new CPacketAck, updating the receive stats; returns it, or 0. */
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
      if ((localId & 0xff) !== (senderId & 0xff)) {
        this.bytesReceived = (this.bytesReceived + ((recvLen + 0x14) | 0)) | 0;
        this.packetsReceived = (this.packetsReceived + 1) | 0;
      }
      return packet;
    }

    // Original: sub_458b36 at 0x458b36
    /** Releases the comm mutex (+0x10c); returns ReleaseMutex's result. */
    unlock() {
      const result = ReleaseMutex(this.mutex);
      return result;
    }

    // Original: sub_458b50 at 0x458b50
    /** Waits up to 2500 ms for the comm mutex (+0x10c); returns 1 if acquired, else 0. */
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

    // Original: sub_458ce0 at 0x458ce0
    // Dispatches on the link control type (other types only delete the packet):
    //   JOIN_REQUEST: unknown sender → new player slot (or a GAME_FULL reply when maxPlayers slots exist);
    //   JOIN_ACCEPTED: own id; PLAYER_TABLE; GAME_FULL: a GAME_FULL message queued in messagePacketQueue;
    //   PLAYER_DROPPED: a drop notice; RELAY: a relayed turn packet of a dropped player.
    // (The original switches through a jump table on type - JOIN_REQUEST; parseControlType returns an int32, so a
    // switch on the type takes the same case.)
    /** Dispatches the link control types (join, accept, player table, drops, relays); deletes the packet. */
    dispatchControlPacket(packet: CPacketAck) {
      let result: any = packet.parseControlType();
      switch (result) {
        case ACK_CONTROL_MSG.JOIN_REQUEST: {
          const senderAddr = new SockAddrIn();
          result = packet.copyAddressTo(senderAddr);
          // find slot by address
          result = this.findSlotByAddress(result);
          if (result !== 0) break;
          const slots = this.playerSlots;
          result = slots.getCount();
          if (int16(result) >= int16(this.maxPlayers)) {
            // ---- game full
            const fullReply = new CPacketAck().initPacketAck();
            fullReply.buildGameFullReply();                      // even when NULL
            result = this.sendUnsequencedReply(fullReply, packet);
            if ((fullReply as CPacketAck | 0) !== 0) {
              result = fullReply.destroy(1);
            }
            if ((packet as CPacketAck | 0) !== 0) {
              result = packet.destroy(1);
            }
            return result;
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
          // UNVERIFIED: playerTableParam is never written in the original (uninitialised heap); it is 0 here.
          tablePkt.buildPlayerTable(this.playerTableParam, slots);
          this.broadcastPacket(tablePkt);
          result = packet.getSequence();
          result = newSlot.setAckSequence(result);
          break;
        }
        case ACK_CONTROL_MSG.JOIN_ACCEPTED: {
          const playerId = packet.readControlPlayerId();
          const slots2 = this.playerSlots;
          result = slots2.moveFirst();
          // Called on the first list item even when the list is empty (NULL), as in the original.
          result.setSenderId(playerId);
          const slotMemory = new CNetPlayerSlot();
          const localAddr = new SockAddrIn();
          const addr = this.copyLocalAddress(localAddr);
          // the id byte, then the SOCKADDR_IN by value
          const ownSlot = slotMemory.initNetPlayerSlot(playerId, pack16(addr.sinFamily, addr.sinPort), addr.sinAddr | 0,
            rd32(addr.sinZero, 0), rd32(addr.sinZero, 4), playerId);
          result = slots2.insertItem(LIST_INSERT.BACK, ownSlot);
          this.localPlayerId = int8(playerId);
          break;
        }
        case ACK_CONTROL_MSG.PLAYER_TABLE:
          result = packet.applyPlayerTable(this, this.localPlayerId);
          break;
        case ACK_CONTROL_MSG.GAME_FULL: {
          const message = new CPacket().initPacket();
          result = message;
          if (message === 0) break;
          message.writeGameFullMessage();
          result = this.messagePacketQueue.insertItem(LIST_INSERT.BACK, message);
          if ((result & 0xffff) === 1) break;
          if (message === 0) break;
          result = message.destroy(1);
          break;
        }
        case ACK_CONTROL_MSG.PLAYER_DROPPED: {
          // UNVERIFIED: if the sscanf assigns fewer fields the original keeps stack garbage; 0 here.
          const drop = packet.readPlayerDroppedNotice();
          const droppedSlot = this.findSlotById(drop.slotId);
          // The original calls through localSlot and senderSlot below without a NULL test.
          const localSlot = this.findSlotById(this.localPlayerId) as CNetPlayerSlot;
          result = packet.getPlayerId();
          const senderSlot = this.findSlotById(result & 0xff) as CNetPlayerSlot;
          result = packet.getPlayerId();
          if ((result & 0xff) === (this.localPlayerId & 0xff)) break;
          if (droppedSlot === 0) break;
          result = localSlot.isInGame();
          if ((result & 0xffff) === 0) break;
          droppedSlot.incrementDropNoticeCount();
          result = droppedSlot.isConnected();
          if ((result & 0xffff) !== 0) {
            result = this.dropPlayer(droppedSlot, drop.reason);
            result = droppedSlot.setDropTurn(this.turnSequence);
          }
          const curTurn = int8(this.turnSequence);
          const dropTurn = int8(drop.dropTurn);            // signed compares below
          if (curTurn === dropTurn) break;
          // Relay the archived turn packets when this player is past the drop turn (modulo 0x80).
          let relayArchived;
          if (dropTurn === 0x7f && curTurn === 0) {
            relayArchived = true;
          } else if (curTurn <= dropTurn) {
            relayArchived = false;
          } else if (dropTurn !== 0) {
            relayArchived = true;
          } else if (curTurn === 0x7f) {
            relayArchived = false;
          } else {
            relayArchived = true;
          }
          if (relayArchived) {
            result = droppedSlot.nextArchivedPacket(1);
            let archived: CPacketAck | 0 = result;
            if (result === 0) break;
            for (;;) {
              const relay = new CPacketAck().initPacketAck();
              relay.buildRelayedPacket(this.localPlayerId, drop.slotId, archived as CPacketAck);
              senderSlot.sendPacket(relay);
              result = droppedSlot.nextArchivedPacket(0);
              archived = result;
              if (result === 0) break;
            }
          } else {
            result = droppedSlot.setDropTurn(drop.dropTurn);
          }
          break;
        }
        case ACK_CONTROL_MSG.RELAY: {
          const relayed = packet.unwrapRelayedPacket();
          const turnPacket = relayed.packet;
          const srcSlot = this.findSlotById(relayed.recoveryPeerId);
          const droppedSlot = this.findSlotById(relayed.slotId);
          result = droppedSlot;
          if (droppedSlot === 0) break;
          if (srcSlot === 0) break;
          result = droppedSlot.getDropTurn();
          if ((result | 0) === int8(this.turnSequence)) break;
          result = droppedSlot.getRecoveryPeerId();
          if ((result & 0xff) === 0) {
            result = droppedSlot.setRecoveryPeerId(relayed.recoveryPeerId);
          }
          result = droppedSlot.getRecoveryPeerId();
          if ((result & 0xff) === (relayed.recoveryPeerId & 0xff)) {
            result = droppedSlot.queueTurnPacket(turnPacket as CPacketAck);   // no NULL test in the original
            break;
          }
          if (turnPacket === 0) break;
          result = turnPacket.destroy(1);
          break;
        }
      }
      if ((packet as CPacketAck | 0) !== 0) {
        result = packet.destroy(1);
      }
      return result;
    }

    // Original: sub_459154 at 0x459154
    // PING and PING_REPLY messages are dropped. START_GAME clears isPingEnabled; on the host (player 1) START_GAME
    // instead sends every player slot its ASSIGN_PLAYER_NUMBER and JOIN_CONFIRMED control packets (with the slot's
    // id) and drops the packet. A NOTICE (a player leaving) first drops the player whose address sent it. Otherwise
    // the packet is queued in messagePacketQueue (deleted if the insert fails).
    /** Drops pings; the host answers START_GAME with each slot's player-number controls; else queues the message. */
    routeMessagePacket(packet: CPacketAck) {
      let result: any = packet.getControlMessageType();
      let drop = false;
      if (result === CONTROL_MSG.PING) {
        drop = true;
      } else {
        result = packet.getControlMessageType();
        if (result === CONTROL_MSG.PING_REPLY) drop = true;
      }
      if (drop) {
        if ((packet as CPacketAck | 0) !== 0) {
          result = packet.destroy(1);
        }
        return result;
      }
      result = packet.getControlMessageType();
      if (result === CONTROL_MSG.START_GAME) {
        this.isPingEnabled = 0;
      }
      result = packet.getControlMessageType();
      let slot: CNetPlayerSlot | 0;
      if (result === CONTROL_MSG.START_GAME && (this.localPlayerId & 0xff) === 1) {
        // ---- host, message 0
        const slots = this.playerSlots;
        result = slots.moveFirst();
        slot = result;
        if (slot !== 0) {
          for (;;) {
            const assignPkt = new CPacketAck().initPacketAck();
            result = slot.getPlayerId();
            result = result & 0xff;
            assignPkt.buildAssignPlayerNumberControl(result);
            slot.sendPacket(assignPkt);
            let confirmPkt = new CPacketAck().initPacketAck();
            result = slot.getPlayerId();
            result = result & 0xff;
            confirmPkt.buildJoinConfirmedControl(result);
            slot.sendPacket(confirmPkt);
            result = slots.moveNext();
            slot = result;
            if (slot === 0) break;
          }
        }
      } else {
        result = packet.getControlMessageType();
        if (result === CONTROL_MSG.NOTICE) {
          const senderAddr = new SockAddrIn();
          const addrCopy = new SockAddrIn();
          const fromAddr = packet.copyAddressTo(senderAddr);
          // 16-byte copy
          addrCopy.sinFamily = fromAddr.sinFamily;
          addrCopy.sinPort = fromAddr.sinPort;
          addrCopy.sinAddr = fromAddr.sinAddr;
          addrCopy.sinZero.set(fromAddr.sinZero);
          result = this.findSlotByAddress(addrCopy);
          slot = result;
          if (slot !== 0) {
            result = slot.isConnected();
            if ((result & 0xffff) !== 0) {
              this.dropPlayer(slot, 1);
              result = slot.setDropTurn(this.turnSequence);
            }
          }
        }
        result = this.messagePacketQueue.insertItem(LIST_INSERT.BACK, packet);
        if ((result & 0xffff) === 1) {
          return result;
        }
      }
      if ((packet as CPacketAck | 0) !== 0) {
        result = packet.destroy(1);
      }
      return result;
    }

    // Original: sub_459300 at 0x459300
    /** Queues accepted-type packets in +0x168, otherwise hands them back to the player slot. */
    routeGamePacket(playerSlot: CNetPlayerSlot, packet: CPacketAck) {
      let result: any = packet.isSetupControl();
      if (result !== 0) {
        result = this.gamePacketQueue.insertItem(LIST_INSERT.BACK, packet);
        return result;
      }
      result = playerSlot.queueTurnPacket(packet);
      return result;
    }

    // Original: sub_4593c1 at 0x4593c1
    /** Copies the stored SOCKADDR_IN (+0x2ac) into outAddress and returns it. */
    copyLocalAddress(outAddress: SockAddrIn) {
      const addr = this.localAddress;
      outAddress.sinFamily = addr.sinFamily;                      // family
      outAddress.sinPort = addr.sinPort;                      // port
      outAddress.sinAddr = addr.sinAddr;                      // address
      outAddress.sinZero.set(addr.sinZero);                   // sin_zero
      return outAddress;
    }

    // Original: sub_4593e5 at 0x4593e5
    // Drains each in-game slot's turn packets into gamePacketQueue up to its TURN_ACK packet, whose sync phase gives
    // the new turn sequence and which is deleted. Then queues this player's TURN_BEGIN packet for (seq + 1) % 0x80
    // and updates the statistics. Returns 0 on the early exit, else this.
    /** When all slots are ready, drains their packets, bumps the turn sequence and updates stats. */
    advanceTurnIfAllReady() {
      let allReady = 1;                                        // int16 flag
      // UNVERIFIED: if no TURN_ACK packet was found, the original reads an uninitialised local here; the port uses 0.
      let turnSequence = 0;                                    // the sync phase of the last TURN_ACK read
      const slots = this.playerSlots;
      let item = slots.moveFirst();
      if (item !== 0) {
        do {
          if ((item.isTurnReady() & 0xffff) === 0) {
            allReady = 0;
          }
          item = slots.moveNext();
        } while (item !== 0);
      }
      if ((allReady & 0xffff) === 0) {
        return 0;
      }
      const slots2 = this.playerSlots;
      item = slots2.moveFirst();
      if (item !== 0) {
        do {
          item.clearTurnHistory();
          item = slots2.moveNext();
        } while (item !== 0);
      }
      const slots3 = this.playerSlots;
      item = slots3.moveFirst();
      if (item !== 0) {
        const queue = this.gamePacketQueue;
        do {
          if ((item.isInGame() & 0xffff) !== 0) {
            // A ready slot holds a TURN_ACK packet; the original pops without NULL tests.
            let turnPacket = item.popTurnPacket() as CPacketAck;
            while (turnPacket.isTurnAck() === 0) {
              item.archiveTurnPacket(turnPacket);
              queue.insertItem(LIST_INSERT.BACK, turnPacket);
              turnPacket = item.popTurnPacket() as CPacketAck;
            }
            item.archiveTurnPacket(turnPacket);
            turnSequence = turnPacket.readTurnAckPhase();
            if ((turnPacket as CPacketAck | 0) !== 0) {
              turnPacket.destroy(1);
            }
          }
          item = slots3.moveNext();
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
      return this;
    }

    // Original: sub_459d30 at 0x459d30
    // Sends [dword 1][byte 2][dword 0][payload] with sendto to the address stored in addressSource. Returns 1 if
    // sendto returned a positive count, else 0.
    /** Sends packet's payload with a fixed header to addressSource's address; returns 1 on success. */
    sendUnsequencedReply(packet: CPacketAck, addressSource: CPacketAck) {
      // written at mixed widths as raw bytes
      const sendBuf = new Uint8Array(0x10c);
      wr32(sendBuf, 0, 1);
      sendBuf[4] = 2;
      wr32(sendBuf, 5, 0);
      const len = packet.getPayloadLength();
      const src = packet.getPayloadBuffer();
      // UNVERIFIED: the original can overflow the 0x103-byte payload area of its stack buffer when len > 0x103.
      memmove(sendBuf.subarray(9), src, len);
      const addrOut = new SockAddrIn();
      const to = addressSource.copyAddressTo(addrOut);
      const sendLength = (packet.getPayloadLength() + 9) | 0;
      const sent = sendto(this.socket, sendBuf, sendLength, 0, to, 0x10);
      // carry = sent != 0
      const carry = (sent | 0) !== 0 ? 1 : 0;
      return ((((-(sent | 0)) | 0) - carry) >>> 31);
    }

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
      let value = 0;
      this.port = value;
      this.mutex = value;
      // CreateMutexA(NULL, FALSE, NULL)
      value = CreateMutexA(value, value, value);
      this.mutex = value;                              // HANDLE: host object
      this.isThreadRunning = 0;
      this.localPlayerId = 0;
      this.nextPlayerId = 2;
      this.threadHandle = 0;
      this.turnSequence = 0x7f;
      this.keepAliveInterval = DEFAULT_KEEPALIVE_MS;
      this.retryTimeouts[0] = DEFAULT_RETRY0_MS;
      value = DEFAULT_RETRY_MS;
      this.retryTimeouts[1] = value;
      this.retryTimeouts[2] = value;
      this.sendWindow = 2;
      value = readTickCount();
      this.statsStartTick = value | 0;
      this.bytesReceived = 0;
      this.bytesSent = 0;
      this.packetsSent = 0;
      this.packetsReceived = 0;
      this.resendCount = 0;
      this.turnCount = 0;
      this.maxTurnElapsed = 0;
      value = readTickCount();
      this.creationTick = value | 0;
      this.unusedStat14c = 0;
      this.statsState = 0;
      this.keepAlivesSent = 0;
      this.maxPlayers = 2;
      this.isPingEnabled = 1;
      this.lastPingTick = -PING_INTERVAL_MS;              // so the first ping is due at once
      G.udpGameComm = this;
      // UNVERIFIED: playerTableParam is never written in the original (operator new does not zero memory, so the
      // original reads heap garbage there); it stays 0 from zeroInit.
      return this;
    }

    // Original: sub_458364 at 0x458364
    // Stops the thread, deletes the items of the three packet lists, closes the socket and the mutex, destroys the
    // four CLists and returns the base destructor's result.
    /** Destructor (CCUDPGameCommunication); does not free the object. */
    destructCUDPGameCommunication(): this {
      setClass(this, CCUDPGameCommunication);
      CCUDPGameCommunication.prototype.stop.call(this);
      // ---- unusedPacketList
      const unusedList = this.unusedPacketList;
      let item = unusedList.moveFirst();
      if (item !== 0) {
        do {
          unusedList.removeCurrent();
          if (item !== 0) {
            item.destroy(1);
          }
          item = unusedList.moveFirst();
        } while (item !== 0);
      }
      // ---- gamePacketQueue
      const gameQueue = this.gamePacketQueue;
      item = gameQueue.moveFirst();
      if (item !== 0) {
        do {
          gameQueue.removeCurrent();
          if (item !== 0) {
            item.destroy(1);
          }
          item = gameQueue.moveFirst();
        } while (item !== 0);
      }
      // ---- messagePacketQueue
      const msgQueue = this.messagePacketQueue;
      item = msgQueue.moveFirst();
      if (item !== 0) {
        do {
          msgQueue.removeCurrent();
          if (item !== 0) {
            item.destroy(1);
          }
          item = msgQueue.moveFirst();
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
      this.playerSlots.destroyList();
      this.messagePacketQueue.destroyList();
      this.gamePacketQueue.destroyList();
      this.unusedPacketList.destroyList();
      return this.destructGameCommunication();
    }

    // Original: sub_459340 at 0x459340
    // Returns the destructor's result when the packet is not NULL, else 0.
    /** Queues a copy of the packet to every player slot, then deletes the original. */
    broadcastPacket(packet: CPacketAck) {
      const slots = this.playerSlots;
      let slot = slots.moveFirst();
      let result: any = slot;
      if (slot !== 0) {
        do {
          let copy = new CPacketAck().initPacketAck();
          copy.assignFromPacketAck(packet);
          slot.sendPacket(copy);
          slot = slots.moveNext();
          result = slot;
        } while (slot !== 0);
      }
      if ((packet as CPacketAck | 0) !== 0) {
        result = packet.destroy(1);
      }
      return result;
    }

    // Original: sub_459c60 at 0x459c60
    // Datagram: [dword sequence][byte player id][dword ack number][payload]. Returns 0 if sendto returned <= 0.
    // Traffic to other players adds (length + 0x1d) to bytesSent and counts in packetsSent.
    /** Sends the packet as a datagram to the slot's address and updates byte/packet stats. */
    transmitPacketToSlot(packet: CPacketAck, slot: CNetPlayerSlot) {
      // written at mixed widths as raw bytes
      const sendBuf = new Uint8Array(0x10c);
      wr32(sendBuf, 0, packet.getSequence());
      sendBuf[4] = packet.getPlayerId() & 0xff;
      wr32(sendBuf, 5, packet.getAckNumber());
      const len = packet.getPayloadLength();
      const src = packet.getPayloadBuffer();
      // UNVERIFIED: the original can overflow the 0x103-byte payload area of its stack buffer when len > 0x103.
      memmove(sendBuf.subarray(9), src, len);
      const to = slot.getAddress();
      const sendLength = (packet.getPayloadLength() + 9) | 0;
      const sent = sendto(this.socket, sendBuf, sendLength, 0, to, 0x10);
      if (!((sent | 0) > 0)) {
        return 0;
      }
      if ((slot.getPlayerId() & 0xff) !== uint8(this.localPlayerId)) {
        this.bytesSent = (this.bytesSent + ((packet.getPayloadLength() + 0x1d) | 0)) | 0;
        this.packetsSent = (this.packetsSent + 1) | 0;
      }
      packet.stampSendTimes();
      return 1;
    }
}

