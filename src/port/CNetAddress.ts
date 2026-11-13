// A list or licence server's address (the fields of a sockaddr_in: family, port, IPv4 address); extends CRefItem.
// Original: vtable 0x48d6b0, size 0x1c.
// <imports>
import { int16, rd32 } from "../runtime/mem.ts";
import { gethostbyname, htons, inet_addr } from "../runtime/win32.ts";
import { CRefItem, setClass, SockAddrIn } from "./classes.ts";
import { crtOperatorDelete, memmove } from "./crt.ts";
import { AF_INET, isDottedQuad } from "./sockets.ts";
import type { HostEnt } from "./sockets.ts";
// </imports>

/**
 * Copies length bytes to the item's sinAddr: memcpy(&item->sin_addr, bytes, length), with a hostent's h_addr_list[0]
 * and h_length.
 *
 * The length is 4 for an AF_INET address. The original's 16-byte sockaddr goes on with 8 bytes that no field here
 * holds, then isActive; a length that ends inside sinAddr or isActive throws.
 *
 * Helper (not an original function). It stands for the original's memcpy call.
 */
function setItemSinAddr(item: CNetAddress, bytes: Uint8Array, length: number): void {
    if (length === 0) return;
    if (length < 4 || (length > 12 && length !== 16)) throw new Error("setItemSinAddr: length " + length);
    const image = memmove(new Uint8Array(length), bytes, length);
    item.sinAddr = rd32(image, 0);
    if (length === 16) item.isActive = rd32(image, 12);
}

// vtable 0x48d6b0
export class CNetAddress extends CRefItem {
    sinFamily = 0;   // +0x08 int16
    sinPort = 0;     // +0x0a int16
    sinAddr = 0;     // +0x0c
    isActive = 0;    // +0x18 set by a LIST_SERVER_STATUS (flag 1, compatible version); cleared before each keep-alive
    // Original: sub_43e580 at 0x43e580
    /** Constructor (CNetAddress). */
    initNetAddress(): this {
        this.initRefItem(0);
        setClass(this, CNetAddress);
        this.isActive = 0;
        return this;
    }

    // Original: sub_442110 at 0x442110
    /** Deleting destructor (CNetAddress). */
    destroy(flags: number) {
        setClass(this, CNetAddress);
        this.destructRefItem();
        if ((flags & 1) !== 0) {
            crtOperatorDelete(this);
        }
        return this;
    }

    // Original: sub_43e5a1 at 0x43e5a1
    /**
     * Fills the socket address from a dotted IP or host name and port; 0 if lookup fails.
     *
     * Fills family/addr/port. Returns 0 if gethostbyname fails, else 1.
     */
    resolveAddress(host: string, port: number): 0 | 1 {
        // The steps of resolveHostInto (sockets.ts), into this object's own address fields (sinAddr kept signed).
        let hostEnt: HostEnt | 0 = 0;                   // set only on the gethostbyname path, read only there
        if (!isDottedQuad(host)) {
            hostEnt = gethostbyname(host);
            if (hostEnt === 0) {
                return 0;
            }
        }
        this.sinFamily = AF_INET;
        if (!isDottedQuad(host)) {
            // Copies h_addr_list[0] into sinAddr. Assumption: the hostent shape comes from the WSOCK32 host stub.
            setItemSinAddr(this, (hostEnt as HostEnt).h_addr_list[0], int16((hostEnt as HostEnt).h_length));
        } else {
            this.sinAddr = inet_addr(host) | 0;
        }
        this.sinPort = int16(htons(port));
        return 1;
    }

    /**
     * Copies the family, port and address into addr; its sinZero stays as it is.
     *
     * Helper (not an original function). It stands for the first 8 bytes of a memcpy of the item's fields to a
     * SOCKADDR_IN, done field by field.
     */
    copyAddressTo(addr: SockAddrIn): void {
        addr.sinFamily = this.sinFamily & 0xffff;
        addr.sinPort = this.sinPort & 0xffff;
        addr.sinAddr = this.sinAddr >>> 0;
    }

    /**
     * Returns a new SockAddrIn holding this address.
     *
     * Its trailing 8 bytes (never written) are zero here.
     *
     * Helper (not an original function). The original uses the item's fields as a SOCKADDR_IN in place.
     */
    getSockAddr(): SockAddrIn {
        const addr = new SockAddrIn();
        addr.sinFamily = this.sinFamily;
        addr.sinPort = this.sinPort & 0xffff;
        addr.sinAddr = this.sinAddr >>> 0;
        return addr;
    }
}
