// A second residential building variant (extends CResidentialBuilding): fixed income table, info panel with
// its sprite, no commands.
// Original: vtable 0x475a90, size 0x48.
// <imports>
import { ro_i32 } from "../runtime/image.js";
import { int16, ult } from "../runtime/mem.js";
import { clearGameHudButton } from "./app.js";
import { CMapObject, CResidentialBuilding, setClass } from "./classes.ts";
// </imports>
import type { CWorld } from "./classes.ts";

export class CResidentialBuilding2 extends CResidentialBuilding {
    // Original: sub_402740 at 0x402740
    // vtable slot +0x24.
    onAddedToWorld() {
      return CMapObject.prototype.onAddedToWorld.call(this);
    }

    // Original: sub_402782 at 0x402782
    // vtable slot +0x154; this is never read.
    computeIncomeForType(businessType: any) {
      // read-only table, stride 0x30
      return ro_i32((Math.imul(businessType, 0x30) + 0x4737c8) >>> 0);
    }

    // Original: sub_402795 at 0x402795
    // vtable slot +0x10; shiftHeld is never read.
    drawInfoPanel(surface: any, shiftHeld: any) {
      for (let i = 0; ult(i, 6); i = (i + 1) | 0) {
        clearGameHudButton(i);
      }
      const spriteId = this.getSpriteId();
      return surface.drawSprite(int16(spriteId), 0x113, 0x1e8, -1);
    }

    // Original: sub_4027d6 at 0x4027d6
    // vtable slot +0xbc; reads neither this nor its argument.
    issueCommand(commandId: any) {
      return; // the original returns no value
    }

    // Original: sub_402776 at 0x402776
    // vtable slot +0x2c; reads neither this nor its argument.
    onTimerEvent(eventCode: any) {
      return 1;
    }

    // Original: sub_402d70 at 0x402d70
    // vtable slot +0x158.
    getStructureKind() {
      return 2;
    }

    // Original: sub_402753 at 0x402753
    /** Constructor (CResidentialBuilding2). */
    initResidentialBuilding2(world: CWorld, packedPos: number, inhabitants: number): any {
      // CResidentialBuilding ctor
      this.initResidentialBuilding(world, packedPos, inhabitants);
      setClass(this, CResidentialBuilding2);
      return this;
    }
}

