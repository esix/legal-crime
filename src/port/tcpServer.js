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
// The third argument is never read. Unreferenced in the original (dead code).
// The owner has an embedded CList at +4; its class is unproven.
/** Navigates the owner's list and calls virtual slot +0x8 on the resulting item. */
export function invokeListItemSlot8(owner, position, unused1) {
    // UNVERIFIED: class of the owner unknown (dead code, no caller); +4 taken as an embedded CList.
    const listItem = owner.field_0x4.navigate(position);
    // UNVERIFIED: class of the returned item unknown; slot +0x8 called with no arguments.
    return listItem.vt8();
}

// Original: sub_445470 at 0x445470
// Constructor of the TCP server object (no direct caller). Returns the server.
/** TCP server ctor: inits both CLists, socket = -1, flags cleared, next player id = 1. */
export function initTcpServer(server) {
  server.field_0x4.initList();
  server.field_0x14.initList();
  server.field_0x0 = -1;
  server.field_0x24 = 0;
  G.data_48d8cc = 0;
  server.field_0x28 = 1;
  return server;
}

// Original: sub_4454a1 at 0x4454a1
// Destructor of the TCP server object (no direct caller).
// Pops and deletes every item of the CLists at +0x4 and +0x14, closes the socket at +0x0 if not -1,
// then destroys both CLists.
/** TCP server dtor: deletes all list items, closes the socket and destroys both CLists. */
export function destroyTcpServer(server) {
  let list;
  const firstList = server.field_0x4;
  let item = firstList.moveFirst();
  if (item !== 0) {
    list = firstList;
    do {
      list.removeCurrent();
      if (item !== 0) {
        item.destroy(1);
      }
      item = list.moveFirst();
    } while (item !== 0);
  }
  const secondList = server.field_0x14;
  item = secondList.moveFirst();
  if (item !== 0) {
    list = secondList;
    do {
      list.removeCurrent();
      if (item !== 0) {
        item.destroy(1);
      }
      item = list.moveFirst();
    } while (item !== 0);
  }
  const sock = server.field_0x0;
  if ((sock | 0) !== -1) {
    Ordinal_WSOCK32_3(sock);                             // closesocket
  }
  server.field_0x14.destroyList();
  server.field_0x4.destroyList();
  return; // the original returns a stale value here
}

// Original: sub_445542 at 0x445542
// UNVERIFIED: the original writes only the low 16 bits of the return register; the upper half is left over from
// the object pointer. The 16-bit value is returned here.
/** Pre-increments and returns the server's 16-bit player id counter at +0x28. */
export function nextServerPlayerId(server) {
  server.field_0x28 = (server.field_0x28 + 1) & 0xffff;
  return server.field_0x28 & 0xffff;
}

// Original: sub_445558 at 0x445558
// Accepts one connection on the listening socket at +0x0, makes it non-blocking, wraps it in a new
// CTcpClientConnection and appends it to the CList at +0x4.
// Returns -1 if accept or setSocketNonBlocking fails; otherwise the result of the last call made.
/** Accepts one connection, makes it non-blocking and appends a new connection item. */
export function acceptServerConnection(server) {
  const addrLen = localRef(0x10);
  const addr = zeroInit({}, 'SOCKADDR_IN');
  // accept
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
    // closesocket; its result is what the original returns here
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
// Thread start routine. Does not return (_endthread).
/** Server thread entry: raises priority, runs the server loop, then ends the thread. */
export function tcpServerThreadMain(server) {
  const thread = GetCurrentThread();
  SetThreadPriority(thread, 2);
  runTcpServerLoop(server);
  crtEndThread();
  return; // not reached: crtEndThread does not return
}

// Original: sub_445613 at 0x445613
// Runs on the server thread: accept, receive/send state machines on every connection item, purge failed items,
// then select() with a 100 ms timeout; repeats while G.data_48d8cc != 0.
/** Network service loop: accept, receive/send on connections, purge failed ones, select(). */
export function runTcpServerLoop(server) {
  // fd_set (fd_count + fd_array[64]) and timeval {tv_sec, tv_usec}
  const fdSet = new Int32Array(0x41);                // raw dword buffer
  const timeout = new Int32Array(2);
  let conn = 0;
  let nfds = 0;
  if (G.data_48d8cc === 0) {
    return; // the original returns a stale value here
  }
  const connList = server.field_0x4;
  const deadList = server.field_0x14;
  do {
    acceptServerConnection(server);
    conn = connList.moveFirst();
    if (conn !== 0) {
      do {
        conn.processReceive();
        conn = connList.moveNext();
      } while (conn !== 0);
    }
    conn = connList.moveFirst();
    if (conn !== 0) {
      do {
        conn.processSend();
        conn = connList.moveNext();
      } while (conn !== 0);
    }
    conn = connList.moveFirst();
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
          conn = connList.moveFirst();
        } else {
          conn = connList.moveNext();
        }
      } while (conn !== 0);
    }
    conn = deadList.moveFirst();
    if (conn !== 0) {
      do {
        deadList.removeCurrent();
        if (conn !== 0) {
          conn.destroy(1);
        }
        conn = deadList.moveFirst();
      } while (conn !== 0);
    }
    const zero = 0;
    fdSet[0] = zero;
    nfds = 1;
    if (zero < 0x40) {
      // fd_count++; fd_array[slot] = listening socket
      const slot = fdSet[0];
      fdSet[0] = (fdSet[0] + 1) | 0;
      fdSet[1 + slot] = server.field_0x0 | 0;
    }
    conn = connList.moveFirst();
    if (conn !== 0) {
      // The loop never advances conn (original behaviour): it re-adds the first item's socket until nfds reaches 0x40.
      do {
        if (ult(fdSet[0], 0x40)) {
          const eax = conn.getSocket();
          // fd_count++; fd_array[idx] = socket
          const idx = fdSet[0];
          fdSet[0] = (fdSet[0] + 1) | 0;
          fdSet[1 + idx] = eax | 0;
        }
        nfds = (nfds + 1) | 0;
        if (uge(nfds, 0x40)) break;
      } while (conn !== 0);
    }
    timeout[0] = 0;
    timeout[1] = 0x186a0;
    const eax = Ordinal_WSOCK32_18(nfds, fdSet, 0, 0, timeout);
    if ((eax | 0) < 0) {
      G.data_48d8cc = 0;
    }
  } while (G.data_48d8cc !== 0);
  return; // the original returns a stale value here
}

// Original: sub_445820 at 0x445820
// WSAStartup(1.1), listening socket on port 0x9c5 into +0x0, sets the run flag G.data_48d8cc and starts
// the server thread (tcpServerThreadMain). Returns 0 on success, 1..4 on the failure points.
/** Starts WinSock, opens the listening socket and the server thread; returns 0 or error 1..4. */
export function startTcpServer(server) {
  const wsaData = new Uint8Array(0x190);               // WSADATA
  let rc = Ordinal_WSOCK32_115(0x101, wsaData);
  if (rc !== 0) {
    return 1;
  }
  // wVersion low byte
  if (wsaData[0] !== 1 || ((rd16u(wsaData, 0) >> 8) & 0xff) !== 1) {
    Ordinal_WSOCK32_116();
    return 2;
  }
  rc = createListenSocket(0x9c5);
  server.field_0x0 = rc | 0;
  if ((rc | 0) === -1) {
    return 3;
  }
  G.data_48d8cc = 1;
  rc = crtBeginThread(tcpServerThreadMain, 0, server);
  if ((rc | 0) === -1) {
    return 4;
  }
  return 0;
}

// Original: sub_4458d0 at 0x4458d0
/** Clears the server run flag and waits 500 ms if it was running. */
export function stopTcpServer() {
  const wasRunning = G.data_48d8cc;
  G.data_48d8cc = 0;
  if (wasRunning !== 0) {
    Sleep(0x1f4);
  }
  return; // the original returns a stale value here
}

// Original: sub_445930 at 0x445930
/** Returns the server's embedded broadcast packet CList at +0x14. */
export function getServerBroadcastList(server) {
  return server.field_0x14;
}

// Original: sub_445950 at 0x445950
/** Stores value into the server's start flag at +0x24 and returns it. */
export function setServerStartFlag(server, value) {
  server.field_0x24 = value | 0;
  return value;
}

// Original: sub_445970 at 0x445970
/** Returns the server's start flag at +0x24. */
export function getServerStartFlag(server) {
  return server.field_0x24;
}
