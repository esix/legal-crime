// A network host address (the fields of a sockaddr_in: family, port, IPv4 address); extends CRefItem.
// Original: vtable 0x48d6b0, size 0x1c.
// <imports>
import { csbyte, fieldPtr, int16 } from "../runtime/mem.ts";
import { Ordinal_WSOCK32_10, Ordinal_WSOCK32_52, Ordinal_WSOCK32_9 } from "../runtime/win32.ts";
import { CRefItem, setClass } from "./classes.ts";
import { crtOperatorDelete, memmove } from "./crt.ts";
// </imports>

// vtable 0x48d6b0
export class CNetAddress extends CRefItem {
    declare sinFamily: number;
    declare sinPort: number;
    declare sinAddr: number;
    declare isActive: number;   // set by a 0x65 reply (flag 1, compatible version); cleared before each keep-alive
    // Original: sub_442110 at 0x442110
    // Deleting destructor.
    destroy(flags: number) {
        setClass(this, CNetAddress);
        this.destructRefItem();
        if ((flags & 1) !== 0) {
          crtOperatorDelete(this);
        }
      return this;
    }

    // Original: sub_43e580 at 0x43e580
    /** Constructor (CNetAddress). */
    initNetAddress(): this {
      this.initRefItem(0);
      setClass(this, CNetAddress);
      this.isActive = 0;
      return this;
    }

    // Original: sub_43e5a1 at 0x43e5a1
    // host is a dotted IP or a host name. Fills family/addr/port. Returns 0 if gethostbyname fails, else 1.
    /** Fills the socket address from a dotted IP or host name and port; 0 if lookup fails. */
    resolveAddress(host: string, port: number) {
      // hostEnt is set only on the gethostbyname path and read only when the first character is again not a
      // digit, i.e. after that path ran.
      let hostEnt: any = 0;
      let ch0 = csbyte(host, 0);
      if (ch0 < 0x30 || ch0 > 0x39) {
        hostEnt = Ordinal_WSOCK32_52(host);
        if (hostEnt === 0) {
          return 0;
        }
      }
      this.sinFamily = 2;
      ch0 = csbyte(host, 0);
      if (ch0 < 0x30 || ch0 > 0x39) {
        // Copies h_addr_list[0] into sinAddr. UNVERIFIED: the hostent shape comes from the WSOCK32 host stub.
        memmove(fieldPtr(this, 0xc), hostEnt.h_addr_list[0], int16(hostEnt.h_length));
      } else {
        this.sinAddr = Ordinal_WSOCK32_10(host) | 0;
      }
      this.sinPort = (Ordinal_WSOCK32_9(port) << 16) >> 16;
      return 1;
    }
}
