// CCharacter's sprite choice: the sprite a unit shows for its state (dying, idle, walking or attacking), by
// how the local player sees it (own, ally or enemy) and by its unit type.
// <imports>
import { highInt16, int16 } from "../../runtime/mem.ts";
import { ACTION_STATE } from "../classes.ts";
import { RELATION } from "../ids.ts";
// </imports>
import type { CCharacter, CCityBlock, CLocalPlayer } from "../classes.ts";

// getSpriteId's sprite tables, one per jump table of the original (its address noted), indexed by unit type. A type
// past the end of `byType` (or negative) uses `other`. An entry is a sprite id, a [withMoney, withoutMoney] pair
// picked by carriedMoney, CADILLAC (the facing sprite from cadillacSpriteId) or, in IDLE_SPRITES only,
// USE_WALK_SPRITE.
type SpriteEntry = number | readonly [withMoney: number, withoutMoney: number];
interface SpriteTable {
    readonly byType: readonly SpriteEntry[];
    readonly other: number;
}
/** How the local player sees a unit: its own (or a disguised unit), an ally's or an enemy's. */
type SpriteView = "own" | "ally" | "enemy";
const CADILLAC = -1;
const USE_WALK_SPRITE = -2;   // the collector without an order is drawn with its walking sprite
// First of the cadillac's four facing sprites, per view.
const CADILLAC_SPRITES: Record<SpriteView, number> = { own: 0xaeb, ally: 0xaf3, enemy: 0xaef };
// Dying units (actionState 0xc..0x1a).
const DEATH_SPRITES: Record<SpriteView, SpriteTable> = {
    own: {   // 0x42e280
        byType: [0x9fe, 0x9ff, 0xa6f, 0xa70, 0xa71, CADILLAC, 0xaeb, [0x9fc, 0x9fd], 0xaac, 0xaaf, 0x9fd, [0x9fc, 0x9fd], 0xdce],
        other: 0x9fd,
    },
    ally: {   // 0x42dd5a
        byType: [0xa26, 0xa27, 0xa75, 0xa76, 0xa77, CADILLAC, 0xaf3, [0xa24, 0xa25], 0xaae, 0xab1, 0xa25, [0xa24, 0xa25]],
        other: 0xa25,
    },
    enemy: {   // 0x42dfcd
        byType: [0xa02, 0xa03, 0xa72, 0xa73, 0xa74, CADILLAC, 0xaef, [0xa00, 0xa01], 0xaad, 0xab0, 0xa01, [0xa00, 0xa01], 0xdcd],
        other: 0xa01,
    },
};
// Living units without an order that are not attacking. The sprite does not depend on the direction.
const IDLE_SPRITES: Record<SpriteView, SpriteTable> = {
    own: {   // 0x42d93e
        byType: [0xa2e, 0xa28, 0xa49, 0xa2b, 0xa58, CADILLAC, 0xaeb, USE_WALK_SPRITE, 0xa9a, 0xa9d, 0xa2e, 0xd8e, 0xdcf],
        other: 0xa2e,
    },
    ally: {   // 0x42da11
        byType: [0xa30, 0xa2a, 0xa4b, 0xa2d, 0xa5a, CADILLAC, 0xaf3, USE_WALK_SPRITE, 0xa9c, 0xa9f, 0xa30, 0xd90, 0xdc7],
        other: 0xa30,
    },
    enemy: {   // 0x42da4a
        byType: [0xa2f, 0xa29, 0xa4a, 0xa2c, 0xa59, CADILLAC, 0xaef, USE_WALK_SPRITE, 0xa9b, 0xa9e, 0xa2f, 0xd8f, 0xdd0],
        other: 0xa2f,
    },
};
// Units with an order (or idle collectors): first of the four walking sprites, the direction (0..3) is added.
const WALK_SPRITES: Record<SpriteView, SpriteTable> = {
    own: {   // 0x42da86; 0x23 and 0x27 are what the original adds (byte-checked)
        byType: [0x23, 0x9dc, 0x27, 0x9e4, 0x9b8, 0xaeb, 0xaeb, [0x9d4, 0x9f4], 0xa82, 0xa8e, 0x23, [0x9d4, 0x9f4], 0xdbe],
        other: 0x23,
    },
    ally: {   // 0x42e332 (ally side)
        byType: [0xa04, 0xa14, 0xa08, 0xa18, 0xa0c, 0xaf3, 0xaf3, [0xa10, 0xa20], 0xa8a, 0xa96, 0xa04, [0xa10, 0xa20], 0xdc2],
        other: 0xa04,
    },
    enemy: {   // 0x42e332 (enemy side)
        byType: [0x9bc, 0x9e0, 0x9c0, 0x9e8, 0x9c4, 0xaef, 0xaef, [0x9d8, 0x9f8], 0xa86, 0xa92, 0x9bc, [0x9d8, 0x9f8], 0xdc2],
        other: 0x9bc,
    },
};
// Attacking units (actionState 5..8): first of the four attack sprites, the direction (0..3) is added.
const ATTACK_SPRITES: Record<SpriteView, SpriteTable> = {
    own: {   // 0x42df0d
        byType: [0xa31, 0x9ec, 0xa3d, 0x9e4, 0xa4c, 0xaeb, 0xaeb, 0x23, 0xaa0, 0xab4, 0x23, 0xab4],
        other: 0x23,
    },
    ally: {   // 0x42db66
        byType: [0xa39, 0xa1c, 0xa45, 0xa18, 0xa54, 0xaf3, 0xaf3, 0xa04, 0xaa8, 0xabc, 0xa04, 0xabc],
        other: 0xa04,
    },
    enemy: {   // 0x42dbc5
        byType: [0xa35, 0x9f0, 0xa41, 0x9e8, 0xa50, 0xaef, 0xaef, 0x9bc, 0xaa4, 0xab8, 0x9bc, 0xab8],
        other: 0x9bc,
    },
};

// Original: sub_42d8d0 at 0x42d8d0..0x42e380
// Sprite index for the current state: picks one of the sprite tables above by the state (dying, idle, walking,
// attacking) and by how the local player sees the unit, then looks up the unit type.
export function getSpriteId(character: CCharacter) {
  // Facing offset of the walking and attacking sprites, in the sprite sheets' facing order (not a DIRECTION)
  // (0x42d8d0: a jump table on actionState - 1 for states 1..8; actionState is always an int32, so the switch on the
  // state itself matches it).
  let facingOffset = 0;
  let attacking = 0;
  switch (character.actionState) {
    case ACTION_STATE.WALK_Y_MINUS: facingOffset = 1; break;
    case ACTION_STATE.WALK_Y_PLUS: facingOffset = 3; break;
    case ACTION_STATE.WALK_X_MINUS: facingOffset = 2; break;
    case ACTION_STATE.ATTACK_Y_MINUS: facingOffset = 1; attacking = 1; break;
    case ACTION_STATE.ATTACK_X_PLUS: attacking = 1; break;
    case ACTION_STATE.ATTACK_Y_PLUS: facingOffset = 3; attacking = 1; break;
    case ACTION_STATE.ATTACK_X_MINUS: facingOffset = 2; attacking = 1; break;
    default:                                            // WALK_X_PLUS and states outside 1..8 (0x42e249)
      if (character.actionState >= ACTION_STATE.DYING_FIRST && character.actionState < ACTION_STATE.GONE) {
        return spriteFromTable(character, DEATH_SPRITES, getSpriteView(character));
      }
  }
  if (character.currentCommand === 0 && attacking === 0) {   // 0x42d907
    const sprite = spriteFromTable(character, IDLE_SPRITES, getSpriteView(character));
    if (sprite !== USE_WALK_SPRITE) {
      return sprite;
    }
  }
  // 0x42da67
  const view = getSpriteView(character);
  const first = spriteFromTable(character, attacking !== 0 ? ATTACK_SPRITES : WALK_SPRITES, view);
  // Divergence: the original sets only the low 16 bits of the result and leaves the upper bits stale; the port
  // returns the 16-bit value (callers sign-extend it).
  return int16(first + facingOffset) & 0xffff;
}

/** How the local player sees this unit (getSpriteId): a disguised enemy looks like one of its own. */
function getSpriteView(character: CCharacter): SpriteView {
  if (character.world.getLocalPlayer() === character.owner || character.isDisguised() !== 0) {
    return "own";
  }
  return (character.world.getLocalPlayer() as CLocalPlayer).getRelation(character.owner) === RELATION.ALLY ? "ally" : "enemy";
}

/** Looks up this unit's type in one of getSpriteId's tables for the given view. */
function spriteFromTable(character: CCharacter, tables: Record<SpriteView, SpriteTable>, view: SpriteView): number {
  const table = tables[view];
  const type = character.unitType;
  const entry = type >= 0 && type < table.byType.length ? table.byType[type] : table.other;
  if (entry === CADILLAC) {
    return cadillacSpriteId(character, CADILLAC_SPRITES[view]);
  }
  if (typeof entry === "number") {
    return entry;
  }
  return character.carriedMoney !== 0 ? entry[0] : entry[1];
}

/**
 * The cadillac's sprite: one of four facings, first..first + 3, chosen by comparing the cell's distances to the
 * right and bottom edges of its city block with the block's width.
 */
function cadillacSpriteId(character: CCharacter, first: number): number {
  const block = character.hostObject.getParentBlock() as CCityBlock;
  // block is always a CCityBlock (the parent block is only ever set to one). A null parent crashes the
  // original and throws here.
  const [rectLo, rectHi] = block.getBlockRect();   // packed x0 | x1 << 16, y0 | y1 << 16
  const x1 = highInt16(rectLo);
  const toRight = (x1 - int16(character.mobileCellPos)) | 0;
  const toBottom = highInt16(rectHi) - highInt16(character.mobileCellPos);
  const sum = (toRight + toBottom) | 0;
  const widthMinusOne = (x1 - int16(rectLo)) | 0;
  if (toRight <= toBottom) {
    return sum < ((widthMinusOne + 1) | 0) ? first + 1 : first + 2;
  }
  return sum < widthMinusOne ? first : first + 3;
}
