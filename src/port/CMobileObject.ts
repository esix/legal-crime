// Base class for everything that moves around the map (extends CMapObject): the host object it stands in or rides
// in, its cell position, step countdown and animation frame.
// mobileCellPos is packed: low 16 bits x, high 16 bits y.
// Original: vtable 0x4809c0, size 0x3c (inferred).
// <imports>
import { NULL, highInt16, int16, irem32 } from "../runtime/mem.ts";
import { CMapObject, setClass } from "./classes.ts";
import { getMinutesPerHour } from "./gameTime.ts";
import { MAP_SPRITE } from "./hudIds.ts";
import { PLACEMENT_KIND } from "./ids.ts";
import { randomBelow } from "./random.ts";
import { scheduleAfter, scheduleFrom } from "./schedule.ts";
import { posX, posY, withPosX, withPosY } from "./world/pos.ts";
import type { PackedPos } from "./world/pos.ts";
// </imports>
import type { CCityBlock, CTileSet, CWorld } from "./classes.ts";

/**
 * Map step directions 0..3 (stepInDirection, chooseStepDirectionTowardGoal), named by the axis they move along.
 *
 * Source of truth: stepInDirection's direction table (DIRECTION_STEPS below) and the directions that
 * CWorld.chooseStepDirectionTowardGoal (world/pathfinding.ts) picks toward a goal.
 */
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
// stepInDirection's result: a step takes 60 game minutes (CMovementCommand schedules the next step that much later).
// Only a CCop, which has no stepInDirection of its own, gets it; CCharacter and CPoliceCar return their own durations.
const MOBILE_STEP_MINUTES = 60;

/**
 * The facing of a car (CPoliceCar.facing, CCadillac's walking actionState - 1), named by the axis it moves along:
 * 3 - DIRECTION for a police car.
 */
export const CAR_FACING = {
    Y_MINUS: 0,
    X_PLUS: 1,
    Y_PLUS: 2,
    X_MINUS: 3,
} as const;

/**
 * getAnimationKind results: how advanceAnimation animates a mobile and how drawMobile picks its frame.
 *
 * Source of truth: CMobileObject.advanceAnimation and the overrides of getAnimationKind and advanceAnimation
 * (CCharacter, character/animation.ts, CCadillac).
 */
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
    /** While alive, scan the surroundings and reschedule after one game hour (getMinutesPerHour()). */
    SCAN: 5,
} as const;

/**
 * Returns the draw offset of a car (CPoliceCar, CCadillac) stepping with a CAR_FACING (CPoliceCar.facing; CCadillac's
 * walking actionState - 1), from its step offsets stepX / stepY; null for any other facing.
 *
 * With fromOwnCell 0 a car in the first half of a step (stepX > 10) gets the offset from the cell it is leaving:
 * stepInDirection has already moved it to the cell it is entering, and stepX runs down to 0 with stepCountdown.
 *
 * Split from: CCadillac.getDrawOffset (sub_42f540) and CPoliceCar.getDrawOffset (sub_445a10), which each have a copy.
 */
export function carStepOffset(facing: number, stepX: number, stepY: number, fromOwnCell: number): { dx: number; dy: number } | null {
    let dx;
    let dy;
    switch (facing) {
        case CAR_FACING.X_MINUS:
            dx = (stepX - 12) | 0;
            dy = stepY;
            if (fromOwnCell === 0 && stepX > 10) {
                dx = (dx - 20) | 0;
                dy = (dy - 10) | 0;
            }
            return { dx, dy };
        case CAR_FACING.Y_PLUS:
            dx = (stepX + 11) | 0;
            dy = (-stepY) | 0;
            if (fromOwnCell === 0 && stepX > 10) {
                dx = (dx - 20) | 0;
                dy = (dy + 10) | 0;
            }
            return { dx, dy };
        case CAR_FACING.X_PLUS:
            dx = (-((stepX + 12) | 0)) | 0;
            dy = (-stepY) | 0;
            if (fromOwnCell === 0 && stepX > 10) {
                dx = (dx + 20) | 0;
                dy = (dy + 10) | 0;
            }
            return { dx, dy };
        case CAR_FACING.Y_MINUS:
            dx = (11 - stepX) | 0;
            dy = stepY;
            if (fromOwnCell === 0 && stepX > 10) {
                dx = (dx + 20) | 0;
                dy = (dy - 10) | 0;
            }
            return { dx, dy };
        default:
            return null;
    }
}

/**
 * Returns the distances of a car's cell to the right and bottom edges of its city block, and the block's width (x1 -
 * x0), from which carBlockSideOffset and the cadillac's sprite (character/sprites.ts) pick the side of the block the
 * car stands on.
 *
 * Split from: CCadillac.getDrawOffset (sub_42f540) and CPoliceCar.getDrawOffset (sub_445a10), by way of
 * carBlockSideOffset, and getSpriteId (sub_42d8d0), by way of cadillacSpriteId; the original computes them in each
 * place.
 */
export function carBlockEdgeDistances(car: CMobileObject): { toRight: number; toBottom: number; width: number } {
    // The parent block is always a CCityBlock. A null block crashes the original; here it throws.
    const block = car.hostObject.getParentBlock() as CCityBlock;
    // getBlockRect returns two packed words: xs = x0 | x1 << 16, ys = y0 | y1 << 16.
    const [rectXs, rectYs] = block.getBlockRect();
    const rightX = highInt16(rectXs);
    const toRight = (rightX - posX(car.mobileCellPos)) | 0;
    const toBottom = highInt16(rectYs) - posY(car.mobileCellPos);
    const width = (rightX - int16(rectXs)) | 0;
    return { toRight, toBottom, width };
}

/**
 * Returns the draw offset of a car that is not stepping: the side of its city block it stands on picks it, by comparing
 * the cell's distances to the block's right and bottom edges with the block width.
 *
 * The original's two branches compute the same distances from the same values.
 *
 * Split from: CCadillac.getDrawOffset (sub_42f540) and CPoliceCar.getDrawOffset (sub_445a10), which each have a copy.
 */
export function carBlockSideOffset(car: CMobileObject): { dx: number; dy: number } {
    const { toRight, toBottom, width } = carBlockEdgeDistances(car);
    let offsetRight;
    if (toRight > toBottom) {
        offsetRight = ((toRight + toBottom) | 0) >= width;
    } else {
        offsetRight = ((toRight + toBottom) | 0) < ((width + 1) | 0);
    }
    if (offsetRight) {
        return { dx: 11, dy: 0 };
    }
    return { dx: -12, dy: 0 };
}

export abstract class CMobileObject extends CMapObject {
    // The building, road or vehicle it stands or rides in. Never 0 for a live object: the constructors and
    // stepInDirection call its addOccupant at once, which crashes the original on a 0 host.
    hostObject: CMapObject = NULL;   // +0x28
    mobileCellPos: PackedPos = 0;    // +0x2c packed x | y << 16
    // Written (0; two 16-bit halves in the original) by the constructor, never read
    unused30 = 0;                    // +0x30
    stepCountdown = 0;               // +0x34 int16
    animFrame = 0;                   // +0x38

    // Original: sub_423f80 at 0x423f80
    /** Constructor (CMobileObject). */
    initMobileObject(world: CWorld, host: CMapObject): this {
        this.initMapObject(world);
        this.hostObject = host;
        this.stepCountdown = 0;
        setClass(this, CMobileObject);
        this.unused30 = 0;
        this.animFrame = 0;
        return this;
    }

    // Original: sub_423fd0 at 0x423fd0
    getPlacementKind(): number {
        return PLACEMENT_KIND.MOBILE;
    }

    // Original: sub_424040 at 0x424040
    isInRangeOfCell(cellPos: PackedPos): 0 | 1 {
        return 0;
    }

    // Original: sub_424080 at 0x424080
    /** Forwards to the host. */
    getParentBlock() {
        return this.hostObject.getParentBlock();
    }

    // Original: sub_4240b0 at 0x4240b0
    isMobileObject(): 0 | 1 {
        return 1;
    }

    // Original: sub_424100 at 0x424100
    /** Flashes on the minimap while in combat (isInCombat). */
    shouldFlashOnMinimap(): number {
        return this.isInCombat();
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
    }

    // Original: sub_4241f0 at 0x4241f0
    /**
     * Returns the pixel offset of the in-progress step: with fromOwnCell nonzero from the mobile's own cell
     * (getPosition), with 0 from the cell whose draw pass draws it (in a step's first half, the cell it is leaving).
     *
     * The base class has no step offset; fromOwnCell is not read. (The original stores the offsets through pointers.)
     */
    getDrawOffset(fromOwnCell: number): { dx: number; dy: number } {
        return { dx: 0, dy: 0 };
    }

    // Original: sub_424210 at 0x424210
    /** Animation class of the current state (ANIMATION_KIND); the base returns WALKING, so the frames loop. */
    getAnimationKind(): number {
        return ANIMATION_KIND.WALKING;
    }

    // Original: sub_424230 at 0x424230
    /** Returns the packed cell position. */
    getPosition(): PackedPos {
        return this.mobileCellPos;
    }

    // Original: sub_424250 at 0x424250
    /** Stores the packed {x,y} map cell position. */
    setCellPosition(packedPos: PackedPos) {
        const cellPos = packedPos | 0;
        this.mobileCellPos = cellPos;
    }

    // Original: sub_4395c0 at 0x4395c0
    /**
     * Schedules MOBILE_EVENT.SCAN for this object at a random 16-bit delay below one game hour (getMinutesPerHour()).
     */
    onAddedToWorld() {
        super.onAddedToWorld();
        const now = this.world.getGameTimeValue();
        const baseInterval = getMinutesPerHour();
        const jitter = randomBelow(baseInterval);
        const jitter16 = int16(jitter);
        scheduleFrom(this.world, this, MOBILE_EVENT.SCAN, now, jitter16);
    }

    // Original: sub_439620 at 0x439620
    /**
     * MOBILE_EVENT.SCAN: while alive, scan the surroundings and reschedule after one game hour (getMinutesPerHour()).
     */
    onTimerEvent(eventCode: number) {
        if (eventCode === MOBILE_EVENT.SCAN && this.isAlive()) {
            this.scanSurroundings();
            scheduleAfter(this.world, this, MOBILE_EVENT.SCAN, getMinutesPerHour());
        }
        return 1;
    }

    // Original: sub_439690 at 0x439690
    /**
     * Moves one cell in a DIRECTION, re-attaching to the new host; returns the step's duration in game minutes
     * (MOBILE_STEP_MINUTES).
     *
     * Leaves the host's occupants, steps mobileCellPos by the direction table and joins the occupants of the static
     * object at the new position. The step countdown is set by the overrides (CCharacter, CPoliceCar), not here.
     */
    stepInDirection(direction: number, unused: number) {
        // Original bug: for a direction outside 0..3 the original reads its x step past the x half and its y step into
        // the x half or past the table copy (stack garbage); here a read past the table throws.
        const tableStep = (index: number) => {
            if (index < 0 || index >= DIRECTION_STEPS.length) {
                throw new Error("CMobileObject.stepInDirection: index " + index + " outside DIRECTION_STEPS");
            }
            return DIRECTION_STEPS[index];
        };
        // detach from host
        const host = this.hostObject;
        host.removeOccupant(this);
        const dir = int16(direction);
        const stepX = tableStep(4 + dir);
        this.mobileCellPos = withPosX(this.mobileCellPos, posX(this.mobileCellPos) + stepX);
        const stepY = tableStep(dir);
        this.mobileCellPos = withPosY(this.mobileCellPos, posY(this.mobileCellPos) + stepY);
        const newHost = this.world.getStaticObjectAt(this.mobileCellPos);
        this.hostObject = newHost;
        // attach to new host
        newHost.addOccupant(this);
        return MOBILE_STEP_MINUTES;
    }

    // Original: sub_439710 at 0x439710
    /** Draws MAP_SPRITE.SELECTION_MARKER with frame selectionMarkerFrame and advances the frame until the last one. */
    drawSelectionMarker(tileDrawer: CTileSet, x: number, y: number, unused: number) {
        if (this.selected !== 0 && this.isVisible()) {
            tileDrawer.drawSprite(MAP_SPRITE.SELECTION_MARKER, x, y, this.selectionMarkerFrame);
            const lastFrame = (tileDrawer.getTileFrameCount(MAP_SPRITE.SELECTION_MARKER) - 1) | 0;
            if (lastFrame > this.selectionMarkerFrame) {
                this.selectionMarkerFrame = (this.selectionMarkerFrame + 1) | 0;
            }
        }
        return;
    }

    // Original: sub_439764 at 0x439764
    /** Per-tick update: decrements step countdown and advances the animation frame. */
    advanceAnimation(tileSet: CTileSet, force: number) {
        if (this.stepCountdown > 0) {
            this.stepCountdown = int16(this.stepCountdown - 1);
        }
        const spriteId = int16(this.getSpriteId());
        // The original tests the sign of the kind: true for every ANIMATION_KIND.
        if (int16(this.getAnimationKind()) >= 0 || force !== 0) {
            const nextFrame = (this.animFrame + 1) | 0;
            const frameCount = tileSet.getTileFrameCount(spriteId);
            this.animFrame = irem32(nextFrame, frameCount, 0x4397a9);
        }
    }

    // Original: sub_4397b4 at 0x4397b4
    /** Draws the mobile's sprite at screen x,y with its movement offset. */
    drawMobile(tileSet: CTileSet, x: number, y: number, animate: number) {
        const baseY = (y - 8) | 0;
        const offset = this.getDrawOffset(0);
        const visible = this.isVisible();
        if (!visible) {
            return;
        }
        const frame = this.animFrame;
        const drawY = (baseY + offset.dy) | 0;
        const drawX = (x + offset.dx) | 0;
        const spriteId = int16(this.getSpriteId());
        tileSet.drawSprite(spriteId, drawX, drawY, frame);
    }

}
