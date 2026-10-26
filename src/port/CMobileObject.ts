// Base class for everything that moves around the map (extends CMapObject): the host object it stands in or rides
// in, its cell position, step countdown and animation frame.
// mobileCellPos is packed: low 16 bits x, high 16 bits y.
// Original: vtable 0x4809c0, size 0x3c (inferred).
// <imports>
import { highInt16, idiv32, int16, irem32, setHi16, setLo16, uint16 } from "../runtime/mem.js";
import { CMapObject, randomBelow, setClass } from "./classes.ts";
import { addGameTime, getBaseTimeInterval } from "./gameTime.js";
// </imports>
import type { CTileSet, CRoad, CWorld } from "./classes.ts";

// The direction table stepInDirection copies onto the stack: the y step for directions 0..3, then the x step.
const DIRECTION_STEPS = [0, 1, 0, -1, -1, 0, 1, 0];

export class CMobileObject extends CMapObject {
    // Original: sub_423fd0 at 0x423fd0
    getPlacementKind() {
      return 2;
    }

    // Original: sub_424040 at 0x424040
    isInRangeOfCell(cellPos: any) {
      return 0;
    }

    // Original: sub_424080 at 0x424080
    // Forwards to the host.
    getParentBlock() {
      const hostObj = this.hostObject;
      return hostObj.getParentBlock();
    }

    // Original: sub_4240b0 at 0x4240b0
    isMobileObject() {
      return 1;
    }

    // Original: sub_424100 at 0x424100
    shouldFlashOnMinimap() {
      return this.isUnderAttack();
    }

    // Original: sub_424120 at 0x424120
    /** Returns the map object the mobile currently stands in or rides in. */
    getHostObject() {
      return this.hostObject;
    }

    // Original: sub_424140 at 0x424140
    /** Sets the map object the mobile stands in or rides in. */
    setHostObject(host: any) {
      this.hostObject = host;
      return host;
    }

    // Original: sub_424180 at 0x424180
    /** Setter for the unknown dword field auxValue; no known callers. */
    setAuxValue30(value: any) {
      const newValue = value | 0;
      this.auxValue = newValue;
      return newValue;
    }

    // Original: sub_4241a0 at 0x4241a0
    /** Getter for the unknown dword field auxValue; no known callers. */
    getAuxValue30() {
      return this.auxValue;
    }

    // Original: sub_4241c0 at 0x4241c0
    /** Classifies a cell for movement: 1 target reachable, 2 road, 0 blocked (base returns 2). */
    classifyMoveTarget(cell: any, checkEnterable: any) {
      return 2;
    }

    // Original: sub_4241d0 at 0x4241d0
    /** Returns the movement step countdown. */
    getStepCountdown() {
      // UNVERIFIED: the original sets only the low 16 bits of the return value (the upper half is garbage);
      // the int16 field value is returned.
      return this.stepCountdown;
    }

    // Original: sub_4241f0 at 0x4241f0
    // The base class has no step offset; flag is not read. (The original stores the offsets through pointers.)
    /** Returns the pixel offset of the in-progress step. */
    getDrawOffset(flag: any): { dx: number; dy: number } {
      return { dx: 0, dy: 0 };
    }

    // Original: sub_424210 at 0x424210
    /** Animation class of the current state (e.g. 1 walking, 3 dying); base returns 0. */
    getAnimationKind() {
      return 0;
    }

    // Original: sub_424230 at 0x424230
    // Returns the packed cell position.
    getPosition() {
      return this.mobileCellPos;
    }

    // Original: sub_424250 at 0x424250
    /** Stores the packed {x,y} map cell position. */
    setCellPosition(packedPos: any) {
      const cellPos = packedPos | 0;
      this.mobileCellPos = cellPos;
      return cellPos;
    }

    // Original: sub_4395c0 at 0x4395c0
    // Schedules event 5 for this object at a random 16-bit delay below the base time interval.
    onAddedToWorld() {
      super.onAddedToWorld();
      const now = this.world.getGameTimeValue();
      const baseInterval = getBaseTimeInterval();
      const jitter = randomBelow(baseInterval);
      const jitter16 = int16(jitter);
      const wakeTime = (now + jitter16) | 0;
      const wakeValue = wakeTime >>> 0;
      return this.world.scheduleEvent(this, 5, wakeValue);
    }

    // Original: sub_439620 at 0x439620
    // Event 5: while alive, scan the surroundings and reschedule after the base time interval.
    onTimerEvent(eventCode: any) {
      if (uint16(eventCode) === 5) {
        if (this.isAlive() !== 0) {
          this.scanSurroundings();
          const baseInterval = getBaseTimeInterval();
          const delay = baseInterval >>> 0;
          const s0b = this.world.getGameTimeValue();
          const wakeTime = addGameTime(s0b, delay);
          const wakeValue = wakeTime >>> 0;
          this.world.scheduleEvent(this, 5, wakeValue);
        }
      }
      return 1;
    }

    // Original: sub_439690 at 0x439690
    // Detaches from the host, steps mobileCellPos by the direction table, attaches to the map object at the new
    // position. Returns 0x3c.
    /** Moves one cell in direction 0..3, re-attaching to the new host; sets step timer. */
    stepInDirection(direction: number, unused: number) {
      // UNVERIFIED: for a direction outside 0..3 the original reads its x step past the x half and its y step into
      // the x half or past the table copy (stack garbage); a read past the table throws here.
      const tableStep = (index: number) => {
        if (index < 0 || index >= DIRECTION_STEPS.length) {
          throw new Error('sub_439690: direction table index ' + index + ' outside the table copy (UNVERIFIED)');
        }
        return DIRECTION_STEPS[index];
      };
      // detach from host
      const host = this.hostObject;
      host.removeOccupant(this);
      const dir = int16(direction);
      const stepX = tableStep(4 + dir);
      this.mobileCellPos = setLo16(this.mobileCellPos, int16(this.mobileCellPos) + stepX);
      const stepY = tableStep(dir);
      this.mobileCellPos = setHi16(this.mobileCellPos, highInt16(this.mobileCellPos) + stepY);
      const cellObjectId = this.world.getCellObjectId(this.mobileCellPos);
      const world = this.world;
      const newHost = world.getObjectById(cellObjectId);
      this.hostObject = newHost;
      // attach to new host
      newHost.addOccupant(this);
      return 0x3c;
    }

    // Original: sub_439710 at 0x439710
    // Draws sprite 0xad2 with frame selectionMarkerFrame and advances the frame until the last one.
    drawSelectionMarker(tileDrawer: CTileSet, x: number, y: number, unused: number) {
      if (this.selected !== 0) {
        if (this.isVisible() !== 0) {
          tileDrawer.drawSprite(0xad2, x, y, this.selectionMarkerFrame);
          const lastFrame = (tileDrawer.getTileFrameCount(0xad2) - 1) | 0;
          if (lastFrame > this.selectionMarkerFrame) {
            this.selectionMarkerFrame = (this.selectionMarkerFrame + 1) | 0;
          }
        }
      }
      return; // the original returns a stale value here
    }

    // Original: sub_439764 at 0x439764
    /** Per-tick update: decrements step countdown and advances the animation frame. */
    advanceAnimation(tileSet: any, force: any) {
      if (this.stepCountdown > 0) {
        this.stepCountdown = ((this.stepCountdown - 1) << 16) >> 16;
      }
      const spriteId = int16(this.getSpriteId());
      let result = this.getAnimationKind();
      if (int16(result) >= 0 || force !== 0) {
        const nextFrame = (this.animFrame + 1) | 0;
        const frameCount = tileSet.getTileFrameCount(spriteId);
        result = idiv32(nextFrame, frameCount, 0x4397a9);
        this.animFrame = irem32(nextFrame, frameCount, 0x4397a9);
      }
      return result;
    }

    // Original: sub_4397b4 at 0x4397b4
    /** Draws the mobile's sprite at screen x,y with its movement offset. */
    drawMobile(tileSet: any, x: any, y: any, animate: any) {
      const arg_y = (y + -8) | 0;
      const offset = this.getDrawOffset(0);
      const visible = this.isVisible();
      if (visible === 0) {
        return visible;
      }
      const p3 = this.animFrame;
      const p2 = (arg_y + offset.dy) | 0;
      const p1 = (x + offset.dx) | 0;
      const p0 = int16(this.getSpriteId());
      return tileSet.drawSprite(p0, p1, p2, p3);
    }

    // Original: sub_423f80 at 0x423f80
    /** Constructor (CMobileObject). */
    initMobileObject(world: CWorld, host: CRoad): any {
      this.initMapObject(world);
      this.hostObject = host;
      this.stepCountdown = 0;
      setClass(this, CMobileObject);
      this.auxValue = setLo16(this.auxValue, 0);    // written as two 16-bit halves
      this.auxValue = setHi16(this.auxValue, 0);
      this.animFrame = 0;
      return this;
    }

}
