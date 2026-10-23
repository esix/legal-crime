// WSOCK32 byte-order import thunks called by the network code. Like the reference port they still throw:
// network play needs real sockets, which are not ported (the byte swaps themselves are in host/wsock.js).
// <imports>
import { unported } from "../runtime/mem.js";
// </imports>

export const htonl = unported('htonl');
export const htons = unported('htons');
export const ntohl = unported('ntohl');
export const ntohs = unported('ntohs');
