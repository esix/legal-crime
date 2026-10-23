// Text-mode game input stream (dead code in the shipped game). Base CGameInput_File.
// Original: vtable 0x4764ec.
// <imports>
import { deadCode } from "../runtime/mem.js";
import { CGameInput_File } from "./classes.ts";
// </imports>

// vtable 0x4764ec
export class CGameInput_Text extends CGameInput_File {
    readString(..._args: any[]) { return deadCode('sub_404ef3'); }   // not ported (dead code)

    setMaxStringLength(..._args: any[]) { return deadCode('sub_404f40'); }   // not ported (dead code)
}
