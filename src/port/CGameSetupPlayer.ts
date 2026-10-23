// A player entry of the network lobby list, built from a text CPacket. Base CRefItem.
// Also holds accessors shared with other network player objects (getPlayerId, getReadyFlag, getStatus, ...).
//
// infoText is a char[0x3c] block, but the original also keeps two dwords inside it: the presence flag at byte 0x34
// and the selected flag at byte 0x38. They are read and written with rd32/wr32 on infoText, so they alias the
// string bytes exactly as in the original. UNVERIFIED: the string is copied with a length taken from the packet,
// so its real capacity is unknown.
// Original: vtable 0x48d8c4, size 0x64.
// <imports>
import { rd32, ref, wr32 } from "../runtime/mem.js";
import { CRefItem, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.js";
// </imports>

// vtable 0x48d8c4
export class CGameSetupPlayer extends CRefItem {
    // Original: sub_444d20 at 0x444d20
    // Deleting destructor (vtable slot +0).
    destroy(flags: any) {
        setClass(this, CGameSetupPlayer);
        this.destructRefItem();
        if ((flags & 1) !== 0) {
          crtOperatorDelete(this);
        }
      return this;
    }

    // Original: sub_444860 at 0x444860
    // Parses the packet into the fields, then deletes it.
    /** Constructor (CGameSetupPlayer). */
    initGameSetupPlayer(packet: any): any {
      this.initRefItem(0);
      setClass(this, CGameSetupPlayer);
      wr32(this.infoText, 0x34, 1);                    // presence flag, see header
      wr32(this.infoText, 0x38, 0);                    // selected flag, see header
      packet.readPlayerInfoMessage(ref(this, 'field_0x8'), ref(this, 'field_0xa'), this.playerName, ref(this, 'field_0x20'),
        this.infoText, ref(this, 'field_0x60'));
      if (packet !== 0) {
        packet.destroy(1);
      }
      return this;
    }

    // Original: sub_419080 at 0x419080
    // Shared accessor. Returns the int16 at +0x8.
    /** Returns the player id word at +0x8. */
    getPlayerId() {
      // The original loads only the low 16 bits of the return register; the upper half is left over from the
      // object pointer. UNVERIFIED: not modelled (the call sites seen use only the low word).
      return this.playerId;
    }

    // Original: sub_4190e0 at 0x4190e0
    // Shared accessor. Returns the int16 at +0xa.
    /** Returns the ready flag word at +0xa. */
    getReadyFlag() {
      // The original loads only the low 16 bits of the return register; the upper half is left over from the
      // object pointer. UNVERIFIED: not modelled; every caller uses the low word only.
      return this.readyFlag;
    }

    // Original: sub_4448c0 at 0x4448c0
    // If the packet's number field matches playerId, sets the presence flag, re-parses the packet into the fields,
    // deletes it and returns 1; else 0.
    /** If the packet is for this player, marks it present, re-parses its fields and deletes the packet. */
    updateFromPacket(packet: any) {
      // isForPlayer reads only the low word of the id
      const matches = packet.isForPlayer(this.playerId);
      if (matches === 0) {
        return 0;
      }
      const ecx1 = 1;
      wr32(this.infoText, 0x34, ecx1);                 // presence flag, see header
      packet.readPlayerInfoMessage(ref(this, 'field_0x8'), ref(this, 'field_0xa'), this.playerName, ref(this, 'field_0x20'),
        this.infoText, ref(this, 'field_0x60'));
      if (packet !== 0) {
        packet.destroy(1);
      }
      return 1;
    }

    // Original: sub_444d50 at 0x444d50
    /** Returns the presence flag at +0x58 (set when refreshed by a packet). */
    isPresent() {
      return rd32(this.infoText, 0x34);                // presence flag, see header
    }

    // Original: sub_444d70 at 0x444d70
    /** Clears the presence flag at +0x58. */
    clearPresent() {
      wr32(this.infoText, 0x34, 0);                    // presence flag, see header
      return this;
    }

    // Original: sub_408e40 at 0x408e40
    // Getter on a network player slot.
    /** Returns the dword at +0x60 of a network player slot. */
    getStatus() {
        return this.infoValue60;
    }

    // Original: sub_408e60 at 0x408e60
    /** Returns the sign bit of a network player slot's +0x60 dword. */
    isStatusNegative() {
        return this.infoValue60 >>> 31;
    }

    // Original: sub_4190a0 at 0x4190a0
    // Returns the char[20] name (callers test its first byte).
    /** Returns the name string of a network player list entry. */
    getPlayerName() {
        return this.playerName;
    }

    // Original: sub_4190c0 at 0x4190c0
    // Returns the char[60] info string (callers test its first byte).
    /** Returns the 60-char info string of a network player list entry. */
    getInfoText() {
        return this.infoText;
    }

    // Original: sub_426990 at 0x426990
    /** Returns the selected flag of a network player list entry. */
    isSelected() {
        // Every caller takes the item from a CLobbyPlayerList, whose items are always CGameSetupPlayer.
        // The selected flag lives inside infoText at byte 0x38, see header.
        return rd32(this.infoText, 0x38);
    }

    // Original: sub_426a10 at 0x426a10
    /** Sets the selected flag of a network player list entry and returns it. */
    setSelected(selected: any) {
        // The selected flag lives inside infoText at byte 0x38, see header.
        wr32(this.infoText, 0x38, selected);
        return selected;
    }
}

