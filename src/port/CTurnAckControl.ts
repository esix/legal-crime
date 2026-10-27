// Control that acknowledges a turn sync phase for a player (extends CControl): carries the sender's player
// number (int16) and the phase (int8).
// Original: vtable 0x476218, size 0x14, factory id 4.
// <imports>
import { CControl, setClass } from "./classes.ts";
import { FACTORY_ID } from "./ids.ts";
// </imports>
import type { CGameInput, CGameOutput, CWorld } from "./classes.ts";

export class CTurnAckControl extends CControl {
    // The world is set before any method that reads it runs: by CWorld.issueCommand, or by the packet reader
    // (CGameInput_Packet.readCommand) right after the factory's default constructor.
    declare world: CWorld;
    declare senderPlayerNumber: number;
    declare syncPhase: number;

    // Original: sub_404680 at 0x404680
    // vtable slot +0x50 (type id). The original returns only a byte.
    getFactoryId() {
      return FACTORY_ID.TURN_ACK;
    }

    // Original: sub_404687 at 0x404687
    // vtable slot +0x2c (Execute); eventCode is never read.
    onTimerEvent(eventCode: number) {
      // The original pushes syncPhase as a dword (reading 2 bytes past the 0x14-byte object); the callee reads
      // only the low byte. It never reads the player number.
      this.world.acknowledgeSyncPhase(this.senderPlayerNumber, this.syncPhase);
      return 1;
    }

    // Original: sub_4046a5 at 0x4046a5
    // vtable slot +0x4c (Write).
    writeToStream(stream: CGameOutput) {
      stream.writeInt16(this.senderPlayerNumber);
      // the original pushes a dword here (reading 2 bytes past the object end); writeInt8 reads only the low byte
      return stream.writeInt8(this.syncPhase);
    }

    // Original: sub_4046d1 at 0x4046d1
    // vtable slot +0x48 (Read).
    readFromStream(stream: CGameInput) {
      this.senderPlayerNumber = stream.readInt16();
      this.syncPhase = stream.readInt8();
    }

    // Original: sub_404700 at 0x404700
    // Default constructor used by the control factory (id 4).
    /** Default constructor (CTurnAckControl). */
    initTurnAckControlDefault(): this {
      this.initFactoryObject();                       // CFactoryObject ctor
      setClass(this, CControl);
      setClass(this, CTurnAckControl);
      this.senderPlayerNumber = 0;
      this.syncPhase = 0;
      return this;
    }

    // Original: sub_404728 at 0x404728
    /** Constructor (CTurnAckControl). */
    initTurnAckControl(playerNum: number, phase: number): this {
      this.initFactoryObject();                       // CFactoryObject ctor
      setClass(this, CControl);
      setClass(this, CTurnAckControl);
      this.senderPlayerNumber = (playerNum << 16) >> 16;
      this.syncPhase = (phase << 24) >> 24;
      return this;
    }
}

