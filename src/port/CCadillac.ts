// CCadillac — vtable 0x48563c, base CCharacter (0x485320), size 0x10c.
// Strict port of: sub_42edf0 (ctor), sub_42ee30, sub_42ee90, sub_42ef07, sub_42f003, sub_42f0e0
// (with its jump-table fragment sub_42f10a ported inline), sub_42f10a (fragment, throwing stub), sub_42f138,
// sub_42f1b0, sub_42f1d3, sub_42f220, sub_42f270, sub_42f370, sub_42f3c2, sub_42f475, sub_42f494, sub_42f4e0,
// sub_42f540, sub_42fd30.
//
// Layout used (_layouts.json "CCadillac" + bases): passengers (+0xfc) = Array(4) of passenger pointers (own field,
// Mobiles.md §6); inherited world (+0x8) world, owner (+0x14) owner player, hostObject (+0x28) host, mobileCellPos (+0x2c) packed x | y<<16
// (G1: lo16s = x, hi16s = y), stepCountdown (+0x34) int16 countdown, animFrame (+0x38) int32 frame, unitType (+0xb0) int32 unit type,
// actionState (+0xbc) int32 action state.
// Read-only image data (_globals.json mutable:false): hotkey chars 0x4842d4 / 0x4842dd (int8), command-panel
// dword tables 0x4842e4 / 0x4844b8 (indexed by unit type). Mutable: 0x4a1368 / 0x4a138c (string pointers set by
// the CCharacter ctor), 0x4a0cc0 (CStringTable instance).
// Jump tables (image dwords, read from Capone.EXE):
//   0x4852d8 (sub_42f0e0, index = (int16)s0, 10) = [42f131 42f131 42f131 42f131 42f131 42f131 42f131 42f131 42f131
//            42f10a]
//   0x485300 (sub_42f494, index = (int16)vt[0x158](), 4) = [42f4cf 42f4cf 42f4cf 42f4cf]
//   0x485310 (sub_42f540, index = actionState (+0xbc) - 1, 4) = [42f625 42f5f5 42f5c4 42f595]
// <imports>
import { G } from "../runtime/globals.js";
import { ro_i8, ro_u32 } from "../runtime/image.js";
import { highInt16, idiv32, int16, ugt, ult, unported } from "../runtime/mem.js";
import { CCharacter, CUnitOrderCommand, CObjectActionCommand, CPtr, randomBelow, setClass } from "./classes.ts";
import { getAppTicksPerSecond, playGameSound } from "./free_407e51.js";
import { clearGameHudButton, setGameHudButton } from "./free_433b20.js";
// </imports>
import type { CTileSet, CLocalPlayer, CRoad, CWorld } from "./classes.ts";

// vtable 0x48563c
export class CCadillac extends CCharacter {
    // Original: sub_42ee30 at 0x42ee30..0x42ee86
    // vtable slot +0x1f8 (can board); thiscall (this, s0 = candidate passenger), ret 4. Returns 1 if the candidate has
    // the same owner (vt+0x78), is not unit type 5 (vt+0x18c), and a passenger slot is free; else 0.
    /** 1 if candidate has same owner, is not a car, and a seat is free. */
    canBoard(passenger: any) {
      const passengerOwner = passenger.getOwner();
      const myOwner = this.getOwner();
      if (passengerOwner !== myOwner) {
        return 0;
      }
      if (passenger.getUnitType() === 5) {
        return 0;
      }
      // for (dx = 0; dx < 4 (jb); dx++) if (dword [ebx + 4*dx + 0xfc] == 0) return 1
      for (let slot = 0; slot < 4; slot = (slot + 1) & 0xffff) {
        if (this.passengers[slot] === 0) {
          return 1;
        }
      }
      return 0;
    }

    // Original: sub_42ee90 at 0x42ee90..0x42ef04
    // vtable slot +0x1fc (board); thiscall (this, s0 = passenger), ret 4. Returns 1 if the passenger was taken in.
    /** Detaches passenger from its host and seats it in the car. */
    boardPassenger(passenger: any) {
      if (this.canBoard(passenger) === 0) {
        return 0;
      }
      // for (bx = 0; bx < 4 (jb); bx++)
      for (let slot = 0; slot < 4; slot = (slot + 1) & 0xffff) {
        if (this.passengers[slot] === 0) {
          // call [vt+0x12c] (GetHost, pops nothing: the pushed edi stays on
          // the stack as the argument of the following vt+0x84 call)
          const oldHost = passenger.getHostObject();
          oldHost.removeOccupant(passenger);
          passenger.setHostObject(this);
          this.passengers[slot] = passenger;
          return 1;
        }
      }
      return 0;
    }

    // Original: sub_42ef07 at 0x42ef07..0x42f001
    // vtable slot +0x10 (command panel + portrait); thiscall (this, s0 = panel object, s1 unread), ret 8.
    // sub_437760 / sub_4383b0 do not read ecx; the original loads ecx = s0 before each call.
    // Returns sub_437780's eax.
    drawInfoPanel(surface: CTileSet, shiftHeld: number) {
      if (this.world.getLocalPlayer() === this.owner) {
        if (this.hasCommandButton(0) !== 0) {
          setGameHudButton(0, 0, ro_u32(0x4842e4 + this.unitType * 4), G.data_4a1368, ro_i8(0x4842d4));
        } else {
          clearGameHudButton(0);
        }
        if (int16(this.getPassengerCount()) !== 0) {
          setGameHudButton(9, 1, ro_u32(0x4844b8 + this.unitType * 4), G.data_4a138c, ro_i8(0x4842dd));
        } else {
          clearGameHudButton(1);
        }
      } else {
        clearGameHudButton(0);
        clearGameHudButton(1);
      }
      clearGameHudButton(2);
      clearGameHudButton(3);
      clearGameHudButton(4);
      clearGameHudButton(5);
      // Stack-sharing (_abi.md §8, 0x42efcd, proven): vt+0x128 (sub_42eb70) pops nothing, so the three pushes become
      // sub_437780's s1..s3.
      const sprite = this.getPortraitSprite();
      return surface.drawSprite(int16(sprite), 0x113, 0x1e8, -1);
    }

    // Original: sub_42f003 at 0x42f003..0x42f0db
    // vtable slot +0xb0 (command panel, no portrait); thiscall (this, s0 = panel object, s1 unread), ret 8.
    // _abi.json returns "none". sub_437760 / sub_4383b0 do not read ecx; the original loads ecx = s0 before each call.
    drawGroupPanel(surface: any, shiftHeld: any) {
      if (this.world.getLocalPlayer() === this.owner) {
        if (this.hasCommandButton(0) !== 0) {
          setGameHudButton(0, 0, ro_u32(0x4842e4 + this.unitType * 4), G.data_4a1368, ro_i8(0x4842d4));
        } else {
          clearGameHudButton(0);
        }
        if (int16(this.getPassengerCount()) !== 0) {
          setGameHudButton(9, 1, ro_u32(0x4844b8 + this.unitType * 4), G.data_4a138c, ro_i8(0x4842dd));
        } else {
          clearGameHudButton(1);
        }
      } else {
        clearGameHudButton(0);
        clearGameHudButton(1);
      }
      clearGameHudButton(2);
      clearGameHudButton(3);
      clearGameHudButton(4);
      clearGameHudButton(5);
      return;                                 // eax not set: original returns caller's stale eax (0x42f0af..0x42f0b2: ret 8)
    }

    // Original: sub_42f0e0
    // fcn.0042f0e0.c; disasm 0x42f0e0..0x42f135. vtable slot +0xbc (command request); thiscall (this, s0 = command id,
    // read as word), ret 4. The jump-table fragment sub_42f10a is its case body and is ported inline here.
    // `push edi` (0x42f0ec, 0x42f11a) pushes edi whose low word is [ebp+8] (0x42f0e8: mov di, word [ebp+8]) and whose
    // high word is the caller's edi. The callees read that slot only as a word (sub_42f1d3 0x42f1f1
    // `cmp word [ebp+8]`, sub_428752 0x428783 movsx), so the 16-bit di is passed.
    issueCommand(commandId: any) {
      const cmd = int16(commandId);
      const result = this.canExecuteCommand(cmd);
      if (result === 0) {
        return result;
      }
      if (ugt(cmd, 9)) {
        return result;
      }
      const tgt = ro_u32(0x4852d8 + 4 * cmd);
      switch (tgt) {
        case 0x42f10a: {                      // ---- 0x42f10a (fragment sub_42f10a), table entry 9 ----
          let command = new CObjectActionCommand().initObjectActionCommand(this.world, this, cmd);   // decision X2 (ctor sub_428752 = CObjectActionCommand)
          return this.world.issueCommand(command);
        }
        case 0x42f131:                        // table entries 0-8
          return result;
        default:
          throw new Error('sub_42f0e0: unexpected jump-table target 0x' + tgt.toString(16));
      }
    }

    // fragment of sub_42f0e0 (jump-table case 9), not an entry point

    // Original: sub_42f138 at 0x42f138..0x42f1ac
    // vtable slot +0xc0 (command at cell); thiscall (this, s0 = command id, s1 = packed cell x | y<<16), ret 8.
    // Returns vt[0x1c0]'s result, or sub_43b297's result when a CUnitOrderCommand was queued.
    issueCommandAtCell(commandId: number, cellPos: number) {
      const objectId = this.world.getCellObjectId(cellPos);
      const w = this.world;
      const target = w.getObjectById(objectId);
      const result = this.canExecuteCommand(commandId);
      if (result === 0) {
        return result;
      }
      if (int16(commandId) !== 0) {
        return result;
      }
      let command = new CUnitOrderCommand().initUnitOrderCommand(this.world, target, this, 0);   // decision X2 (ctor sub_4284b0 = CUnitOrderCommand)
      return this.world.issueCommand(command);
    }

    // Original: sub_42f1b0 at 0x42f1b0..0x42f1d2
    // vtable slot +0x204 (passenger count); fastcall (this), plain ret. Returns the number of non-null passengers.
    /** Returns the number of occupied passenger seats (0..4). */
    getPassengerCount() {
      let count = 0;
      let slot = 0;
      do {
        if (this.passengers[slot] !== 0) {
          count = (count & 0xffff0000) | ((count + 1) & 0xffff);
        }
        slot = (slot + 1) & 0xffff;
      } while (slot < 4);
      return count;                             // eax upper half is 0 from 0x42f1b6
    }

    // Original: sub_42f1d3 at 0x42f1d3..0x42f21c
    // vtable slot +0x1c0 (command allowed); thiscall (this, s0 = command id, read as word), ret 4. Returns 1 when the
    // car belongs to the local player, is alive (vt+0x54) and the command is 0, or 9 with passengers aboard.
    canExecuteCommand(commandId: number) {
      if (this.world.getLocalPlayer() !== this.owner) {
        return 0;
      }
      if (this.isAlive() === 0) {
        return 0;
      }
      if (int16(commandId) !== 0) {
        if (int16(commandId) !== 9) {
          return 0;
        }
        if (int16(this.getPassengerCount()) === 0) {
          return 0;
        }
      }
      return 1;
    }

    // Original: sub_42f220 at 0x42f220..0x42f269
    // vtable slot +0x1c4 (command enabled); thiscall (this, s0 = command id, read as word), ret 4. Byte-identical in
    // logic to sub_42f1d3 (separate code at its own addresses).
    hasCommandButton(commandId: number) {
      if (this.world.getLocalPlayer() !== this.owner) {
        return 0;
      }
      if (this.isAlive() === 0) {
        return 0;
      }
      if (int16(commandId) !== 0) {
        if (int16(commandId) !== 9) {
          return 0;
        }
        if (int16(this.getPassengerCount()) === 0) {
          return 0;
        }
      }
      return 1;
    }

    // Original: sub_42f270 at 0x42f270..0x42f367
    // vtable slot +0xfc (destroyed / killed by s0); thiscall (this, s0 = attacker object or 0), ret 4.
    // Returns vt[0x200]'s eax.
    onDestroyed(killer: any) {
      const host = this.getHostObject();
      let toC9 = false;
      if (host.isVisible() !== 0) {
        toC9 = true;
      // esi is not NULL-checked here
      } else if (killer.isVisible() !== 0) {
        toC9 = true;
      } else if (killer.getKind() === 5) {
        const killerHost = killer.getHostObject();
        if (killerHost.isVisible() !== 0) {
          toC9 = true;
        }
      }
      if (toC9) {
        playGameSound(1, 0);
      }
      const nowTmp = new CPtr();     // [ebp-0x8] stack CPtr (decision X2 / X3)
      const dueTmp = new CPtr();     // [ebp-0x4] stack CPtr
      const now = this.world.copyGameTimeTo(nowTmp).getValue();
      const due = dueTmp.setValue((now + 1) | 0).field_0x0;
      this.world.scheduleEvent(this, 6, due);
      this.actionState = 0xc;
      this.animFrame = 0;
      let to3f = true;
      if (killer) {
        if (killer.getKind() === 5) {
          if (killer.getUnitType() === 3) {
            to3f = false;
          }
        }
      }
      if (to3f) {
        // unread by sub_43b187
        const roll = randomBelow(0x50);
        this.damagePassengers((roll + 0x14) | 0);
      } else {
        this.damagePassengers(0x3e8);
      }
      // UNVERIFIED: for a CCadillac vt+0x200 is sub_42f3c2, whose _abi.json returns is "none", so the eax this
      // function returns is the eax left by sub_42f3c2's last callee (vt+0x134 @0x42f453, vt+0x54 = 0 @0x42f3f3), or,
      // with no passengers, the vtable pointer loaded at 0x42f359 (a pointer, not representable). Never consumed:
      // sub_42f270 is reached only through vt+0xfc (no direct call), and the vt+0xfc sites that push a stack arg
      // (0x42c027, 0x438773) ignore eax; the sites that test eax (0x415488, 0x4160ad, 0x430dc8) push none.
      return this.unloadPassengers();
    }

    // Original: sub_42f370 at 0x42f370..0x42f3bf
    // vtable slot +0x1f4 (damage passengers); thiscall (this, s0 = amount, read as word), ret 4. _abi.json returns
    // "none". Calls each passenger's vt+0xec with (-amount, 0).
    /** Applies damage (vtec with -amount) to every passenger aboard. */
    damagePassengers(amount: any) {
      // neg edi. Only di is loaded, so edi's upper 16 bits are the caller's
      // stale edi before the 32-bit neg. The callee (CCharacter sub_42bc00 → sub_438710, 0x438717
      // `mov si, word [ebp+8]`) reads the slot only as a word, and the low 16 bits of the neg depend only on di.
      // The stale upper 16 bits are never observed: passengers are boarded only by sub_42ee90 (0x42eee4) after the
      // vt+0x1f8 check sub_42ee30, which calls the candidate's slot +0x18c (0x42ee54). The vtables in _vtables.json
      // that have slot +0x18c (CFootprintObject 0x475c48, CBlockBase 0x47caa8, CCityBlock 0x47cf28, CBusinessBuilding
      // 0x4803cc, CCharacter 0x485320, CCadillac 0x48563c) have +0xec = sub_438710, sub_423800 or sub_42bc00. The
      // last two forward the dword slot (push dword [ebp+8] @0x42380c / @0x42bc11) to sub_438710, which reads it as a
      // word only (mov si, word [ebp+8] @0x438717). -(int16)s0 is passed.
      const delta = (-int16(amount)) | 0;
      // for (bx = 0; bx < 4 (jb); bx++)
      for (let slot = 0; slot < 4; slot = (slot + 1) & 0xffff) {
        const occupant = this.passengers[slot];
        if (occupant) {
          const target = this.passengers[slot];
          target.adjustHitPoints(delta, 0);
        }
      }
      return;                                 // eax not set: original returns caller's stale eax (0x42f3b9..0x42f3bf: ret 4)
    }

    // Original: sub_42f3c2 at 0x42f3c2..0x42f474
    // vtable slot +0x200 (unload passengers); fastcall (this), plain ret. _abi.json returns "none".
    // Every live passenger gets the car's host as host (vt+0x130), is attached to that host (vt+0x80), gets the
    // host's position (vt+0x134), and its slot is cleared.
    /** Drops every live passenger at the car's host cell and clears seats. */
    unloadPassengers() {
      // for (di = 0; di < 4 (jb); di++)
      for (let slot = 0; slot < 4; slot = (slot + 1) & 0xffff) {
        const passenger = this.passengers[slot];
        if (!passenger) continue;
        if (passenger.isAlive() === 0) continue;
        const host = this.getHostObject();
        const p1 = this.passengers[slot];
        p1.setHostObject(host);
        // push dword [ecx] (the passenger; it survives the next call, which pops
        // nothing, and becomes the argument of vt+0x80: _abi.md §8 0x42f42f)
        const rider = this.passengers[slot];
        const host2 = this.getHostObject();
        host2.addOccupant(rider);
        const host3 = this.getHostObject();
        const pos = host3.getPosition();
        const p2 = this.passengers[slot];
        p2.setCellPosition(pos);
        this.passengers[slot] = 0;
      }
      return;                                 // eax not set: original returns caller's stale eax (0x42f46e..0x42f474: ret)
    }

    // Original: sub_42f475 at 0x42f475..0x42f491
    // vtable slot +0x98 (notification); thiscall (this, s0 = event id read as word, s1 unread), ret 8.
    // _abi.json returns "none". On event 9 it unloads the passengers (vt+0x200).
    handleNotification(eventCode: any, sender: any) {
      if (int16(eventCode) === 9) {
        this.unloadPassengers();
      }
      return;                                 // eax not set: original returns caller's stale eax (0x42f48e..0x42f491: ret 8)
    }

    // Original: sub_42f494 at 0x42f494..0x42f4d9
    // vtable slot +0x150 (tick); thiscall (this, s0, s1 both unread), ret 8. Decrements the countdown stepCountdown (+0x34) by 3
    // (clamped at 0), then returns vt[0x158]'s eax; if its low word is 0..3 the frame animFrame (+0x38) is reset first.
    advanceAnimation(tileSet: CTileSet, force: number) {
      if (this.stepCountdown > 0) {
        this.stepCountdown = ((this.stepCountdown + -3) << 16) >> 16;
        if (this.stepCountdown < 0) {
          this.stepCountdown = 0;
        }
      }
      const animKind = this.getAnimationKind();
      const kindIdx = int16(animKind);
      if (ugt(kindIdx, 3)) {
        return animKind;
      }
      const tgt = ro_u32(0x485300 + 4 * kindIdx);
      switch (tgt) {
        case 0x42f4cf:                        // table entries 0-3
          this.animFrame = 0;
          return animKind;
        default:
          throw new Error('sub_42f494: unexpected jump-table target 0x' + tgt.toString(16));
      }
    }

    // Original: sub_42f4e0 at 0x42f4e0..0x42f53d
    // vtable slot +0x11c; fastcall (this), plain ret. Returns 1 if any live passenger's vt+0x11c is non-zero,
    // otherwise the CCharacter implementation sub_42e454(this).
    isUnderAttack() {
      for (let slot = 0; slot < 4; slot = (slot + 1) & 0xffff) {
        const passenger = this.passengers[slot];
        if (!passenger) continue;
        if (passenger.isAlive() === 0) continue;
        const p = this.passengers[slot];
        if (p.isUnderAttack() !== 0) {
          return 1;
        }
      }
      // ---- 0x42f4ec ---- ecx = esi
      return super.isUnderAttack();
    }

    // Original: sub_42f540 at 0x42f540..0x42f6dd
    // vtable slot +0x154 (draw offset); thiscall (this, s0 = int32* dx out, s1 = int32* dy out, s2 = flag), ret 0xc.
    // s0 / s1 are refs. Returns the eax left by the taken path (see each return).
    getDrawOffset(outDx: any, outDy: any, flag: number) {
      const t1 = Math.imul(this.stepCountdown, 0x14);
      const d1 = getAppTicksPerSecond();
      // The divisor is never 0 (no #DE): sub_408b92 returns 0xa (0x408bab) or sub_408d80 = 0xa when CApp+0xe89c <= 0
      // (0x408da6) else 0x3f3 / CApp+0xe89c (0x408d99). +0xe89c is written only with 0x7e (0x419465), 0x64 (0x41998d),
      // 0x65 (0x419957, then overwritten) and 0x3f3 / max(3, 0x3f3 / v) with v >= 0x65 (0x419948..0x41997e), i.e.
      // 100..337, so the quotient is 3..10.
      const offX = idiv32(t1, d1, 0x42f55f);
      const t2 = (this.stepCountdown * 5 * 2) | 0;
      const d2 = getAppTicksPerSecond();
      // Divisor never 0: same sub_408b92 bound (3..10 or 0xa) as at 0x42f55f above.
      const offY = idiv32(t2, d2, 0x42f577);
      const stateIdx = (this.actionState - 1) | 0;
      if (!ugt(stateIdx, 3)) {
        const tgt = ro_u32(0x485310 + 4 * stateIdx);
        switch (tgt) {
          case 0x42f595: {                    // table entry 3 (actionState (+0xbc) == 4)
            outDx.set((offX + -0xc) | 0);
            outDy.set(offY);
            if (flag === 0 && offX > 0xa) {
              outDx.set((outDx.get() + -0x14) | 0);
              outDy.set((outDy.get() + -0xa) | 0);
            }
            return offY;
          }
          case 0x42f5c4: {                    // table entry 2 (actionState (+0xbc) == 3)
            outDx.set((offX + 0xb) | 0);
            const negY = (-offY) | 0;
            outDy.set(negY);
            if (flag === 0 && offX > 0xa) {
              outDx.set((outDx.get() + -0x14) | 0);
              outDy.set((outDy.get() + 0xa) | 0);
            }
            return negY;
          }
          case 0x42f5f5: {                    // table entry 1 (actionState (+0xbc) == 2)
            outDx.set((-((offX + 0xc) | 0)) | 0);
            const negY = (-offY) | 0;
            outDy.set(negY);
            if (flag === 0 && offX > 0xa) {
              outDx.set((outDx.get() + 0x14) | 0);
              outDy.set((outDy.get() + 0xa) | 0);
            }
            return negY;
          }
          case 0x42f625: {                    // table entry 0 (actionState (+0xbc) == 1)
            outDx.set((0xb - offX) | 0);
            outDy.set(offY);
            if (flag === 0 && offX > 0xa) {
              outDx.set((outDx.get() + 0x14) | 0);
              outDy.set((outDy.get() + -0xa) | 0);
            }
            return offY;
          }
          default:
            throw new Error('sub_42f540: unexpected jump-table target 0x' + tgt.toString(16));
        }
      }
      const host = this.hostObject;
      const block = host.getParentBlock();
      // The block's slot +0x170 (CBlockBase sub_4209d0) returns an 8-byte rect in edx:eax (_abi.json returns: edx:eax,
      // §7a → [eax, edx]): eax = [+0x44] (x0 lo16, x1 hi16) @0x4209dd, edx = [+0x48] (y0 lo16, y1 hi16) @0x4209da.
      const [rectXs, rectYs] = block.getBlockRect();
      // ebx_o is always a CCityBlock (vtable 0x47cf28), whose +0x170 is sub_4209d0. ebx_o comes from
      // the host's vt+0x8c: sub_4029a0 (`mov eax, [this+0x40]` @0x4029aa) for static objects, sub_424080 (forwards to
      // its own host @0x42408f) for mobiles; +0x40 is written only by the ctor (0, @0x40280a) and slot +0x13c
      // sub_402b90 @0x402b9d, whose live callers pass a CCityBlock (0x4204ae, 0x43aad3). Full proof: CCharacter_part4.js
      // sub_42d8d0 at 0x42e2f2. A NULL block faults at the vtable load above in the original and throws here.
      let toCe;
      const rightX = highInt16(rectXs);
      let lhs = rightX - int16(this.mobileCellPos);
      let rhs = highInt16(rectYs) - highInt16(this.mobileCellPos);
      if (lhs > rhs) {
        lhs = (lhs + rhs) | 0;
        rhs = rightX - int16(rectXs);
        toCe = lhs >= rhs;
      } else {
        const rightX2 = highInt16(rectXs);
        lhs = rightX2 - int16(this.mobileCellPos);
        rhs = highInt16(rectYs) - highInt16(this.mobileCellPos);
        lhs = (lhs + rhs) | 0;
        rhs = (rightX2 - int16(rectXs)) + 1;
        toCe = !(lhs >= rhs);
      }
      if (toCe) {
        outDx.set(0xb);
        outDy.set(0);
        return outDy;
      }
      outDx.set(-0xc);
      outDy.set(0);
      return outDy;
    }

    // Original: sub_42fd30 at 0x42fd30..0x42fd42
    // vtable slot +0x18 (GetName); Q1: takes ecx (arg1, unread). Returns the string-table entry (0x23, 0).
    getTypeName() {
      return G.data_4a0cc0.getString(0x23, 0);
    }

    // Original: sub_42edf0 at 0x42edf0..0x42ee2c
    // CCadillac ctor; thiscall (this, s0 = world, s1 = host, s2 = player), ret 0xc. Returns this.
    /** Constructor (CCadillac). */
    initCadillac(world: CWorld, host: CRoad, player: CLocalPlayer): any {
      this.initCharacter(world, host, 5, player);
      setClass(this, CCadillac);
      // for (bx = 0; bx < 4 (jb, unsigned 16-bit); bx++) dword [esi + 4*bx + 0xfc] = 0
      for (let slot = 0; slot < 4; slot = (slot + 1) & 0xffff) {
        this.passengers[slot] = 0;
      }
      return this;
    }
}

// Original: sub_42f10a at 0x42f10a
// Not a function: _abi.json "fragment_of": ["sub_42f0e0"]; entry 9 of the jump table at 0x4852d8
// (dispatch 0x42f103 `jmp dword [4*ebx + 0x4852d8]`). Its code is ported inline in sub_42f0e0 above.
export const sub_42f10a = unported('sub_42f10a');
