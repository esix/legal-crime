// The Cadillac: a car unit that carries up to four passengers of its owner (base CCharacter). Its only
// commands are UNIT_COMMAND.GO_TO (an order at a cell) and UNIT_COMMAND.UNLOAD. mobileCellPos is packed: low 16
// bits x, high 16 bits y.
// Original: vtable 0x48563c, size 0x10c.
// <imports>
import { G } from "../runtime/globals.ts";
import { int16 } from "../runtime/mem.ts";
import { clearGameHudButton, playGameSound } from "./app.ts";
import {
    ACTION_STATE, CCharacter, CHARACTER_EVENT, CObjectActionCommand, CUnitOrderCommand, ORDER_ACTION,
    carBlockSideOffset, carStepOffset, setClass
} from "./classes.ts";
import { isFightVisible } from "./character/combat.ts";
import { setUnitButton } from "./character/commands.ts";
import { getAppTicksPerSecond } from "./gameTime.ts";
import { HUD_PORTRAIT, UNIT_COMMAND } from "./hudIds.ts";
import { KIND, UNIT_TYPE } from "./ids.ts";
import { randomBelow } from "./random.ts";
import { scheduleAfter } from "./schedule.ts";
import { SOUND } from "./soundIds.ts";
import { TEXT_GROUP } from "./textGroups.ts";
import type { PackedPos } from "./world/pos.ts";
// </imports>
import type { CMapObject, CPlayer, CRoad, CTileSet, CWorld } from "./classes.ts";

// The number of passenger seats (passengers).
const CADILLAC_SEATS = 4;
// The damage each passenger takes when the car is destroyed (onDestroyed): CRASH_DAMAGE_MIN plus a random part below
// CRASH_DAMAGE_SPREAD, or TERRORIST_CRASH_DAMAGE when a UNIT_TYPE.TERRORIST destroyed it.
const CRASH_DAMAGE_MIN = 20;
const CRASH_DAMAGE_SPREAD = 80;
const TERRORIST_CRASH_DAMAGE = 1000;

/** The command buttons of a car: GO_TO and UNLOAD for the local player's car (drawInfoPanel and drawGroupPanel). */
function setCarButtons(car: CCadillac) {
    if (car.isOwnedByLocalPlayer()) {
        if (car.hasCommandButton(UNIT_COMMAND.GO_TO)) {
            setUnitButton(car, UNIT_COMMAND.GO_TO, 0, G.commandLabelGoTo);
        } else {
            clearGameHudButton(0);
        }
        if (int16(car.getPassengerCount()) !== 0) {
            setUnitButton(car, UNIT_COMMAND.UNLOAD, 1, G.commandLabelUnload);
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
    passengers: (CCharacter | 0)[] = new Array(4).fill(0);   // +0xfc ptr[4]
    // Original: sub_42edf0 at 0x42edf0
    /** Constructor (CCadillac). */
    initCadillac(world: CWorld, host: CRoad, player: CPlayer): this {
        this.initCharacter(world, host, UNIT_TYPE.CADILLAC, player);
        setClass(this, CCadillac);
        for (let slot = 0; slot < CADILLAC_SEATS; slot++) {
            this.passengers[slot] = 0;
        }
        return this;
    }

    // Original: sub_42ee30 at 0x42ee30
    /** Returns 1 if candidate has same owner, is not a car, and a seat is free. */
    canBoard(passenger: CCharacter): 0 | 1 {
        const passengerOwner = passenger.getOwner();
        const myOwner = this.getOwner();
        if (passengerOwner !== myOwner) {
            return 0;
        }
        if (passenger.getUnitType() === UNIT_TYPE.CADILLAC) {
            return 0;
        }
        for (let slot = 0; slot < CADILLAC_SEATS; slot++) {
            if (this.passengers[slot] === 0) {
                return 1;
            }
        }
        return 0;
    }

    // Original: sub_42ee90 at 0x42ee90
    /**
     * Detaches passenger from its host and seats it in the car.
     *
     * Returns 1 if the passenger was taken in.
     */
    boardPassenger(passenger: CCharacter): 0 | 1 {
        if (!this.canBoard(passenger)) {
            return 0;
        }
        for (let slot = 0; slot < CADILLAC_SEATS; slot++) {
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
    /**
     * Command panel plus portrait.
     *
     * shiftHeld is never read.
     */
    drawInfoPanel(surface: CTileSet, shiftHeld: number) {
        setCarButtons(this);
        const sprite = this.getPortraitSprite();
        surface.drawSprite(int16(sprite), HUD_PORTRAIT.X, HUD_PORTRAIT.Y, -1);
    }

    // Original: sub_42f003 at 0x42f003
    /**
     * Command panel without portrait.
     *
     * shiftHeld is never read.
     */
    drawGroupPanel(surface: CTileSet, shiftHeld: number) {
        setCarButtons(this);
        return;
    }

    // Original: sub_42f0e0 at 0x42f0e0
    /**
     * Command request; commandId is a 16-bit value.
     *
     * UNIT_COMMAND.UNLOAD queues a CObjectActionCommand.
     */
    issueHudCommand(commandId: number) {
        const cmd = int16(commandId);
        if (!this.canExecuteCommand(cmd)) {
            return;
        }
        // (A jump table for commands 0..9 in the original, where only UNLOAD has a case of its own.)
        if (cmd === UNIT_COMMAND.UNLOAD) {
            const command = new CObjectActionCommand().initObjectActionCommand(this.world, this, cmd);
            this.world.issueCommand(command);
        }
    }

    // Original: sub_42f138 at 0x42f138
    /** Command at a cell (cellPos packed x | y << 16). */
    issueHudCommandAtCell(commandId: number, cellPos: PackedPos) {
        const target = this.world.getStaticObjectAt(cellPos);
        if (!this.canExecuteCommand(commandId)) {
            return;
        }
        if (int16(commandId) !== UNIT_COMMAND.GO_TO) {
            return;
        }
        const command = new CUnitOrderCommand().initUnitOrderCommand(this.world, target, this, ORDER_ACTION.MOVE);
        this.world.issueCommand(command);
    }

    // Original: sub_42f1b0 at 0x42f1b0
    /** Returns the number of occupied passenger seats (0..4). */
    getPassengerCount() {
        let count = 0;
        for (let slot = 0; slot < CADILLAC_SEATS; slot++) {
            if (this.passengers[slot] !== 0) {
                count = count + 1;
            }
        }
        return count;
    }

    // Original: sub_42f1d3 at 0x42f1d3
    /**
     * Returns 1 when the car belongs to the local player, is alive and the command is GO_TO, or UNLOAD with
     * passengers aboard.
     */
    canExecuteCommand(commandId: number): 0 | 1 {
        if (!this.isOwnedByLocalPlayer()) {
            return 0;
        }
        if (!this.isAlive()) {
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
    /**
     * Returns 1 if the car shows a HUD button for commandId: GO_TO, or UNLOAD with passengers, for a living car of the
     * local player. Same logic as canExecuteCommand (separate code in the original).
     */
    hasCommandButton(commandId: number): 0 | 1 {
        if (!this.isOwnedByLocalPlayer()) {
            return 0;
        }
        if (!this.isAlive()) {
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
    /**
     * Wrecks the car: its death animation starts and the passengers are hurt and unloaded.
     *
     * killer is the attacker or 0. Plays Crash.wav if visible, schedules CHARACTER_EVENT.DEATH_ANIMATION, damages the
     * passengers and unloads them.
     */
    onDestroyed(killer: CMapObject | 0): void {
        const host = this.getHostObject();
        // killer is not null-checked here, as in the original
        if (isFightVisible(host, killer as CMapObject)) {
            playGameSound(SOUND.CRASH, 0);
        }
        scheduleAfter(this.world, this, CHARACTER_EVENT.DEATH_ANIMATION, 1);
        this.actionState = ACTION_STATE.DYING_FIRST;
        this.animFrame = 0;
        let randomDamage = true;                // false: killed by a UNIT_TYPE.TERRORIST, passengers take 1000
        if (killer && killer.getKind() === KIND.CHARACTER &&
            (killer as CCharacter).getUnitType() === UNIT_TYPE.TERRORIST) {
            randomDamage = false;
        }
        if (randomDamage) {
            const roll = randomBelow(CRASH_DAMAGE_SPREAD);
            this.damagePassengers((roll + CRASH_DAMAGE_MIN) | 0);
        } else {
            this.damagePassengers(TERRORIST_CRASH_DAMAGE);
        }
        this.unloadPassengers();
    }

    // Original: sub_42f370 at 0x42f370
    /**
     * Applies damage (adjustHitPoints with -amount) to every passenger aboard.
     *
     * amount is a 16-bit value.
     */
    damagePassengers(amount: number) {
        // In the original only the low 16 bits of the negated value are defined; every possible passenger's
        // adjustHitPoints reads only those.
        const delta = (-int16(amount)) | 0;
        for (let slot = 0; slot < CADILLAC_SEATS; slot++) {
            if (this.passengers[slot]) {
                (this.passengers[slot] as CCharacter).adjustHitPoints(delta, 0);
            }
        }
        return;
    }

    // Original: sub_42f3c2 at 0x42f3c2
    /**
     * Drops every live passenger at the car's host cell and clears seats.
     *
     * A passenger's host becomes the car's host: it joins that host's occupants and takes its position.
     */
    unloadPassengers() {
        for (let slot = 0; slot < CADILLAC_SEATS; slot++) {
            const passenger = this.passengers[slot];
            if (!passenger) continue;
            if (!passenger.isAlive()) continue;
            // (The original re-reads the seat and the host for every step.)
            const host = this.getHostObject();
            (this.passengers[slot] as CCharacter).setHostObject(host);
            const rider = this.passengers[slot] as CCharacter;
            this.getHostObject().addOccupant(rider);
            const pos = this.getHostObject().getPosition();
            (this.passengers[slot] as CCharacter).setCellPosition(pos);
            this.passengers[slot] = 0;
        }
        return;
    }

    // Original: sub_42f475 at 0x42f475
    /**
     * On UNIT_COMMAND.UNLOAD it unloads the passengers.
     *
     * sender is never read.
     */
    onObjectAction(commandId: number, sender: CPlayer | 0) {
        if (int16(commandId) === UNIT_COMMAND.UNLOAD) {
            this.unloadPassengers();
        }
        return;
    }

    // Original: sub_42f494 at 0x42f494
    /**
     * Animation tick.
     *
     * Neither argument is read. Decrements stepCountdown by 3 (clamped at 0); if the low word of getAnimationKind() is
     * an ANIMATION_KIND, animFrame is reset.
     */
    advanceAnimation(tileSet: CTileSet, force: number) {
        if (this.stepCountdown > 0) {
            this.stepCountdown = int16(this.stepCountdown - 3);
            if (this.stepCountdown < 0) {
                this.stepCountdown = 0;
            }
        }
        const animKind = this.getAnimationKind();
        const kindIdx = int16(animKind);
        // The original's jump table covers kinds 0..3 with one block: true for every ANIMATION_KIND.
        if (kindIdx >= 0 && kindIdx <= 3) {
            this.animFrame = 0;
        }
    }

    // Original: sub_42f4e0 at 0x42f4e0
    /** Returns 1 if any live passenger is in combat, otherwise the CCharacter result. */
    isInCombat(): 0 | 1 {
        for (let slot = 0; slot < CADILLAC_SEATS; slot++) {
            const passenger = this.passengers[slot];
            if (!passenger) continue;
            if (!passenger.isAlive()) continue;
            if ((this.passengers[slot] as CCharacter).isInCombat()) {
                return 1;
            }
        }
        return super.isInCombat();
    }

    // Original: sub_42f540 at 0x42f540
    /** (The original stores the offsets through pointers.) */
    getDrawOffset(fromOwnCell: number): { dx: number; dy: number } {
        // The divisors are never 0: getAppTicksPerSecond returns 3..10.
        const offX = (Math.imul(this.stepCountdown, 20) / getAppTicksPerSecond()) | 0;
        const offY = (Math.imul(this.stepCountdown, 10) / getAppTicksPerSecond()) | 0;
        // Walking states 1..4 (a jump table in the original): the car's facing is actionState - 1.
        const stepOffset = carStepOffset((this.actionState - 1) | 0, offX, offY, fromOwnCell);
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
}

