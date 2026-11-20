// A police car driving along the roads; it can blink on the minimap. Extends CMobileObject.
// mobileCellPos is packed: low 16 bits x, high 16 bits y. facing is a CAR_FACING.
// Original: vtable 0x48d928, size 0x44.
// <imports>
import { G } from "../runtime/globals.ts";
import { int16 } from "../runtime/mem.ts";
import { CAR_FACING, CMobileObject, DIRECTION, carBlockSideOffset, carStepOffset, setClass } from "./classes.ts";
import { getAppTicksPerSecond } from "./gameTime.ts";
import { KIND } from "./ids.ts";
import { TEXT_GROUP } from "./textGroups.ts";
import type { CMapObject, CTileSet, CWorld } from "./classes.ts";
// </imports>

// getSpriteId: the sprite for facing 0..3 (a jump table in the original); other facings use the facing-1 sprite.
const FACING_SPRITES = [0xacd, 0xacc, 0xacf, 0xace];
const OTHER_FACING_SPRITE = 0xacc;
// stepInDirection's result: one step of a police car takes 20 game minutes (CMovementCommand schedules the next step
// that much later).
const POLICE_CAR_STEP_MINUTES = 20;

// vtable 0x48d928
export class CPoliceCar extends CMobileObject {
    isMinimapFlashing = 0;   // +0x3c
    facing = 0;              // +0x40 a CAR_FACING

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

    // Original: sub_445a10 at 0x445a10..0x445bb2
    /** Draw offset for the facing direction. */
    getDrawOffset(fromOwnCell: number): { dx: number; dy: number } {
        this.animFrame = (1 - this.animFrame) | 0;
        // The divisors are never 0: getAppTicksPerSecond always returns a value in 3..10.
        const stepX = (Math.imul(this.stepCountdown, 20) / getAppTicksPerSecond()) | 0;
        const stepY = (Math.imul(this.stepCountdown, 10) / getAppTicksPerSecond()) | 0;
        // (A jump table for facings 0..3 in the original.)
        const stepOffset = carStepOffset(this.facing, stepX, stepY, fromOwnCell);
        if (stepOffset !== null) {
            return stepOffset;
        }
        // Facing outside 0..3 (stepInDirection never sets one).
        return carBlockSideOffset(this);
    }

    // Original: sub_445bb4 at 0x445bb4
    /** Sprite base for the facing direction. */
    getSpriteId() {
        const dir = this.facing;
        return dir >= 0 && dir < FACING_SPRITES.length ? FACING_SPRITES[dir] : OTHER_FACING_SPRITE;
    }

    // Original: sub_445bf6 at 0x445bf6
    /**
     * Starts one step in a DIRECTION; returns its duration in game minutes (POLICE_CAR_STEP_MINUTES).
     *
     * Only the low 16 bits of direction are used, signed. Sets the facing and starts the step countdown at the app's
     * ticks per second, then moves to the next cell (CMobileObject.stepInDirection). unused is only passed on.
     * Another direction sets facing X_PLUS and countdown 0, and then the base step reads outside its direction table
     * (the Original bug note there): the original steps by whatever it reads, the port throws partway, after the car
     * has left its host's occupants.
     */
    stepInDirection(direction: number, unused: number) {
        const dir = int16(direction);
        // (A jump table for directions 0..3 in the original.) The facing is 3 - direction.
        switch (dir) {
            case DIRECTION.X_MINUS:
                this.facing = CAR_FACING.X_MINUS;
                this.stepCountdown = int16(getAppTicksPerSecond());
                break;
            case DIRECTION.Y_PLUS:
                this.facing = CAR_FACING.Y_PLUS;
                this.stepCountdown = int16(getAppTicksPerSecond());
                break;
            case DIRECTION.X_PLUS:
                this.facing = CAR_FACING.X_PLUS;
                this.stepCountdown = int16(getAppTicksPerSecond());
                break;
            case DIRECTION.Y_MINUS:
                this.facing = CAR_FACING.Y_MINUS;
                this.stepCountdown = int16(getAppTicksPerSecond());
                break;
            default:
                this.facing = CAR_FACING.X_PLUS;
                this.stepCountdown = 0;
                break;
        }
        super.stepInDirection(direction, unused);
        return POLICE_CAR_STEP_MINUTES;
    }

    // Original: sub_445c80 at 0x445c80
    /**
     * Animation tick.
     *
     * Neither argument is used.
     */
    advanceAnimation(tileSet: CTileSet, force: number) {
        if (this.stepCountdown > 0) {
            this.stepCountdown = int16(this.stepCountdown - 3);
            if (this.stepCountdown < 0) {
                this.stepCountdown = 0;
            }
        }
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
    /** Flashes on the minimap while isMinimapFlashing is set. */
    shouldFlashOnMinimap() {
        return this.isMinimapFlashing;
    }

    // Original: sub_4466b0 at 0x4466b0
    /** Sets the minimap flag; when nonzero the minimap draws this vehicle blinking. */
    setMinimapFlash(flashing: number) {
        this.isMinimapFlashing = flashing | 0;
    }
}
