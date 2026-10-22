// CMapObject (part 1) — vtable 0x48b768, base CGameObject, size 0x28
//.
// Fields used here: +0x10 i32 (selection flag), +0x14 ptr (owner), +0x18 i32 (relation).
//
// ABI note: every function here is a vtable-slot target, so it
// takes ecx (`arg1`) first even when the body never reads it, matching the virtual call form
// obj.vtable[off](obj, ...). Stack slots are named s0, s1, ... and the count comes from `ret N` (N / 4).
//
// CMapObject (part 2) — vtable 0x48b768, base CGameObject, size 0x28
//.
// Fields: +0x08 world ptr (CGameObject), +0x10 i32 selection flag, +0x14 ptr owner, +0x18 i32 relation,
// +0x1c i32 timestamp, +0x20 u16 HP (mixed signedness, G1: each read site extends as its instruction does),
// +0x24 i32 marker frame.
//
// even when the body never reads it. Stack slots are s0, s1, ... (count from `ret N`).
//
// CMapObject (part 3) — vtable 0x48b768, base CGameObject, size 0x28
//.
// Fields used here: +0x08 world ptr (CGameObject base), +0x14 ptr (owner), +0x1c i32 (timestamp).
//
// even when the body never reads it. Stack slots are s0, s1, ... (count from `ret N`).
//
// CMapObject — extra vtable methods (vtable 0x48b768; slots shared by many derived vtables, see _vtables.json).
// Faithful port; see docs/specs/structs/_conventions.md.
// Neither method has a PseudoC sub_ file or a ghidra fcn file (_func_owner.json note); the disassembly
// (docs/disasm/capone_text.dis) is the only evidence.
// <imports>
import { fieldPtr, hi16s, i16, lo16s, localRef, pack16, setHi16, setLo16, u16, ugt } from "../runtime/mem.js";
import { add, sqrt, toFloat32 } from "../runtime/x87.js";
import { CGameObject, CPtr, randomBelow, setClass } from "./classes.ts";
import { pow } from "./crt.js";
import { playGameSound } from "./free_407e51.js";
import { clearGameHudButton } from "./free_433b20.js";
// </imports>

// vtable 0x48b768
export class CMapObject extends CGameObject {
    // Original: sub_402930 at 0x402930
    // CMapObject slot +0x6c: getter of +0x10 (int32). fastcall (ecx = this), plain ret.
    /** Returns the selection flag (+0x10). */
    isSelected(): any {
        return this.selected;
    }

    // Original: sub_402950 at 0x402950
    // CMapObject slot +0x78: getter of +0x14 (owner ptr). fastcall (ecx = this), plain ret.
    /** Returns the owning player (+0x14). */
    getOwner(): any {
        return this.owner;
    }

    // Original: sub_4029d0 at 0x4029d0
    // CMapObject slot +0x94: returns 0. No inputs, plain ret. ecx param per §7a Q1 (vtable slot; unused).
    /** Returns 1 for mobile map objects (units, vehicles), 0 otherwise. */
    isMobileObject(): any {
        return 0;
    }

    // Original: sub_4029e0 at 0x4029e0
    // CMapObject slot +0x98: empty, ret 8 (two stack slots s0, s1, never read). ecx not read. ecx param per §7a Q1 (vtable slot; unused).
    /** Reacts to a notification event code sent by another object or player. */
    handleNotification(eventCode: any, sender: any): any {
        return; // eax not set: original returns caller's stale eax   (0x4029e4: ret 8)
    }

    // Original: sub_4029f0 at 0x4029f0
    // CMapObject slot +0x9c: empty, ret 4 (one stack slot s0, never read). ecx not read. ecx param per §7a Q1 (vtable slot; unused).
    /** Stores the command currently assigned to or targeting this object. */
    setCurrentCommand(command: any): any {
        return; // eax not set: original returns caller's stale eax   (0x4029f4: ret 4)
    }

    // Original: sub_402a00 at 0x402a00
    // CMapObject slot +0xa0: returns 0. No inputs, plain ret. ecx param per §7a Q1 (vtable slot; unused).
    /** Returns the command currently assigned to or targeting this object. */
    getCurrentCommand(): any {
        return 0;
    }

    // Original: sub_402a10 at 0x402a10
    // CMapObject slot +0xac: returns 0. ret 4 (one stack slot s0, never read). ecx not read. ecx param per §7a Q1 (vtable slot; unused).
    /** Returns whether the given command button is available. */
    isCommandEnabled(commandId: any): any {
        return 0;
    }

    // Original: sub_402a20 at 0x402a20
    // CMapObject slot +0xb0: empty, ret 8 (two stack slots s0, s1, never read). ecx not read. ecx param per §7a Q1 (vtable slot; unused).
    /** Draws the command panel for a multi-object selection (no portrait). */
    drawGroupPanel(surface: any, shiftHeld: any): any {
        return; // eax not set: original returns caller's stale eax   (0x402a24: ret 8)
    }

    // Original: sub_402a30 at 0x402a30
    // CMapObject slot +0xb8: returns 0. No inputs, plain ret. ecx param per §7a Q1 (vtable slot; unused).
    /** Returns the screen-space height used for mouse hit-testing. */
    getPickHeight(): any {
        return 0;
    }

    // Original: sub_402a40 at 0x402a40
    // CMapObject slot +0xbc: empty, ret 4 (one stack slot s0, never read). ecx not read. ecx param per §7a Q1 (vtable slot; unused).
    /** Executes a command-button request, creating and issuing a command object. */
    issueCommand(commandId: any): any {
        return; // eax not set: original returns caller's stale eax   (0x402a44: ret 4)
    }

    // Original: sub_402a50 at 0x402a50
    // CMapObject slot +0xc0: empty, ret 8 (two stack slots s0, s1, never read). ecx not read. ecx param per §7a Q1 (vtable slot; unused).
    /** Executes a command targeting a map cell. */
    issueCommandAtCell(commandId: any, cellPos: any): any {
        return; // eax not set: original returns caller's stale eax   (0x402a54: ret 8)
    }

    // Original: sub_402a60 at 0x402a60
    // CMapObject slot +0xc4: returns 0. ret 0x10 (four stack slots s0..s3, never read). ecx not read. ecx param per §7a Q1 (vtable slot; unused).
    /** Maps a keyboard hotkey to a command request; returns 1 if handled. */
    handleHotkey(keyChar: any, unused1: any, unused2: any, unused3: any): any {
        return 0;
    }

    // Original: sub_402a70 at 0x402a70
    // CMapObject slot +0xc8: empty, ret 8 (two stack slots s0, s1, never read). ecx not read. ecx param per §7a Q1 (vtable slot; unused).
    /** Issues the default right-click order against a target object. */
    issueOrderOnTarget(target: any, modifier: any): any {
        return; // eax not set: original returns caller's stale eax   (0x402a74: ret 8)
    }

    // Original: sub_402a80 at 0x402a80
    // CMapObject slot +0xcc: returns 0. No inputs, plain ret. ecx param per §7a Q1 (vtable slot; unused).
    /** Returns 1 if the object responds to hotkeys/orders (characters). */
    handlesHotkeys(): any {
        return 0;
    }

    // Original: sub_402a90 at 0x402a90
    // CMapObject slot +0xd4: returns 0. No inputs, plain ret. ecx param per §7a Q1 (vtable slot; unused).
    /** Returns nonzero when the minimap marker should flash (e.g. under attack). */
    shouldFlashOnMinimap(): any {
        return 0;
    }

    // Original: sub_402aa0 at 0x402aa0
    // CMapObject slot +0xe4: getter of +0x18 (int32). fastcall (ecx = this), plain ret.
    /** Returns the cached relation of the local player to the owner (+0x18). */
    getRelation(): any {
        return this.localRelation;
    }

    // Original: sub_402ac0 at 0x402ac0
    // CMapObject slot +0xe8: returns 0. No inputs, plain ret. ecx param per §7a Q1 (vtable slot; unused).
    /** Returns the sight radius in cells used for revealing. */
    getVisionRadius(): any {
        return 0;
    }

    // Original: sub_402ad0 at 0x402ad0
    // CMapObject slot +0x108: returns 0. No inputs, plain ret. ecx param per §7a Q1 (vtable slot; unused).
    /** Returns how many damage rolls one attack performs. */
    getShotsPerAttack(): any {
        return 0;
    }

    // Original: sub_402ae0 at 0x402ae0
    // CMapObject slot +0x10c: returns 0. ret 4 (one stack slot s0, never read). ecx not read. ecx param per §7a Q1 (vtable slot; unused).
    /** Returns the minimum damage dealt to the given target. */
    getMinDamage(target: any): any {
        return 0;
    }

    // Original: sub_402af0 at 0x402af0
    // CMapObject slot +0x110: returns 0. ret 4 (one stack slot s0, never read). ecx not read. ecx param per §7a Q1 (vtable slot; unused).
    /** Returns the maximum damage dealt to the given target. */
    getMaxDamage(target: any): any {
        return 0;
    }

    // Original: sub_402b10 at 0x402b10
    // CMapObject slot +0x11c: returns 0. No inputs, plain ret. ecx param per §7a Q1 (vtable slot; unused).
    /** Returns 1 if recently hit or currently fighting. */
    isUnderAttack(): any {
        return 0;
    }

    // Original: sub_402b20 at 0x402b20
    // CMapObject slot +0x120: returns 1. No inputs, plain ret. ecx param per §7a Q1 (vtable slot; unused).
    /** Returns the area-of-effect radius in cells for attacks. */
    getAttackRadius(): any {
        return 1;
    }

    // Original: sub_402b30 at 0x402b30
    // CMapObject slot +0x124: returns 0. No inputs, plain ret. ecx param per §7a Q1 (vtable slot; unused).
    /** Returns percent chance a shot lands on a random nearby cell. */
    getScatterChance(): any {
        return 0;
    }

    // Original: sub_402b40 at 0x402b40
    // CMapObject slot +0x128: forwards to this->vt[+0x68](). fastcall (ecx = this), plain ret.
    /** Returns the portrait/icon sprite index; defaults to getSpriteId. */
    getPortraitSprite(): any {
        return this.getSpriteId();     // eax passes through
    }

    // Original: sub_424050 at 0x424050
    // CMapObject slot +0x80: empty, ret 4 (one stack slot s0, never read). ecx not read. ecx param per §7a Q1 (vtable slot; unused).
    /** Adds a unit to this static object's occupant list. */
    addOccupant(occupant: any): any {
        return; // eax not set: original returns caller's stale eax   (0x424054: ret 4)
    }

    // Original: sub_424060 at 0x424060
    // Vtable slot +0x84 (CMapObject/CMobileObject/CCop/...). Empty, ret 4 (one stack slot s0, never read).
    // ecx param per §7a Q1 (vtable slot; unused).
    /** Removes a unit from this static object's occupant list. */
    removeOccupant(occupant: any): any {
      return; // eax not set: original returns caller's stale eax   (0x424064: ret 4)
    }

    // Original: sub_424070 at 0x424070
    // Vtable slot +0x88. Returns 0. No inputs, plain ret. ecx param per §7a Q1 (vtable slot; unused).
    /** Returns the embedded list of occupants (static objects), else null. */
    getOccupantList(): any {
      return 0;
    }

    // Original: sub_4240a0 at 0x4240a0
    // Vtable slot +0x90. Returns 0. No inputs, plain ret. ecx param per §7a Q1 (vtable slot; unused).
    /** Returns 1 for static map objects (buildings, lots), 0 otherwise. */
    isStaticObject(): any {
      return 0;
    }

    // Original: sub_4240e0 at 0x4240e0
    // Vtable slot +0xa4 (Draw in the base). Empty, ret 0x14 (five stack slots s0..s4, never read).
    // ecx param per §7a Q1 (vtable slot; unused).
    /** Draws the object on the map view at screen x, y. */
    draw(tileDrawer: any, x: any, y: any, blockSpriteArg: any, animate: any): any {
      return; // eax not set: original returns caller's stale eax   (0x4240e4: ret 0x14)
    }

    // Original: sub_4240f0 at 0x4240f0
    // Vtable slot +0xa8. Empty, ret 0xc (three stack slots s0..s2, never read).
    // ecx param per §7a Q1 (vtable slot; unused).
    /** Draws just the current sprite (and first occupant) if visible. */
    drawSprite(tileDrawer: any, x: any, y: any): any {
      return; // eax not set: original returns caller's stale eax   (0x4240f4: ret 0xc)
    }

    // Original: sub_424220 at 0x424220
    // Vtable slot +0x5c (CMapObject/CMobileObject). Empty, plain ret. ecx param per §7a Q1 (vtable slot; unused).
    /** Periodic scan of nearby cells: reveals/marks seen objects and finds targets. */
    scanSurroundings(): any {
      return; // eax not set: original returns caller's stale eax   (0x424224: ret)
    }

    // Original: sub_4385d5 at 0x4385d5
    // CMapObject slot +0x70: set selection flag +0x10. thiscall (this, s0), ret 4 (0x438602).
    // If s0 != 0 and +0x10 == 0 it first calls this->vt[+0xd0](1). Returns s0 (eax = [ebp+8] @0x4385f3).
    /** Sets the selection flag, playing the select sound and resetting the marker frame. */
    setSelected(selected: any): any {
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
    // CMapObject slot +0xd0: if (int16)s0 == 1, calls sub_408a92(9, 0) (cdecl, caller pops 8). ret 4 (0x438620).
    // ecx is not read (§7a Q1 param).
    /** Plays the selection/acknowledgement sound for an event. */
    playEventSound(eventId: any): any {
      const eventCode = lo16s(eventId);
      if (eventCode === 1) {
        playGameSound(9, 0);
        // _abi.json sub_408a92 returns "none": eax keeps this function's value (eax = movsx s0 = 1 @0x438608),
        // which is exactly the original when [0x477994] == 0 (sub_408a92 @0x408a9c skips everything).
        // UNVERIFIED: when [0x477994] != 0, sub_408a92 overwrites eax (movsx @0x408a9e, then sub_41d670's eax)
        // and that value is what this function really returns (stale register, not representable). No caller reads it
        // with s0 == 1: of the three vt+0xd0 sites, 0x4385ed (sub_4385d5) ignores eax, 0x428748 pushes 2, and
        // 0x4218ea calls it on a CPlayer ([edi+0x14], slot +0xd0 = sub_4313c6), never on this class.
        return eventCode;
      }
      return eventCode;
    }

    // Original: sub_438623 at 0x438623
    // Vtable slot +0x68. Returns 0. No inputs, plain ret. ecx param per §7a Q1 (vtable slot; unused).
    /** Returns the Chicago.tile sprite index for the current state. */
    getSpriteId(): any {
      return 0;
    }

    // Original: sub_438630 at 0x438630
    // CMapObject slot +0x24: recompute relation +0x18. fastcall (ecx = this), plain ret.
    // +0x18 = 0 when GetKind() == 5 and the owner (+0x14) is the local player (sub_43c184(world)), else 5.
    // eax at return is the last value computed (GetKind() result, or the sub_43c184 result).
    onAddedToWorld(): any {
      let result: any = this.getKind();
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
    // CMapObject slot +0x28: sub_414f55(this) (remove from world lists 0..14); then, if this->vt[+0x6c]()
    // (selection flag) is non-zero, sub_43b271(world, 0, 0x800). fastcall, plain ret.
    onRemovedFromWorld(): any {
      super.onRemovedFromWorld();
      let result: any = this.isSelected();
      if (result) {
        result = this.world.invokeNotifyCallback(0, 0x800);
      }
      return result;
    }

    // Original: sub_438690 at 0x438690
    // CMapObject slot +0x74: SetOwner. thiscall (this, s0 = new owner ptr), ret 4 (0x4386c6).
    // When the owner changes and the new owner is the local player (sub_43c184(world)), calls this->vt[+0xe0]().
    /** Changes the owning player and refreshes relation/notifications. */
    setOwner(owner: any): any {
      // pointer to +0x14, local only
      if (this.owner === owner) {
        // UNVERIFIED: eax = &this->+0x14 (the lea @0x438697) is the return value on this path; represented
        // as fieldPtr. No caller of slot +0x74 was found to read it.
        return fieldPtr(this, 0x14);
      }
      this.owner = owner;
      let result: any = this.world.getLocalPlayer();
      if (result === this.owner) {
        result = this.updateRelation();
      }
      return result;
    }

    // Original: sub_4386d0 at 0x4386d0
    // CMapObject slot +0xe0: +0x18 = localPlayer->vt[+0xe0](+0x14). fastcall, plain ret. Returns that value.
    /** Recomputes the local player's relation to the owner (+0x18). */
    updateRelation(): any {
      // argument of the vt[+0xe0] call below
      // no stack args; the push stays for the next call
      const localPlayer = this.world.getLocalPlayer();
      // s0 = the +0x14 push @0x4386d7
      const relation = localPlayer.getRelation(this.owner);
      this.localRelation = relation | 0;
      return relation;
    }

    // Original: sub_4386f5 at 0x4386f5
    // CMapObject slot +0x30: forwards to sub_414f80(this, s0). thiscall, ret 4 (0x43870a).
    notifyChange(changeFlags: any): any {
      // eax passes through
      return super.notifyChange(changeFlags);
    }

    // Original: sub_438710 at 0x438710
    // CMapObject slot +0xec: adjust HP (+0x20) by the int16 delta s0 and clamp to [0, this->vt[+0xf8]()].
    // If HP was non-zero and becomes 0, calls this->vt[+0xfc](s1). thiscall, ret 8 (0x43877c); eax not set.
    // G1: this function reads +0x20 signed (movsx) and tests it with 16-bit cmp.
    /** Adds a signed HP delta clamped to [0, max]; calls onDestroyed at 0. */
    adjustHitPoints(delta: any, source: any): any {
      const delta16 = lo16s(delta);
      // local pointer to +0x20
      if ((this.hitPoints & 0xffff) === 0) {
        return; // eax not set: original returns caller's stale eax   (0x438779..0x43877c: ret 8)
      }
      const newHp = (i16(this.hitPoints) + delta16) | 0;
      if (newHp < 0) {
        this.hitPoints = 0;
      } else {
        // push ecx (saved across the call; popped @0x43874c; not an argument)
        const sumHp = (i16(this.hitPoints) + delta16) | 0;
        const maxHp = lo16s(this.getMaxHitPoints());
        if (sumHp > maxHp) {
          this.hitPoints = this.getMaxHitPoints() & 0xffff;
        } else {
          this.hitPoints = (this.hitPoints + delta16) & 0xffff;
        }
      }
      if ((this.hitPoints & 0xffff) === 0) {
        this.onDestroyed(source);
      }
      return; // eax not set: original returns caller's stale eax   (0x438779..0x43877c: ret 8)
    }

    // Original: sub_438780 at 0x438780
    // CMapObject slot +0xf0: returns 1 if this->vt[+0xf8]() (max HP) > (uint16)+0x20 (unsigned ja), else 0.
    /** Returns whether current HP is below maximum HP. */
    isDamaged(): any {
      const maxHp = this.getMaxHitPoints();
      const hp = u16(this.hitPoints);
      return ugt(maxHp, hp) ? 1 : 0;
    }

    // Original: sub_4387a2 at 0x4387a2
    // CMapObject slot +0x54: returns (+0x20 != 0) as 0/1. fastcall, plain ret.
    isAlive(): any {
      const hp = this.hitPoints & 0xffff;
      // CF = ax != 0
      return hp !== 0 ? 1 : 0;
    }

    // Original: sub_4387c0 at 0x4387c0
    // CMapObject slot +0xf4: returns (uint16)+0x20 (current HP). fastcall, plain ret.
    /** Returns current hit points (+0x20). */
    getHitPoints(): any {
      return u16(this.hitPoints);
    }

    // Original: sub_4387d2 at 0x4387d2
    // CMapObject slot +0xf8: max HP in the base class = 0. No inputs, plain ret. ecx param per §7a Q1 (unused).
    /** Returns maximum hit points. */
    getMaxHitPoints(): any {
      return 0;
    }

    // Original: sub_4387e0 at 0x4387e0
    // CMapObject slot +0xfc: +0x20 = 1. thiscall, ret 4 (0x4387f3); s0 is not read. Returns this (eax = [ebp-4]).
    /** Handles death/destruction when HP reaches zero. */
    onDestroyed(killer: any): any {
      this.hitPoints = 1;
      return this;
    }

    // Original: sub_4387f6 at 0x4387f6
    // CMapObject slot +0x100: distance between this and s1 (map positions via vt[+0x60], packed int16 {x, y}).
    // thiscall (this, s0 = float* out, s1 = other object), ret 8 (0x438870). Writes
    // *(float*)s0 = sqrt(pow(dx, 2) + pow(dy, 2)) (x87, §11 pow / §12a) and returns s0 (eax = [ebp+8]).
    // s0 is a scalar out-param ref: the callers pass localRef(..) and read it back with .get().
    /** Writes the float cell distance to another object; returns the out pointer. */
    getDistanceTo(outDistance: any, other: any): any {
      const otherPos = other.getPosition();
      const ownPos = this.getPosition();
      // push 0 → y = 2.0 (double)
      const deltaX = (lo16s(otherPos) - lo16s(ownPos)) | 0;
      // int32 -> double, exact
      const st0_1 = pow(deltaX, 2.0);
      // push 0 → y = 2.0
      const dy = (hi16s(otherPos) - hi16s(ownPos)) | 0;
      // fstp tbyte [ebp-0xc] (first pow result kept as the X87 value)
      const st0_2 = pow(dy, 2.0);
      // fld tbyte [ebp-0xc] → st0 = st0_1, st1 = st0_2
      // faddp st(1), st → st1 + st0 (one x87 rounding, §12a)
      const r = sqrt(add(st0_2, st0_1));
      // one rounding to float32, §12a
      outDistance.set(toFloat32(r));
      // both pow argument blocks, caller cleanup
      return outDistance;
    }

    // Original: sub_438873 at 0x438873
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
      let shotsLeft: any = lo16s(this.getShotsPerAttack());
      if (shotsLeft < 1) {
        shotsLeft = 1;
      }
      let shotCounter: any = shotsLeft;
      shotsLeft = i16(shotsLeft - 1);
      while (shotCounter !== 0) {
        const radiusMin = i16(-((this.getAttackRadius() + 0xffff) | 0));
        let offsetX: any = radiusMin;
        const radiusMax = i16(this.getAttackRadius() + 0xffff);
        if (radiusMax >= radiusMin) {
          for (;;) {
            let offsetY: any = radiusMin;
            if (radiusMin <= radiusMax) {
              // every use below re-reads [this+8] through it)
              do {
                let cellPos: any = target.getPosition();
                // x += outer offset
                cellPos = setLo16(cellPos, lo16s(cellPos) + offsetX);
                // y += inner offset
                cellPos = setHi16(cellPos, hi16s(cellPos) + offsetY);
                if (this.world.isCellInMapBounds(cellPos)) {
                  const cellObjectId = this.world.getCellObjectId(cellPos);
                  // CWorld object lookup
                  let victim: any = this.world.getObjectById(cellObjectId);
                  // No stack slot is pushed for vt[+0x130]: the cell object is always one whose +0x130 is sub_402b60
                  // ([ecx], plain ret). The cell grid [world+0xe] is written only by sub_43a965, called at 0x43a91b
                  // (sub_43a873 init, 0xea60 = empty) and 0x43aaaa (sub_43a990, only after `cmp ax, 1` @0x43a9ed on the
                  // object's vt+0xc). vt+0xc == 1 only for sub_402870 classes (statics, roads, lots, HQ, police,
                  // business), all with +0x130 = sub_402b60; mobiles return 2 (sub_423fd0), blocks 0 (sub_420970).
                  // The object array slot is only written at 0x43a9db (place) and 0x43ab76 (remove: 0 -> NULL fault).
                  if (victim.getFirstOccupant()) {
                    victim = victim.getFirstOccupant();
                  }
                  const t_1 = randomBelow(0x64);
                  // push eax (saved; popped @0x438a97; vt[+0x124] takes no stack slot)
                  const r_1 = this.getScatterChance();
                  if (lo16s(t_1) < lo16s(r_1)) {
                    const aimPos = cellPos;
                    let found: any = 0;
                    let scatterX: any = 0;                   // [ebp-0x18] (word x of the candidate cell)
                    let scatterY: any = 0;                   // [ebp-0x16] (word y of the candidate cell)
                    do {
                      scatterX = i16(randomBelow(3) + aimPos + 0xffff);
                      // low 16 bits = hi16 of [ebp-0x1c]
                      scatterY = i16(randomBelow(3) + hi16s(aimPos) + 0xffff);
                      if (this.world.isCellInMapBounds(pack16(scatterX, scatterY))) {
                        const ownPos = this.getPosition();
                        if (lo16s(ownPos) !== scatterX) {
                          found = 1;
                        } else {
                          const ownPos2 = this.getPosition();
                          if (hi16s(ownPos2) !== scatterY) {
                            found = 1;
                          }
                        }
                      }
                    } while ((found & 0xffff) === 0);
                    // never taken: di != 0 here
                    if ((found & 0xffff) !== 0) {
                      const scatterObjectId = this.world.getCellObjectId(pack16(scatterX, scatterY));
                      victim = this.world.getObjectById(scatterObjectId);
                      if (victim.getFirstOccupant()) {
                        victim = victim.getFirstOccupant();
                      }
                    }
                  }
                  // [ebp-8]: float local written by the callee (slot +0x100 = sub_4387f6) before it is read.
                  const distanceRef = localRef(0);    // UNVERIFIED: initial content is stack garbage in the original; never read before the callee writes it
                  const distanceOut = this.getDistanceTo(distanceRef, victim);
                  // float32 copy, exact
                  const dist = distanceOut.get();
                  if (victim !== this) {
                    const t_2 = randomBelow(0x64);
                    // saved; popped @0x438992
                    const r_2 = this.getHitChance(dist);
                    if (!(lo16s(t_2) > lo16s(r_2))) {
                      // left on the stack; consumed as s1 by the vt[+0xec] call @0x4389df
                      const a = this.getMinDamage(victim);
                      const negA = (-a) | 0;
                      const b = this.getMaxDamage(victim);
                      const c = this.getMinDamage(victim);
                      const d = (b - c) | 0;
                      const rr = randomBelow(d);
                      const delta = (negA - rr) | 0;
                      // s0 = delta (push @0x4389d9), s1 = this (leftover push ebx @0x438998)
                      victim.adjustHitPoints(delta, this);
                    }
                  }
                }
                offsetY = i16(offsetY + 1);
              } while (offsetY <= radiusMax);
            }
            offsetX = i16(offsetX + 1);
            if (offsetX > radiusMax) {
              break;
            }
            // falls through to 0x438a05
          }
        }
        shotCounter = shotsLeft;
        shotsLeft = i16(shotsLeft - 1);
      }
      // UNVERIFIED: eax at return = (stale upper 16 bits) | ax, with ax = 0 (the exhausted counter loaded
      // @0x438ae4). The upper 16 bits come from an earlier call result (possibly a pointer) and cannot be
      // derived. No caller reads it (0x42bea6, 0x42374e, 0x428c7c, 0x42afb7 do not use eax).
      return 0;
    }

    // Original: sub_438af7 at 0x438af7
    // Vtable slot +0x118. Returns 0. ret 4 (one stack slot s0, never read). ecx param per §7a Q1 (unused).
    /** Returns 1 if the target is visible, alive and within attack range. */
    isTargetInRange(target: any): any {
      return 0;
    }

    // Original: sub_438b00 at 0x438b00
    // Vtable slot +0x10 (0x475920/0x475c48/0x47caa8/0x47cf28/0x47d0bc/0x47d230/0x4809c0/0x48b768). thiscall, ret 8:
    // s0 = draw target (passed as ecx to sub_437780), s1 never read.
    // Stack sharing (§7a; _abi.md §8 proven, sub_438b00 @0x438b28): the pushes @0x438b10 (-1), @0x438b12 (0x1e8) and
    // @0x438b17 (0x113) survive the vtable +0x68 call (ecx-only, pops 0 slots) and become s1..s3 of sub_437780.
    drawInfoPanel(surface: any, shiftHeld: any): any {
      let buttonIndex: any = 0;
      // loop body first: do-while
      do {
        // unread by callee
        clearGameHudButton(i16(buttonIndex));
        buttonIndex = (buttonIndex + 1) & 0xffff;
      } while (buttonIndex < 6);
      // left on the stack for sub_437780
      const spriteId = this.getSpriteId();
      return surface.drawSprite(lo16s(spriteId), 0x113, 0x1e8, -1);
    }

    // Original: sub_438b50 at 0x438b50
    // Vtable slot +0xd8. fastcall (ecx = this), plain ret. Stores the world's current CPtr value (+0x166) into +0x1c.
    /** Records the current world tick as last-seen time (+0x1c). */
    markSeen(): any {
      const gameTimePtr = new CPtr();   // [ebp-4] stack CPtr (decision X2 / X3)
      const gameTime = this.world.copyGameTimeTo(gameTimePtr);
      const now = gameTime.getValue();
      this.lastSeenTime = now | 0;
      return now;                           // eax unchanged
    }

    // Original: sub_438b80 at 0x438b80
    // Vtable slot +0xdc. fastcall (ecx = this), plain ret. Returns 1 while world tick (+0x166) < this+0x1c + 0x3d
    // or the world's current player (+0x162) is this object's owner (+0x14); else 0.
    /** True if seen within the last 0x3d ticks or owned by the local player. */
    isVisible(): any {
      let value: any = this.world.getGameTimeValue();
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
    // Vtable slot +0x8c (0x48b768). Returns 0. No inputs, plain ret. ecx param per §7a Q1 (vtable slot; unused).
    /** Returns the city block containing this object (mobiles ask their host). */
    getParentBlock(): any {
      return 0;
    }

    // Original: sub_439820 at 0x439820
    // Vtable slot +0xb4 (0x48b768): empty, ret 0x10 (four stack slots s0..s3, never read). ecx param per §7a Q1
    // (vtable slot; unused).
    /** Draws and animates the selection marker sprite 0xad2 when selected. */
    drawSelectionMarker(tileDrawer: any, x: any, y: any, unused: any): any {
      return; // eax not set: original returns caller's stale eax   (0x439824: ret 0x10)
    }

    // Original: sub_402970 at 0x402970
    // Vtable slot +0x7c. thiscall, ret 4 (0x402979); neither ecx nor [ebp+8] is read.
    // _abi.json: params [ecx, s0].
    /** Tests whether the object at a cell is far enough away (HQ: distance >= 2.1). */
    isDistantFromCell(cellPos: any): any {
      return 1;
    }

    // Original: sub_402b00 at 0x402b00
    // Vtable slot +0x114. thiscall, ret 4 (0x402b09); neither ecx nor [ebp+8] is read.
    // _abi.json: params [ecx, s0]. eax = 0xffffffff → int32 -1.
    /** Returns hit chance percent at the given distance. */
    getHitChance(distance: any): any {
      return -1;
    }

    // Original: sub_438560 at 0x438560
    // CMapObject ctor (this, world): thiscall, ret 4 (0x438597). Returns this.
    // GameObjectBase.md §3: store order vtable, +0x10, +0x14, +0x18, +0x20, +0x1c, +0x24.
    /** Constructor (CMapObject). */
    initMapObject(world: any): any {
      // CGameObject ctor, ret 4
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
    // CMapObject default ctor (deserialisation path): fastcall (ecx = this), plain ret. Returns this.
    // It goes through sub_404bc0, so +0x08/+0x0c stay as allocated (GameObjectBase.md §3).
    /** Default constructor (CMapObject). */
    initMapObjectDefault(): any {
      // CGameObject ctor, no args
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

