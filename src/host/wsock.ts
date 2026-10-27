// The byte-order functions of WSOCK32 (Winsock 1.1). They open no socket, so they are implemented for real.
// Capone.EXE imports them by ordinal: 8 htonl, 9 htons, 14 ntohl, 15 ntohs.
// The host is little-endian like x86, so each one byte-swaps. 32-bit results are returned as int32;
// 16-bit results are zero-extended.

function bswap32(v: number): number {
    return (((v & 0xff) << 24) | ((v & 0xff00) << 8) | ((v >>> 8) & 0xff00) | ((v >>> 24) & 0xff)) | 0;
}
function bswap16(v: number): number {
    return ((v & 0xff) << 8) | ((v >>> 8) & 0xff);
}

export function htonl(hostlong: number): number { return bswap32(hostlong); }   // ordinal 8
export function htons(hostshort: number): number { return bswap16(hostshort); } // ordinal 9 (reads the low 16 bits)
export function ntohl(netlong: number): number { return bswap32(netlong); }    // ordinal 14
export function ntohs(netshort: number): number { return bswap16(netshort); }  // ordinal 15 (reads the low 16 bits)
