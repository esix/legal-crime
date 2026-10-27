// WSOCK32 byte-order functions called by the network code. They still throw: network play needs real
// sockets, which are not ported (the byte swaps themselves are in host/wsock.ts).
// <imports>
import { unported } from "../runtime/mem.ts";
// </imports>

export const htonl = unported('htonl');
export const htons = unported('htons');
export const ntohl = unported('ntohl');
export const ntohs = unported('ntohs');
