// MIDI stream player. Not used by the game; every method is dead code.
// Original: vtable 0x48db1c.
// <imports>
import { initLayout } from "../runtime/layouts.js";
import { deadCode } from "../runtime/mem.js";
// </imports>

// vtable 0x48db1c
export class CMidiStream {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    destroy(..._args: any[]) { return deadCode('sub_446ea0'); }   // not ported (dead code)

    stop(..._args: any[]) { return deadCode('sub_446887'); }   // not ported (dead code)

    play(..._args: any[]) { return deadCode('sub_4468c0'); }   // not ported (dead code)

    onDeviceCallback(..._args: any[]) { return deadCode('sub_446e54'); }   // not ported (dead code)

    vt8(...args: any[]): any { return (this as any).play(...args); }   // call sites not yet resolved

}
