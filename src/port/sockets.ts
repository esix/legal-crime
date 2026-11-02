// Socket helpers shared by the network objects: the ports, opening the UDP socket, resolving a host name and the
// list communication's thread entry.
//
// A socket address has five representations; memmove's struct<->bytes rule (crt.ts) converts between the first three.
//   SockAddrIn (structs.ts)      most fields and locals; sinAddr kept unsigned (>>> 0)
//   Int8Array(16)                CDatagram.peerAddress
//   Uint8Array(16)               CListServerLink.serverAddressBlock
//   three inline fields          CNetAddress: sinFamily, sinPort, sinAddr, the last two kept signed; getSockAddr gives
//                                a SockAddrIn
//   four dwords by value         pack16(family, port), addr, the two sin_zero dwords (initNetPlayerSlot,
//                                initPacketAckFromAddr)
// So address compares use >>> 0 or | 0 to suit the sides. Do not unify them: CApp embeds the Uint8Array, so its shape is
// in the state digest.
// <imports>
import { fieldPtrOf } from "../runtime/layouts.ts";
import { csbyte, int16, localRef, rd16u } from "../runtime/mem.ts";
import { WSACleanup, WSAStartup, gethostbyname, gethostname, inet_addr, ioctlsocket, socket } from "../runtime/win32.ts";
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

// The UDP ports of the network channels (see the network map in CGameCommunication.ts).
export const NET_PORT = {
    GAME: 0x2a08,                 // game traffic; the game comms bind it and the host listens on it
    LIST_CLIENT: 0x29fe,          // the local port the list communication binds
    LOCAL_LIST_SERVER: 0x31dc,    // the local list server (the config's LOCAL address)
    DISCOVERY_SERVER: 0x31de,          // the discovery server (the list servers' ports come in DISCOVERY_LIST_SERVER)
    LOBBY: 0x31df,                // the lobby chat server
} as const;

// Original: sub_433af0 at 0x433af0
// ioctlsocket(socket, FIONBIO, &1). Returns the socket, or -1 if the call's result is negative.
/** Puts a socket into non-blocking mode; returns the socket or -1 on error. */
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
// _endthread never returns.
/** Thread entry: runs the owner's network thread body, then ends the thread. */
export function listCommNetworkThreadMain(owner: CCListCommunication): void {
  owner.runNetworkThread();
  crtEndThread();
  return; // unreachable
}

// The network objects' socket opening (the original repeats it in CCUDPGameCommunication.openSocket,
// CCUDPGameServerComm.openSocket and CCListCommunication.start): WSAStartup(1.1), then a UDP socket stored in
// owner.socket. Returns 0, or the failure code 1 (WSAStartup failed), 2 (not Winsock 1.1; after WSACleanup) or 3 (no
// socket; after WSACleanup).
export function startUdpSocket(owner: { socket: number }, wsaData: Uint8Array): number {
    const rc = WSAStartup(0x101, wsaData);
    if (rc !== 0) {
        return 1;
    }
    // wVersion: 1.1
    if (wsaData[0] !== 1 || ((rd16u(wsaData, 0) >> 8) & 0xff) !== 1) {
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

// gethostname, then gethostbyname of it (the same three network objects): this machine's HOSTENT, or 0 when either
// call fails.
export function lookupLocalHost(): HostEnt | 0 {
    const hostNameBuf = new Uint8Array(0x100);
    if ((gethostname(hostNameBuf, 0xff) | 0) === -1) {
        return 0;
    }
    return gethostbyname(hostNameBuf);
}

// The test the network code makes before resolving a host: a host that starts with a digit is a dotted IPv4 address
// (inet_addr), anything else a name (gethostbyname).
export function isDottedQuad(host: string): boolean {
    const ch = csbyte(host, 0);
    return !(ch < 0x30 || ch > 0x39);
}

// Resolves host into addr as CGameSessionInfo and CGameServerEntry do it (the original repeats it): a name is looked
// up first (returns 0 when gethostbyname fails, addr untouched); then sinFamily = AF_INET and sinAddr is the name's
// first address (h_length bytes, memmove'd) or inet_addr of the dotted address. Returns 1. The port is the caller's.
export function resolveHostInto(addr: SockAddrIn, host: string): number {
    let hostEnt: HostEnt | 0 = 0;                     // set only on the gethostbyname path, read only there
    if (!isDottedQuad(host)) {
        hostEnt = gethostbyname(host);
        if (hostEnt === 0) {
            return 0;
        }
    }
    addr.sinFamily = AF_INET;
    if (!isDottedQuad(host)) {
        // h_addr_list[0]: h_length bytes into sin_addr (and on into sin_zero when h_length > 4), by memmove's
        // struct<->bytes rule.
        // Assumption: no HOSTENT layout exists; the gethostbyname host shim's HOSTENT is taken to be a struct with
        // h_length (int16) and h_addr_list (JS Array of byte buffers).
        memmove(fieldPtrOf(addr, "sinAddr"), (hostEnt as HostEnt).h_addr_list[0], int16((hostEnt as HostEnt).h_length));
    } else {
        addr.sinAddr = inet_addr(host) >>> 0;
    }
    return 1;
}
