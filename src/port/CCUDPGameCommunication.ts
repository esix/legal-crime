// CCUDPGameCommunication (part 1) — vtable 0x48dee4, size 0x2c8, base CGameCommunication (Network.md
// "CCUDPGameCommunication"; _layouts.json "CCUDPGameCommunication"). Batch N_458200: sub_458200 .. sub_459300.
// Representations (_conventions.md §4, §11 X1/X2/X4, §12):
//  - WSOCK32 imports are called by their import names (crt-library.md import table, thunks 0x472c32..0x472c98):
//    #115 WSAStartup (0x472c32), #116 WSACleanup (0x472c38), #17 recvfrom (0x472c3e), #10 inet_addr (0x472c50),
//    #23 socket (0x472c5c), #57 gethostname (0x472c62), #52 gethostbyname (0x472c68), #9 htons (0x472c6e),
//    #2 bind (0x472c74), #3 closesocket (0x472c80), #15 ntohs (0x472c98).
//    KERNEL32: 0x401ec8 CreateMutexA, 0x401ecc CloseHandle, 0x401ed0 ReleaseMutex, 0x401ed4 WaitForSingleObject.
//  - Embedded / local SOCKADDR_IN are struct objects: +0x0 family, +0x2 port, +0x4 addr, +0x8 zero[8].
//    A SOCKADDR_IN passed by value (4 dword stack slots) is passed as pack16(family, port), addr, and the two
//    sin_zero dwords (rd32), as in free_457d79.js sub_45a710.
//  - HOSTENT results: as in free_433b20.js / CCListCommunication_part2.js, field_0xa = h_length (int16),
//    field_0xc = h_addr_list (Array of buffers). WSADATA has no W32_ layout: raw buffer.
//  - Out-params (`CPacket**`, byte/word locals passed by address) are refs from mem.js.
//  - `push dword [byte field]` arguments whose callee reads only the low byte/word are passed as the narrow value
//.
//
// CCUDPGameCommunication (part 2) — vtable 0x48dee4, size 0x2c8, base CGameCommunication (Network.md
// "CCUDPGameCommunication"; _layouts.json "CCUDPGameCommunication"). Methods 0x459340..0x459fc8: broadcast to every
// player slot (sub_459340), SOCKADDR_IN copy-out (sub_4593c1), the per-tick sequence/ack round (sub_4593e5), the
// receive/ack thread loop (vt+0x18 sub_4595d0), player drop (vt+0x48 sub_459bb0), the two sendto helpers
// (sub_459c60 / sub_459d30), Stop (vt+0x24 sub_459dc0), locked send (vt+0x28 sub_459e06) and the small accessors.
// List +0x188 holds CNetPlayerSlot items (vtable 0x48df50); the virtual calls on them name their slot target from
// _vtables.json 0x48df50. +0x168 / +0x178 receive CPacketAck (new 0x134 + sub_45a000) / CPacket (new 0x10c +
// sub_442b70) objects.
// WSOCK32 import thunk sub_472c44 (`jmp [0x401dd0]`, WSOCK32 #20 sendto(s, buf, len, flags, to, tolen)) is called by
// import name (crt-library.md import table), as CCListCommunication_part3.js does.
// Win32 imports through the IAT (crt-library.md import table): 0x401ed4 WaitForSingleObject, 0x401ed8 GetLastError,
// 0x401f14 Sleep.
//
// CCUDPGameCommunication (part 3) — vtable 0x48dee4, size 0x2c8, base CGameCommunication (Network.md
// "CCUDPGameCommunication"; _layouts.json "CCUDPGameCommunication"). Deleting destructor (vt+0x00).
// <imports>
import { G } from "../runtime/globals.js";
import { ro_u32 } from "../runtime/image.js";
import { zeroInit } from "../runtime/layouts.js";
import { fieldPtr, i16, i8, lo16s, localRef, pack16, rd16u, rd32, setLo16, u8, ugt, wr32 } from "../runtime/mem.js";
import { CloseHandle, CreateMutexA, GetLastError, Ordinal_WSOCK32_10, Ordinal_WSOCK32_115, Ordinal_WSOCK32_116, Ordinal_WSOCK32_15, Ordinal_WSOCK32_17, Ordinal_WSOCK32_2, Ordinal_WSOCK32_20, Ordinal_WSOCK32_23, Ordinal_WSOCK32_3, Ordinal_WSOCK32_52, Ordinal_WSOCK32_57, Ordinal_WSOCK32_9, ReleaseMutex, Sleep, WaitForSingleObject } from "../runtime/win32.js";
import { CGameCommunication, CNetPlayerSlot, CPacket, CPacketAck, setClass } from "./classes.ts";
import { crtBeginThread, crtEndThread, crtOperatorDelete, memmove, memset, strcpy } from "./crt.js";
import { readTickCount } from "./free_407e51.js";
import { setSocketNonBlocking } from "./free_42ff42.js";
import { appendErrorLog } from "./free_433b20.js";
import { isImmediatePacketType, isTurnEndPacket, parseDropNoticePacket, parsePacketPlayerId, parseTurnEndSequence, syncPlayerSlotsFromTable, unwrapRelayedPacket } from "./free_457d79.js";
// </imports>

// Original: sub_4584a0 at 0x4584a0
// Receive-thread procedure (start address pushed by sub_4586a8 @0x45884b for _beginthread, s0 = the
// CCUDPGameCommunication). Runs this->vt[0x18] (sub_4595d0, the receive loop) and ends the thread (_endthread,
// noreturn).
/** Receive thread entry: runs the communication object's loop, then ends the thread. */
export function runUdpCommReceiveThread(comm: any) {
  comm.runThreadLoop();
  crtEndThread();
  // unreachable after _endthread
  return;                                             // eax not set: original returns caller's stale eax
}

// vtable 0x48dee4
export class CCUDPGameCommunication extends CGameCommunication {
    // Original: sub_4584b2 at 0x4584b2
    // vt+0x0c. __thiscall (ecx = this, spilled to [ebp-0x2b0] @0x4584be), plain ret. Start as client-side endpoint:
    // WSAStartup(1.1), creates the UDP socket (+0x4), stores the local host address into the SOCKADDR_IN +0x2ac,
    // binds the socket to the first free local port in [0x2a08, 0x2a09) and stores that port in +0x2ae.
    // Returns 0 on success (or when the socket already exists), 1/2/3 at the failure points.
    openSocket(): any {
      // [ebp-0x2ac..ebp-0x11d]: WSADATA (0x190 bytes). No W32_WSADATA layout exists (spec gap): raw buffer.
      const wsaData = new Uint8Array(0x190);
      const hostNameBuf = new Uint8Array(0x100);              // [ebp-0x118..ebp-0x19]: host name buffer
      let hostEnt: any = 0;                                    // [ebp-0x11c]: HOSTENT* (gethostbyname result)
      const addrBytes = new Uint8Array(4);                   // [ebp-0x18..ebp-0x15]: 4-byte local, written once, never read
      const bindAddr = zeroInit({}, 'SOCKADDR_IN');         // [ebp-0x14..ebp-0x5]: bind address SOCKADDR_IN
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
      let fail: any = false;
      if ((rc | 0) === -1) {
        fail = true;
      } else {
        rc = Ordinal_WSOCK32_52(hostNameBuf);
        hostEnt = rc;
        if (rc === 0) fail = true;
      }
      if (!fail) {
        let family: any = 2;
        this.localAddress.field_0x0 = family;
        // (h_addr_list[0]); add edx, 0x2b0; push edx; call 0x469380 (memmove)
        // The h_length host bytes are deserialized into sin_addr (and on into sin_zero when h_length > 4) by the
        // sub_469380 struct<->bytes rule.
        memmove(fieldPtr(this.localAddress, 0x4), rc.field_0xc[0], i16(rc.field_0xa));
        bindAddr.field_0x0 = 2;
        bindAddr.field_0x4 = 0;
        // UNVERIFIED: sin_zero [ebp-0xc..ebp-0x5] is never written (stack garbage); it stays 0 from zeroInit.
        memmove(addrBytes, hostEnt.field_0xc[0], 4);
        let bound: any = 0;
        let portNo: any = 0x2a08;
        // two memmove calls
        do {
          bindAddr.field_0x2 = Ordinal_WSOCK32_9(portNo) & 0xffff;
          rc = Ordinal_WSOCK32_2(this.socket, bindAddr, 0x10);
          if (rc === 0) {
            bound = 1;
          }
          portNo = (portNo & 0xffff0000) | ((portNo + 1) & 0xffff);
          if ((bound & 0xffff) !== 0) break;
        } while ((portNo & 0xffff) < 0x2a09);
        if ((bound & 0xffff) !== 0) {
          // call 0x472c98 (ntohs). The dword is sin_port plus the low word
          // of sin_addr; ntohs reads only the low word, so the port word is passed.
          rc = Ordinal_WSOCK32_15(bindAddr.field_0x2);
          if ((rc & 0xffff) > 0x2a08) {
            rc = Ordinal_WSOCK32_15(bindAddr.field_0x2) & 0xffff;
            // "Default port is not selected!"
            appendErrorLog(0x48ddd0, rc);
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
    // vt+0x10. __thiscall (ecx = this), plain ret. Returns 1 if the mutex handle +0x10c is nonzero, else 0.
    isOpen(): any {
      // inc eax → 0 if +0x10c == 0, else 1
      // (+0x10c holds the CreateMutexA HANDLE, a host object: unsigned < 1 is the NULL test, §4)
      const result = (this.mutex === 0 ? -1 : 0) + 1;
      return result;
    }

    // Original: sub_4586a8 at 0x4586a8
    // vt+0x14. __thiscall (ecx = this, @0x4586b2), 2 stack slots (ret 8): s0 = host name (char*, NULL = host the game),
    // s1 = port. Copies the host name into +0x8, stores the port in +0x108, builds the server SOCKADDR_IN (local host
    // address when s0 is NULL, else inet_addr(+0x8)), creates the player slot for the server (CNetPlayerSlot, id 1)
    // in list +0x188 and queues its first packet, makes the socket non-blocking (sub_433af0) and starts the receive
    // thread sub_4584a0. Returns 0 on success, 1..6 at the failure points.
    start(hostName: any, port: any): any {
      const serverAddr = zeroInit({}, 'SOCKADDR_IN');        // [ebp-0x120..ebp-0x111]: server SOCKADDR_IN
      const hostNameBuf = new Uint8Array(0x100);              // [ebp-0x110..ebp-0x11]: host name buffer
      if (hostName !== 0) {
        // UNVERIFIED: original can overflow hostName (+0x8) (char[0x100]) here.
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
        // (h_addr_list[0]); lea eax, [ebp-0x11c]; push eax; call 0x469380 (memmove); add esp, 0xc
        // The h_length host bytes are deserialized into sin_addr (and on into sin_zero when h_length > 4) by the
        // sub_469380 struct<->bytes rule.
        memmove(fieldPtr(serverAddr, 0x4), result.field_0xc[0], i16(result.field_0xa));
      } else {
        result = Ordinal_WSOCK32_10(this.hostName);
        serverAddr.field_0x4 = result >>> 0;
      }
      if ((serverAddr.field_0x4 | 0) === -1) {
        return 3;
      }
      if (hostName === 0) {
        this.localPlayerId = 1;
        let hostSlot: any = new CNetPlayerSlot().initNetPlayerSlot(1, pack16(serverAddr.field_0x0, serverAddr.field_0x2), serverAddr.field_0x4 | 0,
          rd32(serverAddr.field_0x8, 0), rd32(serverAddr.field_0x8, 4), 1);
        if (hostSlot === 0) {
          return 4;
        }
        this.playerSlots.insertItem(8, hostSlot);
        let idPkt: any = new CPacketAck().initPacketAck();
        // called even when NULL, as in the original
        idPkt.writePlayerIdMessage(1);
        hostSlot.sendPacket(idPkt);
      } else {
        let serverSlot: any = new CNetPlayerSlot().initNetPlayerSlotFromHost(1, hostName, port, 0);
        if (serverSlot === 0) {
          return 4;
        }
        this.playerSlots.insertItem(8, serverSlot);
        let joinPkt: any = new CPacketAck().initPacketAck();
        joinPkt.buildJoinRequest();                                // even when NULL
        serverSlot.sendPacket(joinPkt);
      }
      result = setSocketNonBlocking(this.socket);
      if ((result | 0) === -1) {
        return 5;
      }
      // thread proc VA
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
    // vt+0x1c. __thiscall (ecx = this, @0x458907), 1 stack slot (ret 4): s0 = CPacket** out-param (ref). Under the
    // mutex, takes the first item of list +0x168, copies its payload into a new CPacket (*s0) and deletes the item.
    // Returns 1 when a packet was produced, else 0.
    receiveGamePacket(outPacket: any): any {
      let locked: any = this.lock();
      if (locked === 0) {
        return 0;
      }
      const queue = this.gamePacketQueue;
      const queued = queue.navigate(4);
      if (queued === 0) {
        this.unlock();
        return 0;
      }
      let packet: any = new CPacket().initPacket();
      outPacket.set(packet);
      const len = queued.getPayloadLength();
      const data = queued.getPayloadBuffer();
      // s0 = data, s1 = length
      outPacket.get().setPayloadBytes(data, len);
      queue.removeCurrent();
      if (queued !== 0) {
        queued.destroy(1);
      }
      this.unlock();
      return 1;
    }

    // Original: sub_4589b0 at 0x4589b0
    // vt+0x20. __thiscall (ecx = this, @0x4589b7), 1 stack slot (ret 4): s0 = CPacket** out-param (ref). Same as
    // sub_458900 for list +0x178.
    receiveMessagePacket(outPacket: any): any {
      let locked: any = this.lock();
      if (locked === 0) {
        return 0;
      }
      const queue = this.messagePacketQueue;
      const queued = queue.navigate(4);
      if (queued === 0) {
        this.unlock();
        return 0;
      }
      let packet: any = new CPacket().initPacket();
      outPacket.set(packet);
      const len = queued.getPayloadLength();
      // call sub_405250. ecx is not reloaded: sub_405230 never writes ecx
      // (0x405230..0x405243), so ecx is still ebx.
      const data = queued.getPayloadBuffer();
      // s0 = data, s1 = length
      outPacket.get().setPayloadBytes(data, len);
      queue.removeCurrent();
      if (queued !== 0) {
        queued.destroy(1);
      }
      this.unlock();
      return 1;
    }

    // Original: sub_458b83 at 0x458b83
    // vt+0x3c. __thiscall (ecx = this, @0x458b8c), 1 stack slot (ret 4): s0 read as int16 (movsx word). Spins until
    // the mutex is taken, then for every player slot of list +0x188 whose id (slot vt+0x44, byte) equals s0 calls
    // slot vt+0x54(0); unlocks. Returns the sub_458b36 (ReleaseMutex) result.
    deactivatePlayer(playerId: any): any {
      let result: any;
      do {
        result = this.lock();
      } while (result === 0);
      const slots = this.playerSlots;
      let slot: any = slots.navigate(4);
      if (slot !== 0) {
        const id = lo16s(playerId);
        do {
          result = slot.getPlayerId();
          result = result & 0xff;
          if (result === id) {
            slot.setInGame(0);
          }
          slot = slots.navigate(5);
        } while (slot !== 0);
      }
      result = this.unlock();
      return result;
    }

    // Original: sub_458bf2 at 0x458bf2
    // vt+0x4c. __thiscall (ecx = this, spilled to [ebp-0x10] @0x458bfb), 1 stack slot (ret 4): s0 = SOCKADDR_IN*.
    // Returns the player slot of list +0x188 whose address (slot vt+0x3c = &slot+0x78) has the same sin_addr and
    // sin_port as s0, else 0.
    /** Return player slot whose SOCKADDR_IN address/port match, else 0. */
    findSlotByAddress(address: any): any {
      const slots = this.playerSlots;
      let slot: any = slots.navigate(4);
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
        slot = slots.navigate(5);
      } while (slot !== 0);
      return 0;
    }

    // Original: sub_458c70 at 0x458c70
    // vt+0x50. __thiscall (ecx = this, spilled to [ebp-0x8] @0x458c78), 1 stack slot (ret 4): s0 read as a byte
    // (`cmp al, byte [ebp+8]`). Returns the player slot of list +0x188 whose id (slot vt+0x44) equals s0, else 0.
    /** Return player slot with the given id byte, else 0. */
    findSlotById(playerId: any): any {
      const slots = this.playerSlots;
      let slot: any = slots.navigate(4);
      if (slot === 0) {
        return 0;
      }
      do {
        const id = slot.getPlayerId();
        if ((id & 0xff) === (playerId & 0xff)) {
          return slot;
        }
        slot = slots.navigate(5);
      } while (slot !== 0);
      return 0;
    }

    // Original: sub_458cc8 at 0x458cc8
    // vt+0x54. __thiscall (ecx = this), plain ret. Returns &this+0x188 (the player-slot CList).
    /** Return the embedded player-slot CList (+0x188). */
    getSlotList(): any {
      return this.playerSlots;
    }

    // Original: sub_4595d0 at 0x4595d0
    // vt+0x18. __thiscall (ecx = this, @0x4595d9), plain ret. The receive/ack thread loop (thread proc sub_4584a0 calls
    // it). Sets +0x1a0 = 1 and loops while +0x1a0 != 0: under the mutex (sub_458b50 / sub_458b36) it sends the periodic
    // ping (every 1000 ms when +0x2c0 and more than one slot), dispatches received datagrams (sub_458a60), drains every
    // slot's queued input (vt+0x1c) and output (vt+0x10), resends unacknowledged packets (vt+0x28) and acks
    // (vt+0x8c timeout vs +0x114), runs sub_4593e5, drops timed-out slots (60000 ms, vt+0x48 sub_459bb0) and moves
    // in-sequence slots' packets to +0x178; then Sleep(10).
    // Returns eax = &this->isThreadRunning (+0x1a0) (`mov eax, [ebp-0x4]` @0x459b02), an interior pointer (§12b fieldPtr).
    runThreadLoop(): any {
      let value: any = 1;
      this.isThreadRunning = value;
      if (value === 0) {
        return value;
      }
      // interior pointers kept in locals: [ebp-0x18] = &+0x2c0, [ebp-0x14] = &+0x2c4,
      // as the scalar field, so the port reads/writes the field directly.
      const pktRef = localRef(0);                         // [ebp-0x68]: out-param of sub_458a60 and packet temp
      let pingPkt: any = 0;                                     // [ebp-0x64]: ping packet
      const srcAddr = zeroInit({}, 'SOCKADDR_IN');         // [ebp-0x60..ebp-0x51]: SOCKADDR_IN local
      const addrOut = zeroInit({}, 'SOCKADDR_IN');         // [ebp-0x50..ebp-0x41]: SOCKADDR_IN local
      let activeCount: any = 0;                                     // [ebp-0x40]: int16 count (always set @0x459aa0 before use)
      let dropQuorum: any = 0;                                     // [ebp-0x24]
      let slot: any = 0;
      let esi: any = 0;
      let slots: any = 0;
      do {
        if (this.lock() !== 0) {
          if (this.isPingEnabled !== 0 && lo16s(this.playerSlots.getCount()) > 1 &&
              (readTickCount() | 0) > ((this.lastPingTick + 0x3e8) | 0)) {
            pingPkt = new CPacketAck().initPacketAck();
            if (pingPkt !== 0) {
              this.lastPingTick = readTickCount() | 0;
              slot = this.playerSlots.navigate(4);
              if (slot !== 0) {
                slots = this.playerSlots;
                do {
                  slot.recordPingSent(this.lastPingTick);
                  slot = slots.navigate(5);
                } while (slot !== 0);
              }
              pingPkt.buildPingRequest(u8(this.localPlayerId), this.lastPingTick);
              this.broadcastPacket(pingPkt);
            }
          }
          if (this.receiveDatagram(pktRef) !== 0) {
            do {
              esi = pktRef.get().copyAddressTo(addrOut);
              // movsd x4 (copy the 16-byte SOCKADDR_IN)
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
            slot = this.playerSlots.navigate(4);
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
                slot = slots.navigate(5);
              } while (slot !== 0);
            }
          } while ((esi & 0xffff) !== 0);
          slots = this.playerSlots;
          do {
            esi = 0;
            slot = this.playerSlots.navigate(4);
            while (slot !== 0) {
              pktRef.set(slot.peekOutgoingPacket());
              if (pktRef.get() !== 0) {
                esi = 1;
                if (this.transmitPacketToSlot(pktRef.get(), slot) === 0) {
                  esi = 0;                                // falls into 0x459a97
                  break;
                }
                slot.markHeadSent();
              }
              slot = slots.navigate(5);
            }
          } while ((esi & 0xffff) !== 0);
          activeCount = 0;
          slot = this.playerSlots.navigate(4);
          if (slot !== 0) {
            do {
              if ((slot.isConnected() & 0xffff) !== 0 && (slot.isInGame() & 0xffff) !== 0) {
                activeCount = i16(activeCount + 1);
              }
              pktRef.set(slot.findPacketToResend(this));
              if (pktRef.get() !== 0) {
                // both only dereferenced below
                do {
                  value = slot.getAckSequence();
                  pktRef.get().setAckNumber(value);
                  pktRef.get().incrementResendCount();
                  if ((slot.getPlayerId() & 0xff) !== u8(this.localPlayerId)) {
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
                // call sub_45a8e4. The dword push of +0x2a8 is a char argument (callee reads the low byte).
                pktRef.get().setHeader(0, this.localPlayerId, value);
                if ((slot.getPlayerId() & 0xff) !== u8(this.localPlayerId)) {
                  this.keepAlivesSent = (this.keepAlivesSent + 1) | 0;
                }
                if (this.transmitPacketToSlot(pktRef.get(), slot) !== 0) {
                  slot.touchSendTime();
                }
                if (pktRef.get() !== 0) {
                  pktRef.get().destroy(1);
                }
              }
              slot = this.playerSlots.navigate(5);
            } while (slot !== 0);
          }
          this.advanceTurnIfAllReady();
          slot = this.playerSlots.navigate(4);
          if (slot !== 0) {
            dropQuorum = (i16(activeCount) - 1) | 0;
            slots = this.playerSlots;
            do {
              if ((slot.isConnected() & 0xffff) !== 0) {
                const t = readTickCount();
                const lim = (slot.getLastReceiveTime() + 0xea60) | 0;
                if ((t | 0) > lim) {
                  // The dword push of +0x2a9 also covers +0x2aa..+0x2ac; the callee reads the low byte.
                  slot.setDropTurn(this.turnSequence);
                  this.dropPlayer(slot, 0);
                  slot = slots.navigate(5);
                  continue;
                }
              }
              if ((slot.isConnected() & 0xffff) !== 0 || i16(slot.getDropNoticeCount()) < dropQuorum ||
                  (slot.getDropTurn() | 0) !== i8(this.turnSequence)) {
                slot = slots.navigate(5);
              } else {
                esi = new CPacket().initPacket();
                const a80 = slot.getDropReason();
                const a44 = slot.getPlayerId() & 0xff;
                esi.writeValuePairMessage(a44, a80);
                this.messagePacketQueue.insertItem(8, esi);
                slots.removeCurrent();                          // remove at cursor
                if (slot !== 0) {
                  slot.destroy(1);
                }
                slot = slots.navigate(4);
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
    // vt+0x48. __thiscall (ecx = this, @0x459bb6), 2 stack slots (ret 8): s0 = CNetPlayerSlot, s1 = value for the
    // slot's vt+0x84. Marks the slot (vt+0x5c(0), vt+0x84(s1)); if this player's own slot (vt+0x50 sub_458c70 with id
    // +0x2a8) is ready (vt+0x58), broadcasts a CPacketAck built by sub_45a1d0(slot id, +0x2a9, s1). Then deletes every
    // packet the slot still delivers (vt+0x24). Returns eax = 0 (the last vt+0x24 result).
    /** Disconnect slot, broadcast drop notice, discard its pending turn packets. */
    dropPlayer(slot: any, reason: any): any {
      let ebx: any = this;
      slot.setConnected(0);
      slot.setDropReason(reason);
      // call [vt+0x50] (sub_458c70). The dword push of +0x2a8
      // is a char argument.
      let edi: any = ebx.findSlotById(ebx.field_0x2a8);
      if (edi !== 0 && (edi.isInGame() & 0xffff) !== 0) {
        edi = new CPacketAck().initPacketAck();
        // left on the stack across the vt+0x44 call
        // (sub_45b250 takes no stack slot) and consumed by sub_45a1d0 as s1/s2 (§7a stack sharing). The dword push of
        // +0x2a9 also covers +0x2aa..+0x2ac; sub_45a1d0 reads its low byte (movsx byte [ebp+0xc] @0x45a1ec).
        const result = slot.getPlayerId();
        edi.buildPlayerDroppedNotice(result, ebx.field_0x2a9, reason);
        ebx.broadcastPacket(edi);
      }
      let result: any = slot.popTurnPacket();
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
    // vt+0x24 (Stop). __thiscall (ecx = this, @0x459dc4), plain ret. If the thread loop runs (+0x1a0), clears the flag
    // and waits 5000 ms for the thread handle +0x110; on WAIT_FAILED logs "CCUDPGameCommunication::Stop wait failed"
    // (0x48de08) with GetLastError via sub_437280.
    stop(): any {
      if (this.isThreadRunning !== 0) {
        this.isThreadRunning = 0;
        const waitResult = WaitForSingleObject(this.threadHandle, 0x1388);
        if ((waitResult | 0) === -1) {
          appendErrorLog(0x48de08, GetLastError());
        }
      }
      return;                                             // eax not set: original returns caller's stale eax
    }

    // Original: sub_459e06 at 0x459e06
    // vt+0x28 (send). __thiscall (ecx = this, @0x459e0b), 1 stack slot (ret 4): s0 = packet. Under the mutex, wraps s0
    // in a new CPacketAck (sub_45a9d0) and broadcasts it (sub_459340). Returns 1, or 0 if the lock failed.
    sendPacket(packet: any): any {
      if (this.lock() === 0) {
        return 0;
      }
      let copy: any = new CPacketAck().initPacketAck();
      copy.assignPayloadFrom(packet);
      this.broadcastPacket(copy);
      this.unlock();
      return 1;
    }

    // Original: sub_459e60 at 0x459e60
    // vt+0x2c. __thiscall (ecx = this, @0x459e64), 2 stack slots (ret 8): s0 = index (low word, signed), s1 = value.
    // Stores s1 into the int32[3] array +0x118 when index < 3 (signed 16-bit compare). _abi.json returns "ax-only".
    setRetryTimeout(index: any, ms: any): any {
      const idx = lo16s(index);
      if (idx < 0x3) {
        // UNVERIFIED: a negative index writes before the array (original writes into +0x114/+0x110/...); the typed
        // array ignores it.
        this.retryTimeouts[idx] = ms | 0;
        // UNVERIFIED: ax here is the low word of the object address (mov eax, [ebp-0x4] @0x459e77), not representable;
        // the port returns the object. No caller reads it (vt+0x2c sites 0x41c36e..0x41ce34 discard eax).
        return this;
      }
      return idx & 0xffff;
    }

    // Original: sub_459e87 at 0x459e87
    // vt+0x58. __thiscall (ecx = this, @0x459e8b), 1 stack slot (ret 4): s0 = index (low word, signed). Returns
    // element [index] of the int32[3] array +0x118 when index < 2 (signed 16-bit compare), else element [2] (+0x120).
    /** Return resend timeout for retry index, clamped to entry 2. */
    getRetryTimeout(index: any): any {
      const idx = lo16s(index);
      if (idx < 0x2) {
        // UNVERIFIED: a negative index reads before the array (+0x114/+0x110/... in the original); the typed array
        // yields no element there.
        return this.retryTimeouts[idx];
      }
      return this.retryTimeouts[2];
    }

    // Original: sub_459ec0 at 0x459ec0
    // vt+0x60. __thiscall (ecx = this, @0x459ec4), plain ret. Resets the statistics: +0x128 = GetTickCount, +0x12c..+0x144,
    // +0x14c, +0x154 = 0; state +0x150 1 → 2. Returns eax = 0.
    /** Reset traffic statistics and start time; state 1 becomes 2. */
    resetStats(): any {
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
    // vt+0x30. __thiscall (ecx = this, @0x459f24), 1 stack slot (ret 4): s0 → +0x114. eax at return = s0.
    setKeepAliveInterval(ms: any): any {
      this.keepAliveInterval = ms | 0;
      return ms;
    }

    // Original: sub_459f40 at 0x459f40
    // vt+0x38. __thiscall (ecx = this, @0x459f44), 1 stack slot (ret 4): s0 → +0x124. eax at return = s0.
    setSendWindow(count: any): any {
      this.sendWindow = count | 0;
      return count;
    }

    // Original: sub_459f60 at 0x459f60
    // vt+0x5c. __thiscall (ecx = this, @0x459f64), plain ret. Returns +0x124.
    /** Return max unacknowledged packets in flight (+0x124). */
    getSendWindow(): any {
      return this.sendWindow;
    }

    // Original: sub_459f74 at 0x459f74
    // vt+0x04. __thiscall (ecx = this, @0x459f79), plain ret. Returns the max-player word +0x2bc read under the mutex
    // (zero-extended into esi = 2's upper half), or 2 if the lock failed.
    getMaxPlayers(): any {
      let result: any = 2;
      if (this.lock() !== 0) {
        result = setLo16(result, this.maxPlayers);
        this.unlock();
      }
      return result;
    }

    // Original: sub_459fa0 at 0x459fa0
    // vt+0x34. __thiscall (ecx = this, @0x459fa4), 1 stack slot (ret 4): s0 = max players (low word) → word +0x2bc,
    // stored under the mutex. Returns eax: 0 if the lock failed, else sub_458b36's result.
    setMaxPlayers(count: any): any {
      let result: any = this.lock();
      if (result !== 0) {
        this.maxPlayers = lo16s(count);
        result = this.unlock();
      }
      return result;
    }

    // Original: sub_459fc8 at 0x459fc8
    // vt+0x08. __thiscall (ecx = this, @0x459fcd), 1 stack slot (ret 4): s0 = player id. Looks up the slot through
    // vt+0x50 (sub_458c70); returns 0 if none, else the slot's vt+0xac (sub_45b275, average round-trip).
    getPlayerPing(playerId: any): any {
      const slot = this.findSlotById(playerId);
      if (slot === 0) {
        return 0;
      }
      return slot.getAverageRoundTrip();
    }

    // Original: sub_45b3a0 at 0x45b3a0
    // vt+0x00 (deleting dtor). __thiscall (ecx = this, @0x45b3a4), 1 stack slot (ret 4): s0 = flags (bit 0 = free).
    // Runs the dtor sub_458364 and, if (s0 & 1), operator delete. Returns this.
    destroy(flags: any): any {
        this.destructCUDPGameCommunication();
        if ((flags & 0x1) !== 0) {
          crtOperatorDelete(this);
        }
      return this;
    }

    // Original: sub_458a60 at 0x458a60
    // __thiscall (ecx = this, @0x458a6c), 1 stack slot (ret 4): s0 = CPacketAck** out-param (ref). Callers:
    // sub_4595d0 (2 sites). recvfrom() one datagram (up to 0x10a bytes) into a new CPacketAck (*s0) tagged with the
    // sender address; header = dword [0..3], byte [4], dword [5..8] (sub_45a8e4), payload from byte 9. Datagrams
    // whose byte [4] differs from the own player id (+0x2a8) add (length + 0x14) to +0x12c and count in +0x138.
    // Returns 1 when a packet was produced, else 0.
    /** recvfrom one datagram into a new CPacketAck (*outPacket), updating receive stats; returns 1/0. */
    receiveDatagram(outPacket: any): any {
      const fromLenRef = localRef(0x10);
      const fromAddr = zeroInit({}, 'SOCKADDR_IN');         // [ebp-0x18..ebp-0x9]: sender SOCKADDR_IN
      const recvBuf = new Uint8Array(0x10a);              // [ebp-0x124..ebp-0x1b]: receive buffer
      let result: any = Ordinal_WSOCK32_17(this.socket, recvBuf, 0x10a, 0, fromAddr, fromLenRef);
      const recvLen = result | 0;
      if (recvLen <= 0) {
        return 0;
      }
      let packet: any = new CPacketAck().initPacketAckFromAddr(pack16(fromAddr.field_0x0, fromAddr.field_0x2), fromAddr.field_0x4 | 0,
        rd32(fromAddr.field_0x8, 0), rd32(fromAddr.field_0x8, 4));
      outPacket.set(packet);
      if (packet === 0) {
        return 0;
      }
      const senderId = recvBuf[4];
      // s1 is edx with dl = byte [4]; its upper bytes are whatever sub_45a050 left in edx, and sub_45a8e4 reads only
      // the low byte (0x45a8f2 `mov al, byte [ebp+0xc]`), so the byte is passed.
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
    // __thiscall (ecx = this), plain ret. Unlock: ReleaseMutex(+0x10c); returns its result.
    /** Releases the comm mutex (+0x10c); returns ReleaseMutex's result. */
    unlock(): any {
      const result = ReleaseMutex(this.mutex);
      return result;
    }

    // Original: sub_458b50 at 0x458b50
    // __thiscall (ecx = this), plain ret. Lock: returns 1 if the mutex +0x10c exists and WaitForSingleObject(+0x10c,
    // 0x9c4 ms) returned WAIT_OBJECT_0 (0), else 0.
    /** Waits up to 2500 ms for the comm mutex (+0x10c); returns 1 if acquired, else 0. */
    lock(): any {
      let result: any = this.mutex;
      if (result !== 0) {
        result = WaitForSingleObject(result, 0x9c4);
        if (result === 0) {
          return 1;
        }
      }
      return 0;
    }

    // Original: sub_458ce0 at 0x458ce0
    // __thiscall (ecx = this, @0x458ce9), 1 stack slot (ret 4): s0 = received CPacketAck (deleted at the end).
    // Callers: sub_4595d0 @0x4599fc, @0x459b6b. Dispatches on the message type (sub_45a6b5) - 10 through jump table
    // 0x48ddf0 (6 entries: 0x458d08, 0x458e4f, 0x458ec8, 0x458edc, 0x458f34, 0x45906c):
    //   10 join request: unknown sender → new player slot (or a "full" reply when list +0x188 holds +0x2bc slots);
    //   11 join accepted: own id; 12 player table (sub_45a710); 13 game packet queued in +0x178;
    //   14 / 15 acknowledgement handling between player slots.
    /** Dispatches control types 10-15 (join, accept, player table, acks); deletes the packet. */
    dispatchControlPacket(packet: any): any {
      let result: any = packet.parseControlType();
      let ebx: any = (result - 0xa) | 0;
      let edi: any;
      if (!ugt(ebx, 5)) {
        switch (ro_u32(0x48ddf0 + ebx * 4)) {
          case 0x458d08: {
            // ---- message 10
            const senderAddr = zeroInit({}, 'SOCKADDR_IN');   // [ebp-0x68..ebp-0x59]: SOCKADDR_IN out-param
            result = packet.copyAddressTo(senderAddr);
            // find slot by address
            result = this.findSlotByAddress(result);
            if (result !== 0) break;
            const slots = this.playerSlots;
            result = slots.getCount();
            if (lo16s(result) >= i16(this.maxPlayers)) {
              // ---- 0x459102: game full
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
            const peerAddr = zeroInit({}, 'SOCKADDR_IN'); // [ebp-0x58..ebp-0x49]: SOCKADDR_IN out-param
            ebx = packet.copyAddressTo(peerAddr);
            // mov ecx, edi; call sub_45ab40 (ret 0x18). s1..s4 = the SOCKADDR_IN by value (4 dwords).
            edi = edi.initNetPlayerSlot(this.nextPlayerId, pack16(ebx.field_0x0, ebx.field_0x2), ebx.field_0x4 | 0,
              rd32(ebx.field_0x8, 0), rd32(ebx.field_0x8, 4), s5);
            slots.insertItem(8, edi);
            let acceptPkt: any = new CPacketAck().initPacketAck();
            // var_4 = &this->nextPlayerId (+0x198)
            acceptPkt.buildJoinAccepted(this.nextPlayerId);
            edi.sendPacket(acceptPkt);
            let idPkt: any = new CPacketAck().initPacketAck();
            idPkt.writePlayerIdMessage(this.nextPlayerId);
            edi.sendPacket(idPkt);
            this.nextPlayerId = (this.nextPlayerId + 1) | 0;
            let tablePkt: any = new CPacketAck().initPacketAck();
            // s0 = +0x19c, s1 = &this->playerSlots (+0x188)
            // UNVERIFIED: +0x19c is never written in the original (uninitialised heap); it is 0 here (zeroInit, X2).
            tablePkt.buildPlayerTable(this.playerTableParam, slots);
            this.broadcastPacket(tablePkt);
            result = packet.getSequence();
            result = edi.setAckSequence(result);
            break;
          }
          case 0x458e4f: {
            // ---- message 11
            // [ebp-0x3c]: dword local; sub_45a6e0 writes its low byte, the upper three bytes are uninitialised.
            const idRef = localRef(0);
            parsePacketPlayerId(packet, idRef);
            const slots2 = this.playerSlots;
            result = slots2.navigate(4);
            // call [edx+0x40]. The callee reads
            // only the low byte (sub_45b230 `mov al, byte [ebp+8]`); the byte is passed. Called on the
            // first list item even when the list is empty (NULL), as in the original.
            result.setSenderId(idRef.get());
            edi = new CNetPlayerSlot();
            const s5 = idRef.get();
            const localAddr = zeroInit({}, 'SOCKADDR_IN'); // [ebp-0x38..ebp-0x29]: SOCKADDR_IN out-param
            ebx = this.copyLocalAddress(localAddr);
            // mov ecx, edi; call sub_45ab40 (ret 0x18). s0 = the id byte; s1..s4 = SOCKADDR_IN by value.
            edi = edi.initNetPlayerSlot(idRef.get(), pack16(ebx.field_0x0, ebx.field_0x2), ebx.field_0x4 | 0,
              rd32(ebx.field_0x8, 0), rd32(ebx.field_0x8, 4), s5);
            result = slots2.insertItem(8, edi);
            this.localPlayerId = i8(idRef.get());
            break;
          }
          case 0x458ec8:
            // ---- message 12
            // (s1 = the byte +0x2a8 pushed as a dword)
            result = syncPlayerSlotsFromTable(packet, this, this.localPlayerId);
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
            const dropIdRef = localRef(0);                   // byte [ebp-0x28] (out-param of sub_45a230)
            const dropTurnRef = localRef(0);                   // byte [ebp-0x27]
            const dropReasonRef = localRef(0);                   // word [ebp-0x26]
            // UNVERIFIED: if sub_45a230's sscanf assigns fewer fields the original keeps stack garbage; 0 here.
            parseDropNoticePacket(packet, dropIdRef, dropTurnRef, dropReasonRef);
            // mov edi, eax. The dword is
            // bytes [ebp-0x28..ebp-0x25]; sub_458c70 reads only the low byte.
            edi = this.findSlotById(dropIdRef.get());
            // byte read, X1
            ebx = this.findSlotById(this.localPlayerId);
            result = packet.getPlayerId();
            // mov [ebp-0x24], eax. sub_45a8a1 sets only al
            // (0x45a8ab); sub_458c70 reads only the low byte, so the byte is passed.
            const senderSlot = this.findSlotById(result & 0xff);
            result = packet.getPlayerId();
            if ((result & 0xff) === (this.localPlayerId & 0xff)) break;
            if (edi === 0) break;
            result = ebx.isInGame();
            if ((result & 0xffff) === 0) break;
            edi.incrementDropNoticeCount();
            result = edi.isConnected();
            if ((result & 0xffff) !== 0) {
              // call [vt+0x48]. The dword is the word
              // [ebp-0x26] plus the low word of [ebp-0x24]; sub_459bb0 passes it on to readers of the low word only
              // (sub_45b660 `mov ax, word [ebp+8]`, sub_45a1d0 `movsx eax, word [ebp+0x10]`), so the word is passed (X1).
              result = this.dropPlayer(edi, dropReasonRef.get());
              // byte read, decision X1
              result = edi.setDropTurn(this.turnSequence); // eax reaches 0x4590ea when the 0x458fd6 test exits
            }
            const curTurn = i8(this.turnSequence);
            const b27 = i8(dropTurnRef.get());                 // byte [ebp-0x27] (signed compares below)
            if (curTurn === b27) break;
            let toFf6: any;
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
                // mov ecx, ebx; call sub_45a280. s0 = dword at +0x2a8, s1 = dword [ebp-0x28]; sub_45a280 reads only their
                // low bytes (0x45a2a4 / 0x45a29e `mov cl, byte [ebp+8 / +0xc]`), so the bytes are passed.
                ebx.buildRelayedPacket(this.localPlayerId, dropIdRef.get(), archived);
                senderSlot.sendPacket(ebx);
                result = edi.nextArchivedPacket(0);
                archived = result;
                if (result === 0) break;
              }
            } else {
              // call [eax+0x68]. The dword is
              // bytes [ebp-0x27..ebp-0x24]; sub_45b5a0 reads only the low byte (0x45b5a7), so the byte is passed (X1).
              result = edi.setDropTurn(dropTurnRef.get());
            }
            break;
          }
          case 0x45906c: {
            // ---- message 15
            const srcIdRef = localRef(0);                   // byte [ebp-0x1c] (out-param of sub_45a320)
            const dstIdRef = localRef(0);                   // byte [ebp-0x1b]
            // new CPacketAck
            edi = unwrapRelayedPacket(packet, srcIdRef, dstIdRef);
            // byte read, X1
            const srcSlot = this.findSlotById(srcIdRef.get());
            // byte read, X1
            result = this.findSlotById(dstIdRef.get());
            ebx = result;
            if (ebx === 0) break;
            if (srcSlot === 0) break;
            result = ebx.getDropTurn();
            if ((result | 0) === i8(this.turnSequence)) break;
            result = ebx.getRecoveryPeerId();
            if ((result & 0xff) === 0) {
              // sub_45b600 reads the byte, X1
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
    // __thiscall (ecx = this, spilled to [ebp-0x2c] @0x45915d), 1 stack slot (ret 4): s0 = outgoing CPacket.
    // Only caller: sub_4595d0 @0x459b84. Message types (sub_443fd0) 11 and 12 are dropped. Type 0 clears +0x2c0; on
    // the host (+0x2a8 == 1) type 0 instead queues two CPacketAck per player slot (sub_45a3f0 / sub_45a490) and drops
    // s0. Type 7 first acknowledges the slot found by the packet's address. Otherwise s0 is inserted into list +0x178
    // (deleted if the insert fails).
    /** Drops types 11/12, host fans out type 0 acks, else queues the message in +0x178. */
    routeMessagePacket(packet: any): any {
      let result: any = packet.getControlMessageType();
      let drop: any = false;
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
      let slot: any;
      if (result === 0 && (this.localPlayerId & 0xff) === 1) {
        // ---- 0x45925b: host, message 0
        const slots = this.playerSlots;
        result = slots.navigate(4);
        slot = result;
        if (slot !== 0) {
          for (;;) {
            let esi: any = new CPacketAck().initPacketAck();
            result = slot.getPlayerId();
            result = result & 0xff;
            esi.buildHostPlayerQuitMessage(result);
            slot.sendPacket(esi);
            let type19Pkt: any = new CPacketAck().initPacketAck();
            result = slot.getPlayerId();
            result = result & 0xff;
            type19Pkt.buildHostType19Message(result);
            slot.sendPacket(type19Pkt);
            result = slots.navigate(5);
            slot = result;
            if (slot === 0) break;
          }
        }
      } else {
        result = packet.getControlMessageType();
        if (result === 7) {
          const senderAddr = zeroInit({}, 'SOCKADDR_IN');     // [ebp-0x18..ebp-0x9]: SOCKADDR_IN out-param
          const addrCopy = zeroInit({}, 'SOCKADDR_IN');     // [ebp-0x28..ebp-0x19]: copy of it
          const esi = packet.copyAddressTo(senderAddr);
          // movsd ×4 (16-byte copy [esi] → [ebp-0x28])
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
              // byte read, decision X1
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
    // __thiscall (ecx = this, spilled to [ebp-0x4] @0x459305), 2 stack slots (ret 8): s0 = player slot, s1 = CPacket.
    // Only caller: sub_4595d0 @0x459b92. Packets of the types accepted by sub_45a593 go to list +0x168, the others to
    // the slot (s0 vt+0x20).
    /** Queues accepted-type packets in +0x168, otherwise hands them back to the player slot. */
    routeGamePacket(playerSlot: any, packet: any): any {
      let result: any = isImmediatePacketType(packet);
      if (result !== 0) {
        result = this.gamePacketQueue.insertItem(8, packet);
        return result;
      }
      result = playerSlot.queueTurnPacket(packet);
      return result;
    }

    // Original: sub_4593c1 at 0x4593c1
    // __thiscall (ecx = this, @0x4593c7), 1 stack slot (ret 4): s0 = destination SOCKADDR_IN. Copies the embedded
    // address +0x2ac..+0x2bb into *s0 (4 x movsd) and returns s0.
    /** Copies the stored SOCKADDR_IN (+0x2ac) into outAddress and returns it. */
    copyLocalAddress(outAddress: any): any {
      const addr = this.localAddress;
      outAddress.field_0x0 = addr.field_0x0;                      // movsd (dword 0: family word +0x0 ...
      outAddress.field_0x2 = addr.field_0x2;                      //            ... and port word +0x2)
      outAddress.field_0x4 = addr.field_0x4;                      // dword 1: address +0x4
      outAddress.field_0x8.set(addr.field_0x8);                   // dwords 2..3: bytes +0x8..+0xf
      return outAddress;
    }

    // Original: sub_4593e5 at 0x4593e5
    // __thiscall (ecx = this, @0x4593ee), plain ret, no stack params. If every player slot reports vt+0x50 != 0
    // (sub_45b4e0), runs vt+0x30 (sub_45b350) on every slot, then drains each ready slot's (vt+0x58 sub_45b520) delivered
    // packets (vt+0x24 sub_45b0f3): non-ack packets go to list +0x168, the first ack packet (sub_45a560) gives the new
    // sequence byte (sub_45a530 → [ebp-0x14]) and is deleted. Then stores that byte at +0x2a9, queues a new CPacketAck
    // built by sub_45a4e0(+0x2a8, (seq+1) % 0x80) into +0x168 and updates the statistics +0x140/+0x144/+0x150.
    // Returns eax: 0 on the early exit (last sub_41f3c2 result), else this ([ebp-0x18] loaded @0x4594e3).
    /** When all slots are ready, drains their packets, bumps the turn sequence and updates stats. */
    advanceTurnIfAllReady(): any {
      let esi: any = 1;
      // [ebp-0x14]: byte written only by sub_45a530 (@0x459580).
      // UNVERIFIED: if no ack packet was found, [ebp-0x14] is uninitialised stack garbage when read @0x459456/0x45947e;
      // the port uses 0.
      const seqRef = localRef(0);
      const slots = this.playerSlots;
      let item: any = slots.navigate(4);
      if (item !== 0) {
        do {
          if ((item.isTurnReady() & 0xffff) === 0) {
            esi = 0;
          }
          item = slots.navigate(5);
        } while (item !== 0);
      }
      if ((esi & 0xffff) === 0) {
        return 0;
      }
      const slots2 = this.playerSlots;
      item = slots2.navigate(4);
      if (item !== 0) {
        esi = slots2;
        do {
          item.clearTurnHistory();
          item = esi.navigate(5);
        } while (item !== 0);
      }
      const slots3 = this.playerSlots;
      item = slots3.navigate(4);
      if (item !== 0) {
        const queue = this.gamePacketQueue;
        do {
          if ((item.isInGame() & 0xffff) !== 0) {
            esi = item.popTurnPacket();
            while (isTurnEndPacket(esi) === 0) {
              item.archiveTurnPacket(esi);
              queue.insertItem(8, esi);
              esi = item.popTurnPacket();
              // else jmp 0x459572
            }
            item.archiveTurnPacket(esi);
            parseTurnEndSequence(esi, seqRef);
            if (esi !== 0) {
              esi.destroy(1);
            }
          }
          item = slots3.navigate(5);
        } while (item !== 0);
      }
      this.turnSequence = i8(seqRef.get());
      item = new CPacketAck().initPacketAck();
      const nextSeq = ((i8(seqRef.get()) + 1) % 0x80) | 0;
      item.buildTurnSequenceMessage(u8(this.localPlayerId), nextSeq);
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
    // __thiscall (ecx = this, @0x459d3a), 2 stack slots (ret 8): s0 = packet, s1 = CPacketAck whose address +0x11c is the
    // destination. Sends [dword 1][byte 2][dword 0][payload of s0] with sendto. Returns 1 if sendto returned a positive
    // count, else 0 (`neg eax; sbb eax, 0; shr eax, 0x1f`).
    /** Sends packet's payload with a fixed header to addressSource's address; returns 1 on success. */
    sendUnsequencedReply(packet: any, addressSource: any): any {
      // [ebp-0x11c..ebp-0x11]: 0x10c-byte stack buffer written at mixed widths (raw bytes, §12b/§12c).
      const sendBuf = new Uint8Array(0x10c);
      wr32(sendBuf, 0x0, 1);
      sendBuf[0x4] = 0x2;
      wr32(sendBuf, 0x5, 0);
      const len = packet.getPayloadLength();
      // ecx still = ebx: sub_405230 does not write ecx
      const src = packet.getPayloadBuffer();
      // UNVERIFIED: original can overflow the 0x103-byte payload area of the stack buffer here when len > 0x103 (X8).
      memmove(sendBuf.subarray(0x9), src, len);
      // [ebp-0x10..ebp-0x1]: SOCKADDR_IN local
      const addrOut = zeroInit({}, 'SOCKADDR_IN');
      // tolen of sendto, left on the stack across sub_45a932: §7a stack sharing
      const to = addressSource.copyAddressTo(addrOut);
      const n = (packet.getPayloadLength() + 0x9) | 0;
      const sent = Ordinal_WSOCK32_20(this.socket, sendBuf, n, 0, to, 0x10);
      // CF = eax != 0
      const cf = (sent | 0) !== 0 ? 1 : 0;
      return ((((-(sent | 0)) | 0) - cf) >>> 31);
    }

    // Original: sub_458200 at 0x458200
    // CCUDPGameCommunication ctor. __thiscall (ecx = this, @0x458204), plain ret; returns this.
    /** Constructor (CCUDPGameCommunication). */
    initCUDPGameCommunication(): any {
      this.initGameCommunication();
      this.unusedPacketList.initList();                        // CList ctor
      this.gamePacketQueue.initList();
      this.messagePacketQueue.initList();
      this.playerSlots.initList();
      setClass(this, CCUDPGameCommunication);
      this.socket = -1;
      this.hostName[0] = 0;
      let value: any = 0;
      this.port = value;
      this.mutex = value;
      // CreateMutexA(NULL, FALSE, NULL)
      value = CreateMutexA(value, value, value);
      this.mutex = value;                              // HANDLE: host object, §4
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
      value = readTickCount();                                 // GetTickCount wrapper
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
      // UNVERIFIED: +0x19c is never written by any instruction (Network.md: read-only field; operator new does not
      // zero memory, so the original reads heap garbage there); it stays 0 from zeroInit.
      return this;
    }

    // Original: sub_458364 at 0x458364
    // CCUDPGameCommunication dtor (non-deleting). __thiscall (ecx = this, @0x45836d), plain ret. Stops the thread
    // (sub_459dc0), drains and deletes the items of lists +0x158, +0x168, +0x178, closes the socket and the mutex,
    // destroys the four CLists and calls the base dtor sub_444840 (its eax is the return value).
    /** Destructor (CCUDPGameCommunication); does not free the object. */
    destructCUDPGameCommunication(): any {
      setClass(this, CCUDPGameCommunication);
      CCUDPGameCommunication.prototype.stop.call(this);                                    // returns no eax
      let queue: any;
      // ---- list +0x158
      const unusedList = this.unusedPacketList;
      let item: any = unusedList.navigate(4);
      if (item !== 0) {
        queue = unusedList;
        do {
          queue.removeCurrent();
          if (item !== 0) {
            item.destroy(1);
          }
          item = queue.navigate(4);
        } while (item !== 0);
      }
      // ---- list +0x168
      const gameQueue = this.gamePacketQueue;
      item = gameQueue.navigate(4);
      if (item !== 0) {
        queue = gameQueue;
        do {
          queue.removeCurrent();
          if (item !== 0) {
            item.destroy(1);
          }
          item = queue.navigate(4);
        } while (item !== 0);
      }
      // ---- list +0x178
      const msgQueue = this.messagePacketQueue;
      item = msgQueue.navigate(4);
      if (item !== 0) {
        queue = msgQueue;
        do {
          queue.removeCurrent();
          if (item !== 0) {
            item.destroy(1);
          }
          item = queue.navigate(4);
        } while (item !== 0);
      }
      let retVal: any = this.socket;
      if ((retVal | 0) !== -1) {
        Ordinal_WSOCK32_3(retVal);
        this.socket = -1;
      }
      retVal = this.mutex;
      if (retVal !== 0) {
        CloseHandle(retVal);
        this.mutex = 0;
      }
      this.playerSlots.destroyList();                        // CList dtor
      this.messagePacketQueue.destroyList();
      this.gamePacketQueue.destroyList();
      this.unusedPacketList.destroyList();
      retVal = this.destructGameCommunication();
      return retVal;
    }

    // Original: sub_459340 at 0x459340
    // __thiscall (ecx = this, @0x459349), 1 stack slot (ret 4): s0 = packet (CPacketAck) to send. For every
    // CNetPlayerSlot in list +0x188 a copy (new 0x134 + sub_45a000, copy-assigned by sub_45a956) is handed to the slot's
    // vt+0x08 (sub_45ac57). Then s0 is deleted (vt[0](1)) if non-NULL.
    // Returns eax: the deleting dtor's result when s0 != 0, else 0 (the last sub_41f3c2 result).
    /** Queues a copy of the packet to every player slot, then deletes the original. */
    broadcastPacket(packet: any): any {
      const slots = this.playerSlots;
      let slot: any = slots.navigate(4);
      let result: any = slot;
      if (slot !== 0) {
        do {
          let copy: any = new CPacketAck().initPacketAck();
          copy.assignFromPacketAck(packet);
          slot.sendPacket(copy);
          slot = slots.navigate(5);
          result = slot;
        } while (slot !== 0);
      }
      if (packet !== 0) {
        result = packet.destroy(1);
      }
      return result;
    }

    // Original: sub_459c60 at 0x459c60
    // __thiscall (ecx = this, @0x459c6c), 2 stack slots (ret 8): s0 = CPacketAck, s1 = CNetPlayerSlot. Builds the
    // datagram [dword seq +0x10c][byte +0x110][dword ack +0x114][payload] in a stack buffer and sends it with sendto to the
    // slot's address (vt+0x3c sub_45b218). Returns 0 if sendto returned <= 0, else counts the bytes (+0x130 += len + 0x1d,
    // +0x134++) when the slot is not this player's own id (+0x2a8), runs sub_45a0d0 on the packet and returns 1.
    /** Sends the packet as a datagram to the slot's address and updates byte/packet stats. */
    transmitPacketToSlot(packet: any, slot: any): any {
      // [ebp-0x10c..ebp-0x1]: 0x10c-byte stack buffer written at mixed widths (raw bytes, §12b/§12c).
      const sendBuf = new Uint8Array(0x10c);
      wr32(sendBuf, 0x0, packet.getSequence());
      sendBuf[0x4] = packet.getPlayerId() & 0xff;
      wr32(sendBuf, 0x5, packet.getAckNumber());
      const len = packet.getPayloadLength();
      // ecx still = ebx: sub_405230 does not write ecx
      const src = packet.getPayloadBuffer();
      // UNVERIFIED: original can overflow the 0x103-byte payload area of the stack buffer here when len > 0x103 (X8).
      memmove(sendBuf.subarray(0x9), src, len);
      // tolen of sendto; sub_45b218, no stack slot
      const to = slot.getAddress();
      const n = (packet.getPayloadLength() + 0x9) | 0;
      const sent = Ordinal_WSOCK32_20(this.socket, sendBuf, n, 0, to, 0x10);
      if (!((sent | 0) > 0)) {
        return 0;
      }
      if ((slot.getPlayerId() & 0xff) !== u8(this.localPlayerId)) {
        this.bytesSent = (this.bytesSent + ((packet.getPayloadLength() + 0x1d) | 0)) | 0;
        this.packetsSent = (this.packetsSent + 1) | 0;
      }
      packet.stampSendTimes();
      return 1;
    }



    vt58(...args: any[]): any { return (this as any).getRetryTimeout(...args); }   // call sites not yet resolved


}

