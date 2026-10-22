// CRefItem_48d8d0 — vtable 0x48d8d0, size 0x1c, TCP connection item (docs/specs/structs/Network.md §CRefItem_48d8d0).
// Base CRefItem (0x477800, WorldScheduler.md §K), tag 0. +0x8 = error code, +0xc = socket, +0x10 = Pool80 element
// (pointer), +0x14 = owning TCP server object (pointer), +0x18 = state (0/1/2).
// <imports>
import { lo16s, localRef, pack16 } from "../runtime/mem.js";
import { Ordinal_WSOCK32_3 } from "../runtime/win32.js";
import { CPacket, CRefItem, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
import { recvWholeMessage, sendLengthPrefixedMessage, sendSocketBytes } from "./free_433b20.js";
import { appendSessionRecord, dropSessionPlayer, findFreeGameSession, formatJoinReplyMessage, formatPlayerJoinRecord, getGameSession, parseJoinRequest, parseMessageCode, readSessionLog } from "./free_440430.js";
import { findFreePlayerNode, getPlayerNodeId, getPlayerNodeSentOffset, getPlayerNodeSession, getSessionLogLength, handlePlayerNodeMessage, setPlayerNodeId, setPlayerNodeStartOffset, updatePlayerSentOffset } from "./free_4427a0.js";
import { nextServerPlayerId } from "./free_443ae4.js";
import { getServerBroadcastList, getServerStartFlag, setServerStartFlag } from "./free_445613.js";
// </imports>

// vtable 0x48d8d0
export class CRefItem_48d8d0 extends CRefItem {
    // Original: sub_445900 at 0x445900
    // Deleting dtor (vtable 0x48d8d0 slot +0). __thiscall (ecx = this), 1 stack slot (ret 4): s0 = flags.
    destroy(flags: any): any {
        this.destructRefItem48d8d0();
        if ((flags & 0x1) !== 0) {
          crtOperatorDelete(this);
        }
      return this;
    }

    // Original: sub_444d90 at 0x444d90
    // Ctor. __thiscall (ecx = this), 2 stack slots (ret 8): s0 = socket, s1 = owner (server object).
    /** Constructor (CRefItem_48d8d0). */
    initRefItem48d8d0(sock: any, serverObj: any): any {
      this.initRefItem(0x0);
      setClass(this, CRefItem_48d8d0);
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
    /** Destructor (CRefItem_48d8d0); does not free the object. */
    destructRefItem48d8d0(): any {
      setClass(this, CRefItem_48d8d0);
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
    receiveCommandMessage(): any {
      const msgBuf = new Uint8Array(0x100);              // [ebp-0x118] receive buffer, 0x100 bytes (stack, §12c)
      // [ebp-0x16] (int16 via "%d") and [ebp-0x14] (int32 via "%ld") are sscanf outputs of sub_4422e0. The %d store
      // writes 4 bytes at -0x16; the %ld store at -0x14 then overwrites its upper half, so `push dword [ebp-0x16]`
      // = pack16(low word of %d, low word of %ld).
      // In the 0x32 path [ebp-0x16] is never written (stack garbage; 0 here), but it only reaches the high word of the
      // `push dword [ebp-0x18]` @0x444f58, and sub_4422a4 reads only `movsx eax, word [ebp+0x10]` (0x4422ac), i.e.
      // [ebp-0x18]. The garbage is never observed.
      const sessionIdRef = localRef(0);
      const startOffsetRef = localRef(0);
      let playerId: any = 0;                                     // [ebp-0x18] word
      let rc: any = recvWholeMessage(this.socket, msgBuf, 0x100);
      let esi: any = lo16s(rc);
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
        setPlayerNodeId(this.playerNode, rc);
        setPlayerNodeStartOffset(this.playerNode, 0x0);
        formatJoinReplyMessage(msgBuf, 0x0, pack16(playerId, sessionIdRef.get()));
        rc = sendLengthPrefixedMessage(this.socket, msgBuf);
        return rc;
      }
      if ((esi & 0xffff) === 0x6) {
        rc = parseJoinRequest(msgBuf, sessionIdRef, startOffsetRef);
        if (lo16s(rc) < 0) {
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
        setPlayerNodeId(this.playerNode, rc);
        setPlayerNodeStartOffset(this.playerNode, startOffsetRef.get());
        formatJoinReplyMessage(msgBuf, startOffsetRef.get(), pack16(playerId, sessionIdRef.get()));
        sendLengthPrefixedMessage(this.socket, msgBuf);
        formatPlayerJoinRecord(msgBuf, pack16(playerId, sessionIdRef.get()), 0x0);
        rc = appendSessionRecord(esi, msgBuf);
        return rc;
      }
      if ((esi & 0xffff) !== 0x12) {
        return rc;
      }
      rc = parseJoinRequest(msgBuf, sessionIdRef, startOffsetRef);
      if (lo16s(rc) < 0) {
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
      playerId = getPlayerNodeId(this.playerNode) & 0xffff;
      setPlayerNodeStartOffset(this.playerNode, startOffsetRef.get());
      formatJoinReplyMessage(msgBuf, startOffsetRef.get(), pack16(playerId, sessionIdRef.get()));
      rc = sendLengthPrefixedMessage(this.socket, msgBuf);
      return rc;
    }

    // Original: sub_445098 at 0x445098
    // __thiscall (ecx = this), plain ret. Receive state machine on +0x18 (0 = handshake packet, 1 = sub_444de7,
    // 2 = stream data into the Pool80 element +0x10). Error codes go to +0x8. No caller reads eax.
    /** Runs the receive state machine: handshake, command messages, or file data streaming. */
    processReceive(): any {
      const recvBuf = new Uint8Array(0x100);              // [ebp-0x108] receive buffer, 0x100 bytes (stack, §12c)
      if (this.errorCode !== 0) {
        return;                                           // eax not set: original returns caller's stale eax
      }
      const curState = this.state;
      if (curState === 0) {
        const broadcastList = getServerBroadcastList(this.server);
        const rc = recvWholeMessage(this.socket, recvBuf, 0x100);
        const recvLen = lo16s(rc);
        if (recvLen === -1) {
          this.errorCode = 2;
          return rc;
        }
        if (recvLen < 1) {
          return rc;
        }
        let ebx: any = new CPacket().initPacket();
        if (ebx === 0) {
          this.errorCode = 1;
          return ebx;
        }

        ebx.setPayloadBytes(recvBuf, recvLen);
        let r: any = ebx.isTextControlMessage();
        if (r === 0) {
          this.errorCode = 3;
          if (ebx !== 0) {
            r = ebx.destroy(0x1);
          }
          return r;
        }
        r = ebx.getControlMessageType();
        if (r === 0) {
          if (ebx !== 0) {
            ebx.destroy(0x1);
          }
          return setServerStartFlag(this.server, 0x1);
        }
        if (r === 0x1) {
          // sub_445542 writes only ax (0x445550); the upper 16 bits of the pushed dword are the server object pointer's
          // high half, but sub_442c91 reads only `movsx eax, word [ebp+0x8]` (0x442ca8), so the 16-bit value is exact.
          ebx.writePlayerIdMessage(nextServerPlayerId(this.server));
          const len = ebx.getPayloadLength();
          const buf = ebx.getPayloadBuffer();
          r = sendSocketBytes(this.socket, buf, len);
          if (ebx !== 0) {
            r = ebx.destroy(0x1);
          }
          return r;
        }

        r = broadcastList.insertItem(0x8, ebx);
        if ((r & 0xffff) === 0x1) {
          return r;
        }
        this.errorCode = 1;
        if (ebx !== 0) {
          r = ebx.destroy(0x1);
        }
        return r;
      }
      if (curState === 0x1) {
        return this.receiveCommandMessage();
      }
      if (curState !== 0x2) {
        return curState;
      }
      let rc: any = recvWholeMessage(this.socket, recvBuf, 0x100);
      let recvLen: any = lo16s(rc);
      if (recvLen !== -1) {
        for (;;) {
          if (recvLen <= 0) {
            return rc;
          }
          rc = handlePlayerNodeMessage(this.playerNode, recvBuf);
          if (lo16s(rc) < -1) {
            const session = getPlayerNodeSession(this.playerNode);
            dropSessionPlayer(session, this.playerNode, 0x1);
            this.errorCode = 5;
          }
          rc = recvWholeMessage(this.socket, recvBuf, 0x100);
          recvLen = lo16s(rc);
          if (recvLen === -1) {
            break;
          }
        }
      }
      const ebx = getPlayerNodeSession(this.playerNode);
      const dropResult = dropSessionPlayer(ebx, this.playerNode, 0x1);
      this.errorCode = 4;
      // eax = sub_442593's ax-only result (_abi.json returns_detail: ax-only at 0x4451b1); no caller reads it.
      return dropResult;
    }

    // Original: sub_4452e0 at 0x4452e0
    // __thiscall (ecx = this), plain ret. Send state machine on +0x18 (0 = flush the server's queued packets, then
    // send a handshake packet; 1 = wait for +0x10; 2 = stream the Pool8C file through the Pool80 element +0x10).
    // No caller reads eax.
    /** Runs the send state machine: flush queue and handshake, wait, or stream file data. */
    processSend(): any {
      const sendBuf = new Uint8Array(0x400);              // [ebp-0x408] send buffer, 0x400 bytes (stack, §12c)
      if (this.errorCode !== 0) {
        return;                                           // eax not set: original returns caller's stale eax
      }
      const curState = this.state;
      if (curState === 0) {
        // call sub_41f3c2; mov ebx, eax. sub_445930 takes no stack slot: the `push 4` @0x445316 is the argument
        // of sub_41f3c2 (stack sharing, _abi.md §8).
        const edi = getServerBroadcastList(this.server);
        let ebx: any = edi.navigate(0x4);
        if (ebx !== 0) {
          do {
            const len = ebx.getPayloadLength();
            // call sub_405250 with ecx still = ebx (sub_405230 @0x405234 only stores ecx to [ebp-4]).
            const buf = ebx.getPayloadBuffer();
            sendSocketBytes(this.socket, buf, len);
            ebx = edi.navigate(0x5);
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
        let result: any = sendSocketBytes(this.socket, buf, len);
        if (ebx !== 0) {
          result = ebx.destroy(0x1);
        }
        return result;
      }
      if (curState === 0x1) {
        if (this.playerNode !== 0) {
          this.state = 2;
        }
        return curState;
      }
      if (curState !== 0x2) {
        return curState;
      }
      // every later `mov ecx, [ebp-4]; mov ecx, [ecx]`
      // re-reads esi->+0x10.
      const ebx = getPlayerNodeSession(this.playerNode);
      const t = getSessionLogLength(ebx);
      const c = getPlayerNodeSentOffset(this.playerNode);
      if ((t | 0) <= (c | 0)) {
        return t;
      }
      const n = getPlayerNodeSentOffset(this.playerNode);
      const got = readSessionLog(ebx, sendBuf, 0x400, n);
      const edi = sendSocketBytes(this.socket, sendBuf, got);
      const result = (getPlayerNodeSentOffset(this.playerNode) + edi) | 0;
      return updatePlayerSentOffset(this.playerNode, result);
    }
}
