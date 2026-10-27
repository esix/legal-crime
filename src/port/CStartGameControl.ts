// Network control message that starts the game: shows the welcome message at the local HQ. Factory id 3.
// Base CControl; no fields of its own.
// Original: vtable 0x4761ac, size 0x10.
// <imports>
import { CControl, setClass } from "./classes.ts";
import { FACTORY_ID } from "./ids.ts";
// </imports>
import type { CGameInput, CGameOutput, CWorld } from "./classes.ts";

// vtable 0x4761ac
export class CStartGameControl extends CControl {
    // The world is set before any method that reads it runs: by CWorld.issueCommand, or by the packet reader
    // (CGameInput_Packet.readCommand) right after the factory's default constructor.
    declare world: CWorld;
    // Original: sub_404622 at 0x404622
    // Factory type id.
    getFactoryId() {
      return FACTORY_ID.START_GAME;
    }

    // Original: sub_404630 at 0x404630
    // Execute. The event code is never read.
    onTimerEvent(eventCode: number) {
      this.world.showWelcomeMessageAtLocalHq();
      return 1;
    }

    // Original: sub_404650 at 0x404650
    // Write: empty.
    writeToStream(stream: CGameOutput) {
      return; // the original returns a stale value here
    }

    // Original: sub_404657 at 0x404657
    // Read: empty.
    readFromStream(stream: CGameInput) {
      return; // the original returns a stale value here
    }

    // Original: sub_404660 at 0x404660
    /** Constructor (CStartGameControl). */
    initStartGameControl(): this {
      this.initFactoryObject();                       // CFactoryObject ctor
      setClass(this, CControl);                // CControl, inlined
      setClass(this, CStartGameControl);
      return this;
    }
}

