// Socket helpers: opening listening sockets and sending/receiving length-prefixed messages.
// <imports>
import { zeroInit } from "../runtime/layouts.js";
import { cadd, cbyte, fieldPtr, int16, localRef } from "../runtime/mem.js";
import { Ordinal_WSOCK32_111, Ordinal_WSOCK32_12, Ordinal_WSOCK32_13, Ordinal_WSOCK32_16, Ordinal_WSOCK32_19, Ordinal_WSOCK32_2, Ordinal_WSOCK32_23, Ordinal_WSOCK32_3, Ordinal_WSOCK32_52, Ordinal_WSOCK32_57, Ordinal_WSOCK32_6, Ordinal_WSOCK32_9 } from "../runtime/win32.js";
import { crtEndThread, memmove } from "./crt.js";
// </imports>

// Original: sub_433af0 at 0x433af0
// ioctlsocket(socket, FIONBIO = 0x8004667e, &1) through WSOCK32 ordinal 12. Returns the socket, or -1 if the
// call's result is negative.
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
// The only caller passes port 0x9c5. Creates a TCP socket, makes it non-blocking, binds it to the local host's
// first address with port htons(port) and listens. Returns the socket, or -1 on any failure (the socket is
// closed first, except when socket() failed).
/** Creates a non-blocking TCP socket bound to the local host address and listening on port. */
export function createListenSocket(port) {
    const hostName = new Uint8Array(0x114 - 0x14);       // 0x100-byte host name buffer
    const addrCopy = new Uint8Array(4);                   // only ever written
    const addr = zeroInit({}, 'SOCKADDR_IN');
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
                // UNVERIFIED: the gethostbyname host shim's HOSTENT is assumed to have field_0xa = h_length (int16)
                // and field_0xc = h_addr_list (array of byte buffers). h_length bytes are copied into sin_addr (and on
                // into sin_zero when h_length > 4).
                memmove(fieldPtr(addr, 4), hostEnt.field_0xc[0], int16(hostEnt.field_0xa));
                // this copy is never read
                memmove(addrCopy, hostEnt.field_0xc[0], 4);
                addr.field_0x2 = Ordinal_WSOCK32_9(port) & 0xffff;
                // UNVERIFIED: sin_zero is never written; it is stack garbage in the original and 0 here.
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
    Ordinal_WSOCK32_3(sock);
    return 0xffffffff | 0;
}

// Original: sub_433bf0 at 0x433bf0
// capacity is a 16-bit value. Peeks the first byte (message length L); when L+1 bytes are not yet available
// returns 0; when L+1 exceeds the capacity returns -1; otherwise receives L+1 bytes into outBuffer and returns
// recv's result.
/** Peeks a length-prefixed message and receives it only once all of its bytes are available. */
export function recvWholeMessage(socket, outBuffer, capacity) {
    const peekBuf = new Uint8Array(0x100);              // peek buffer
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
// recvBuffer is a length-prefixed receive buffer (first byte = message length L), fillCountRef its int16 fill
// count, capacity a 16-bit buffer size; unused1 is never read. Fills recvBuffer with recv until a whole message
// (L+1 bytes) is present, then moves it to outMessage, shifts the rest down and returns L+1. Returns 0 when
// there is no data or the call would block, -1 on a socket error.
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
            break;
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
// message's first byte is its length L; sends L+1 bytes. Returns 0 when the send would block, -1 on another
// error, otherwise send's result.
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
    return sent;
}

// Original: sub_433d70 at 0x433d70
// send(socket, buffer, length, 0). Returns 0 when the send would block, -1 on another error, otherwise send's
// result.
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
// _endthread never returns.
/** Thread entry: runs the owner's receive loop, then ends the thread. */
export function listCommReceiveThreadMain(owner) {
  owner.runReceiveThread();
  crtEndThread();
  return; // unreachable
}

// Original: sub_440fc6 at 0x440fc6
// No direct call site in the original. The class of comm is unknown (the function sits between
// CCListCommunication methods), so the field is named by offset.
/** Returns 1 if the comm object's +0x118 handle is set, else 0. */
export function hasCommHandle(comm) {
  // field != 0 ? 1 : 0; the field is a pointer/handle, so it is not coerced to unsigned
  const cf = comm.field_0x118 === 0 ? 1 : 0;
  return (-cf + 1) | 0;
}

// Original: sub_4420f2 at 0x4420f2
// No direct call site in the original. getsockname(comm.field_0x0, addrBuffer, &addrLength): the length
// pointer is the address of this function's own addrLength argument.
/** Calls getsockname on the comm object's socket. */
export function querySocketName(comm, addrBuffer, addrLength) {
  const var_s1 = localRef(addrLength);                      // &addrLength
  // WSOCK32 #6 getsockname
  Ordinal_WSOCK32_6(comm.field_0x0, addrBuffer, var_s1);
  // The original leaves getsockname's result as its return value; the port returns nothing.
  return;
}
