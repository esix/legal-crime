// Socket helpers shared by the network objects: the ports, opening the UDP socket, resolving a host name and the
// list communication's thread entry.
//
// A socket address has five representations; writeSockAddr and readSockAddr below convert between the first three.
//   SockAddrIn (structs.ts)      most fields and locals; sinAddr kept unsigned (>>> 0)
//   Int8Array(16)                CDatagram.peerAddress
//   Uint8Array(16)               CListServerLink.serverAddressBlock
//   three inline fields          CNetAddress: sinFamily, sinPort, sinAddr, the last two kept signed; getSockAddr gives
//                                a SockAddrIn
//   four dwords by value         pack16(family, port), addr, the two sin_zero dwords (initNetPlayerSlot,
//                                initPacketAckFromAddr)
// So address compares use >>> 0 or | 0 to suit the sides. Do not unify them: CApp embeds the Uint8Array, so its shape
// is in the state digest.
// <imports>
import { csbyte, int16, localRef, rd16u, rd32, wr16, wr32 } from "../runtime/mem.ts";
import {
    WSACleanup, WSAStartup, gethostbyname, gethostname, inet_addr, ioctlsocket, socket
} from "../runtime/win32.ts";
import { crtEndThread, memmove } from "./crt.ts";
// </imports>
import type { CCListCommunication, SockAddrIn } from "./classes.ts";

/** A winsock HOSTENT, as gethostbyname returns it (only the two fields the game reads). */
export interface HostEnt {
    h_length: number;           // int16: the length of each address
    h_addr_list: Uint8Array[];  // the addresses, as byte buffers
}

// Winsock values the game passes.
export const AF_INET = 2;
export const SOCK_DGRAM = 2;
const FIONBIO = 0x8004667e;   // ioctlsocket command: set non-blocking mode

/** The UDP ports of the network channels (see the network map in CGameCommunication.ts). */
export const NET_PORT = {
    /** Game traffic; the game comms bind it and the host listens on it. */
    GAME: 0x2a08,
    /** The local port the list communication binds. */
    LIST_CLIENT: 0x29fe,
    /** The local list server (the config's LOCAL address). */
    LOCAL_LIST_SERVER: 0x31dc,
    /** The discovery server (the list servers' ports come in DISCOVERY_LIST_SERVER). */
    DISCOVERY_SERVER: 0x31de,
    /** The lobby chat server. */
    LOBBY: 0x31df,
} as const;

// The byte image of a SOCKADDR_IN, little-endian as the fields are stored: sinFamily, sinPort, sinAddr at +0, +2, +4,
// sinZero at +8. These are the original's memset and memcpy calls on a sockaddr.

/** memset(addr, 0, 0x10). */
export function clearSockAddr(addr: SockAddrIn): void {
    addr.sinFamily = 0;
    addr.sinPort = 0;
    addr.sinAddr = 0;
    addr.sinZero.fill(0);
}

/** memcpy(dst, src, 0x10). */
export function copySockAddr(dst: SockAddrIn, src: SockAddrIn): void {
    dst.sinFamily = src.sinFamily;
    dst.sinPort = src.sinPort;
    dst.sinAddr = src.sinAddr;
    dst.sinZero.set(src.sinZero);
}

/** memcpy(bytes, addr, 0x10). A buffer with fewer than 16 bytes takes what fits, then memmove throws. */
export function writeSockAddr(bytes: Uint8Array | Int8Array, addr: SockAddrIn): void {
    const image = new Uint8Array(0x10);
    wr16(image, 0, addr.sinFamily);
    wr16(image, 2, addr.sinPort);
    wr32(image, 4, addr.sinAddr);
    image.set(addr.sinZero, 8);
    memmove(bytes, image, 0x10);
}

/** memcpy(addr, bytes, 0x10). A buffer with fewer than 16 bytes throws before addr changes. */
export function readSockAddr(addr: SockAddrIn, bytes: Uint8Array | Int8Array): void {
    const image = memmove(new Uint8Array(0x10), bytes, 0x10);
    addr.sinFamily = rd16u(image, 0);
    addr.sinPort = rd16u(image, 2);
    addr.sinAddr = rd32(image, 4) >>> 0;
    addr.sinZero.set(image.subarray(8));
}

/**
 * memcpy(&addr->sin_addr, bytes, length), with a hostent's h_addr_list[0] and h_length. The length is 4 for an AF_INET
 * address; 12 would also fill sinZero. Any other non-zero length would cut a field short or run past the struct, so it
 * throws.
 */
export function setSinAddr(addr: SockAddrIn, bytes: Uint8Array, length: number): void {
    if (length === 0) return;
    if (length !== 4 && length !== 12) throw new Error("setSinAddr: length " + length);
    const image = memmove(new Uint8Array(length), bytes, length);
    addr.sinAddr = rd32(image, 0) >>> 0;
    if (length === 12) addr.sinZero.set(image.subarray(4));
}

// Original: sub_433af0 at 0x433af0
/**
 * Puts a socket into non-blocking mode; returns the socket or -1 on error.
 *
 * ioctlsocket(socket, FIONBIO, &1). Returns the socket, or -1 if the call's result is negative.
 */
export function setSocketNonBlocking(socket: number): number {
    const argp = localRef(1);
    let result: number = ioctlsocket(socket, FIONBIO, argp);
    if ((result | 0) < 0) {
        result = -1;
        return result;
    }
    result = socket;
    return result;
}

// Original: sub_4403e0 at 0x4403e0
/**
 * Thread entry: runs the owner's network thread body, then ends the thread.
 *
 * _endthread never returns.
 */
export function listCommNetworkThreadMain(owner: CCListCommunication): void {
    owner.runNetworkThread();
    crtEndThread();
    return; // unreachable
}

/**
 * Opens the network objects' socket: WSAStartup(1.1), then a UDP socket stored in owner.socket.
 *
 * Returns 0, or the failure code 1 (WSAStartup failed), 2 (not Winsock 1.1; after WSACleanup) or 3 (no socket; after
 * WSACleanup).
 *
 * Split from: CCUDPGameCommunication.openSocket (sub_4584b2), CCUDPGameServerComm.openSocket (sub_4654b3) and
 * CCListCommunication.start (sub_440c90), which each have a copy.
 */
export function startUdpSocket(owner: { socket: number }, wsaData: Uint8Array): number {
    const rc = WSAStartup(0x101, wsaData);
    if (rc !== 0) {
        return 1;
    }
    // wVersion: 1.1
    if (wsaData[0] !== 1 || (rd16u(wsaData, 0) >> 8) !== 1) {
        WSACleanup();
        return 2;
    }
    const sock = socket(AF_INET, SOCK_DGRAM, 0);
    owner.socket = sock | 0;
    if ((sock | 0) === -1) {
        WSACleanup();
        return 3;
    }
    return 0;
}

/**
 * gethostname, then gethostbyname of it (the same three network objects): this machine's HOSTENT, or 0 when either
 * call fails.
 */
export function lookupLocalHost(): HostEnt | 0 {
    const hostNameBuf = new Uint8Array(0x100);
    if ((gethostname(hostNameBuf, 0xff) | 0) === -1) {
        return 0;
    }
    return gethostbyname(hostNameBuf);
}

/**
 * The test the network code makes before resolving a host: a host that starts with a digit is a dotted IPv4 address
 * (inet_addr), anything else a name (gethostbyname).
 */
export function isDottedQuad(host: string): boolean {
    const ch = csbyte(host, 0);
    return !(ch < 0x30 || ch > 0x39);
}

/**
 * Resolves host into addr: a name is looked up first (returns 0 when gethostbyname fails, addr untouched); then
 * sinFamily = AF_INET and sinAddr is the name's first address (h_length bytes, setSinAddr) or inet_addr of the dotted
 * address.
 *
 * Returns 1. The port is the caller's.
 *
 * Split from: CGameSessionInfo.initGameSessionInfo (sub_43dee0) and CGameServerEntry.initGameServerEntry (sub_45ec80),
 * which each have a copy.
 */
export function resolveHostInto(addr: SockAddrIn, host: string): 0 | 1 {
    let hostEnt: HostEnt | 0 = 0;                     // set only on the gethostbyname path, read only there
    if (!isDottedQuad(host)) {
        hostEnt = gethostbyname(host);
        if (hostEnt === 0) {
            return 0;
        }
    }
    addr.sinFamily = AF_INET;
    if (!isDottedQuad(host)) {
        // h_addr_list[0]: h_length bytes into sin_addr.
        // Assumption: the gethostbyname host shim's HOSTENT is taken to be a struct with h_length (int16) and
        // h_addr_list (JS Array of byte buffers).
        setSinAddr(addr, (hostEnt as HostEnt).h_addr_list[0], int16((hostEnt as HostEnt).h_length));
    } else {
        addr.sinAddr = inet_addr(host) >>> 0;
    }
    return 1;
}
