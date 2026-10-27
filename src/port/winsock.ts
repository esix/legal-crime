// Stand-ins that throw for the WSOCK32 byte-order calls of some CDatagram builders and readers and of
// CStartNetScreen: those paths belong to network play, which needs real sockets and is not ported. The rest of the
// code calls the working byte swaps (htonl, htons, ntohl, ntohs from runtime/win32.ts, implemented in
// host/wsock.ts). Switching a caller from a stand-in to the working function changes behaviour, since the call no
// longer throws.
// <imports>
import { unported } from "../runtime/mem.ts";
// </imports>

export const unportedHtonl = unported('htonl');
export const unportedHtons = unported('htons');
export const unportedNtohl = unported('ntohl');
export const unportedNtohs = unported('ntohs');
