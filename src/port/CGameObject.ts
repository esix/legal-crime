// Abstract root of every object the world tracks (map objects, players, commands, controls): its world
// object-table id, the world it belongs to and an auxiliary flag. Most methods here are defaults that
// subclasses override.
// Original: vtable 0x475f9c, size 0x10.
// <imports>
import { initLayout } from "../runtime/layouts.js";
import { int16 } from "../runtime/mem.js";
import { setClass } from "./classes.ts";
// </imports>
import type { CWorld } from "./classes.ts";

export class CGameObject {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_402830 at 0x402830
    /** Stores the int16 world object-table index. */
    setObjectId(objectId: number) {
        const id = int16(objectId);
        this.objectId = id;
        // UNVERIFIED: the original returns only a 16-bit value (the upper 16 bits are stale); the port returns
        // the int16.
        return id;
    }

    // Original: sub_402850 at 0x402850
    /** Returns the int16 world object-table index. */
    getObjectId() {
        // UNVERIFIED: the original returns only a 16-bit value (the upper 16 bits are garbage) and every
        // caller extends it itself.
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
    /** Returns the int32 auxiliary flag. */
    getAuxFlag() {
        return this.auxFlag;
    }

    // Original: sub_402c70 at 0x402c70
    // Returns the image address of an empty string.
    /** Returns the object's type name string. */
    getTypeName() {
        return 0x475768;
    }

    // Original: sub_404ab0 at 0x404ab0
    /** Map placement category: 0 none, 1 static (occupies cells), 2 mobile. */
    getPlacementKind() {
        return 0;
    }

    // Original: sub_404ac0 at 0x404ac0
    // Empty in the base class.
    /** Draws the single-selection HUD panel: clears buttons, draws portrait/info and commands. */
    drawInfoPanel(surface: any, shiftHeld: any) {
        return; // the original returns a stale value here
    }

    // Original: sub_404ae0 at 0x404ae0
    /** Returns nonzero while the object is alive/active (map objects: HP > 0). */
    isAlive() {
        return 1;
    }

    // Original: sub_414f14 at 0x414f14
    // Returns the image address of the placeholder string "Kokeilu\nKok".
    /** Returns the multi-line description text for the object. */
    getDescription() {
        return 0x477252;
    }

    // Original: sub_414f20 at 0x414f20
    /** Returns the four-character save-file class tag (e.g. 'BUIL', 'FRPL'). */
    getSaveTag() {
        return 0;
    }

    // Original: sub_414f27 at 0x414f27
    /** Serialises object state into a save buffer; returns bytes written. */
    saveToBuffer(buffer: any) {
        return 4;
    }

    // Original: sub_414f33 at 0x414f33
    /** Restores object state from a save buffer; returns bytes read. */
    loadFromBuffer(buffer: any) {
        return 4;
    }

    // Original: sub_414f40 at 0x414f40
    /** Handles a scheduled world event (commands: execute); nonzero result removes the event. */
    onTimerEvent(eventCode: any) {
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
    /** Called on removal; unregisters from world lists 0..14 and releases references. */
    onRemovedFromWorld() {
        let i = 0;                         // 16-bit counter
        let res;
        do {
            const category = int16(i);
            res = this.world.removeFromCategoryList(this, category);
            i = (i + 1) & 0xffff;
        } while (i < 0xf);
        return res;
    }

    // Original: sub_414f80 at 0x414f80
    /** Forwards a change notification with flags to the world's UI callback. */
    notifyChange(changeFlags: number) {
        return this.world.invokeNotifyCallback(this, changeFlags);
    }

    // Original: sub_414fa0 at 0x414fa0
    /** Sets the int32 auxiliary flag (set to 1 for local-player-related objects). */
    setAuxFlag(value: any) {
        this.auxFlag = value | 0;
        return value;
    }

    // Original: sub_414fb6 at 0x414fb6
    // Empty in the base class.
    /** Writes network/command payload fields to an output stream. */
    writeToStream(stream: any) {
        return; // the original returns a stale value here
    }

    // Original: sub_414fc0 at 0x414fc0
    // Empty in the base class.
    /** Reads network/command payload fields from an input stream. */
    readFromStream(stream: any) {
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
    initGameObjectDefault(): any {
        setClass(this, CGameObject);
        this.objectId = 0;
        return this;
    }

    // Original: sub_414ef0 at 0x414ef0
    /** Constructor (CGameObject). */
    initGameObject(gameWorld: CWorld): any {
        this.world = gameWorld;
        setClass(this, CGameObject);
        this.auxFlag = 0;
        this.objectId = 0;
        return this;
    }

    vt8(...args: any[]): any { return (this as any).getObjectId(...args); }   // call sites not yet resolved

    vt10(...args: any[]): any { return (this as any).drawInfoPanel(...args); }   // call sites not yet resolved

    vt14(...args: any[]): any { return (this as any).getDescription(...args); }   // call sites not yet resolved

    vt30(...args: any[]): any { return (this as any).notifyChange(...args); }   // call sites not yet resolved

    vt34(...args: any[]): any { return (this as any).setAuxFlag(...args); }   // call sites not yet resolved

    vt38(...args: any[]): any { return (this as any).getAuxFlag(...args); }   // call sites not yet resolved

    vt3c(...args: any[]): any { return (this as any).saveToBuffer(...args); }   // call sites not yet resolved

    vt40(...args: any[]): any { return (this as any).loadFromBuffer(...args); }   // call sites not yet resolved

    vt44(...args: any[]): any { return (this as any).getSaveTag(...args); }   // call sites not yet resolved

    vt58(...args: any[]): any { return (this as any).canBeDeleted(...args); }   // call sites not yet resolved
}

