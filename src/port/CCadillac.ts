// The Cadillac: a car unit that carries up to four passengers of its owner (base CCharacter). Its only
// commands are 0 (order at a cell) and 9 (unload). mobileCellPos is packed: low 16 bits x, high 16 bits y. Some
// switches dispatch on the original's jump-table targets (the *_JUMP_TABLE arrays below).
// Original: vtable 0x48563c, size 0x10c.
// <imports>
import { G } from "../runtime/globals.js";
import { highInt16, idiv32, int16, ugt } from "../runtime/mem.js";
import { clearGameHudButton, playGameSound, setGameHudButton } from "./app.js";
import { CCharacter, CObjectActionCommand, CPtr, CUnitOrderCommand, randomBelow, setClass } from "./classes.ts";
import { COMMAND_BUTTON_SPRITES, COMMAND_HOTKEYS } from "./gameData.js";
import { getAppTicksPerSecond } from "./gameTime.js";
// </imports>
import type { CTileSet, CLocalPlayer, CRoad, CWorld } from "./classes.ts";

// Jump tables of the original's switches (code addresses of the case blocks).
// Indexed by command 0..9.
const ISSUE_COMMAND_JUMP_TABLE = [
    0x42f131, 0x42f131, 0x42f131, 0x42f131, 0x42f131, 0x42f131, 0x42f131, 0x42f131, 0x42f131, 0x42f10a,
];
const ADVANCE_ANIMATION_JUMP_TABLE = [0x42f4cf, 0x42f4cf, 0x42f4cf, 0x42f4cf];   // animation kind 0..3
const DRAW_OFFSET_JUMP_TABLE = [0x42f625, 0x42f5f5, 0x42f5c4, 0x42f595];   // actionState - 1 (0..3)

export class CCadillac extends CCharacter {
    // Original: sub_42ee30 at 0x42ee30..0x42ee86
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
      for (let slot = 0; slot < 4; slot = (slot + 1) & 0xffff) {
        if (this.passengers[slot] === 0) {
          return 1;
        }
      }
      return 0;
    }

    // Original: sub_42ee90 at 0x42ee90..0x42ef04
    // Returns 1 if the passenger was taken in.
    /** Detaches passenger from its host and seats it in the car. */
    boardPassenger(passenger: any) {
      if (this.canBoard(passenger) === 0) {
        return 0;
      }
      for (let slot = 0; slot < 4; slot = (slot + 1) & 0xffff) {
        if (this.passengers[slot] === 0) {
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
    // Command panel plus portrait. shiftHeld is never read. Returns the drawSprite result.
    drawInfoPanel(surface: CTileSet, shiftHeld: number) {
      if (this.world.getLocalPlayer() === this.owner) {
        if (this.hasCommandButton(0) !== 0) {
          setGameHudButton(0, 0, COMMAND_BUTTON_SPRITES[0][this.unitType], G.data_4a1368, COMMAND_HOTKEYS[0]);
        } else {
          clearGameHudButton(0);
        }
        if (int16(this.getPassengerCount()) !== 0) {
          setGameHudButton(9, 1, COMMAND_BUTTON_SPRITES[9][this.unitType], G.data_4a138c, COMMAND_HOTKEYS[9]);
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
      const sprite = this.getPortraitSprite();
      return surface.drawSprite(int16(sprite), 0x113, 0x1e8, -1);
    }

    // Original: sub_42f003 at 0x42f003..0x42f0db
    // Command panel without portrait. shiftHeld is never read.
    drawGroupPanel(surface: any, shiftHeld: any) {
      if (this.world.getLocalPlayer() === this.owner) {
        if (this.hasCommandButton(0) !== 0) {
          setGameHudButton(0, 0, COMMAND_BUTTON_SPRITES[0][this.unitType], G.data_4a1368, COMMAND_HOTKEYS[0]);
        } else {
          clearGameHudButton(0);
        }
        if (int16(this.getPassengerCount()) !== 0) {
          setGameHudButton(9, 1, COMMAND_BUTTON_SPRITES[9][this.unitType], G.data_4a138c, COMMAND_HOTKEYS[9]);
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
      return;                                 // the original returns a stale value here
    }

    // Original: sub_42f0e0
    // Command request; commandId is a 16-bit value. Command 9 (unload) queues a CObjectActionCommand.
    issueCommand(commandId: any) {
      const cmd = int16(commandId);
      const result = this.canExecuteCommand(cmd);
      if (result === 0) {
        return result;
      }
      if (ugt(cmd, 9)) {
        return result;
      }
      const tgt = ISSUE_COMMAND_JUMP_TABLE[cmd];
      switch (tgt) {
        case 0x42f10a: {                      // table entry 9
          let command = new CObjectActionCommand().initObjectActionCommand(this.world, this, cmd);
          return this.world.issueCommand(command);
        }
        case 0x42f131:                        // table entries 0-8
          return result;
        default:
          throw new Error('sub_42f0e0: unexpected jump-table target 0x' + tgt.toString(16));
      }
    }

    // Original: sub_42f138 at 0x42f138..0x42f1ac
    // Command at a cell (cellPos packed x | y << 16). Returns the canExecuteCommand result, or the
    // world.issueCommand result when a CUnitOrderCommand was queued.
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
      let command = new CUnitOrderCommand().initUnitOrderCommand(this.world, target, this, 0);
      return this.world.issueCommand(command);
    }

    // Original: sub_42f1b0 at 0x42f1b0..0x42f1d2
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
      return count;
    }

    // Original: sub_42f1d3 at 0x42f1d3..0x42f21c
    // Returns 1 when the car belongs to the local player, is alive and the command is 0, or 9 with passengers
    // aboard.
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
    // Same logic as canExecuteCommand (separate code in the original).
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
    // killer is the attacker or 0. Plays the death sound if visible, schedules event 6, damages the passengers
    // and unloads them.
    onDestroyed(killer: any) {
      const host = this.getHostObject();
      let toC9 = false;
      if (host.isVisible() !== 0) {
        toC9 = true;
      // killer is not null-checked here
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
      const nowTmp = new CPtr();
      const dueTmp = new CPtr();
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
        const roll = randomBelow(0x50);
        this.damagePassengers((roll + 0x14) | 0);
      } else {
        this.damagePassengers(0x3e8);
      }
      // UNVERIFIED: unloadPassengers returns nothing, so the original returns a stale value here (with no
      // passengers, a vtable pointer). No caller uses it.
      return this.unloadPassengers();
    }

    // Original: sub_42f370 at 0x42f370..0x42f3bf
    // amount is a 16-bit value.
    /** Applies damage (adjustHitPoints with -amount) to every passenger aboard. */
    damagePassengers(amount: any) {
      // In the original only the low 16 bits of the negated value are defined; every possible passenger's
      // adjustHitPoints reads only those.
      const delta = (-int16(amount)) | 0;
      for (let slot = 0; slot < 4; slot = (slot + 1) & 0xffff) {
        const occupant = this.passengers[slot];
        if (occupant) {
          const target = this.passengers[slot];
          target.adjustHitPoints(delta, 0);
        }
      }
      return;                                 // the original returns a stale value here
    }

    // Original: sub_42f3c2 at 0x42f3c2..0x42f474
    // Every live passenger gets the car's host as host, is added to that host's occupants, takes the host's
    // position, and its seat is cleared.
    /** Drops every live passenger at the car's host cell and clears seats. */
    unloadPassengers() {
      for (let slot = 0; slot < 4; slot = (slot + 1) & 0xffff) {
        const passenger = this.passengers[slot];
        if (!passenger) continue;
        if (passenger.isAlive() === 0) continue;
        const host = this.getHostObject();
        const p1 = this.passengers[slot];
        p1.setHostObject(host);
        const rider = this.passengers[slot];
        const host2 = this.getHostObject();
        host2.addOccupant(rider);
        const host3 = this.getHostObject();
        const pos = host3.getPosition();
        const p2 = this.passengers[slot];
        p2.setCellPosition(pos);
        this.passengers[slot] = 0;
      }
      return;                                 // the original returns a stale value here
    }

    // Original: sub_42f475 at 0x42f475..0x42f491
    // On event 9 it unloads the passengers. sender is never read.
    handleNotification(eventCode: any, sender: any) {
      if (int16(eventCode) === 9) {
        this.unloadPassengers();
      }
      return;                                 // the original returns a stale value here
    }

    // Original: sub_42f494 at 0x42f494..0x42f4d9
    // Neither argument is read. Decrements stepCountdown by 3 (clamped at 0), then returns getAnimationKind();
    // if its low word is 0..3, animFrame is reset first.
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
      const tgt = ADVANCE_ANIMATION_JUMP_TABLE[kindIdx];
      switch (tgt) {
        case 0x42f4cf:                        // table entries 0-3
          this.animFrame = 0;
          return animKind;
        default:
          throw new Error('sub_42f494: unexpected jump-table target 0x' + tgt.toString(16));
      }
    }

    // Original: sub_42f4e0 at 0x42f4e0..0x42f53d
    // Returns 1 if any live passenger is under attack, otherwise the CCharacter result.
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
      return super.isUnderAttack();
    }

    // Original: sub_42f540 at 0x42f540..0x42f6dd
    // outDx / outDy are refs. The return value differs per path, as in the original.
    getDrawOffset(outDx: any, outDy: any, flag: number) {
      const t1 = Math.imul(this.stepCountdown, 0x14);
      const d1 = getAppTicksPerSecond();
      // The divisor is never 0: getAppTicksPerSecond returns 3..10.
      const offX = idiv32(t1, d1, 0x42f55f);
      const t2 = (this.stepCountdown * 5 * 2) | 0;
      const d2 = getAppTicksPerSecond();
      // Divisor never 0 (see above).
      const offY = idiv32(t2, d2, 0x42f577);
      const stateIdx = (this.actionState - 1) | 0;
      if (!ugt(stateIdx, 3)) {
        const tgt = DRAW_OFFSET_JUMP_TABLE[stateIdx];
        switch (tgt) {
          case 0x42f595: {                    // actionState 4
            outDx.set((offX + -0xc) | 0);
            outDy.set(offY);
            if (flag === 0 && offX > 0xa) {
              outDx.set((outDx.get() + -0x14) | 0);
              outDy.set((outDy.get() + -0xa) | 0);
            }
            return;
          }
          case 0x42f5c4: {                    // actionState 3
            outDx.set((offX + 0xb) | 0);
            const negY = (-offY) | 0;
            outDy.set(negY);
            if (flag === 0 && offX > 0xa) {
              outDx.set((outDx.get() + -0x14) | 0);
              outDy.set((outDy.get() + 0xa) | 0);
            }
            return;
          }
          case 0x42f5f5: {                    // actionState 2
            outDx.set((-((offX + 0xc) | 0)) | 0);
            const negY = (-offY) | 0;
            outDy.set(negY);
            if (flag === 0 && offX > 0xa) {
              outDx.set((outDx.get() + 0x14) | 0);
              outDy.set((outDy.get() + 0xa) | 0);
            }
            return;
          }
          case 0x42f625: {                    // actionState 1
            outDx.set((0xb - offX) | 0);
            outDy.set(offY);
            if (flag === 0 && offX > 0xa) {
              outDx.set((outDx.get() + 0x14) | 0);
              outDy.set((outDy.get() + -0xa) | 0);
            }
            return;
          }
          default:
            throw new Error('sub_42f540: unexpected jump-table target 0x' + tgt.toString(16));
        }
      }
      const host = this.hostObject;
      const block = host.getParentBlock();
      // getBlockRect returns two packed words: xs = x0 | x1 << 16, ys = y0 | y1 << 16.
      const [rectXs, rectYs] = block.getBlockRect();
      // The block is always a CCityBlock. A null block crashes the original and throws here.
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
        return;
      }
      outDx.set(-0xc);
      outDy.set(0);
    }

    // Original: sub_42fd30 at 0x42fd30..0x42fd42
    // Returns the string-table entry (0x23, 0).
    getTypeName() {
      return G.data_4a0cc0.getString(0x23, 0);
    }

    // Original: sub_42edf0 at 0x42edf0..0x42ee2c
    // Returns this.
    /** Constructor (CCadillac). */
    initCadillac(world: CWorld, host: CRoad, player: CLocalPlayer): any {
      this.initCharacter(world, host, 5, player);
      setClass(this, CCadillac);
      for (let slot = 0; slot < 4; slot = (slot + 1) & 0xffff) {
        this.passengers[slot] = 0;
      }
      return this;
    }
}

