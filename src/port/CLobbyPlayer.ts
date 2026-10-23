// One player in the network lobby list, filled from a player-info packet. Base CRefItem (tag 0). nameText and
// infoText are fixed char buffers (char[0x14] and char[0xf]).
// Original: vtable 0x48e4c4, size 0x88.
// <imports>
import { G } from "../runtime/globals.js";
import { localRef, ref } from "../runtime/mem.js";
import { CRefItem, setClass } from "./classes.ts";
import { crtOperatorDelete, strcpy } from "./crt.js";
// </imports>

// vtable 0x48e4c4
export class CLobbyPlayer extends CRefItem {
    // Original: sub_45fce0 at 0x45fce0
    // Deleting destructor.
    destroy(flags: any) {
            setClass(this, CLobbyPlayer);
            this.destructRefItem();
            if ((flags & 1) !== 0) {
                crtOperatorDelete(this);
            }
        return this;
    }

    // Original: sub_45f9d0 at 0x45f9d0
    // Takes ownership of the packet (deleted here). Sets the default name from the string table, then decodes the
    // player-info record (type 0x3e) into the fields. Returns this.
    /** Constructor (CLobbyPlayer). */
    initLobbyPlayer(packet: any): any {
        this.initRefItem(0);                                 // CRefItem tag 0
        setClass(this, CLobbyPlayer);
        this.presentMark = 1;
        // string table group 2, index 0
        const defaultName = G.data_4a0cc0.getString(2, 0);
        // UNVERIFIED: the original can overflow nameText (char[0x14]) here; no length check.
        const nameBuf = this.nameText;
        strcpy(nameBuf, defaultName);
        // UNVERIFIED: the decoder copies len-0x1e bytes into infoText without a bound; in the original a long record
        // overwrites the following fields and past the object, which the separate JS fields cannot reproduce.
        this.isValid = packet.readMsg3ePlayerInfo(ref(this, 'field_0x6c'), ref(this, 'field_0x68'), nameBuf, this.infoText) | 0;
        if (packet !== 0) {
            packet.destroy(1);
        }
        return this;
    }

    // Original: sub_436db0 at 0x436db0
    // Returns the embedded char array itself (a pointer to it in the original).
    /** Returns the embedded name string. */
    getName() {
        return this.nameText;
    }

    // Original: sub_45fd10 at 0x45fd10
    /** Returns the presence flag used by the mark-and-sweep list refresh. */
    isMarkedPresent() {
        return this.presentMark;
    }

    // Original: sub_45fd30 at 0x45fd30
    /** Clears the presence flag; returns this. */
    clearPresentMark() {
        this.presentMark = 0;
        return this;
    }

    // Original: sub_436d90 at 0x436d90
    /** Returns the secondary text field of a lobby player entry. */
    getInfoText() {
        return this.infoText;                              // the array itself stands for the char* of the original
    }

    // Original: sub_45fa40 at 0x45fa40
    // Decodes the packet; when it succeeds and its id matches infoValue, refreshes the item (present mark, name,
    // info text), deletes the packet and returns 1. Otherwise returns 0 and the packet is not deleted.
    /** Refreshes a lobby player from a matching player-info packet and frees the packet. */
    updateFromPacket(packet: any) {
        const unusedOut = localRef(0);                          // written by the decoder, never read here
        const playerId = localRef(0);
        const nameBuf = new Int8Array(0x50);                 // 0x50-byte stack char buffer
        const infoBuf = new Int8Array(0xc);                  // 0xc-byte stack char buffer
        const ok = packet.readMsg3ePlayerInfo(unusedOut, playerId, nameBuf, infoBuf);
        if (ok === 0) {
            return 0;
        }
        if (this.infoValue !== playerId.get()) {
            return 0;
        }
        this.presentMark = 1;
        // UNVERIFIED: the original can overflow nameText (20 bytes) here — the source is a 0x50-byte buffer.
        strcpy(this.nameText, nameBuf);
        strcpy(this.infoText, infoBuf);
        if (packet !== 0) {
            packet.destroy(1);
        }
        return 1;
    }
}

