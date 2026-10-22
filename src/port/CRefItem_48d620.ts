// CRefItem_48d620 — vtable 0x48d620, size 0x11c (docs/specs/structs/Network.md §CRefItem_48d620;
// _layouts.json "CRefItem_48d620"). Base CRefItem (0x477800). Built from a received CBuffer256 by sub_43e332
// (new 0x11c @0x43e3fc -> sub_43dee0). Also holds the shared accessors sub_426a70 / sub_436e40 / sub_436e60 /
// sub_436e80 / sub_436ee0 / sub_436f00 (Network.md "Owner refinements"; open question 6: some of their call sites
// are on objects the tracker did not type).
// <imports>
import { fieldPtr, i16, ref } from "../runtime/mem.js";
import { Ordinal_WSOCK32_10, Ordinal_WSOCK32_52, Ordinal_WSOCK32_9 } from "../runtime/win32.js";
import { CRefItem, setClass } from "./classes.ts";
import { crtOperatorDelete, memmove } from "./crt.js";
// </imports>

// vtable 0x48d620
export class CRefItem_48d620 extends CRefItem {
    // Original: sub_43e510 at 0x43e510
    // Deleting dtor (vtable 0x48d620 slot +0). __thiscall (ecx = this), 1 stack slot (ret 4): s0 = flags.
    destroy(flags: any): any {
        setClass(this, CRefItem_48d620);
        this.destructRefItem();
        if ((flags & 0x1) !== 0) {
          crtOperatorDelete(this);
        }
      return this;
    }

    // Original: sub_43dee0 at 0x43dee0
    // Ctor. __thiscall (ecx = this), 1 stack slot (ret 4): s0 = received CBuffer256 (esi). Parses the record into the
    // fields (sub_43fc66), resolves the host string at +0x108 into the SOCKADDR_IN at +0xf8, deletes the buffer.
    /** Constructor (CRefItem_48d620). */
    initRefItem48d620(packet: any): any {
      this.initRefItem(0);
      setClass(this, CRefItem_48d620);
      // &+0x108, &+0xc, &+0x8 (last pushed = s0). 0x43df38: mov [ebp-4], ecx (ecx = &+0x108).
      const readOk = packet.readMsg7aGameRecord(ref(this, 'field_0x8'), ref(this, 'field_0xc'), this.hostName,
        ref(this, 'field_0x118'), this.gameTitle, this.hostPlayerName, ref(this, 'field_0x22'), ref(this, 'field_0x24'),
        this.hostLocation, ref(this, 'field_0x62'), this.versionText, this.description, this.comment);
      this.isValid = readOk | 0;
      // edi is loaded only by the gethostbyname path (0x43df5d); it is read only at 0x43dfd6, which is reached only when
      // the same byte +0x108 is again not a digit, i.e. after that path ran.
      let hostEnt: any = 0;
      const firstChar = this.hostName[0];
      if (firstChar < 0x30 || firstChar > 0x39) {
        hostEnt = Ordinal_WSOCK32_52(this.hostName);
        if (hostEnt === 0) {
          this.isValid = 0;
          return this;
        }
      }
      this.address.field_0x0 = 2;
      const firstChar2 = this.hostName[0];
      if (firstChar2 < 0x30 || firstChar2 > 0x39) {
        // (h_addr_list[0]); lea ecx, [ebx+0xfc]; push ecx; call sub_469380 (memmove); add esp, 0xc; jmp 0x43dfa3
        // Destination is &sin_addr (struct field) and source a host byte buffer: deserialized by the sub_469380
        // struct<->bytes rule. UNVERIFIED: the hostent shape comes from the WSOCK32 host stub
        // (same form as sub_440c90 @0x440dd3).
        memmove(fieldPtr(this.address, 0x4), hostEnt.field_0xc[0], i16(hostEnt.field_0xa));
      } else {
        this.address.field_0x4 = Ordinal_WSOCK32_10(this.hostName) >>> 0;
      }
      // call 0x472c6e (WSOCK32 #9 htons). The dword push covers +0x118..+0x11b
      // htons reads only the low 16 bits (decision X1; _layouts.json 0x118:i32-arg16).
      this.address.field_0x2 = Ordinal_WSOCK32_9(this.port) & 0xffff;
      if (packet !== 0) {
        packet.destroy(1);
      }
      this.chosenFlag = 0;
      return this;
    }
}
