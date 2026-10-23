// Network control that assigns the local player number for a session. Extends CControl. Factory id 7.
// Original: vtable 0x47635c, size 0x18.
// <imports>
import { ref } from "../runtime/mem.js";
import { CControl, setClass } from "./classes.ts";
// </imports>

// vtable 0x47635c
export class CAssignPlayerNumberControl extends CControl {
    // Original: sub_404927 at 0x404927
    getFactoryId() {
      return 7;
    }

    // Original: sub_404930 at 0x404930
    // Execute. The event code is not used.
    onTimerEvent(eventCode: any) {
      this.world.assignLocalPlayerNumber(this.sessionId, this.playerNumber);
      return 1;
    }

    // Original: sub_404950 at 0x404950
    // Serializes the control.
    writeToStream(stream: any) {
      stream.writeInt32(this.sessionId);
      return stream.writeInt16(this.playerNumber);
    }

    // Original: sub_404980 at 0x404980
    // Deserializes the control.
    readFromStream(stream: any) {
      stream.readInt32(ref(this, 'field_0x10'));
      return stream.readInt16(ref(this, 'field_0x14'));
    }

    // Original: sub_4049b0 at 0x4049b0
    // Default constructor used by the control factory.
    /** Default constructor (CAssignPlayerNumberControl). */
    initAssignPlayerNumberControlDefault(): any {
      this.initFactoryObject();
      setClass(this, CControl);
      setClass(this, CAssignPlayerNumberControl);
      this.sessionId = 0;
      this.playerNumber = 0;
      return this;
    }

    // Original: sub_4049e0 at 0x4049e0
    /** Constructor (CAssignPlayerNumberControl). */
    initAssignPlayerNumberControl(newSessionId: any, newPlayerNumber: any): any {
      this.initFactoryObject();
      setClass(this, CControl);
      setClass(this, CAssignPlayerNumberControl);
      this.sessionId = newSessionId | 0;
      this.playerNumber = (newPlayerNumber << 16) >> 16;
      return this;
    }
}

