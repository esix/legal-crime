// CFootprintObject — vtable 0x475c48, base CStaticObject.
// <imports>
import { sub_402ef3, sub_402f61, sub_403067, sub_4030f0, sub_403130, sub_403290, sub_403340, sub_403350, sub_403360, sub_403370, sub_403380, sub_4033a0, sub_4033d0, sub_4033f0, sub_403410 } from "./_stubs.js";
import { CStaticObject } from "./classes.ts";
// </imports>

// vtable 0x475c48
export class CFootprintObject extends CStaticObject {
    getKind(..._args: any[]): any { return sub_403340(); }   // not ported (dead code)

    getPlacementKind(..._args: any[]): any { return sub_403350(); }   // not ported (dead code)

    onAddedToWorld(..._args: any[]): any { return sub_402ef3(); }   // not ported (dead code)

    onTimerEvent(..._args: any[]): any { return sub_402f61(); }   // not ported (dead code)

    getFootprintSize(..._args: any[]): any { return sub_403360(); }   // not ported (dead code)

    getSpriteId(..._args: any[]): any { return sub_403370(); }   // not ported (dead code)

    setOwner(..._args: any[]): any { return sub_403380(); }   // not ported (dead code)

    recomputeResourceStock(..._args: any[]): any { return sub_403067(); }   // not ported (dead code)

    takeResourceFromNearby(..._args: any[]): any { return sub_403290(); }   // not ported (dead code)

    addLinkedObject(..._args: any[]): any { return sub_4033a0(); }   // not ported (dead code)

    removeLinkedObject(..._args: any[]): any { return sub_4033d0(); }   // not ported (dead code)

    getFirstLinkedObject(..._args: any[]): any { return sub_4033f0(); }   // not ported (dead code)

    takeResource(..._args: any[]): any { return sub_403130(); }   // not ported (dead code)

    consumeResource(..._args: any[]): any { return sub_4030f0(); }   // not ported (dead code)

    getFootprintRect(..._args: any[]): any { return sub_403410(); }   // not ported (dead code)

    vt170(...args: any[]): any { return (this as any).recomputeResourceStock(...args); }   // call sites not yet resolved

    vt174(...args: any[]): any { return (this as any).takeResourceFromNearby(...args); }   // call sites not yet resolved

    vt17c(...args: any[]): any { return (this as any).removeLinkedObject(...args); }   // call sites not yet resolved

    vt180(...args: any[]): any { return (this as any).getFirstLinkedObject(...args); }   // call sites not yet resolved

    vt184(...args: any[]): any { return (this as any).takeResource(...args); }   // call sites not yet resolved

    vt188(...args: any[]): any { return (this as any).consumeResource(...args); }   // call sites not yet resolved

    vt18c(...args: any[]): any { return (this as any).getFootprintRect(...args); }   // call sites not yet resolved
}
