// CDSoundStream — vtable 0x49f26c.
// <imports>
import { sub_468670, sub_468716, sub_4688e0, sub_468d90 } from "./_stubs.js";
// </imports>

// vtable 0x49f26c
export class CDSoundStream {
    [key: string]: any;   // fields are not declared yet
    onTimerTick(..._args: any[]): any { return sub_4688e0(); }   // not ported (dead code)

    destroy(..._args: any[]): any { return sub_468d90(); }   // not ported (dead code)

    stop(..._args: any[]): any { return sub_468670(); }   // not ported (dead code)

    play(..._args: any[]): any { return sub_468716(); }   // not ported (dead code)

    vt0(...args: any[]): any { return (this as any).onTimerTick(...args); }   // call sites not yet resolved

    vt4(...args: any[]): any { return (this as any).destroy(...args); }   // call sites not yet resolved

    vt8(...args: any[]): any { return (this as any).stop(...args); }   // call sites not yet resolved

    vtc(...args: any[]): any { return (this as any).play(...args); }   // call sites not yet resolved
}
