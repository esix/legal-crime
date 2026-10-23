// List node keyed by a string (extends CListNode); its own methods are dead code in the original.
// Original: vtable 0x4777e4.
// <imports>
import { deadCode } from "../runtime/mem.js";
import { CListNode } from "./classes.ts";
// </imports>

export class CStringKeyListNode extends CListNode {
    destroy(..._args: any[]) { return deadCode('sub_417560'); }   // not ported (dead code)

    getExtra(..._args: any[]) { return deadCode('sub_4175a0'); }   // not ported (dead code)

    vt8(...args: any[]): any { return (this as any).getExtra(...args); }   // call sites not yet resolved
}
