// Network control confirming that a player has joined: when it names the local player and session, the world
// marks the local player as joined. Extends CAssignPlayerNumberControl, no fields of its own. Factory id 0x13.
// Original: vtable 0x485964, size 0x18.
// <imports>
import { uint16 } from "../runtime/mem.ts";
import { CAssignPlayerNumberControl, setClass } from "./classes.ts";
// </imports>
import type { CWorld } from "./classes.ts";

// vtable 0x485964
export class CJoinConfirmedControl extends CAssignPlayerNumberControl {
    // Original: sub_404a10 at 0x404a10
    getFactoryId() {
      return 0x13;
    }

    // Original: sub_404a17 at 0x404a17
    // Execute. The event code is not used.
    onTimerEvent(eventCode: number) {
      const localPlayer = (this.world as CWorld).getLocalPlayerNumber();
      if (uint16(localPlayer) === uint16(this.playerNumber)) {
        const localSession = (this.world as CWorld).getLocalSessionId();
        if ((localSession | 0) === (this.sessionId | 0)) {
          (this.world as CWorld).markLocalPlayerJoined();
        }
      }
      return 1;
    }

    // Original: sub_4302a0 at 0x4302a0
    // Default constructor used by the control factory.
    /** Default constructor (CJoinConfirmedControl). */
    initJoinConfirmedControlDefault(): this {
      this.initAssignPlayerNumberControlDefault();
      setClass(this, CJoinConfirmedControl);
      return this;
    }

    // Original: sub_43c340 at 0x43c340
    // Both arguments are forwarded unchanged to the base constructor.
    /** Constructor (CJoinConfirmedControl). */
    initJoinConfirmedControl(newSessionId: number, newPlayerNumber: number): this {
      this.initAssignPlayerNumberControl(newSessionId, newPlayerNumber);
      setClass(this, CJoinConfirmedControl);
      return this;
    }
}

