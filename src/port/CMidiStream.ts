// CMidiStream — vtable 0x48db1c.
// <imports>
import { sub_446887, sub_4468c0, sub_446e54, sub_446ea0 } from "./_stubs.js";
// </imports>

// vtable 0x48db1c
export class CMidiStream {
    [key: string]: any;   // fields are not declared yet
    destroy(..._args: any[]): any { return sub_446ea0(); }   // not ported (dead code)

    stop(..._args: any[]): any { return sub_446887(); }   // not ported (dead code)

    play(..._args: any[]): any { return sub_4468c0(); }   // not ported (dead code)

    onDeviceCallback(..._args: any[]): any { return sub_446e54(); }   // not ported (dead code)

    vt0(...args: any[]): any { return (this as any).destroy(...args); }   // call sites not yet resolved

    vt4(...args: any[]): any { return (this as any).stop(...args); }   // call sites not yet resolved

    vt8(...args: any[]): any { return (this as any).play(...args); }   // call sites not yet resolved

    vtc(...args: any[]): any { return (this as any).onDeviceCallback(...args); }   // call sites not yet resolved
}
