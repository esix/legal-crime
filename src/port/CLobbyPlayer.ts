// CLobbyPlayer — vtable 0x48e4c4, size 0x88, base CRefItem.
// CRefItem tag 0. Fields: nameText (+0x8) = char[0x14] (Int8Array), infoText (+0x59) =
// char[0xf] (Int8Array), infoValue (+0x68) / playerId (+0x6c) = int32 (filled by sub_43f643), presentMark (+0x70) = flag (init 1),
// isValid (+0x74) = sub_43f643 result.
// <imports>
import { G } from "../runtime/globals.js";
import { localRef, ref } from "../runtime/mem.js";
import { CRefItem, setClass } from "./classes.ts";
import { crtOperatorDelete, strcpy } from "./crt.js";
// </imports>

// vtable 0x48e4c4
export class CLobbyPlayer extends CRefItem {
    // Original: sub_45fce0 at 0x45fce0
    // Deleting dtor (vtable 0x48e4c4 slot +0). __thiscall (ecx = this), 1 stack slot (ret 0x4): s0 = flags.
    destroy(flags: any) {
            setClass(this, CLobbyPlayer);
            this.destructRefItem();
            if ((flags & 1) !== 0) {
                crtOperatorDelete(this);
            }
        return this;
    }

    // Original: sub_45f9d0 at 0x45f9d0
    // Ctor. __thiscall (ecx = this), 1 stack slot (ret 0x4): s0 = CDatagram packet (deleted here).
    // +0x70 = 1; strcpy(string table group 2 index 0) → +0x8; then sub_43f643 (record type 0x3e) fills +0x6c, +0x68,
    // +0x8, +0x59 and its result goes to +0x74. Returns this.
    /** Constructor (CLobbyPlayer). */
    initLobbyPlayer(packet: any): any {
        this.initRefItem(0);                                 // CRefItem tag 0
        setClass(this, CLobbyPlayer);
        this.presentMark = 1;
        // string table group 2, index 0
        const defaultName = G.data_4a0cc0.getString(2, 0);
        // add esp, 8 @0x45fa32
        // UNVERIFIED (X8): original can overflow nameText (+0x8) (char[0x14]) here; no length check.
        const nameBuf = this.nameText;
        strcpy(nameBuf, defaultName);
        // UNVERIFIED (Network.md open question 8): sub_43f643 copies len-0x1e bytes to +0x59 without a bound; a long
        // record overwrites +0x68..+0x74 and past the object in the original, which the separate JS fields cannot reproduce.
        this.isValid = packet.readMsg3ePlayerInfo(ref(this, 'field_0x6c'), ref(this, 'field_0x68'), nameBuf, this.infoText) | 0;
        if (packet !== 0) {
            packet.destroy(1);
        }
        return this;
    }

    // Original: sub_436db0 at 0x436db0
    // Getter. __thiscall (ecx = this), plain ret. Returns &this+0x8 (the embedded char array itself, §12b).
    // Shared accessor (Network.md open question 6): proven on CLobbyPlayer at 0x45fb50/0x45fb58; the call sites
    // 0x4356a5 and 0x45e5f1 use the result as a char*.
    /** Returns the embedded name string at +0x8. */
    getName() {
        return this.nameText;
    }

    // Original: sub_45fd10 at 0x45fd10
    // Getter. __thiscall (ecx = this), plain ret. Returns the dword at +0x70.
    /** Returns the presence flag at +0x70 used by the mark-and-sweep list refresh. */
    isMarkedPresent() {
        return this.presentMark;
    }

    // Original: sub_45fd30 at 0x45fd30
    // __thiscall (ecx = this), plain ret. Clears the dword at +0x70. Returns this (eax = [ebp-0x4] at 0x45fd37).
    /** Clears the presence flag at +0x70; returns this. */
    clearPresentMark() {
        this.presentMark = 0;
        return this;
    }

    // Original: sub_436d90 at 0x436d90
    // Returns this+0x59 (start of the embedded char array field_0x59; CLobbyPlayer at 0x43569d, where the same
    // ecx is then passed to its +8 getter sub_436db0).
    /** Returns the secondary text field (+0x59) of a lobby player entry. */
    getInfoText() {
        return this.infoText;                              // pointer to the char[] = the array itself, §12b
    }

    // Original: sub_45fa40 at 0x45fa40
    // __thiscall, ret 4: ecx = CLobbyPlayer, s0 = message object (ecx of sub_43f643; deleted on match).
    // Decodes s0 with sub_43f643; when it succeeds and its id matches +0x68, refreshes the item
    // (+0x70 = 1, name +0x8, text +0x59), deletes s0 and returns 1. Otherwise returns 0 (s0 not deleted).
    /** Refreshes a lobby player from a matching player-info packet and frees the packet. */
    updateFromPacket(packet: any) {
        const unusedOut = localRef(0);                          // [ebp-0x8] dword (written by sub_43f643, never read here)
        const playerId = localRef(0);                          // [ebp-0x4] dword
        const nameBuf = new Int8Array(0x50);                 // [ebp-0x64..ebp-0x15]: 0x50-byte stack char buffer (sub esp, 0x64 frame)
        const infoBuf = new Int8Array(0xc);                  // [ebp-0x14..ebp-0x9]: 0xc-byte stack char buffer
        const ok = packet.readMsg3ePlayerInfo(unusedOut, playerId, nameBuf, infoBuf);
        if (ok === 0) {
            return 0;
        }
        if (this.infoValue !== playerId.get()) {
            return 0;
        }
        this.presentMark = 1;
        // UNVERIFIED: original can overflow field_0x8 (20 bytes, Network.md:1873) here — the source is a 0x50-byte buffer (X8).
        strcpy(this.nameText, nameBuf);
        strcpy(this.infoText, infoBuf);
        if (packet !== 0) {
            packet.destroy(1);
        }
        // two strcpy calls
        return 1;
    }
}

