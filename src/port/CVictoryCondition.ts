// CVictoryCondition — vtable 0x491370, size 0x4 (docs/specs/structs/Network.md §CVictoryCondition; _layouts.json
// "CVictoryCondition"). Abstract root of the 15 victory condition episode goal/condition classes: vtable only.
// Slots +0x0 sub_4635c4, +0x4 sub_4635d0, +0x8 sub_4635e0. No dtor exists.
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
    // Vtable slot +0x0 (0x491370). ecx and s0 not read (Q1: takes ecx). 1 stack slot (ret 4).
    /** Episode end condition: returns 1 when this goal/condition is satisfied in the world. */
    isEpisodeEndMet(world: any) {
      return 0;
    }

    // Original: sub_4635d0 at 0x4635d0
    // Vtable slot +0x4 (0x491370). ecx and s0 not read (Q1: takes ecx). 1 stack slot (ret 4).
    /** Given the local player, nonzero selects SUCCESSTEXT, zero selects FAILURETEXT. */
    isVictoryFor(player: any) {
      return 0;
    }

    // Original: sub_4635e0 at 0x4635e0
    // Vtable slot +0x8 (0x491370 and every victory condition subclass). ecx not read (Q1: takes ecx). No stack slots (plain ret).
    /** Unused condition query; every implementation returns 0. */
    getConditionFlag() {
      return 0;
    }

    // Original: sub_4635b0 at 0x4635b0
    // Ctor. __thiscall (ecx = this), no stack slots (plain ret). Stores the vtable only; preserves ecx and edx
    // (the subclass ctors rely on edx, Network.md §CVictoryCondition notes).
    /** Constructor (CVictoryCondition). */
    initVictoryCondition(): any {
      setClass(this, CVictoryCondition);
      return this;                                       // left from 0x4635b7
    }



    vt8(...args: any[]): any { return (this as any).getConditionFlag(...args); }   // call sites not yet resolved
}
