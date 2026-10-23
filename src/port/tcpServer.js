// The TCP game server: listening socket, client connections and the server thread.
// <imports>
import { G } from "../runtime/globals.js";
import { zeroInit } from "../runtime/layouts.js";
import { localRef, rd16u, uge, ult } from "../runtime/mem.js";
import { GetCurrentThread, Ordinal_WSOCK32_1, Ordinal_WSOCK32_115, Ordinal_WSOCK32_116, Ordinal_WSOCK32_18, Ordinal_WSOCK32_3, SetThreadPriority, Sleep } from "../runtime/win32.js";
import { CTcpClientConnection } from "./classes.ts";
import { crtBeginThread, crtEndThread } from "./crt.js";
import { createListenSocket, setSocketNonBlocking } from "./sockets.js";
// </imports>

// Original: sub_4167a0 at 0x4167a0
// __thiscall, ret 8 (2 slots). _abi.json params [ecx, s0, s1] (Q10: no direct call site, ecx read before write).
// s1 is never read. Unreferenced in the binary (no call, no address reference; WorldScheduler.md §"Not refined").
// `this` has an embedded CList at +4; its class is unproven.
/** Navigates the owner's list and calls virtual slot +0x8 on the resulting item. */
export function invokeListItemSlot8(owner, position, unused1) {
    // UNVERIFIED: class of `this` unknown (dead code, no caller); +4 taken as an embedded CList (§4 → field_0x4).
    const listItem = owner.field_0x4.navigate(position);
    // UNVERIFIED: class of the returned item unknown; slot +0x8 called with ecx = item and no stack args.
    return listItem.vt8();
}

// Original: sub_445470 at 0x445470
// Ctor of the TCP server object (no direct caller; ecx per _abi.md Q10). __fastcall, plain ret. Returns this.
/** TCP server ctor: inits both CLists, socket = -1, flags cleared, next player id = 1. */
export function initTcpServer(server) {
  server.field_0x4.initList();                            // CList init
  server.field_0x14.initList();                           // CList init
  server.field_0x0 = -1;
  server.field_0x24 = 0;
  G.data_48d8cc = 0;
  server.field_0x28 = 1;
  return server;
}

// Original: sub_4454a1 at 0x4454a1
// Dtor of the TCP server object (no direct caller; ecx per _abi.md Q10). __fastcall, plain ret.
// Pops and deletes every item of the CLists at +0x4 and +0x14, closes the socket at +0x0 if not -1,
// then destroys both CLists.
/** TCP server dtor: deletes all list items, closes the socket and destroys both CLists. */
export function destroyTcpServer(server) {
  let list;
  const firstList = server.field_0x4;
  let item = firstList.navigate(4);
  if (item !== 0) {
    list = firstList;
    do {
      list.removeCurrent();
      if (item !== 0) {
        item.destroy(1);
      }
      item = list.navigate(4);
    } while (item !== 0);
  }
  const secondList = server.field_0x14;
  item = secondList.navigate(4);
  if (item !== 0) {
    list = secondList;
    do {
      list.removeCurrent();
      if (item !== 0) {
        item.destroy(1);
      }
      item = list.navigate(4);
    } while (item !== 0);
  }
  const sock = server.field_0x0;
  if ((sock | 0) !== -1) {
    Ordinal_WSOCK32_3(sock);                             // thunk → WSOCK32 #3 closesocket
  }
  server.field_0x14.destroyList();
  server.field_0x4.destroyList();
  return; // eax not set: original returns caller's stale eax (sub_41f2c7 returns "none")
}

// Original: sub_445542 at 0x445542
// __fastcall (ecx = TCP server object), plain ret. Pre-increments the int16 at +0x28 and returns it in ax.
// UNVERIFIED: only ax is written; eax's upper 16 bits are the upper half of the object pointer in the original
// (mov ax, [eax+0x28] with eax = this). The 16-bit value is returned here.
/** Pre-increments and returns the server's 16-bit player id counter at +0x28. */
export function nextServerPlayerId(server) {
  server.field_0x28 = (server.field_0x28 + 1) & 0xffff;
  return server.field_0x28 & 0xffff;
}

// Original: sub_445558 at 0x445558
// __fastcall (ecx = TCP server object), plain ret. Accepts one connection on the listening socket at +0x0,
// makes it non-blocking (sub_433af0), wraps it in a new CTcpClientConnection and appends it to the CList at +0x4.
// Returns -1 if accept or sub_433af0 fails; otherwise the eax of the last call made.
/** Accepts one connection, makes it non-blocking and appends a new connection item. */
export function acceptServerConnection(server) {
  const addrLen = localRef(0x10);
  const addr = zeroInit({}, 'SOCKADDR_IN');           // [ebp-0x14..ebp-0x5]: local SOCKADDR_IN
  // thunk → WSOCK32 #1 accept
  let retVal = Ordinal_WSOCK32_1(server.field_0x0, addr, addrLen);
  const sock = retVal;
  retVal = -1;
  if ((sock | 0) === (retVal | 0)) {
    return retVal;
  }
  retVal = setSocketNonBlocking(sock);
  if ((retVal | 0) === -1) {
    return retVal;
  }
  retVal = new CTcpClientConnection();
  let conn = retVal;
  if (conn !== 0) {
    retVal = conn.initTcpClientConnection(sock, server);
    conn = retVal;
  }
  if (conn === 0) {
    // thunk → WSOCK32 #3 closesocket
    // _abi.json returns_detail lists this exit (0x4455f1) as "none" (thunk result not modelled); closesocket's
    // stdcall result is what eax holds at the ret.
    retVal = Ordinal_WSOCK32_3(sock);
    return retVal;
  }
  retVal = server.field_0x4.insertItem(8, conn);
  if ((retVal & 0xffff) === 1) {
    return retVal;
  }
  if (conn !== 0) {
    retVal = conn.destroy(1);
  }
  return retVal;
}

// Original: sub_4455f2 at 0x4455f2
// cdecl thread start routine (address pushed at 0x445892): s0 = TCP server object. Raises the thread
// priority, runs the server loop sub_445613(s0), then ends the thread (sub_46cd58, _endthread). No return.
/** Server thread entry: raises priority, runs the server loop, then ends the thread. */
export function tcpServerThreadMain(server) {
  const thread = GetCurrentThread();
  SetThreadPriority(thread, 2);
  runTcpServerLoop(server);
  crtEndThread();
  return; // eax not set: original returns caller's stale eax (no return path: sub_46cd58 does not return)
}

// Original: sub_445613 at 0x445613
// __fastcall (ecx = server object, called from the thread entry sub_4455f2 @0x445607). Network service loop:
// accept (sub_445558), receive/send state machines on every connection item, purge failed items, then select()
// with a 100 ms timeout; repeats while G.data_48d8cc != 0.
/** Network service loop: accept, receive/send on connections, purge failed ones, select(). */
export function runTcpServerLoop(server) {
  // [ebp-0x124..ebp-0x21]: fd_set (fd_count + fd_array[64]); [ebp-0x20..ebp-0x19]: timeval {tv_sec, tv_usec}
  const fdSet = new Int32Array(0x41);                // stack fd_set: raw dword buffer (§12c; no W32_FD_SET layout)
  const timeout = new Int32Array(2);                    // stack timeval (§12c; no W32_TIMEVAL layout)
  let conn = 0;
  let nfds = 0;
  if (G.data_48d8cc === 0) {
    return; // eax not set: original returns caller's stale eax
  }
  const connList = server.field_0x4;
  // pointer to the int32 field; only written through @0x4456a7
  const deadList = server.field_0x14;
  do {
    acceptServerConnection(server);
    conn = connList.navigate(4);
    if (conn !== 0) {
      do {
        conn.processReceive();
        conn = connList.navigate(5);
      } while (conn !== 0);
    }
    conn = connList.navigate(4);
    if (conn !== 0) {
      do {
        conn.processSend();
        conn = connList.navigate(5);
      } while (conn !== 0);
    }
    conn = connList.navigate(4);
    if (conn === 0) {
      server.field_0x24 = 0;
    }
    if (conn !== 0) {
      do {
        if (conn.getErrorCode() !== 0) {
          connList.removeCurrent();
          if (conn !== 0) {
            conn.destroy(1);
          }
          conn = connList.navigate(4);
        } else {
          conn = connList.navigate(5);
        }
      } while (conn !== 0);
    }
    conn = deadList.navigate(4);
    if (conn !== 0) {
      do {
        deadList.removeCurrent();
        if (conn !== 0) {
          conn.destroy(1);
        }
        conn = deadList.navigate(4);
      } while (conn !== 0);
    }
    const zero = 0;
    fdSet[0] = zero;
    nfds = 1;
    if (zero < 0x40) {
      // fd_count++; fd_array[edx] = ecx
      const slot = fdSet[0];
      fdSet[0] = (fdSet[0] + 1) | 0;
      fdSet[1 + slot] = server.field_0x0 | 0;
    }
    conn = connList.navigate(4);
    if (conn !== 0) {
      // The loop never advances ebx (original behaviour): it re-adds the first item's socket until edi reaches 0x40.
      do {
        if (ult(fdSet[0], 0x40)) {
          const eax = conn.getSocket();
          // fd_count++; fd_array[ecx] = eax
          const idx = fdSet[0];
          fdSet[0] = (fdSet[0] + 1) | 0;
          fdSet[1 + idx] = eax | 0;
        }
        nfds = (nfds + 1) | 0;
        if (uge(nfds, 0x40)) break;
      } while (conn !== 0);                             // else jmp 0x44570a
    }
    timeout[0] = 0;
    timeout[1] = 0x186a0;
    const eax = Ordinal_WSOCK32_18(nfds, fdSet, 0, 0, timeout);
    if ((eax | 0) < 0) {
      G.data_48d8cc = 0;
    }
  } while (G.data_48d8cc !== 0);
  return; // eax not set: original returns caller's stale eax (_abi.json returns "none")
}

// Original: sub_445820 at 0x445820
// service: WSAStartup(1.1), listening socket from sub_433b20(0x9c5) into +0x0, sets the run flag 0x48d8cc and starts
// the service thread sub_4455f2 (_beginthread). Returns 0 on success, 1..4 on the failure points.
/** Starts WinSock, opens the listening socket and the server thread; returns 0 or error 1..4. */
export function startTcpServer(server) {
  const wsaData = new Uint8Array(0x190);               // [ebp-0x190..ebp-0x1]: WSADATA (no W32_WSADATA layout; §12c)
  let rc = Ordinal_WSOCK32_115(0x101, wsaData);
  if (rc !== 0) {
    return 1;
  }
  // wVersion low byte
  if (wsaData[0] !== 1 || ((rd16u(wsaData, 0) >> 8) & 0xff) !== 1) {
    Ordinal_WSOCK32_116();
    return 2;
  }
  rc = createListenSocket(0x9c5);                             // add esp, 4 @0x445879
  server.field_0x0 = rc | 0;
  if ((rc | 0) === -1) {
    return 3;
  }
  G.data_48d8cc = 1;
  rc = crtBeginThread(0x4455f2, 0, server);
  if ((rc | 0) === -1) {
    return 4;
  }
  return 0;
}

// Original: sub_4458d0 at 0x4458d0
// Stop request: clears the run flag 0x48d8cc and, if it was set, waits 500 ms. No params.
/** Clears the server run flag and waits 500 ms if it was running. */
export function stopTcpServer() {
  const wasRunning = G.data_48d8cc;
  G.data_48d8cc = 0;
  if (wasRunning !== 0) {
    Sleep(0x1f4);
  }
  return; // eax not set: original returns caller's stale eax (_abi.json returns "none")
}

// Original: sub_445930 at 0x445930
// __fastcall (ecx = server object; callers sub_445098 @0x4450d1, sub_4452e0 @0x44531b pass item.field_0x14).
// Returns this+0x14 = the embedded CList (§12b: a pointer to offset 0 of a nested struct is the object itself).
/** Returns the server's embedded broadcast packet CList at +0x14. */
export function getServerBroadcastList(server) {
  return server.field_0x14;
}

// Original: sub_445950 at 0x445950
// __thiscall (ecx = server object), ret 4. Setter of +0x24; eax = the argument.
/** Stores value into the server's start flag at +0x24 and returns it. */
export function setServerStartFlag(server, value) {
  server.field_0x24 = value | 0;
  return value;
}

// Original: sub_445970 at 0x445970
// __fastcall (ecx = server object). Getter of +0x24.
/** Returns the server's start flag at +0x24. */
export function getServerStartFlag(server) {
  return server.field_0x24;
}
