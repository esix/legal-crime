// CMidiMusic — vtable 0x48e7b8, base CMidiStream.
// <imports>
import { sub_460510, sub_460780, sub_4607c5, sub_460af0 } from "./_stubs.js";
import { CMidiStream } from "./classes.ts";
// </imports>

// vtable 0x48e7b8
export class CMidiMusic extends CMidiStream {
    destroy(..._args: any[]): any { return sub_460af0(); }   // not ported (dead code)

    stop(..._args: any[]): any { return sub_460780(); }   // not ported (dead code)

    play(..._args: any[]): any { return sub_460510(); }   // not ported (dead code)

    onDeviceCallback(..._args: any[]): any { return sub_4607c5(); }   // not ported (dead code)
}
