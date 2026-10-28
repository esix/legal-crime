// Text-mode game input stream (dead code in the shipped game). Base CGameInput_File.
// Original: vtable 0x4764ec.
// <imports>
import { deadCode } from "../runtime/mem.ts";
import { CGameInput_File } from "./classes.ts";
// </imports>

// vtable 0x4764ec
export class CGameInput_Text extends CGameInput_File {
    declare maxStringLen: number;
    readString(..._args: unknown[]) { return deadCode('CGameInput_Text.readString'); }   // Original: sub_404ef3 (dead code, not ported)

}
