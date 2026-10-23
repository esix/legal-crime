// CGameInput_Text — vtable 0x4764ec, base CGameInput_File.
// <imports>
import { deadCode } from "../runtime/mem.js";
import { CGameInput_File } from "./classes.ts";
// </imports>

// vtable 0x4764ec
export class CGameInput_Text extends CGameInput_File {
    readString(..._args: any[]) { return deadCode('sub_404ef3'); }   // not ported (dead code)

    setMaxStringLength(..._args: any[]) { return deadCode('sub_404f40'); }   // not ported (dead code)
}
