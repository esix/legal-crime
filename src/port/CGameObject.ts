// CGameObject — abstract root class, vtable 0x475f9c, size 0x10
// (docs/specs/structs/GameObjectBase.md §1, ControlsCommands.md §0; _layouts.json "CGameObject").
// Fields: +0x0 vtable, +0x4 i16 (world object-table id), +0x8 ptr (CWorld context), +0xc i32.
// Vtable 0x475f9c slots (_vtables.json): +0x00 NULL (pure), +0x04 sub_402830, +0x08 sub_402850,
// +0x0c sub_404ab0, +0x10 sub_404ac0, +0x14 sub_414f14, +0x18 sub_402c70, +0x1c sub_4028a0,
// +0x20 sub_4028c0, +0x24 sub_414f50, +0x28 sub_414f55, +0x2c sub_414f40, +0x30 sub_414f80,
// +0x34 sub_414fa0, +0x38 sub_4028e0, +0x3c sub_414f27, +0x40 sub_414f33, +0x44 sub_414f20,
// +0x48 sub_414fc0, +0x4c sub_414fb6, +0x50 sub_414fc7, +0x54 sub_404ae0, +0x58 sub_402900.
//
// ABI note (_conventions.md §7a, _abi.md Q1): vtable-slot targets always take ecx first (arg1), even
// when the body never reads it, because every virtual call site passes the object first.
//
// CGameObject — extra vtable method (vtable 0x475f9c; slot +0x58 is shared by most game-object vtables).
// Batch B_extra. Faithful port; see docs/specs/structs/_conventions.md.
// No PseudoC sub_ file or ghidra fcn file (_func_owner.json note); the disassembly
// (docs/disasm/capone_text.dis) is the only evidence.
// <imports>
import { i16, lo16s, ult } from "../runtime/mem.js";
import { setClass, sub_43ae84, sub_43b271 } from "./classes.ts";
// </imports>

// vtable 0x475f9c
export class CGameObject {
    [key: string]: any;   // fields are not declared yet
    // Port of sub_402830 — PseudoC-result/sub_402830.c; ghidra fcn.00402830.c; disasm 0x402830
    // Slot +0x04: Set CGameObject +0x04 (int16). thiscall, ret 4. params: ecx=arg1, s0=arg2.
    /** Stores the int16 world object-table index (+0x04). */
    setObjectId(objectId: any): any {
        // 0x402833: push eax (scratch slot); 0x402834: [ebp-4] = ecx
        const ax = lo16s(objectId);             // 0x402837: mov ax, word ptr [ebp+0x8] (low word of s0)
        this.field_0x4 = ax;                // 0x40283b..0x40283e: mov word ptr [ecx+0x4], ax
        // 0x402845: ret 4. Only ax is written; upper 16 bits of eax are the caller's stale eax.
        // UNVERIFIED: returns the 16-bit value only (ax-only); a caller using eax's upper bits would see stale data.
        return ax;
    }

    // Port of sub_402850 — PseudoC-result/sub_402850.c; ghidra fcn.00402850.c; disasm 0x402850
    // Slot +0x08: Get CGameObject +0x04 (int16). fastcall (ecx = this). Returns ax only.
    /** Returns the int16 world object-table index (+0x04). */
    getObjectId(): any {
        // 0x402853: push eax; 0x402854: [ebp-4] = ecx; 0x402857: eax = [ebp-4]
        // 0x40285a: mov ax, word ptr [eax+0x4]  (ax-only result)
        // UNVERIFIED: ax-only return — upper 16 bits of eax hold the upper half of the `this` pointer (eax = this @0x402857);
        // callers are expected to extend ax themselves (movsx/movzx at each call site).
        return this.field_0x4;
        // 0x402861: ret
    }

    // Port of sub_4028a0 — PseudoC-result/sub_4028a0.c; ghidra fcn.004028a0.c; disasm 0x4028a0
    // Slot +0x1c: forwards to this->vt[+0x18](). fastcall (ecx = this).
    /** Returns the display name; defaults to getName, businesses return their own name. */
    getDisplayName(): any {
        // 0x4028a3: push eax; 0x4028a4: [ebp-4] = ecx; 0x4028a7: ecx = [ebp-4]; 0x4028aa: eax = [ecx]
        return this.getTypeName();     // 0x4028ac: call dword ptr [eax+0x18]; eax passes through
        // 0x4028b2: ret
    }

    // Port of sub_4028c0 — PseudoC-result/sub_4028c0.c; ghidra fcn.004028c0.c; disasm 0x4028c0
    // Slot +0x20: Set CGameObject +0x08 (context ptr). thiscall, ret 4. params: ecx=arg1, s0=arg2.
    /** Stores the CWorld context pointer (+0x08). */
    setWorld(world: any): any {
        // 0x4028c3: push eax; 0x4028c4: [ebp-4] = ecx
        this.field_0x8 = world;               // 0x4028ca..0x4028cd: mov dword ptr [ecx+0x8], eax
        return world;                         // 0x4028d3: ret 4 (eax = s0)
    }

    // Port of sub_4028e0 — PseudoC-result/sub_4028e0.c; ghidra fcn.004028e0.c; disasm 0x4028e0
    // Slot +0x38: Get CGameObject +0x0c (int32). fastcall (ecx = this).
    /** Returns the int32 flag at +0x0c. */
    getAuxFlag(): any {
        // 0x4028e3: push eax; 0x4028e4: [ebp-4] = ecx; 0x4028e7: eax = [ebp-4]
        return this.field_0xc;              // 0x4028ea: mov eax, dword ptr [eax+0xc]; 0x4028f0: ret
    }

    // Port of sub_402c70 — PseudoC-result/sub_402c70.c; ghidra fcn.00402c70.c; disasm 0x402c70
    // Slot +0x18: returns image address 0x475768 (_globals.md: "address only"; _vtables.json: GetName,
    // empty string). No register/stack inputs; ecx (arg1) not read (Q1).
    /** Returns the object's type name string. */
    getTypeName(): any {
        return 0x475768;                    // 0x402c73: mov eax, 0x475768; 0x402c79: ret
    }

    // Port of sub_404ab0 — PseudoC-result/sub_404ab0.c; ghidra fcn.00404ab0.c; disasm 0x404ab0
    // Slot +0x0c: returns 0. No inputs; ecx (arg1) not read (Q1).
    /** Map placement category: 0 none, 1 static (occupies cells), 2 mobile. */
    getPlacementKind(): any {
        return 0;                           // 0x404ab3: xor eax, eax; 0x404ab6: ret
    }

    // Port of sub_404ac0 — PseudoC-result/sub_404ac0.c; ghidra fcn.00404ac0.c; disasm 0x404ac0
    // Slot +0x10: empty, ret 8 (two stack slots s0 = arg2, s1 = arg3, never read). ecx (arg1) not read (Q1).
    /** Draws the single-selection HUD panel: clears buttons, draws portrait/info and commands. */
    drawInfoPanel(surface: any, shiftHeld: any): any {
        // 0x404ac0..0x404ac3: push ebp; mov ebp, esp; pop ebp
        return; // eax not set: original returns caller's stale eax   (0x404ac4: ret 8)
    }

    // Port of sub_404ae0 — PseudoC-result/sub_404ae0.c; ghidra fcn.00404ae0.c; disasm 0x404ae0
    // Slot +0x54: returns 1. No inputs; ecx (arg1) not read (Q1).
    /** Returns nonzero while the object is alive/active (map objects: HP > 0). */
    isAlive(): any {
        return 1;                           // 0x404ae3: mov eax, 0x1; 0x404ae9: ret
    }

    // Port of sub_414f14 — PseudoC-result/sub_414f14.c; ghidra fcn.00414f14.c; disasm 0x414f14
    // Slot +0x14: returns image address 0x477252 (_globals.md: string "Kokeilu\nKok", 11 bytes). No inputs; ecx (arg1) not read (Q1).
    /** Returns the multi-line description text for the object. */
    getDescription(): any {
        return 0x477252;                    // 0x414f17: mov eax, 0x477252; 0x414f1d: ret
    }

    // Port of sub_414f20 — PseudoC-result/sub_414f20.c; ghidra fcn.00414f20.c; disasm 0x414f20
    // Slot +0x44: returns 0. No inputs; ecx (arg1) not read (Q1).
    /** Returns the four-character save-file class tag (e.g. 'BUIL', 'FRPL'). */
    getSaveTag(): any {
        return 0;                           // 0x414f23: xor eax, eax; 0x414f26: ret
    }

    // Port of sub_414f27 — PseudoC-result/sub_414f27.c; ghidra fcn.00414f27.c; disasm 0x414f27
    // Slot +0x3c: returns 4. ret 4 (one stack slot s0 = arg2, never read). ecx (arg1) not read (Q1).
    /** Serialises object state into a save buffer; returns bytes written. */
    saveToBuffer(buffer: any): any {
        return 4;                           // 0x414f2a: mov eax, 0x4; 0x414f30: ret 4
    }

    // Port of sub_414f33 — PseudoC-result/sub_414f33.c; ghidra fcn.00414f33.c; disasm 0x414f33
    // Slot +0x40: returns 4. ret 4 (one stack slot s0 = arg2, never read). ecx (arg1) not read (Q1).
    /** Restores object state from a save buffer; returns bytes read. */
    loadFromBuffer(buffer: any): any {
        return 4;                           // 0x414f36: mov eax, 0x4; 0x414f3c: ret 4
    }

    // Port of sub_414f40 — PseudoC-result/sub_414f40.c; ghidra fcn.00414f40.c; disasm 0x414f40
    // Slot +0x2c: returns 1. ret 4 (one stack slot s0 = arg2, never read). ecx (arg1) not read (Q1).
    /** Handles a scheduled world event (commands: execute); nonzero result removes the event. */
    onTimerEvent(eventCode: any): any {
        return 1;                           // 0x414f43: mov eax, 0x1; 0x414f49: ret 4
    }

    // Port of sub_414f50 — PseudoC-result/sub_414f50.c; ghidra fcn.00414f50.c; disasm 0x414f50
    // Slot +0x24: empty, plain ret. No inputs; ecx (arg1) not read (Q1).
    /** Called after insertion into the world; schedules initial timer events. */
    onAddedToWorld(): any {
        return; // eax not set: original returns caller's stale eax   (0x414f54: ret)
    }

    // Port of sub_414f55 — PseudoC-result/sub_414f55.c; ghidra fcn.00414f55.c; disasm 0x414f55
    // Slot +0x28: for i = 0..14 call sub_43ae84(ecx = this->+0x08 (CWorld), this, i). fastcall (ecx = this).
    // sub_43ae84 ABI: ecx + 2 stack slots (ret 8 @0x43aeed; reads [ebp+8], [ebp+0xc]).
    /** Called on removal; unregisters from world lists 0..14 and releases references. */
    onRemovedFromWorld(): any {
        let bx: any = 0;                         // 0x414f5d: xor ebx, ebx (16-bit counter bx)
        // 0x414f5f: lea edi, [esi+0x8]  (edi = &this->field_0x8)
        let eax: any;
        do {
            const ecx = i16(bx);            // 0x414f62: movsx ecx, bx
            // 0x414f65: push ecx (s1); 0x414f66: push esi (s0); 0x414f67: mov ecx, dword ptr [edi]
            eax = sub_43ae84(this.field_0x8, this, ecx); // 0x414f69: call 0x43ae84
            bx = (bx + 1) & 0xffff;         // 0x414f6e: inc bx
        } while (ult(bx, 0xf));             // 0x414f70..0x414f74: cmp bx, 0xf; jb 0x414f62 (unsigned)
        // 0x414f76..0x414f7a: pop edi/esi/ebx; ret. eax = last sub_43ae84 result.
        return eax;
    }

    // Port of sub_414f80 — PseudoC-result/sub_414f80.c; ghidra fcn.00414f80.c; disasm 0x414f80
    // Slot +0x30: sub_43b271(ecx = this->+0x08 (CWorld), this, arg2). thiscall, ret 4. params: ecx=arg1, s0=arg2.
    // sub_43b271 ABI: ecx + 2 stack slots (ret 8 @0x43b294; pushes [ebp+0xc], [ebp+8]).
    /** Forwards a change notification with flags to the world's UI callback. */
    notifyChange(changeFlags: any): any {
        // 0x414f83: push eax; 0x414f84: [ebp-4] = ecx
        // 0x414f87: push dword ptr [ebp+0x8] (s1 = arg2); 0x414f8a: push dword ptr [ebp-0x4] (s0 = this)
        // 0x414f8d..0x414f90: ecx = [this+0x8]
        return sub_43b271(this.field_0x8, this, changeFlags); // 0x414f93: call 0x43b271; eax passes through
        // 0x414f9b: ret 4
    }

    // Port of sub_414fa0 — PseudoC-result/sub_414fa0.c; ghidra fcn.00414fa0.c; disasm 0x414fa0
    // Slot +0x34: Set CGameObject +0x0c (int32). thiscall, ret 4. params: ecx=arg1, s0=arg2.
    /** Sets the int32 flag at +0x0c (set to 1 for local-player-related objects). */
    setAuxFlag(value: any): any {
        // 0x414fa3: push eax; 0x414fa4: [ebp-4] = ecx
        this.field_0xc = value | 0;           // 0x414faa..0x414fad: mov dword ptr [ecx+0xc], eax
        return value;                         // 0x414fb3: ret 4 (eax = s0)
    }

    // Port of sub_414fb6 — PseudoC-result/sub_414fb6.c; ghidra fcn.00414fb6.c; disasm 0x414fb6
    // Slot +0x4c: empty, ret 4 (one stack slot s0 = arg2, never read). ecx (arg1) not read (Q1).
    /** Writes network/command payload fields to an output stream. */
    writeToStream(stream: any): any {
        return; // eax not set: original returns caller's stale eax   (0x414fba: ret 4)
    }

    // Port of sub_414fc0 — PseudoC-result/sub_414fc0.c; ghidra fcn.00414fc0.c; disasm 0x414fc0
    // Slot +0x48: empty, ret 4 (one stack slot s0 = arg2, never read). ecx (arg1) not read (Q1).
    /** Reads network/command payload fields from an input stream. */
    readFromStream(stream: any): any {
        return; // eax not set: original returns caller's stale eax   (0x414fc4: ret 4)
    }

    // Port of sub_414fc7 — PseudoC-result/sub_414fc7.c; ghidra fcn.00414fc7.c; disasm 0x414fc7
    // Slot +0x50: type id, returns 0 (ControlsCommands.md §0). No inputs; ecx (arg1) not read (Q1).
    /** Returns the object-factory type id used to recreate it from a stream. */
    getFactoryId(): any {
        return 0;                           // 0x414fca: xor eax, eax; 0x414fcd: ret
    }

    // Port of sub_402900 — PseudoC-result/sub_402900.c (absent); ghidra fcn.00402900.c (absent); disasm 0x402900
    // Vtable slot +0x58. No stack args (ret at 0x402909); ecx not read.
    // _abi.json: params [ecx] (Q1).
    /** Asked before freeing a purged object; nonzero allows deletion. */
    canBeDeleted(): any {
      return 1; // 0x402903: mov eax, 0x1; 0x402909: ret
    }

    vt0(...args: any[]): any { return (this as any).getKind(...args); }   // call sites not yet resolved

    vt4(...args: any[]): any { return (this as any).setObjectId(...args); }   // call sites not yet resolved

    vt8(...args: any[]): any { return (this as any).getObjectId(...args); }   // call sites not yet resolved

    vtc(...args: any[]): any { return (this as any).getPlacementKind(...args); }   // call sites not yet resolved

    vt10(...args: any[]): any { return (this as any).drawInfoPanel(...args); }   // call sites not yet resolved

    vt14(...args: any[]): any { return (this as any).getDescription(...args); }   // call sites not yet resolved

    vt18(...args: any[]): any { return (this as any).getTypeName(...args); }   // call sites not yet resolved

    vt1c(...args: any[]): any { return (this as any).getDisplayName(...args); }   // call sites not yet resolved

    vt20(...args: any[]): any { return (this as any).setWorld(...args); }   // call sites not yet resolved

    vt24(...args: any[]): any { return (this as any).onAddedToWorld(...args); }   // call sites not yet resolved

    vt28(...args: any[]): any { return (this as any).onRemovedFromWorld(...args); }   // call sites not yet resolved

    vt2c(...args: any[]): any { return (this as any).onTimerEvent(...args); }   // call sites not yet resolved

    vt30(...args: any[]): any { return (this as any).notifyChange(...args); }   // call sites not yet resolved

    vt34(...args: any[]): any { return (this as any).setAuxFlag(...args); }   // call sites not yet resolved

    vt38(...args: any[]): any { return (this as any).getAuxFlag(...args); }   // call sites not yet resolved

    vt3c(...args: any[]): any { return (this as any).saveToBuffer(...args); }   // call sites not yet resolved

    vt40(...args: any[]): any { return (this as any).loadFromBuffer(...args); }   // call sites not yet resolved

    vt44(...args: any[]): any { return (this as any).getSaveTag(...args); }   // call sites not yet resolved

    vt48(...args: any[]): any { return (this as any).readFromStream(...args); }   // call sites not yet resolved

    vt4c(...args: any[]): any { return (this as any).writeToStream(...args); }   // call sites not yet resolved

    vt50(...args: any[]): any { return (this as any).getFactoryId(...args); }   // call sites not yet resolved

    vt54(...args: any[]): any { return (this as any).isAlive(...args); }   // call sites not yet resolved

    vt58(...args: any[]): any { return (this as any).canBeDeleted(...args); }   // call sites not yet resolved
}

// Port of sub_404bc0 — PseudoC-result/sub_404bc0.c; ghidra fcn.00404bc0.c; disasm 0x404bc0
// CGameObject default ctor (fastcall, ecx = this). Does NOT touch +0x08 / +0x0c (GameObjectBase.md §1).
export function sub_404bc0(arg1: any) {
    const eax = arg1;                   // 0x404bc3: mov eax, ecx
    setClass(eax, CGameObject);             // 0x404bc5: mov dword ptr [eax], 0x475f9c
    eax.field_0x4 = 0;                  // 0x404bcb: mov word ptr [eax+0x4], 0x0
    return eax;                         // 0x404bd2: ret (eax = this)
}

// Port of sub_414ef0 — PseudoC-result/sub_414ef0.c; ghidra fcn.00414ef0.c; disasm 0x414ef0
// CGameObject ctor(world) (thiscall, ret 4). params: ecx=arg1, s0=arg2.
export function sub_414ef0(arg1: any, arg2: any) {
    const edx = arg1;                   // 0x414ef3: mov edx, ecx
    const eax = arg2;                   // 0x414ef5: mov eax, dword ptr [ebp+0x8]
    edx.field_0x8 = eax;                // 0x414ef8: mov dword ptr [edx+0x8], eax
    setClass(edx, CGameObject);             // 0x414efb: mov dword ptr [edx], 0x475f9c
    edx.field_0xc = 0;                  // 0x414f01: mov dword ptr [edx+0xc], 0x0
    edx.field_0x4 = 0;                  // 0x414f08: mov word ptr [edx+0x4], 0x0
    return edx;                         // 0x414f0e: mov eax, edx; 0x414f11: ret 4
}
