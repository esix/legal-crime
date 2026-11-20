// Base class of every object placed on the map (units, vehicles, buildings, lots): owner, selection, hit points,
// relation of the local player to the owner, last-seen time, and the generic attack routine. Extends CGameObject.
// Most methods here are default implementations that subclasses override.
// Original: vtable 0x48b768, size 0x28 (inferred).
// <imports>
import { int16, uint16 } from "../runtime/mem.ts";
import { add, sqrt, toFloat32 } from "../runtime/x87.ts";
import { clearLargeHudButtons, playGameSound } from "./app.ts";
import { CGameObject, setClass } from "./classes.ts";
import { pow } from "./crt.ts";
import { HUD_PORTRAIT } from "./hudIds.ts";
import { KIND, NOTIFY, RELATION } from "./ids.ts";
import { randomBelow } from "./random.ts";
import { SOUND } from "./soundIds.ts";
import { packPos, posX, posY, withPosX, withPosY } from "./world/pos.ts";
import type { PackedPos } from "./world/pos.ts";
// </imports>
import type {
    CCityBlock, CCommand, CLocalPlayer, CMobileObject, CObList, CPlayer, CStaticObject, CTileSet, CWorld
} from "./classes.ts";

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
export const SEEN_VISIBLE_MINUTES = 61;
/**
 * True when the two objects are within one cell. The arrival tests of the commands and the cop use it.
 */
export function isWithinOneCell(from: CMapObject, to: CMapObject): boolean {
    return 1 >= from.getDistanceTo(to);
}

// vtable 0x48b768
export abstract class CMapObject extends CGameObject {
    // Set by the constructor. The default constructor leaves it as allocated, but only the map-object tag table's
    // factories use it, and nothing calls them.
    declare world: CWorld;
    selected = 0;               // +0x10
    owner: CPlayer | 0 = 0;     // +0x14
    localRelation = 0;          // +0x18 RELATION of the local player to the owner
    lastSeenTime = 0;           // +0x1c
    hitPoints = 0;              // +0x20 uint16
    selectionMarkerFrame = 0;   // +0x24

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
    /**
     * Default constructor (CMapObject).
     *
     * Deserialisation path: world and auxFlag are left as allocated.
     */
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

    // Pure virtual in the original (null vtable slots 0 and 24).
    abstract getKind(): number;
    abstract getPosition(): PackedPos;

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

    /**
     * True if the local player owns this object (reads owner, not getOwner()).
     *
     * Helper (not an original function).
     */
    isOwnedByLocalPlayer(): boolean {
        return this.world.getLocalPlayer() === this.owner;
    }

    // Original: sub_4029d0 at 0x4029d0
    /** Returns 1 if this is a mobile map object (units, vehicles), else 0. */
    isMobileObject(): 0 | 1 {
        return 0;
    }

    // Original: sub_4029e0 at 0x4029e0
    /**
     * Runs the code of a CObjectActionCommand that reached this object (a HUD id; unrelated to the world notifications:
     * notifyChange, NOTIFY, WM_WORLD_NOTIFY). sender is the issuing player. See the hudIds.ts header.
     */
    onObjectAction(commandId: number, sender: CPlayer | 0) {
        return;
    }

    // Original: sub_4029f0 at 0x4029f0
    /** Stores the command currently assigned to or targeting this object. */
    setCurrentCommand(command: CCommand | 0) {
        return;
    }

    // Original: sub_402a00 at 0x402a00
    /** Returns the command currently assigned to or targeting this object. */
    getCurrentCommand(): CCommand | 0 {
        return 0;
    }

    // Original: sub_402a10 at 0x402a10
    /**
     * Returns 1 if the HUD command needs a target cell: clicking its button arms the target cursor, and the next map
     * click calls issueHudCommandAtCell. At 0 a click issues the command at once to every selected object
     * (issueHudCommand).
     * See gameScreen/mouse.ts and the hudIds.ts header.
     */
    needsTargetCell(commandId: number): 0 | 1 {
        return 0;
    }

    // Original: sub_402a20 at 0x402a20
    /** Draws the command panel for a multi-object selection (no portrait). */
    drawGroupPanel(surface: CTileSet, shiftHeld: number) {
        return;
    }

    // Original: sub_402a30 at 0x402a30
    /** Returns the screen-space height used for mouse hit-testing. */
    getPickHeight() {
        return 0;
    }

    // Original: sub_402a40 at 0x402a40
    /** Executes a command-button request (a HUD id): builds a command object and passes it to CWorld.issueCommand. */
    issueHudCommand(commandId: number) {
        return;
    }

    // Original: sub_402a50 at 0x402a50
    /** As issueHudCommand, for a command targeting a map cell. */
    issueHudCommandAtCell(commandId: number, cellPos: PackedPos) {
        return;
    }

    // Original: sub_402a70 at 0x402a70
    /** Issues the default right-click order against a target object. */
    issueOrderOnTarget(target: CMapObject, modifier: number) {
        return;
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
    isInCombat(): 0 | 1 {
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
        return;
    }

    // Original: sub_424060 at 0x424060
    /** Removes a unit from this static object's occupant list. */
    removeOccupant(occupant: CGameObject) {   // CWorld passes a CGameObject-typed object
        return;
    }

    // Original: sub_424070 at 0x424070
    /** Returns the embedded list of the mobiles in the cell; 0 here (CStaticObject has one). */
    getOccupantList(): CObList<CMobileObject> | 0 {
        return 0;
    }

    // Original: sub_4240a0 at 0x4240a0
    /** Returns 1 if this is a static map object (buildings, lots), else 0. */
    isStaticObject(): 0 | 1 {
        return 0;
    }

    // Original: sub_4240e0 at 0x4240e0
    /** Draws the object on the map view at screen x, y. */
    draw(tileDrawer: CTileSet, x: number, y: number, cellPos: PackedPos, animate: number) {
        return;
    }

    // Original: sub_4240f0 at 0x4240f0
    /**
     * Does nothing.
     *
     * CStaticObject overrides it to draw the object's sprite at (x, y) if it is visible, then its first occupant's if
     * that is visible too, and CBusinessBuilding, CHotelHQ and CPoliceStation override that; nothing in the port calls
     * this family.
     */
    drawSprite(tileDrawer: CTileSet, x: number, y: number) {
        return;
    }

    // Original: sub_424220 at 0x424220
    /** Periodic scan of nearby cells: reveals/marks seen objects and finds targets. */
    scanSurroundings() {
        return;
    }

    // Original: sub_4385d5 at 0x4385d5
    /** Sets the selection flag, playing the select sound and resetting the marker frame. */
    setSelected(selected: number) {
        if (selected !== 0 && this.selected === 0) {
            this.playEventSound(SOUND_EVENT.SELECTED);
        }
        this.selected = selected | 0;
        this.selectionMarkerFrame = 0;
    }

    // Original: sub_438605 at 0x438605
    /**
     * Plays the selection/acknowledgement sound for a SOUND_EVENT.
     *
     * SOUND_EVENT.SELECTED plays select.wav.
     */
    playEventSound(eventId: number) {
        const eventCode = int16(eventId);
        if (eventCode === SOUND_EVENT.SELECTED) {
            playGameSound(SOUND.SELECT, 0);
        }
    }

    // Original: sub_438623 at 0x438623
    /** Returns the Chicago.tile sprite index for the current state. */
    getSpriteId() {
        return 0;
    }

    // Original: sub_438630 at 0x438630
    /** Recomputes localRelation: SELF when the object is a KIND.CHARACTER owned by the local player, else UNSEEN. */
    onAddedToWorld() {
        if (this.getKind() === KIND.CHARACTER && this.isOwnedByLocalPlayer()) {
            this.localRelation = RELATION.SELF;
            return;
        }
        this.localRelation = RELATION.UNSEEN;
    }

    // Original: sub_438661 at 0x438661
    /** Removes the object from the world lists; if it was selected, notifies the world (NOTIFY.SELECTION_REMOVED). */
    onRemovedFromWorld(): void {
        super.onRemovedFromWorld();
        if (this.isSelected()) {
            this.world.invokeNotifyCallback(0, NOTIFY.SELECTION_REMOVED);
        }
    }

    // Original: sub_438690 at 0x438690
    /**
     * Changes the owning player and refreshes relation/notifications.
     *
     * When the owner changes to the local player, the relation is recomputed.
     */
    setOwner(owner: CPlayer | 0): void {
        if (this.owner === owner) {
            return;
        }
        this.owner = owner;
        if (this.isOwnedByLocalPlayer()) {
            this.updateRelation();
        }
    }

    // Original: sub_4386d0 at 0x4386d0
    /** Recomputes the local player's relation to the owner. */
    updateRelation() {
        const localPlayer = this.world.getLocalPlayer() as CLocalPlayer;
        const relation = localPlayer.getRelation(this.owner);
        this.localRelation = relation | 0;
    }

    // Original: sub_4386f5 at 0x4386f5
    /** Forwards to the base class. */
    notifyChange(changeFlags: number) {
        super.notifyChange(changeFlags);
    }

    // Original: sub_438710 at 0x438710
    /**
     * Adds a signed HP delta clamped to [0, max]; calls onDestroyed at 0.
     *
     * The delta is int16. A dead object (HP 0) is not changed. Hit points are read as signed 16-bit here.
     */
    adjustHitPoints(delta: number, source: CMapObject | 0) {
        const delta16 = int16(delta);
        if (this.hitPoints === 0) {
            return;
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
        if (this.hitPoints === 0) {
            this.onDestroyed(source);
        }
        return;
    }

    // Original: sub_4387a2 at 0x4387a2
    /** Returns 1 while hit points are non-zero. */
    isAlive(): 0 | 1 {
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
    /**
     * Handles death/destruction when HP reaches zero.
     *
     * The base version just sets hit points to 1.
     */
    onDestroyed(killer: CMapObject | 0) {
        this.hitPoints = 1;
    }

    // Original: sub_4387f6 at 0x4387f6
    /**
     * Returns the cell distance to another object.
     *
     * sqrt(pow(dx, 2) + pow(dy, 2)) rounded to float32. Positions are packed int16 {x, y}. (The original stores the
     * distance through a pointer and returns the pointer.)
     */
    getDistanceTo(other: CMapObject): number {
        const otherPos = other.getPosition();
        const ownPos = this.getPosition();
        const dx = posX(otherPos) - posX(ownPos);
        const dxSquared = pow(dx, 2.0);
        const dy = posY(otherPos) - posY(ownPos);
        const dySquared = pow(dy, 2.0);
        // x87 add: one rounding
        const distance = sqrt(add(dySquared, dxSquared));
        // one rounding to float32
        return toFloat32(distance);
    }

    // Original: sub_438873 at 0x438873
    /**
     * Performs an attack volley against the target and its area.
     *
     * Repeats max(1, getShotsPerAttack()) times: for every offset (dx, dy) in [1-r, r-1]^2 with
     * r = getAttackRadius(), takes the cell at target position + (dx, dy). If the cell is on the map, its object
     * (or its first occupant, if any) is the victim; with chance rand(100) < getScatterChance() the victim is
     * re-chosen at a random neighbouring cell (rand(3)-1 offsets) different from this object's position. Then,
     * unless the victim is this object or rand(100) > getHitChance(distance), the victim's hit points are
     * adjusted by -min - rand(max - min), from this attacker's getMinDamage(victim) / getMaxDamage(victim).
     */
    attack(target: CMapObject) {
        let shotCount = int16(this.getShotsPerAttack());
        if (shotCount < 1) {
            shotCount = 1;
        }
        for (let shot = 0; shot < shotCount; shot++) {
            const radiusMin = int16(1 - this.getAttackRadius());
            const radiusMax = int16(this.getAttackRadius() - 1);
            for (let offsetX = radiusMin; offsetX <= radiusMax; offsetX++) {
                for (let offsetY = radiusMin; offsetY <= radiusMax; offsetY++) {
                    let cellPos = target.getPosition();
                    // x += outer offset
                    cellPos = withPosX(cellPos, posX(cellPos) + offsetX);
                    // y += inner offset
                    cellPos = withPosY(cellPos, posY(cellPos) + offsetY);
                    if (this.world.isCellInMapBounds(cellPos)) {
                        // The cell's static object, then the mobile in it. The cell grid only ever holds static objects
                        // (buildings, roads, lots, HQ, police, businesses), which all share the same getFirstOccupant.
                        let victim: CMapObject = this.world.getStaticObjectAt(cellPos);
                        if ((victim as CStaticObject).getFirstOccupant()) {
                            victim = (victim as CStaticObject).getFirstOccupant() as CMobileObject;
                        }
                        const scatterRoll = randomBelow(100);
                        const scatterChance = this.getScatterChance();
                        if (int16(scatterRoll) < int16(scatterChance)) {
                            const aimPos = cellPos;
                            let found = false;
                            let scatterX = 0;                   // x of the candidate cell
                            let scatterY = 0;                   // y of the candidate cell
                            do {
                                // (the original adds the whole packed point; int16 keeps only the low half, x)
                                scatterX = int16(randomBelow(3) + posX(aimPos) - 1);
                                scatterY = int16(randomBelow(3) + posY(aimPos) - 1);
                                if (this.world.isCellInMapBounds(packPos(scatterX, scatterY))) {
                                    const ownPos = this.getPosition();
                                    if (posX(ownPos) !== scatterX) {
                                        found = true;
                                    } else {
                                        // (the original reads the position again for y)
                                        const ownPosForY = this.getPosition();
                                        if (posY(ownPosForY) !== scatterY) {
                                            found = true;
                                        }
                                    }
                                }
                            } while (!found);
                            victim = this.world.getStaticObjectAt(packPos(scatterX, scatterY));
                            if ((victim as CStaticObject).getFirstOccupant()) {
                                victim = (victim as CStaticObject).getFirstOccupant() as CMobileObject;
                            }
                        }
                        const dist = this.getDistanceTo(victim);
                        if (victim !== this) {
                            const hitRoll = randomBelow(100);
                            const hitChance = this.getHitChance(dist);
                            if (int16(hitRoll) <= int16(hitChance)) {
                                // damage = min + rand(max - min)
                                const negMinDamage = (-this.getMinDamage(victim)) | 0;
                                const damageRange = (this.getMaxDamage(victim) - this.getMinDamage(victim)) | 0;
                                const delta = (negMinDamage - randomBelow(damageRange)) | 0;
                                // The attacker is a unit or a business.
                                victim.adjustHitPoints(delta, this);
                            }
                        }
                    }
                }
            }
        }
    }

    // Original: sub_438af7 at 0x438af7
    /** Returns 1 if the target is visible, alive and within attack range. */
    isTargetInRange(target: CMapObject | 0): 0 | 1 {
        return 0;
    }

    // Original: sub_438b00 at 0x438b00
    /**
     * Clears the six HUD buttons and draws the object's sprite.
     *
     * shiftHeld is never read.
     */
    drawInfoPanel(surface: CTileSet, shiftHeld: number) {
        clearLargeHudButtons();
        const spriteId = this.getSpriteId();
        surface.drawSprite(int16(spriteId), HUD_PORTRAIT.X, HUD_PORTRAIT.Y, -1);
    }

    // Original: sub_438b50 at 0x438b50
    /** Records the current game time (in game minutes) as the last-seen time. */
    markSeen() {
        const now = this.world.getGameTimeValue();
        this.lastSeenTime = now | 0;
    }

    // Original: sub_438b80 at 0x438b80
    /** Returns 1 if seen within the last SEEN_VISIBLE_MINUTES (61) game minutes or owned by the local player. */
    isVisible(): 0 | 1 {
        const now = this.world.getGameTimeValue();
        const visibleUntil = (this.lastSeenTime + SEEN_VISIBLE_MINUTES) | 0;
        if ((now | 0) < visibleUntil) {
            return 1;
        }
        if (this.isOwnedByLocalPlayer()) {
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
        return;
    }

    // Original: sub_402970 at 0x402970
    /**
     * Returns 1 if a cop at the cell is in range of this object (the HQ: closer than 2.1; mobile objects: never).
     *
     * Only CCop.scanSurroundings asks, and no cop is ever created (see CPoliceStation).
     */
    isInRangeOfCell(cellPos: PackedPos): 0 | 1 {
        return 1;
    }

    // Original: sub_402b00 at 0x402b00
    /** Returns hit chance percent at the given distance. */
    getHitChance(distance: number) {
        return -1;
    }

}

