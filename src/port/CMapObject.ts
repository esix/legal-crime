// Base class of every object placed on the map (units, vehicles, buildings, lots): owner, selection, hit points,
// relation of the local player to the owner, last-seen time, and the generic attack routine. Extends CGameObject.
// Most methods here are default implementations that subclasses override.
// Original: vtable 0x48b768, size 0x28.
// <imports>
import { fieldPtr, highInt16, int16, pack16, setHi16, setLo16, uint16 } from "../runtime/mem.ts";
import { add, fromDouble, fromInt32, sqrt, toFloat32, x87LtOrUnordered } from "../runtime/x87.ts";
import { clearGameHudButton, playGameSound } from "./app.ts";
import { CGameObject, setClass } from "./classes.ts";
import { pow } from "./crt.ts";
import { HUD_PORTRAIT, MAP_SPRITE } from "./hudIds.ts";
import { KIND, NOTIFY, RELATION } from "./ids.ts";
import { randomBelow } from "./random.ts";
import { SOUND } from "./soundIds.ts";
// </imports>
import type { CCharacter, CCityBlock, CCommand, CLocalPlayer, CMobileObject, CObList, CPlayer, CStaticObject, CTileSet, CWorld } from "./classes.ts";

/** playEventSound events. */
export const SOUND_EVENT = {
    /** The object was selected (setSelected): select.wav, or the unit's click voice. */
    SELECTED: 1,
    /** An order was given to the unit (CUnitOrderCommand.onBeforeIssue): the unit's order voice. */
    ORDER_ACK: 2,
} as const;
// lastSeenTime of an object never seen (the constructors' value): far enough in the past to be invisible.
export const NEVER_SEEN_TIME = -1000;
// Game minutes after markSeen during which an object stays visible (isVisible).
export const SEEN_VISIBLE_MINUTES = 0x3d;
/**
 * True when the two objects are within one cell: 1.0 >= from.getDistanceTo(to) as an ordered x87 compare (an unordered
 * distance counts as farther). The arrival tests of the commands and the cop use it.
 */
export function isWithinOneCell(from: CMapObject, to: CMapObject): boolean {
    const distance = from.getDistanceTo(to);
    const distanceFp = fromDouble(distance);  // float32 value, exact
    return !x87LtOrUnordered(fromInt32(1), distanceFp);
}

// vtable 0x48b768
export abstract class CMapObject extends CGameObject {
    // Set by the constructor. The default constructor leaves it as allocated, but only the map-object tag table's
    // factories use it, and nothing calls them.
    declare world: CWorld;
    declare selected: number;
    declare owner: CPlayer | 0;
    declare localRelation: number;      // RELATION of the local player to the owner
    declare lastSeenTime: number;
    declare hitPoints: number;
    declare selectionMarkerFrame: number;

    // Pure virtual in the original (null vtable slots 0 and 24).
    abstract getKind(): number;
    abstract getPosition(): number;

    // Original: sub_402930 at 0x402930
    /** Returns the selection flag. */
    isSelected() {
      return this.selected;
    }

    // Original: sub_402950 at 0x402950
    /** Returns the owning player. */
    getOwner() {
      return this.owner;
    }

    // Original: sub_4029d0 at 0x4029d0
    /** Returns 1 for mobile map objects (units, vehicles), 0 otherwise. */
    isMobileObject() {
      return 0;
    }

    // Original: sub_4029e0 at 0x4029e0
    /** Reacts to a notification event code sent by another object or player. */
    handleNotification(eventCode: number, sender: CPlayer | 0) {
      return; // the original returns a stale, unset value
    }

    // Original: sub_4029f0 at 0x4029f0
    /** Stores the command currently assigned to or targeting this object. */
    setCurrentCommand(command: CCommand | 0) {
      return; // the original returns a stale, unset value
    }

    // Original: sub_402a00 at 0x402a00
    /** Returns the command currently assigned to or targeting this object. */
    getCurrentCommand(): CCommand | 0 {
      return 0;
    }

    // Original: sub_402a10 at 0x402a10
    /**
     * Returns 1 if the HUD command needs a target cell: clicking its button arms the target cursor, and the next map
     * click calls issueCommandAtCell. At 0 a click issues the command at once to every selected object (issueCommand).
     * See gameScreen/mouse.ts and the hudIds.ts header.
     */
    needsTargetCell(commandId: number) {
      return 0;
    }

    // Original: sub_402a20 at 0x402a20
    /** Draws the command panel for a multi-object selection (no portrait). */
    drawGroupPanel(surface: CTileSet, shiftHeld: number) {
      return; // the original returns a stale, unset value
    }

    // Original: sub_402a30 at 0x402a30
    /** Returns the screen-space height used for mouse hit-testing. */
    getPickHeight() {
      return 0;
    }

    // Original: sub_402a40 at 0x402a40
    /** Executes a command-button request, creating and issuing a command object. */
    issueCommand(commandId: number) {
      return; // the original returns a stale, unset value
    }

    // Original: sub_402a50 at 0x402a50
    /** Executes a command targeting a map cell. */
    issueCommandAtCell(commandId: number, cellPos: number) {
      return; // the original returns a stale, unset value
    }

    // Original: sub_402a70 at 0x402a70
    /** Issues the default right-click order against a target object. */
    issueOrderOnTarget(target: CMapObject, modifier: number) {
      return; // the original returns a stale, unset value
    }

    // Original: sub_402a90 at 0x402a90
    /** Returns nonzero when the minimap marker should flash (e.g. under attack). */
    shouldFlashOnMinimap() {
      return 0;
    }

    // Original: sub_402aa0 at 0x402aa0
    /** Returns localRelation, the cached RELATION of the local player to the owner (see CPlayer.getRelation(other)). */
    getLocalRelation() {
      return this.localRelation;
    }

    // Original: sub_402ac0 at 0x402ac0
    /** Returns the sight radius in cells used for revealing. */
    getVisionRadius() {
      return 0;
    }

    // Original: sub_402ad0 at 0x402ad0
    /** Returns how many damage rolls one attack performs. */
    getShotsPerAttack() {
      return 0;
    }

    // Original: sub_402ae0 at 0x402ae0
    /** Returns the minimum damage dealt to the given target. */
    getMinDamage(target: CMapObject) {
      return 0;
    }

    // Original: sub_402af0 at 0x402af0
    /** Returns the maximum damage dealt to the given target. */
    getMaxDamage(target: CMapObject) {
      return 0;
    }

    // Original: sub_402b10 at 0x402b10
    /** Returns 1 if recently hit or currently fighting. */
    isInCombat() {
      return 0;
    }

    // Original: sub_402b20 at 0x402b20
    /** Returns the area-of-effect radius in cells for attacks. */
    getAttackRadius() {
      return 1;
    }

    // Original: sub_402b30 at 0x402b30
    /** Returns percent chance a shot lands on a random nearby cell. */
    getScatterChance() {
      return 0;
    }

    // Original: sub_402b40 at 0x402b40
    /** Returns the portrait/icon sprite index; defaults to getSpriteId. */
    getPortraitSprite() {
      return this.getSpriteId();
    }

    // Original: sub_424050 at 0x424050
    /** Adds a unit to this static object's occupant list. */
    addOccupant(occupant: CMobileObject) {
      return; // the original returns a stale, unset value
    }

    // Original: sub_424060 at 0x424060
    /** Removes a unit from this static object's occupant list. */
    removeOccupant(occupant: CGameObject) {   // CWorld passes a CGameObject-typed object
      return; // the original returns a stale, unset value
    }

    // Original: sub_424070 at 0x424070
    /** Returns the embedded list of the mobiles in the cell, else null. */
    getOccupantList(): CObList<CMobileObject> | 0 {
      return 0;
    }

    // Original: sub_4240a0 at 0x4240a0
    /** Returns 1 for static map objects (buildings, lots), 0 otherwise. */
    isStaticObject() {
      return 0;
    }

    // Original: sub_4240e0 at 0x4240e0
    /** Draws the object on the map view at screen x, y. */
    draw(tileDrawer: CTileSet, x: number, y: number, blockSpriteArg: number, animate: number) {
      return; // the original returns a stale, unset value
    }

    // Original: sub_4240f0 at 0x4240f0
    /** Draws just the current sprite (and first occupant) if visible. */
    drawSprite(tileDrawer: CTileSet, x: number, y: number) {
      return; // the original returns a stale, unset value
    }

    // Original: sub_424220 at 0x424220
    /** Periodic scan of nearby cells: reveals/marks seen objects and finds targets. */
    scanSurroundings() {
      return; // the original returns a stale, unset value
    }

    // Original: sub_4385d5 at 0x4385d5
    // Returns the argument.
    /** Sets the selection flag, playing the select sound and resetting the marker frame. */
    setSelected(selected: number): unknown {
      if (selected !== 0) {
        if (this.selected === 0) {
          this.playEventSound(SOUND_EVENT.SELECTED);
        }
      }
      this.selected = selected | 0;
      this.selectionMarkerFrame = 0;
      return selected;
    }

    // Original: sub_438605 at 0x438605
    // SOUND_EVENT.SELECTED plays select.wav.
    /** Plays the selection/acknowledgement sound for a SOUND_EVENT. */
    playEventSound(eventId: number): number | undefined {
      const eventCode = int16(eventId);
      if (eventCode === SOUND_EVENT.SELECTED) {
        playGameSound(SOUND.SELECT, 0);
        // Divergence: when the app object exists, the original returns whatever playGameSound left behind instead of
        // the event code, which cannot be represented. No caller reads the result for SOUND_EVENT.SELECTED.
        return eventCode;
      }
      return eventCode;
    }

    // Original: sub_438623 at 0x438623
    /** Returns the Chicago.tile sprite index for the current state. */
    getSpriteId() {
      return 0;
    }

    // Original: sub_438630 at 0x438630
    // Recomputes localRelation: SELF when the object is a KIND.CHARACTER owned by the local player, else UNSEEN.
    // Returns the last value computed (the kind, or the local player).
    onAddedToWorld() {
      let result: any = this.getKind();   // any: the kind, then the local player
      if (result === KIND.CHARACTER) {
        result = this.world.getLocalPlayer();
        if (result === this.owner) {
          this.localRelation = RELATION.SELF;
          return result;
        }
      }
      this.localRelation = RELATION.UNSEEN;
      return result;
    }

    // Original: sub_438661 at 0x438661
    // Removes the object from the world lists; if it was selected, notifies the world (NOTIFY.SELECTION_REMOVED).
    onRemovedFromWorld(): unknown {
      super.onRemovedFromWorld();
      let result: unknown = this.isSelected();   // the flag, or the notify callback's result
      if (result) {
        result = this.world.invokeNotifyCallback(0, NOTIFY.SELECTION_REMOVED);
      }
      return result;
    }

    // Original: sub_438690 at 0x438690
    // When the owner changes to the local player, the relation is recomputed.
    /** Changes the owning player and refreshes relation/notifications. */
    setOwner(owner: CPlayer | 0): unknown {
      if (this.owner === owner) {
        // Divergence: the original returns a pointer to the owner field on this path; the port returns a FieldPtr to
        // it (+0x14). No caller was found to read it.
        return fieldPtr(this, 0x14);
      }
      this.owner = owner;
      let result: CLocalPlayer | 0 | number = this.world.getLocalPlayer();
      if (result === this.owner) {
        result = this.updateRelation();
      }
      return result;
    }

    // Original: sub_4386d0 at 0x4386d0
    /** Recomputes the local player's relation to the owner. */
    updateRelation() {
      const localPlayer = this.world.getLocalPlayer() as CLocalPlayer;
      const relation = localPlayer.getRelation(this.owner);
      this.localRelation = relation | 0;
      return relation;
    }

    // Original: sub_4386f5 at 0x4386f5
    // Forwards to the base class.
    notifyChange(changeFlags: number) {
      return super.notifyChange(changeFlags);
    }

    // Original: sub_438710 at 0x438710
    // The delta is int16. A dead object (HP 0) is not changed. Hit points are read as signed 16-bit here.
    /** Adds a signed HP delta clamped to [0, max]; calls onDestroyed at 0. */
    adjustHitPoints(delta: number, source: CMapObject | 0) {
      const delta16 = int16(delta);
      if ((this.hitPoints & 0xffff) === 0) {
        return; // the original returns a stale, unset value
      }
      const newHp = int16(this.hitPoints) + delta16;
      if (newHp < 0) {
        this.hitPoints = 0;
      } else {
        const sumHp = int16(this.hitPoints) + delta16;
        const maxHp = int16(this.getMaxHitPoints());
        if (sumHp > maxHp) {
          this.hitPoints = this.getMaxHitPoints() & 0xffff;
        } else {
          this.hitPoints = (this.hitPoints + delta16) & 0xffff;
        }
      }
      if ((this.hitPoints & 0xffff) === 0) {
        this.onDestroyed(source);
      }
      return; // the original returns a stale, unset value
    }

    // Original: sub_4387a2 at 0x4387a2
    // Returns 1 while hit points are non-zero.
    isAlive() {
      const hp = this.hitPoints & 0xffff;
      return hp !== 0 ? 1 : 0;
    }

    // Original: sub_4387c0 at 0x4387c0
    /** Returns current hit points. */
    getHitPoints() {
      return uint16(this.hitPoints);
    }

    // Original: sub_4387d2 at 0x4387d2
    /** Returns maximum hit points. */
    getMaxHitPoints() {
      return 0;
    }

    // Original: sub_4387e0 at 0x4387e0
    // The base version just sets hit points to 1. Returns this (no caller reads the result).
    /** Handles death/destruction when HP reaches zero. */
    onDestroyed(killer: CMapObject | 0): unknown {
      this.hitPoints = 1;
      return this;
    }

    // Original: sub_4387f6 at 0x4387f6
    // sqrt(pow(dx, 2) + pow(dy, 2)) rounded to float32. Positions are packed int16 {x, y}. (The original stores the
    // distance through a pointer and returns the pointer.)
    /** Returns the cell distance to another object. */
    getDistanceTo(other: CMapObject): number {
      const otherPos = other.getPosition();
      const ownPos = this.getPosition();
      const dx = int16(otherPos) - int16(ownPos);
      const dxSquared = pow(dx, 2.0);
      const dy = highInt16(otherPos) - highInt16(ownPos);
      const dySquared = pow(dy, 2.0);
      // x87 add: one rounding
      const distance = sqrt(add(dySquared, dxSquared));
      // one rounding to float32
      return toFloat32(distance);
    }

    // Original: sub_438873 at 0x438873
    // Repeats max(1, getShotsPerAttack()) times: for every offset (dx, dy) in [1-r, r-1]^2 with
    // r = getAttackRadius(), takes the cell at target position + (dx, dy). If the cell is on the map, its object
    // (or its first occupant, if any) is the victim; with chance rand(100) < getScatterChance() the victim is
    // re-chosen at a random neighbouring cell (rand(3)-1 offsets) different from this object's position. Then,
    // unless the victim is this object or rand(100) > getHitChance(distance), the victim's hit points are
    // adjusted by -min - rand(max - min), from this attacker's getMinDamage(victim) / getMaxDamage(victim).
    /** Performs an attack volley against the target and its area. */
    attack(target: CMapObject): unknown {
      let shotsLeft = int16(this.getShotsPerAttack());
      if (shotsLeft < 1) {
        shotsLeft = 1;
      }
      let shotCounter = shotsLeft;
      shotsLeft = int16(shotsLeft - 1);
      while (shotCounter !== 0) {
        const radiusMin = int16(-((this.getAttackRadius() + 0xffff) | 0));
        let offsetX = radiusMin;
        const radiusMax = int16(this.getAttackRadius() + 0xffff);
        if (radiusMax >= radiusMin) {
          for (;;) {
            let offsetY = radiusMin;
            if (radiusMin <= radiusMax) {
              do {
                let cellPos = target.getPosition();
                // x += outer offset
                cellPos = setLo16(cellPos, int16(cellPos) + offsetX);
                // y += inner offset
                cellPos = setHi16(cellPos, highInt16(cellPos) + offsetY);
                if (this.world.isCellInMapBounds(cellPos)) {
                  const cellObjectId = this.world.getCellObjectId(cellPos);
                  // The cell's static object, then the mobile in it. The cell grid only ever holds static objects
                  // (buildings, roads, lots, HQ, police, businesses), which all share the same getFirstOccupant.
                  let victim: CMapObject = this.world.getObjectById(cellObjectId) as CStaticObject;
                  if ((victim as CStaticObject).getFirstOccupant()) {
                    victim = (victim as CStaticObject).getFirstOccupant() as CMobileObject;
                  }
                  const scatterRoll = randomBelow(0x64);
                  const scatterChance = this.getScatterChance();
                  if (int16(scatterRoll) < int16(scatterChance)) {
                    const aimPos = cellPos;
                    let found = 0;
                    let scatterX = 0;                   // x of the candidate cell
                    let scatterY = 0;                   // y of the candidate cell
                    do {
                      scatterX = int16(randomBelow(3) + aimPos + 0xffff);
                      scatterY = int16(randomBelow(3) + highInt16(aimPos) + 0xffff);
                      if (this.world.isCellInMapBounds(pack16(scatterX, scatterY))) {
                        const ownPos = this.getPosition();
                        if (int16(ownPos) !== scatterX) {
                          found = 1;
                        } else {
                          const ownPos2 = this.getPosition();
                          if (highInt16(ownPos2) !== scatterY) {
                            found = 1;
                          }
                        }
                      }
                    } while (found === 0);
                    // always true here
                    if (found !== 0) {
                      const scatterObjectId = this.world.getCellObjectId(pack16(scatterX, scatterY));
                      victim = this.world.getObjectById(scatterObjectId) as CStaticObject;
                      if ((victim as CStaticObject).getFirstOccupant()) {
                        victim = (victim as CStaticObject).getFirstOccupant() as CMobileObject;
                      }
                    }
                  }
                  const dist = this.getDistanceTo(victim);
                  if (victim !== this) {
                    const hitRoll = randomBelow(0x64);
                    const hitChance = this.getHitChance(dist);
                    if (!(int16(hitRoll) > int16(hitChance))) {
                      // damage = min + rand(max - min)
                      const negMinDamage = (-this.getMinDamage(victim)) | 0;
                      const damageRange = (this.getMaxDamage(victim) - this.getMinDamage(victim)) | 0;
                      const delta = (negMinDamage - randomBelow(damageRange)) | 0;
                      // The attacker is a unit or a business.
                      victim.adjustHitPoints(delta, this);
                    }
                  }
                }
                offsetY = int16(offsetY + 1);
              } while (offsetY <= radiusMax);
            }
            offsetX = int16(offsetX + 1);
            if (offsetX > radiusMax) {
              break;
            }
          }
        }
        shotCounter = shotsLeft;
        shotsLeft = int16(shotsLeft - 1);
      }
      // Divergence: the original returns 0 in the low 16 bits and stale upper 16 bits from an earlier call. No caller
      // reads it.
      return 0;
    }

    // Original: sub_438af7 at 0x438af7
    /** Returns 1 if the target is visible, alive and within attack range. */
    isTargetInRange(target: CMapObject | 0) {
      return 0;
    }

    // Original: sub_438b00 at 0x438b00
    // Clears the six HUD buttons and draws the object's sprite. shiftHeld is never read.
    drawInfoPanel(surface: CTileSet, shiftHeld: number) {
      let buttonIndex = 0;
      do {
        clearGameHudButton(int16(buttonIndex));
        buttonIndex = (buttonIndex + 1) & 0xffff;
      } while (buttonIndex < 6);
      const spriteId = this.getSpriteId();
      return surface.drawSprite(int16(spriteId), HUD_PORTRAIT.X, HUD_PORTRAIT.Y, -1);
    }

    // Original: sub_438b50 at 0x438b50
    /** Records the current world tick as last-seen time. */
    markSeen() {
      const now = this.world.getGameTimeValue();
      this.lastSeenTime = now | 0;
      return now;
    }

    // Original: sub_438b80 at 0x438b80
    /** True if seen within the last SEEN_VISIBLE_MINUTES (61) game minutes or owned by the local player. */
    isVisible() {
      const now = this.world.getGameTimeValue();
      const visibleUntil = (this.lastSeenTime + SEEN_VISIBLE_MINUTES) | 0;
      if ((now | 0) < visibleUntil) {
        return 1;
      }
      if (this.world.getLocalPlayer() === this.owner) {
        return 1;
      }
      return 0;
    }

    // Original: sub_439810 at 0x439810
    /** Returns the city block containing this object (mobiles ask their host). */
    getParentBlock(): CCityBlock | 0 {
      return 0;
    }

    // Original: sub_439820 at 0x439820
    /** Draws and animates the selection marker sprite (MAP_SPRITE.SELECTION_MARKER) when selected. */
    drawSelectionMarker(tileDrawer: CTileSet, x: number, y: number, unused: number) {
      return; // the original returns a stale, unset value
    }

    // Original: sub_402970 at 0x402970
    /** Whether a cop at the cell is in range of this object (the HQ: closer than 2.1; mobile objects: never). */
    isInRangeOfCell(cellPos: number) {
      return 1;
    }

    // Original: sub_402b00 at 0x402b00
    /** Returns hit chance percent at the given distance. */
    getHitChance(distance: number) {
      return -1;
    }

    // Original: sub_438560 at 0x438560
    /** Constructor (CMapObject). */
    initMapObject(world: CWorld): this {
      this.initGameObject(world);
      setClass(this, CMapObject);
      this.selected = 0;
      this.owner = 0;                  // NULL owner
      this.localRelation = RELATION.UNSEEN;
      this.hitPoints = 0;
      this.lastSeenTime = NEVER_SEEN_TIME;
      this.selectionMarkerFrame = 0;
      return this;
    }

    // Original: sub_4385a0 at 0x4385a0
    // Deserialisation path: world and auxFlag are left as allocated.
    /** Default constructor (CMapObject). */
    initMapObjectDefault(): this {
      this.initGameObjectDefault();
      setClass(this, CMapObject);
      this.selected = 0;
      this.owner = 0;                  // NULL owner
      this.localRelation = RELATION.UNSEEN;
      this.hitPoints = 0;
      this.lastSeenTime = NEVER_SEEN_TIME;
      this.selectionMarkerFrame = 0;
      return this;
    }

}

