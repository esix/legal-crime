// CCop2.js — CCop2 (vtable 0x48d928, size 0x44; Mobiles.md §4). Batch B_4459d0.
// Strict port of: sub_4459d0, sub_445a10, sub_445bb4, sub_445bf6, sub_445c80, sub_446650, sub_446660,
// sub_446680, sub_446690, sub_4466b0.
// Fields (_layouts.json "CCop2" + bases CMobileObject / CMapObject / CGameObject): hostObject (+0x28) (host ptr),
// mobileCellPos (+0x2c) (packed int16 x @+0x2c / y @+0x2e, G1), stepCountdown (+0x34) (i16 countdown), animFrame (+0x38) (i32 frame),
// isMinimapFlashing (+0x3c) (i32, get/set only), facing (+0x40) (i32 facing 0..3).
// <imports>
import { G } from "../runtime/globals.js";
import { ro_u32 } from "../runtime/image.js";
import { fieldPtr, hi16s, idiv32, lo16s, ugt } from "../runtime/mem.js";
import { CMobileObject, setClass } from "./classes.ts";
import { getAppTicksPerSecond } from "./free_407e51.js";
// </imports>

// vtable 0x48d928
export class CCop2 extends CMobileObject {
    // Original: sub_445a10 at 0x445a10..0x445bb2
    // vtable slot +0x154 (draw offset for the facing direction); thiscall (this, s0 = int* dx, s1 = int* dy,
    // s2 = flag), ret 0xc. s0/s1 are refs (mem.js ref/localRef) written through .set.
    getDrawOffset(outDx: any, outDy: any, flag: any): any {
      this.animFrame = (0x1 - this.animFrame) | 0;
      let result: any = Math.imul(this.stepCountdown, 0x14);
      let tmp: any = getAppTicksPerSecond();
      // The divisor is never 0: sub_408b92 returns 0xa (0x408bab) or sub_408d80(APP) = 0x3f3 / [APP+0xe89c] when that is
      // > 0, else 0xa (0x408d99..0x408da6). +0xe89c is written only at 0x419465 (0x7e), 0x41998d (0x64) and
      // 0x419948/0x419957, which 0x41997e overwrites with 0x3f3 / esi, esi clamped to 3..10 (0x41996b; <= 10 because
      // +0xe89c >= 0x65 @0x41994e), with no call in between. So +0xe89c is 0 or in 0x64..0x151 and the divisor is 3..10.
      const stepX = idiv32(result, tmp, 0x445a3a);
      result = Math.imul(this.stepCountdown, 0xa);
      tmp = getAppTicksPerSecond();
      // Divisor 3..10, never 0 (same sub_408b92 range as at 0x445a38).
      const stepY = idiv32(result, tmp, 0x445a52);
      result = stepY;                             // eax still holds the quotient (used at 0x445b07)
      const dir = this.facing;
      // (image: 0x445afa, 0x445aca, 0x445a99, 0x445a6a)
      const tgt = ugt(dir, 0x3) ? 0x445b1d : ro_u32(0x48d8ec + dir * 4);
      switch (tgt) {
        case 0x445a6a:
          outDx.set((stepX + -0xc) | 0);
          result = stepY;
          tmp = outDy;
          tmp.set(result);
          if (flag !== 0) return result;
          if (stepX <= 0xa) return result;
          outDx.set((outDx.get() + -0x14) | 0);
          tmp.set((tmp.get() + -0xa) | 0);
          return result;
        case 0x445a99:
          outDx.set((stepX + 0xb) | 0);
          result = (-stepY) | 0;
          tmp = outDy;
          tmp.set(result);
          if (flag !== 0) return result;
          if (stepX <= 0xa) return result;
          outDx.set((outDx.get() + -0x14) | 0);
          tmp.set((tmp.get() + 0xa) | 0);
          return result;
        case 0x445aca:
          outDx.set((-((stepX + 0xc) | 0)) | 0);
          result = (-stepY) | 0;
          tmp = outDy;
          tmp.set(result);
          if (flag !== 0) return result;
          if (stepX <= 0xa) return result;
          outDx.set((outDx.get() + 0x14) | 0);
          tmp.set((tmp.get() + 0xa) | 0);
          return result;
        case 0x445afa:
          outDx.set((0xb - stepX) | 0);
          tmp = outDy;
          tmp.set(result);
          if (flag !== 0) return result;
          if (stepX <= 0xa) return result;
          outDx.set((outDx.get() + 0x14) | 0);
          tmp.set((tmp.get() + -0xa) | 0);
          return result;
        case 0x445b1d: {
          const parentBlock = this.hostObject.getParentBlock();
          // The slot +0x170 of a block (CBlockBase/CCityBlock sub_4209d0) returns an 8-byte rect in edx:eax (_abi.json
          // returns: edx:eax, §7a → [eax, edx]): eax = [+0x44] (x0 lo16, x1 hi16) @0x4209dd, edx = [+0x48] (y0 lo16,
          // y1 hi16) @0x4209da.
          const [rectX, rectY] = parentBlock.getBlockRect();
          // ebx_1 is always a CCityBlock (vtable 0x47cf28, slot +0x170 = sub_4209d0)
          // or 0: the host +0x28 (set by the ctor 0x423f93, SetHost sub_424140 @0x42414d and the move step sub_439690
          // @0x4396f3) is a map object, and in _vtables.json every map-object class's slot +0x8c is either sub_4029a0
          // (static objects: `mov eax, [this+0x40]` @0x4029aa) or sub_424080 (mobiles: forwards to their own host
          // @0x42408f). The parent +0x40 is a CCityBlock or 0 (proof at CCharacter_part4.js 0x42e2d8). A NULL parent
          // faults in the original at the vtable load (0x445b2c) and throws here.
          let dx: any = hi16s(rectX);
          let dy: any = lo16s(this.mobileCellPos);
          const rightX = dx;
          dx = (dx - dy) | 0;
          dy = (hi16s(rectY) - hi16s(this.mobileCellPos)) | 0;
          let to_b64: any;
          if (dx > dy) {
            dx = (dx + dy) | 0;
            dy = (rightX - lo16s(rectX)) | 0;
            to_b64 = !(dx >= dy);
          } else {
            dx = hi16s(rectX);
            dy = lo16s(this.mobileCellPos);
            const rightX2 = dx;
            dx = (dx - dy) | 0;
            dy = (hi16s(rectY) - hi16s(this.mobileCellPos)) | 0;
            dx = (dx + dy) | 0;
            dy = (((rightX2 - lo16s(rectX)) | 0) + 1) | 0;
            to_b64 = dx >= dy;
          }
          if (to_b64) {
            outDx.set(-0xc);
            result = outDy;
            result.set(0);
            return result;
          }
          outDx.set(0xb);
          result = outDy;
          result.set(0);
          return result;
        }
        default:
          throw new Error('sub_445a10: no block at 0x' + (tgt >>> 0).toString(16)); // dispatcher only
      }
    }

    // Original: sub_445bb4 at 0x445bb4
    // vtable slot +0x68 (sprite base for the facing direction); thiscall (this), plain `ret`.
    getSpriteId(): any {
      const dir = this.facing;
      // (image: 0x445be2, 0x445bec, 0x445bd8, 0x445bce)
      const tgt = ugt(dir, 0x3) ? 0x445bec : ro_u32(0x48d8fc + dir * 4);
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
    // vtable slot +0x140 (move one step in a direction); thiscall (this, s0 = direction (low word read signed),
    // s1), ret 8.
    stepInDirection(direction: any, unused: any): any {
      const dir = lo16s(direction);
      // (image: 0x445c0d, 0x445c1f, 0x445c31, 0x445c43)
      const tgt = ugt(dir, 0x3) ? 0x445c55 : ro_u32(0x48d90c + dir * 4);
      switch (tgt) {
        case 0x445c0d:
          this.facing = 0x3;
          this.stepCountdown = (getAppTicksPerSecond() << 16) >> 16;
          break;
        case 0x445c1f:
          this.facing = 0x2;
          this.stepCountdown = (getAppTicksPerSecond() << 16) >> 16;
          break;
        case 0x445c31:
          this.facing = 0x1;
          this.stepCountdown = (getAppTicksPerSecond() << 16) >> 16;
          break;
        case 0x445c43:
          this.facing = 0;
          this.stepCountdown = (getAppTicksPerSecond() << 16) >> 16;
          break;
        case 0x445c55:
          this.facing = 0x1;
          this.stepCountdown = 0;
          break;
        default:
          throw new Error('sub_445bf6: no block at 0x' + (tgt >>> 0).toString(16)); // dispatcher only
      }
      super.stepInDirection(direction, unused);
      return 0x14;
    }

    // Original: sub_445c80 at 0x445c80
    // vtable slot +0x150 (animation tick); thiscall (this, s0, s1 — both unread), ret 8 (0x445ca1).
    advanceAnimation(tileSet: any, force: any): any {
      if (this.stepCountdown > 0) {
        this.stepCountdown = ((this.stepCountdown + -0x3) << 16) >> 16;
        if (this.stepCountdown < 0) {
          this.stepCountdown = 0;
        }
      }
      // ret 8. eax still holds `lea eax, [ebx+0x34]` (Mobiles.md Q12).
      // Mobiles.md Q12 settled: no caller reads this pointer. The binary has five `call [reg+0x150]` sites: 0x410a56
      // discards eax (0x410a64 call [edx] overwrites it), and 0x46181a / 0x461838 / 0x46188a / 0x4618ac are in
      // sub_461781 (only in CAIPlayer vtable 0x4911bc slot +0x120, no direct call) on its own `this`, i.e. CAIPlayer
      // slot +0x150 = sub_461690, never a CCop2.
      return fieldPtr(this, 0x34);
    }

    // Original: sub_446650 at 0x446650
    // vtable slot +0x0 (GetKind); plain `ret`; Q1: vtable-slot target, takes ecx (arg1, unread).
    getKind(): any {
      return 0xc;
    }

    // Original: sub_446660 at 0x446660
    // vtable slot +0x18 (GetName); plain `ret`; Q1: vtable-slot target, takes ecx (arg1, unread).
    getTypeName(): any {
      // eax passed through
      return G.data_4a0cc0.getString(0x22, 0);
    }

    // Original: sub_446680 at 0x446680
    // vtable slot +0x64; plain `ret`; Q1: vtable-slot target, takes ecx (arg1, unread).
    getFootprintSize(): any {
      return 0;
    }

    // Original: sub_446690 at 0x446690
    // vtable slot +0xd4 (getter of +0x3c); thiscall (this), plain `ret`.
    shouldFlashOnMinimap(): any {
      return this.isMinimapFlashing;
    }

    // Original: sub_4466b0 at 0x4466b0
    // vtable slot +0x15c (setter of +0x3c); thiscall (this, s0), ret 4 (0x4466c3).
    /** Sets +0x3c; when nonzero the minimap draws this vehicle blinking. */
    setMinimapFlash(flag: any): any {
      this.isMinimapFlashing = flag | 0;
      return flag;
    }

    // Original: sub_4459d0 at 0x4459d0
    // CCop2 ctor (this, world, host); `ret 8` (0x445a0c). _abi.json: params [ecx, s0, s1].
    /** Constructor (CCop2). */
    initCop2(world: any, host: any): any {
      // CMobileObject ctor, ret 8
      this.initMobileObject(world, host);
      setClass(this, CCop2);
      this.facing = 0;
      this.isMinimapFlashing = 0;
      this.mobileCellPos = this.hostObject.getPosition() | 0;
      this.hostObject.addOccupant(this);
      return this;
    }
}
