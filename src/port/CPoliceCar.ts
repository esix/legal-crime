// A police car driving along the roads; it can blink on the minimap. Extends CMobileObject.
// mobileCellPos is packed: low 16 bits x, high 16 bits y. facing is 0..3.
// Original: vtable 0x48d928, size 0x44.
// <imports>
import { G } from "../runtime/globals.ts";
import { fieldPtr, highInt16, idiv32, int16, ugt } from "../runtime/mem.js";
import { CMobileObject, setClass } from "./classes.ts";
import { getAppTicksPerSecond } from "./gameTime.js";
import type { CCityBlock } from "./classes.ts";
// </imports>

// Jump tables of the original's switches (code addresses of the case blocks), indexed by direction 0..3.
const DRAW_OFFSET_JUMP_TABLE = [0x445afa, 0x445aca, 0x445a99, 0x445a6a];
const SPRITE_JUMP_TABLE = [0x445be2, 0x445bec, 0x445bd8, 0x445bce];
const STEP_JUMP_TABLE = [0x445c0d, 0x445c1f, 0x445c31, 0x445c43];

// vtable 0x48d928
export class CPoliceCar extends CMobileObject {
    [key: string]: any;   // fields are not declared yet
    declare world: any;   // untyped here until then
    // Original: sub_445a10 at 0x445a10..0x445bb2
    // Draw offset for the facing direction.
    getDrawOffset(flag: any): { dx: number; dy: number } {
      let dx = 0;
      let dy = 0;
      this.animFrame = (1 - this.animFrame) | 0;
      let result: any = Math.imul(this.stepCountdown, 0x14);
      let tmp = getAppTicksPerSecond();
      // The divisor is never 0: getAppTicksPerSecond always returns a value in 3..10.
      const stepX = idiv32(result, tmp, 0x445a3a);
      result = Math.imul(this.stepCountdown, 0xa);
      tmp = getAppTicksPerSecond();
      // Divisor 3..10, never 0.
      const stepY = idiv32(result, tmp, 0x445a52);
      result = stepY;                             // case 0x445afa uses this value as is
      const dir = this.facing;
      // switch on facing through the original jump table
      const tgt = ugt(dir, 3) ? 0x445b1d : DRAW_OFFSET_JUMP_TABLE[dir];
      switch (tgt) {
        case 0x445a6a:
          dx = (stepX + -0xc) | 0;
          result = stepY;
          dy = result;
          if (flag !== 0) return { dx, dy };
          if (stepX <= 0xa) return { dx, dy };
          dx = (dx + -0x14) | 0;
          dy = (dy + -0xa) | 0;
          return { dx, dy };
        case 0x445a99:
          dx = (stepX + 0xb) | 0;
          result = (-stepY) | 0;
          dy = result;
          if (flag !== 0) return { dx, dy };
          if (stepX <= 0xa) return { dx, dy };
          dx = (dx + -0x14) | 0;
          dy = (dy + 0xa) | 0;
          return { dx, dy };
        case 0x445aca:
          dx = (-((stepX + 0xc) | 0)) | 0;
          result = (-stepY) | 0;
          dy = result;
          if (flag !== 0) return { dx, dy };
          if (stepX <= 0xa) return { dx, dy };
          dx = (dx + 0x14) | 0;
          dy = (dy + 0xa) | 0;
          return { dx, dy };
        case 0x445afa:
          dx = (0xb - stepX) | 0;
          dy = result;
          if (flag !== 0) return { dx, dy };
          if (stepX <= 0xa) return { dx, dy };
          dx = (dx + 0x14) | 0;
          dy = (dy + -0xa) | 0;
          return { dx, dy };
        case 0x445b1d: {
          const parentBlock = this.hostObject.getParentBlock() as CCityBlock;
          // The block rect comes back as two packed dwords: [x0 lo16 / x1 hi16, y0 lo16 / y1 hi16].
          const [rectX, rectY] = parentBlock.getBlockRect();
          // The parent block is always a CCityBlock or 0. A null parent crashes the original; here it throws.
          let rx = highInt16(rectX);
          let ry = int16(this.mobileCellPos);
          const rightX = rx;
          rx = (rx - ry) | 0;
          ry = highInt16(rectY) - highInt16(this.mobileCellPos);
          let to_b64;
          if (rx > ry) {
            rx = (rx + ry) | 0;
            ry = (rightX - int16(rectX)) | 0;
            to_b64 = !(rx >= ry);
          } else {
            rx = highInt16(rectX);
            ry = int16(this.mobileCellPos);
            const rightX2 = rx;
            rx = (rx - ry) | 0;
            ry = highInt16(rectY) - highInt16(this.mobileCellPos);
            rx = (rx + ry) | 0;
            ry = (((rightX2 - int16(rectX)) | 0) + 1) | 0;
            to_b64 = rx >= ry;
          }
          if (to_b64) {
            dx = -0xc;
            dy = 0;
            return { dx, dy };
          }
          dx = 0xb;
          dy = 0;
          return { dx, dy };
        }
        default:
          throw new Error('sub_445a10: no block at 0x' + (tgt >>> 0).toString(16)); // dispatcher only
      }
      return { dx, dy };
    }

    // Original: sub_445bb4 at 0x445bb4
    // Sprite base for the facing direction.
    getSpriteId() {
      const dir = this.facing;
      // switch on facing through the original jump table
      const tgt = ugt(dir, 3) ? 0x445bec : SPRITE_JUMP_TABLE[dir];
      switch (tgt) {
        case 0x445bce:
          return 0xace;
        case 0x445bd8:
          return 0xacf;
        case 0x445be2:
          return 0xacd;
        case 0x445bec:
          return 0xacc;
        default:
          throw new Error('sub_445bb4: no block at 0x' + (tgt >>> 0).toString(16)); // dispatcher only
      }
    }

    // Original: sub_445bf6 at 0x445bf6
    // Moves one step in a direction (only the low 16 bits of direction are used, signed).
    stepInDirection(direction: any, unused: any) {
      const dir = int16(direction);
      // switch on direction through the original jump table
      const tgt = ugt(dir, 3) ? 0x445c55 : STEP_JUMP_TABLE[dir];
      switch (tgt) {
        case 0x445c0d:
          this.facing = 3;
          this.stepCountdown = (getAppTicksPerSecond() << 16) >> 16;
          break;
        case 0x445c1f:
          this.facing = 2;
          this.stepCountdown = (getAppTicksPerSecond() << 16) >> 16;
          break;
        case 0x445c31:
          this.facing = 1;
          this.stepCountdown = (getAppTicksPerSecond() << 16) >> 16;
          break;
        case 0x445c43:
          this.facing = 0;
          this.stepCountdown = (getAppTicksPerSecond() << 16) >> 16;
          break;
        case 0x445c55:
          this.facing = 1;
          this.stepCountdown = 0;
          break;
        default:
          throw new Error('sub_445bf6: no block at 0x' + (tgt >>> 0).toString(16)); // dispatcher only
      }
      super.stepInDirection(direction, unused);
      return 0x14;
    }

    // Original: sub_445c80 at 0x445c80
    // Animation tick. Neither argument is used.
    advanceAnimation(tileSet: any, force: any) {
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
      return 0xc;
    }

    // Original: sub_446660 at 0x446660
    getTypeName() {
      return G.stringTable.getString(0x22, 0);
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
    setMinimapFlash(flag: any) {
      this.isMinimapFlashing = flag | 0;
      return flag;
    }

    // Original: sub_4459d0 at 0x4459d0
    /** Constructor (CPoliceCar). */
    initPoliceCar(world: any, host: any): any {
      this.initMobileObject(world, host);
      setClass(this, CPoliceCar);
      this.facing = 0;
      this.isMinimapFlashing = 0;
      this.mobileCellPos = this.hostObject.getPosition() | 0;
      this.hostObject.addOccupant(this);
      return this;
    }
}
