// A static map object with a footprint (base CStaticObject). All of its methods are dead code in the
// game and are not ported.
// Original: vtable 0x475c48.
// <imports>
import { deadCode } from "../runtime/mem.ts";
import { CObList, CStaticObject } from "./classes.ts";
// </imports>

export class CFootprintObject extends CStaticObject {
    footprintList = new CObList();
    // Only zeroed by the layout: the class is dead code, so nothing names these.
    unused58 = 0;
    unused70 = 0;
    unused74 = 0;

    getKind(..._args: unknown[]) { return deadCode('CFootprintObject.getKind'); }   // Original: sub_403340 (dead code, not ported)

    getPlacementKind(..._args: unknown[]) { return deadCode('CFootprintObject.getPlacementKind'); }   // Original: sub_403350 (dead code, not ported)

    onAddedToWorld(..._args: unknown[]) { return deadCode('CFootprintObject.onAddedToWorld'); }   // Original: sub_402ef3 (dead code, not ported)

    onTimerEvent(..._args: unknown[]) { return deadCode('CFootprintObject.onTimerEvent'); }   // Original: sub_402f61 (dead code, not ported)

    getFootprintSize(..._args: unknown[]) { return deadCode('CFootprintObject.getFootprintSize'); }   // Original: sub_403360 (dead code, not ported)

    getSpriteId(..._args: unknown[]) { return deadCode('CFootprintObject.getSpriteId'); }   // Original: sub_403370 (dead code, not ported)

    setOwner(..._args: unknown[]) { return deadCode('CFootprintObject.setOwner'); }   // Original: sub_403380 (dead code, not ported)

    getFirstLinkedObject(..._args: unknown[]) { return deadCode('CFootprintObject.getFirstLinkedObject'); }   // Original: sub_4033f0 (dead code, not ported)

}
