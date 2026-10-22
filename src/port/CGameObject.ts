// CGameObject — abstract root class, vtable 0x475f9c, size 0x10
// (docs/specs/structs/GameObjectBase.md §1, ControlsCommands.md §0; _layouts.json "CGameObject").
// Fields: +0x0 vtable, +0x4 i16 (world object-table id), +0x8 ptr (CWorld context), +0xc i32.
// Vtable 0x475f9c slots: +0x00 NULL (pure), +0x04 sub_402830, +0x08 sub_402850,
// +0x0c sub_404ab0, +0x10 sub_404ac0, +0x14 sub_414f14, +0x18 sub_402c70, +0x1c sub_4028a0,
// +0x20 sub_4028c0, +0x24 sub_414f50, +0x28 sub_414f55, +0x2c sub_414f40, +0x30 sub_414f80,
// +0x34 sub_414fa0, +0x38 sub_4028e0, +0x3c sub_414f27, +0x40 sub_414f33, +0x44 sub_414f20,
// +0x48 sub_414fc0, +0x4c sub_414fb6, +0x50 sub_414fc7, +0x54 sub_404ae0, +0x58 sub_402900.
//
// ABI note: vtable-slot targets always take ecx first (arg1), even
// when the body never reads it, because every virtual call site passes the object first.
//
// CGameObject — extra vtable method (vtable 0x475f9c; slot +0x58 is shared by most game-object vtables).
// Faithful port; see docs/specs/structs/_conventions.md.
// No PseudoC sub_ file or ghidra fcn file (_func_owner.json note); the disassembly
// (docs/disasm/capone_text.dis) is the only evidence.
// <imports>
import { initLayout } from "../runtime/layouts.js";
import { i16, lo16s, ult } from "../runtime/mem.js";
import { setClass } from "./classes.ts";
// </imports>

// vtable 0x475f9c
export class CGameObject {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_402830 at 0x402830
    // Slot +0x04: Set CGameObject +0x04 (int16). thiscall, ret 4. params: ecx=arg1, s0=arg2.
    /** Stores the int16 world object-table index (+0x04). */
    setObjectId(objectId: any): any {
        const id = lo16s(objectId);             // low word of s0
        this.objectId = id;
        // ret 4. Only ax is written; upper 16 bits of eax are the caller's stale eax.
        // UNVERIFIED: returns the 16-bit value only (ax-only); a caller using eax's upper bits would see stale data.
        return id;
    }

    // Original: sub_402850 at 0x402850
    // Slot +0x08: Get CGameObject +0x04 (int16). fastcall (ecx = this). Returns ax only.
    /** Returns the int16 world object-table index (+0x04). */
    getObjectId(): any {
        // UNVERIFIED: ax-only return — upper 16 bits of eax hold the upper half of the `this` pointer (eax = this @0x402857);
        // callers are expected to extend ax themselves (movsx/movzx at each call site).
        return this.objectId;
    }

    // Original: sub_4028a0 at 0x4028a0
    // Slot +0x1c: forwards to this->vt[+0x18](). fastcall (ecx = this).
    /** Returns the display name; defaults to getName, businesses return their own name. */
    getDisplayName(): any {
        return this.getTypeName();     // eax passes through
    }

    // Original: sub_4028c0 at 0x4028c0
    // Slot +0x20: Set CGameObject +0x08 (context ptr). thiscall, ret 4. params: ecx=arg1, s0=arg2.
    /** Stores the CWorld context pointer (+0x08). */
    setWorld(world: any): any {
        this.world = world;
        return world;
    }

    // Original: sub_4028e0 at 0x4028e0
    // Slot +0x38: Get CGameObject +0x0c (int32). fastcall (ecx = this).
    /** Returns the int32 flag at +0x0c. */
    getAuxFlag(): any {
        return this.auxFlag;
    }

    // Original: sub_402c70 at 0x402c70
    // Slot +0x18: returns image address 0x475768 (_globals.md: "address only"; _vtables.json: GetName,
    // empty string). No register/stack inputs; ecx (arg1) not read.
    /** Returns the object's type name string. */
    getTypeName(): any {
        return 0x475768;
    }

    // Original: sub_404ab0 at 0x404ab0
    // Slot +0x0c: returns 0. No inputs; ecx (arg1) not read.
    /** Map placement category: 0 none, 1 static (occupies cells), 2 mobile. */
    getPlacementKind(): any {
        return 0;
    }

    // Original: sub_404ac0 at 0x404ac0
    // Slot +0x10: empty, ret 8 (two stack slots s0 = arg2, s1 = arg3, never read). ecx (arg1) not read.
    /** Draws the single-selection HUD panel: clears buttons, draws portrait/info and commands. */
    drawInfoPanel(surface: any, shiftHeld: any): any {
        return; // eax not set: original returns caller's stale eax   (0x404ac4: ret 8)
    }

    // Original: sub_404ae0 at 0x404ae0
    // Slot +0x54: returns 1. No inputs; ecx (arg1) not read.
    /** Returns nonzero while the object is alive/active (map objects: HP > 0). */
    isAlive(): any {
        return 1;
    }

    // Original: sub_414f14 at 0x414f14
    // Slot +0x14: returns image address 0x477252 (_globals.md: string "Kokeilu\nKok", 11 bytes). No inputs; ecx (arg1) not read.
    /** Returns the multi-line description text for the object. */
    getDescription(): any {
        return 0x477252;
    }

    // Original: sub_414f20 at 0x414f20
    // Slot +0x44: returns 0. No inputs; ecx (arg1) not read.
    /** Returns the four-character save-file class tag (e.g. 'BUIL', 'FRPL'). */
    getSaveTag(): any {
        return 0;
    }

    // Original: sub_414f27 at 0x414f27
    // Slot +0x3c: returns 4. ret 4 (one stack slot s0 = arg2, never read). ecx (arg1) not read.
    /** Serialises object state into a save buffer; returns bytes written. */
    saveToBuffer(buffer: any): any {
        return 4;
    }

    // Original: sub_414f33 at 0x414f33
    // Slot +0x40: returns 4. ret 4 (one stack slot s0 = arg2, never read). ecx (arg1) not read.
    /** Restores object state from a save buffer; returns bytes read. */
    loadFromBuffer(buffer: any): any {
        return 4;
    }

    // Original: sub_414f40 at 0x414f40
    // Slot +0x2c: returns 1. ret 4 (one stack slot s0 = arg2, never read). ecx (arg1) not read.
    /** Handles a scheduled world event (commands: execute); nonzero result removes the event. */
    onTimerEvent(eventCode: any): any {
        return 1;
    }

    // Original: sub_414f50 at 0x414f50
    // Slot +0x24: empty, plain ret. No inputs; ecx (arg1) not read.
    /** Called after insertion into the world; schedules initial timer events. */
    onAddedToWorld(): any {
        return; // eax not set: original returns caller's stale eax   (0x414f54: ret)
    }

    // Original: sub_414f55 at 0x414f55
    // Slot +0x28: for i = 0..14 call sub_43ae84(ecx = this->+0x08 (CWorld), this, i). fastcall (ecx = this).
    // sub_43ae84 ABI: ecx + 2 stack slots (ret 8 @0x43aeed; reads [ebp+8], [ebp+0xc]).
    /** Called on removal; unregisters from world lists 0..14 and releases references. */
    onRemovedFromWorld(): any {
        let i: any = 0;                         // 16-bit counter bx
        let res: any;
        do {
            const category = i16(i);
            res = this.world.removeFromCategoryList(this, category);
            i = (i + 1) & 0xffff;
        } while (ult(i, 0xf));
        // pop edi/esi/ebx; ret. eax = last sub_43ae84 result.
        return res;
    }

    // Original: sub_414f80 at 0x414f80
    // Slot +0x30: sub_43b271(ecx = this->+0x08 (CWorld), this, arg2). thiscall, ret 4. params: ecx=arg1, s0=arg2.
    // sub_43b271 ABI: ecx + 2 stack slots (ret 8 @0x43b294; pushes [ebp+0xc], [ebp+8]).
    /** Forwards a change notification with flags to the world's UI callback. */
    notifyChange(changeFlags: any): any {
        return this.world.invokeNotifyCallback(this, changeFlags); // eax passes through
    }

    // Original: sub_414fa0 at 0x414fa0
    // Slot +0x34: Set CGameObject +0x0c (int32). thiscall, ret 4. params: ecx=arg1, s0=arg2.
    /** Sets the int32 flag at +0x0c (set to 1 for local-player-related objects). */
    setAuxFlag(value: any): any {
        this.auxFlag = value | 0;
        return value;
    }

    // Original: sub_414fb6 at 0x414fb6
    // Slot +0x4c: empty, ret 4 (one stack slot s0 = arg2, never read). ecx (arg1) not read.
    /** Writes network/command payload fields to an output stream. */
    writeToStream(stream: any): any {
        return; // eax not set: original returns caller's stale eax   (0x414fba: ret 4)
    }

    // Original: sub_414fc0 at 0x414fc0
    // Slot +0x48: empty, ret 4 (one stack slot s0 = arg2, never read). ecx (arg1) not read.
    /** Reads network/command payload fields from an input stream. */
    readFromStream(stream: any): any {
        return; // eax not set: original returns caller's stale eax   (0x414fc4: ret 4)
    }

    // Original: sub_414fc7 at 0x414fc7
    // Slot +0x50: type id, returns 0 (ControlsCommands.md §0). No inputs; ecx (arg1) not read.
    /** Returns the object-factory type id used to recreate it from a stream. */
    getFactoryId(): any {
        return 0;
    }

    // Original: sub_402900 at 0x402900
    // Vtable slot +0x58. No stack args (ret at 0x402909); ecx not read.
    // _abi.json: params [ecx].
    /** Asked before freeing a purged object; nonzero allows deletion. */
    canBeDeleted(): any {
      return 1;
    }

    // Original: sub_404bc0 at 0x404bc0
    // CGameObject default ctor (fastcall, ecx = this). Does NOT touch +0x08 / +0x0c (GameObjectBase.md §1).
    /** Default constructor (CGameObject). */
    initGameObjectDefault(): any {
        setClass(this, CGameObject);
        this.objectId = 0;
        return this;
    }

    // Original: sub_414ef0 at 0x414ef0
    // CGameObject ctor(world) (thiscall, ret 4). params: ecx=arg1, s0=arg2.
    /** Constructor (CGameObject). */
    initGameObject(gameWorld: any): any {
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

