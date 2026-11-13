// Network control message asking the world to add a joining player (base CControl). Only created from a received
// packet (objectFactory); nothing in the game issues it.
// Original: vtable 0x4762f0, size 0x18, factory id 6.
// <imports>
import { CControl, setClass } from "./classes.ts";
import { FACTORY_ID } from "./ids.ts";
// </imports>
import type { CGameInput, CGameOutput, CWorld } from "./classes.ts";

// vtable 0x4762f0
export class CJoinRequestControl extends CControl {
    // The world is set before any method that reads it runs: by CWorld.issueCommand, or by the packet reader
    // (CGameInput_Packet.readCommand) right after the factory's default constructor.
    declare world: CWorld;
    unused10 = 0;    // +0x10 int16, part of the wire format (written and read); nothing else sets or reads it
    sessionId = 0;   // +0x14

    // Original: sub_404890 at 0x404890
    /**
     * Default constructor (CJoinRequestControl).
     *
     * Used by the object factory (id 6).
     */
    initJoinRequestControlDefault(): this {
        this.initFactoryObject();
        setClass(this, CControl);                // the CControl constructor, inlined
        setClass(this, CJoinRequestControl);
        this.unused10 = 0;
        this.sessionId = 0;
        return this;
    }

    // Original: sub_404808 at 0x404808
    getFactoryId() {
        return FACTORY_ID.JOIN_REQUEST;
    }

    // Original: sub_404810 at 0x404810
    /**
     * Execute.
     *
     * The event code is never read.
     */
    onTimerEvent(eventCode: number) {
        this.world.addNetworkPlayer(this.sessionId);
        return 1;
    }

    // Original: sub_404830 at 0x404830
    /** Serializes the control: unused10 (int16), sessionId (int32). */
    writeToStream(stream: CGameOutput) {
        stream.writeInt16(this.unused10);
        stream.writeInt32(this.sessionId);
    }

    // Original: sub_404860 at 0x404860
    /** Deserializes the control (see writeToStream). */
    readFromStream(stream: CGameInput) {
        this.unused10 = stream.readInt16();
        this.sessionId = stream.readInt32();
    }

}

