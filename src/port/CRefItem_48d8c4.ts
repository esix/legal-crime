// CRefItem_48d8c4 — vtable 0x48d8c4, size 0x64 (docs/specs/structs/Network.md §CRefItem_48d8c4;
// _layouts.json "CRefItem_48d8c4"). Base CRefItem (0x477800). Built from a text CPacket (sub_444aa0: new 0x64 ->
// sub_444860). Also holds the shared accessors sub_419080 / sub_4190e0 (Network.md open question 6: most of their
// call sites are on objects the tracker did not type).
//
// Layout note: _layouts.json makes +0x24 one char[0x3c] block (+0x24..+0x5f), but the original also accesses the
// dwords +0x58 (sub_444860, sub_4448c0, sub_444d50, sub_444d70) and +0x5c (sub_444860) inside that range. Those
// dword accesses are ported as rd32/wr32 on infoText (+0x24) at offsets 0x34 / 0x38, so they alias the bytes
// exactly as in the original. UNVERIFIED: spec gap reported (the string at +0x24 is copied with a length taken
// from the packet, so its real capacity is not determinable from sub_443271).
// <imports>
import { rd32, ref, wr32 } from "../runtime/mem.js";
import { CRefItem, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
import { isPacketForPlayer } from "./free_4427a0.js";
import { parsePlayerInfoMessage } from "./free_4431c0.js";
// </imports>

// vtable 0x48d8c4
export class CRefItem_48d8c4 extends CRefItem {
    // Original: sub_444d20 at 0x444d20
    // Deleting dtor (vtable 0x48d8c4 slot +0). __thiscall (ecx = this), 1 stack slot (ret 4): s0 = flags.
    destroy(flags: any): any {
        setClass(this, CRefItem_48d8c4);
        this.destructRefItem();
        if ((flags & 0x1) !== 0) {
          crtOperatorDelete(this);
        }
      return this;
    }

    // Original: sub_444860 at 0x444860
    // Ctor. __thiscall (ecx = this), 1 stack slot (ret 4): s0 = CPacket (esi), parsed by sub_443271 and then deleted.
    /** Constructor (CRefItem_48d8c4). */
    initRefItem48d8c4(packet: any): any {
      this.initRefItem(0);
      setClass(this, CRefItem_48d8c4);
      wr32(this.infoText, 0x34, 1);                    // inside the +0x24 block, see header
      wr32(this.infoText, 0x38, 0);                    // inside the +0x24 block, see header
      // last pushed = s0
      parsePlayerInfoMessage(packet, ref(this, 'field_0x8'), ref(this, 'field_0xa'), this.playerName, ref(this, 'field_0x20'),
        this.infoText, ref(this, 'field_0x60'));
      if (packet !== 0) {
        packet.destroy(1);
      }
      return this;
    }

    // Original: sub_419080 at 0x419080
    // Shared accessor. __thiscall (ecx = this), no stack slots (plain ret). Returns the int16 at +0x8 in ax.
    /** Returns the player id word at +0x8. */
    getPlayerId(): any {
      // mov ax, word [eax+0x8]. Only ax is loaded; the upper 16 bits of eax are the high half of the object
      // pointer. UNVERIFIED: not modelled (_abi.json says returns eax; the call sites seen compare ax or push eax to
      // callees that read a word).
      return this.playerId;
    }

    // Original: sub_4190e0 at 0x4190e0
    // Shared accessor. __thiscall (ecx = this), no stack slots (plain ret). Returns the int16 at +0xa in ax.
    /** Returns the ready flag word at +0xa. */
    getReadyFlag(): any {
      // mov ax, word [eax+0xa]. Only ax is loaded; the upper 16 bits of eax are the high half of the object
      // pointer. UNVERIFIED: not modelled; every caller uses ax only (_abi.json caller_use "ax").
      return this.readyFlag;
    }

    // Original: sub_4448c0 at 0x4448c0
    // __thiscall (ecx = this), 1 stack slot (ret 4): s0 = CPacket (esi). If the packet's number field matches the word
    // at +0x8 (sub_442c32), sets +0x58 = 1, re-parses the packet into the fields, deletes it and returns 1; else 0.
    /** If the packet is for this player, marks it present, re-parses its fields and deletes the packet. */
    updateFromPacket(packet: any): any {
      // push dword [ebx+0x8] (dword push of the int16 field; sub_442c32 reads the low word, decision X1;
      // _layouts.json 0x8:i32-arg16). 0x4448cd..0x4448cf: mov ecx, esi; call sub_442c32
      const matches = isPacketForPlayer(packet, this.playerId);
      if (matches === 0) {
        return 0;
      }
      const ecx1 = 0x1;
      wr32(this.infoText, 0x34, ecx1);                 // inside the +0x24 block, see header
      // last pushed = s0
      parsePlayerInfoMessage(packet, ref(this, 'field_0x8'), ref(this, 'field_0xa'), this.playerName, ref(this, 'field_0x20'),
        this.infoText, ref(this, 'field_0x60'));
      if (packet !== 0) {
        packet.destroy(1);
      }
      return 1;
    }

    // Original: sub_444d50 at 0x444d50
    // __thiscall (ecx = this), no stack slots (plain ret). Returns the dword at +0x58.
    /** Returns the presence flag at +0x58 (set when refreshed by a packet). */
    isPresent(): any {
      return rd32(this.infoText, 0x34);                // inside the +0x24 block, see header
    }

    // Original: sub_444d70 at 0x444d70
    // __thiscall (ecx = this), no stack slots (plain ret). Clears the dword at +0x58.
    /** Clears the presence flag at +0x58. */
    clearPresent(): any {
      wr32(this.infoText, 0x34, 0);                    // inside the +0x24 block, see header
      return this;
    }
}

