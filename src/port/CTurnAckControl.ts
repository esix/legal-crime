// Control that acknowledges a turn sync phase for a player (extends CControl): carries the sender's player
// number (int16) and the sync phase (int8) that CTurnBeginControl began.
// Original: vtable 0x476218, size 0x14, factory id 4.
// <imports>
import { int16, int8 } from "../runtime/mem.ts";
import { CControl, setClass } from "./classes.ts";
import { FACTORY_ID } from "./ids.ts";
// </imports>
import type { CGameInput, CGameOutput, CWorld } from "./classes.ts";

export class CTurnAckControl extends CControl {
    // The world is set before any method that reads it runs: by CWorld.issueCommand, or by the packet reader
    // (CGameInput_Packet.readCommand) right after the factory's default constructor.
    declare world: CWorld;
    senderPlayerNumber = 0;   // +0x10 int16
    syncPhase = 0;            // +0x12 int8

    // Original: sub_404700 at 0x404700
    /**
     * Default constructor (CTurnAckControl).
     *
     * Used by the control factory (id 4).
     */
    initTurnAckControlDefault(): this {
        this.initFactoryObject();
        setClass(this, CControl);                // the CControl constructor, inlined
        setClass(this, CTurnAckControl);
        this.senderPlayerNumber = 0;
        this.syncPhase = 0;
        return this;
    }

    // Original: sub_404728 at 0x404728
    /** Constructor (CTurnAckControl). */
    initTurnAckControl(playerNum: number, phase: number): this {
        this.initFactoryObject();
        setClass(this, CControl);                // the CControl constructor, inlined
        setClass(this, CTurnAckControl);
        this.senderPlayerNumber = int16(playerNum);
        this.syncPhase = int8(phase);
        return this;
    }

    // Original: sub_404680 at 0x404680
    /** The original returns only a byte. */
    getFactoryId() {
        return FACTORY_ID.TURN_ACK;
    }

    // Original: sub_404687 at 0x404687
    /**
     * Execute.
     *
     * The event code is never read.
     */
    onTimerEvent(eventCode: number) {
        // The original pushes syncPhase as a dword (reading 2 bytes past the 0x14-byte object); the callee reads
        // only the low byte. It never reads the player number.
        this.world.acknowledgeSyncPhase(this.senderPlayerNumber, this.syncPhase);
        return 1;
    }

    // Original: sub_4046a5 at 0x4046a5
    /** Serializes the control: sender player number (int16), sync phase (int8). */
    writeToStream(stream: CGameOutput) {
        stream.writeInt16(this.senderPlayerNumber);
        // the original pushes a dword here (reading 2 bytes past the object end); writeInt8 reads only the low byte
        stream.writeInt8(this.syncPhase);
    }

    // Original: sub_4046d1 at 0x4046d1
    /** Deserializes the control (see writeToStream). */
    readFromStream(stream: CGameInput) {
        this.senderPlayerNumber = stream.readInt16();
        this.syncPhase = stream.readInt8();
    }
}

