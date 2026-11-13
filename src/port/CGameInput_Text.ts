// Text-mode game input stream (dead code in the shipped game). Base CGameInput_File.
// Original: vtable 0x4764ec, size unknown (never instantiated; >= 0x36).
// <imports>
import { deadCode } from "../runtime/mem.ts";
import { CGameInput_File } from "./classes.ts";
// </imports>

// vtable 0x4764ec
export class CGameInput_Text extends CGameInput_File {
    maxStringLen = 0;   // +0x34 int16
    readString(..._args: unknown[]) { return deadCode("CGameInput_Text.readString"); }   // Original: sub_404ef3 (dead code, not ported)

}
