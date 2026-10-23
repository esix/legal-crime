// One client connection of the TCP relay server (base CRefItem, tag 0): owns the socket, the relay player
// slot it was assigned and a small receive/send state machine (state 0/1/2).
// Original: vtable 0x48d8d0, size 0x1c.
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
    // Deleting destructor.
    destroy(flags: any) {
        this.destructTcpClientConnection();
        if ((flags & 1) !== 0) {
          crtOperatorDelete(this);
        }
      return this;
    }

    // Original: sub_444d90 at 0x444d90
    /** Constructor (CTcpClientConnection). */
    initTcpClientConnection(sock: any, serverObj: any): any {
      this.initRefItem(0);
      setClass(this, CTcpClientConnection);
      this.errorCode = 0;
      this.socket = sock | 0;
      this.playerNode = 0;
      this.server = serverObj;
      this.state = 0;
      return this;
    }

    // Original: sub_444dc3 at 0x444dc3
    // Closes the socket unless it is -1.
    /** Destructor (CTcpClientConnection); does not free the object. */
    destructTcpClientConnection(): any {
      setClass(this, CTcpClientConnection);
      const sock = this.socket;
      if (sock !== -1) {
        Ordinal_WSOCK32_3(sock);                           // WSOCK32 #3 = closesocket
      }
      return this.destructRefItem();
    }

    // Original: sub_444de7 at 0x444de7
    // State-1 handler. Errors go to errorCode. Returns the result of the last call.
    /** Receives one control message from the socket and dispatches on its code (0x32/6/0x12). */
    receiveCommandMessage() {
      const msgBuf = new Uint8Array(0x100);              // receive buffer
      // sscanf outputs of parseJoinRequest ("%d" and "%ld"). In the original the two locals overlap: the %ld store
      // overwrites the upper half of the %d store, so the combined dword is pack16(low word of %d, low word of %ld).
      // In the 0x32 path the session id is never written (stack garbage in the original, 0 here), but it only
      // reaches the high word of a value whose low word alone is read, so the garbage is never observed.
      const sessionIdRef = localRef(0);
      const startOffsetRef = localRef(0);
      let playerId = 0;                                     // int16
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
    // Receive state machine (0 = handshake packet, 1 = receiveCommandMessage, 2 = stream data into the relay
    // player). Error codes go to errorCode. No caller reads the return value.
    /** Runs the receive state machine: handshake, command messages, or file data streaming. */
    processReceive() {
      const recvBuf = new Uint8Array(0x100);              // receive buffer
      if (this.errorCode !== 0) {
        return;                                           // the original returns a stale value here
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
          // nextServerPlayerId returns only 16 defined bits, and writePlayerIdMessage reads only 16 bits.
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
      // only the low 16 bits are defined; no caller reads it
      return dropResult;
    }

    // Original: sub_4452e0 at 0x4452e0
    // Send state machine (0 = flush the server's queued packets, then once the server's start flag is set send
    // one more packet and go to 1; 1 = wait for a relay player; 2 = stream the relay game log to it).
    // No caller reads the return value.
    /** Runs the send state machine: flush queue and handshake, wait, or stream file data. */
    processSend() {
      const sendBuf = new Uint8Array(0x400);              // send buffer
      if (this.errorCode !== 0) {
        return;                                           // the original returns a stale value here
      }
      const curState = this.state;
      if (curState === 0) {
        const edi = getServerBroadcastList(this.server);
        let ebx = edi.navigate(4);
        if (ebx !== 0) {
          do {
            const len = ebx.getPayloadLength();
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
    /** Returns a server connection item's error code. */
    getErrorCode() {
      return this.errorCode;
    }

    // Original: sub_4459b0 at 0x4459b0
    /** Returns a server connection item's SOCKET. */
    getSocket() {
      return this.socket;
    }
}
