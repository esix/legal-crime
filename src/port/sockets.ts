// Socket helpers: opening listening sockets and sending/receiving length-prefixed messages.
// <imports>
import { localRef } from "../runtime/mem.ts";
import { Ordinal_WSOCK32_12 } from "../runtime/win32.ts";
import { crtEndThread } from "./crt.ts";
// </imports>
import type { CCListCommunication } from "./classes.ts";

// Original: sub_433af0 at 0x433af0
// ioctlsocket(socket, FIONBIO = 0x8004667e, &1) through WSOCK32 ordinal 12. Returns the socket, or -1 if the
// call's result is negative.
/** Puts a socket into non-blocking mode; returns the socket or -1 on error. */
export function setSocketNonBlocking(socket: number): number {
    const argp = localRef(1);
    let result: number = Ordinal_WSOCK32_12(socket, 0x8004667e, argp);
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
