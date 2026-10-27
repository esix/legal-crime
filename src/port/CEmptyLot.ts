// An empty city lot, a CStaticObject with no fields of its own.
// Original: vtable 0x47cdb0, size 0x44.
// <imports>
import { int16, ult } from "../runtime/mem.ts";
import { clearGameHudButton } from "./app.ts";
import { CStaticObject, setClass } from "./classes.ts";
import { MAP_OBJECT_TAG_FREE_LOT } from "./gameData.ts";
import { HUD_PORTRAIT } from "./hudIds.ts";
import { KIND } from "./ids.ts";
// </imports>
import type { CTileSet, CWorld } from "./classes.ts";

// vtable 0x47cdb0
export class CEmptyLot extends CStaticObject {
    // Original: sub_409430 at 0x409430
    getKind() {
      return KIND.EMPTY_LOT;
    }

    // Original: sub_409450 at 0x409450
    // The "FRPL" tag.
    getSaveTag() {
      return MAP_OBJECT_TAG_FREE_LOT;
    }

    // Original: sub_409460 at 0x409460
    // shiftHeld is never read.
    drawInfoPanel(surface: CTileSet, shiftHeld: number) {
      let i = 0;
      do {
        clearGameHudButton(i);
        i = (i + 1) | 0;
      } while (ult(i, 6));
      // CEmptyLotSprite overrides getSpriteId.
      const spriteId = this.getSpriteId();
      // the drawSprite result is returned
      return surface.drawSprite(int16(spriteId), HUD_PORTRAIT.X, HUD_PORTRAIT.Y, -1);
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
    initEmptyLot(world: CWorld, packedPos: number): this {
      // CStaticObject ctor
      this.initStaticObject(world, packedPos);
      setClass(this, CEmptyLot);
      return this;
    }

    // Original: sub_430280 at 0x430280
    // Deserialisation constructor.
    /** Default constructor (CEmptyLot). */
    initEmptyLotDefault(): this {
      this.initStaticObjectDefault();                       // CStaticObject default ctor
      setClass(this, CEmptyLot);
      return this;
    }
}

