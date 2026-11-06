// Stand-ins that throw for the WSOCK32 byte-order calls of some CDatagram builders and readers and of
// CStartNetScreen: those paths belong to network play, which needs real sockets (not implemented: see "What stops it
// running", CGameCommunication.ts). The rest of the
// code calls the working byte swaps (htonl, htons, ntohl, ntohs from runtime/win32.ts, implemented in
// host/wsock.ts). Which callers got a stand-in is not a rule of the original, where all of them call the same
// WSOCK32 functions: it follows the earlier address-named port, which routed these calls to throwing stubs (for
// example CDatagram.readLicenceCheck works, readLicenceChallenge throws). Switching a caller from a stand-in to the
// working function changes behaviour, since the call no longer throws; do it when that network path is made to run.
// Making the sockets work includes pointing these four names at the real swaps, a one-file change: until then
// initStartNetScreen throws too, because a stand-in sits in the screen's constructor.
// <imports>
import { unported } from "../runtime/mem.ts";
// </imports>

export const unportedHtonl = unported('htonl');
export const unportedHtons = unported('htons');
export const unportedNtohl = unported('ntohl');
export const unportedNtohs = unported('ntohs');
