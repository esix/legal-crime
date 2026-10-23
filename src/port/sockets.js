// Socket helpers: opening listening sockets and sending/receiving length-prefixed messages.
// <imports>
import { zeroInit } from "../runtime/layouts.js";
import { cadd, cbyte, fieldPtr, int16, localRef } from "../runtime/mem.js";
import { Ordinal_WSOCK32_111, Ordinal_WSOCK32_12, Ordinal_WSOCK32_13, Ordinal_WSOCK32_16, Ordinal_WSOCK32_19, Ordinal_WSOCK32_2, Ordinal_WSOCK32_23, Ordinal_WSOCK32_3, Ordinal_WSOCK32_52, Ordinal_WSOCK32_57, Ordinal_WSOCK32_6, Ordinal_WSOCK32_9 } from "../runtime/win32.js";
import { crtEndThread, memmove } from "./crt.js";
// </imports>

// Original: sub_433af0 at 0x433af0
// cdecl (s0 = SOCKET), plain ret. Sets the socket non-blocking: ioctlsocket(s0, FIONBIO = 0x8004667e, &1)
// through the WSOCK32 ordinal 12 thunk sub_472c56 (crt-library.json sub_472c56). Returns s0, or -1 if the
// call's result is negative (js).
/** Puts a socket into non-blocking mode; returns the socket or -1 on error. */
export function setSocketNonBlocking(socket) {
    const argp = localRef(1);
    let result = Ordinal_WSOCK32_12(socket, 0x8004667e, argp);
    if ((result | 0) < 0) {
        result = -1;
        return result;
    }
    result = socket;
    return result;
}

// Original: sub_433b20 at 0x433b20
// cdecl (plain ret), s0 = port (pushed 0x9c5 by the only caller 0x445867). Creates a TCP socket, makes it
// non-blocking (sub_433af0), binds it to the local host's first address with port htons(s0), listens.
// Returns the socket, or -1 (0xffffffff) on any failure (the socket is closed first, except when socket() failed).
/** Creates a non-blocking TCP socket bound to the local host address and listening on port. */
export function createListenSocket(port) {
    const hostName = new Uint8Array(0x114 - 0x14);       // [ebp-0x114] host name buffer (0x100 bytes up to [ebp-0x14])
    const addrCopy = new Uint8Array(4);                   // [ebp-0x14] dword local, only written by the memcpy @0x433ba5
    const addr = zeroInit({}, 'SOCKADDR_IN');         // [ebp-0x10] SOCKADDR_IN
    // socket(AF_INET=2, SOCK_STREAM=1, IPPROTO_TCP=6)
    const sock = Ordinal_WSOCK32_23(2, 1, 6);
    let result = 0xffffffff | 0;
    if ((sock | 0) === result) {
        return result;
    }
    result = setSocketNonBlocking(sock);
    if ((result | 0) !== -1) {
        result = Ordinal_WSOCK32_57(hostName, 0xff);
        if ((result | 0) !== -1) {
            const hostEnt = Ordinal_WSOCK32_52(hostName);
            if (hostEnt) {
                addr.field_0x0 = 2;
                // UNVERIFIED: no W32_HOSTENT layout exists; the gethostbyname host shim's HOSTENT is assumed to be a
                // struct with field_0xa = h_length (int16) and field_0xc = h_addr_list (JS Array of byte buffers).
                // The h_length host bytes are deserialized into sin_addr (and on into sin_zero when h_length > 4) by the
                // sub_469380 struct<->bytes rule.
                memmove(fieldPtr(addr, 4), hostEnt.field_0xc[0], int16(hostEnt.field_0xa));
                // the copy into [ebp-0x14] is never read
                memmove(addrCopy, hostEnt.field_0xc[0], 4);
                addr.field_0x2 = Ordinal_WSOCK32_9(port) & 0xffff;
                // both memmove calls
                // [ebp-0x8..-0x1] sin_zero is never written: stack garbage in the original.
                // UNVERIFIED: sin_zero stays 0 from zeroInit instead of stack garbage.
                result = Ordinal_WSOCK32_2(sock, addr, 0x10);
                if (result === 0) {
                    result = Ordinal_WSOCK32_13(sock, 5);
                    if (result === 0) {
                        return sock;
                    }
                }
            }
        }
    }
    // no add esp (stdcall import)
    Ordinal_WSOCK32_3(sock);
    return 0xffffffff | 0;
}

// Original: sub_433bf0 at 0x433bf0
// cdecl (plain ret): s0 = socket, s1 = destination buffer, s2 = capacity (only its low word is read, movsx).
// Peeks the first byte (message length L); when L+1 bytes are not yet available returns 0; when L+1 exceeds
// the capacity returns -1; otherwise receives L+1 bytes into s1 and returns recv's result.
/** Peeks a length-prefixed message and receives it only once all of its bytes are available. */
export function recvWholeMessage(socket, outBuffer, capacity) {
    const peekBuf = new Uint8Array(0x100);              // [ebp-0x104] peek buffer (0x100 bytes)
    let received = Ordinal_WSOCK32_16(socket, peekBuf, 0x100, 2);
    if ((received | 0) === -1) {
        if (Ordinal_WSOCK32_111() !== 0x2733) {
            return 0xffffffff | 0;
        }
        return 0;
    }
    if (received === 0) {
        return 0;
    }
    const msgLen = peekBuf[0] & 0xffff;
    let size = int16(msgLen);
    if (size >= received) {
        return 0;
    }
    size = int16(msgLen) + 1;
    if (size > int16(capacity)) {
        return 0xffffffff | 0;
    }
    received = Ordinal_WSOCK32_16(socket, outBuffer, size, 0);
    return received;
}

// Original: sub_433c70 at 0x433c70
// cdecl (plain ret), 6 slots. Caller 0x444491..0x4444b3 (sub_444485) pushes (socket, &local[0x104], 0x101,
// this+0x148, &this+0x24a, 0x101). s0 = socket, s1 = output message buffer, s2 = never read,
// s3 = length-prefixed receive buffer (char*; first byte = message length L), s4 = int16 fill count (ref),
// s5 = buffer capacity (only its low word is read, movsx).
// Fills s3 with recv until a whole message (L+1 bytes) is present, then moves it to s1, shifts the rest down
// and returns L+1. Returns 0 when no data / would block, -1 on a socket error.
/** Accumulates recv data in a buffer and extracts one complete length-prefixed message. */
export function recvBufferedMessage(socket, outMessage, unused1, recvBuffer, fillCountRef, capacity) {
    let bytes;
    let fillCount = fillCountRef.get();
    let haveMsg = false;
    if (int16(fillCount) > 0) {
        const msgSize = (cbyte(recvBuffer, 0) + 1) | 0;
        if (msgSize <= int16(fillCount)) {
            haveMsg = true;
        }
    }
    if (!haveMsg) {
        const cap = int16(capacity);
        for (;;) {
            const freeSpace = cap - int16(fillCountRef.get());
            bytes = Ordinal_WSOCK32_16(socket, cadd(recvBuffer, int16(fillCountRef.get())), freeSpace, 0);
            if ((bytes | 0) === -1) {
                if (Ordinal_WSOCK32_111() === 0x2733) {
                    return 0;
                }
                return 0xffffffff | 0;
            }
            if (bytes === 0) {
                return 0;
            }
            fillCountRef.set(int16(fillCountRef.get() + bytes));
            fillCount = fillCountRef.get();
            if (int16(fillCount) <= 0) {
                continue;
            }
            const msgSize = (cbyte(recvBuffer, 0) + 1) | 0;
            if (msgSize > int16(fillCount)) {
                continue;
            }
            break;                                      // falls through to 0x433cd0
        }
    }
    bytes = (cbyte(recvBuffer, 0) + 1) | 0;
    fillCountRef.set(int16(fillCountRef.get() - bytes));
    memmove(outMessage, recvBuffer, int16(bytes));
    fillCount = fillCountRef.get();
    if (int16(fillCount) > 0) {
        memmove(recvBuffer, cadd(recvBuffer, int16(bytes)), int16(fillCount));
    }
    return bytes;
}

// Original: sub_433d30 at 0x433d30
// cdecl (plain ret): s0 = socket, s1 = length-prefixed message (char*; first byte = L). Sends L+1 bytes.
// Returns 0 when the send would block, -1 on another error, otherwise send's result.
/** Sends a length-prefixed message; returns 0 if it would block, -1 on error. */
export function sendLengthPrefixedMessage(socket, message) {
    const sent = Ordinal_WSOCK32_19(socket, message, (cbyte(message, 0) + 1) | 0, 0);
    if ((sent | 0) === -1) {
        let status = 0;
        if (Ordinal_WSOCK32_111() !== 0x2733) {
            status = (status - 1) | 0;
        }
        return status;
    }
    // eax still holds send's result from 0x433d43 (the cmp at 0x433d4b does
    // not change it), so reloading its low word leaves eax equal to the full result.
    return sent;
}

// Original: sub_433d70 at 0x433d70
// cdecl (plain ret): s0 = socket, s1 = buffer, s2 = length. send(s0, s1, s2, 0).
// Returns 0 when the send would block, -1 on another error, otherwise send's result.
/** Sends raw bytes on a socket; returns 0 if it would block, -1 on error. */
export function sendSocketBytes(socket, buffer, length) {
    const sent = Ordinal_WSOCK32_19(socket, buffer, length, 0);
    if ((sent | 0) === (0xffffffff | 0)) {
        let result = 0;
        if (Ordinal_WSOCK32_111() !== 0x2733) {
            result = (result - 1) | 0;
        }
        return result;
    }
    return sent;
}

// Original: sub_4403e0 at 0x4403e0
// cdecl thread entry (its VA is pushed @0x440f02), 1 stack slot: s0 = the object handed to the thread. Runs
// sub_4412e3 with ecx = s0, then ends the thread (_endthread sub_46cd58, noreturn).
/** Thread entry: runs the owner's receive loop (sub_4412e3), then ends the thread. */
export function listCommReceiveThreadMain(owner) {
  owner.runReceiveThread();
  crtEndThread();
  return; // unreachable; eax not set: original returns caller's stale eax
}

// Original: sub_440fc6 at 0x440fc6
// No direct call site; ecx read before write -> ecx param. Class of ecx unknown (unreferenced
// function located between CCListCommunication methods); field named by offset.
/** Returns 1 if the comm object's +0x118 handle is set, else 0. */
export function hasCommHandle(comm) {
  // inc eax  ->  field != 0 ? 1 : 0
  // CF = 1 only for 0; +0x118 is a ptr/HANDLE (_layouts.json CCListCommunication 0x118), so no >>> 0 coercion
  const cf = comm.field_0x118 === 0 ? 1 : 0;
  return (-cf + 1) | 0;
}

// Original: sub_4420f2 at 0x4420f2
// No direct call site; ecx read before write -> ecx param. `ret 8`. Calls the WSOCK32 #6
// (getsockname) import thunk sub_472c4a with (this->field_0x0, s0, &s1) — the third argument is the address
// of this function's own second stack argument (lea eax, [ebp+0xc]).
/** Calls getsockname on the comm object's socket. */
export function querySocketName(comm, addrBuffer, addrLength) {
  const var_s1 = localRef(addrLength);                      // address of the s1 slot
  // thunk → WSOCK32 #6 getsockname
  Ordinal_WSOCK32_6(comm.field_0x0, addrBuffer, var_s1);
  // _abi.json returns "none"; in the instructions eax still holds the getsockname result here (abi_notes).
  return; // eax not set: original returns caller's stale eax
}
