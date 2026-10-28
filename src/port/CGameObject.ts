// Abstract root of every object the world tracks (map objects, players, commands, controls): its world
// object-table id, the world it belongs to and an auxiliary flag. Most methods here are defaults that
// subclasses override.
// Original: vtable 0x475f9c, size 0x10.
// <imports>
import { initLayout } from "../runtime/layouts.ts";
import { int16 } from "../runtime/mem.ts";
import { setClass } from "./classes.ts";
import { PLACEMENT_KIND, WORLD_LIST } from "./ids.ts";
// </imports>
import type { CGameInput, CGameOutput, CTileSet, CWorld } from "./classes.ts";

export class CGameObject {
    declare objectId: number;
    declare world: CWorld | 0;          // 0 until set (the default constructor leaves it as allocated)
    declare auxFlag: number;
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_402830 at 0x402830
    /** Stores the int16 world object-table index. */
    setObjectId(objectId: number) {
        const id = int16(objectId);
        this.objectId = id;
        // Divergence: the original returns only a 16-bit value (the upper 16 bits are stale); the port returns the
        // int16.
        return id;
    }

    // Original: sub_402850 at 0x402850
    /** Returns the int16 world object-table index. */
    getObjectId() {
        // Divergence: the original returns only a 16-bit value (the upper 16 bits are garbage); the port returns the
        // int16. Every caller extends it itself, so nothing differs.
        return this.objectId;
    }

    // Original: sub_4028a0 at 0x4028a0
    /** Returns the display name; defaults to getTypeName, businesses return their own name. */
    getDisplayName() {
        return this.getTypeName();
    }

    // Original: sub_4028c0 at 0x4028c0
    /** Stores the CWorld context pointer. */
    setWorld(world: CWorld) {
        this.world = world;
        return world;
    }

    // Original: sub_4028e0 at 0x4028e0
    // Nothing calls it: auxFlag is written (1 for every player, HQ and player-owned character) but never read.
    /** Returns the int32 auxiliary flag. */
    getAuxFlag() {
        return this.auxFlag;
    }

    // Original: sub_402c70 at 0x402c70
    /** Returns the object's type name string. */
    getTypeName(): string | 0 {
        return "";
    }

    // Original: sub_404ab0 at 0x404ab0
    /** Map placement category (PLACEMENT_KIND): 0 none, 1 static (occupies cells), 2 mobile. */
    getPlacementKind(): number {
        return PLACEMENT_KIND.NONE;
    }

    // Original: sub_404ac0 at 0x404ac0
    // Empty in the base class.
    /** Draws the single-selection HUD panel: clears buttons, draws portrait/info and commands. */
    drawInfoPanel(surface: CTileSet, shiftHeld: number) {
        return; // the original returns a stale value here
    }

    // Original: sub_404ae0 at 0x404ae0
    /** Returns nonzero while the object is alive/active (map objects: HP > 0). */
    isAlive() {
        return 1;
    }

    // The save-game chain (getSaveTag, saveToBuffer, loadFromBuffer, overridden by CEmptyLot and CResidentialBuilding)
    // has no caller in the port: the original's save and load code is not reached.
    // Original: sub_414f20 at 0x414f20
    /** Returns the four-character save-file class tag (e.g. 'BUIL', 'FRPL'). */
    getSaveTag(): string | 0 {
        return 0;
    }

    // Original: sub_414f27 at 0x414f27
    /** Serialises object state into a save buffer; returns bytes written. */
    saveToBuffer(buffer: Uint8Array) {
        return 4;
    }

    // Original: sub_414f33 at 0x414f33
    /** Restores object state from a save buffer; returns bytes read. */
    loadFromBuffer(buffer: Uint8Array) {
        return 4;
    }

    // Original: sub_414f40 at 0x414f40
    /**
     * Handles a scheduled world event (commands: execute). A non-zero result removes the event (and deletes an
     * immediately executed command); a result other than 1 ends the scheduler pass, and 0 ends the tick.
     */
    onTimerEvent(eventCode: number) {
        return 1;
    }

    // Original: sub_414f50 at 0x414f50
    // Empty in the base class.
    /** Called after insertion into the world; schedules initial timer events. */
    onAddedToWorld() {
        return; // the original returns a stale value here
    }

    // Original: sub_414f55 at 0x414f55
    // Returns the result of the last removeFromCategoryList call.
    /** Called on removal; removes the object from every world list but the delete queue (WORLD_LIST 0..14). */
    onRemovedFromWorld() {
        let i = 0;                         // 16-bit counter
        let result;
        do {
            const category = int16(i);
            result = (this.world as CWorld).removeFromCategoryList(this, category);
            i = (i + 1) & 0xffff;
        } while (i < WORLD_LIST.DELETE_QUEUE);   // every list below the delete queue
        return result;
    }

    // Original: sub_414f80 at 0x414f80
    /** Forwards a change notification with flags to the world's UI callback. */
    notifyChange(changeFlags: number) {
        return (this.world as CWorld).invokeNotifyCallback(this, changeFlags);
    }

    // Original: sub_414fa0 at 0x414fa0
    /** Sets the int32 auxiliary flag. Nothing calls it: players, HQs and player-owned characters set auxFlag = 1 directly. */
    setAuxFlag(value: number) {
        this.auxFlag = value | 0;
        return value;
    }

    // Original: sub_414fb6 at 0x414fb6
    // Empty in the base class.
    /** Writes network/command payload fields to an output stream. */
    writeToStream(stream: CGameOutput) {
        return; // the original returns a stale value here
    }

    // Original: sub_414fc0 at 0x414fc0
    // Empty in the base class.
    /** Reads network/command payload fields from an input stream. */
    readFromStream(stream: CGameInput) {
        return; // the original returns a stale value here
    }

    // Original: sub_414fc7 at 0x414fc7
    /** Returns the object-factory type id used to recreate it from a stream. */
    getFactoryId() {
        return 0;
    }

    // Original: sub_402900 at 0x402900
    /** Asked before freeing a purged object; nonzero allows deletion. */
    canBeDeleted() {
        return 1;
    }

    // Original: sub_404bc0 at 0x404bc0
    // Does not touch world or auxFlag.
    /** Default constructor (CGameObject). */
    initGameObjectDefault(): this {
        setClass(this, CGameObject);
        this.objectId = 0;
        return this;
    }

    // Original: sub_414ef0 at 0x414ef0
    /** Constructor (CGameObject). */
    initGameObject(gameWorld: CWorld): this {
        this.world = gameWorld;
        setClass(this, CGameObject);
        this.auxFlag = 0;
        this.objectId = 0;
        return this;
    }
}

