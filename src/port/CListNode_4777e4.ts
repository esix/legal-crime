// CListNode_4777e4 — vtable 0x4777e4, base CListNode.
// <imports>
import { sub_417560, sub_4175a0 } from "./_stubs.js";
import { CListNode } from "./classes.ts";
// </imports>

// vtable 0x4777e4
export class CListNode_4777e4 extends CListNode {
    destroy(..._args: any[]): any { return sub_417560(); }   // not ported (dead code)

    getExtra(..._args: any[]): any { return sub_4175a0(); }   // not ported (dead code)

    vt8(...args: any[]): any { return (this as any).getExtra(...args); }   // call sites not yet resolved
}
