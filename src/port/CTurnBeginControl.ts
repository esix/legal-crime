// Network control that starts the next turn sync phase (the number CTurnAckControl acknowledges); extends CControl.
// Factory id 5.
// Original: vtable 0x476284, size 0x14.
// <imports>
import { int8 } from "../runtime/mem.ts";
import { CControl, setClass } from "./classes.ts";
import { FACTORY_ID } from "./ids.ts";
import { randomBelow } from "./random.ts";
// </imports>
import type { CGameInput, CGameOutput, CWorld } from "./classes.ts";

// vtable 0x476284
export class CTurnBeginControl extends CControl {
    // The world is set before any method that reads it runs: by CWorld.issueCommand, or by the packet reader
    // (CGameInput_Packet.readCommand) right after the factory's default constructor.
    declare world: CWorld;
    syncPhase = 0;   // +0x10 int8, the sync phase to begin (int8)

    // Original: sub_4047c0 at 0x4047c0
    /**
     * Default constructor (CTurnBeginControl).
     *
     * Used by the control factory.
     */
    initTurnBeginControlDefault(): this {
        this.initFactoryObject();
        setClass(this, CControl);                // the CControl constructor, inlined
        setClass(this, CTurnBeginControl);
        this.syncPhase = 0;
        return this;
    }

    // Original: sub_4047e2 at 0x4047e2
    /** Constructor (CTurnBeginControl). */
    initTurnBeginControl(turn: number): this {
        this.initFactoryObject();
        setClass(this, CControl);                // the CControl constructor, inlined
        setClass(this, CTurnBeginControl);
        this.syncPhase = int8(turn);
        return this;
    }

    // Original: sub_404756 at 0x404756
    getFactoryId() {
        return FACTORY_ID.TURN_BEGIN;
    }

    // Original: sub_404760 at 0x404760
    /**
     * Execute.
     *
     * The event code is not used.
     */
    onTimerEvent(eventCode: number) {
        // Draws a random number and discards the result. Keep it: every peer executes this control, so the draw
        // keeps the peers' random number generators in step with the original's.
        randomBelow(0x7fff);
        this.world.beginLockstepTurn(this.syncPhase);
        return 1;
    }

    // Original: sub_404788 at 0x404788
    /** Serializes the control: the sync phase (int8). */
    writeToStream(stream: CGameOutput) {
        stream.writeInt8(this.syncPhase);
    }

    // Original: sub_4047a3 at 0x4047a3
    /** Deserializes the control (see writeToStream). */
    readFromStream(stream: CGameInput) {
        this.syncPhase = stream.readInt8();
    }
}

