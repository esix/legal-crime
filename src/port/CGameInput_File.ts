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
    endRead(..._args: unknown[]) { return deadCode('sub_404da7'); }   // not ported (dead code)

    beginRead(..._args: unknown[]) { return deadCode('sub_404d01'); }   // not ported (dead code)

    readInt16(..._args: unknown[]) { return deadCode('sub_404e23'); }   // not ported (dead code)

    readInt32(..._args: unknown[]) { return deadCode('sub_404e53'); }   // not ported (dead code)

    readInt8(..._args: unknown[]) { return deadCode('sub_404df5'); }   // not ported (dead code)

}
