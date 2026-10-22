// CMapObject (part 1) — vtable 0x48b768, base CGameObject, size 0x28
// (docs/specs/structs/GameObjectBase.md §3; _layouts.json "CMapObject"; _vtables.json "0x48b768").
// Fields used here: +0x10 i32 (selection flag), +0x14 ptr (owner), +0x18 i32 (relation).
//
// ABI note (_conventions.md §7a, _abi.md Q1): every function here is a vtable-slot target, so it
// takes ecx (`arg1`) first even when the body never reads it, matching the virtual call form
// obj.vtable[off](obj, ...). Stack slots are named s0, s1, ... and the count comes from `ret N` (N / 4).
//
// CMapObject (part 2) — vtable 0x48b768, base CGameObject, size 0x28
// (docs/specs/structs/GameObjectBase.md §3; _layouts.json "CMapObject"; _vtables.json "0x48b768").
// Fields: +0x08 world ptr (CGameObject), +0x10 i32 selection flag, +0x14 ptr owner, +0x18 i32 relation,
// +0x1c i32 timestamp, +0x20 u16 HP (mixed signedness, G1: each read site extends as its instruction does),
// +0x24 i32 marker frame.
//
// ABI (_conventions.md §7a, _abi.json): JS params = _abi.json "params"; vtable-slot targets take ecx first
// (Q1) even when the body never reads it. Stack slots are s0, s1, ... (count from `ret N`).
//
// CMapObject (part 3) — vtable 0x48b768, base CGameObject, size 0x28
// (docs/specs/structs/GameObjectBase.md §3; _layouts.json "CMapObject"; _vtables.json "0x48b768").
// Fields used here: +0x08 world ptr (CGameObject base), +0x14 ptr (owner), +0x1c i32 (timestamp).
//
// ABI (_conventions.md §7a, _abi.json): JS params = _abi.json "params"; vtable-slot targets take ecx first
// (Q1) even when the body never reads it. Stack slots are s0, s1, ... (count from `ret N`).
//
// CMapObject — extra vtable methods (vtable 0x48b768; slots shared by many derived vtables, see _vtables.json).
// Batch B_extra. Faithful port; see docs/specs/structs/_conventions.md.
// Neither method has a PseudoC sub_ file or a ghidra fcn file (_func_owner.json note); the disassembly
// (docs/disasm/capone_text.dis) is the only evidence.
// <imports>
import { zeroInit } from "../runtime/layouts.js";
import { fieldPtr, hi16s, i16, lo16s, localRef, pack16, setHi16, setLo16, u16, ugt } from "../runtime/mem.js";
import { add, sqrt, toFloat32 } from "../runtime/x87.js";
import { sub_437780 } from "./C437693.js";
import { sub_403430 } from "./CPtr.js";
import { CGameObject, setClass, sub_43b187 } from "./classes.ts";
import { sub_469fd4 } from "./crt.js";
import { sub_408a92 } from "./free_407e51.js";
import { sub_437760 } from "./free_433b20.js";
// </imports>

// vtable 0x48b768
export class CMapObject extends CGameObject {
    // Port of sub_402930 — PseudoC-result/sub_402930.c; ghidra fcn.00402930.c; disasm 0x402930
    // CMapObject slot +0x6c: getter of +0x10 (int32). fastcall (ecx = this), plain ret.
    /** Returns the selection flag (+0x10). */
    isSelected(): any {
        // 0x402933: push eax (scratch slot); 0x402934: [ebp-4] = ecx; 0x402937: eax = [ebp-4]
        return this.field_0x10;             // 0x40293a: mov eax, dword ptr [eax+0x10]; 0x402940: ret
    }

    // Port of sub_402950 — PseudoC-result/sub_402950.c; ghidra fcn.00402950.c; disasm 0x402950
    // CMapObject slot +0x78: getter of +0x14 (owner ptr). fastcall (ecx = this), plain ret.
    /** Returns the owning player (+0x14). */
    getOwner(): any {
        // 0x402953: push eax (scratch slot); 0x402954: [ebp-4] = ecx; 0x402957: eax = [ebp-4]
        return this.field_0x14;             // 0x40295a: mov eax, dword ptr [eax+0x14]; 0x402960: ret
    }

    // Port of sub_4029d0 — PseudoC-result/sub_4029d0.c; ghidra fcn.004029d0.c; disasm 0x4029d0
    // CMapObject slot +0x94: returns 0. No inputs, plain ret. ecx param per §7a Q1 (vtable slot; unused).
    /** Returns 1 for mobile map objects (units, vehicles), 0 otherwise. */
    isMobileObject(): any {
        return 0;                           // 0x4029d3: xor eax, eax; 0x4029d6: ret
    }

    // Port of sub_4029e0 — PseudoC-result/sub_4029e0.c; ghidra fcn.004029e0.c; disasm 0x4029e0
    // CMapObject slot +0x98: empty, ret 8 (two stack slots s0, s1, never read). ecx not read. ecx param per §7a Q1 (vtable slot; unused).
    /** Reacts to a notification event code sent by another object or player. */
    handleNotification(eventCode: any, sender: any): any {
        // 0x4029e0..0x4029e3: push ebp; mov ebp, esp; pop ebp
        return; // eax not set: original returns caller's stale eax   (0x4029e4: ret 8)
    }

    // Port of sub_4029f0 — PseudoC-result/sub_4029f0.c; ghidra fcn.004029f0.c; disasm 0x4029f0
    // CMapObject slot +0x9c: empty, ret 4 (one stack slot s0, never read). ecx not read. ecx param per §7a Q1 (vtable slot; unused).
    /** Stores the command currently assigned to or targeting this object. */
    setCurrentCommand(command: any): any {
        // 0x4029f0..0x4029f3: push ebp; mov ebp, esp; pop ebp
        return; // eax not set: original returns caller's stale eax   (0x4029f4: ret 4)
    }

    // Port of sub_402a00 — PseudoC-result/sub_402a00.c; ghidra fcn.00402a00.c; disasm 0x402a00
    // CMapObject slot +0xa0: returns 0. No inputs, plain ret. ecx param per §7a Q1 (vtable slot; unused).
    /** Returns the command currently assigned to or targeting this object. */
    getCurrentCommand(): any {
        return 0;                           // 0x402a03: xor eax, eax; 0x402a06: ret
    }

    // Port of sub_402a10 — PseudoC-result/sub_402a10.c; ghidra fcn.00402a10.c; disasm 0x402a10
    // CMapObject slot +0xac: returns 0. ret 4 (one stack slot s0, never read). ecx not read. ecx param per §7a Q1 (vtable slot; unused).
    /** Returns whether the given command button is available. */
    isCommandEnabled(commandId: any): any {
        return 0;                           // 0x402a13: xor eax, eax; 0x402a16: ret 4
    }

    // Port of sub_402a20 — PseudoC-result/sub_402a20.c; ghidra fcn.00402a20.c; disasm 0x402a20
    // CMapObject slot +0xb0: empty, ret 8 (two stack slots s0, s1, never read). ecx not read. ecx param per §7a Q1 (vtable slot; unused).
    /** Draws the command panel for a multi-object selection (no portrait). */
    drawGroupPanel(surface: any, shiftHeld: any): any {
        // 0x402a20..0x402a23: push ebp; mov ebp, esp; pop ebp
        return; // eax not set: original returns caller's stale eax   (0x402a24: ret 8)
    }

    // Port of sub_402a30 — PseudoC-result/sub_402a30.c; ghidra fcn.00402a30.c; disasm 0x402a30
    // CMapObject slot +0xb8: returns 0. No inputs, plain ret. ecx param per §7a Q1 (vtable slot; unused).
    /** Returns the screen-space height used for mouse hit-testing. */
    getPickHeight(): any {
        return 0;                           // 0x402a33: xor eax, eax; 0x402a36: ret
    }

    // Port of sub_402a40 — PseudoC-result/sub_402a40.c; ghidra fcn.00402a40.c; disasm 0x402a40
    // CMapObject slot +0xbc: empty, ret 4 (one stack slot s0, never read). ecx not read. ecx param per §7a Q1 (vtable slot; unused).
    /** Executes a command-button request, creating and issuing a command object. */
    issueCommand(commandId: any): any {
        // 0x402a40..0x402a43: push ebp; mov ebp, esp; pop ebp
        return; // eax not set: original returns caller's stale eax   (0x402a44: ret 4)
    }

    // Port of sub_402a50 — PseudoC-result/sub_402a50.c; ghidra fcn.00402a50.c; disasm 0x402a50
    // CMapObject slot +0xc0: empty, ret 8 (two stack slots s0, s1, never read). ecx not read. ecx param per §7a Q1 (vtable slot; unused).
    /** Executes a command targeting a map cell. */
    issueCommandAtCell(commandId: any, cellPos: any): any {
        // 0x402a50..0x402a53: push ebp; mov ebp, esp; pop ebp
        return; // eax not set: original returns caller's stale eax   (0x402a54: ret 8)
    }

    // Port of sub_402a60 — PseudoC-result/sub_402a60.c; ghidra fcn.00402a60.c; disasm 0x402a60
    // CMapObject slot +0xc4: returns 0. ret 0x10 (four stack slots s0..s3, never read). ecx not read. ecx param per §7a Q1 (vtable slot; unused).
    /** Maps a keyboard hotkey to a command request; returns 1 if handled. */
    handleHotkey(keyChar: any, unused1: any, unused2: any, unused3: any): any {
        return 0;                           // 0x402a63: xor eax, eax; 0x402a66: ret 0x10
    }

    // Port of sub_402a70 — PseudoC-result/sub_402a70.c; ghidra fcn.00402a70.c; disasm 0x402a70
    // CMapObject slot +0xc8: empty, ret 8 (two stack slots s0, s1, never read). ecx not read. ecx param per §7a Q1 (vtable slot; unused).
    /** Issues the default right-click order against a target object. */
    issueOrderOnTarget(target: any, modifier: any): any {
        // 0x402a70..0x402a73: push ebp; mov ebp, esp; pop ebp
        return; // eax not set: original returns caller's stale eax   (0x402a74: ret 8)
    }

    // Port of sub_402a80 — PseudoC-result/sub_402a80.c; ghidra fcn.00402a80.c; disasm 0x402a80
    // CMapObject slot +0xcc: returns 0. No inputs, plain ret. ecx param per §7a Q1 (vtable slot; unused).
    /** Returns 1 if the object responds to hotkeys/orders (characters). */
    handlesHotkeys(): any {
        return 0;                           // 0x402a83: xor eax, eax; 0x402a86: ret
    }

    // Port of sub_402a90 — PseudoC-result/sub_402a90.c; ghidra fcn.00402a90.c; disasm 0x402a90
    // CMapObject slot +0xd4: returns 0. No inputs, plain ret. ecx param per §7a Q1 (vtable slot; unused).
    /** Returns nonzero when the minimap marker should flash (e.g. under attack). */
    shouldFlashOnMinimap(): any {
        return 0;                           // 0x402a93: xor eax, eax; 0x402a96: ret
    }

    // Port of sub_402aa0 — PseudoC-result/sub_402aa0.c; ghidra fcn.00402aa0.c; disasm 0x402aa0
    // CMapObject slot +0xe4: getter of +0x18 (int32). fastcall (ecx = this), plain ret.
    /** Returns the cached relation of the local player to the owner (+0x18). */
    getRelation(): any {
        // 0x402aa3: push eax (scratch slot); 0x402aa4: [ebp-4] = ecx; 0x402aa7: eax = [ebp-4]
        return this.field_0x18;             // 0x402aaa: mov eax, dword ptr [eax+0x18]; 0x402ab0: ret
    }

    // Port of sub_402ac0 — PseudoC-result/sub_402ac0.c; ghidra fcn.00402ac0.c; disasm 0x402ac0
    // CMapObject slot +0xe8: returns 0. No inputs, plain ret. ecx param per §7a Q1 (vtable slot; unused).
    /** Returns the sight radius in cells used for revealing. */
    getVisionRadius(): any {
        return 0;                           // 0x402ac3: xor eax, eax; 0x402ac6: ret
    }

    // Port of sub_402ad0 — PseudoC-result/sub_402ad0.c; ghidra fcn.00402ad0.c; disasm 0x402ad0
    // CMapObject slot +0x108: returns 0. No inputs, plain ret. ecx param per §7a Q1 (vtable slot; unused).
    /** Returns how many damage rolls one attack performs. */
    getShotsPerAttack(): any {
        return 0;                           // 0x402ad3: xor eax, eax; 0x402ad6: ret
    }

    // Port of sub_402ae0 — PseudoC-result/sub_402ae0.c; ghidra fcn.00402ae0.c; disasm 0x402ae0
    // CMapObject slot +0x10c: returns 0. ret 4 (one stack slot s0, never read). ecx not read. ecx param per §7a Q1 (vtable slot; unused).
    /** Returns the minimum damage dealt to the given target. */
    getMinDamage(target: any): any {
        return 0;                           // 0x402ae3: xor eax, eax; 0x402ae6: ret 4
    }

    // Port of sub_402af0 — PseudoC-result/sub_402af0.c; ghidra fcn.00402af0.c; disasm 0x402af0
    // CMapObject slot +0x110: returns 0. ret 4 (one stack slot s0, never read). ecx not read. ecx param per §7a Q1 (vtable slot; unused).
    /** Returns the maximum damage dealt to the given target. */
    getMaxDamage(target: any): any {
        return 0;                           // 0x402af3: xor eax, eax; 0x402af6: ret 4
    }

    // Port of sub_402b10 — PseudoC-result/sub_402b10.c; ghidra fcn.00402b10.c; disasm 0x402b10
    // CMapObject slot +0x11c: returns 0. No inputs, plain ret. ecx param per §7a Q1 (vtable slot; unused).
    /** Returns 1 if recently hit or currently fighting. */
    isUnderAttack(): any {
        return 0;                           // 0x402b13: xor eax, eax; 0x402b16: ret
    }

    // Port of sub_402b20 — PseudoC-result/sub_402b20.c; ghidra fcn.00402b20.c; disasm 0x402b20
    // CMapObject slot +0x120: returns 1. No inputs, plain ret. ecx param per §7a Q1 (vtable slot; unused).
    /** Returns the area-of-effect radius in cells for attacks. */
    getAttackRadius(): any {
        return 1;                           // 0x402b23: mov eax, 0x1; 0x402b29: ret
    }

    // Port of sub_402b30 — PseudoC-result/sub_402b30.c; ghidra fcn.00402b30.c; disasm 0x402b30
    // CMapObject slot +0x124: returns 0. No inputs, plain ret. ecx param per §7a Q1 (vtable slot; unused).
    /** Returns percent chance a shot lands on a random nearby cell. */
    getScatterChance(): any {
        return 0;                           // 0x402b33: xor eax, eax; 0x402b36: ret
    }

    // Port of sub_402b40 — PseudoC-result/sub_402b40.c; ghidra fcn.00402b40.c; disasm 0x402b40
    // CMapObject slot +0x128: forwards to this->vt[+0x68](). fastcall (ecx = this), plain ret.
    /** Returns the portrait/icon sprite index; defaults to getSpriteId. */
    getPortraitSprite(): any {
        // 0x402b43: push eax (scratch slot); 0x402b44: [ebp-4] = ecx; 0x402b47: ecx = [ebp-4]
        // 0x402b4a: eax = [ecx] (vtable)
        return this.getSpriteId();     // 0x402b4c: call dword ptr [eax+0x68]; eax passes through
        // 0x402b4f: mov esp, ebp; 0x402b51: pop ebp; 0x402b52: ret
    }

    // Port of sub_424050 — PseudoC-result/sub_424050.c; ghidra fcn.00424050.c; disasm 0x424050
    // CMapObject slot +0x80: empty, ret 4 (one stack slot s0, never read). ecx not read. ecx param per §7a Q1 (vtable slot; unused).
    /** Adds a unit to this static object's occupant list. */
    addOccupant(occupant: any): any {
        // 0x424050..0x424053: push ebp; mov ebp, esp; pop ebp
        return; // eax not set: original returns caller's stale eax   (0x424054: ret 4)
    }

    // Port of sub_424060 — PseudoC-result/sub_424060.c; ghidra fcn.00424060.c (absent); disasm 0x424060
    // Vtable slot +0x84 (CMapObject/CMobileObject/CCop/...). Empty, ret 4 (one stack slot s0, never read).
    // ecx param per §7a Q1 (vtable slot; unused).
    /** Removes a unit from this static object's occupant list. */
    removeOccupant(occupant: any): any {
      // 0x424060..0x424063: push ebp; mov ebp, esp; pop ebp
      return; // eax not set: original returns caller's stale eax   (0x424064: ret 4)
    }

    // Port of sub_424070 — PseudoC-result/sub_424070.c; ghidra fcn.00424070.c (absent); disasm 0x424070
    // Vtable slot +0x88. Returns 0. No inputs, plain ret. ecx param per §7a Q1 (vtable slot; unused).
    /** Returns the embedded list of occupants (static objects), else null. */
    getOccupantList(): any {
      return 0;                             // 0x424073: xor eax, eax; 0x424076: ret
    }

    // Port of sub_4240a0 — PseudoC-result/sub_4240a0.c; ghidra fcn.004240a0.c (absent); disasm 0x4240a0
    // Vtable slot +0x90. Returns 0. No inputs, plain ret. ecx param per §7a Q1 (vtable slot; unused).
    /** Returns 1 for static map objects (buildings, lots), 0 otherwise. */
    isStaticObject(): any {
      return 0;                             // 0x4240a3: xor eax, eax; 0x4240a6: ret
    }

    // Port of sub_4240e0 — PseudoC-result/sub_4240e0.c; ghidra fcn.004240e0.c (absent); disasm 0x4240e0
    // Vtable slot +0xa4 (Draw in the base). Empty, ret 0x14 (five stack slots s0..s4, never read).
    // ecx param per §7a Q1 (vtable slot; unused).
    /** Draws the object on the map view at screen x, y. */
    draw(tileDrawer: any, x: any, y: any, blockSpriteArg: any, animate: any): any {
      // 0x4240e0..0x4240e3: push ebp; mov ebp, esp; pop ebp
      return; // eax not set: original returns caller's stale eax   (0x4240e4: ret 0x14)
    }

    // Port of sub_4240f0 — PseudoC-result/sub_4240f0.c; ghidra fcn.004240f0.c (absent); disasm 0x4240f0
    // Vtable slot +0xa8. Empty, ret 0xc (three stack slots s0..s2, never read).
    // ecx param per §7a Q1 (vtable slot; unused).
    /** Draws just the current sprite (and first occupant) if visible. */
    drawSprite(tileDrawer: any, x: any, y: any): any {
      // 0x4240f0..0x4240f3: push ebp; mov ebp, esp; pop ebp
      return; // eax not set: original returns caller's stale eax   (0x4240f4: ret 0xc)
    }

    // Port of sub_424220 — PseudoC-result/sub_424220.c; ghidra fcn.00424220.c (absent); disasm 0x424220
    // Vtable slot +0x5c (CMapObject/CMobileObject). Empty, plain ret. ecx param per §7a Q1 (vtable slot; unused).
    /** Periodic scan of nearby cells: reveals/marks seen objects and finds targets. */
    scanSurroundings(): any {
      // 0x424220..0x424223: push ebp; mov ebp, esp; pop ebp
      return; // eax not set: original returns caller's stale eax   (0x424224: ret)
    }

    // Port of sub_4385d5 — PseudoC-result/sub_4385d5.c; ghidra fcn.004385d5.c (absent); disasm 0x4385d5
    // CMapObject slot +0x70: set selection flag +0x10. thiscall (this, s0), ret 4 (0x438602).
    // If s0 != 0 and +0x10 == 0 it first calls this->vt[+0xd0](1). Returns s0 (eax = [ebp+8] @0x4385f3).
    /** Sets the selection flag, playing the select sound and resetting the marker frame. */
    setSelected(selected: any): any {
      // 0x4385db..0x4385df: cmp dword [ebp+8], 0; je 0x4385f3
      if (selected !== 0) {
        // 0x4385e1..0x4385e5: cmp dword [ebx+0x10], 0; jne 0x4385f3
        if (this.field_0x10 === 0) {
          // 0x4385e7..0x4385ed: push 1; ecx = ebx; call [vt+0xd0]
          this.playEventSound(1);
        }
      }
      this.field_0x10 = selected | 0;            // 0x4385f6: mov dword [ebx+0x10], eax
      this.field_0x24 = 0;                  // 0x4385f9: mov dword [ebx+0x24], 0
      return selected;                           // 0x438602: ret 4
    }

    // Port of sub_438605 — PseudoC-result/sub_438605.c; ghidra fcn.00438605.c; disasm 0x438605
    // CMapObject slot +0xd0: if (int16)s0 == 1, calls sub_408a92(9, 0) (cdecl, caller pops 8). ret 4 (0x438620).
    // ecx is not read (§7a Q1 param).
    /** Plays the selection/acknowledgement sound for an event. */
    playEventSound(eventId: any): any {
      const eax = lo16s(eventId);                // 0x438608: movsx eax, word [ebp+8]
      // 0x43860c..0x438611: cmp eax, 1; je 0x438613; jmp 0x43861f
      if (eax === 1) {
        // 0x438613..0x43861c: push 0; push 9; call sub_408a92; add esp, 8
        sub_408a92(9, 0);
        // _abi.json sub_408a92 returns "none": eax keeps this function's value (eax = movsx s0 = 1 @0x438608),
        // which is exactly the original when [0x477994] == 0 (sub_408a92 @0x408a9c skips everything).
        // UNVERIFIED: when [0x477994] != 0, sub_408a92 overwrites eax (movsx @0x408a9e, then sub_41d670's eax)
        // and that value is what this function really returns (stale register, not representable). No caller reads it
        // with s0 == 1: of the three vt+0xd0 sites, 0x4385ed (sub_4385d5) ignores eax, 0x428748 pushes 2, and
        // 0x4218ea calls it on a CPlayer ([edi+0x14], slot +0xd0 = sub_4313c6), never on this class.
        return eax;                         // 0x43861f..0x438620: pop ebp; ret 4
      }
      return eax;                           // 0x43861f..0x438620: pop ebp; ret 4 (eax = movsx word s0)
    }

    // Port of sub_438623 — PseudoC-result/sub_438623.c; ghidra fcn.00438623.c (absent); disasm 0x438623
    // Vtable slot +0x68. Returns 0. No inputs, plain ret. ecx param per §7a Q1 (vtable slot; unused).
    /** Returns the Chicago.tile sprite index for the current state. */
    getSpriteId(): any {
      return 0;                             // 0x438626: xor eax, eax; 0x438629: ret
    }

    // Port of sub_438630 — PseudoC-result/sub_438630.c; ghidra fcn.00438630.c; disasm 0x438630
    // CMapObject slot +0x24: recompute relation +0x18. fastcall (ecx = this), plain ret.
    // +0x18 = 0 when GetKind() == 5 and the owner (+0x14) is the local player (sub_43c184(world)), else 5.
    // eax at return is the last value computed (GetKind() result, or the sub_43c184 result).
    onAddedToWorld(): any {
      // 0x438633..0x43863a: push ebx; ebx = ecx; ecx = ebx; eax = [ebx]; call [eax] (GetKind)
      let eax: any = this.getKind();
      // 0x43863c..0x43863f: cmp eax, 5; jne 0x438657
      if (eax === 5) {
        // 0x438641..0x438644: ecx = [ebx+8]; call sub_43c184
        eax = this.field_0x8.getLocalPlayer();
        // 0x438649..0x43864c: cmp eax, dword [ebx+0x14]; jne 0x438657
        if (eax === this.field_0x14) {
          this.field_0x18 = 0;              // 0x43864e: mov dword [ebx+0x18], 0
          return eax;                       // 0x438655: jmp 0x43865e; 0x43865e..0x438660: pop ebx; pop ebp; ret
        }
      }
      this.field_0x18 = 5;                  // 0x438657: mov dword [ebx+0x18], 0x5
      return eax;                           // 0x43865e..0x438660: pop ebx; pop ebp; ret
    }

    // Port of sub_438661 — PseudoC-result/sub_438661.c; ghidra fcn.00438661.c (absent); disasm 0x438661
    // CMapObject slot +0x28: sub_414f55(this) (remove from world lists 0..14); then, if this->vt[+0x6c]()
    // (selection flag) is non-zero, sub_43b271(world, 0, 0x800). fastcall, plain ret.
    onRemovedFromWorld(): any {
      // 0x438664..0x438669: push ebx; ebx = ecx; ecx = ebx; call sub_414f55
      super.onRemovedFromWorld();
      // 0x43866e..0x438672: ecx = ebx; eax = [ebx]; call [eax+0x6c]
      let eax: any = this.isSelected();
      // 0x438675..0x438677: test eax, eax; je 0x438688
      if (eax) {
        // 0x438679..0x438683: push 0x800; push 0; ecx = [ebx+8]; call sub_43b271 (ret 8)
        eax = this.field_0x8.invokeNotifyCallback(0, 0x800);
      }
      return eax;                           // 0x438688..0x43868a: pop ebx; pop ebp; ret
    }

    // Port of sub_438690 — PseudoC-result/sub_438690.c; ghidra fcn.00438690.c (absent); disasm 0x438690
    // CMapObject slot +0x74: SetOwner. thiscall (this, s0 = new owner ptr), ret 4 (0x4386c6).
    // When the owner changes and the new owner is the local player (sub_43c184(world)), calls this->vt[+0xe0]().
    /** Changes the owning player and refreshes relation/notifications. */
    setOwner(owner: any): any {
      // 0x438697: lea eax, [ebx+0x14]; 0x43869f: [ebp-4] = eax (pointer to +0x14, local only)
      // 0x43869a..0x4386a2: ecx = [eax]; cmp ecx, [ebp+8]; je 0x4386c2
      if (this.field_0x14 === owner) {
        // UNVERIFIED: eax = &this->+0x14 (the lea @0x438697) is the return value on this path; represented
        // as fieldPtr. No caller of slot +0x74 was found to read it.
        return fieldPtr(this, 0x14);        // 0x4386c2..0x4386c6: pop ebx; mov esp, ebp; pop ebp; ret 4
      }
      this.field_0x14 = owner;                 // 0x4386a4..0x4386a7: ecx = [ebp+8]; mov dword [eax], ecx
      // 0x4386a9..0x4386ac: ecx = [ebx+8]; call sub_43c184
      let eax: any = this.field_0x8.getLocalPlayer();
      // 0x4386b1..0x4386b6: ecx = [ebp-4]; cmp eax, dword [ecx] (+0x14); jne 0x4386c2
      if (eax === this.field_0x14) {
        // 0x4386b8..0x4386bc: ecx = ebx; eax = [ebx]; call [eax+0xe0]
        eax = this.updateRelation();
      }
      return eax;                           // 0x4386c2..0x4386c6: ret 4
    }

    // Port of sub_4386d0 — PseudoC-result/sub_4386d0.c; ghidra fcn.004386d0.c; disasm 0x4386d0
    // CMapObject slot +0xe0: +0x18 = localPlayer->vt[+0xe0](+0x14). fastcall, plain ret. Returns that value.
    /** Recomputes the local player's relation to the owner (+0x18). */
    updateRelation(): any {
      // 0x4386d7: push dword [ebx+0x14] (argument of the vt[+0xe0] call below)
      // 0x4386da..0x4386dd: ecx = [ebx+8]; call sub_43c184 (no stack args; the push stays for the next call)
      const esi = this.field_0x8.getLocalPlayer();
      // 0x4386e2..0x4386e8: esi = eax; ecx = esi; edx = [esi]; call [edx+0xe0] (s0 = the +0x14 push @0x4386d7)
      const eax = esi.getRelation(this.field_0x14);
      this.field_0x18 = eax | 0;            // 0x4386ee: mov dword [ebx+0x18], eax
      return eax;                           // 0x4386f1..0x4386f4: pop esi; pop ebx; pop ebp; ret
    }

    // Port of sub_4386f5 — PseudoC-result/sub_4386f5.c; ghidra fcn.004386f5.c (absent); disasm 0x4386f5
    // CMapObject slot +0x30: forwards to sub_414f80(this, s0). thiscall, ret 4 (0x43870a).
    notifyChange(changeFlags: any): any {
      // 0x4386f8..0x4386f9: push eax (scratch); [ebp-4] = ecx
      // 0x4386fc..0x438702: push [ebp+8]; ecx = [ebp-4]; call sub_414f80 (ret 4); eax passes through
      return super.notifyChange(changeFlags);
    }

    // Port of sub_438710 — PseudoC-result/sub_438710.c; ghidra fcn.00438710.c; disasm 0x438710
    // CMapObject slot +0xec: adjust HP (+0x20) by the int16 delta s0 and clamp to [0, this->vt[+0xf8]()].
    // If HP was non-zero and becomes 0, calls this->vt[+0xfc](s1). thiscall, ret 8 (0x43877c); eax not set.
    // G1: this function reads +0x20 signed (movsx) and tests it with 16-bit cmp.
    /** Adds a signed HP delta clamped to [0, max]; calls onDestroyed at 0. */
    adjustHitPoints(delta: any, source: any): any {
      const si = lo16s(delta);                 // 0x438717: mov si, word [ebp+8]
      // 0x43871b: lea ecx, [ebx+0x20] (local pointer to +0x20)
      // 0x43871e..0x438722: cmp word [ecx], 0; je 0x438779
      if ((this.field_0x20 & 0xffff) === 0) {
        return; // eax not set: original returns caller's stale eax   (0x438779..0x43877c: ret 8)
      }
      // 0x438724..0x43872a: edx = movsx word [ecx]; eax = movsx si; add edx, eax (32-bit)
      const edx = (i16(this.field_0x20) + si) | 0;
      // 0x43872c..0x43872e: test edx, edx; jns 0x438737
      if (edx < 0) {
        this.field_0x20 = 0;                // 0x438730: mov word [ecx], 0
      } else {
        // 0x438737..0x43873e: ecx = movsx word [ebx+0x20]; edx = movsx si; add ecx, edx (32-bit)
        // 0x438740: push ecx (saved across the call; popped @0x43874c — not an argument)
        const ecx = (i16(this.field_0x20) + si) | 0;
        // 0x438741..0x438745: ecx = ebx; edx = [ebx]; call [edx+0xf8] (max HP); 0x43874b: cwde
        const eax = lo16s(this.getMaxHitPoints());
        // 0x43874c..0x43874f: pop ecx; cmp ecx, eax; jle 0x438761 (signed 32-bit)
        if (ecx > eax) {
          // 0x438751..0x438755: ecx = ebx; eax = [ebx]; call [eax+0xf8]
          // 0x43875b: mov word [ebx+0x20], ax
          this.field_0x20 = this.getMaxHitPoints() & 0xffff;
        } else {
          this.field_0x20 = (this.field_0x20 + si) & 0xffff;   // 0x438761: add word [ebx+0x20], si
        }
      }
      // 0x438765..0x43876a: cmp word [ebx+0x20], 0; jne 0x438779
      if ((this.field_0x20 & 0xffff) === 0) {
        // 0x43876c..0x438773: push dword [ebp+0xc]; ecx = ebx; eax = [ebx]; call [eax+0xfc]
        this.onDestroyed(source);
      }
      return; // eax not set: original returns caller's stale eax   (0x438779..0x43877c: ret 8)
    }

    // Port of sub_438780 — PseudoC-result/sub_438780.c; ghidra fcn.00438780.c (absent); disasm 0x438780
    // CMapObject slot +0xf0: returns 1 if this->vt[+0xf8]() (max HP) > (uint16)+0x20 (unsigned ja), else 0.
    /** Returns whether current HP is below maximum HP. */
    isDamaged(): any {
      // 0x438783..0x43878a: push ebx; ebx = ecx; ecx = ebx; eax = [ebx]; call [eax+0xf8]
      const eax = this.getMaxHitPoints();
      const ecx = u16(this.field_0x20);     // 0x438790: movzx ecx, word [ebx+0x20]
      // 0x438794..0x43879d: cmp eax, ecx; mov eax, 1; ja 0x43879f; xor eax, eax
      return ugt(eax, ecx) ? 1 : 0;
    }

    // Port of sub_4387a2 — PseudoC-result/sub_4387a2.c; ghidra fcn.004387a2.c (absent); disasm 0x4387a2
    // CMapObject slot +0x54: returns (+0x20 != 0) as 0/1. fastcall, plain ret.
    isAlive(): any {
      // 0x4387a5..0x4387a9: push eax (scratch); [ebp-4] = ecx; eax = [ebp-4]
      const ax = this.field_0x20 & 0xffff;  // 0x4387ac: mov ax, word [eax+0x20]
      // 0x4387b0: neg ax (CF = ax != 0); 0x4387b3: sbb eax, eax (= -CF); 0x4387b5: neg eax (= CF)
      return ax !== 0 ? 1 : 0;
    }

    // Port of sub_4387c0 — PseudoC-result/sub_4387c0.c; ghidra fcn.004387c0.c (absent); disasm 0x4387c0
    // CMapObject slot +0xf4: returns (uint16)+0x20 (current HP). fastcall, plain ret.
    /** Returns current hit points (+0x20). */
    getHitPoints(): any {
      // 0x4387c3..0x4387c7: push eax (scratch); [ebp-4] = ecx; eax = [ebp-4]
      return u16(this.field_0x20);          // 0x4387ca: movzx eax, word [eax+0x20]; 0x4387d1: ret
    }

    // Port of sub_4387d2 — PseudoC-result/sub_4387d2.c; ghidra fcn.004387d2.c (absent); disasm 0x4387d2
    // CMapObject slot +0xf8: max HP in the base class = 0. No inputs, plain ret. ecx param per §7a Q1 (unused).
    /** Returns maximum hit points. */
    getMaxHitPoints(): any {
      return 0;                             // 0x4387d5: xor eax, eax; 0x4387d8: ret
    }

    // Port of sub_4387e0 — PseudoC-result/sub_4387e0.c; ghidra fcn.004387e0.c (absent); disasm 0x4387e0
    // CMapObject slot +0xfc: +0x20 = 1. thiscall, ret 4 (0x4387f3); s0 is not read. Returns this (eax = [ebp-4]).
    /** Handles death/destruction when HP reaches zero. */
    onDestroyed(killer: any): any {
      // 0x4387e3..0x4387e7: push eax (scratch); [ebp-4] = ecx; eax = [ebp-4]
      this.field_0x20 = 1;                  // 0x4387ea: mov word [eax+0x20], 0x1
      return this;                          // 0x4387f0..0x4387f3: mov esp, ebp; pop ebp; ret 4 (eax = this)
    }

    // Port of sub_4387f6 — PseudoC-result/sub_4387f6.c; ghidra fcn.004387f6.c (absent); disasm 0x4387f6
    // CMapObject slot +0x100: distance between this and s1 (map positions via vt[+0x60], packed int16 {x, y}).
    // thiscall (this, s0 = float* out, s1 = other object), ret 8 (0x438870). Writes
    // *(float*)s0 = sqrt(pow(dx, 2) + pow(dy, 2)) (x87, §11 pow / §12a) and returns s0 (eax = [ebp+8]).
    // s0 is a scalar out-param ref (§4): the callers pass localRef(..) and read it back with .get().
    /** Writes the float cell distance to another object; returns the out pointer. */
    getDistanceTo(outDistance: any, other: any): any {
      // 0x4387fc: [ebp-0x18] = ecx (this)
      // 0x4387ff..0x438807: ecx = [ebp+0xc]; eax = [ecx]; call [eax+0x60]; [ebp-0x14] = eax (other position)
      const var_14 = other.getPosition();
      // 0x43880a..0x438812: ecx = [ebp-0x18]; eax = [ecx]; call [eax+0x60]; [ebp-0x10] = eax (own position)
      const var_10 = this.getPosition();
      // 0x438815..0x43881a: push 0x40000000; push 0 → y = 2.0 (double)
      // 0x43881c..0x438826: eax = movsx word [ebp-0x14]; ecx = movsx word [ebp-0x10]; sub eax, ecx (32-bit)
      const dx = (lo16s(var_14) - lo16s(var_10)) | 0;
      // 0x438829..0x438833: fild dword [ebp-0x20]; fstp qword [esp] (int32 -> double, exact); call sub_469fd4
      const st0_1 = sub_469fd4(dx, 2.0);
      // 0x438838..0x43883d: push 0x40000000; push 0 → y = 2.0
      // 0x43883f..0x438847: eax = movsx word [ebp-0x12]; ecx = movsx word [ebp-0xe]; sub eax, ecx (32-bit)
      const dy = (hi16s(var_14) - hi16s(var_10)) | 0;
      // 0x43884c..0x438852: fild dword; fstp qword [esp]
      // 0x438856: fstp tbyte [ebp-0xc] (first pow result kept as the X87 value); 0x438859: call sub_469fd4
      const st0_2 = sub_469fd4(dy, 2.0);
      // 0x43885e: fld tbyte [ebp-0xc] → st0 = st0_1, st1 = st0_2
      // 0x438861: faddp st(1), st → st1 + st0 (one x87 rounding, §12a); 0x438863: fsqrt
      const r = sqrt(add(st0_2, st0_1));
      // 0x438865..0x438868: eax = [ebp+8]; fstp dword [eax] (one rounding to float32, §12a)
      outDistance.set(toFloat32(r));
      // 0x43886a: add esp, 0x20 (both pow argument blocks, caller cleanup)
      return outDistance;                            // 0x43886d..0x438870: mov esp, ebp; pop ebp; ret 8 (eax = [ebp+8])
    }

    // Port of sub_438873 — PseudoC-result/sub_438873.c; ghidra fcn.00438873.c; disasm 0x438873
    // CMapObject slot +0x104 (attack the area around target s0). thiscall (this, s0 = target object), ret 4.
    // Repeats max(1, (int16)vt[+0x108]()) times: for every offset (dx, dy) in [1-r, r-1]^2 with
    // r = vt[+0x120](), takes the cell at target position + (dx, dy). If the cell is on the map, its object
    // (or vt[+0x130]() of it, if non-zero) is the victim; with chance rand(100) < vt[+0x124]() the victim is
    // re-chosen at a random cell (rand(3)-1 offsets) different from this object's position. Then, unless
    // the victim is this object or rand(100) > vt[+0x114](distance), victim->vt[+0xec](delta, this) with
    // delta = -vt[+0x10c](victim) - rand(vt[+0x110](victim) - vt[+0x10c](victim)).
    // Stack sharing (_abi.md §8 row sub_438873 0x4389df): `push ebx` @0x438998 is left on the stack by the
    // first vt[+0x10c] call (1 stack slot, ret 4) and becomes s1 (attacker) of the vt[+0xec] call @0x4389df.
    // All vt[+0x10c]/+0x110/+0x114 targets in the vtables that use this function take 1 stack slot
    // (sub_402ae0/sub_402af0/sub_402b00, sub_4238b0/sub_4238d8/sub_423900, sub_423e90).
    /** Performs an attack volley against the target and its area. */
    attack(target: any): any {
      // 0x43887c..0x438882: ebx = ecx; ecx = ebx; eax = [ebx]; call [eax+0x108]
      // 0x438888: mov word [ebp-0x30], ax
      let var_30: any = lo16s(this.getShotsPerAttack());
      // 0x43888c..0x438894: ecx = 1; cmp ax, cx; jge 0x43889a (signed 16-bit)
      if (var_30 < 1) {
        var_30 = 1;                         // 0x438896: mov word [ebp-0x30], cx
      }
      // 0x43889a..0x4388a5: ax = [ebp-0x30]; dec word [ebp-0x30]; test ax, ax; jne 0x438aae
      let ax: any = var_30;
      var_30 = i16(var_30 - 1);
      while (ax !== 0) {
        // 0x438aae..0x438ab8: ecx = ebx; call [eax+0x120]; add eax, 0xffff; 0x438abd: neg eax
        // 0x438abf..0x438ac3: [ebp-0x24] = ax; [ebp-0x2e] = ax
        const var_24 = i16(-((this.getAttackRadius() + 0xffff) | 0));
        let var_2e: any = var_24;
        // 0x438ac7..0x438ad1: ecx = ebx; call [edx+0x120]; add eax, 0xffff; 0x438ad6: [ebp-0x22] = ax
        const var_22 = i16(this.getAttackRadius() + 0xffff);
        // 0x438ada..0x438ade: cmp ax, word [ebp-0x24]; jge 0x438a05 (signed 16-bit)
        if (var_22 >= var_24) {
          for (;;) {
            // 0x438a05..0x438a09: ax = [ebp-0x24]; [ebp-0x2c] = ax
            let var_2c: any = var_24;
            // 0x438a0d..0x438a11: cmp ax, word [ebp-0x22]; jg 0x4389f3 (signed 16-bit)
            if (var_24 <= var_22) {
              // 0x438a13..0x438a19: lea ecx, [ebx+8]; [ebp-4] = ecx; esi = ecx (pointer to the world field;
              // every use below re-reads [this+8] through it)
              do {
                // 0x438a1b..0x438a23: ecx = [ebp+8]; edx = [ecx]; call [edx+0x60]; [ebp-0x20] = eax (target position)
                let var_20: any = target.getPosition();
                // 0x438a26..0x438a2a: cx = [ebp-0x2e]; add word [ebp-0x20], cx (x += outer offset)
                var_20 = setLo16(var_20, lo16s(var_20) + var_2e);
                // 0x438a2e..0x438a32: cx = [ebp-0x2c]; add word [ebp-0x1e], cx (y += inner offset)
                var_20 = setHi16(var_20, hi16s(var_20) + var_2c);
                // 0x438a36..0x438a45: push dword [ebp-0x20]; ecx = [[ebp-4]]; call sub_43bfb0; test eax; je 0x4389e5
                if (this.field_0x8.isCellInMapBounds(var_20)) {
                  // 0x438a47..0x438a4f: push dword [ebp-0x20]; ecx = [[ebp-4]]; call sub_43ab00
                  const eax_1 = this.field_0x8.getCellObjectId(var_20);
                  // 0x438a54..0x438a5c: push eax; ecx = [[ebp-4]]; edx = [ecx]; call [edx+4] (CWorld object lookup)
                  let var_28: any = this.field_0x8.getObjectById(eax_1);
                  // 0x438a5f..0x438a6e: ecx = eax; [ebp-0x28] = ecx; call [edx+0x130]; test eax, eax; je 0x438a7e
                  // No stack slot is pushed for vt[+0x130]: the cell object is always one whose +0x130 is sub_402b60
                  // ([ecx], plain ret). The cell grid [world+0xe] is written only by sub_43a965, called at 0x43a91b
                  // (sub_43a873 init, 0xea60 = empty) and 0x43aaaa (sub_43a990, only after `cmp ax, 1` @0x43a9ed on the
                  // object's vt+0xc). vt+0xc == 1 only for sub_402870 classes (statics, roads, lots, HQ, police,
                  // business), all with +0x130 = sub_402b60; mobiles return 2 (sub_423fd0), blocks 0 (sub_420970).
                  // The object array slot is only written at 0x43a9db (place) and 0x43ab76 (remove: 0 -> NULL fault).
                  if (var_28.getFirstOccupant()) {
                    // 0x438a70..0x438a7b: ecx = [ebp-0x28]; call [edx+0x130]; [ebp-0x28] = eax
                    var_28 = var_28.getFirstOccupant();
                  }
                  // 0x438a7e..0x438a85: push 0x64; ecx = [[ebp-4]]; call sub_43b187 (ret 4, consumes the 0x64)
                  const t_1 = sub_43b187(0x64);
                  // 0x438a8a: push eax (saved; popped @0x438a97 — vt[+0x124] takes no stack slot)
                  // 0x438a8b..0x438a8f: ecx = ebx; edx = [ebx]; call [edx+0x124]
                  const r_1 = this.getScatterChance();
                  // 0x438a95..0x438a9b: ecx = eax; pop eax; cmp ax, cx; jge 0x43895d (signed 16-bit)
                  if (lo16s(t_1) < lo16s(r_1)) {
                    const var_1c = var_20;            // 0x438aa1..0x438aa4: [ebp-0x1c] = [ebp-0x20]
                    let edi: any = 0;                      // 0x438aa7: xor edi, edi
                    let var_18: any = 0;                   // [ebp-0x18] (word x of the candidate cell)
                    let var_16: any = 0;                   // [ebp-0x16] (word y of the candidate cell)
                    // 0x438aa9: jmp 0x4388b4
                    do {
                      // 0x4388b4..0x4388b8: push 3; ecx = [esi]; call sub_43b187
                      // 0x4388bd..0x4388c5: add eax, dword [ebp-0x1c]; add eax, 0xffff; [ebp-0x18] = ax
                      var_18 = i16(sub_43b187(3) + var_1c + 0xffff);
                      // 0x4388c9..0x4388cd: push 3; ecx = [esi]; call sub_43b187
                      // 0x4388d2..0x4388da: add eax, dword [ebp-0x1a] (low 16 bits = hi16 of [ebp-0x1c]);
                      // add eax, 0xffff; [ebp-0x16] = ax
                      var_16 = i16(sub_43b187(3) + hi16s(var_1c) + 0xffff);
                      // 0x4388de..0x4388ea: push dword [ebp-0x18]; ecx = [esi]; call sub_43bfb0; test eax; je 0x43891c
                      if (this.field_0x8.isCellInMapBounds(pack16(var_18, var_16))) {
                        // 0x4388ec..0x4388f3: ecx = ebx; call [edx+0x60]; [ebp-0x14] = eax
                        const var_14 = this.getPosition();
                        // 0x4388f6..0x4388fe: cx = [ebp-0x14]; cmp cx, word [ebp-0x18]; jne 0x438917
                        if (lo16s(var_14) !== var_18) {
                          edi = 1;                    // 0x438917: mov edi, 1
                        } else {
                          // 0x438900..0x438907: ecx = ebx; call [edx+0x60]; [ebp-0x10] = eax
                          const var_10 = this.getPosition();
                          // 0x43890a..0x438915: cx = word [ebp-0x10+2]; cmp cx, word [ebp-0x16]; je 0x43891c
                          if (hi16s(var_10) !== var_16) {
                            edi = 1;                  // 0x438917: mov edi, 1
                          }
                        }
                      }
                      // 0x43891c..0x43891f: test di, di; je 0x4388b4
                    } while ((edi & 0xffff) === 0);
                    // 0x438921..0x438924: test di, di; je 0x43895d (never taken: di != 0 here)
                    if ((edi & 0xffff) !== 0) {
                      // 0x438926..0x43892e: push dword [ebp-0x18]; ecx = [[ebp-4]]; call sub_43ab00
                      const eax_2 = this.field_0x8.getCellObjectId(pack16(var_18, var_16));
                      // 0x438933..0x43893b: push eax; ecx = [[ebp-4]]; edx = [ecx]; call [edx+4]
                      var_28 = this.field_0x8.getObjectById(eax_2);
                      // 0x43893e..0x43894d: ecx = eax; [ebp-0x28] = ecx; call [edx+0x130]; test eax; je 0x43895d
                      if (var_28.getFirstOccupant()) {
                        // 0x43894f..0x43895a: ecx = [ebp-0x28]; call [edx+0x130]; [ebp-0x28] = eax
                        var_28 = var_28.getFirstOccupant();
                      }
                    }
                  }
                  // 0x43895d..0x438968: push [ebp-0x28]; lea ecx, [ebp-8]; push ecx; ecx = ebx; call [edx+0x100]
                  // [ebp-8]: float local written by the callee (slot +0x100 = sub_4387f6) before it is read.
                  const var_8 = localRef(0);    // UNVERIFIED: initial content is stack garbage in the original; never read before the callee writes it
                  const eax_3 = this.getDistanceTo(var_8, var_28);
                  // 0x43896e..0x438970: fld dword [eax]; fstp dword [ebp-0xc] (float32 copy, exact)
                  const var_c = eax_3.get();
                  // 0x438973..0x438976: cmp dword [ebp-0x28], ebx; je 0x4389e5
                  if (var_28 !== this) {
                    // 0x438978..0x43897d: push 0x64; ecx = [ebx+8]; call sub_43b187 (ret 4)
                    const t_2 = sub_43b187(0x64);
                    // 0x438982: push eax (saved; popped @0x438992)
                    // 0x438983..0x43898a: push dword [ebp-0xc] (float32 distance); ecx = ebx; call [edx+0x114] (ret 4)
                    const r_2 = this.getHitChance(var_c);
                    // 0x438990..0x438996: ecx = eax; pop eax; cmp ax, cx; jg 0x4389e5 (signed 16-bit)
                    if (!(lo16s(t_2) > lo16s(r_2))) {
                      // 0x438998: push ebx (left on the stack; consumed as s1 by the vt[+0xec] call @0x4389df)
                      // 0x438999..0x4389a0: push [ebp-0x28]; ecx = ebx; call [edx+0x10c] (ret 4: pops only [ebp-0x28])
                      const a = this.getMinDamage(var_28);
                      const negA = (-a) | 0;          // 0x4389a6: neg eax; 0x4389a8: push eax (saved)
                      // 0x4389a9..0x4389b0: push [ebp-0x28]; ecx = ebx; call [edx+0x110] (ret 4)
                      const b = this.getMaxDamage(var_28);
                      // 0x4389b6: push eax (saved)
                      // 0x4389b7..0x4389be: push [ebp-0x28]; ecx = ebx; call [edx+0x10c] (ret 4)
                      const c = this.getMinDamage(var_28);
                      // 0x4389c4..0x4389c7: ecx = eax; pop eax (b); sub eax, ecx
                      const d = (b - c) | 0;
                      // 0x4389c9..0x4389cf: push eax; ecx = [[ebp-4]]; call sub_43b187 (ret 4, consumes d)
                      const rr = sub_43b187(d);
                      // 0x4389d4..0x4389d7: ecx = eax; pop eax (-a); sub eax, ecx
                      const delta = (negA - rr) | 0;
                      // 0x4389d9..0x4389df: push eax; ecx = [ebp-0x28]; edx = [ecx]; call [edx+0xec] (ret 8)
                      // s0 = delta (push @0x4389d9), s1 = this (leftover push ebx @0x438998)
                      var_28.adjustHitPoints(delta, this);
                    }
                  }
                }
                // 0x4389e5..0x4389f1: inc word [ebp-0x2c]; cx = [ebp-0x2c]; cmp cx, word [ebp-0x22]; jle 0x438a1b
                var_2c = i16(var_2c + 1);
              } while (var_2c <= var_22);
            }
            // 0x4389f3..0x4389ff: inc word [ebp-0x2e]; ax = [ebp-0x2e]; cmp ax, word [ebp-0x22]; jg 0x438ae4
            var_2e = i16(var_2e + 1);
            if (var_2e > var_22) {
              break;
            }
            // falls through to 0x438a05
          }
        }
        // 0x438ae4..0x438aef: ax = [ebp-0x30]; dec word [ebp-0x30]; test ax, ax; je 0x4388ab; jmp 0x438aae
        ax = var_30;
        var_30 = i16(var_30 - 1);
      }
      // 0x4388ab..0x4388b1: pop edi; pop esi; pop ebx; mov esp, ebp; pop ebp; ret 4
      // UNVERIFIED: eax at return = (stale upper 16 bits) | ax, with ax = 0 (the exhausted counter loaded
      // @0x438ae4). The upper 16 bits come from an earlier call result (possibly a pointer) and cannot be
      // derived. No caller reads it (0x42bea6, 0x42374e, 0x428c7c, 0x42afb7 do not use eax).
      return 0;
    }

    // Port of sub_438af7 — PseudoC-result/sub_438af7.c; ghidra fcn.00438af7.c (absent); disasm 0x438af7
    // Vtable slot +0x118. Returns 0. ret 4 (one stack slot s0, never read). ecx param per §7a Q1 (unused).
    /** Returns 1 if the target is visible, alive and within attack range. */
    isTargetInRange(target: any): any {
      return 0;                             // 0x438afa: xor eax, eax; 0x438afd: ret 4
    }

    // Port of sub_438b00 — PseudoC-result/sub_438b00.c; ghidra fcn.00438b00.c (absent); disasm 0x438b00
    // Vtable slot +0x10 (0x475920/0x475c48/0x47caa8/0x47cf28/0x47d0bc/0x47d230/0x4809c0/0x48b768). thiscall, ret 8:
    // s0 = draw target (passed as ecx to sub_437780), s1 never read.
    // Stack sharing (§7a; _abi.md §8 proven, sub_438b00 @0x438b28): the pushes @0x438b10 (-1), @0x438b12 (0x1e8) and
    // @0x438b17 (0x113) survive the vtable +0x68 call (ecx-only, pops 0 slots) and become s1..s3 of sub_437780.
    drawInfoPanel(surface: any, shiftHeld: any): any {
      let bx: any = 0;                           // 0x438b0c: xor ebx, ebx
      // 0x438b0e: jmp 0x438b35 (loop body first: do-while)
      do {
        // 0x438b35..0x438b3b: movsx ecx, bx; push ecx; mov ecx, esi (unread by callee); call sub_437760 (ret 4)
        sub_437760(i16(bx));
        bx = (bx + 1) & 0xffff;             // 0x438b40: inc bx
      } while (bx < 6);                     // 0x438b42..0x438b46: cmp bx, 6; jb 0x438b35 (unsigned 16-bit)
      // 0x438b48: jmp 0x438b10
      // 0x438b10..0x438b17: push -1; push 0x1e8; push 0x113 (left on the stack for sub_437780)
      // 0x438b1c..0x438b21: ecx = [ebp-4]; eax = [ecx]; call [eax+0x68]
      const eax = this.getSpriteId();
      // 0x438b24..0x438b28: cwde; push eax; mov ecx, esi; call sub_437780 (ret 0x10)
      return sub_437780(surface, lo16s(eax), 0x113, 0x1e8, -1);   // 0x438b2d..0x438b32: eax = its result; ret 8
    }

    // Port of sub_438b50 — PseudoC-result/sub_438b50.c; ghidra fcn.00438b50.c (absent); disasm 0x438b50
    // Vtable slot +0xd8. fastcall (ecx = this), plain ret. Stores the world's current CPtr value (+0x166) into +0x1c.
    /** Records the current world tick as last-seen time (+0x1c). */
    markSeen(): any {
      const var_4 = zeroInit({}, 'CPtr');   // [ebp-4] stack CPtr (decision X2 / X3)
      // 0x438b59..0x438b63: lea eax,[ebp-4]; push eax; ecx = [[ebp-8]+8] (world); call sub_43c150 (ret 4)
      const eax_1 = this.field_0x8.copyGameTimeTo(var_4);
      // 0x438b68..0x438b6a: mov ecx, eax; call sub_403430
      const eax = sub_403430(eax_1);
      this.field_0x1c = eax | 0;           // 0x438b6f..0x438b72: ecx = [ebp-8]; mov [ecx+0x1c], eax
      return eax;                           // 0x438b75..0x438b78: eax unchanged; ret
    }

    // Port of sub_438b80 — PseudoC-result/sub_438b80.c; ghidra fcn.00438b80.c (absent); disasm 0x438b80
    // Vtable slot +0xdc. fastcall (ecx = this), plain ret. Returns 1 while world tick (+0x166) < this+0x1c + 0x3d
    // or the world's current player (+0x162) is this object's owner (+0x14); else 0.
    /** True if seen within the last 0x3d ticks or owned by the local player. */
    isVisible(): any {
      // 0x438b86..0x438b89: ecx = [ebx+8]; call sub_43c170
      let eax: any = this.field_0x8.getGameTimeValue();
      const ecx = (this.field_0x1c + 0x3d) | 0;   // 0x438b8e..0x438b91: ecx = [ebx+0x1c]; add ecx, 0x3d
      if ((eax | 0) < ecx) {                // 0x438b94..0x438b96: cmp eax, ecx; jl 0x438ba9 (signed)
        return 1;                           // 0x438ba9: mov eax, 1
      }
      // 0x438b98..0x438b9b: ecx = [ebx+8]; call sub_43c184
      eax = this.field_0x8.getLocalPlayer();
      if (eax === this.field_0x14) {         // 0x438ba0..0x438ba3: cmp eax, [ebx+0x14]; je 0x438ba9
        return 1;                           // 0x438ba9: mov eax, 1
      }
      return 0;                             // 0x438ba5..0x438ba7: xor eax, eax; jmp 0x438bae
    }

    // Port of sub_439810 — PseudoC-result/sub_439810.c; ghidra fcn.00439810.c (absent); disasm 0x439810
    // Vtable slot +0x8c (0x48b768). Returns 0. No inputs, plain ret. ecx param per §7a Q1 (vtable slot; unused).
    /** Returns the city block containing this object (mobiles ask their host). */
    getParentBlock(): any {
      return 0;                             // 0x439813: xor eax, eax; 0x439816: ret
    }

    // Port of sub_439820 — PseudoC-result/sub_439820.c; ghidra fcn.00439820.c (absent); disasm 0x439820
    // Vtable slot +0xb4 (0x48b768): empty, ret 0x10 (four stack slots s0..s3, never read). ecx param per §7a Q1
    // (vtable slot; unused).
    /** Draws and animates the selection marker sprite 0xad2 when selected. */
    drawSelectionMarker(tileDrawer: any, x: any, y: any, unused: any): any {
      // 0x439820..0x439823: push ebp; mov ebp, esp; pop ebp
      return; // eax not set: original returns caller's stale eax   (0x439824: ret 0x10)
    }

    // Port of sub_402970 — PseudoC-result/sub_402970.c (absent); ghidra fcn.00402970.c (absent); disasm 0x402970
    // Vtable slot +0x7c. thiscall, ret 4 (0x402979); neither ecx nor [ebp+8] is read.
    // _abi.json: params [ecx, s0] (Q1).
    /** Tests whether the object at a cell is far enough away (HQ: distance >= 2.1). */
    isDistantFromCell(cellPos: any): any {
      return 1; // 0x402973: mov eax, 0x1; 0x402979: ret 0x4
    }

    // Port of sub_402b00 — PseudoC-result/sub_402b00.c (absent); ghidra fcn.00402b00.c (absent); disasm 0x402b00
    // Vtable slot +0x114. thiscall, ret 4 (0x402b09); neither ecx nor [ebp+8] is read.
    // _abi.json: params [ecx, s0] (Q1). eax = 0xffffffff → int32 -1.
    /** Returns hit chance percent at the given distance. */
    getHitChance(distance: any): any {
      return -1; // 0x402b03: mov eax, 0xffffffff; 0x402b09: ret 0x4
    }

    // Port of sub_438560 — PseudoC-result/sub_438560.c; ghidra fcn.00438560.c; disasm 0x438560
    // CMapObject ctor (this, world): thiscall, ret 4 (0x438597). Returns this.
    // GameObjectBase.md §3: store order vtable, +0x10, +0x14, +0x18, +0x20, +0x1c, +0x24.
    /** Constructor (CMapObject). */
    initMapObject(world: any): any {
      // 0x438563..0x43856b: push ebx; ebx = ecx; push [ebp+8]; ecx = ebx; call sub_414ef0 (CGameObject ctor, ret 4)
      this.initGameObject(world);
      setClass(this, CMapObject);              // 0x438570: mov dword [ebx], 0x48b768
      // 0x438576: xor eax, eax
      this.field_0x10 = 0;                  // 0x438578: mov dword [ebx+0x10], eax
      this.field_0x14 = 0;                  // 0x43857b: mov dword [ebx+0x14], eax (NULL owner)
      this.field_0x18 = 5;                  // 0x43857e: mov dword [ebx+0x18], 0x5
      this.field_0x20 = 0;                  // 0x438585: mov word [ebx+0x20], ax (u16)
      this.field_0x1c = -1000;              // 0x438589: mov dword [ebx+0x1c], 0xfffffc18
      this.field_0x24 = 0;                  // 0x438590: mov dword [ebx+0x24], eax
      return this;                          // 0x438593: mov eax, ebx; 0x438597: ret 4
    }

    // Port of sub_4385a0 — PseudoC-result/sub_4385a0.c; ghidra fcn.004385a0.c; disasm 0x4385a0
    // CMapObject default ctor (deserialisation path): fastcall (ecx = this), plain ret. Returns this.
    // It goes through sub_404bc0, so +0x08/+0x0c stay as allocated (GameObjectBase.md §3).
    /** Default constructor (CMapObject). */
    initMapObjectDefault(): any {
      // 0x4385a3..0x4385a8: push ebx; ebx = ecx; ecx = ebx; call sub_404bc0 (CGameObject ctor, no args)
      this.initGameObjectDefault();
      setClass(this, CMapObject);              // 0x4385ad: mov dword [ebx], 0x48b768
      // 0x4385b3: xor eax, eax
      this.field_0x10 = 0;                  // 0x4385b5: mov dword [ebx+0x10], eax
      this.field_0x14 = 0;                  // 0x4385b8: mov dword [ebx+0x14], eax (NULL owner)
      this.field_0x18 = 5;                  // 0x4385bb: mov dword [ebx+0x18], 0x5
      this.field_0x20 = 0;                  // 0x4385c2: mov word [ebx+0x20], ax (u16)
      this.field_0x1c = -1000;              // 0x4385c6: mov dword [ebx+0x1c], 0xfffffc18
      this.field_0x24 = 0;                  // 0x4385cd: mov dword [ebx+0x24], eax
      return this;                          // 0x4385d0: mov eax, ebx; 0x4385d4: ret
    }

    vt5c(...args: any[]): any { return (this as any).scanSurroundings(...args); }   // call sites not yet resolved

    vt60(...args: any[]): any { return (this as any).getPosition(...args); }   // call sites not yet resolved

    vt64(...args: any[]): any { return (this as any).getFootprintSize(...args); }   // call sites not yet resolved

    vt68(...args: any[]): any { return (this as any).getSpriteId(...args); }   // call sites not yet resolved

    vt6c(...args: any[]): any { return (this as any).isSelected(...args); }   // call sites not yet resolved

    vt70(...args: any[]): any { return (this as any).setSelected(...args); }   // call sites not yet resolved

    vt74(...args: any[]): any { return (this as any).setOwner(...args); }   // call sites not yet resolved

    vt78(...args: any[]): any { return (this as any).getOwner(...args); }   // call sites not yet resolved

    vt7c(...args: any[]): any { return (this as any).isDistantFromCell(...args); }   // call sites not yet resolved

    vt80(...args: any[]): any { return (this as any).addOccupant(...args); }   // call sites not yet resolved

    vt84(...args: any[]): any { return (this as any).removeOccupant(...args); }   // call sites not yet resolved

    vt88(...args: any[]): any { return (this as any).getOccupantList(...args); }   // call sites not yet resolved

    vt8c(...args: any[]): any { return (this as any).getParentBlock(...args); }   // call sites not yet resolved

    vt90(...args: any[]): any { return (this as any).isStaticObject(...args); }   // call sites not yet resolved

    vt94(...args: any[]): any { return (this as any).isMobileObject(...args); }   // call sites not yet resolved

    vt98(...args: any[]): any { return (this as any).handleNotification(...args); }   // call sites not yet resolved

    vt9c(...args: any[]): any { return (this as any).setCurrentCommand(...args); }   // call sites not yet resolved

    vta0(...args: any[]): any { return (this as any).getCurrentCommand(...args); }   // call sites not yet resolved

    vta4(...args: any[]): any { return (this as any).draw(...args); }   // call sites not yet resolved

    vtb8(...args: any[]): any { return (this as any).getPickHeight(...args); }   // call sites not yet resolved

    vtbc(...args: any[]): any { return (this as any).issueCommand(...args); }   // call sites not yet resolved

    vtc0(...args: any[]): any { return (this as any).issueCommandAtCell(...args); }   // call sites not yet resolved

    vtc8(...args: any[]): any { return (this as any).issueOrderOnTarget(...args); }   // call sites not yet resolved

    vtcc(...args: any[]): any { return (this as any).handlesHotkeys(...args); }   // call sites not yet resolved

    vtd0(...args: any[]): any { return (this as any).playEventSound(...args); }   // call sites not yet resolved

    vtd4(...args: any[]): any { return (this as any).shouldFlashOnMinimap(...args); }   // call sites not yet resolved

    vtd8(...args: any[]): any { return (this as any).markSeen(...args); }   // call sites not yet resolved

    vtdc(...args: any[]): any { return (this as any).isVisible(...args); }   // call sites not yet resolved

    vte0(...args: any[]): any { return (this as any).updateRelation(...args); }   // call sites not yet resolved

    vte4(...args: any[]): any { return (this as any).getRelation(...args); }   // call sites not yet resolved

    vte8(...args: any[]): any { return (this as any).getVisionRadius(...args); }   // call sites not yet resolved

    vtec(...args: any[]): any { return (this as any).adjustHitPoints(...args); }   // call sites not yet resolved

    vtf4(...args: any[]): any { return (this as any).getHitPoints(...args); }   // call sites not yet resolved

    vtf8(...args: any[]): any { return (this as any).getMaxHitPoints(...args); }   // call sites not yet resolved

    vt100(...args: any[]): any { return (this as any).getDistanceTo(...args); }   // call sites not yet resolved

    vt108(...args: any[]): any { return (this as any).getShotsPerAttack(...args); }   // call sites not yet resolved

    vt11c(...args: any[]): any { return (this as any).isUnderAttack(...args); }   // call sites not yet resolved
}

