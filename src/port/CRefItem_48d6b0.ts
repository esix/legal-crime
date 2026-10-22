// CRefItem_48d6b0 — vtable 0x48d6b0, size 0x1c (docs/specs/structs/Network.md §CRefItem_48d6b0;
// _layouts.json "CRefItem_48d6b0"). Base CRefItem (0x477800). A host address item: word +0x8 = sin_family,
// word +0xa = sin_port, dword +0xc = sin_addr (flat fields per _layouts.json), dword +0x18.
// Allocated in sub_4401e1, sub_4402e0, sub_440c90.
// <imports>
import { csbyte, fieldPtr, i16 } from "../runtime/mem.js";
import { Ordinal_WSOCK32_10, Ordinal_WSOCK32_52, Ordinal_WSOCK32_9 } from "../runtime/win32.js";
import { CRefItem, setClass } from "./classes.ts";
import { crtOperatorDelete, memmove } from "./crt.js";
// </imports>

// vtable 0x48d6b0
export class CRefItem_48d6b0 extends CRefItem {
    // Original: sub_442110 at 0x442110
    // Deleting dtor (vtable 0x48d6b0 slot +0). __thiscall (ecx = this), 1 stack slot (ret 4): s0 = flags.
    destroy(flags: any): any {
        setClass(this, CRefItem_48d6b0);
        this.destructRefItem();
        if ((flags & 0x1) !== 0) {
          crtOperatorDelete(this);
        }
      return this;
    }

    // Original: sub_43e580 at 0x43e580
    // Ctor. __thiscall (ecx = this), no stack slots (plain ret).
    /** Constructor (CRefItem_48d6b0). */
    initRefItem48d6b0(): any {
      this.initRefItem(0);
      setClass(this, CRefItem_48d6b0);
      this.unknown18 = 0;
      return this;
    }

    // Original: sub_43e5a1 at 0x43e5a1
    // __thiscall (ecx = this), 2 stack slots (ret 8): s0 = char* host (dotted digits or a host name), s1 = port.
    // Fills family/addr/port. Returns 0 if gethostbyname fails, else 1.
    /** Fills the socket address from a dotted IP or host name and port; 0 if lookup fails. */
    resolveAddress(host: any, port: any): any {
      // edi is loaded only by the gethostbyname path (0x43e5be); it is read only at 0x43e600, which is reached only when
      // the same byte [ebx] is again not a digit, i.e. after that path ran (_abi.json: edi not a parameter).
      let hostEnt: any = 0;
      let ch0: any = csbyte(host, 0);
      if (ch0 < 0x30 || ch0 > 0x39) {
        hostEnt = Ordinal_WSOCK32_52(host);
        if (hostEnt === 0) {
          return 0;
        }
      }
      this.sinFamily = 2;
      ch0 = csbyte(host, 0);
      if (ch0 < 0x30 || ch0 > 0x39) {
        // (h_addr_list[0]); lea ecx, [esi+0xc]; push ecx; call sub_469380 (memmove); add esp, 0xc; jmp 0x43e5e8
        // Destination is &this->sinAddr (+0xc) (a scalar int32 field) and source a host byte buffer: deserialized by the
        // sub_469380 struct<->bytes rule. UNVERIFIED: the hostent shape comes from the WSOCK32
        // host stub (same form as sub_440c90 @0x440dd3).
        memmove(fieldPtr(this, 0xc), hostEnt.field_0xc[0], i16(hostEnt.field_0xa));
      } else {
        this.sinAddr = Ordinal_WSOCK32_10(host) | 0;
      }
      this.sinPort = (Ordinal_WSOCK32_9(port) << 16) >> 16;
      return 1;
    }
}
