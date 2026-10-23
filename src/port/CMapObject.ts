// Base class of every object placed on the map (units, vehicles, buildings, lots): owner, selection, hit points,
// relation of the local player to the owner, last-seen time, and the generic attack routine. Extends CGameObject.
// Most methods here are default implementations that subclasses override.
// Original: vtable 0x48b768, size 0x28.
// <imports>
import { fieldPtr, highInt16, int16, localRef, pack16, setHi16, setLo16, ugt, uint16 } from "../runtime/mem.js";
import { add, sqrt, toFloat32 } from "../runtime/x87.js";
import { clearGameHudButton, playGameSound } from "./app.js";
import { CGameObject, CPtr, randomBelow, setClass } from "./classes.ts";
import { pow } from "./crt.js";
// </imports>
import type { CCharacter, CWorld } from "./classes.ts";
import type { Ref } from "../runtime/types.ts";

// vtable 0x48b768
export class CMapObject extends CGameObject {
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
    handleNotification(eventCode: any, sender: any) {
        return; // the original returns a stale, unset value
    }

    // Original: sub_4029f0 at 0x4029f0
    /** Stores the command currently assigned to or targeting this object. */
    setCurrentCommand(command: any) {
        return; // the original returns a stale, unset value
    }

    // Original: sub_402a00 at 0x402a00
    /** Returns the command currently assigned to or targeting this object. */
    getCurrentCommand() {
        return 0;
    }

    // Original: sub_402a10 at 0x402a10
    /** Returns whether the given command button is available. */
    isCommandEnabled(commandId: any) {
        return 0;
    }

    // Original: sub_402a20 at 0x402a20
    /** Draws the command panel for a multi-object selection (no portrait). */
    drawGroupPanel(surface: any, shiftHeld: any) {
        return; // the original returns a stale, unset value
    }

    // Original: sub_402a30 at 0x402a30
    /** Returns the screen-space height used for mouse hit-testing. */
    getPickHeight() {
        return 0;
    }

    // Original: sub_402a40 at 0x402a40
    /** Executes a command-button request, creating and issuing a command object. */
    issueCommand(commandId: any) {
        return; // the original returns a stale, unset value
    }

    // Original: sub_402a50 at 0x402a50
    /** Executes a command targeting a map cell. */
    issueCommandAtCell(commandId: any, cellPos: any) {
        return; // the original returns a stale, unset value
    }

    // Original: sub_402a60 at 0x402a60
    /** Maps a keyboard hotkey to a command request; returns 1 if handled. */
    handleHotkey(keyChar: any, unused1: any, unused2: any, unused3: any) {
        return 0;
    }

    // Original: sub_402a70 at 0x402a70
    /** Issues the default right-click order against a target object. */
    issueOrderOnTarget(target: any, modifier: any) {
        return; // the original returns a stale, unset value
    }

    // Original: sub_402a80 at 0x402a80
    /** Returns 1 if the object responds to hotkeys/orders (characters). */
    handlesHotkeys() {
        return 0;
    }

    // Original: sub_402a90 at 0x402a90
    /** Returns nonzero when the minimap marker should flash (e.g. under attack). */
    shouldFlashOnMinimap() {
        return 0;
    }

    // Original: sub_402aa0 at 0x402aa0
    /** Returns the cached relation of the local player to the owner. */
    getRelation() {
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
    getMinDamage(target: any) {
        return 0;
    }

    // Original: sub_402af0 at 0x402af0
    /** Returns the maximum damage dealt to the given target. */
    getMaxDamage(target: any) {
        return 0;
    }

    // Original: sub_402b10 at 0x402b10
    /** Returns 1 if recently hit or currently fighting. */
    isUnderAttack() {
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
    addOccupant(occupant: any) {
        return; // the original returns a stale, unset value
    }

    // Original: sub_424060 at 0x424060
    /** Removes a unit from this static object's occupant list. */
    removeOccupant(occupant: any) {
      return; // the original returns a stale, unset value
    }

    // Original: sub_424070 at 0x424070
    /** Returns the embedded list of occupants (static objects), else null. */
    getOccupantList() {
      return 0;
    }

    // Original: sub_4240a0 at 0x4240a0
    /** Returns 1 for static map objects (buildings, lots), 0 otherwise. */
    isStaticObject() {
      return 0;
    }

    // Original: sub_4240e0 at 0x4240e0
    /** Draws the object on the map view at screen x, y. */
    draw(tileDrawer: any, x: any, y: any, blockSpriteArg: any, animate: any) {
      return; // the original returns a stale, unset value
    }

    // Original: sub_4240f0 at 0x4240f0
    /** Draws just the current sprite (and first occupant) if visible. */
    drawSprite(tileDrawer: any, x: any, y: any) {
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
    setSelected(selected: any) {
      if (selected !== 0) {
        if (this.selected === 0) {
          this.playEventSound(1);
        }
      }
      this.selected = selected | 0;
      this.selectionMarkerFrame = 0;
      return selected;
    }

    // Original: sub_438605 at 0x438605
    // Event 1 plays sound 9.
    /** Plays the selection/acknowledgement sound for an event. */
    playEventSound(eventId: any) {
      const eventCode = int16(eventId);
      if (eventCode === 1) {
        playGameSound(9, 0);
        // UNVERIFIED: when the app object exists, the original returns whatever playGameSound left behind
        // instead of the event code (not representable). No caller reads the result for event 1.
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
    // Recomputes localRelation: 0 when the object is of kind 5 and owned by the local player, else 5.
    // Returns the last value computed (the kind, or the local player).
    onAddedToWorld() {
      let result = this.getKind();
      if (result === 5) {
        result = this.world.getLocalPlayer();
        if (result === this.owner) {
          this.localRelation = 0;
          return result;
        }
      }
      this.localRelation = 5;
      return result;
    }

    // Original: sub_438661 at 0x438661
    // Removes the object from the world lists; if it was selected, notifies the world (code 0x800).
    onRemovedFromWorld() {
      super.onRemovedFromWorld();
      let result = this.isSelected();
      if (result) {
        result = this.world.invokeNotifyCallback(0, 0x800);
      }
      return result;
    }

    // Original: sub_438690 at 0x438690
    // When the owner changes to the local player, the relation is recomputed.
    /** Changes the owning player and refreshes relation/notifications. */
    setOwner(owner: any) {
      if (this.owner === owner) {
        // UNVERIFIED: the original returns a pointer to the owner field on this path; represented as fieldPtr.
        // No caller was found to read it.
        return fieldPtr(this, 0x14);
      }
      this.owner = owner;
      let result = this.world.getLocalPlayer();
      if (result === this.owner) {
        result = this.updateRelation();
      }
      return result;
    }

    // Original: sub_4386d0 at 0x4386d0
    /** Recomputes the local player's relation to the owner. */
    updateRelation() {
      const localPlayer = this.world.getLocalPlayer();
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
    adjustHitPoints(delta: number, source: CCharacter | 0) {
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

    // Original: sub_438780 at 0x438780
    // Unsigned compare.
    /** Returns whether current HP is below maximum HP. */
    isDamaged() {
      const maxHp = this.getMaxHitPoints();
      const hp = uint16(this.hitPoints);
      return ugt(maxHp, hp) ? 1 : 0;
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
    // The base version just sets hit points to 1. Returns this.
    /** Handles death/destruction when HP reaches zero. */
    onDestroyed(killer: any) {
      this.hitPoints = 1;
      return this;
    }

    // Original: sub_4387f6 at 0x4387f6
    // Writes sqrt(pow(dx, 2) + pow(dy, 2)) as float32 to outDistance (a localRef the caller reads back with
    // .get()) and returns outDistance. Positions are packed int16 {x, y}.
    /** Writes the float cell distance to another object; returns the out pointer. */
    getDistanceTo(outDistance: Ref, other: CMapObject) {
      const otherPos = other.getPosition();
      const ownPos = this.getPosition();
      const deltaX = int16(otherPos) - int16(ownPos);
      const st0_1 = pow(deltaX, 2.0);
      const dy = highInt16(otherPos) - highInt16(ownPos);
      const st0_2 = pow(dy, 2.0);
      // x87 add: one rounding
      const r = sqrt(add(st0_2, st0_1));
      // one rounding to float32
      outDistance.set(toFloat32(r));
      return outDistance;
    }

    // Original: sub_438873 at 0x438873
    // Repeats max(1, getShotsPerAttack()) times: for every offset (dx, dy) in [1-r, r-1]^2 with
    // r = getAttackRadius(), takes the cell at target position + (dx, dy). If the cell is on the map, its object
    // (or its first occupant, if any) is the victim; with chance rand(100) < getScatterChance() the victim is
    // re-chosen at a random neighbouring cell (rand(3)-1 offsets) different from this object's position. Then,
    // unless the victim is this object or rand(100) > getHitChance(distance), the victim's hit points are
    // adjusted by -min - rand(max - min) (getMinDamage / getMaxDamage of the victim).
    /** Performs an attack volley against the target and its area. */
    attack(target: any) {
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
                  let victim = this.world.getObjectById(cellObjectId);
                  // The cell grid only ever holds static objects (buildings, roads, lots, HQ, police, businesses),
                  // which all share the same getFirstOccupant.
                  if (victim.getFirstOccupant()) {
                    victim = victim.getFirstOccupant();
                  }
                  const t_1 = randomBelow(0x64);
                  const r_1 = this.getScatterChance();
                  if (int16(t_1) < int16(r_1)) {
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
                    } while ((found) === 0);
                    // always true here
                    if ((found) !== 0) {
                      const scatterObjectId = this.world.getCellObjectId(pack16(scatterX, scatterY));
                      victim = this.world.getObjectById(scatterObjectId);
                      if (victim.getFirstOccupant()) {
                        victim = victim.getFirstOccupant();
                      }
                    }
                  }
                  const distanceRef = localRef(0);    // UNVERIFIED: uninitialised in the original; getDistanceTo writes it before any read
                  const distanceOut = this.getDistanceTo(distanceRef, victim);
                  const dist = distanceOut.get();
                  if (victim !== this) {
                    const t_2 = randomBelow(0x64);
                    const r_2 = this.getHitChance(dist);
                    if (!(int16(t_2) > int16(r_2))) {
                      const a = this.getMinDamage(victim);
                      const negA = (-a) | 0;
                      const b = this.getMaxDamage(victim);
                      const c = this.getMinDamage(victim);
                      const d = (b - c) | 0;
                      const rr = randomBelow(d);
                      const delta = (negA - rr) | 0;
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
      // UNVERIFIED: the original returns 0 in the low 16 bits and stale upper 16 bits from an earlier call.
      // No caller reads it.
      return 0;
    }

    // Original: sub_438af7 at 0x438af7
    /** Returns 1 if the target is visible, alive and within attack range. */
    isTargetInRange(target: any) {
      return 0;
    }

    // Original: sub_438b00 at 0x438b00
    // Clears the six HUD buttons and draws the object's sprite. shiftHeld is never read.
    drawInfoPanel(surface: any, shiftHeld: any) {
      let buttonIndex = 0;
      do {
        clearGameHudButton(int16(buttonIndex));
        buttonIndex = (buttonIndex + 1) & 0xffff;
      } while (buttonIndex < 6);
      const spriteId = this.getSpriteId();
      return surface.drawSprite(int16(spriteId), 0x113, 0x1e8, -1);
    }

    // Original: sub_438b50 at 0x438b50
    /** Records the current world tick as last-seen time. */
    markSeen() {
      const gameTimePtr = new CPtr();
      const gameTime = this.world.copyGameTimeTo(gameTimePtr);
      const now = gameTime.getValue();
      this.lastSeenTime = now | 0;
      return now;
    }

    // Original: sub_438b80 at 0x438b80
    /** True if seen within the last 0x3d ticks or owned by the local player. */
    isVisible() {
      let value = this.world.getGameTimeValue();
      const visibleUntil = (this.lastSeenTime + 0x3d) | 0;
      if ((value | 0) < visibleUntil) {
        return 1;
      }
      value = this.world.getLocalPlayer();
      if (value === this.owner) {
        return 1;
      }
      return 0;
    }

    // Original: sub_439810 at 0x439810
    /** Returns the city block containing this object (mobiles ask their host). */
    getParentBlock() {
      return 0;
    }

    // Original: sub_439820 at 0x439820
    /** Draws and animates the selection marker sprite 0xad2 when selected. */
    drawSelectionMarker(tileDrawer: any, x: any, y: any, unused: any) {
      return; // the original returns a stale, unset value
    }

    // Original: sub_402970 at 0x402970
    /** Whether a cop at the cell is in range of this object (the HQ: closer than 2.1; mobile objects: never). */
    isInRangeOfCell(cellPos: any) {
      return 1;
    }

    // Original: sub_402b00 at 0x402b00
    /** Returns hit chance percent at the given distance. */
    getHitChance(distance: any) {
      return -1;
    }

    // Original: sub_438560 at 0x438560
    /** Constructor (CMapObject). */
    initMapObject(world: CWorld): any {
      this.initGameObject(world);
      setClass(this, CMapObject);
      this.selected = 0;
      this.owner = 0;                  // NULL owner
      this.localRelation = 5;
      this.hitPoints = 0;
      this.lastSeenTime = -1000;
      this.selectionMarkerFrame = 0;
      return this;
    }

    // Original: sub_4385a0 at 0x4385a0
    // Deserialisation path: world and auxFlag are left as allocated.
    /** Default constructor (CMapObject). */
    initMapObjectDefault(): any {
      this.initGameObjectDefault();
      setClass(this, CMapObject);
      this.selected = 0;
      this.owner = 0;                  // NULL owner
      this.localRelation = 5;
      this.hitPoints = 0;
      this.lastSeenTime = -1000;
      this.selectionMarkerFrame = 0;
      return this;
    }

}

