// CGameSetupPlayer — vtable 0x48d8c4, size 0x64 (docs/specs/structs/Network.md §CGameSetupPlayer;
// _layouts.json "CGameSetupPlayer"). Base CRefItem (0x477800). Built from a text CPacket (sub_444aa0: new 0x64 ->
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
// </imports>

// vtable 0x48d8c4
export class CGameSetupPlayer extends CRefItem {
    // Original: sub_444d20 at 0x444d20
    // Deleting dtor (vtable 0x48d8c4 slot +0). __thiscall (ecx = this), 1 stack slot (ret 4): s0 = flags.
    destroy(flags: any) {
        setClass(this, CGameSetupPlayer);
        this.destructRefItem();
        if ((flags & 1) !== 0) {
          crtOperatorDelete(this);
        }
      return this;
    }

    // Original: sub_444860 at 0x444860
    // Ctor. __thiscall (ecx = this), 1 stack slot (ret 4): s0 = CPacket (esi), parsed by sub_443271 and then deleted.
    /** Constructor (CGameSetupPlayer). */
    initGameSetupPlayer(packet: any): any {
      this.initRefItem(0);
      setClass(this, CGameSetupPlayer);
      wr32(this.infoText, 0x34, 1);                    // inside the +0x24 block, see header
      wr32(this.infoText, 0x38, 0);                    // inside the +0x24 block, see header
      // last pushed = s0
      packet.readPlayerInfoMessage(ref(this, 'field_0x8'), ref(this, 'field_0xa'), this.playerName, ref(this, 'field_0x20'),
        this.infoText, ref(this, 'field_0x60'));
      if (packet !== 0) {
        packet.destroy(1);
      }
      return this;
    }

    // Original: sub_419080 at 0x419080
    // Shared accessor. __thiscall (ecx = this), no stack slots (plain ret). Returns the int16 at +0x8 in ax.
    /** Returns the player id word at +0x8. */
    getPlayerId() {
      // mov ax, word [eax+0x8]. Only ax is loaded; the upper 16 bits of eax are the high half of the object
      // pointer. UNVERIFIED: not modelled (_abi.json says returns eax; the call sites seen compare ax or push eax to
      // callees that read a word).
      return this.playerId;
    }

    // Original: sub_4190e0 at 0x4190e0
    // Shared accessor. __thiscall (ecx = this), no stack slots (plain ret). Returns the int16 at +0xa in ax.
    /** Returns the ready flag word at +0xa. */
    getReadyFlag() {
      // mov ax, word [eax+0xa]. Only ax is loaded; the upper 16 bits of eax are the high half of the object
      // pointer. UNVERIFIED: not modelled; every caller uses ax only (_abi.json caller_use "ax").
      return this.readyFlag;
    }

    // Original: sub_4448c0 at 0x4448c0
    // __thiscall (ecx = this), 1 stack slot (ret 4): s0 = CPacket (esi). If the packet's number field matches the word
    // at +0x8 (sub_442c32), sets +0x58 = 1, re-parses the packet into the fields, deletes it and returns 1; else 0.
    /** If the packet is for this player, marks it present, re-parses its fields and deletes the packet. */
    updateFromPacket(packet: any) {
      // push dword [ebx+0x8] (dword push of the int16 field; sub_442c32 reads the low word, decision X1;
      // _layouts.json 0x8:i32-arg16). 0x4448cd..0x4448cf: mov ecx, esi; call sub_442c32
      const matches = packet.isForPlayer(this.playerId);
      if (matches === 0) {
        return 0;
      }
      const ecx1 = 1;
      wr32(this.infoText, 0x34, ecx1);                 // inside the +0x24 block, see header
      // last pushed = s0
      packet.readPlayerInfoMessage(ref(this, 'field_0x8'), ref(this, 'field_0xa'), this.playerName, ref(this, 'field_0x20'),
        this.infoText, ref(this, 'field_0x60'));
      if (packet !== 0) {
        packet.destroy(1);
      }
      return 1;
    }

    // Original: sub_444d50 at 0x444d50
    // __thiscall (ecx = this), no stack slots (plain ret). Returns the dword at +0x58.
    /** Returns the presence flag at +0x58 (set when refreshed by a packet). */
    isPresent() {
      return rd32(this.infoText, 0x34);                // inside the +0x24 block, see header
    }

    // Original: sub_444d70 at 0x444d70
    // __thiscall (ecx = this), no stack slots (plain ret). Clears the dword at +0x58.
    /** Clears the presence flag at +0x58. */
    clearPresent() {
      wr32(this.infoText, 0x34, 0);                    // inside the +0x24 block, see header
      return this;
    }

    // Original: sub_408e40 at 0x408e40
    // __thiscall getter on the object returned by sub_41ad91 (sub_408c71 0x408c91).
    /** Returns the dword at +0x60 of a network player slot. */
    getStatus() {
        return this.infoValue60;
    }

    // Original: sub_408e60 at 0x408e60
    // __thiscall; returns the sign bit of the dword at +0x60.
    /** Returns the sign bit of a network player slot's +0x60 dword. */
    isStatusNegative() {
        return this.infoValue60 >>> 31;
    }

    // Original: sub_4190a0 at 0x4190a0
    // __thiscall, plain ret. Returns this + 0xc (callers use it as char*: `cmp byte [eax],0` @0x41829a/0x425552;
    // CGameSetupPlayer +0xc is char[20], Network.md:1406).
    /** Returns the name string of a network player list entry. */
    getPlayerName() {
        return this.playerName;
    }

    // Original: sub_4190c0 at 0x4190c0
    // __thiscall, plain ret. Returns this + 0x24 (callers use it as char*: `cmp byte [eax],0` @0x4183c4/0x4256ac;
    // CGameSetupPlayer +0x24 is char[60], Network.md:1408).
    /** Returns the 60-char info string of a network player list entry. */
    getInfoText() {
        return this.infoText;
    }

    // Original: sub_426990 at 0x426990
    // __thiscall (ecx = list item returned by sub_444a70, e.g. 0x424d09 in sub_424c51), plain ret.
    // Returns the dword at +0x5c.
    /** Returns the selected flag of a network player list entry. */
    isSelected() {
        // The items are CGameSetupPlayer: every caller (0x424d20, 0x424d3d, 0x425505, 0x425fae, 0x42604c) takes ecx from
        // sub_444a70 on a CLobbyPlayerList, whose only item constructor is sub_444aa0 (new 0x64 @0x444aff -> sub_444860).
        // _layouts.json makes +0x24 one char[0x3c] block covering +0x5c, so (as in CGameSetupPlayer.js, whose ctor stores
        // dword +0x5c = 0 @0x444880 as wr32(field_0x24, 0x38, 0)) the dword is read from that block at offset 0x38.
        return rd32(this.infoText, 0x38);
    }

    // Original: sub_426a10 at 0x426a10
    // __thiscall (ecx = list item, same objects as sub_426990), 1 stack slot (ret 4): s0 = new value of +0x5c.
    /** Sets the selected flag of a network player list entry and returns it. */
    setSelected(selected: any) {
        // Dword +0x5c of CGameSetupPlayer = offset 0x38 of the char[0x3c] block field_0x24 (same representation as
        // sub_444860 @0x444880 and sub_426990; callers 0x425e0f, 0x425fbd, 0x426057 are on the same list items).
        wr32(this.infoText, 0x38, selected);
        return selected;
    }
}

