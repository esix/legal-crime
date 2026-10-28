// Socket helpers: opening listening sockets and sending/receiving length-prefixed messages.
// <imports>
import { localRef } from "../runtime/mem.ts";
import { ioctlsocket } from "../runtime/win32.ts";
import { crtEndThread } from "./crt.ts";
// </imports>
import type { CCListCommunication } from "./classes.ts";

// The UDP ports of the network channels (see the network map in CGameCommunication.ts).
export const NET_PORT = {
    GAME: 0x2a08,                 // game traffic; the game comms bind it and the host listens on it
    LIST_CLIENT: 0x29fe,          // the local port the list communication binds
    LOCAL_LIST_SERVER: 0x31dc,    // the list server of the config's local address (local list server mode)
    LIST_SERVER: 0x31de,          // the list server
    LOBBY: 0x31df,                // the lobby chat server
} as const;

// Original: sub_433af0 at 0x433af0
// ioctlsocket(socket, FIONBIO = 0x8004667e, &1) through WSOCK32 ordinal 12. Returns the socket, or -1 if the
// call's result is negative.
/** Puts a socket into non-blocking mode; returns the socket or -1 on error. */
export function setSocketNonBlocking(socket: number): number {
    const argp = localRef(1);
    let result: number = ioctlsocket(socket, 0x8004667e, argp);
    if ((result | 0) < 0) {
        result = -1;
        return result;
    }
    result = socket;
    return result;
}

// Original: sub_4403e0 at 0x4403e0
// _endthread never returns.
/** Thread entry: runs the owner's receive loop, then ends the thread. */
export function listCommReceiveThreadMain(owner: CCListCommunication): void {
  owner.runReceiveThread();
  crtEndThread();
  return; // unreachable
}
