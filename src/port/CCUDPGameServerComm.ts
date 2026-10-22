// CCUDPGameServerComm (part 1) — vtable 0x491780, size 0x208, root class (docs/specs/structs/Network.md
// "CCUDPGameServerComm"; _layouts.json "CCUDPGameServerComm"). Fields: +0x4 SOCKET, +0x8 port, +0xc mutex HANDLE,
// +0x10 thread handle, +0x14/+0x24 embedded SOCKADDR_IN (nested struct, field_0x0 u16 family,
// field_0x2 u16 port, socket (+0x4) u32 address, serverPort (+0x8) u8[8]), +0x34 char[0x100] host name, +0x134 next id,
// +0x138, +0x13c count of queued "5 " packets, +0x140, +0x144 int32[3], +0x150, CLists +0x154/+0x164/+0x174/
// +0x184/+0x194, +0x1a4 byte own id, +0x1a6 int16, +0x1a8 thread-loop run flag, +0x1ac, +0x1b0, +0x1b4 int32[10],
// +0x1dc int32[10], +0x204 ring index.
// Win32 imports are host shims named after the import (§8; crt-library.json import table): IAT 0x401ec8
// CreateMutexA, 0x401ecc CloseHandle, 0x401ed0 ReleaseMutex, 0x401ed4 WaitForSingleObject, 0x401ed8 GetLastError,
// 0x401f14 Sleep. The WSOCK32 import thunks (`jmp [IAT]`, _abi.json notes) are called by their import name, as the
// other network ports do: sub_472c32 = Ordinal_WSOCK32_115 (WSAStartup), sub_472c38 = _116 (WSACleanup),
// sub_472c5c = _23 (socket), sub_472c62 = _57 (gethostname), sub_472c68 = _52 (gethostbyname), sub_472c6e = _9
// (htons), sub_472c74 = _2 (bind), sub_472c80 = _3 (closesocket), sub_472c98 = _15 (ntohs), sub_472c50 = _10
// (inet_addr), sub_472c3e = _17 (recvfrom), sub_472c26 = _14 (ntohl), sub_472c2c = _8 (htonl), sub_472c44 = _20
// (sendto).
//
// CCUDPGameServerComm (part 2) — vtable 0x491780, size 0x208, root class (Network.md "CCUDPGameServerComm";
// _layouts.json "CCUDPGameServerComm"). Batch N_465ed7: sub_465ed7, sub_465f00, sub_465f33, sub_465f50,
// sub_465f70, sub_465f84, sub_465fb0, sub_465fd8, sub_465ff0, sub_466172, sub_4661c3, sub_4661e0, sub_466221,
// sub_466290, sub_466306, sub_466334, sub_466368, sub_466395.
// Representations (_conventions.md §4, §7a, §7b, §11 X2/X5):
//  - +0x144 int32[3], +0x1b4 int32[10], +0x1dc int32[10] are Int32Array (zeroInit); element i = C `this+off+4*i`.
//  - +0x154/+0x164/+0x174/+0x184/+0x194 are embedded CList objects (`lea ecx,[this+off]` → arg1.field_0xNNN).
//  - Out-params of sub_443814 / sub_45a908 are localRef()s.
//
// CCUDPGameServerComm — vtable 0x491780, size 0x208 (docs/specs/structs/Network.md §CCUDPGameServerComm;
// _layouts.json "CCUDPGameServerComm"), part 3: slots +0x00 sub_466400 (deleting dtor), +0x44 sub_466430,
// +0x4c sub_466440 (address order).
// <imports>
import { initLayout, zeroInit } from "../runtime/layouts.js";
import { fieldPtr, i16, localRef, pack16, rd16u, rd32, ult, wr32 } from "../runtime/mem.js";
import { CloseHandle, CreateMutexA, GetLastError, Ordinal_WSOCK32_10, Ordinal_WSOCK32_115, Ordinal_WSOCK32_116, Ordinal_WSOCK32_14, Ordinal_WSOCK32_15, Ordinal_WSOCK32_17, Ordinal_WSOCK32_2, Ordinal_WSOCK32_20, Ordinal_WSOCK32_23, Ordinal_WSOCK32_3, Ordinal_WSOCK32_52, Ordinal_WSOCK32_57, Ordinal_WSOCK32_8, Ordinal_WSOCK32_9, ReleaseMutex, Sleep, WaitForSingleObject } from "../runtime/win32.js";
import { CPacket, CPacketAck, setClass } from "./classes.ts";
import { crtBeginThread, crtEndThread, crtOperatorDelete, memmove, memset, strcpy } from "./crt.js";
import { readTickCount } from "./free_407e51.js";
import { setSocketNonBlocking } from "./free_42ff42.js";
import { appendErrorLog } from "./free_433b20.js";
import { parsePingReplyMessage } from "./free_4431c0.js";
import { parsePacketPlayerId, readPacketAckHeader } from "./free_457d79.js";
import { doNothing, isSequenceAtOrBefore, isSequenceBefore, isSequenceSuccessor, isTurnSequencePacket } from "./free_464460.js";
// </imports>

// Original: sub_4654a1 at 0x4654a1
// Thread procedure (start address pushed @0x46571c in sub_465670 for _beginthread sub_46cc10). cdecl, s0 = this.
// Runs this->vt[0x18] (sub_465b81, the receive/send loop), then _endthread (sub_46cd58, noreturn).
/** Server comm thread entry: runs the object's loop, then ends the thread. */
export function runUdpServerCommThread(comm: any) {
  comm.runThreadLoop();
  crtEndThread();
  return;
  // eax not set: original returns caller's stale eax (_abi.json returns "none", noreturn)
}

// vtable 0x491780
export class CCUDPGameServerComm {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_4654b3 at 0x4654b3
    // vt+0x0c. __thiscall (ecx = this, @0x4654bf), plain ret. Initialise: WSAStartup(1.1), creates the UDP socket
    // (+0x4), resolves the local host address into SOCKADDR_IN +0x14 (gethostname/gethostbyname) and binds the socket
    // to port htons(0x2a08) (the loop tries only 0x2a08). Returns 0 on success (or when the socket already exists),
    // 1 (WSAStartup failed), 2 (wrong Winsock version), 3 (socket/host/bind failure).
    /** WSAStartup, create and bind the UDP socket; returns 0 or an error code. */
    openSocket(): any {
      // [ebp-0x2a8..ebp-0x119]: WSADATA (0x190 bytes). No W32_WSADATA layout exists (spec gap): raw buffer.
      const wsaData = new Uint8Array(0x190);
      let hostEnt: any = 0;                                    // [ebp-0x118]: HOSTENT* (gethostbyname result)
      const hostNameBuf = new Uint8Array(0x100);              // [ebp-0x114..ebp-0x15]: host name buffer
      const hostAddr = new Uint8Array(4);                   // [ebp-0x14..ebp-0x11]: copy of the first host address
      // ([ebp-0x4] = &this->socket (+0x4) below; its uses are written as direct field accesses)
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
      let fail: any = false;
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
        // (h_addr_list[0]); lea ecx, [edi+0x18]; push ecx; call sub_469380 (memcpy)
        // UNVERIFIED: HOSTENT is a host object (no W32_HOSTENT layout). Destination is a struct field, source a host
        // byte buffer: deserialized by the sub_469380 struct<->bytes rule.
        memmove(fieldPtr(this.localAddress, 0x4), hostEnt.field_0xc[0], i16(hostEnt.field_0xa));
        memmove(hostAddr, hostEnt.field_0xc[0], 4);
        let bound: any = 0;
        let portNum: any = 0x2a08;
        // cleanup of the two memcpy calls
        do {
          this.localAddress.field_0x2 = Ordinal_WSOCK32_9(portNum) & 0xffff;
          rc = Ordinal_WSOCK32_2(this.socket, this.localAddress, 0x10);
          if (rc === 0) {
            bound = 1;
          }
          portNum = (portNum & 0xffff0000) | ((portNum + 1) & 0xffff);
          if ((bound & 0xffff) !== 0) break;
        } while ((portNum & 0xffff) < 0x2a09);
        if ((bound & 0xffff) === 0) {
          fail = true;
        } else {
          // call sub_472c98 (ntohs). The dword covers the port word and the
          // low half of the address; ntohs reads only the low 16 bits, so the port word is passed.
          rc = Ordinal_WSOCK32_15(this.localAddress.field_0x2);
          if ((rc & 0xffff) > 0x2a08) {
            rc = Ordinal_WSOCK32_15(this.localAddress.field_0x2) & 0xffff;
            // "Default port is not selected!"
            appendErrorLog(0x49173c, rc);
          }
          return 0;
        }
      }
      Ordinal_WSOCK32_3(this.socket);
      Ordinal_WSOCK32_116();
      return 3;
    }

    // Original: sub_465657 at 0x465657
    // vt+0x10. __thiscall (ecx = this), plain ret. Returns 1 if the mutex handle +0xc is nonzero, else 0.
    /** Returns 1 if the mutex handle exists (comm initialised). */
    isOpen(): any {
      const result = (ult(this.mutex, 1) ? -1 : 0) + 1;
      return result;
    }

    // Original: sub_465670 at 0x465670
    // vt+0x14. __thiscall (ecx = this, @0x46567a), 2 stack slots (ret 8): s0 = host name (char*, 0 = local host),
    // s1 = port. Copies the host name to +0x34, builds the server SOCKADDR_IN +0x24 (inet_addr of +0x34, or the local
    // host's first address), queues a CPacketAck built by sub_45a000/sub_45a133 through this->vt[0x28], makes the
    // socket non-blocking (sub_433af0) and starts the thread sub_4654a1 (sub_46cc10).
    // Returns 0 on success, 1 (gethostname), 2 (gethostbyname), 3 (inet_addr), 5 (ioctlsocket), 6 (thread start).
    /** Resolve server address, queue hello packet, start the network thread. */
    start(hostName: any, port: any): any {
      let joinPacket: any = 0;                                      // [ebp-0x4]: CPacketAck*
      const hostNameBuf = new Uint8Array(0x100);              // [ebp-0x104..ebp-0x5]: host name buffer
      if (hostName !== 0) {
        // UNVERIFIED: original can overflow serverHostName (+0x34) (char[0x100]) here.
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
        // (h_addr_list[0]); lea eax, [ebx+0x28]; push eax; call sub_469380 (memcpy); add esp, 0xc
        // UNVERIFIED: HOSTENT is a host object (no W32_HOSTENT layout). Destination is a struct field, source a host
        // byte buffer: deserialized by the sub_469380 struct<->bytes rule.
        memmove(fieldPtr(this.serverAddress, 0x4), result.field_0xc[0], i16(result.field_0xa));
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
      // thread proc VA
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
    // vt+0x1c. __thiscall (ecx = this, @0x4657d6), 1 stack slot (ret 4): s0 = CPacket** out-param (ref).
    // Under the mutex, pops the first item of queue +0x174; if it is a "5 " packet (sub_4651b0) the counter +0x13c is
    // decremented (when nonzero). *s0 = a new CPacket holding a copy of the item's payload; the item is deleted.
    // Returns 1 if an item was taken, else 0.
    /** Pop next queued game ("5 ") packet as a new CPacket; returns 1 if taken. */
    receiveGamePacket(outPacket: any): any {
      let result: any = this.lock();
      if (result === 0) {
        return 0;
      }
      const inPacket = this.gamePacketInbox.navigate(4);
      if (inPacket === 0) {
        this.unlock();
        return 0;
      }
      result = isTurnSequencePacket(inPacket);
      if ((result & 0xffff) !== 0 && this.queuedGamePacketCount !== 0) {
        this.queuedGamePacketCount = (this.queuedGamePacketCount - 1) | 0;
      }
      let packet: any = new CPacket().initPacket();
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
    // vt+0x20. __thiscall (ecx = this, @0x46589e), 1 stack slot (ret 4): s0 = CPacket** out-param (ref).
    // Same as sub_4657d0 for queue +0x184, without the "5 " counter. Returns 1 if an item was taken, else 0.
    /** Pop next queued control/message packet as a new CPacket; returns 1 if taken. */
    receiveMessagePacket(outPacket: any): any {
      let locked: any = this.lock();
      if (locked === 0) {
        return 0;
      }
      const inbox = this.messagePacketInbox;
      const inPacket = inbox.navigate(4);
      if (inPacket === 0) {
        this.unlock();
        return 0;
      }
      let packet: any = new CPacket().initPacket();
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
    // vt+0x18 (thread loop, called from sub_4654a1). __thiscall (ecx = this, @0x465b8a), plain ret.
    // Sets the run flag +0x1a8 and loops while it is nonzero: under the mutex, sends a keep-alive CPacketAck every
    // 1000 ms when +0x1ac is set (time in +0x1b0, reported through vt+0x50), receives all pending datagrams
    // (sub_465940 → sub_465ff0), dispatches queue items from sub_466172 (sub_465a60 / sub_465b00 / sub_465b35), sends
    // the items of sub_4661c3 (dropping each sent one with sub_4661e0) and of sub_466221; then Sleep(10).
    // direct field accesses.
    /** Network thread loop: keep-alives, receive, dispatch, send and resend packets. */
    runThreadLoop(): any {
      const packetRef = localRef(0);                         // [ebp-0x14]: packet pointer (out-param of sub_465940, then plain local)
      let result: any = 1;
      this.isThreadRunning = result;
      if (result === 0) {
        return;
      }
      // lea of +0x1ac/+0x1b0/+0x1a4/+0x138/+0x1a8 into [ebp-0x10]/edi/[ebp-0xc]/[ebp-0x8]/[ebp-0x4]
      do {
        result = this.lock();
        if (result !== 0) {
          if (this.isPingEnabled !== 0) {
            result = readTickCount();
            if ((result | 0) > ((this.lastPingTick + 0x3e8) | 0)) {
              let ping: any = new CPacketAck().initPacketAck();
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
          // ---- 0x465c4d: receive every pending datagram
          result = this.receiveDatagram(packetRef);
          if (result !== 0) {
            do {
              this.acceptIncomingPacket(packetRef.get());
              result = this.receiveDatagram(packetRef);
            } while (result !== 0);
          }
          // ---- 0x465c75: dispatch the queued messages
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
          // ---- 0x465c83: send the items of sub_4661c3, dropping each one sent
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
          // ---- 0x465cc9: send the items of sub_466221
          for (;;) {
            result = this.findPacketToResend();
            packetRef.set(result);
            if (result === 0) break;
            result = this.transmitToServer(result);
            if (result === 0) break;
            // empty body; ecx is not one of its _abi.json params
            doNothing();
          }
          this.unlock();
        }
        Sleep(0xa);
      } while (this.isThreadRunning !== 0);
      // UNVERIFIED: eax at return is the register value left by the Sleep import (VOID API); the only caller,
      // sub_4654a1 @0x4654a9, ignores it, so nothing is returned here.
      return;
    }

    // Original: sub_465e00 at 0x465e00
    // Stop. __thiscall (ecx = this, @0x465e04), plain ret. If the run flag +0x1a8 is set, clears it and waits up to
    // 5000 ms for the thread handle +0x10; on WAIT_FAILED logs "CCUDPGameServerComm::Stop wait failed" with
    // GetLastError() (sub_437280).
    /** Clear run flag and wait up to 5 s for the network thread. */
    stop(): any {
      if (this.isThreadRunning !== 0) {
        this.isThreadRunning = 0;
        const waitResult = WaitForSingleObject(this.threadHandle, 0x1388);
        if ((waitResult | 0) === -1) {
          const err = GetLastError();
          // "CCUDPGameServerComm::Stop wait failed"
          appendErrorLog(0x49175a, err);
        }
      }
      return;
      // eax not set: original returns caller's stale eax (_abi.json returns "none"; on the flag-set path eax is the last
      // WaitForSingleObject / sub_437280 result, which no caller reads)
    }

    // Original: sub_465e43 at 0x465e43
    // vt+0x28. __thiscall (ecx = this, @0x465e4a), 1 stack slot (ret 4): s0 = source packet. Under the mutex, builds a
    // CPacketAck copy of s0 (sub_45a9d0) stamped with sequence +0x134 (then incremented modulo 0xffffffff), id 0 and
    // ack +0x138, and appends it to queue +0x164 (mode 8). Returns 1, or 0 if the mutex was not acquired.
    /** Wrap packet in a sequenced CPacketAck and queue it for sending. */
    sendPacket(packet: any): any {
      const locked = this.lock();
      if (locked === 0) {
        return 0;
      }
      let ackPacket: any = new CPacketAck().initPacketAck();
      ackPacket.assignPayloadFrom(packet);
      ackPacket.setHeader(this.nextSendSequence, 0, this.receiveSequence);
      this.nextSendSequence = (this.nextSendSequence + 1) | 0;
      this.nextSendSequence = ((this.nextSendSequence >>> 0) % 0xffffffff) | 0;
      this.sendQueue.insertItem(8, ackPacket);
      this.unlock();
      return 1;
    }

    // Original: sub_465ed7 at 0x465ed7
    // vtable 0x491780 slot +0x2c; __thiscall (ecx = this), 2 stack slots (ret 8): s0 = index (int16, low word read),
    // s1 = value (dword). Stores s1 into the +0x144 int32[3] array when index < 3 (signed 16-bit compare).
    // _abi.json returns ax-only.
    /** Store resend timeout for retry index (0..2). */
    setRetryTimeout(index: any, ms: any): any {
      const slot = (index << 16) >> 16;
      if (slot >= 3) {
        // ax-only: ax = word s0; the upper 16 bits of eax are the caller's stale eax.
        return slot;
      }
      // UNVERIFIED: a negative index (ax < 0) makes the original write before +0x144 (into +0x140 and lower fields);
      // ported literally as an out-of-range Int32Array index.
      this.retryTimeouts[slot] = ms;
      // eax = this (0x465eee) at the return; the ax-only return value is the low word of the pointer.
      // UNVERIFIED: the low 16 bits of a pointer cannot be represented; the object itself is returned instead.
      return this;
    }

    // Original: sub_465f00 at 0x465f00
    // vtable 0x491780 slot +0x30; __thiscall (ecx = this), 1 stack slot (ret 4): s0 = index (int16, low word read).
    // Returns +0x144[index] when index < 2 (signed 16-bit compare), else +0x14c (= +0x144[2]).
    /** Return resend timeout for retry index, clamped to entry 2. */
    getRetryTimeout(index: any): any {
      const idx = (index << 16) >> 16;
      if (idx < 2) {
        // UNVERIFIED: a negative index (ax < 0) makes the original read before +0x144; ported literally.
        return this.retryTimeouts[idx];
      }
      return this.retryTimeouts[2];
    }

    // Original: sub_465f33 at 0x465f33
    // vtable 0x491780 slot +0x34; __thiscall (ecx = this), 1 stack slot (ret 4): s0 = value. Sets +0x140.
    /** Set keep-alive interval field +0x140 (default 1500 ms). */
    setKeepAliveInterval(ms: any): any {
      this.keepAliveInterval = ms | 0;
      return ms;
    }

    // Original: sub_465f50 at 0x465f50
    // vtable 0x491780 slot +0x3c; __thiscall (ecx = this), 1 stack slot (ret 4): s0 = value. Sets +0x150.
    /** Set in-flight packet window +0x150 (default 2). */
    setSendWindow(count: any): any {
      this.sendWindow = count | 0;
      return count;
    }

    // Original: sub_465f70 at 0x465f70
    // vtable 0x491780 slot +0x40; __thiscall (ecx = this), plain ret. Returns +0x150.
    /** Return in-flight packet window +0x150. */
    getSendWindow(): any {
      return this.sendWindow;
    }

    // Original: sub_465f84 at 0x465f84
    // vtable 0x491780 slot +0x04; __thiscall (ecx = this), plain ret. Under the mutex (sub_465a30 / sub_465a13)
    // returns word +0x1a6 zero-extended (esi = 2 before `mov si, word`), else 2.
    /** Returns max-player word +0x1a6 read under the mutex, 2 if lock fails. */
    getMaxPlayers(): any {
      let result: any = 2;
      const locked = this.lock();
      if (locked !== 0) {
        result = (result & 0xffff0000) | (this.maxPlayers & 0xffff);
        this.unlock();
      }
      return result;
    }

    // Original: sub_465fb0 at 0x465fb0
    // vtable 0x491780 slot +0x38; __thiscall (ecx = this), 1 stack slot (ret 4): s0 = value (int16, low word read).
    // Under the mutex stores word +0x1a6. eax at return = sub_465a30's 0, or sub_465a13's result.
    /** Store max-player word +0x1a6 under the mutex. */
    setMaxPlayers(count: any): any {
      let result: any = this.lock();
      if (result !== 0) {
        this.maxPlayers = (count << 16) >> 16;
        result = this.unlock();
      }
      return result;
    }

    // Original: sub_465fd8 at 0x465fd8
    // vtable 0x491780 slot +0x08; __thiscall (ecx = this), 1 stack slot (ret 4, never read). Tail-calls
    // this->vtable[0x58] (sub_466334, average of +0x1b4) and returns its eax.
    /** Returns average server round-trip time; player id ignored. */
    getPlayerPing(playerId: any): any {
      // s0 is not read (ret 0x4 @0x465fea).
      return this.getAverageRoundTrip();
    }

    // Original: sub_466306 at 0x466306
    // vtable 0x491780 slot +0x48; __thiscall (ecx = this), plain ret. Under the mutex returns 1 when +0x13c != 0,
    // else 0 (also 0 when the mutex wait fails).
    /** Returns 1 under the mutex when queued "5 " game packet count is nonzero. */
    hasQueuedGamePackets(): any {
      let result: any = 0;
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
    // vtable 0x491780 slot +0x58; __thiscall (ecx = this), plain ret. Returns the sum of the 10 int32 samples
    // +0x1b4..+0x1db divided by 10 (signed idiv).
    /** Average of the 10 round-trip time samples. */
    getAverageRoundTrip(): any {
      let sum: any = 0;
      let i: any = 0;
      const count = 10;                                     // = &roundTripSamples (+0x1b4)[10]
      do {
        sum = (sum + this.roundTripSamples[i]) | 0;
        i = i + 1;
      } while (count > i);
      return (sum / 10) | 0;
    }

    // Original: sub_466368 at 0x466368
    // vtable 0x491780 slot +0x50; __thiscall (ecx = this), 1 stack slot (ret 4): s0 = timestamp. Stores s0 into
    // +0x1dc[+0x204] and advances the ring index +0x204 = (+0x204 + 1) % 10 (signed idiv). eax at return = the
    // idiv quotient.
    /** Store ping timestamp into the 10-entry ring and advance index. */
    recordPingSent(timestamp: any): any {
      let result: any = timestamp;
      const slot = this.pingRingIndex;
      this.pingSentTicks[slot] = result;
      this.pingRingIndex = (this.pingRingIndex + 1) | 0;
      result = (this.pingRingIndex / 10) | 0;
      this.pingRingIndex = this.pingRingIndex % 10;
      return result;
    }

    // Original: sub_466395 at 0x466395
    // vtable 0x491780 slot +0x54; __thiscall (ecx = this), 1 stack slot (ret 4): s0 = timestamp echoed back.
    // Finds the +0x1dc slot equal to s0; stores now (sub_408b87) - stamp into the matching +0x1b4 slot and resets
    // the +0x1dc slot to -1000. eax at return = the stored difference, or the last +0x1dc value read when no slot matches.
    /** Match echoed ping timestamp, store round-trip time sample. */
    recordPingReply(timestamp: any): any {
      let i: any = 0;                                        // index into +0x1dc
      const count = 10;                                     // = &pingSentTicks (+0x1dc)[10] = this+0x204
      let value: any;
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
    // Deleting dtor (vtable 0x491780 slot +0). __thiscall (ecx = this), 1 stack slot (ret 4): s0 = flags.
    /** Deleting destructor; frees memory when flags bit 0 set. */
    destroy(flags: any): any {
        this.destructCUDPGameServerComm();
        if ((flags & 0x1) !== 0) {
          crtOperatorDelete(this);
        }
      return this;
    }

    // Original: sub_466430 at 0x466430
    // Vtable slot +0x44 (0x491780). Empty body. ecx and s0 not read (Q1: takes ecx). 1 stack slot (ret 4).
    /** Empty stub; argument ignored. */
    setServerOption(value: any): any {
      return; // eax not set: original returns caller's stale eax
    }

    // Original: sub_466440 at 0x466440
    // Vtable slot +0x4c (0x491780). ecx not read (Q1: takes ecx). No stack slots (plain ret).
    /** Stub that always returns 1. */
    isServerConnected(): any {
      return 0x1;
    }

    // Original: sub_465940 at 0x465940
    // __thiscall (ecx = this, saved at [ebp-0x128] @0x46594c), 1 stack slot (ret 4): s0 = CPacketAck** out-param (ref).
    // recvfrom() one datagram (up to 0x10a bytes); on success *s0 = a new CPacketAck (sub_45a050, constructed with the
    // sender SOCKADDR_IN by value) whose sequence/id/ack (sub_45a8e4) come from the 9-byte header (ntohl dword, byte,
    // ntohl dword) and whose payload (sub_443150) is the rest. Returns 1 when a packet was taken, else 0.
    /** recvfrom one datagram into a new CPacketAck (*outPacket); returns 1 if one was read, else 0. */
    receiveDatagram(outPacket: any): any {
      const fromLen = localRef(0x10);
      const fromAddr = zeroInit({}, 'SOCKADDR_IN');         // [ebp-0x18..ebp-0x9]: sender SOCKADDR_IN
      const recvBuf = new Uint8Array(0x10a);              // [ebp-0x124..ebp-0x1b]: receive buffer
      let playerId: any = 0;                                      // [ebp-0x4]: header byte (low byte of a dword slot)
      const bytesRead = Ordinal_WSOCK32_17(this.socket, recvBuf, 0x10a, 0, fromAddr, fromLen) | 0;
      if (bytesRead <= 0) {
        return 0;
      }
      let value: any = new CPacketAck().initPacketAckFromAddr(pack16(fromAddr.field_0x0, fromAddr.field_0x2), fromAddr.field_0x4 | 0,
        rd32(fromAddr.field_0x8, 0), rd32(fromAddr.field_0x8, 4));
      outPacket.set(value);
      if (value === 0) {
        return 0;
      }
      value = Ordinal_WSOCK32_14(rd32(recvBuf, 0));
      playerId = recvBuf[4];
      const ackNumber = Ordinal_WSOCK32_14(rd32(recvBuf, 5));
      // The [ebp-0x4] dword's upper three bytes are uninitialised; sub_45a8e4 reads only its low byte (0x45a8f2), so the
      // byte is passed.
      outPacket.get().setHeader(value, playerId, ackNumber);
      if (bytesRead > 9) {
        outPacket.get().setPayloadBytes(recvBuf.subarray(9), (bytesRead - 9) | 0);
      }
      return 1;
    }

    // Original: sub_465a13 at 0x465a13
    // Unlock. __thiscall (ecx = this), plain ret. ReleaseMutex(+0xc); returns its result.
    /** Releases the comm mutex (+0xc); returns ReleaseMutex's result. */
    unlock(): any {
      const result = ReleaseMutex(this.mutex);
      return result;
    }

    // Original: sub_465a30 at 0x465a30
    // Lock. __thiscall (ecx = this), plain ret. Returns 1 if the mutex +0xc exists and WaitForSingleObject(+0xc, 2500)
    // returns WAIT_OBJECT_0 (0), else 0.
    /** Waits up to 2500 ms for the comm mutex (+0xc); returns 1 if acquired, else 0. */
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

    // Original: sub_465a60 at 0x465a60
    // __thiscall (ecx = this, saved at [ebp-0x8] @0x465a68), 1 stack slot (ret 4): s0 = received CPacketAck.
    // Control message: type 0xb (sub_45a6b5) stores the parsed id byte (sub_45a6e0) in +0x1a4; type 0xd queues a new
    // "-1 10" CPacket (sub_443020) on +0x184 (deleted if the insert fails); 0xe and others do nothing. s0 is always
    // deleted (vt[0](1)). Returns the last eax (tracked below; the only caller, sub_465b81 @0x465d0a, ignores it).
    /** Applies a control packet: type 0xb sets own id, 0xd queues a reply message; deletes it. */
    applyControlPacket(packet: any): any {
      let result: any = packet.parseControlType();
      if (result === 0xb) {
        const idRef = localRef(0);                        // [ebp-0x4]: byte out-param (always written by sub_45a6e0)
        result = parsePacketPlayerId(packet, idRef);
        result = (result & ~0xff) | (idRef.get() & 0xff);
        this.localPlayerId = ((result & 0xff) << 24) >> 24;
      } else if (result === 0xd) {
        result = new CPacket();
        let newPacket: any = result;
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
    // __thiscall (ecx = this, saved at [ebp-0x4] @0x465b05), 1 stack slot (ret 4): s0 = packet. Appends s0 to queue
    // +0x184 (sub_41f3e0 mode 8); deletes it if the insert fails. Returns the last eax (the only caller ignores it).
    /** Appends a message packet to the message inbox (+0x184); deletes it if insert fails. */
    enqueueMessagePacket(packet: any): any {
      let result: any = this.messagePacketInbox.insertItem(8, packet);
      if ((result & 0xffff) !== 1 && packet !== 0) {
        result = packet.destroy(1);
      }
      return result;
    }

    // Original: sub_465b35 at 0x465b35
    // __thiscall (ecx = this, saved at [ebp-0x4] @0x465b3a), 1 stack slot (ret 4): s0 = packet. Counts "5 " packets
    // (sub_4651b0) in +0x13c, then appends s0 to queue +0x174 (mode 8); deletes it if the insert fails. Returns the last
    // eax (the only caller ignores it).
    /** Counts "5 " packets, appends to the game inbox (+0x174); deletes it if insert fails. */
    enqueueGamePacket(packet: any): any {
      let result: any = isTurnSequencePacket(packet);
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
    // __thiscall (ecx = this, saved at [ebp-0x110] @0x465d50), 1 stack slot (ret 4): s0 = CPacketAck to send.
    // Builds the datagram [htonl(seq) dword, id byte, htonl(ack) dword, payload] in a stack buffer and sendto()s it to
    // the server address +0x24. On success marks the packet as sent (sub_45a0d0) and returns 1, else 0.
    /** Serializes header+payload and sendto()s it to the server; marks sent, returns 1 on success. */
    transmitToServer(packet: any): any {
      const sendBuf = new Uint8Array(0x10c);              // [ebp-0x10c..ebp-0x1]: send buffer
      let value: any = packet.getSequence();
      value = Ordinal_WSOCK32_8(value);
      wr32(sendBuf, 0, value);
      value = packet.getPlayerId();
      sendBuf[4] = value & 0xff;
      value = packet.getAckNumber();
      value = Ordinal_WSOCK32_8(value);
      wr32(sendBuf, 5, value);
      const len = packet.getPayloadLength();
      const data = packet.getPayloadBuffer();
      // UNVERIFIED: original can overflow the 0x103-byte tail of the stack buffer here when the payload length +0x108
      // exceeds 0x103 (decision X8; sub_443150 stores the length unclamped).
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
    // __thiscall (ecx = this), 1 stack slot (ret 4): s0 = received packet object. Called from sub_465b81 @0x465c61.
    // A type-0xc message (sub_443197 / sub_443fd0) is forwarded to this->vtable[0x54] (sub_466395) with its
    // second number. Otherwise the CPacketAck header (sub_45a908) is read, list +0x194 is trimmed (sub_466290),
    // and a packet with a new sequence number is inserted into list +0x154 in order; then the in-order counter
    // +0x138 is advanced over consecutive items. A duplicate / old packet is deleted (vtable +0x0, flag 1).
    /** Handles ping replies, trims acked sends, inserts new packets in sequence order and advances seq. */
    acceptIncomingPacket(packet: any): any {
      let result: any = packet.isTextControlMessage();
      if (result !== 0) {
        result = packet.getControlMessageType();
        if (result === 0xc) {
          const pingIdRef = localRef(0);                     // [ebp-0x10]
          const pingTickRef = localRef(0);                     // [ebp-0x14]
          parsePingReplyMessage(packet, pingIdRef, pingTickRef);
          return this.recordPingReply(pingTickRef.get());
        }
      }
      const seqRef = localRef(0);                         // [ebp-0x20]: dword (sequence)
      const idRef = localRef(0);                         // [ebp-0x1c]: byte (id)
      const ackRef = localRef(0);                         // [ebp-0x18]: dword (ack)
      readPacketAckHeader(packet, seqRef, idRef, ackRef);
      this.releaseAckedPackets(ackRef.get());
      result = isSequenceAtOrBefore(seqRef.get(), this.receiveSequence);
      if ((result & 0xffff) === 0) {
        let queued: any;
        let list: any = this.receiveQueue;
        const queue = list;
        queued = list.navigate(4);
        result = queued;
        if (queued !== 0) {
          result = isSequenceBefore(queued.getSequence(), seqRef.get());
          if ((result & 0xffff) !== 0) {
            for (;;) {
              queued = queue.navigate(5);
              result = queued;
              if (queued === 0) break;
              result = isSequenceBefore(queued.getSequence(), seqRef.get());
              if ((result & 0xffff) === 0) break;
            }
          }
        }
        let goto_46615a: any = false;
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
          queued = list.navigate(4);
          result = queued;
          if (queued !== 0) {
            do {
              result = isSequenceSuccessor(queued.getSequence(), this.receiveSequence);
              if ((result & 0xffff) !== 0) {
                this.receiveSequence = (this.receiveSequence + 1) | 0;
                result = Math.floor((this.receiveSequence >>> 0) / 0xffffffff);
                this.receiveSequence = ((this.receiveSequence >>> 0) % 0xffffffff) | 0;
              }
              queued = queue2.navigate(5);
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
    // __thiscall (ecx = this), plain ret. If the head of list +0x154 has sequence <= +0x138 (sub_465160), removes it
    // from the list (sub_41f670) and returns it; else returns 0.
    /** Removes and returns the head of the receive list if its sequence is due, else 0. */
    popInOrderPacket(): any {
      const queue = this.receiveQueue;
      const packet = queue.navigate(4);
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
    // __thiscall (ecx = this), plain ret. Returns the head of list +0x164 (sub_41f3c2(list, 4)).
    /** Returns the head of the outgoing send queue (+0x164) without removing it. */
    peekOutgoingPacket(): any {
      return this.sendQueue.navigate(4);
    }

    // Original: sub_4661e0 at 0x4661e0
    // __thiscall (ecx = this), plain ret. Moves the head of list +0x164 to the tail of list +0x194, after
    // sub_45a0d0 on it. eax at return = 0 (empty list) or sub_41f3e0's result.
    /** Timestamps the outgoing queue head and moves it to the awaiting-ack list (+0x194). */
    moveSentToAwaitingAck(): any {
      const sendQ = this.sendQueue;
      const packet = sendQ.navigate(4);
      let result: any = packet;
      if (packet !== 0) {
        packet.stampSendTimes();
        sendQ.removeCurrent();
        result = this.awaitingAckList.insertItem(8, packet);
      }
      return result;
    }

    // Original: sub_466221 at 0x466221
    // __thiscall (ecx = this), plain ret. Scans list +0x194 for the first item whose time (sub_45a0f8) + 0x5dc is
    // before now (sub_408b87; signed compare), calls sub_45a0d0 on it and returns it; else returns 0.
    /** Returns the first awaiting-ack packet older than 1500 ms (re-timestamped), else 0. */
    findPacketToResend(): any {
      const ackList = this.awaitingAckList;
      let packet: any = ackList.navigate(4);
      if (packet === 0) {
        return 0;
      }
      for (;;) {
        const now = readTickCount();
        const t = packet.getLastSendTick();
        const lim = (t + 0x5dc) | 0;
        if ((now | 0) > lim) break;
        packet = ackList.navigate(5);
        if (packet === 0) {
          return 0;                                       // xor eax, eax; ret
        }
      }
      packet.stampSendTimes();
      return packet;
    }

    // Original: sub_466290 at 0x466290
    // __thiscall (ecx = this), 1 stack slot (ret 4): s0 = acknowledged sequence. Removes items from the head of list
    // +0x194 while their sequence <= s0 (sub_465160). eax at return = the last sub_41f3c2 / sub_465160 result.
    /** Removes awaiting-ack packets whose sequence is <= the acknowledged sequence. */
    releaseAckedPackets(ackSequence: any): any {
      const list = this.awaitingAckList;
      let packet: any = list.navigate(4);
      let result: any = packet;
      if (packet !== 0) {
        result = isSequenceAtOrBefore(packet.getSequence(), ackSequence);
        if ((result & 0xffff) !== 0) {
          for (;;) {
            list.removeCurrent();
            packet = list.navigate(4);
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
    // ctor. __thiscall (ecx = this, @0x4651e9), plain ret. Returns this.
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
      let i: any = 0;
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
    // dtor (non-deleting). __thiscall (ecx = this, @0x4652fa), plain ret. Stops the thread (sub_465e00), drains the
    // queues +0x154, +0x174, +0x184, +0x164, +0x194 (deleting each item through vt[0](1)), closes the socket and the
    // mutex, then runs sub_41f2c7 on the five CLists.
    /** Destructor (CCUDPGameServerComm); does not free the object. */
    destructCUDPGameServerComm(): any {
      setClass(this, CCUDPGameServerComm);
      CCUDPGameServerComm.prototype.stop.call(this);
      // ---- queue +0x154
      const recvQueue = this.receiveQueue;
      let item: any = recvQueue.navigate(4);
      if (item !== 0) {
        do {
          recvQueue.removeCurrent();
          if (item !== 0) {
            item.destroy(1);
          }
          item = recvQueue.navigate(4);
        } while (item !== 0);
      }
      // ---- queue +0x174
      const gameInbox = this.gamePacketInbox;
      item = gameInbox.navigate(4);
      if (item !== 0) {
        do {
          gameInbox.removeCurrent();
          if (item !== 0) {
            item.destroy(1);
          }
          item = gameInbox.navigate(4);
        } while (item !== 0);
      }
      // ---- queue +0x184
      const msgInbox = this.messagePacketInbox;
      item = msgInbox.navigate(4);
      if (item !== 0) {
        do {
          msgInbox.removeCurrent();
          if (item !== 0) {
            item.destroy(1);
          }
          item = msgInbox.navigate(4);
        } while (item !== 0);
      }
      // ---- queue +0x164
      const sendQ = this.sendQueue;
      item = sendQ.navigate(4);
      if (item !== 0) {
        do {
          sendQ.removeCurrent();
          if (item !== 0) {
            item.destroy(1);
          }
          item = sendQ.navigate(4);
        } while (item !== 0);
      }
      // ---- queue +0x194
      const ackList = this.awaitingAckList;
      item = ackList.navigate(4);
      if (item !== 0) {
        do {
          ackList.removeCurrent();
          if (item !== 0) {
            item.destroy(1);
          }
          item = ackList.navigate(4);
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
      // eax not set: original returns caller's stale eax (_abi.json returns "none"; sub_41f2c7 leaves it)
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

