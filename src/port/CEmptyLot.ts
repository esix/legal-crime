// An empty city lot, a CStaticObject with no fields of its own.
// Original: vtable 0x47cdb0, size 0x44.
// <imports>
import { ro_u32 } from "../runtime/image.js";
import { int16, ult } from "../runtime/mem.js";
import { clearGameHudButton } from "./app.js";
import { CStaticObject, setClass } from "./classes.ts";
// </imports>
import type { CWorld } from "./classes.ts";

// vtable 0x47cdb0
export class CEmptyLot extends CStaticObject {
    // Original: sub_409430 at 0x409430
    getKind() {
      return 3;
    }

    // Original: sub_409440 at 0x409440
    // Returns the image address of the read-only string "Empty space".
    getDescription() {
      return 0x476ae4;
    }

    // Original: sub_409450 at 0x409450
    // 0x476ae0 is a read-only pointer in the image, so it is an image read.
    getSaveTag() {
      return ro_u32(0x476ae0);
    }

    // Original: sub_409460 at 0x409460
    // shiftHeld is never read.
    drawInfoPanel(surface: any, shiftHeld: any) {
      let i = 0;
      do {
        clearGameHudButton(i);
        i = (i + 1) | 0;
      } while (ult(i, 6));
      // CEmptyLotSprite overrides getSpriteId.
      const spriteId = this.getSpriteId();
      // the drawSprite result is returned
      return surface.drawSprite(int16(spriteId), 0x113, 0x1e8, -1);
    }

    // Original: sub_420a70 at 0x420a70
    getFootprintSize() {
      return 1;
    }

    // Original: sub_420a80 at 0x420a80
    // Sprite index.
    getSpriteId() {
      return 0xc1f;
    }

    // Original: sub_420940 at 0x420940
    /** Constructor (CEmptyLot). */
    initEmptyLot(world: CWorld, packedPos: number): any {
      // CStaticObject ctor
      this.initStaticObject(world, packedPos);
      setClass(this, CEmptyLot);
      return this;
    }

    // Original: sub_430280 at 0x430280
    // Deserialisation constructor.
    /** Default constructor (CEmptyLot). */
    initEmptyLotDefault(): any {
      this.initStaticObjectDefault();                       // CStaticObject default ctor
      setClass(this, CEmptyLot);
      return this;
    }
}

