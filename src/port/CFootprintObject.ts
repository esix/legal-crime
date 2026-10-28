// A static map object with a footprint (base CStaticObject). All of its methods are dead code in the
// game and are not ported.
// Original: vtable 0x475c48.
// <imports>
import { deadCode } from "../runtime/mem.ts";
import { CStaticObject } from "./classes.ts";
import type { CObList } from "./classes.ts";
// </imports>

export class CFootprintObject extends CStaticObject {
    declare footprintList: CObList;
    // Only zeroed by the layout: the class is dead code, so nothing names these.
    declare unused58: number;
    declare unused70: number;
    declare unused74: number;

    getKind(..._args: unknown[]) { return deadCode('sub_403340'); }   // not ported (dead code)

    getPlacementKind(..._args: unknown[]) { return deadCode('sub_403350'); }   // not ported (dead code)

    onAddedToWorld(..._args: unknown[]) { return deadCode('sub_402ef3'); }   // not ported (dead code)

    onTimerEvent(..._args: unknown[]) { return deadCode('sub_402f61'); }   // not ported (dead code)

    getFootprintSize(..._args: unknown[]) { return deadCode('sub_403360'); }   // not ported (dead code)

    getSpriteId(..._args: unknown[]) { return deadCode('sub_403370'); }   // not ported (dead code)

    setOwner(..._args: unknown[]) { return deadCode('sub_403380'); }   // not ported (dead code)

    getFirstLinkedObject(..._args: unknown[]) { return deadCode('sub_4033f0'); }   // not ported (dead code)

}
