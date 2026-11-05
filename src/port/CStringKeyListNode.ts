// List node keyed by a string (extends CListNode); its own methods are dead code in the original.
// Original: vtable 0x4777e4.
// <imports>
import { deadCode } from "../runtime/mem.ts";
import { CListNode } from "./classes.ts";
// </imports>

export class CStringKeyListNode extends CListNode {
    unknown18 = 0;   // nothing uses it

    destroy(..._args: unknown[]) { return deadCode('CStringKeyListNode.destroy'); }   // Original: sub_417560 (dead code, not ported)

}
