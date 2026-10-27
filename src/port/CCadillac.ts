// The Cadillac: a car unit that carries up to four passengers of its owner (base CCharacter). Its only
// commands are 0 (order at a cell) and 9 (unload). mobileCellPos is packed: low 16 bits x, high 16 bits y. Some
// switches dispatch on the original's jump-table targets (the *_JUMP_TABLE arrays below).
// Original: vtable 0x48563c, size 0x10c.
// <imports>
import { G } from "../runtime/globals.ts";
import { highInt16, idiv32, int16, ugt } from "../runtime/mem.ts";
import { clearGameHudButton, playGameSound, setGameHudButton } from "./app.ts";
import { ACTION_STATE, CCharacter, CHARACTER_EVENT, CObjectActionCommand, CUnitOrderCommand, ORDER_ACTION, randomBelow, setClass } from "./classes.ts";
import { COMMAND_BUTTON_SPRITES, COMMAND_HOTKEYS } from "./gameData.ts";
import { getAppTicksPerSecond } from "./gameTime.ts";
import { HUD_PORTRAIT, UNIT_COMMAND } from "./hudIds.ts";
import { KIND, UNIT_TYPE } from "./ids.ts";
import { SOUND } from "./soundIds.ts";
import { TEXT_GROUP } from "./textGroups.ts";
// </imports>
import type { CCityBlock, CMapObject, CPlayer, CRoad, CStaticObject, CTileSet, CWorld } from "./classes.ts";

// Jump tables of the original's switches (code addresses of the case blocks).
// Indexed by command 0..9.
const ISSUE_COMMAND_JUMP_TABLE = [
    0x42f131, 0x42f131, 0x42f131, 0x42f131, 0x42f131, 0x42f131, 0x42f131, 0x42f131, 0x42f131, 0x42f10a,
];
const ADVANCE_ANIMATION_JUMP_TABLE = [0x42f4cf, 0x42f4cf, 0x42f4cf, 0x42f4cf];   // animation kind 0..3
const DRAW_OFFSET_JUMP_TABLE = [0x42f625, 0x42f5f5, 0x42f5c4, 0x42f595];   // actionState - 1 (0..3)

export class CCadillac extends CCharacter {
    declare passengers: (CCharacter | 0)[];
    // Original: sub_42ee30 at 0x42ee30..0x42ee86
    /** 1 if candidate has same owner, is not a car, and a seat is free. */
    canBoard(passenger: CCharacter) {
      const passengerOwner = passenger.getOwner();
      const myOwner = this.getOwner();
      if (passengerOwner !== myOwner) {
        return 0;
      }
      if (passenger.getUnitType() === UNIT_TYPE.CADILLAC) {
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
    boardPassenger(passenger: CCharacter) {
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
        if (this.hasCommandButton(UNIT_COMMAND.GO_TO) !== 0) {
          setGameHudButton(UNIT_COMMAND.GO_TO, 0, COMMAND_BUTTON_SPRITES[UNIT_COMMAND.GO_TO][this.unitType], G.commandLabelGoTo, COMMAND_HOTKEYS[UNIT_COMMAND.GO_TO]);
        } else {
          clearGameHudButton(0);
        }
        if (int16(this.getPassengerCount()) !== 0) {
          setGameHudButton(UNIT_COMMAND.UNLOAD, 1, COMMAND_BUTTON_SPRITES[UNIT_COMMAND.UNLOAD][this.unitType], G.commandLabelUnload, COMMAND_HOTKEYS[UNIT_COMMAND.UNLOAD]);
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
      return surface.drawSprite(int16(sprite), HUD_PORTRAIT.X, HUD_PORTRAIT.Y, -1);
    }

    // Original: sub_42f003 at 0x42f003..0x42f0db
    // Command panel without portrait. shiftHeld is never read.
    drawGroupPanel(surface: CTileSet, shiftHeld: number) {
      if (this.world.getLocalPlayer() === this.owner) {
        if (this.hasCommandButton(UNIT_COMMAND.GO_TO) !== 0) {
          setGameHudButton(UNIT_COMMAND.GO_TO, 0, COMMAND_BUTTON_SPRITES[UNIT_COMMAND.GO_TO][this.unitType], G.commandLabelGoTo, COMMAND_HOTKEYS[UNIT_COMMAND.GO_TO]);
        } else {
          clearGameHudButton(0);
        }
        if (int16(this.getPassengerCount()) !== 0) {
          setGameHudButton(UNIT_COMMAND.UNLOAD, 1, COMMAND_BUTTON_SPRITES[UNIT_COMMAND.UNLOAD][this.unitType], G.commandLabelUnload, COMMAND_HOTKEYS[UNIT_COMMAND.UNLOAD]);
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
    // Command request; commandId is a 16-bit value. UNIT_COMMAND.UNLOAD queues a CObjectActionCommand.
    issueCommand(commandId: number) {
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
        case 0x42f10a: {                      // table entry 9 (UNLOAD)
          const command = new CObjectActionCommand().initObjectActionCommand(this.world, this, cmd);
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
      const target = this.world.getObjectById(objectId) as CStaticObject;
      const result = this.canExecuteCommand(commandId);
      if (result === 0) {
        return result;
      }
      if (int16(commandId) !== UNIT_COMMAND.GO_TO) {
        return result;
      }
      const command = new CUnitOrderCommand().initUnitOrderCommand(this.world, target, this, ORDER_ACTION.MOVE);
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
    // Returns 1 when the car belongs to the local player, is alive and the command is GO_TO, or UNLOAD with
    // passengers aboard.
    canExecuteCommand(commandId: number) {
      if (this.world.getLocalPlayer() !== this.owner) {
        return 0;
      }
      if (this.isAlive() === 0) {
        return 0;
      }
      if (int16(commandId) !== UNIT_COMMAND.GO_TO) {
        if (int16(commandId) !== UNIT_COMMAND.UNLOAD) {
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
      if (int16(commandId) !== UNIT_COMMAND.GO_TO) {
        if (int16(commandId) !== UNIT_COMMAND.UNLOAD) {
          return 0;
        }
        if (int16(this.getPassengerCount()) === 0) {
          return 0;
        }
      }
      return 1;
    }

    // Original: sub_42f270 at 0x42f270..0x42f367
    // killer is the attacker or 0. Plays Crash.wav if visible, schedules CHARACTER_EVENT.DEATH_ANIMATION, damages the passengers
    // and unloads them.
    onDestroyed(killer: CMapObject | 0): any {
      const host = this.getHostObject();
      let visible = false;
      if (host.isVisible() !== 0) {
        visible = true;
      // killer is not null-checked here
      } else if ((killer as CMapObject).isVisible() !== 0) {
        visible = true;
      } else if ((killer as CMapObject).getKind() === KIND.CHARACTER) {
        const killerHost = (killer as CCharacter).getHostObject();
        if (killerHost.isVisible() !== 0) {
          visible = true;
        }
      }
      if (visible) {
        playGameSound(SOUND.CRASH, 0);
      }
      const now = this.world.getGameTimeValue();
      const due = (now + 1) >>> 0;
      this.world.scheduleEvent(this, CHARACTER_EVENT.DEATH_ANIMATION, due);
      this.actionState = ACTION_STATE.DYING_FIRST;
      this.animFrame = 0;
      let randomDamage = true;                // false: killed by a UNIT_TYPE.TERRORIST, passengers take 1000
      if (killer) {
        if (killer.getKind() === KIND.CHARACTER) {
          if ((killer as CCharacter).getUnitType() === UNIT_TYPE.TERRORIST) {
            randomDamage = false;
          }
        }
      }
      if (randomDamage) {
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
    damagePassengers(amount: number) {
      // In the original only the low 16 bits of the negated value are defined; every possible passenger's
      // adjustHitPoints reads only those.
      const delta = (-int16(amount)) | 0;
      for (let slot = 0; slot < 4; slot = (slot + 1) & 0xffff) {
        if (this.passengers[slot]) {
          (this.passengers[slot] as CCharacter).adjustHitPoints(delta, 0);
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
        // (The original re-reads the seat and the host for every step.)
        const host = this.getHostObject();
        (this.passengers[slot] as CCharacter).setHostObject(host);
        const rider = this.passengers[slot] as CCharacter;
        this.getHostObject().addOccupant(rider);
        const pos = this.getHostObject().getPosition();
        (this.passengers[slot] as CCharacter).setCellPosition(pos);
        this.passengers[slot] = 0;
      }
      return;                                 // the original returns a stale value here
    }

    // Original: sub_42f475 at 0x42f475..0x42f491
    // On UNIT_COMMAND.UNLOAD it unloads the passengers. sender is never read.
    handleNotification(eventCode: number, sender: CPlayer | 0) {
      if (int16(eventCode) === UNIT_COMMAND.UNLOAD) {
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
        if ((this.passengers[slot] as CCharacter).isUnderAttack() !== 0) {
          return 1;
        }
      }
      return super.isUnderAttack();
    }

    // Original: sub_42f540 at 0x42f540..0x42f6dd
    // (The original stores the offsets through pointers.)
    getDrawOffset(flag: number): { dx: number; dy: number } {
      let dx = 0;
      let dy = 0;
      // The divisors are never 0: getAppTicksPerSecond returns 3..10.
      const offX = idiv32(Math.imul(this.stepCountdown, 0x14), getAppTicksPerSecond(), 0x42f55f);
      const offY = idiv32((this.stepCountdown * 5 * 2) | 0, getAppTicksPerSecond(), 0x42f577);
      const stateIdx = (this.actionState - 1) | 0;
      if (!ugt(stateIdx, 3)) {
        const tgt = DRAW_OFFSET_JUMP_TABLE[stateIdx];
        switch (tgt) {
          case 0x42f595: {                    // actionState 4
            dx = (offX + -0xc) | 0;
            dy = offY;
            if (flag === 0 && offX > 0xa) {
              dx = (dx + -0x14) | 0;
              dy = (dy + -0xa) | 0;
            }
            return { dx, dy };
          }
          case 0x42f5c4: {                    // actionState 3
            dx = (offX + 0xb) | 0;
            dy = (-offY) | 0;
            if (flag === 0 && offX > 0xa) {
              dx = (dx + -0x14) | 0;
              dy = (dy + 0xa) | 0;
            }
            return { dx, dy };
          }
          case 0x42f5f5: {                    // actionState 2
            dx = (-((offX + 0xc) | 0)) | 0;
            dy = (-offY) | 0;
            if (flag === 0 && offX > 0xa) {
              dx = (dx + 0x14) | 0;
              dy = (dy + 0xa) | 0;
            }
            return { dx, dy };
          }
          case 0x42f625: {                    // actionState 1
            dx = (0xb - offX) | 0;
            dy = offY;
            if (flag === 0 && offX > 0xa) {
              dx = (dx + 0x14) | 0;
              dy = (dy + -0xa) | 0;
            }
            return { dx, dy };
          }
          default:
            throw new Error('sub_42f540: unexpected jump-table target 0x' + tgt.toString(16));
        }
      }
      // Not walking (actionState outside 1..4): the side of the block the car is on picks the offset.
      const block = this.hostObject.getParentBlock() as CCityBlock;
      // getBlockRect returns two packed words: xs = x0 | x1 << 16, ys = y0 | y1 << 16.
      const [rectXs, rectYs] = block.getBlockRect();
      // The block is always a CCityBlock. A null block crashes the original and throws here.
      const rightX = highInt16(rectXs);
      const toRight = rightX - int16(this.mobileCellPos);
      const toBottom = highInt16(rectYs) - highInt16(this.mobileCellPos);
      const width = rightX - int16(rectXs);
      let offsetRight;
      // (The original's else branch recomputes the same distances from the same values.)
      if (toRight > toBottom) {
        offsetRight = ((toRight + toBottom) | 0) >= width;
      } else {
        offsetRight = !(((toRight + toBottom) | 0) >= width + 1);
      }
      if (offsetRight) {
        dx = 0xb;
        dy = 0;
        return { dx, dy };
      }
      dx = -0xc;
      dy = 0;
      return { dx, dy };
    }

    // Original: sub_42fd30 at 0x42fd30..0x42fd42
    getTypeName() {
      return G.stringTable.getString(TEXT_GROUP.CADILLAC_NAME, 0);   // "Cadillac"
    }

    // Original: sub_42edf0 at 0x42edf0..0x42ee2c
    // Returns this.
    /** Constructor (CCadillac). */
    initCadillac(world: CWorld, host: CRoad, player: CPlayer): this {
      this.initCharacter(world, host, UNIT_TYPE.CADILLAC, player);
      setClass(this, CCadillac);
      for (let slot = 0; slot < 4; slot = (slot + 1) & 0xffff) {
        this.passengers[slot] = 0;
      }
      return this;
    }
}

