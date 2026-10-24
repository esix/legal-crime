// UDP implementation of CGameCommunication for network play: a socket, a receive thread (runThreadLoop) and a
// mutex guarding the packet queues and the list of CNetPlayerSlot peers.
// WSOCK32 imports are called by ordinal: 2 bind, 3 closesocket, 9 htons, 10 inet_addr, 15 ntohs, 17 recvfrom,
// 20 sendto, 23 socket, 52 gethostbyname, 57 gethostname, 115 WSAStartup, 116 WSACleanup.
// SOCKADDR_IN values are struct objects (+0x0 family, +0x2 port, +0x4 addr, +0x8 zero[8]); one passed by value is
// passed as pack16(family, port), addr and the two sin_zero dwords. A HOSTENT has field_0xa = h_length (int16) and
// field_0xc = h_addr_list (Array of buffers). Out-params are refs from mem.js.
// Original: vtable 0x48dee4, size 0x2c8.
// <imports>
import { G } from "../runtime/globals.js";
import { zeroInit } from "../runtime/layouts.js";
import { fieldPtr, int16, int8, localRef, pack16, rd16u, rd32, setLo16, ugt, uint8, wr32 } from "../runtime/mem.js";
import { CloseHandle, CreateMutexA, GetLastError, Ordinal_WSOCK32_10, Ordinal_WSOCK32_115, Ordinal_WSOCK32_116, Ordinal_WSOCK32_15, Ordinal_WSOCK32_17, Ordinal_WSOCK32_2, Ordinal_WSOCK32_20, Ordinal_WSOCK32_23, Ordinal_WSOCK32_3, Ordinal_WSOCK32_52, Ordinal_WSOCK32_57, Ordinal_WSOCK32_9, ReleaseMutex, Sleep, WaitForSingleObject } from "../runtime/win32.js";
import { CGameCommunication, CNetPlayerSlot, CPacket, CPacketAck, setClass } from "./classes.ts";
import { crtBeginThread, crtEndThread, crtOperatorDelete, memmove, memset, strcpy } from "./crt.js";
import { readTickCount } from "./gameTime.js";
import { setSocketNonBlocking } from "./sockets.js";
import { appendErrorLog } from "./textLog.js";
// </imports>

// Jump table of dispatchControlPacket's switch (code addresses of the case blocks), indexed by control type - 10
// (0..5).
const CONTROL_PACKET_JUMP_TABLE = [0x458d08, 0x458e4f, 0x458ec8, 0x458edc, 0x458f34, 0x45906c];

// Original: sub_4584a0 at 0x4584a0
/** Receive thread entry: runs the communication object's loop, then ends the thread. */
export function runUdpCommReceiveThread(comm: any) {
  comm.runThreadLoop();
  crtEndThread();
  // unreachable after _endthread
  return;                                             // the original returns a stale value
}

// vtable 0x48dee4
export class CCUDPGameCommunication extends CGameCommunication {
    // Original: sub_4584b2 at 0x4584b2
    // WSAStartup(1.1), creates the UDP socket, stores the local host address into localAddress, binds the socket to
    // the first free local port in [0x2a08, 0x2a09) and stores that port in localAddress.
    // Returns 0 on success (or when the socket already exists), 1/2/3 at the failure points.
    openSocket() {
      // WSADATA (0x190 bytes); no W32_WSADATA layout exists, so it is a raw buffer.
      const wsaData = new Uint8Array(0x190);
      const hostNameBuf = new Uint8Array(0x100);
      let hostEnt: any = 0;                                    // gethostbyname result
      const addrBytes = new Uint8Array(4);                   // written once, never read
      const bindAddr = zeroInit({}, 'SOCKADDR_IN');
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
      rc = Ordinal_WSOCK32_57(hostNameBuf, 0xff);
      let fail = false;
      if ((rc | 0) === -1) {
        fail = true;
      } else {
        rc = Ordinal_WSOCK32_52(hostNameBuf);
        hostEnt = rc;
        if (rc === 0) fail = true;
      }
      if (!fail) {
        let family = 2;
        this.localAddress.field_0x0 = family;
        // copy h_addr_list[0] into sin_addr
        // The h_length host bytes are deserialized into sin_addr (and on into sin_zero when h_length > 4) by
        // memmove's struct<->bytes rule.
        memmove(fieldPtr(this.localAddress, 4), rc.field_0xc[0], int16(rc.field_0xa));
        bindAddr.field_0x0 = 2;
        bindAddr.field_0x4 = 0;
        // UNVERIFIED: sin_zero is never written in the original (stack garbage); it stays 0 from zeroInit.
        memmove(addrBytes, hostEnt.field_0xc[0], 4);
        let bound = 0;
        let portNo = 0x2a08;
        do {
          bindAddr.field_0x2 = Ordinal_WSOCK32_9(portNo) & 0xffff;
          rc = Ordinal_WSOCK32_2(this.socket, bindAddr, 0x10);
          if (rc === 0) {
            bound = 1;
          }
          portNo = (portNo & 0xffff0000) | ((portNo + 1) & 0xffff);
          if ((bound) !== 0) break;
        } while ((portNo & 0xffff) < 0x2a09);
        if ((bound) !== 0) {
          // ntohs
          rc = Ordinal_WSOCK32_15(bindAddr.field_0x2);
          if ((rc & 0xffff) > 0x2a08) {
            rc = Ordinal_WSOCK32_15(bindAddr.field_0x2) & 0xffff;
            // "Default port is not selected!"
            appendErrorLog("Default port is not selected!", rc);
          }
          const boundPort = bindAddr.field_0x2;
          this.localAddress.field_0x2 = boundPort & 0xffff;
          return 0;
        }
      }
      Ordinal_WSOCK32_3(this.socket);
      Ordinal_WSOCK32_116();
      return 3;
    }

    // Original: sub_458690 at 0x458690
    // Returns 1 if the mutex handle exists, else 0.
    isOpen() {
      // the mutex is a host object; 0 means none
      const result = (this.mutex === 0 ? -1 : 0) + 1;
      return result;
    }

    // Original: sub_4586a8 at 0x4586a8
    // hostName 0 means this machine hosts the game. Builds the server address (the local host address when hosting,
    // else inet_addr(hostName)), creates the player slot for the server (id 1) and queues its first packet, makes
    // the socket non-blocking and starts the receive thread. Returns 0 on success, 1..6 at the failure points.
    start(hostName: any, port: any) {
      const serverAddr = zeroInit({}, 'SOCKADDR_IN');
      const hostNameBuf = new Uint8Array(0x100);
      if (hostName !== 0) {
        // UNVERIFIED: the original can overflow this.hostName (char[0x100]) here.
        strcpy(this.hostName, hostName);
      }
      this.port = port | 0;
      memset(serverAddr, 0, 0x10);
      serverAddr.field_0x0 = 2;
      serverAddr.field_0x2 = Ordinal_WSOCK32_9(this.port) & 0xffff;
      let result: any;
      if (hostName === 0) {
        result = Ordinal_WSOCK32_57(hostNameBuf, 0xff);
        if ((result | 0) === -1) {
          return 1;
        }
        result = Ordinal_WSOCK32_52(hostNameBuf);
        if (result === 0) {
          return 2;
        }
        // copy h_addr_list[0] into sin_addr
        // The h_length host bytes are deserialized into sin_addr (and on into sin_zero when h_length > 4) by
        // memmove's struct<->bytes rule.
        memmove(fieldPtr(serverAddr, 4), result.field_0xc[0], int16(result.field_0xa));
      } else {
        result = Ordinal_WSOCK32_10(this.hostName);
        serverAddr.field_0x4 = result >>> 0;
      }
      if ((serverAddr.field_0x4 | 0) === -1) {
        return 3;
      }
      if (hostName === 0) {
        this.localPlayerId = 1;
        let hostSlot = new CNetPlayerSlot().initNetPlayerSlot(1, pack16(serverAddr.field_0x0, serverAddr.field_0x2), serverAddr.field_0x4 | 0,
          rd32(serverAddr.field_0x8, 0), rd32(serverAddr.field_0x8, 4), 1);
        if (hostSlot === 0) {
          return 4;
        }
        this.playerSlots.insertItem(8, hostSlot);
        let idPkt = new CPacketAck().initPacketAck();
        // called even when NULL, as in the original
        idPkt.writePlayerIdMessage(1);
        hostSlot.sendPacket(idPkt);
      } else {
        let serverSlot = new CNetPlayerSlot().initNetPlayerSlotFromHost(1, hostName, port, 0);
        if (serverSlot === 0) {
          return 4;
        }
        this.playerSlots.insertItem(8, serverSlot);
        let joinPkt = new CPacketAck().initPacketAck();
        joinPkt.buildJoinRequest();                                // even when NULL
        serverSlot.sendPacket(joinPkt);
      }
      result = setSocketNonBlocking(this.socket);
      if ((result | 0) === -1) {
        return 5;
      }
      // thread procedure: runUdpCommReceiveThread
      result = crtBeginThread(0x4584a0, 0, this);
      this.threadHandle = result;
      if ((result | 0) === -1) {
        Ordinal_WSOCK32_3(this.socket);
        Ordinal_WSOCK32_116();
        this.socket = -1;
        return 6;
      }
      return 0;
    }

    // Original: sub_458900 at 0x458900
    // Under the mutex, takes the first item of gamePacketQueue, copies its payload into a new CPacket (outPacket)
    // and deletes the item. Returns 1 when a packet was produced, else 0.
    receiveGamePacket(outPacket: any) {
      let locked = this.lock();
      if (locked === 0) {
        return 0;
      }
      const queue = this.gamePacketQueue;
      const queued = queue.moveFirst();
      if (queued === 0) {
        this.unlock();
        return 0;
      }
      let packet = new CPacket().initPacket();
      outPacket.set(packet);
      const len = queued.getPayloadLength();
      const data = queued.getPayloadBuffer();
      outPacket.get().setPayloadBytes(data, len);
      queue.removeCurrent();
      if (queued !== 0) {
        queued.destroy(1);
      }
      this.unlock();
      return 1;
    }

    // Original: sub_4589b0 at 0x4589b0
    // Same as receiveGamePacket for messagePacketQueue.
    receiveMessagePacket(outPacket: any) {
      let locked = this.lock();
      if (locked === 0) {
        return 0;
      }
      const queue = this.messagePacketQueue;
      const queued = queue.moveFirst();
      if (queued === 0) {
        this.unlock();
        return 0;
      }
      let packet = new CPacket().initPacket();
      outPacket.set(packet);
      const len = queued.getPayloadLength();
      const data = queued.getPayloadBuffer();
      outPacket.get().setPayloadBytes(data, len);
      queue.removeCurrent();
      if (queued !== 0) {
        queued.destroy(1);
      }
      this.unlock();
      return 1;
    }

    // Original: sub_458b83 at 0x458b83
    // Spins until the mutex is taken, then takes every player slot with this id out of the game. Returns the
    // unlock result.
    deactivatePlayer(playerId: any) {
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
    findSlotByAddress(address: any) {
      const slots = this.playerSlots;
      let slot = slots.moveFirst();
      if (slot === 0) {
        return 0;
      }
      do {
        const slotAddr = slot.getAddress();
        if ((address.field_0x4 >>> 0) === (slotAddr.field_0x4 >>> 0)) {
          if ((address.field_0x2 & 0xffff) === (slotAddr.field_0x2 & 0xffff)) {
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
    findSlotById(playerId: any) {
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
    // it sends the periodic ping (every 1000 ms when enabled and there is more than one slot), dispatches received
    // datagrams, drains every slot's received and outgoing packets, resends unacknowledged packets, sends
    // keep-alives, advances the turn, drops slots silent for 60000 ms and posts their drop notices; then Sleep(10).
    // Returns a pointer to isThreadRunning (fieldPtr), as the original does.
    runThreadLoop() {
      let value: any = 1;
      this.isThreadRunning = value;
      if (value === 0) {
        return value;
      }
      const pktRef = localRef(0);                         // out-param of receiveDatagram and packet temp
      let pingPkt: any = 0;
      const srcAddr = zeroInit({}, 'SOCKADDR_IN');
      const addrOut = zeroInit({}, 'SOCKADDR_IN');
      let activeCount = 0;                                     // int16 count (always set before use)
      let dropQuorum: any = 0;
      let slot: any = 0;
      let esi: any = 0;
      let slots: any = 0;
      do {
        if (this.lock() !== 0) {
          if (this.isPingEnabled !== 0 && int16(this.playerSlots.getCount()) > 1 &&
              (readTickCount() | 0) > ((this.lastPingTick + 0x3e8) | 0)) {
            pingPkt = new CPacketAck().initPacketAck();
            if (pingPkt !== 0) {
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
          if (this.receiveDatagram(pktRef) !== 0) {
            do {
              esi = pktRef.get().copyAddressTo(addrOut);
              // copy the 16-byte SOCKADDR_IN
              srcAddr.field_0x0 = esi.field_0x0;
              srcAddr.field_0x2 = esi.field_0x2;
              srcAddr.field_0x4 = esi.field_0x4;
              srcAddr.field_0x8.set(esi.field_0x8);
              slot = this.findSlotByAddress(srcAddr);
              if (slot === 0) {
                if (pktRef.get().isAckControlMessage() !== 0 && pktRef.get().parseControlType() === 0xa) {
                  this.dispatchControlPacket(pktRef.get());
                } else if (pktRef.get() !== 0) {
                  pktRef.get().destroy(1);
                }
              } else if ((slot.isConnected() & 0xffff) !== 0) {
                slot.receivePacket(pktRef.get());
              } else if (pktRef.get() !== 0) {
                pktRef.get().destroy(1);
              }
            } while (this.receiveDatagram(pktRef) !== 0);
          }
          slots = this.playerSlots;
          do {
            esi = 0;
            slot = this.playerSlots.moveFirst();
            if (slot !== 0) {
              do {
                pktRef.set(slot.popReceivedPacket());
                if (pktRef.get() !== 0) {
                  esi = 1;
                  if (pktRef.get().isAckControlMessage() !== 0) {
                    this.dispatchControlPacket(pktRef.get());
                  } else if (pktRef.get().isTextControlMessage() !== 0) {
                    this.routeMessagePacket(pktRef.get());
                  } else {
                    this.routeGamePacket(slot, pktRef.get());
                  }
                }
                slot = slots.moveNext();
              } while (slot !== 0);
            }
          } while ((esi & 0xffff) !== 0);
          slots = this.playerSlots;
          do {
            esi = 0;
            slot = this.playerSlots.moveFirst();
            while (slot !== 0) {
              pktRef.set(slot.peekOutgoingPacket());
              if (pktRef.get() !== 0) {
                esi = 1;
                if (this.transmitPacketToSlot(pktRef.get(), slot) === 0) {
                  esi = 0;
                  break;
                }
                slot.markHeadSent();
              }
              slot = slots.moveNext();
            }
          } while ((esi & 0xffff) !== 0);
          activeCount = 0;
          slot = this.playerSlots.moveFirst();
          if (slot !== 0) {
            do {
              if ((slot.isConnected() & 0xffff) !== 0 && (slot.isInGame() & 0xffff) !== 0) {
                activeCount = int16(activeCount + 1);
              }
              pktRef.set(slot.findPacketToResend(this));
              if (pktRef.get() !== 0) {
                do {
                  value = slot.getAckSequence();
                  pktRef.get().setAckNumber(value);
                  pktRef.get().incrementResendCount();
                  if ((slot.getPlayerId() & 0xff) !== uint8(this.localPlayerId)) {
                    this.resendCount = (this.resendCount + 1) | 0;
                  }
                  if (this.transmitPacketToSlot(pktRef.get(), slot) !== 0) {
                    slot.touchSendTime();
                  }
                  pktRef.set(slot.findPacketToResend(this));
                } while (pktRef.get() !== 0);
              }
              const tick = readTickCount();
              const ecx_ = (slot.getLastSendTime() + this.keepAliveInterval) | 0;
              if ((tick | 0) > ecx_) {
                esi = new CPacketAck().initPacketAck();
                pktRef.set(esi);
                value = slot.getAckSequence();
                // localPlayerId is used as a byte
                pktRef.get().setHeader(0, this.localPlayerId, value);
                if ((slot.getPlayerId() & 0xff) !== uint8(this.localPlayerId)) {
                  this.keepAlivesSent = (this.keepAlivesSent + 1) | 0;
                }
                if (this.transmitPacketToSlot(pktRef.get(), slot) !== 0) {
                  slot.touchSendTime();
                }
                if (pktRef.get() !== 0) {
                  pktRef.get().destroy(1);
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
                const t = readTickCount();
                const lim = (slot.getLastReceiveTime() + 0xea60) | 0;
                if ((t | 0) > lim) {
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
                esi = new CPacket().initPacket();
                const a80 = slot.getDropReason();
                const a44 = slot.getPlayerId() & 0xff;
                esi.writeValuePairMessage(a44, a80);
                this.messagePacketQueue.insertItem(8, esi);
                slots.removeCurrent();
                if (slot !== 0) {
                  slot.destroy(1);
                }
                slot = slots.moveFirst();
              }
            } while (slot !== 0);
          }
          if ((readTickCount() | 0) > ((this.statsStartTick + 0x493e0) | 0)) {
            this.resetStats();
          }
          this.unlock();
        }
        Sleep(0xa);
      } while (this.isThreadRunning !== 0);
      return fieldPtr(this, 0x1a0);
    }

    // Original: sub_459bb0 at 0x459bb0
    // Marks the slot disconnected with the drop reason; if this player's own slot is in the game, broadcasts a
    // drop notice (slot id, turn sequence, reason). Then deletes every turn packet the slot still holds. Returns 0.
    /** Disconnect slot, broadcast drop notice, discard its pending turn packets. */
    dropPlayer(slot: any, reason: any) {
      let ebx: any = this;
      slot.setConnected(0);
      slot.setDropReason(reason);
      let edi = ebx.findSlotById(ebx.field_0x2a8);
      if (edi !== 0 && (edi.isInGame() & 0xffff) !== 0) {
        edi = new CPacketAck().initPacketAck();
        const result = slot.getPlayerId();
        edi.buildPlayerDroppedNotice(result, ebx.field_0x2a9, reason);
        ebx.broadcastPacket(edi);
      }
      let result = slot.popTurnPacket();
      ebx = result;
      while (ebx !== 0) {
        if (ebx !== 0) {
          ebx.destroy(1);
        }
        result = slot.popTurnPacket();
        ebx = result;
      }
      return result;
    }

    // Original: sub_459dc0 at 0x459dc0
    // If the thread loop runs, clears the flag and waits up to 5000 ms for the thread; on WAIT_FAILED logs
    // "CCUDPGameCommunication::Stop wait failed" with GetLastError.
    stop() {
      if (this.isThreadRunning !== 0) {
        this.isThreadRunning = 0;
        const waitResult = WaitForSingleObject(this.threadHandle, 0x1388);
        if ((waitResult | 0) === -1) {
          appendErrorLog("CCUDPGameCommunication::Stop wait failed", GetLastError());
        }
      }
      return;                                             // the original returns a stale value
    }

    // Original: sub_459e06 at 0x459e06
    // Under the mutex, wraps the packet in a new CPacketAck and broadcasts it. Returns 1, or 0 if the lock failed.
    sendPacket(packet: any) {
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
    setRetryTimeout(index: any, ms: any) {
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
    getRetryTimeout(index: any) {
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
    setKeepAliveInterval(ms: any) {
      this.keepAliveInterval = ms | 0;
      return ms;
    }

    // Original: sub_459f40 at 0x459f40
    // Returns count.
    setSendWindow(count: any) {
      this.sendWindow = count | 0;
      return count;
    }

    // Original: sub_459f60 at 0x459f60
    /** Return max unacknowledged packets in flight (+0x124). */
    getSendWindow() {
      return this.sendWindow;
    }

    // Original: sub_459f74 at 0x459f74
    // Returns maxPlayers (read under the mutex), or 2 if the lock failed.
    getMaxPlayers() {
      let result = 2;
      if (this.lock() !== 0) {
        result = setLo16(result, this.maxPlayers);
        this.unlock();
      }
      return result;
    }

    // Original: sub_459fa0 at 0x459fa0
    // Stored under the mutex. Returns 0 if the lock failed, else the unlock result.
    setMaxPlayers(count: any) {
      let result = this.lock();
      if (result !== 0) {
        this.maxPlayers = int16(count);
        result = this.unlock();
      }
      return result;
    }

    // Original: sub_459fc8 at 0x459fc8
    // Returns the slot's average round-trip time, or 0 if there is no such slot.
    getPlayerPing(playerId: any) {
      const slot = this.findSlotById(playerId);
      if (slot === 0) {
        return 0;
      }
      return slot.getAverageRoundTrip();
    }

    // Original: sub_45b3a0 at 0x45b3a0
    // Deleting destructor. Returns this.
    destroy(flags: any) {
        this.destructCUDPGameCommunication();
        if ((flags & 1) !== 0) {
          crtOperatorDelete(this);
        }
      return this;
    }

    // Original: sub_458a60 at 0x458a60
    // Receives up to 0x10a bytes. Datagram header: dword [0..3], sender id byte [4], dword [5..8]; payload from
    // byte 9. Datagrams from other players add (length + 0x14) to bytesReceived and count in packetsReceived.
    /** recvfrom one datagram into a new CPacketAck (*outPacket), updating receive stats; returns 1/0. */
    receiveDatagram(outPacket: any) {
      const fromLenRef = localRef(0x10);
      const fromAddr = zeroInit({}, 'SOCKADDR_IN');
      const recvBuf = new Uint8Array(0x10a);
      let result = Ordinal_WSOCK32_17(this.socket, recvBuf, 0x10a, 0, fromAddr, fromLenRef);
      const recvLen = result | 0;
      if (recvLen <= 0) {
        return 0;
      }
      let packet = new CPacketAck().initPacketAckFromAddr(pack16(fromAddr.field_0x0, fromAddr.field_0x2), fromAddr.field_0x4 | 0,
        rd32(fromAddr.field_0x8, 0), rd32(fromAddr.field_0x8, 4));
      outPacket.set(packet);
      if (packet === 0) {
        return 0;
      }
      const senderId = recvBuf[4];
      packet.setHeader(rd32(recvBuf, 0), senderId, rd32(recvBuf, 5));
      if (recvLen > 9) {
        outPacket.get().setPayloadBytes(recvBuf.subarray(9), (recvLen - 9) | 0);
      }
      const localId = this.localPlayerId;
      if ((localId & 0xff) !== (senderId & 0xff)) {
        this.bytesReceived = (this.bytesReceived + ((recvLen + 0x14) | 0)) | 0;
        this.packetsReceived = (this.packetsReceived + 1) | 0;
      }
      return 1;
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
        result = WaitForSingleObject(result, 0x9c4);
        if (result === 0) {
          return 1;
        }
      }
      return 0;
    }

    // Original: sub_458ce0 at 0x458ce0
    // Dispatches on the control type through the jump table 0x48ddf0 (types 10..15):
    //   10 join request: unknown sender → new player slot (or a "full" reply when maxPlayers slots exist);
    //   11 join accepted: own id; 12 player table; 13 message queued in messagePacketQueue;
    //   14 player-dropped notice; 15 relayed turn packet for a dropped player.
    /** Dispatches control types 10-15 (join, accept, player table, acks); deletes the packet. */
    dispatchControlPacket(packet: any) {
      let result: any = packet.parseControlType();
      let ebx: any = (result - 0xa) | 0;
      let edi: any;
      if (!ugt(ebx, 5)) {
        switch (CONTROL_PACKET_JUMP_TABLE[ebx]) {
          case 0x458d08: {
            // ---- message 10
            const senderAddr = zeroInit({}, 'SOCKADDR_IN');
            result = packet.copyAddressTo(senderAddr);
            // find slot by address
            result = this.findSlotByAddress(result);
            if (result !== 0) break;
            const slots = this.playerSlots;
            result = slots.getCount();
            if (int16(result) >= int16(this.maxPlayers)) {
              // ---- game full
              ebx = new CPacketAck().initPacketAck();
              ebx.buildGameFullReply();                            // even when NULL
              result = this.sendUnsequencedReply(ebx, packet);
              if (ebx !== 0) {
                result = ebx.destroy(1);
              }
              if (packet !== 0) {
                result = packet.destroy(1);
              }
              return result;
            }
            edi = new CNetPlayerSlot();
            const s5 = this.localPlayerId;
            const peerAddr = zeroInit({}, 'SOCKADDR_IN');
            ebx = packet.copyAddressTo(peerAddr);
            // the SOCKADDR_IN by value (4 dwords)
            edi = edi.initNetPlayerSlot(this.nextPlayerId, pack16(ebx.field_0x0, ebx.field_0x2), ebx.field_0x4 | 0,
              rd32(ebx.field_0x8, 0), rd32(ebx.field_0x8, 4), s5);
            slots.insertItem(8, edi);
            let acceptPkt = new CPacketAck().initPacketAck();
            acceptPkt.buildJoinAccepted(this.nextPlayerId);
            edi.sendPacket(acceptPkt);
            let idPkt = new CPacketAck().initPacketAck();
            idPkt.writePlayerIdMessage(this.nextPlayerId);
            edi.sendPacket(idPkt);
            this.nextPlayerId = (this.nextPlayerId + 1) | 0;
            let tablePkt = new CPacketAck().initPacketAck();
            // UNVERIFIED: playerTableParam is never written in the original (uninitialised heap); it is 0 here.
            tablePkt.buildPlayerTable(this.playerTableParam, slots);
            this.broadcastPacket(tablePkt);
            result = packet.getSequence();
            result = edi.setAckSequence(result);
            break;
          }
          case 0x458e4f: {
            // ---- message 11
            // only the low byte is written; in the original the upper three bytes are uninitialised
            const idRef = localRef(0);
            packet.readControlPlayerId(idRef);
            const slots2 = this.playerSlots;
            result = slots2.moveFirst();
            // Called on the first list item even when the list is empty (NULL), as in the original.
            result.setSenderId(idRef.get());
            edi = new CNetPlayerSlot();
            const s5 = idRef.get();
            const localAddr = zeroInit({}, 'SOCKADDR_IN');
            ebx = this.copyLocalAddress(localAddr);
            // the id byte, then the SOCKADDR_IN by value
            edi = edi.initNetPlayerSlot(idRef.get(), pack16(ebx.field_0x0, ebx.field_0x2), ebx.field_0x4 | 0,
              rd32(ebx.field_0x8, 0), rd32(ebx.field_0x8, 4), s5);
            result = slots2.insertItem(8, edi);
            this.localPlayerId = int8(idRef.get());
            break;
          }
          case 0x458ec8:
            // ---- message 12
            result = packet.applyPlayerTable(this, this.localPlayerId);
            break;
          case 0x458edc:
            // ---- message 13
            ebx = new CPacket();
            result = ebx;
            ebx = ebx.initPacket();
            result = ebx;
            if (ebx === 0) break;
            ebx.writeControlMessage10();
            result = this.messagePacketQueue.insertItem(8, ebx);
            if ((result & 0xffff) === 1) break;
            if (ebx === 0) break;
            result = ebx.destroy(1);
            break;
          case 0x458f34: {
            // ---- message 14
            const dropIdRef = localRef(0);                   // byte
            const dropTurnRef = localRef(0);                   // byte
            const dropReasonRef = localRef(0);                   // word
            // UNVERIFIED: if the sscanf assigns fewer fields the original keeps stack garbage; 0 here.
            packet.readPlayerDroppedNotice(dropIdRef, dropTurnRef, dropReasonRef);
            edi = this.findSlotById(dropIdRef.get());
            ebx = this.findSlotById(this.localPlayerId);
            result = packet.getPlayerId();
            const senderSlot = this.findSlotById(result & 0xff);
            result = packet.getPlayerId();
            if ((result & 0xff) === (this.localPlayerId & 0xff)) break;
            if (edi === 0) break;
            result = ebx.isInGame();
            if ((result & 0xffff) === 0) break;
            edi.incrementDropNoticeCount();
            result = edi.isConnected();
            if ((result & 0xffff) !== 0) {
              result = this.dropPlayer(edi, dropReasonRef.get());
              result = edi.setDropTurn(this.turnSequence);
            }
            const curTurn = int8(this.turnSequence);
            const b27 = int8(dropTurnRef.get());                 // signed compares below
            if (curTurn === b27) break;
            let toFf6;
            if (b27 === 0x7f && curTurn === 0) {
              toFf6 = true;
            } else if (curTurn <= b27) {
              toFf6 = false;
            } else if (b27 !== 0) {
              toFf6 = true;
            } else if (curTurn === 0x7f) {
              toFf6 = false;
            } else {
              toFf6 = true;
            }
            if (toFf6) {
              result = edi.nextArchivedPacket(1);
              let archived: any = result;
              if (result === 0) break;
              for (;;) {
                ebx = new CPacketAck().initPacketAck();
                ebx.buildRelayedPacket(this.localPlayerId, dropIdRef.get(), archived);
                senderSlot.sendPacket(ebx);
                result = edi.nextArchivedPacket(0);
                archived = result;
                if (result === 0) break;
              }
            } else {
              result = edi.setDropTurn(dropTurnRef.get());
            }
            break;
          }
          case 0x45906c: {
            // ---- message 15
            const srcIdRef = localRef(0);                   // byte
            const dstIdRef = localRef(0);                   // byte
            // returns a new CPacketAck
            edi = packet.unwrapRelayedPacket(srcIdRef, dstIdRef);
            const srcSlot = this.findSlotById(srcIdRef.get());
            result = this.findSlotById(dstIdRef.get());
            ebx = result;
            if (ebx === 0) break;
            if (srcSlot === 0) break;
            result = ebx.getDropTurn();
            if ((result | 0) === int8(this.turnSequence)) break;
            result = ebx.getRecoveryPeerId();
            if ((result & 0xff) === 0) {
              result = ebx.setRecoveryPeerId(srcIdRef.get());
            }
            result = ebx.getRecoveryPeerId();
            if ((result & 0xff) === (srcIdRef.get() & 0xff)) {
              result = ebx.queueTurnPacket(edi);
              break;
            }
            if (edi === 0) break;
            result = edi.destroy(1);
            break;
          }
        }
      }
      if (packet !== 0) {
        result = packet.destroy(1);
      }
      return result;
    }

    // Original: sub_459154 at 0x459154
    // Message types 11 and 12 are dropped. Type 0 clears isPingEnabled; on the host (player 1) type 0 instead sends
    // two packets to every player slot and drops the packet. Type 7 first drops the player whose address sent it.
    // Otherwise the packet is queued in messagePacketQueue (deleted if the insert fails).
    /** Drops types 11/12, host fans out type 0 acks, else queues the message in +0x178. */
    routeMessagePacket(packet: any) {
      let result = packet.getControlMessageType();
      let drop = false;
      if (result === 0xb) {
        drop = true;
      } else {
        result = packet.getControlMessageType();
        if (result === 0xc) drop = true;
      }
      if (drop) {
        if (packet !== 0) {
          result = packet.destroy(1);
        }
        return result;
      }
      result = packet.getControlMessageType();
      if (result === 0) {
        result = this;
        this.isPingEnabled = 0;
      }
      result = packet.getControlMessageType();
      let slot;
      if (result === 0 && (this.localPlayerId & 0xff) === 1) {
        // ---- host, message 0
        const slots = this.playerSlots;
        result = slots.moveFirst();
        slot = result;
        if (slot !== 0) {
          for (;;) {
            let esi = new CPacketAck().initPacketAck();
            result = slot.getPlayerId();
            result = result & 0xff;
            esi.buildHostPlayerQuitMessage(result);
            slot.sendPacket(esi);
            let type19Pkt = new CPacketAck().initPacketAck();
            result = slot.getPlayerId();
            result = result & 0xff;
            type19Pkt.buildHostType19Message(result);
            slot.sendPacket(type19Pkt);
            result = slots.moveNext();
            slot = result;
            if (slot === 0) break;
          }
        }
      } else {
        result = packet.getControlMessageType();
        if (result === 7) {
          const senderAddr = zeroInit({}, 'SOCKADDR_IN');
          const addrCopy = zeroInit({}, 'SOCKADDR_IN');
          const esi = packet.copyAddressTo(senderAddr);
          // 16-byte copy
          addrCopy.field_0x0 = esi.field_0x0;
          addrCopy.field_0x2 = esi.field_0x2;
          addrCopy.field_0x4 = esi.field_0x4;
          addrCopy.field_0x8.set(esi.field_0x8);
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
        result = this.messagePacketQueue.insertItem(8, packet);
        if ((result & 0xffff) === 1) {
          return result;
        }
      }
      if (packet !== 0) {
        result = packet.destroy(1);
      }
      return result;
    }

    // Original: sub_459300 at 0x459300
    /** Queues accepted-type packets in +0x168, otherwise hands them back to the player slot. */
    routeGamePacket(playerSlot: any, packet: any) {
      let result = packet.isImmediateType();
      if (result !== 0) {
        result = this.gamePacketQueue.insertItem(8, packet);
        return result;
      }
      result = playerSlot.queueTurnPacket(packet);
      return result;
    }

    // Original: sub_4593c1 at 0x4593c1
    /** Copies the stored SOCKADDR_IN (+0x2ac) into outAddress and returns it. */
    copyLocalAddress(outAddress: any) {
      const addr = this.localAddress;
      outAddress.field_0x0 = addr.field_0x0;                      // family
      outAddress.field_0x2 = addr.field_0x2;                      // port
      outAddress.field_0x4 = addr.field_0x4;                      // address
      outAddress.field_0x8.set(addr.field_0x8);                   // sin_zero
      return outAddress;
    }

    // Original: sub_4593e5 at 0x4593e5
    // Drains each in-game slot's turn packets into gamePacketQueue up to its turn-end packet, which gives the new
    // turn sequence and is deleted. Then queues this player's turn-sequence packet for (seq + 1) % 0x80 and updates
    // the statistics. Returns 0 on the early exit, else this.
    /** When all slots are ready, drains their packets, bumps the turn sequence and updates stats. */
    advanceTurnIfAllReady() {
      let esi: any = 1;
      // UNVERIFIED: if no turn-end packet was found, the original reads an uninitialised local here; the port uses 0.
      const seqRef = localRef(0);
      const slots = this.playerSlots;
      let item: any = slots.moveFirst();
      if (item !== 0) {
        do {
          if ((item.isTurnReady() & 0xffff) === 0) {
            esi = 0;
          }
          item = slots.moveNext();
        } while (item !== 0);
      }
      if ((esi & 0xffff) === 0) {
        return 0;
      }
      const slots2 = this.playerSlots;
      item = slots2.moveFirst();
      if (item !== 0) {
        esi = slots2;
        do {
          item.clearTurnHistory();
          item = esi.moveNext();
        } while (item !== 0);
      }
      const slots3 = this.playerSlots;
      item = slots3.moveFirst();
      if (item !== 0) {
        const queue = this.gamePacketQueue;
        do {
          if ((item.isInGame() & 0xffff) !== 0) {
            esi = item.popTurnPacket();
            while (esi.isTurnEndMessage() === 0) {
              item.archiveTurnPacket(esi);
              queue.insertItem(8, esi);
              esi = item.popTurnPacket();
            }
            item.archiveTurnPacket(esi);
            esi.readTurnEndSequence(seqRef);
            if (esi !== 0) {
              esi.destroy(1);
            }
          }
          item = slots3.moveNext();
        } while (item !== 0);
      }
      this.turnSequence = int8(seqRef.get());
      item = new CPacketAck().initPacketAck();
      const nextSeq = ((int8(seqRef.get()) + 1) % 0x80) | 0;
      item.buildTurnSequenceMessage(uint8(this.localPlayerId), nextSeq);
      this.gamePacketQueue.insertItem(8, item);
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
    sendUnsequencedReply(packet: any, addressSource: any) {
      // written at mixed widths as raw bytes
      const sendBuf = new Uint8Array(0x10c);
      wr32(sendBuf, 0, 1);
      sendBuf[4] = 2;
      wr32(sendBuf, 5, 0);
      const len = packet.getPayloadLength();
      const src = packet.getPayloadBuffer();
      // UNVERIFIED: the original can overflow the 0x103-byte payload area of its stack buffer when len > 0x103.
      memmove(sendBuf.subarray(9), src, len);
      const addrOut = zeroInit({}, 'SOCKADDR_IN');
      const to = addressSource.copyAddressTo(addrOut);
      const n = (packet.getPayloadLength() + 9) | 0;
      const sent = Ordinal_WSOCK32_20(this.socket, sendBuf, n, 0, to, 0x10);
      // carry = sent != 0
      const cf = (sent | 0) !== 0 ? 1 : 0;
      return ((((-(sent | 0)) | 0) - cf) >>> 31);
    }

    // Original: sub_458200 at 0x458200
    /** Constructor (CCUDPGameCommunication). */
    initCUDPGameCommunication(): any {
      this.initGameCommunication();
      this.unusedPacketList.initList();
      this.gamePacketQueue.initList();
      this.messagePacketQueue.initList();
      this.playerSlots.initList();
      setClass(this, CCUDPGameCommunication);
      this.socket = -1;
      this.hostName[0] = 0;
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
      this.keepAliveInterval = 0x5dc;
      this.retryTimeouts[0] = 0x63;
      value = 0x7d0;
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
      this.lastPingTick = -1000;
      G.data_4e3a04 = this;
      // UNVERIFIED: playerTableParam is never written in the original (operator new does not zero memory, so the
      // original reads heap garbage there); it stays 0 from zeroInit.
      return this;
    }

    // Original: sub_458364 at 0x458364
    // Stops the thread, deletes the items of the three packet lists, closes the socket and the mutex, destroys the
    // four CLists and returns the base destructor's result.
    /** Destructor (CCUDPGameCommunication); does not free the object. */
    destructCUDPGameCommunication(): any {
      setClass(this, CCUDPGameCommunication);
      CCUDPGameCommunication.prototype.stop.call(this);
      let queue;
      // ---- unusedPacketList
      const unusedList = this.unusedPacketList;
      let item = unusedList.moveFirst();
      if (item !== 0) {
        queue = unusedList;
        do {
          queue.removeCurrent();
          if (item !== 0) {
            item.destroy(1);
          }
          item = queue.moveFirst();
        } while (item !== 0);
      }
      // ---- gamePacketQueue
      const gameQueue = this.gamePacketQueue;
      item = gameQueue.moveFirst();
      if (item !== 0) {
        queue = gameQueue;
        do {
          queue.removeCurrent();
          if (item !== 0) {
            item.destroy(1);
          }
          item = queue.moveFirst();
        } while (item !== 0);
      }
      // ---- messagePacketQueue
      const msgQueue = this.messagePacketQueue;
      item = msgQueue.moveFirst();
      if (item !== 0) {
        queue = msgQueue;
        do {
          queue.removeCurrent();
          if (item !== 0) {
            item.destroy(1);
          }
          item = queue.moveFirst();
        } while (item !== 0);
      }
      let retVal = this.socket;
      if ((retVal | 0) !== -1) {
        Ordinal_WSOCK32_3(retVal);
        this.socket = -1;
      }
      retVal = this.mutex;
      if (retVal !== 0) {
        CloseHandle(retVal);
        this.mutex = 0;
      }
      this.playerSlots.destroyList();
      this.messagePacketQueue.destroyList();
      this.gamePacketQueue.destroyList();
      this.unusedPacketList.destroyList();
      retVal = this.destructGameCommunication();
      return retVal;
    }

    // Original: sub_459340 at 0x459340
    // Returns the destructor's result when the packet is not NULL, else 0.
    /** Queues a copy of the packet to every player slot, then deletes the original. */
    broadcastPacket(packet: any) {
      const slots = this.playerSlots;
      let slot = slots.moveFirst();
      let result = slot;
      if (slot !== 0) {
        do {
          let copy = new CPacketAck().initPacketAck();
          copy.assignFromPacketAck(packet);
          slot.sendPacket(copy);
          slot = slots.moveNext();
          result = slot;
        } while (slot !== 0);
      }
      if (packet !== 0) {
        result = packet.destroy(1);
      }
      return result;
    }

    // Original: sub_459c60 at 0x459c60
    // Datagram: [dword sequence][byte player id][dword ack number][payload]. Returns 0 if sendto returned <= 0.
    // Traffic to other players adds (length + 0x1d) to bytesSent and counts in packetsSent.
    /** Sends the packet as a datagram to the slot's address and updates byte/packet stats. */
    transmitPacketToSlot(packet: any, slot: any) {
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
      const n = (packet.getPayloadLength() + 9) | 0;
      const sent = Ordinal_WSOCK32_20(this.socket, sendBuf, n, 0, to, 0x10);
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

    vt58(...args: any[]): any { return (this as any).getRetryTimeout(...args); }   // call sites not yet resolved

}

