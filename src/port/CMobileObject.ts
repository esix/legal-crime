// CMobileObject — vtable 0x4809c0, base CMapObject (0x48b768), size 0x3c inferred (Mobiles.md §1/§2, Q1).
// Own fields: hostObject (+0x28) (ptr host CMapObject), mobileCellPos (+0x2c) (i32 packed pos: lo16 = x, hi16 = y; G1),
// auxValue (+0x30) (i32; G3: ctor writes both halves as int16), stepCountdown (+0x34) (i16 countdown), animFrame (+0x38) (i32 frame).
// Strict port of: sub_423f80, sub_423fd0, sub_424040, sub_424080, sub_4240b0, sub_424100, sub_424120,
// sub_424140, sub_424180, sub_4241a0, sub_4241c0, sub_4241d0, sub_4241f0, sub_424210, sub_424230,
// sub_424250, sub_4395c0, sub_439620, sub_439690, sub_439710, sub_439764, sub_4397b4.
// <imports>
import { ro_u32 } from "../runtime/image.js";
import { hi16s, idiv32, irem32, lo16s, lo16u, localRef, rd16s, setHi16, setLo16, wr32 } from "../runtime/mem.js";
import { CMapObject, CPtr, randomBelow, setClass } from "./classes.ts";
import { addGameTime } from "./free_402d20.js";
import { getBaseTimeInterval } from "./free_40f126.js";
// </imports>

// vtable 0x4809c0
export class CMobileObject extends CMapObject {
    // Original: sub_423fd0 at 0x423fd0
    // vtable slot +0xc. ecx param per §7a Q1 (unread). Returns 2.
    getPlacementKind(): any {
      return 2;
    }

    // Original: sub_424040 at 0x424040
    // vtable slot +0x7c. ecx param per §7a Q1 (unread); s0 unread; ret 4. Returns 0.
    isDistantFromCell(cellPos: any): any {
      return 0;
    }

    // Original: sub_424080 at 0x424080
    // vtable slot +0x8c. Forwards to the host's slot +0x8c and returns its eax.
    getParentBlock(): any {
      const hostObj = this.hostObject;
      return hostObj.getParentBlock();
    }

    // Original: sub_4240b0 at 0x4240b0
    // vtable slot +0x94. ecx param per §7a Q1 (unread). Returns 1.
    isMobileObject(): any {
      return 1;
    }

    // Original: sub_424100 at 0x424100
    // vtable slot +0xd4. Calls this->vt[0x11c]() and returns its eax.
    shouldFlashOnMinimap(): any {
      return this.isUnderAttack();
    }

    // Original: sub_424120 at 0x424120
    // vtable slot +0x12c (GetHost). Returns hostObject (+0x28).
    /** Returns the map object the mobile currently stands in or rides in (+0x28). */
    getHostObject(): any {
      return this.hostObject;
    }

    // Original: sub_424140 at 0x424140
    // vtable slot +0x130 (SetHost). ecx = this, s0 = host; ret 4. eax = s0 at return.
    /** Sets the map object the mobile stands in or rides in (+0x28). */
    setHostObject(host: any): any {
      this.hostObject = host;
      return host;
    }

    // Original: sub_424180 at 0x424180
    // vtable slot +0x138. ecx = this, s0 = value; ret 4. Stores the dword auxValue (+0x30) (G3 widest access); eax = s0.
    /** Setter for the unknown dword field +0x30; no known callers. */
    setAuxValue30(value: any): any {
      const newValue = value | 0;
      this.auxValue = newValue;
      return newValue;
    }

    // Original: sub_4241a0 at 0x4241a0
    // vtable slot +0x13c. Returns the dword auxValue (+0x30).
    /** Getter for the unknown dword field +0x30; no known callers. */
    getAuxValue30(): any {
      return this.auxValue;
    }

    // Original: sub_4241c0 at 0x4241c0
    // vtable slot +0x144. ecx param per §7a Q1 (unread); s0, s1 unread; ret 8. Returns 2.
    /** Classifies a cell for movement: 1 target reachable, 2 road, 0 blocked (base returns 2). */
    classifyMoveTarget(cell: any, checkEnterable: any): any {
      return 2;
    }

    // Original: sub_4241d0 at 0x4241d0
    // vtable slot +0x14c. Loads only ax = word stepCountdown (+0x34).
    /** Returns the movement step countdown (+0x34). */
    getStepCountdown(): any {
      // UNVERIFIED: only ax is written; the upper 16 bits of eax are the upper half of the `this` pointer
      // (unrepresentable). _abi.json says returns "eax"; the int16 field value is returned.
      return this.stepCountdown;
    }

    // Original: sub_4241f0 at 0x4241f0
    // vtable slot +0x154. ecx param per §7a Q1 (unread); s0, s1 = int32* out-params (refs, §4); s2 unread; ret 0xc.
    /** Writes the pixel offset of the in-progress step into outDx/outDy. */
    getDrawOffset(outDx: any, outDy: any, flag: any): any {
      const zero = 0;
      outDx.set(zero);
      outDy.set(zero);
      return zero;
    }

    // Original: sub_424210 at 0x424210
    // vtable slot +0x158. ecx param per §7a Q1 (unread). Returns 0.
    /** Animation class of the current state (e.g. 1 walking, 3 dying); base returns 0. */
    getAnimationKind(): any {
      return 0;
    }

    // Original: sub_424230 at 0x424230
    // vtable slot +0x60 (GetPos). Returns the packed dword mobileCellPos (+0x2c).
    getPosition(): any {
      return this.mobileCellPos;
    }

    // Original: sub_424250 at 0x424250
    // vtable slot +0x134 (SetPos). ecx = this, s0 = packed pos; ret 4. eax = s0 at return.
    /** Stores the packed {x,y} map cell position (+0x2c). */
    setCellPosition(packedPos: any): any {
      const cellPos = packedPos | 0;
      this.mobileCellPos = cellPos;
      return cellPos;
    }

    // Original: sub_4395c0 at 0x4395c0
    // vtable slot +0x24. ecx = this; plain ret. Schedules this object (sub_43af10 code 5) at world time
    // + (int16)sub_43b187(0x3c). Returns sub_43af10's eax.
    onAddedToWorld(): any {
      const gameTimePtr = new CPtr();             // [ebp-0xc] stack CPtr (decision X2 / X3)
      const wakeTimePtr = new CPtr();             // [ebp-0x8] stack CPtr
      super.onAddedToWorld();
      const gameTime = this.world.copyGameTimeTo(gameTimePtr);
      const now = gameTime.getValue();
      // eax_2 stays on the stack until the pop at 0x4395fe
      const baseInterval = getBaseTimeInterval();
      // world, not read per _abi.json
      const jitter = randomBelow(baseInterval);
      const jitter16 = lo16s(jitter);
      const wakeTime = (now + jitter16) | 0;
      const wakeValue = wakeTimePtr.setValue(wakeTime).value;
      return this.world.scheduleEvent(this, 5, wakeValue);
    }

    // Original: sub_439620 at 0x439620
    // vtable slot +0x2c. ecx = this, s0 = code (read as a word); ret 4. Returns 1.
    onTimerEvent(eventCode: any): any {
      const gameTimePtr = new CPtr();             // [ebp-0xc] stack CPtr (decision X2 / X3)
      const delayPtr = new CPtr();             // [ebp-0x8] stack CPtr
      const wakeTimePtr = new CPtr();             // [ebp-0x4] stack CPtr
      if (lo16u(eventCode) === 5) {
        if (this.isAlive() !== 0) {
          this.scanSurroundings();
          const baseInterval = getBaseTimeInterval();
          // stays as sub_402d20's 2nd cdecl slot
          const delay = delayPtr.setValue(baseInterval).field_0x0;
          const s0b = this.world.copyGameTimeTo(gameTimePtr).field_0x0;
          const wakeTime = addGameTime(s0b, delay);
          const wakeValue = wakeTimePtr.setValue(wakeTime).field_0x0;
          this.world.scheduleEvent(this, 5, wakeValue);
        }
      }
      return 1;
    }

    // Original: sub_439690 at 0x439690
    // vtable slot +0x140. ecx = this, s0 = direction (read as movsx word), s1 unread; ret 8.
    // Detaches from the host, steps mobileCellPos (+0x2c) by the direction table, attaches to the map object at the new
    // position. Returns 0x3c.
    /** Moves one cell in direction 0..3, re-attaching to the new host; sets step timer. */
    stepInDirection(direction: any, unused: any): any {
      // [ebp-0x10..ebp-0x1]: local copy of the 4 read-only dwords at 0x48b758..0x48b764 (raw frame bytes, §12b);
      // byte offset k of `frame` is [ebp-0x10+k].
      const frame = new Uint8Array(0x10);
      wr32(frame, 0x0, ro_u32(0x48b758));
      wr32(frame, 0x4, ro_u32(0x48b75c));
      wr32(frame, 0x8, ro_u32(0x48b760));
      wr32(frame, 0xc, ro_u32(0x48b764));
      // detach from host
      const host = this.hostObject;
      host.removeOccupant(this);
      const dirOffset = (lo16s(direction) + lo16s(direction)) | 0;
      // UNVERIFIED: for lo16s(s0) outside 0..3 the original reads past the local copy (saved registers / other
      // frame bytes); not representable — rd16s below throws on such an out-of-range offset.
      const stepX = rd16s(frame, 0x8 + dirOffset);
      this.mobileCellPos = setLo16(this.mobileCellPos, lo16s(this.mobileCellPos) + stepX);
      const stepY = rd16s(frame, 0x0 + dirOffset);
      this.mobileCellPos = setHi16(this.mobileCellPos, hi16s(this.mobileCellPos) + stepY);
      const cellObjectId = this.world.getCellObjectId(this.mobileCellPos);
      const world = this.world;
      const newHost = world.getObjectById(cellObjectId);
      this.hostObject = newHost;
      // attach to new host
      newHost.addOccupant(this);
      return 0x3c;
    }

    // Original: sub_439710 at 0x439710
    // vtable slot +0xb4. ecx = this, s0 = CTile set (ecx of sub_437780/sub_437910), s1 = x, s2 = y, s3 unread; ret 0x10.
    // Draws sprite 0xad2 with frame selectionMarkerFrame (+0x24) and advances the frame until the last one.
    drawSelectionMarker(tileDrawer: any, x: any, y: any, unused: any): any {
      if (this.selected !== 0) {
        if (this.isVisible() !== 0) {
          tileDrawer.drawSprite(0xad2, x, y, this.selectionMarkerFrame);
          const lastFrame = (tileDrawer.getTileFrameCount(0xad2) - 1) | 0;
          if (lastFrame > this.selectionMarkerFrame) {
            this.selectionMarkerFrame = (this.selectionMarkerFrame + 1) | 0;
          }
        }
      }
      return; // eax not set: original returns caller's stale eax
    }

    // Original: sub_439764 at 0x439764
    // vtable slot +0x150 (tick). ecx = this, s0 = CTile set (ecx of sub_437910), s1 = force flag; ret 8.
    // Decrements the countdown stepCountdown (+0x34) while > 0 and advances the animation frame animFrame (+0x38).
    /** Per-tick update: decrements step countdown and advances the animation frame. */
    advanceAnimation(tileSet: any, force: any): any {
      if (this.stepCountdown > 0) {
        this.stepCountdown = ((this.stepCountdown - 1) << 16) >> 16;
      }
      const spriteId = lo16s(this.getSpriteId());
      let result: any = this.getAnimationKind();
      if (lo16s(result) >= 0 || force !== 0) {
        const nextFrame = (this.animFrame + 1) | 0;
        const frameCount = tileSet.getTileFrameCount(spriteId);
        result = idiv32(nextFrame, frameCount, 0x4397a9);
        this.animFrame = irem32(nextFrame, frameCount, 0x4397a9);
      }
      return result;
    }

    // Original: sub_4397b4 at 0x4397b4
    // vtable slot +0x148 (draw). ecx = this, s0 = CTile set (ecx of sub_437780), s1 = x, s2 = y, s3 unread; ret 0x10.
    // Stack sharing (_abi.md §8, call 0x439800): the pushes at 0x4397e3/0x4397ec/0x4397f3 stay on the stack across
    // the vt[0x68] call (no stack slots) and become sub_437780's s3/s2/s1; the cwde'd vt[0x68] result is its s0.
    /** Draws the mobile's sprite at screen x,y with its movement offset. */
    drawMobile(tileSet: any, x: any, y: any, animate: any): any {
      // [ebp-0x8], [ebp-0x4]: out-params of slot +0x154, never read before it writes them. sub_4397b4 is slot +0x148 only
      // of vtables 0x480858 / 0x4809c0 (+0x154 = sub_4241f0: writes 0 to both at 0x4241f8 / 0x4241fd) and 0x48d928
      // (+0x154 = sub_445a10: every path, jump table 0x48d8ec cases and 0x445b1d default, stores [s0] and [s1]).
      // The original's stack garbage is therefore never observed; the JS initial 0 is irrelevant.
      const offsetX = localRef(0);
      const offsetY = localRef(0);
      const arg_y = (y + -0x8) | 0;
      this.getDrawOffset(offsetX, offsetY, 0);
      const visible = this.isVisible();
      if (visible === 0) {
        return visible;
      }
      const p3 = this.animFrame;
      const p2 = (arg_y + offsetY.get()) | 0;
      const p1 = (x + offsetX.get()) | 0;
      // no stack slots
      const p0 = lo16s(this.getSpriteId());
      return tileSet.drawSprite(p0, p1, p2, p3);
    }

    // Original: sub_423f80 at 0x423f80
    // CMobileObject ctor. ABI: ecx = this, s0 = world (to CMapObject ctor), s1 = host; ret 8; returns this.
    /** Constructor (CMobileObject). */
    initMobileObject(world: any, host: any): any {
      this.initMapObject(world);                            // CMapObject ctor
      this.hostObject = host;
      this.stepCountdown = 0;
      setClass(this, CMobileObject);
      this.auxValue = setLo16(this.auxValue, 0);    // G3 low half
      this.auxValue = setHi16(this.auxValue, 0);    // G3 high half
      this.animFrame = 0;
      return this;
    }




}
