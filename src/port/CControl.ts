// Base class of the network/episode controls (extends CFactoryObject); no fields of its own.
// Original: vtable 0x475ec4, size 0x10 (inferred: smallest descendants are 0x10).
// <imports>
import { CFactoryObject } from "./classes.ts";
// </imports>

export class CControl extends CFactoryObject {
    // Original: sub_403440 at 0x403440
    executesImmediately(): 0 | 1 {
        return 1;
    }

    // Original: sub_404ad0 at 0x404ad0
    /** Returns "Control". */
    getTypeName() {
        return "Control";
    }
}
