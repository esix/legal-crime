// CCharacter's animation and drawing: the per-tick frame advance (with the idle fidgets and voices) and drawing
// the unit, with the per-type attack frame tables and the death frame table.
// <imports>
import { int16, irem32 } from "../../runtime/mem.ts";
import { playGameSound } from "../app.ts";
import { ACTION_STATE, ANIMATION_KIND, SHOT_EFFECT } from "../classes.ts";
import { getAppTicksPerSecond, readTickCount } from "../gameTime.ts";
import { UNIT_TYPE } from "../ids.ts";
import { tickRandomCountdown } from "../random.ts";
import { SOUND } from "../soundIds.ts";
// </imports>
import type { CCharacter, CTileSet } from "../classes.ts";

// Attack animation frames of the thug, pistol man, Thompson man and hit man (drawMobile), indexed
// [ticksPerSecond][animFrame]; ticksPerSecond is always 3..10 (CApp clamps it), animFrame 0..9.
const ATTACK_FRAMES_THUG = [
    [], [], [],   // 0..2 never occur
    [1, 3, 4, 0, 0, 0, 0, 0, 0, 0],   // 3
    [0, 2, 3, 4, 0, 0, 0, 0, 0, 0],   // 4
    [0, 1, 2, 3, 4, 0, 0, 0, 0, 0],   // 5
    [0, 1, 2, 3, 4, 5, 0, 0, 0, 0],   // 6
    [0, 0, 1, 2, 3, 4, 5, 0, 0, 0],   // 7
    [0, 0, 1, 2, 3, 3, 4, 5, 0, 0],   // 8
    [0, 0, 1, 2, 3, 3, 4, 5, 5, 0],   // 9
    [0, 0, 1, 2, 2, 3, 3, 4, 5, 5],   // 10
];
const ATTACK_FRAMES_PISTOL_MAN = [
    [], [], [],   // 0..2 never occur
    [0, 2, 3, 0, 0, 0, 0, 0, 0, 0],   // 3
    [0, 1, 2, 3, 0, 0, 0, 0, 0, 0],   // 4
    [0, 1, 1, 2, 3, 0, 0, 0, 0, 0],   // 5
    [0, 0, 1, 1, 2, 3, 0, 0, 0, 0],   // 6
    [0, 0, 1, 1, 1, 2, 3, 0, 0, 0],   // 7
    [0, 0, 1, 1, 1, 2, 2, 3, 0, 0],   // 8
    [0, 0, 0, 1, 1, 1, 2, 2, 3, 0],   // 9
    [0, 0, 0, 1, 1, 1, 2, 2, 3, 3],   // 10
];
const ATTACK_FRAMES_THOMPSON_MAN = [
    [], [], [],   // 0..2 never occur
    [0, 4, 9, 0, 0, 0, 0, 0, 0, 0],   // 3
    [0, 4, 7, 9, 0, 0, 0, 0, 0, 0],   // 4
    [0, 3, 4, 7, 9, 0, 0, 0, 0, 0],   // 5
    [0, 2, 4, 6, 7, 9, 0, 0, 0, 0],   // 6
    [0, 2, 3, 4, 6, 7, 9, 0, 0, 0],   // 7
    [0, 2, 3, 4, 5, 6, 7, 9, 0, 0],   // 8
    [0, 1, 2, 3, 4, 5, 6, 7, 9, 0],   // 9
    [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],   // 10
];
const ATTACK_FRAMES_HITMAN = [
    [], [], [],   // 0..2 never occur
    [0, 2, 3, 0, 0, 0, 0, 0, 0, 0],   // 3
    [0, 1, 2, 3, 0, 0, 0, 0, 0, 0],   // 4
    [0, 1, 2, 3, 4, 0, 0, 0, 0, 0],   // 5
    [0, 0, 1, 2, 3, 4, 0, 0, 0, 0],   // 6
    [0, 0, 1, 1, 2, 3, 4, 0, 0, 0],   // 7
    [0, 0, 1, 1, 2, 2, 3, 4, 0, 0],   // 8
    [0, 0, 1, 1, 2, 2, 3, 3, 4, 0],   // 9
    [0, 0, 1, 1, 2, 2, 3, 3, 4, 4],   // 10
];
// Death animation frames, indexed [ticksPerSecond][animFrame]; animFrame is reset to 0 at death and stays <= 4.
const DEATH_FRAMES = [
    [], [], [],   // 0..2 never occur
    [0, 1, 1, 1, 1],   // 3
    [0, 1, 1, 1, 1],   // 4
    [0, 0, 1, 1, 1],   // 5
    [0, 0, 1, 1, 1],   // 6
    [0, 0, 1, 1, 1],   // 7
    [0, 0, 0, 1, 1],   // 8
    [0, 0, 0, 1, 1],   // 9
    [0, 0, 0, 1, 1],   // 10
];

// advanceAnimation's idle voices: first of five sounds per unit type 0..11 (a jump table in the original); other
// types use the thug's.
const IDLE_VOICE_SOUNDS = [
    SOUND.THUG_IDLE1, SOUND.PISTOL_IDLE1, SOUND.THOMPSON_IDLE1, SOUND.BOMBMAN_IDLE1, SOUND.SNIPER_IDLE1,
    SOUND.THUG_IDLE1, SOUND.THUG_IDLE1, SOUND.THUG_IDLE1, SOUND.SHOTGUN_IDLE1, SOUND.HITMAN_IDLE1, SOUND.THUG_IDLE1,
    SOUND.THIEF_IDLE1,
];

// Original: sub_42e660 at 0x42e660..0x42e8c5
/**
 * Animation tick: advances animFrame per animation class; idle units occasionally fidget and the local
 * player's idle units sometimes say a random line.
 */
export function advanceAnimation(character: CCharacter, tileSet: CTileSet, force: number): void {
    if (character.stepCountdown > 0) {
        character.stepCountdown = int16(character.stepCountdown - 1);
    }
    const spriteId = int16(character.getSpriteId());
    switch (int16(character.getAnimationKind())) {
        case ANIMATION_KIND.WALKING:          // 0x42e6a1: loop through the sprite's frames
            character.idleFidgetCount = 0;
            if (tileSet.getTileFrameCount(spriteId) > character.animFrame) {
                advanceTileFrame(character, tileSet, spriteId);
            } else {
                character.animFrame = 0;
            }
            return;
        case ANIMATION_KIND.ATTACKING: {      // 0x42e6be: steps once fireAnimCounter reaches the interval
            character.idleFidgetCount = 0;
            if (getAppTicksPerSecond() <= character.animFrame || int16(character.getFireInterval()) > character.fireAnimCounter) {
                character.animFrame = 0;
                return;
            }
            const ticksPerSecond = getAppTicksPerSecond();
            if (ticksPerSecond === ((character.animFrame + 1) | 0)) {
                character.fireAnimCounter = 0;
            }
            const nextFrame = (character.animFrame + 1) | 0;
            character.animFrame = nextFrame % getAppTicksPerSecond();
            return;
        }
        case ANIMATION_KIND.STANDING: {       // idle (0x42e712)
            const frameCount = tileSet.getTileFrameCount(spriteId);
            const frame = character.animFrame;
            if (!(frameCount > frame)) {
                character.animFrame = 0;
            } else if (frame <= 0) {
                startIdleFidget(character);
            } else if (force !== 0) {
                advanceTileFrame(character, tileSet, spriteId);
            }
            return;
        }
        case ANIMATION_KIND.DYING:            // 0x42e8a7: run up to frame 4 and stay there
            character.idleFidgetCount = 0;
            if (character.animFrame >= 4) {
                character.animFrame = 4;
            } else {
                character.animFrame = (character.animFrame + 1) | 0;
            }
            return;
        default:
            return;
    }
}

/** Steps animFrame to the next frame of the sprite, wrapping at its frame count (advanceAnimation, 0x42e73c). */
function advanceTileFrame(character: CCharacter, tileSet: CTileSet, spriteId: number) {
    const nextFrame = (character.animFrame + 1) | 0;
    character.animFrame = irem32(nextFrame, tileSet.getTileFrameCount(spriteId), 0x42e74e);
}

/**
 * Idle unit on frame 0 (advanceAnimation, 0x42e755): now and then starts a fidget. The fidget counter (reset by
 * the walking, attacking and dying animations) makes every 16th fidget in a row of a local player's unit play
 * one of its five idle voices.
 */
function startIdleFidget(character: CCharacter) {
    if (!tickRandomCountdown()) {
        return;
    }
    character.idleFidgetCount = int16(character.idleFidgetCount + 1);
    character.animFrame = 1;
    if (!character.isOwnedByLocalPlayer()) {
        return;
    }
    if (character.idleFidgetCount <= 15) {
        return;
    }
    character.idleFidgetCount = 0;
    const type = character.unitType;
    const firstSound = type >= 0 && type < IDLE_VOICE_SOUNDS.length ? IDLE_VOICE_SOUNDS[type] : SOUND.THUG_IDLE1;
    // (The original passes a register that is 0 here as the second argument.)
    playGameSound((((readTickCount() | 0) % 5) + firstSound) | 0, 0);
}

// Original: sub_42e8d0 at 0x42e8d0..0x42eb6b
/**
 * Draws the unit at (drawX, drawY) with its walk offset; attacking units pick their frame from the
 * per-type attack tables or the shot effect counter.
 *
 * animate is never read.
 */
export function drawMobile(character: CCharacter, tileSet: CTileSet, drawX: number, drawY: number, animate: number) {
    let baseY = drawY;
    if (character.getAnimationKind() === ANIMATION_KIND.DYING) {
        baseY = (baseY - 4) | 0;
    } else {
        baseY = (baseY - 8) | 0;
    }
    const offset = character.getDrawOffset(0);
    const visible = character.isVisible();
    if (!visible) {
        return;
    }
    let frame: number;
    let showsShotEffect = false;                // the sniper's and shotgun man's muzzle flash: frame = shotEffectFrame
    if (int16(character.getAnimationKind()) === ANIMATION_KIND.ATTACKING) {
        switch (character.unitType) {              // attacking: a jump table for types 0..9
            case UNIT_TYPE.THUG:                // 0x42e947
                frame = attackFrame(character, ATTACK_FRAMES_THUG);
                break;
            case UNIT_TYPE.PISTOL_MAN:          // 0x42e98b
                frame = attackFrame(character, ATTACK_FRAMES_PISTOL_MAN);
                break;
            case UNIT_TYPE.THOMPSON_MAN:        // 0x42e9cf
                frame = attackFrame(character, ATTACK_FRAMES_THOMPSON_MAN);
                break;
            case UNIT_TYPE.HITMAN:              // 0x42ea65
                frame = attackFrame(character, ATTACK_FRAMES_HITMAN);
                break;
            case UNIT_TYPE.SNIPER:              // 0x42ea13
                if (character.animFrame > 9) {
                    character.animFrame = 0;
                }
                if (character.shotEffectFrame > SHOT_EFFECT.SNIPER_LAST) {
                    character.shotEffectFrame = SHOT_EFFECT.NONE;
                }
                showsShotEffect = character.shotEffectFrame > 0;
                frame = showsShotEffect ? character.shotEffectFrame : 0;
                break;
            case UNIT_TYPE.SHOTGUN_MAN:         // 0x42eb14
                if (character.animFrame > 9) {
                    character.animFrame = 0;
                }
                if (character.shotEffectFrame > SHOT_EFFECT.SHOTGUN_LAST) {
                    character.shotEffectFrame = SHOT_EFFECT.NONE;
                }
                showsShotEffect = character.shotEffectFrame > 0;
                frame = showsShotEffect ? character.shotEffectFrame : 0;
                break;
            default:                            // 0x42eaea: the other types (and types past 9)
                frame = character.animFrame;
                break;
        }
    } else {
        // 0x42eaa6: dying units use the death table (the original's test includes state 0x1b here).
        const state = character.actionState;
        if (state < ACTION_STATE.DYING_FIRST || state > ACTION_STATE.GONE) {
            frame = character.animFrame;
        } else {
            frame = DEATH_FRAMES[getAppTicksPerSecond()][character.animFrame];
        }
    }
    // 0x42eb06 (0x42eb41 with the muzzle flash)
    const y = (baseY + offset.dy) | 0;
    const x = (drawX + offset.dx) | 0;
    const spriteId = character.getSpriteId();
    tileSet.drawSprite(int16(spriteId), x, y, frame);
    if (showsShotEffect) {
        character.shotEffectFrame = (character.shotEffectFrame + 1) | 0;
    }
}

/** drawMobile's attack frame from a per-type table, indexed [ticksPerSecond][animFrame]; animFrame wraps past 9. */
function attackFrame(character: CCharacter, frames: number[][]): number {
    if (character.animFrame > 9) {
        character.animFrame = 0;
    }
    return frames[getAppTicksPerSecond()][character.animFrame];
}
