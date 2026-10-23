// MIDI music player (base CMidiStream); all of its own methods are dead code in the original.
// Original: vtable 0x48e7b8.
// <imports>
import { deadCode } from "../runtime/mem.js";
import { CMidiStream } from "./classes.ts";
// </imports>

// vtable 0x48e7b8
export class CMidiMusic extends CMidiStream {
    destroy(..._args: any[]) { return deadCode('sub_460af0'); }   // not ported (dead code)

    stop(..._args: any[]) { return deadCode('sub_460780'); }   // not ported (dead code)

    play(..._args: any[]) { return deadCode('sub_460510'); }   // not ported (dead code)

    onDeviceCallback(..._args: any[]) { return deadCode('sub_4607c5'); }   // not ported (dead code)
}
