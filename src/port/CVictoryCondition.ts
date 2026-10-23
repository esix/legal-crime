// Abstract base of the 15 episode goal/condition classes. No fields and no destructor.
// Original: vtable 0x491370, size 0x4.
// <imports>
import { initLayout } from "../runtime/layouts.js";
import { setClass } from "./classes.ts";
// </imports>

// vtable 0x491370
export class CVictoryCondition {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_4635c4 at 0x4635c4
    /** Episode end condition: returns 1 when this goal/condition is satisfied in the world. */
    isEpisodeEndMet(world: any) {
      return 0;
    }

    // Original: sub_4635d0 at 0x4635d0
    /** Given the local player, nonzero selects SUCCESSTEXT, zero selects FAILURETEXT. */
    isVictoryFor(player: any) {
      return 0;
    }

    // Original: sub_4635e0 at 0x4635e0
    // Shared by every victory condition subclass.
    /** Unused condition query; every implementation returns 0. */
    getConditionFlag() {
      return 0;
    }

    // Original: sub_4635b0 at 0x4635b0
    // Sets the class only.
    /** Constructor (CVictoryCondition). */
    initVictoryCondition(): any {
      setClass(this, CVictoryCondition);
      return this;
    }

    vt8(...args: any[]): any { return (this as any).getConditionFlag(...args); }   // call sites not yet resolved
}
