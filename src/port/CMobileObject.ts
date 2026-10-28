// Base class for everything that moves around the map (extends CMapObject): the host object it stands in or rides
// in, its cell position, step countdown and animation frame.
// mobileCellPos is packed: low 16 bits x, high 16 bits y.
// Original: vtable 0x4809c0, size 0x3c (inferred).
// <imports>
import { highInt16, idiv32, int16, irem32, setHi16, setLo16, uint16 } from "../runtime/mem.ts";
import { CMapObject, SELECTION_MARKER_SPRITE, setClass } from "./classes.ts";
import { addGameTime, getBaseTimeInterval } from "./gameTime.ts";
import { PLACEMENT_KIND } from "./ids.ts";
import { randomBelow } from "./random.ts";
// </imports>
import type { CStaticObject, CTileSet, CWorld } from "./classes.ts";

// Source of truth: stepInDirection's direction table (DIRECTION_STEPS below) and the directions that
// CWorld.chooseStepDirectionTowardGoal (world/pathfinding.ts) picks toward a goal.
/** Map step directions 0..3 (stepInDirection, chooseStepDirectionTowardGoal), named by the axis they move along. */
export const DIRECTION = {
    /** x - 1. */
    X_MINUS: 0,
    /** y + 1. */
    Y_PLUS: 1,
    /** x + 1. */
    X_PLUS: 2,
    /** y - 1. */
    Y_MINUS: 3,
} as const;

/** The x step of each DIRECTION. */
export const DIRECTION_DX = [-1, 0, 1, 0];
/** The y step of each DIRECTION. */
export const DIRECTION_DY = [0, 1, 0, -1];
// The direction table stepInDirection copies onto the stack: the y steps of directions 0..3, then the x steps.
const DIRECTION_STEPS = [...DIRECTION_DY, ...DIRECTION_DX];

// Source of truth: CMobileObject.advanceAnimation and the overrides of getAnimationKind and advanceAnimation
// (CCharacter, character/animation.ts, CCadillac).
/** getAnimationKind results: how advanceAnimation animates a mobile and how drawMobile picks its frame. */
export const ANIMATION_KIND = {
    /** Walking, or any other state with a command: the frames loop. The base class returns it for every state. */
    WALKING: 0,
    /** Attacking: a frame step per fire interval. */
    ATTACKING: 1,
    /** Standing, or any other state without a command: idle fidgets. */
    STANDING: 2,
    /** Dying: the death animation runs up to its last frame. */
    DYING: 3,
} as const;

/** Timer event codes of CMobileObject. CCharacter handles SCAN itself and adds its own (CHARACTER_EVENT). */
export const MOBILE_EVENT = {
    /** While alive, scan the surroundings and reschedule after one game hour (getBaseTimeInterval()). */
    SCAN: 5,
} as const;

export abstract class CMobileObject extends CMapObject {
    // The building, road or vehicle it stands or rides in. Never 0 for a live object: the constructors and
    // stepInDirection call its addOccupant at once, which crashes the original on a 0 host.
    declare hostObject: CMapObject;
    declare mobileCellPos: number;      // packed x | y << 16
    declare auxValue: number;           // only ever set to 0 (its halves are written separately); nothing uses it
    declare stepCountdown: number;
    declare animFrame: number;

    // Original: sub_423fd0 at 0x423fd0
    getPlacementKind(): number {
      return PLACEMENT_KIND.MOBILE;
    }

    // Original: sub_424040 at 0x424040
    isInRangeOfCell(cellPos: number) {
      return 0;
    }

    // Original: sub_424080 at 0x424080
    // Forwards to the host.
    getParentBlock() {
      return this.hostObject.getParentBlock();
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
    setHostObject(host: CMapObject) {
      this.hostObject = host;
      return host;
    }

    // Original: sub_4241f0 at 0x4241f0
    // The base class has no step offset; flag is not read. (The original stores the offsets through pointers.)
    /** Returns the pixel offset of the in-progress step. */
    getDrawOffset(flag: number): { dx: number; dy: number } {
      return { dx: 0, dy: 0 };
    }

    // Original: sub_424210 at 0x424210
    /** Animation class of the current state (ANIMATION_KIND); the base returns WALKING, so the frames loop. */
    getAnimationKind(): number {
      return ANIMATION_KIND.WALKING;
    }

    // Original: sub_424230 at 0x424230
    // Returns the packed cell position.
    getPosition() {
      return this.mobileCellPos;
    }

    // Original: sub_424250 at 0x424250
    /** Stores the packed {x,y} map cell position. */
    setCellPosition(packedPos: number) {
      const cellPos = packedPos | 0;
      this.mobileCellPos = cellPos;
      return cellPos;
    }

    // Original: sub_4395c0 at 0x4395c0
    // Schedules MOBILE_EVENT.SCAN for this object at a random 16-bit delay below one game hour (getBaseTimeInterval()).
    onAddedToWorld() {
      super.onAddedToWorld();
      const now = this.world.getGameTimeValue();
      const baseInterval = getBaseTimeInterval();
      const jitter = randomBelow(baseInterval);
      const jitter16 = int16(jitter);
      const wakeTime = (now + jitter16) | 0;
      const wakeValue = wakeTime >>> 0;
      return this.world.scheduleEvent(this, MOBILE_EVENT.SCAN, wakeValue);
    }

    // Original: sub_439620 at 0x439620
    // MOBILE_EVENT.SCAN: while alive, scan the surroundings and reschedule after one game hour (getBaseTimeInterval()).
    onTimerEvent(eventCode: number) {
      if (uint16(eventCode) === MOBILE_EVENT.SCAN) {
        if (this.isAlive() !== 0) {
          this.scanSurroundings();
          const baseInterval = getBaseTimeInterval();
          const delay = baseInterval >>> 0;
          const now = this.world.getGameTimeValue();
          const wakeTime = addGameTime(now, delay);
          const wakeValue = wakeTime >>> 0;
          this.world.scheduleEvent(this, MOBILE_EVENT.SCAN, wakeValue);
        }
      }
      return 1;
    }

    // Original: sub_439690 at 0x439690
    // Detaches from the host, steps mobileCellPos by the direction table, attaches to the map object at the new
    // position. Returns 0x3c.
    /** Moves one cell in a DIRECTION, re-attaching to the new host; sets step timer. */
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
      const newHost = this.world.getObjectById(cellObjectId) as CStaticObject;
      this.hostObject = newHost;
      // attach to new host
      newHost.addOccupant(this);
      return 0x3c;
    }

    // Original: sub_439710 at 0x439710
    // Draws SELECTION_MARKER_SPRITE with frame selectionMarkerFrame and advances the frame until the last one.
    drawSelectionMarker(tileDrawer: CTileSet, x: number, y: number, unused: number) {
      if (this.selected !== 0) {
        if (this.isVisible() !== 0) {
          tileDrawer.drawSprite(SELECTION_MARKER_SPRITE, x, y, this.selectionMarkerFrame);
          const lastFrame = (tileDrawer.getTileFrameCount(SELECTION_MARKER_SPRITE) - 1) | 0;
          if (lastFrame > this.selectionMarkerFrame) {
            this.selectionMarkerFrame = (this.selectionMarkerFrame + 1) | 0;
          }
        }
      }
      return; // the original returns a stale value here
    }

    // Original: sub_439764 at 0x439764
    /** Per-tick update: decrements step countdown and advances the animation frame. */
    advanceAnimation(tileSet: CTileSet, force: number) {
      if (this.stepCountdown > 0) {
        this.stepCountdown = ((this.stepCountdown - 1) << 16) >> 16;
      }
      const spriteId = int16(this.getSpriteId());
      let result = this.getAnimationKind();
      if (int16(result) >= ANIMATION_KIND.WALKING || force !== 0) {   // every ANIMATION_KIND
        const nextFrame = (this.animFrame + 1) | 0;
        const frameCount = tileSet.getTileFrameCount(spriteId);
        result = idiv32(nextFrame, frameCount, 0x4397a9);
        this.animFrame = irem32(nextFrame, frameCount, 0x4397a9);
      }
      return result;
    }

    // Original: sub_4397b4 at 0x4397b4
    /** Draws the mobile's sprite at screen x,y with its movement offset. */
    drawMobile(tileSet: CTileSet, x: number, y: number, animate: number) {
      const baseY = (y + -8) | 0;
      const offset = this.getDrawOffset(0);
      const visible = this.isVisible();
      if (visible === 0) {
        return visible;
      }
      const frame = this.animFrame;
      const drawY = (baseY + offset.dy) | 0;
      const drawX = (x + offset.dx) | 0;
      const spriteId = int16(this.getSpriteId());
      return tileSet.drawSprite(spriteId, drawX, drawY, frame);
    }

    // Original: sub_423f80 at 0x423f80
    /** Constructor (CMobileObject). */
    initMobileObject(world: CWorld, host: CMapObject): this {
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
