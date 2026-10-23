// Network control message asking the world to add a joining player (base CControl).
// Original: vtable 0x4762f0, size 0x18, factory id 6.
// <imports>
import { ref } from "../runtime/mem.js";
import { CControl, setClass } from "./classes.ts";
// </imports>

// vtable 0x4762f0
export class CJoinRequestControl extends CControl {
    // Original: sub_404808 at 0x404808
    getFactoryId() {
      return 6;
    }

    // Original: sub_404810 at 0x404810
    // Execute. The event code is never read.
    onTimerEvent(eventCode: any) {
      this.world.addNetworkPlayer(this.sessionId);
      return 1;
    }

    // Original: sub_404830 at 0x404830
    // Write.
    writeToStream(stream: any) {
      stream.writeInt16(this.unused10);
      return stream.writeInt32(this.sessionId);
    }

    // Original: sub_404860 at 0x404860
    // Read.
    readFromStream(stream: any) {
      stream.readInt16(ref(this, 'field_0x10'));
      return stream.readInt32(ref(this, 'field_0x14'));
    }

    // Original: sub_404890 at 0x404890
    // Default constructor, used by the object factory (id 6).
    /** Default constructor (CJoinRequestControl). */
    initJoinRequestControlDefault(): any {
      this.initFactoryObject();                       // CFactoryObject ctor
      setClass(this, CControl);
      setClass(this, CJoinRequestControl);
      this.unused10 = 0;
      this.sessionId = 0;
      return this;
    }

    // Original: sub_4048c0 at 0x4048c0
    /** Constructor (CJoinRequestControl). */
    initJoinRequestControlSingle(session: any): any {
      this.initFactoryObject();                       // CFactoryObject ctor
      setClass(this, CControl);
      setClass(this, CJoinRequestControl);
      this.unused10 = 0;
      this.sessionId = session | 0;
      return this;
    }

    // Original: sub_4048f0 at 0x4048f0
    /** Constructor (CJoinRequestControl). */
    initJoinRequestControl(unusedWord: any, session: any): any {
      this.initFactoryObject();                       // CFactoryObject ctor
      setClass(this, CControl);
      setClass(this, CJoinRequestControl);
      this.unused10 = (unusedWord << 16) >> 16;
      this.sessionId = session | 0;
      return this;
    }
}

