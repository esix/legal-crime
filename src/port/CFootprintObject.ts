// A static map object with a footprint (base CStaticObject). All of its methods are dead code in the
// game and are not ported.
// Original: vtable 0x475c48.
// <imports>
import { deadCode } from "../runtime/mem.js";
import { CStaticObject } from "./classes.ts";
// </imports>

export class CFootprintObject extends CStaticObject {
    getKind(..._args: any[]) { return deadCode('sub_403340'); }   // not ported (dead code)

    getPlacementKind(..._args: any[]) { return deadCode('sub_403350'); }   // not ported (dead code)

    onAddedToWorld(..._args: any[]) { return deadCode('sub_402ef3'); }   // not ported (dead code)

    onTimerEvent(..._args: any[]) { return deadCode('sub_402f61'); }   // not ported (dead code)

    getFootprintSize(..._args: any[]) { return deadCode('sub_403360'); }   // not ported (dead code)

    getSpriteId(..._args: any[]) { return deadCode('sub_403370'); }   // not ported (dead code)

    setOwner(..._args: any[]) { return deadCode('sub_403380'); }   // not ported (dead code)

    recomputeResourceStock(..._args: any[]) { return deadCode('sub_403067'); }   // not ported (dead code)

    takeResourceFromNearby(..._args: any[]) { return deadCode('sub_403290'); }   // not ported (dead code)

    addLinkedObject(..._args: any[]) { return deadCode('sub_4033a0'); }   // not ported (dead code)

    removeLinkedObject(..._args: any[]) { return deadCode('sub_4033d0'); }   // not ported (dead code)

    getFirstLinkedObject(..._args: any[]) { return deadCode('sub_4033f0'); }   // not ported (dead code)

    takeResource(..._args: any[]) { return deadCode('sub_403130'); }   // not ported (dead code)

    consumeResource(..._args: any[]) { return deadCode('sub_4030f0'); }   // not ported (dead code)

    getFootprintRect(..._args: any[]) { return deadCode('sub_403410'); }   // not ported (dead code)

}
