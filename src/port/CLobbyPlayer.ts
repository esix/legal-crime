// One player in the network lobby list, filled from a player-info packet. Base CRefItem (tag 0). nameText and
// infoText are fixed char buffers (char[0x14] and char[0xf]).
// Original: vtable 0x48e4c4, size 0x88.
// <imports>
import { G } from "../runtime/globals.ts";
import { CRefItem, setClass } from "./classes.ts";
import { cString, crtOperatorDelete } from "./crt.ts";
import { TEXT_GROUP } from "./textGroups.ts";
import type { CDatagram } from "./classes.ts";
// </imports>

// vtable 0x48e4c4
export class CLobbyPlayer extends CRefItem {
    declare nameText: string;
    declare infoText: string;
    declare playerKey: number;   // the lobby's key for the player: matches later LOBBY_PLAYER records to this entry
    declare sequence: number;    // the sequence number of the record that created the entry (never read)
    declare presentMark: number;
    declare isValid: number;
    // Original: sub_45fce0 at 0x45fce0
    // Deleting destructor.
    destroy(flags: number) {
            setClass(this, CLobbyPlayer);
            this.destructRefItem();
            if ((flags & 1) !== 0) {
                crtOperatorDelete(this);
            }
        return this;
    }

    // Original: sub_45f9d0 at 0x45f9d0
    // Takes ownership of the packet (deleted here). Sets the default name from the string table, then decodes the
    // player-info record (LOBBY_PLAYER) into the fields. Returns this.
    /** Constructor (CLobbyPlayer). */
    initLobbyPlayer(packet: CDatagram): this {
        this.initRefItem(0);                                 // CRefItem tag 0
        setClass(this, CLobbyPlayer);
        this.presentMark = 1;
        const defaultName = G.stringTable.getString(TEXT_GROUP.LOBBY_PLAYER, 0);   // "Error"
        this.nameText = cString(defaultName);
        // Original bug: the original copies len-0x1e bytes into infoText (char[0xf]) without a bound, so a long record
        // overwrites the following fields.
        const info = packet.readLobbyPlayer();
        this.isValid = info !== null ? 1 : 0;
        if (info !== null) {
            this.sequence = info.sequence;
            this.playerKey = info.playerKey;
            this.nameText = info.name;
            this.infoText = info.text;
        }
        if ((packet as CDatagram | 0) !== 0) {
            packet.destroy(1);
        }
        return this;
    }

    // Original: sub_436db0 at 0x436db0
    /** Returns the name. */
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
        return this.infoText;
    }

    // Original: sub_45fa40 at 0x45fa40
    // Decodes the packet; when it succeeds and its player key matches playerKey, refreshes the item (present mark, name,
    // info text), deletes the packet and returns 1. Otherwise returns 0 and the packet is not deleted.
    /** Refreshes a lobby player from a matching player-info packet and frees the packet. */
    updateFromPacket(packet: CDatagram) {
        const info = packet.readLobbyPlayer();
        if (info === null) {
            return 0;
        }
        if (this.playerKey !== info.playerKey) {
            return 0;
        }
        this.presentMark = 1;
        // Original bug: a name longer than 19 chars overflows nameText (char[0x14]) in the original.
        this.nameText = info.name;
        this.infoText = info.text;
        if ((packet as CDatagram | 0) !== 0) {
            packet.destroy(1);
        }
        return 1;
    }
}

