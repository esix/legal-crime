// A player entry of the game setup roster (CGameSetupPlayerList: the player list of the new-game and join
// screens), built from a text CPacket. Base CRefItem.
// Also holds accessors shared with other network player objects (getPlayerId, getReadyFlag, getClientId, ...).
// clientId is the player's list-server client id; it is negative (the list communication's initial -1) for a game
// without a verified licence, which the screens show as "<name> (demo)".
//
// In the original infoText is a char[0x3c] block that also holds the presence flag (byte 0x34) and the selected flag
// (byte 0x38); here the flags are their own fields. Original bug: infoText is copied with a length taken from the
// packet, so a text of 0x34 chars or more overwrites the flags in the original.
// Original: vtable 0x48d8c4, size 0x64.
// <imports>
import { CRefItem, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.ts";
import type { CPacket } from "./classes.ts";
// </imports>

// The new-game and join screens draw a player's ping (ms) in green up to PING_GOOD_MS, yellow up to PING_FAIR_MS,
// else red.
export const PING_GOOD_MS = 1000;
export const PING_FAIR_MS = 1500;

// vtable 0x48d8c4
export class CGameSetupPlayer extends CRefItem {
    playerId = 0;        // +0x08 int16
    readyFlag = 0;       // +0x0a int16
    playerName = "";     // +0x0c int8[20]
    unusedValue20 = 0;   // +0x20 written from every player-info message (always 0), never read
    infoText = "";       // +0x24 int8[52]
    presentFlag: 0 | 1 = 0;   // +0x58
    selectedFlag = 0;    // +0x5c
    clientId = 0;        // +0x60
    // Original: sub_444860 at 0x444860
    /**
     * Constructor (CGameSetupPlayer).
     *
     * Parses the packet into the fields, then deletes it.
     */
    initGameSetupPlayer(packet: CPacket): this {
        this.initRefItem(0);
        setClass(this, CGameSetupPlayer);
        this.presentFlag = 1;
        this.selectedFlag = 0;
        this.applyPlayerInfo(packet.readPlayerInfoMessage());
        packet.destroy(1);
        return this;
    }

    // Original: sub_444d20 at 0x444d20
    /** Deleting destructor (CGameSetupPlayer): vtable slot +0. */
    destroy(flags: number) {
        setClass(this, CGameSetupPlayer);
        this.destructRefItem();
        if ((flags & 1) !== 0) {
            crtOperatorDelete(this);
        }
        return this;
    }

    // Original: sub_419080 at 0x419080
    /**
     * Returns the player id word at +0x8.
     *
     * Shared accessor. Returns the int16 at +0x8.
     */
    getPlayerId() {
        // The original loads only the low 16 bits of the return register; the upper half is left over from the
        // object pointer. Divergence: that stale half is not modelled; the original's callers use the low word only.
        return this.playerId;
    }

    // Original: sub_4190e0 at 0x4190e0
    /**
     * Returns the ready flag word at +0xa.
     *
     * Shared accessor. Returns the int16 at +0xa.
     */
    getReadyFlag() {
        // The original loads only the low 16 bits of the return register; the upper half is left over from the
        // object pointer. Divergence: that stale half is not modelled; the original's callers use the low word only.
        return this.readyFlag;
    }

    // Original: sub_4448c0 at 0x4448c0
    /**
     * If the packet is for this player, marks it present, re-parses its fields and deletes the packet.
     *
     * The match is the packet's number field against playerId. Returns 1 then, else 0.
     */
    updateFromPacket(packet: CPacket): 0 | 1 {
        // isForPlayer reads only the low word of the id
        const matches = packet.isForPlayer(this.playerId);
        if (!matches) {
            return 0;
        }
        this.presentFlag = 1;
        this.applyPlayerInfo(packet.readPlayerInfoMessage());
        packet.destroy(1);
        return 1;
    }

    // Original: sub_444d50 at 0x444d50
    /** Returns 1 if the presence flag at +0x58 is set (set when refreshed by a packet). */
    isPresent(): 0 | 1 {
        return this.presentFlag;
    }

    // Original: sub_444d70 at 0x444d70
    /** Clears the presence flag at +0x58. */
    clearPresent() {
        this.presentFlag = 0;
    }

    // Original: sub_408e40 at 0x408e40
    /**
     * Returns the player's list-server client id (+0x60).
     *
     * Getter on a network player slot (no caller).
     */
    getClientId() {
        return this.clientId;
    }

    // Original: sub_408e60 at 0x408e60
    /** Returns 1 for a demo player (a negative client id: the sign bit of +0x60), else 0. */
    isDemoPlayer() {
        return this.clientId >>> 31;
    }

    // Original: sub_4190a0 at 0x4190a0
    /** Returns the name of a network player list entry. */
    getPlayerName() {
        return this.playerName;
    }

    // Original: sub_4190c0 at 0x4190c0
    /** Returns the info text of a network player list entry. */
    getInfoText() {
        return this.infoText;
    }

    // Original: sub_426990 at 0x426990
    /** Returns the selected flag of a network player list entry. */
    isSelected() {
        // Every caller takes the item from a CGameSetupPlayerList, whose items are always CGameSetupPlayer.
        return this.selectedFlag;
    }

    // Original: sub_426a10 at 0x426a10
    /** Sets the selected flag of a network player list entry. */
    setSelected(selected: number) {
        this.selectedFlag = selected | 0;
    }

    /** Stores the fields a player-info message reached (a field it did not reach keeps its value). */
    private applyPlayerInfo(info: ReturnType<CPacket["readPlayerInfoMessage"]>) {
        this.playerId = info.playerSlot ?? this.playerId;
        this.readyFlag = info.readyFlag ?? this.readyFlag;
        this.playerName = info.playerName ?? this.playerName;
        this.unusedValue20 = info.unusedValue ?? this.unusedValue20;
        this.infoText = info.infoText ?? this.infoText;
        this.clientId = info.clientId ?? this.clientId;
    }
}

