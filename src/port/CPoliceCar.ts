// A police car driving along the roads; it can blink on the minimap. Extends CMobileObject.
// mobileCellPos is packed: low 16 bits x, high 16 bits y. facing is 0..3.
// Original: vtable 0x48d928, size 0x44.
// <imports>
import { G } from "../runtime/globals.ts";
import { fieldPtr, highInt16, idiv32, int16 } from "../runtime/mem.ts";
import { CMobileObject, DIRECTION, setClass } from "./classes.ts";
import { getAppTicksPerSecond } from "./gameTime.ts";
import { KIND } from "./ids.ts";
import { TEXT_GROUP } from "./textGroups.ts";
import type { CCityBlock, CMapObject, CTileSet, CWorld } from "./classes.ts";
// </imports>

// getSpriteId: the sprite for facing 0..3 (a jump table in the original); other facings use the facing-1 sprite.
const FACING_SPRITES = [0xacd, 0xacc, 0xacf, 0xace];
const OTHER_FACING_SPRITE = 0xacc;

// vtable 0x48d928
export class CPoliceCar extends CMobileObject {
    declare isMinimapFlashing: number;
    declare facing: number;             // 0..3

    // Original: sub_445a10 at 0x445a10..0x445bb2
    // Draw offset for the facing direction.
    getDrawOffset(flag: number): { dx: number; dy: number } {
      let dx = 0;
      let dy = 0;
      this.animFrame = (1 - this.animFrame) | 0;
      // The divisors are never 0: getAppTicksPerSecond always returns a value in 3..10.
      const stepX = idiv32(Math.imul(this.stepCountdown, 0x14), getAppTicksPerSecond(), 0x445a3a);
      const stepY = idiv32(Math.imul(this.stepCountdown, 0xa), getAppTicksPerSecond(), 0x445a52);
      // (A jump table for facings 0..3 in the original.)
      switch (this.facing) {
        case 3:
          dx = (stepX + -0xc) | 0;
          dy = stepY;
          if (flag !== 0) return { dx, dy };
          if (stepX <= 0xa) return { dx, dy };
          dx = (dx + -0x14) | 0;
          dy = (dy + -0xa) | 0;
          return { dx, dy };
        case 2:
          dx = (stepX + 0xb) | 0;
          dy = (-stepY) | 0;
          if (flag !== 0) return { dx, dy };
          if (stepX <= 0xa) return { dx, dy };
          dx = (dx + -0x14) | 0;
          dy = (dy + 0xa) | 0;
          return { dx, dy };
        case 1:
          dx = (-((stepX + 0xc) | 0)) | 0;
          dy = (-stepY) | 0;
          if (flag !== 0) return { dx, dy };
          if (stepX <= 0xa) return { dx, dy };
          dx = (dx + 0x14) | 0;
          dy = (dy + 0xa) | 0;
          return { dx, dy };
        case 0:
          dx = (0xb - stepX) | 0;
          dy = stepY;
          if (flag !== 0) return { dx, dy };
          if (stepX <= 0xa) return { dx, dy };
          dx = (dx + 0x14) | 0;
          dy = (dy + -0xa) | 0;
          return { dx, dy };
        default: {
          // Facing outside 0..3 (stepInDirection never sets one): the side of the block the car is on picks the offset.
          const parentBlock = this.hostObject.getParentBlock() as CCityBlock;
          // The block rect comes back as two packed dwords: [x0 lo16 / x1 hi16, y0 lo16 / y1 hi16].
          const [rectX, rectY] = parentBlock.getBlockRect();
          // The parent block is always a CCityBlock or 0. A null parent crashes the original; here it throws.
          const rightX = highInt16(rectX);
          const toRight = (rightX - int16(this.mobileCellPos)) | 0;
          const toBottom = highInt16(rectY) - highInt16(this.mobileCellPos);
          const width = (rightX - int16(rectX)) | 0;
          let offsetLeft;
          // (The original's else branch recomputes the same distances from the same values.)
          if (toRight > toBottom) {
            offsetLeft = !(((toRight + toBottom) | 0) >= width);
          } else {
            offsetLeft = ((toRight + toBottom) | 0) >= ((width + 1) | 0);
          }
          if (offsetLeft) {
            dx = -0xc;
            dy = 0;
            return { dx, dy };
          }
          dx = 0xb;
          dy = 0;
          return { dx, dy };
        }
      }
    }

    // Original: sub_445bb4 at 0x445bb4
    // Sprite base for the facing direction.
    getSpriteId() {
      const dir = this.facing;
      return dir >= 0 && dir < FACING_SPRITES.length ? FACING_SPRITES[dir] : OTHER_FACING_SPRITE;
    }

    // Original: sub_445bf6 at 0x445bf6
    // Moves one step in a direction (only the low 16 bits of direction are used, signed).
    stepInDirection(direction: number, unused: number) {
      const dir = int16(direction);
      // (A jump table for directions 0..3 in the original.) The facing is 3 - direction.
      switch (dir) {
        case DIRECTION.X_MINUS:
          this.facing = 3;
          this.stepCountdown = (getAppTicksPerSecond() << 16) >> 16;
          break;
        case DIRECTION.Y_PLUS:
          this.facing = 2;
          this.stepCountdown = (getAppTicksPerSecond() << 16) >> 16;
          break;
        case DIRECTION.X_PLUS:
          this.facing = 1;
          this.stepCountdown = (getAppTicksPerSecond() << 16) >> 16;
          break;
        case DIRECTION.Y_MINUS:
          this.facing = 0;
          this.stepCountdown = (getAppTicksPerSecond() << 16) >> 16;
          break;
        default:
          this.facing = 1;
          this.stepCountdown = 0;
          break;
      }
      super.stepInDirection(direction, unused);
      return 0x14;
    }

    // Original: sub_445c80 at 0x445c80
    // Animation tick. Neither argument is used.
    advanceAnimation(tileSet: CTileSet, force: number) {
      if (this.stepCountdown > 0) {
        this.stepCountdown = ((this.stepCountdown + -3) << 16) >> 16;
        if (this.stepCountdown < 0) {
          this.stepCountdown = 0;
        }
      }
      // The original leaves a pointer to stepCountdown as the return value; no caller reads it.
      return fieldPtr(this, 0x34);
    }

    // Original: sub_446650 at 0x446650
    getKind() {
      return KIND.COP;
    }

    // Original: sub_446660 at 0x446660
    getTypeName() {
      return G.stringTable.getString(TEXT_GROUP.POLICE_CAR_NAME, 0);   // "Cop"
    }

    // Original: sub_446680 at 0x446680
    getFootprintSize() {
      return 0;
    }

    // Original: sub_446690 at 0x446690
    shouldFlashOnMinimap() {
      return this.isMinimapFlashing;
    }

    // Original: sub_4466b0 at 0x4466b0
    /** Sets the minimap flag; when nonzero the minimap draws this vehicle blinking. */
    setMinimapFlash(flag: number) {
      this.isMinimapFlashing = flag | 0;
      return flag;
    }

    // Original: sub_4459d0 at 0x4459d0
    /** Constructor (CPoliceCar). */
    initPoliceCar(world: CWorld, host: CMapObject): this {
      this.initMobileObject(world, host);
      setClass(this, CPoliceCar);
      this.facing = 0;
      this.isMinimapFlashing = 0;
      this.mobileCellPos = this.hostObject.getPosition() | 0;
      this.hostObject.addOccupant(this);
      return this;
    }
}
