// Game input read from a file; extends CGameInput. None of its methods are reachable,
// so they are left as dead-code stubs.
// Original: vtable 0x4764c4.
// <imports>
import { deadCode } from "../runtime/mem.ts";
import { CGameInput } from "./classes.ts";
// </imports>

// vtable 0x4764c4
export class CGameInput_File extends CGameInput {
    declare filePos: number;
    declare file: number;   // FILE*: never opened, stays 0 (the class is dead code)
    declare fileName: string;
    endRead(..._args: unknown[]) { return deadCode('CGameInput_File.endRead'); }   // Original: sub_404da7 (dead code, not ported)

    beginRead(..._args: unknown[]) { return deadCode('CGameInput_File.beginRead'); }   // Original: sub_404d01 (dead code, not ported)

    readInt16(..._args: unknown[]) { return deadCode('CGameInput_File.readInt16'); }   // Original: sub_404e23 (dead code, not ported)

    readInt32(..._args: unknown[]) { return deadCode('CGameInput_File.readInt32'); }   // Original: sub_404e53 (dead code, not ported)

    readInt8(..._args: unknown[]) { return deadCode('CGameInput_File.readInt8'); }   // Original: sub_404df5 (dead code, not ported)

}
