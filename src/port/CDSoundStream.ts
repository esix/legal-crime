// DirectSound streaming buffer. None of its methods are reached in the port.
// Original: vtable 0x49f26c.
// <imports>
import { initLayout } from "../runtime/layouts.js";
import { deadCode } from "../runtime/mem.js";
// </imports>

// vtable 0x49f26c
export class CDSoundStream {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    onTimerTick(..._args: any[]) { return deadCode('sub_4688e0'); }   // not ported (dead code)

    destroy(..._args: any[]) { return deadCode('sub_468d90'); }   // not ported (dead code)

    stop(..._args: any[]) { return deadCode('sub_468670'); }   // not ported (dead code)

    play(..._args: any[]) { return deadCode('sub_468716'); }   // not ported (dead code)

    vt8(...args: any[]): any { return (this as any).stop(...args); }   // call sites not yet resolved

}
