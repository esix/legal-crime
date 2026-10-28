// The Cadillac: a car unit that carries up to four passengers of its owner (base CCharacter). Its only
// commands are UNIT_COMMAND.GO_TO (an order at a cell) and UNIT_COMMAND.UNLOAD. mobileCellPos is packed: low 16 bits x, high 16 bits y.
// Original: vtable 0x48563c, size 0x10c.
// <imports>
import { G } from "../runtime/globals.ts";
import { idiv32, int16, setLo16 } from "../runtime/mem.ts";
import { clearGameHudButton, playGameSound, setGameHudButton } from "./app.ts";
import { ACTION_STATE, ANIMATION_KIND, CCharacter, CHARACTER_EVENT, CObjectActionCommand, CUnitOrderCommand, ORDER_ACTION, carBlockSideOffset, carStepOffset, setClass } from "./classes.ts";
import { COMMAND_BUTTON_SPRITES, COMMAND_HOTKEYS } from "./gameData.ts";
import { getAppTicksPerSecond } from "./gameTime.ts";
import { HUD_PORTRAIT, UNIT_COMMAND } from "./hudIds.ts";
import { KIND, UNIT_TYPE } from "./ids.ts";
import { randomBelow } from "./random.ts";
import { SOUND } from "./soundIds.ts";
import { TEXT_GROUP } from "./textGroups.ts";
// </imports>
import type { CMapObject, CPlayer, CRoad, CStaticObject, CTileSet, CWorld } from "./classes.ts";

// The damage each passenger takes when the car is destroyed (onDestroyed): CRASH_DAMAGE_MIN plus a random part below
// CRASH_DAMAGE_SPREAD, or TERRORIST_CRASH_DAMAGE when a UNIT_TYPE.TERRORIST destroyed it.
const CRASH_DAMAGE_MIN = 0x14;
const CRASH_DAMAGE_SPREAD = 0x50;
const TERRORIST_CRASH_DAMAGE = 0x3e8;

/** The command buttons of a car: GO_TO and UNLOAD for the local player's car (drawInfoPanel and drawGroupPanel). */
function setCarButtons(car: CCadillac) {
    if (car.world.getLocalPlayer() === car.owner) {
      if (car.hasCommandButton(UNIT_COMMAND.GO_TO) !== 0) {
        setGameHudButton(UNIT_COMMAND.GO_TO, 0, COMMAND_BUTTON_SPRITES[UNIT_COMMAND.GO_TO][car.unitType], G.commandLabelGoTo, COMMAND_HOTKEYS[UNIT_COMMAND.GO_TO]);
      } else {
        clearGameHudButton(0);
      }
      if (int16(car.getPassengerCount()) !== 0) {
        setGameHudButton(UNIT_COMMAND.UNLOAD, 1, COMMAND_BUTTON_SPRITES[UNIT_COMMAND.UNLOAD][car.unitType], G.commandLabelUnload, COMMAND_HOTKEYS[UNIT_COMMAND.UNLOAD]);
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
}

export class CCadillac extends CCharacter {
    declare passengers: (CCharacter | 0)[];
    // Original: sub_42ee30 at 0x42ee30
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

    // Original: sub_42ee90 at 0x42ee90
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

    // Original: sub_42ef07 at 0x42ef07
    // Command panel plus portrait. shiftHeld is never read. Returns the drawSprite result.
    drawInfoPanel(surface: CTileSet, shiftHeld: number) {
      setCarButtons(this);
      const sprite = this.getPortraitSprite();
      return surface.drawSprite(int16(sprite), HUD_PORTRAIT.X, HUD_PORTRAIT.Y, -1);
    }

    // Original: sub_42f003 at 0x42f003
    // Command panel without portrait. shiftHeld is never read.
    drawGroupPanel(surface: CTileSet, shiftHeld: number) {
      setCarButtons(this);
      return;                                 // the original returns a stale value here
    }

    // Original: sub_42f0e0 at 0x42f0e0
    // Command request; commandId is a 16-bit value. UNIT_COMMAND.UNLOAD queues a CObjectActionCommand.
    issueCommand(commandId: number) {
      const cmd = int16(commandId);
      const result = this.canExecuteCommand(cmd);
      if (result === 0) {
        return result;
      }
      // (A jump table for commands 0..9 in the original, where only UNLOAD has a case of its own.)
      if (cmd === UNIT_COMMAND.UNLOAD) {
        const command = new CObjectActionCommand().initObjectActionCommand(this.world, this, cmd);
        return this.world.issueCommand(command);
      }
      return result;
    }

    // Original: sub_42f138 at 0x42f138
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

    // Original: sub_42f1b0 at 0x42f1b0
    /** Returns the number of occupied passenger seats (0..4). */
    getPassengerCount() {
      let count = 0;
      let slot = 0;
      do {
        if (this.passengers[slot] !== 0) {
          count = setLo16(count, count + 1);   // a 16-bit increment; the upper half stays 0
        }
        slot = (slot + 1) & 0xffff;
      } while (slot < 4);
      return count;
    }

    // Original: sub_42f1d3 at 0x42f1d3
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

    // Original: sub_42f220 at 0x42f220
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

    // Original: sub_42f270 at 0x42f270
    // killer is the attacker or 0. Plays Crash.wav if visible, schedules CHARACTER_EVENT.DEATH_ANIMATION, damages the passengers
    // and unloads them.
    onDestroyed(killer: CMapObject | 0): void {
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
        const roll = randomBelow(CRASH_DAMAGE_SPREAD);
        this.damagePassengers((roll + CRASH_DAMAGE_MIN) | 0);
      } else {
        this.damagePassengers(TERRORIST_CRASH_DAMAGE);
      }
      // Divergence: unloadPassengers returns nothing, so the original returns a stale value here (with no passengers,
      // a vtable pointer); the port returns undefined. No caller uses it.
      return this.unloadPassengers();
    }

    // Original: sub_42f370 at 0x42f370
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

    // Original: sub_42f3c2 at 0x42f3c2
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

    // Original: sub_42f475 at 0x42f475
    // On UNIT_COMMAND.UNLOAD it unloads the passengers. sender is never read.
    handleNotification(eventCode: number, sender: CPlayer | 0) {
      if (int16(eventCode) === UNIT_COMMAND.UNLOAD) {
        this.unloadPassengers();
      }
      return;                                 // the original returns a stale value here
    }

    // Original: sub_42f494 at 0x42f494
    // Neither argument is read. Decrements stepCountdown by 3 (clamped at 0), then returns getAnimationKind();
    // if its low word is an ANIMATION_KIND, animFrame is reset first.
    advanceAnimation(tileSet: CTileSet, force: number) {
      if (this.stepCountdown > 0) {
        this.stepCountdown = int16(this.stepCountdown + -3);
        if (this.stepCountdown < 0) {
          this.stepCountdown = 0;
        }
      }
      const animKind = this.getAnimationKind();
      const kindIdx = int16(animKind);
      // (A jump table for kinds 0..3 in the original, all four entries the same block.)
      if (kindIdx >= ANIMATION_KIND.WALKING && kindIdx <= ANIMATION_KIND.DYING) {   // every ANIMATION_KIND
        this.animFrame = 0;
      }
      return animKind;
    }

    // Original: sub_42f4e0 at 0x42f4e0
    // Returns 1 if any live passenger is under attack, otherwise the CCharacter result.
    isInCombat() {
      for (let slot = 0; slot < 4; slot = (slot + 1) & 0xffff) {
        const passenger = this.passengers[slot];
        if (!passenger) continue;
        if (passenger.isAlive() === 0) continue;
        if ((this.passengers[slot] as CCharacter).isInCombat() !== 0) {
          return 1;
        }
      }
      return super.isInCombat();
    }

    // Original: sub_42f540 at 0x42f540
    // (The original stores the offsets through pointers.)
    getDrawOffset(flag: number): { dx: number; dy: number } {
      // The divisors are never 0: getAppTicksPerSecond returns 3..10.
      const offX = idiv32(Math.imul(this.stepCountdown, 0x14), getAppTicksPerSecond(), 0x42f55f);
      const offY = idiv32((this.stepCountdown * 5 * 2) | 0, getAppTicksPerSecond(), 0x42f577);
      // Walking states 1..4 (a jump table in the original): the car's facing is actionState - 1.
      const stepOffset = carStepOffset((this.actionState - 1) | 0, offX, offY, flag);
      if (stepOffset !== null) {
        return stepOffset;
      }
      // Not walking (actionState outside 1..4).
      return carBlockSideOffset(this);
    }

    // Original: sub_42fd30 at 0x42fd30
    getTypeName() {
      return G.stringTable.getString(TEXT_GROUP.CADILLAC_NAME, 0);   // "Cadillac"
    }

    // Original: sub_42edf0 at 0x42edf0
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

