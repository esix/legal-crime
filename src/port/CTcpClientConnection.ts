// CTcpClientConnection — vtable 0x48d8d0, size 0x1c, TCP connection item (docs/specs/structs/Network.md §CTcpClientConnection).
// Base CRefItem (0x477800, WorldScheduler.md §K), tag 0. +0x8 = error code, +0xc = socket, +0x10 = CRelayPlayer element
// (pointer), +0x14 = owning TCP server object (pointer), +0x18 = state (0/1/2).
// <imports>
import { int16, localRef, pack16 } from "../runtime/mem.js";
import { Ordinal_WSOCK32_3 } from "../runtime/win32.js";
import { CPacket, CRefItem, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
import { formatJoinReplyMessage, formatPlayerJoinRecord, parseJoinRequest, parseMessageCode } from "./packets.js";
import { findFreeGameSession, findFreePlayerNode, getGameSession } from "./relayServer.js";
import { recvWholeMessage, sendLengthPrefixedMessage, sendSocketBytes } from "./sockets.js";
import { getServerBroadcastList, getServerStartFlag, nextServerPlayerId, setServerStartFlag } from "./tcpServer.js";
// </imports>

// vtable 0x48d8d0
export class CTcpClientConnection extends CRefItem {
    // Original: sub_445900 at 0x445900
    // Deleting dtor (vtable 0x48d8d0 slot +0). __thiscall (ecx = this), 1 stack slot (ret 4): s0 = flags.
    destroy(flags: any) {
        this.destructTcpClientConnection();
        if ((flags & 1) !== 0) {
          crtOperatorDelete(this);
        }
      return this;
    }

    // Original: sub_444d90 at 0x444d90
    // Ctor. __thiscall (ecx = this), 2 stack slots (ret 8): s0 = socket, s1 = owner (server object).
    /** Constructor (CTcpClientConnection). */
    initTcpClientConnection(sock: any, serverObj: any): any {
      this.initRefItem(0);
      setClass(this, CTcpClientConnection);
      this.errorCode = 0;
      this.socket = sock | 0;
      this.playerNode = 0;
      // mov [ebx+0x14], ecx. The value is the server object pointer
      // (sub_445098 passes [this+0x14] as ecx to sub_445930/sub_445950/sub_445542), kept as a reference.
      this.server = serverObj;
      this.state = 0;
      return this;
    }

    // Original: sub_444dc3 at 0x444dc3
    // Dtor (non-deleting). __thiscall (ecx = this), plain ret. Closes the socket +0xc unless it is -1.
    /** Destructor (CTcpClientConnection); does not free the object. */
    destructTcpClientConnection(): any {
      setClass(this, CTcpClientConnection);
      const sock = this.socket;
      if (sock !== -1) {
        Ordinal_WSOCK32_3(sock);                           // thunk `jmp [0x401df8]` → WSOCK32 #3 closesocket, called by import name
      }
      return this.destructRefItem();
    }

    // Original: sub_444de7 at 0x444de7
    // __thiscall (ecx = this), plain ret. State-1 handler: receives one message and dispatches on its code
    // (0x32 / 6 / 0x12, parsed by sub_442210). Errors go to +0x8. eax on return = the last value left in eax.
    /** Receives one control message from the socket and dispatches on its code (0x32/6/0x12). */
    receiveCommandMessage() {
      const msgBuf = new Uint8Array(0x100);              // [ebp-0x118] receive buffer, 0x100 bytes (stack, §12c)
      // [ebp-0x16] (int16 via "%d") and [ebp-0x14] (int32 via "%ld") are sscanf outputs of sub_4422e0. The %d store
      // writes 4 bytes at -0x16; the %ld store at -0x14 then overwrites its upper half, so `push dword [ebp-0x16]`
      // = pack16(low word of %d, low word of %ld).
      // In the 0x32 path [ebp-0x16] is never written (stack garbage; 0 here), but it only reaches the high word of the
      // `push dword [ebp-0x18]` @0x444f58, and sub_4422a4 reads only `movsx eax, word [ebp+0x10]` (0x4422ac), i.e.
      // [ebp-0x18]. The garbage is never observed.
      const sessionIdRef = localRef(0);
      const startOffsetRef = localRef(0);
      let playerId = 0;                                     // [ebp-0x18] word
      let rc: any = recvWholeMessage(this.socket, msgBuf, 0x100);
      let esi: any = int16(rc);
      if (esi === -1) {
        this.errorCode = 2;
        return rc;
      }
      if (esi <= 0) {
        return rc;
      }
      rc = parseMessageCode(msgBuf);
      esi = rc;
      if ((esi & 0xffff) === 0x32) {
        esi = findFreeGameSession();
        if (esi === 0) {
          this.errorCode = 6;
          return esi;
        }

        esi.openGameSession();
        this.state = 2;
        rc = findFreePlayerNode();
        this.playerNode = rc;
        esi.appendPlayer(rc);
        rc = esi.allocatePlayerId();
        playerId = rc & 0xffff;
        this.playerNode.setPlayerId(rc);
        this.playerNode.setStartOffset(0);
        formatJoinReplyMessage(msgBuf, 0, pack16(playerId, sessionIdRef.get()));
        rc = sendLengthPrefixedMessage(this.socket, msgBuf);
        return rc;
      }
      if ((esi & 0xffff) === 6) {
        rc = parseJoinRequest(msgBuf, sessionIdRef, startOffsetRef);
        if (int16(rc) < 0) {
          this.errorCode = 7;
          return rc;
        }

        rc = getGameSession(pack16(sessionIdRef.get(), startOffsetRef.get()));
        esi = rc;
        if (esi === 0) {
          this.errorCode = 8;
          return rc;
        }
        rc = esi.getUseState();
        if (rc === 0) {
          this.errorCode = 8;
          return rc;
        }
        this.state = 2;
        rc = findFreePlayerNode();
        this.playerNode = rc;
        esi.appendPlayer(rc);
        rc = esi.allocatePlayerId();
        playerId = rc & 0xffff;
        this.playerNode.setPlayerId(rc);
        this.playerNode.setStartOffset(startOffsetRef.get());
        formatJoinReplyMessage(msgBuf, startOffsetRef.get(), pack16(playerId, sessionIdRef.get()));
        sendLengthPrefixedMessage(this.socket, msgBuf);
        formatPlayerJoinRecord(msgBuf, pack16(playerId, sessionIdRef.get()), 0);
        rc = esi.appendRecord(msgBuf);
        return rc;
      }
      if ((esi & 0xffff) !== 0x12) {
        return rc;
      }
      rc = parseJoinRequest(msgBuf, sessionIdRef, startOffsetRef);
      if (int16(rc) < 0) {
        this.errorCode = 9;
        return rc;
      }
      rc = getGameSession(pack16(sessionIdRef.get(), startOffsetRef.get()));
      esi = rc;
      if (esi === 0) {
        this.errorCode = 0xa;
        return rc;
      }
      rc = esi.getUseState();
      if (rc === 0) {
        this.errorCode = 0xa;
        return rc;
      }
      this.state = 2;
      rc = esi.findDisconnectedPlayer();
      this.playerNode = rc;
      if (rc === 0) {
        this.errorCode = 0xb;
        return rc;
      }
      esi.reactivatePlayer(rc);
      playerId = this.playerNode.getPlayerId() & 0xffff;
      this.playerNode.setStartOffset(startOffsetRef.get());
      formatJoinReplyMessage(msgBuf, startOffsetRef.get(), pack16(playerId, sessionIdRef.get()));
      rc = sendLengthPrefixedMessage(this.socket, msgBuf);
      return rc;
    }

    // Original: sub_445098 at 0x445098
    // __thiscall (ecx = this), plain ret. Receive state machine on +0x18 (0 = handshake packet, 1 = sub_444de7,
    // 2 = stream data into the CRelayPlayer element +0x10). Error codes go to +0x8. No caller reads eax.
    /** Runs the receive state machine: handshake, command messages, or file data streaming. */
    processReceive() {
      const recvBuf = new Uint8Array(0x100);              // [ebp-0x108] receive buffer, 0x100 bytes (stack, §12c)
      if (this.errorCode !== 0) {
        return;                                           // eax not set: original returns caller's stale eax
      }
      const curState = this.state;
      if (curState === 0) {
        const broadcastList = getServerBroadcastList(this.server);
        const rc = recvWholeMessage(this.socket, recvBuf, 0x100);
        const recvLen = int16(rc);
        if (recvLen === -1) {
          this.errorCode = 2;
          return rc;
        }
        if (recvLen < 1) {
          return rc;
        }
        let ebx = new CPacket().initPacket();
        if (ebx === 0) {
          this.errorCode = 1;
          return ebx;
        }

        ebx.setPayloadBytes(recvBuf, recvLen);
        let r = ebx.isTextControlMessage();
        if (r === 0) {
          this.errorCode = 3;
          if (ebx !== 0) {
            r = ebx.destroy(1);
          }
          return r;
        }
        r = ebx.getControlMessageType();
        if (r === 0) {
          if (ebx !== 0) {
            ebx.destroy(1);
          }
          return setServerStartFlag(this.server, 1);
        }
        if (r === 1) {
          // sub_445542 writes only ax (0x445550); the upper 16 bits of the pushed dword are the server object pointer's
          // high half, but sub_442c91 reads only `movsx eax, word [ebp+0x8]` (0x442ca8), so the 16-bit value is exact.
          ebx.writePlayerIdMessage(nextServerPlayerId(this.server));
          const len = ebx.getPayloadLength();
          const buf = ebx.getPayloadBuffer();
          r = sendSocketBytes(this.socket, buf, len);
          if (ebx !== 0) {
            r = ebx.destroy(1);
          }
          return r;
        }

        r = broadcastList.insertItem(8, ebx);
        if ((r & 0xffff) === 1) {
          return r;
        }
        this.errorCode = 1;
        if (ebx !== 0) {
          r = ebx.destroy(1);
        }
        return r;
      }
      if (curState === 1) {
        return this.receiveCommandMessage();
      }
      if (curState !== 2) {
        return curState;
      }
      let rc = recvWholeMessage(this.socket, recvBuf, 0x100);
      let recvLen = int16(rc);
      if (recvLen !== -1) {
        for (;;) {
          if (recvLen <= 0) {
            return rc;
          }
          rc = this.playerNode.handleMessage(recvBuf);
          if (int16(rc) < -1) {
            const session = this.playerNode.getSession();
            session.dropPlayer(this.playerNode, 1);
            this.errorCode = 5;
          }
          rc = recvWholeMessage(this.socket, recvBuf, 0x100);
          recvLen = int16(rc);
          if (recvLen === -1) {
            break;
          }
        }
      }
      const ebx = this.playerNode.getSession();
      const dropResult = ebx.dropPlayer(this.playerNode, 1);
      this.errorCode = 4;
      // eax = sub_442593's ax-only result (_abi.json returns_detail: ax-only at 0x4451b1); no caller reads it.
      return dropResult;
    }

    // Original: sub_4452e0 at 0x4452e0
    // __thiscall (ecx = this), plain ret. Send state machine on +0x18 (0 = flush the server's queued packets, then
    // send a handshake packet; 1 = wait for +0x10; 2 = stream the CRelayGame file through the CRelayPlayer element +0x10).
    // No caller reads eax.
    /** Runs the send state machine: flush queue and handshake, wait, or stream file data. */
    processSend() {
      const sendBuf = new Uint8Array(0x400);              // [ebp-0x408] send buffer, 0x400 bytes (stack, §12c)
      if (this.errorCode !== 0) {
        return;                                           // eax not set: original returns caller's stale eax
      }
      const curState = this.state;
      if (curState === 0) {
        // call sub_41f3c2; mov ebx, eax. sub_445930 takes no stack slot: the `push 4` @0x445316 is the argument
        // of sub_41f3c2 (stack sharing, _abi.md §8).
        const edi = getServerBroadcastList(this.server);
        let ebx = edi.navigate(4);
        if (ebx !== 0) {
          do {
            const len = ebx.getPayloadLength();
            // call sub_405250 with ecx still = ebx (sub_405230 @0x405234 only stores ecx to [ebp-4]).
            const buf = ebx.getPayloadBuffer();
            sendSocketBytes(this.socket, buf, len);
            ebx = edi.navigate(5);
          } while (ebx !== 0);
        }

        const r = getServerStartFlag(this.server);
        if (r === 0) {
          return r;
        }
        this.state = 1;
        ebx = new CPacket().initPacket();
        if (ebx === 0) {
          this.errorCode = 1;
          return ebx;
        }

        ebx.writeQuitMessage();
        const len = ebx.getPayloadLength();
        // call sub_405250 with ecx still = ebx (sub_405230 @0x405234 only stores ecx to [ebp-4]).
        const buf = ebx.getPayloadBuffer();
        let result = sendSocketBytes(this.socket, buf, len);
        if (ebx !== 0) {
          result = ebx.destroy(1);
        }
        return result;
      }
      if (curState === 1) {
        if (this.playerNode !== 0) {
          this.state = 2;
        }
        return curState;
      }
      if (curState !== 2) {
        return curState;
      }
      // every later `mov ecx, [ebp-4]; mov ecx, [ecx]`
      // re-reads esi->+0x10.
      const ebx = this.playerNode.getSession();
      const t = ebx.getLogLength();
      const c = this.playerNode.getSentOffset();
      if ((t | 0) <= (c | 0)) {
        return t;
      }
      const n = this.playerNode.getSentOffset();
      const got = ebx.readLog(sendBuf, 0x400, n);
      const edi = sendSocketBytes(this.socket, sendBuf, got);
      const result = (this.playerNode.getSentOffset() + edi) | 0;
      return this.playerNode.updateSentOffset(result);
    }

    // Original: sub_445990 at 0x445990
    // __fastcall (ecx = CTcpClientConnection connection item, caller sub_445613 @0x4457a8). Getter of +0x8 (error code).
    /** Returns a server connection item's error code at +0x8. */
    getErrorCode() {
      return this.errorCode;
    }

    // Original: sub_4459b0 at 0x4459b0
    // __fastcall (ecx = CTcpClientConnection connection item, caller sub_445613 @0x4457f2). Getter of +0xc (SOCKET).
    /** Returns a server connection item's SOCKET at +0xc. */
    getSocket() {
      return this.socket;
    }
}
