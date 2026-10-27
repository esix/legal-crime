// Base class of the network/episode controls (extends CFactoryObject); no fields of its own.
// Original: vtable 0x475ec4.
// <imports>
import { CFactoryObject } from "./classes.ts";
// </imports>

export class CControl extends CFactoryObject {
    [key: string]: any;   // fields are not declared yet
    declare world: any;   // untyped here until then
    // Original: sub_403440 at 0x403440
    // vtable slot +0x64.
    executesImmediately() {
      return 1;
    }

    // Original: sub_404ad0 at 0x404ad0
    // vtable slot +0x18 (GetName): returns "Control".
    getTypeName() {
      return "Control";
    }
}
