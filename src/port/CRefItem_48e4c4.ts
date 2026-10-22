// CRefItem_48e4c4 — vtable 0x48e4c4, size 0x88, base CRefItem.
// CRefItem tag 0. Fields: nameText (+0x8) = char[0x14] (Int8Array), infoText (+0x59) =
// char[0xf] (Int8Array), infoValue (+0x68) / playerId (+0x6c) = int32 (filled by sub_43f643), presentMark (+0x70) = flag (init 1),
// isValid (+0x74) = sub_43f643 result.
// <imports>
import { G } from "../runtime/globals.js";
import { ref } from "../runtime/mem.js";
import { CRefItem, setClass } from "./classes.ts";
import { crtOperatorDelete, strcpy } from "./crt.js";
// </imports>

// vtable 0x48e4c4
export class CRefItem_48e4c4 extends CRefItem {
    // Original: sub_45fce0 at 0x45fce0
    // Deleting dtor (vtable 0x48e4c4 slot +0). __thiscall (ecx = this), 1 stack slot (ret 0x4): s0 = flags.
    destroy(flags: any): any {
            setClass(this, CRefItem_48e4c4);
            this.destructRefItem();
            if ((flags & 0x1) !== 0) {
                crtOperatorDelete(this);
            }
        return this;
    }

    // Original: sub_45f9d0 at 0x45f9d0
    // Ctor. __thiscall (ecx = this), 1 stack slot (ret 0x4): s0 = CBuffer256 packet (deleted here).
    // +0x70 = 1; strcpy(string table group 2 index 0) → +0x8; then sub_43f643 (record type 0x3e) fills +0x6c, +0x68,
    // +0x8, +0x59 and its result goes to +0x74. Returns this.
    /** Constructor (CRefItem_48e4c4). */
    initRefItem48e4c4(packet: any): any {
        this.initRefItem(0);                                 // CRefItem tag 0
        setClass(this, CRefItem_48e4c4);
        this.presentMark = 0x1;
        // string table group 2, index 0
        const defaultName = G.data_4a0cc0.getString(0x2, 0);
        // add esp, 8 @0x45fa32
        // UNVERIFIED (X8): original can overflow nameText (+0x8) (char[0x14]) here; no length check.
        const nameBuf = this.nameText;
        strcpy(nameBuf, defaultName);
        // UNVERIFIED (Network.md open question 8): sub_43f643 copies len-0x1e bytes to +0x59 without a bound; a long
        // record overwrites +0x68..+0x74 and past the object in the original, which the separate JS fields cannot reproduce.
        this.isValid = packet.readMsg3ePlayerInfo(ref(this, 'field_0x6c'), ref(this, 'field_0x68'), nameBuf, this.infoText) | 0;
        if (packet !== 0) {
            packet.destroy(0x1);
        }
        return this;
    }

    // Original: sub_436db0 at 0x436db0
    // Getter. __thiscall (ecx = this), plain ret. Returns &this+0x8 (the embedded char array itself, §12b).
    // Shared accessor (Network.md open question 6): proven on CRefItem_48e4c4 at 0x45fb50/0x45fb58; the call sites
    // 0x4356a5 and 0x45e5f1 use the result as a char*.
    /** Returns the embedded name string at +0x8. */
    getName(): any {
        return this.nameText;
    }

    // Original: sub_45fd10 at 0x45fd10
    // Getter. __thiscall (ecx = this), plain ret. Returns the dword at +0x70.
    /** Returns the presence flag at +0x70 used by the mark-and-sweep list refresh. */
    isMarkedPresent(): any {
        return this.presentMark;
    }

    // Original: sub_45fd30 at 0x45fd30
    // __thiscall (ecx = this), plain ret. Clears the dword at +0x70. Returns this (eax = [ebp-0x4] at 0x45fd37).
    /** Clears the presence flag at +0x70; returns this. */
    clearPresentMark(): any {
        this.presentMark = 0;
        return this;
    }
}

