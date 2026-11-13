// Network control that assigns the local player number for a session. Extends CControl. Factory id 7.
// Original: vtable 0x47635c, size 0x18.
// <imports>
import { int16 } from "../runtime/mem.ts";
import { CControl, setClass } from "./classes.ts";
import { FACTORY_ID } from "./ids.ts";
// </imports>
import type { CGameInput, CGameOutput, CWorld } from "./classes.ts";

// vtable 0x47635c
export class CAssignPlayerNumberControl extends CControl {
    // The world is set before any method that reads it runs: by CWorld.issueCommand, or by the packet reader
    // (CGameInput_Packet.readCommand) right after the factory's default constructor.
    declare world: CWorld;
    sessionId = 0;      // +0x10
    playerNumber = 0;   // +0x14 int16

    // Original: sub_4049b0 at 0x4049b0
    /**
     * Default constructor (CAssignPlayerNumberControl).
     *
     * Used by the control factory.
     */
    initAssignPlayerNumberControlDefault(): this {
        this.initFactoryObject();
        setClass(this, CControl);                // the CControl constructor, inlined
        setClass(this, CAssignPlayerNumberControl);
        this.sessionId = 0;
        this.playerNumber = 0;
        return this;
    }

    // Original: sub_4049e0 at 0x4049e0
    /** Constructor (CAssignPlayerNumberControl). */
    initAssignPlayerNumberControl(newSessionId: number, newPlayerNumber: number): this {
        this.initFactoryObject();
        setClass(this, CControl);                // the CControl constructor, inlined
        setClass(this, CAssignPlayerNumberControl);
        this.sessionId = newSessionId | 0;
        this.playerNumber = int16(newPlayerNumber);
        return this;
    }

    // Original: sub_404927 at 0x404927
    getFactoryId(): number {
        return FACTORY_ID.ASSIGN_PLAYER_NUMBER;
    }

    // Original: sub_404930 at 0x404930
    /**
     * Execute.
     *
     * The event code is not used.
     */
    onTimerEvent(eventCode: number) {
        this.world.assignLocalPlayerNumber(this.sessionId, this.playerNumber);
        return 1;
    }

    // Original: sub_404950 at 0x404950
    /** Serializes the control. */
    writeToStream(stream: CGameOutput) {
        stream.writeInt32(this.sessionId);
        stream.writeInt16(this.playerNumber);
    }

    // Original: sub_404980 at 0x404980
    /** Deserializes the control. */
    readFromStream(stream: CGameInput) {
        this.sessionId = stream.readInt32();
        this.playerNumber = stream.readInt16();
    }
}

