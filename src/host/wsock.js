// wsock.js — the pure byte-order functions of WSOCK32 (Winsock 1.1). They open no socket, so they are implemented
// (decision 2026-10-13, _conventions.md §11 update: network game code is ported; only socket-opening imports
// stay throwing stubs). Capone.EXE imports them by ordinal; Winsock 1.1 WSOCK32.DLL ordinals:
//   8 htonl, 9 htons, 14 ntohl, 15 ntohs.
// The host is little-endian like x86, so each one byte-swaps. u_long results are returned as int32 (eax bits);
// u_short results are zero-extended 16-bit values (the DLL returns them in ax with the upper eax bits zero).

function bswap32(v) {
    return (((v & 0xff) << 24) | ((v & 0xff00) << 8) | ((v >>> 8) & 0xff00) | ((v >>> 24) & 0xff)) | 0;
}
function bswap16(v) {
    return ((v & 0xff) << 8) | ((v >>> 8) & 0xff);
}

export function Ordinal_WSOCK32_8(hostlong) { return bswap32(hostlong); }   // htonl
export function Ordinal_WSOCK32_9(hostshort) { return bswap16(hostshort); } // htons (reads the low 16 bits)
export function Ordinal_WSOCK32_14(netlong) { return bswap32(netlong); }    // ntohl
export function Ordinal_WSOCK32_15(netshort) { return bswap16(netshort); }  // ntohs (reads the low 16 bits)
