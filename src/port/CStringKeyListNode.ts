// CStringKeyListNode — vtable 0x4777e4, base CListNode.
// <imports>
import { deadCode } from "../runtime/mem.js";
import { CListNode } from "./classes.ts";
// </imports>

// vtable 0x4777e4
export class CStringKeyListNode extends CListNode {
    destroy(..._args: any[]) { return deadCode('sub_417560'); }   // not ported (dead code)

    getExtra(..._args: any[]) { return deadCode('sub_4175a0'); }   // not ported (dead code)

    vt8(...args: any[]): any { return (this as any).getExtra(...args); }   // call sites not yet resolved
}
