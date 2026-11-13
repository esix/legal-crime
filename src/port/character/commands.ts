// CCharacter's HUD commands: the command buttons of the info and group panels, which commands a unit can take,
// issuing a command at once or at a target cell, the commands sent to the unit (onObjectAction) and the unit's
// voices. CCharacter forwards its methods here; the HUD command flow is described in the hudIds.ts header.
// <imports>
import { G } from "../../runtime/globals.ts";
import { int16 } from "../../runtime/mem.ts";
import { clearGameHudButton, playGameSound, postGameMessage, setGameHudButton } from "../app.ts";
import {
    ACTION_STATE, CBoardCarCommand, CExtortCommand, CMobileObject, CObjectActionCommand, CPatrolCommand,
    CPoliceArrestCommand, CStealCommand, CUnitOrderCommand, FACTORY_EVENT, ORDER_ACTION, SOUND_EVENT, disguiseEndTime,
    forType
} from "../classes.ts";
import { format } from "../crt.ts";
import { COMMAND_BUTTON_SPRITES, COMMAND_HOTKEYS } from "../gameData.ts";
import { readTickCount } from "../gameTime.ts";
import { HUD_PORTRAIT, HUD_SPRITE, UNIT_COMMAND } from "../hudIds.ts";
import { BUSINESS_CATEGORY, FAVOUR, KIND, MESSAGE_KIND, STRUCTURE_KIND, UNIT_TYPE } from "../ids.ts";
import { SOUND } from "../soundIds.ts";
import { TEXT_GROUP } from "../textGroups.ts";
import type { PackedPos } from "../world/pos.ts";
// </imports>
import type {
    CBusinessBuilding, CCharacter, CLocalPlayer, CMapObject, CPlayer, CStaticObject, CTileSet, TypeTable
} from "../classes.ts";
import type { CText } from "../../runtime/mem.ts";

// What a rival pays to buy an informant (UNIT_COMMAND.PAY_SNITCH).
const SNITCH_PRICE = 200000;
// Milliseconds after an order voice within which the next order plays the "hurry" voice (QUICK_ORDER_SOUNDS).
const QUICK_ORDER_WINDOW_MS = 1000;
// playEventSound SOUND_EVENT.SELECTED: selecting one of the local player's units (0x42d1a7..0x42d23a; type 0 is the
// default).
const OWN_SELECT_SOUNDS: TypeTable = {
    byType: [
        SOUND.THUG_CLICK, SOUND.PISTOL_CLICK, SOUND.THOMPSON_CLICK, SOUND.BOMBMAN_CLICK, SOUND.SNIPER_CLICK,
        SOUND.CAR_CLICK, SOUND.THUG_CLICK, SOUND.THUG_CLICK, SOUND.SHOTGUN_CLICK, SOUND.HITMAN_CLICK, SOUND.THUG_CLICK,
        SOUND.THIEF_CLICK, SOUND.GODFATHER_CLICK,
    ],
    other: SOUND.THUG_CLICK,
};
// playEventSound SOUND_EVENT.SELECTED: selecting another player's unit (0x42cf5c..0x42cfdf). The hit man uses the bomb
// man's sound, as in the original.
const OTHER_SELECT_SOUNDS: TypeTable = {
    byType: [
        SOUND.THUG_CLICK_ENEMY, SOUND.PISTOL_CLICK_ENEMY, SOUND.THOMPSON_CLICK_ENEMY, SOUND.BOMBMAN_CLICK_ENEMY,
        SOUND.SNIPER_CLICK_ENEMY, SOUND.THUG_CLICK_ENEMY, SOUND.THUG_CLICK_ENEMY, SOUND.THUG_CLICK_ENEMY,
        SOUND.SHOTGUN_CLICK_ENEMY, SOUND.BOMBMAN_CLICK_ENEMY, SOUND.THUG_CLICK_ENEMY, SOUND.THIEF_CLICK_ENEMY,
        SOUND.GODFATHER_CLICK_ENEMY,
    ],
    other: SOUND.THUG_CLICK_ENEMY,
};
// playEventSound SOUND_EVENT.ORDER_ACK within QUICK_ORDER_WINDOW_MS of the last order voice (0x42d022..0x42d0a8; the
// table ends at type 11).
const QUICK_ORDER_SOUNDS: TypeTable = {
    byType: [
        SOUND.THUG_ORDER_HURRY, SOUND.PISTOL_ORDER_HURRY, SOUND.THOMPSON_ORDER_HURRY, SOUND.BOMBMAN_ORDER_HURRY,
        SOUND.SNIPER_ORDER_HURRY, SOUND.THUG_ORDER_HURRY, SOUND.THUG_ORDER_HURRY, SOUND.THUG_ORDER_HURRY,
        SOUND.SHOTGUN_ORDER_HURRY, SOUND.HITMAN_ORDER_HURRY, SOUND.THUG_ORDER_HURRY, SOUND.THIEF_ORDER_HURRY,
    ],
    other: SOUND.THUG_ORDER_HURRY,
};
// playEventSound SOUND_EVENT.ORDER_ACK otherwise (0x42d0d2..0x42d162).
const ORDER_SOUNDS: TypeTable = {
    byType: [
        SOUND.THUG_ORDER, SOUND.PISTOL_ORDER, SOUND.THOMPSON_ORDER, SOUND.BOMBMAN_ORDER, SOUND.SNIPER_ORDER,
        SOUND.CAR_GO, SOUND.THUG_ORDER, SOUND.THUG_ORDER, SOUND.SHOTGUN_ORDER, SOUND.HITMAN_ORDER, SOUND.THUG_ORDER,
        SOUND.THIEF_ORDER, SOUND.GODFATHER_ORDER,
    ],
    other: SOUND.THUG_ORDER,
};
/**
 * Puts command's button in a large HUD slot, with the sprite of the unit's type (also the car's buttons, CCadillac).
 */
export function setUnitButton(character: CCharacter, command: number, slot: number, label: CText | 0) {
    setGameHudButton(command, slot, COMMAND_BUTTON_SPRITES[command][character.unitType], label, COMMAND_HOTKEYS[command]);
}
/**
 * The slot's button if the unit has shownIf's button (Shift can make the button a different command), else no button.
 */
function setSlotIfShown(character: CCharacter, slot: number, shownIf: number, command: number, label: CText | 0) {
    if (character.hasCommandButton(shownIf)) {
        setUnitButton(character, command, slot, label);
    } else {
        clearGameHudButton(slot);
    }
}
/** The command buttons of the local player's own unit (drawInfoPanel and drawGroupPanel draw the same ones). */
function setOwnUnitButtons(character: CCharacter, shiftHeld: number) {
    const force = shiftHeld !== 0;
    setSlotIfShown(character, 0, UNIT_COMMAND.GO_TO, force ? UNIT_COMMAND.FORCE_GO_TO : UNIT_COMMAND.GO_TO, force ? G.commandLabelForceGoTo : G.commandLabelGoTo);
    setSlotIfShown(character, 1, UNIT_COMMAND.ATTACK, force ? UNIT_COMMAND.FORCE_ATTACK : UNIT_COMMAND.ATTACK, force ? G.commandLabelForceAttack : G.commandLabelAttack);
    setSlotIfShown(character, 2, UNIT_COMMAND.EXTORT, UNIT_COMMAND.EXTORT, G.commandLabelExtort);
    // hasCommandButton returns 0 for STAND_GROUND, so this always clears button 3.
    setSlotIfShown(character, 3, UNIT_COMMAND.STAND_GROUND, UNIT_COMMAND.STAND_GROUND, G.commandLabelStandGround);
    setSlotIfShown(character, 4, UNIT_COMMAND.DISGUISE, UNIT_COMMAND.DISGUISE, G.commandLabelDisguise);
    setSlotIfShown(character, 5, UNIT_COMMAND.PATROL, UNIT_COMMAND.PATROL, G.commandLabelPatrol);
}
/**
 * Returns 1 if the local player has the favours for this unit type's arrest: UNIT_COMMAND.ASK_COPS_TO_ARREST on a rival
 * unit.
 *
 * Split from: canExecuteCommand (sub_42caf0) and hasCommandButton (sub_42cce5), which each have a copy.
 */
function canAskCopsToArrest(character: CCharacter): 0 | 1 {
    let type = character.unitType;
    if ((type === UNIT_TYPE.THUG || type === UNIT_TYPE.PISTOL_MAN) &&
        (character.world.getLocalPlayer() as CLocalPlayer).hasFavoursFor(FAVOUR.ARREST_LOW)) return 1;
    type = character.unitType;
    if ((type === UNIT_TYPE.SHOTGUN_MAN || type === UNIT_TYPE.TERRORIST || type === UNIT_TYPE.THOMPSON_MAN) &&
        (character.world.getLocalPlayer() as CLocalPlayer).hasFavoursFor(FAVOUR.ARREST_MID)) return 1;
    if (!(character.world.getLocalPlayer() as CLocalPlayer).hasFavoursFor(FAVOUR.ARREST_HIGH)) return 0;
    return 1;
}
/**
 * Returns 1 if the owner has the favour and no disguise runs: UNIT_COMMAND.DISGUISE.
 *
 * Split from: canExecuteCommand (sub_42caf0) and hasCommandButton (sub_42cce5), which each have a copy.
 */
function canStartDisguise(character: CCharacter): 0 | 1 {
    if (!(character.owner as CPlayer).hasFavoursFor(FAVOUR.DISGUISE)) return 0;
    // the previous disguise has run out
    const now = character.world.getGameTimeValue();
    const disguiseEnd = disguiseEndTime(character);
    if ((now | 0) > disguiseEnd) return 1;
    return 0;
}

// Original: sub_42c0c0 at 0x42c0c0..0x42c16f
/**
 * Command request; commandId is a 16-bit value.
 *
 * (The original switches on a jump table for commands 0..12.)
 */
export function issueHudCommand(character: CCharacter, commandId: number) {
    const cmd = int16(commandId);
    if (!character.canExecuteCommand(cmd)) {
        return;
    }
    // These commands act on the unit itself; the others are given on a cell (issueHudCommandAtCell).
    switch (cmd) {
        case UNIT_COMMAND.STAND_GROUND:
        case UNIT_COMMAND.DISGUISE:
        case UNIT_COMMAND.ASK_COPS_TO_ARREST:
        case UNIT_COMMAND.PAY_SNITCH: {
            const command = new CObjectActionCommand().initObjectActionCommand(character.world, character, cmd);
            character.world.issueCommand(command);
            return;
        }
        default:
            return;
    }
}

// Original: sub_42c172 at 0x42c172
/**
 * Returns 1 if the cell holds an HQ or business, or a unit, of another owner (an ally's and an ownerless one count
 * too).
 *
 * pos is a packed cell position. The building test uses STRUCTURE_KIND; of the units only the cell's first occupant
 * is tested, and only if it is a KIND.CHARACTER.
 */
export function isEnemyAt(character: CCharacter, pos: PackedPos): 0 | 1 {
    const cellObj = character.world.getStaticObjectAt(pos);
    let check = false;
    if (cellObj.getStructureKind() === STRUCTURE_KIND.BUSINESS) {
        check = true;
    } else if (cellObj.getStructureKind() === STRUCTURE_KIND.HQ) {
        check = true;
    }
    if (check && cellObj.getOwner() !== character.owner) {
        return 1;
    }
    const occupant = cellObj.getFirstOccupant();
    if (occupant === 0) {
        return 0;
    }
    if (occupant.getKind() !== KIND.CHARACTER) {
        return 0;
    }
    if (occupant.getOwner() === character.owner) {
        return 0;
    }
    return 1;
}

// Original: sub_42c1f6 at 0x42c1f6..0x42c501
/**
 * Command on a target cell (commandId 16-bit, cellPos packed).
 *
 * The target is the cell's first occupant, or the cell object itself. GO_TO, which picks one of four commands, is
 * issued by issueGoToCommand.
 */
export function issueHudCommandAtCell(character: CCharacter, commandId: number, cellPos: PackedPos) {
    const cellObj = character.world.getStaticObjectAt(cellPos);
    const occupant = cellObj.getFirstOccupant();
    let targetObj;
    if (occupant === 0) {
        targetObj = cellObj;
    } else {
        targetObj = occupant;
    }
    if (!character.canExecuteCommand(commandId)) {
        return;
    }
    const cmd = int16(commandId);
    // (The original switches on a jump table for commands 0..8.)
    switch (cmd) {
        case UNIT_COMMAND.GO_TO: {
            issueGoToCommand(character, targetObj, cellObj);
            return;
        }
        case UNIT_COMMAND.ATTACK: {
            let command;
            if (character.unitType !== UNIT_TYPE.TERRORIST) {
                command = new CUnitOrderCommand().initUnitOrderCommand(character.world, targetObj, character, ORDER_ACTION.ATTACK);
            } else {
                command = new CUnitOrderCommand().initUnitOrderCommand(character.world, targetObj, character, ORDER_ACTION.ATTACK_TARGET);
            }
            character.world.issueCommand(command);
            return;
        }
        case UNIT_COMMAND.FORCE_GO_TO: {
            const command = new CUnitOrderCommand().initUnitOrderCommand(character.world, targetObj, character, ORDER_ACTION.MOVE);
            character.world.issueCommand(command);
            return;
        }
        case UNIT_COMMAND.FORCE_ATTACK: {
            const command = new CUnitOrderCommand().initUnitOrderCommand(character.world, targetObj, character, ORDER_ACTION.ATTACK_TARGET);
            character.world.issueCommand(command);
            return;
        }
        case UNIT_COMMAND.FRENZY: {                  // no button is filled with it; see UNIT_COMMAND.FRENZY
            const command = new CUnitOrderCommand().initUnitOrderCommand(character.world, targetObj, character, ORDER_ACTION.FRENZY);
            character.world.issueCommand(command);
            return;
        }
        case UNIT_COMMAND.EXTORT: {
            // the original passes the cell object without a kind test
            const command = new CExtortCommand().initExtortCommand(character.world,
                cellObj as CBusinessBuilding, character);
            character.world.issueCommand(command);
            return;
        }
        case UNIT_COMMAND.PATROL: {
            let command = new CPatrolCommand();
            const host = character.getHostObject();
            command = command.initPatrolCommand(character.world, character, host, cellObj);
            character.world.issueCommand(command);
            return;
        }
        default:                              // STAND_GROUND, EMPTY and the ids outside 0..8
            return;
    }
}

/**
 * Issues a UNIT_COMMAND.GO_TO at a cell: boards a Cadillac target (a unit that is not a Cadillac), steals (a thief),
 * extorts a business the unit's owner does not own (when the unit has an owner with its racket economy enabled), or
 * else moves there (ORDER_ACTION.MOVE_ENGAGE, a terrorist ORDER_ACTION.MOVE).
 *
 * Split from: issueHudCommandAtCell (sub_42c1f6), its UNIT_COMMAND.GO_TO case.
 */
function issueGoToCommand(character: CCharacter, targetObj: CStaticObject | CMobileObject, cellObj: CStaticObject) {
    let boardCar = false;
    if (targetObj.getKind() === KIND.CHARACTER && (targetObj as CCharacter).getUnitType() === UNIT_TYPE.CADILLAC &&
        character.getUnitType() !== UNIT_TYPE.CADILLAC) {
        boardCar = true;
    }
    if (boardCar) {
        const command = new CBoardCarCommand().initBoardCarCommand(character.world, targetObj, character, ORDER_ACTION.MOVE_ENGAGE);
        character.world.issueCommand(command);
        return;
    }
    if (character.getUnitType() === UNIT_TYPE.THIEF) {
        const command = new CStealCommand().initStealCommand(character.world, targetObj, character, 0);
        character.world.issueCommand(command);
        return;
    }
    if (cellObj.getKind() === KIND.BUSINESS) {
        const cellOwner = cellObj.getOwner();
        const myOwner = character.owner;
        if (cellOwner !== myOwner && myOwner !== 0 && myOwner.isRacketEconomyEnabled() !== 0) {
            const command = new CExtortCommand().initExtortCommand(character.world,
                cellObj as CBusinessBuilding, character);
            character.world.issueCommand(command);
            return;
        }
    }
    let orderCommand;
    if (character.unitType !== UNIT_TYPE.TERRORIST) {
        orderCommand = new CUnitOrderCommand().initUnitOrderCommand(character.world, targetObj, character, ORDER_ACTION.MOVE_ENGAGE);
    } else {
        orderCommand = new CUnitOrderCommand().initUnitOrderCommand(character.world, targetObj, character, ORDER_ACTION.MOVE);
    }
    character.world.issueCommand(orderCommand);
}

// Original: sub_42c503 at 0x42c503
/**
 * Actions (16-bit UNIT_COMMAND ids): STAND_GROUND cancels the current command, DISGUISE starts a disguise
 * (costs favours), ASK_COPS_TO_ARREST has the police arrest the unit (sender spends favours), PAY_SNITCH lets
 * sender buy the unit for SNITCH_PRICE.
 *
 * Original quirk: the third arrest tier only tests hasFavoursFor(FAVOUR.ARREST_HIGH) and never
 * spends it, so an arrest that falls through to it (any unit type whose own tier was not paid, e.g. a thug or
 * pistol man whose sender lacks ARREST_LOW) is free.
 */
export function onObjectAction(character: CCharacter, commandId: number, sender: CPlayer | 0) {
    const code = commandId & 0xffff;
    if (code === UNIT_COMMAND.STAND_GROUND) {
        const command = character.currentCommand;
        if (command !== 0) {
            command.cancelCommand();
        }
        character.unusedB4 = 0;
        return;
    }
    if (code === UNIT_COMMAND.DISGUISE) {
        const owner = character.owner;
        if (!owner) return;
        if (!owner.spendFavoursFor(FAVOUR.DISGUISE)) return;
        const now = character.world.getGameTimeValue();
        character.disguiseStartTime = now | 0;
        return;
    }
    if (code === UNIT_COMMAND.ASK_COPS_TO_ARREST) {
        if (!sender) {
            return;
        }
        let favoursSpent = false;
        let typeId = character.unitType;
        if ((typeId === UNIT_TYPE.THUG || typeId === UNIT_TYPE.PISTOL_MAN) &&
            sender.spendFavoursFor(FAVOUR.ARREST_LOW)) {
            favoursSpent = true;
        }
        if (!favoursSpent) {
            typeId = character.unitType;
            if ((typeId === UNIT_TYPE.SHOTGUN_MAN || typeId === UNIT_TYPE.TERRORIST ||
                typeId === UNIT_TYPE.THOMPSON_MAN) &&
                sender.spendFavoursFor(FAVOUR.ARREST_MID)) {
                favoursSpent = true;
            }
        }
        // only tested, never spent (see above)
        if (!favoursSpent && !sender.hasFavoursFor(FAVOUR.ARREST_HIGH)) return;
        const arrestCommand = new CPoliceArrestCommand().initPoliceArrestCommand(character.world, character, 1);
        const now = character.world.getGameTimeValue();
        character.world.scheduleEvent(arrestCommand, FACTORY_EVENT.EXECUTE, now);
        return;
    }
    if (code !== UNIT_COMMAND.PAY_SNITCH) {
        return;
    }
    if (!sender) {
        return;
    }
    if (!sender.canAfford(SNITCH_PRICE)) return;
    if (character.owner === sender) return;
    let showMessage = false;
    if (character.world.getLocalPlayer() === sender) {
        showMessage = true;
    } else {
        const owner = character.getOwner();
        const localPlayer = character.world.getLocalPlayer();
        if (owner === localPlayer) showMessage = true;
    }
    if (showMessage) {
        const name = character.getTypeName();
        const fmt = G.stringTable.getString(TEXT_GROUP.CHARACTER, 0x13);   // "%s switches sides."
        const message = format(fmt, name);
        const pos = character.getPosition();
        postGameMessage(MESSAGE_KIND.INFO, pos, message);
    }
    character.setOwner(sender);
    sender.spendMoney(SNITCH_PRICE);
}

// Original: sub_42c760 at 0x42c760
/**
 * Default order on a clicked object (a unit or a building): attack an enemy, extort a rival's business, or go there;
 * modifier selects the alternative commands (FORCE_ATTACK / FORCE_GO_TO).
 *
 * A car (CCadillac) inherits this function, but its issueHudCommandAtCell takes only GO_TO (and its
 * canExecuteCommand only GO_TO and UNLOAD). So with a car selected, a right-click does nothing when it resolves to
 * ATTACK or EXTORT: on another owner's or an unowned business, and on a cell for which isEnemyAt is 1, that is
 * whose HQ or business is not the car owner's, or else whose first occupant is a KIND.CHARACTER (a unit or a car)
 * of another owner or none (allied ones included: only the owner is compared). A first occupant of another kind,
 * such as a police car, does not count, so that click resolves to GO_TO and the car drives there. With shift held
 * the order is FORCE_GO_TO or FORCE_ATTACK, which the car refuses.
 */
export function issueOrderOnTarget(character: CCharacter, target: CMapObject, modifier: number) {
    if (character.getUnitType() === UNIT_TYPE.THIEF) {
        const pos = target.getPosition();
        character.issueHudCommandAtCell(UNIT_COMMAND.GO_TO, pos);
        return;
    }
    let isMoveOrAttack = true;              // false: extort (UNIT_COMMAND.EXTORT)
    if (target.getKind() === KIND.BUSINESS && target.getOwner() !== character.owner &&
        (target as CBusinessBuilding).getBusinessCategory() !== BUSINESS_CATEGORY.FORTIFICATION) {   // KIND.BUSINESS is a CBusinessBuilding
        const player = character.owner;
        if (!player) {
            isMoveOrAttack = false;
        } else if (player.isRacketEconomyEnabled() !== 0) {
            isMoveOrAttack = false;
        }
    }
    if (isMoveOrAttack) {
        if (character.isEnemyAt(target.getPosition())) {
            if (modifier !== 0) {
                character.issueHudCommandAtCell(UNIT_COMMAND.FORCE_ATTACK, target.getPosition());
                return;
            }
            character.issueHudCommandAtCell(UNIT_COMMAND.ATTACK, target.getPosition());
            return;
        }
        if (modifier !== 0) {
            character.issueHudCommandAtCell(UNIT_COMMAND.FORCE_GO_TO, target.getPosition());
            return;
        }
        character.issueHudCommandAtCell(UNIT_COMMAND.GO_TO, target.getPosition());
        return;
    }
    character.issueHudCommandAtCell(UNIT_COMMAND.EXTORT, target.getPosition());
}

/**
 * Returns 1 if the unit can take a command at all: not a collector, alive, and its host is neither a KIND.CHARACTER (a
 * car) nor a KIND.COP (a police car).
 *
 * Split from: canExecuteCommand (sub_42caf0) and hasCommandButton (sub_42cce5), which each have a copy of this shared
 * start.
 */
function isCommandableUnit(character: CCharacter): 0 | 1 {
    if (character.unitType === UNIT_TYPE.COLLECTOR) return 0;
    if (!character.isAlive()) return 0;
    if (character.getHostObject().getKind() === KIND.CHARACTER) return 0;
    if (character.getHostObject().getKind() === KIND.COP) return 0;
    return 1;
}

/**
 * Returns true if the unit cannot fight and the command is ATTACK, EXTORT or PATROL, which such a unit refuses:
 * getMaxDamage against the unit itself is its damage against a person, so 0 means a unit that cannot fight.
 *
 * Split from: canExecuteCommand (sub_42caf0) and hasCommandButton (sub_42cce5), which each have a copy of this shared
 * test.
 */
function refusedAsNonFighter(character: CCharacter, cmd: number) {
    if (character.getMaxDamage(character) === 0 &&
        (cmd === UNIT_COMMAND.ATTACK || cmd === UNIT_COMMAND.EXTORT || cmd === UNIT_COMMAND.PATROL)) return true;
    return false;
}

// Original: sub_42caf0 at 0x42caf0
/**
 * Returns 1 if the given command id may be executed by this unit now: the UI check for issuing it (hudIds.ts header).
 * Beyond hasCommandButton it allows STAND_GROUND, FRENZY, FORCE_GO_TO and FORCE_ATTACK and skips the extort gate. A
 * new id goes in both functions.
 */
export function canExecuteCommand(character: CCharacter, commandId: number): 0 | 1 {
    const cmd = int16(commandId);
    if (!isCommandableUnit(character)) return 0;
    if (character.isOwnedByLocalPlayer()) {
        if (refusedAsNonFighter(character, cmd)) return 0;
        if (cmd === UNIT_COMMAND.GO_TO || cmd === UNIT_COMMAND.ATTACK || cmd === UNIT_COMMAND.FORCE_GO_TO ||
            cmd === UNIT_COMMAND.STAND_GROUND || cmd === UNIT_COMMAND.FORCE_ATTACK || cmd === UNIT_COMMAND.FRENZY ||
            cmd === UNIT_COMMAND.EXTORT || cmd === UNIT_COMMAND.PATROL) {
            return 1;
        }
        if (cmd !== UNIT_COMMAND.DISGUISE) return 0;
        return canStartDisguise(character);
    }
    if (cmd === UNIT_COMMAND.ASK_COPS_TO_ARREST) {
        return canAskCopsToArrest(character);
    }
    if (cmd !== UNIT_COMMAND.PAY_SNITCH) return 0;
    if (!character.isInformant()) return 0;
    return 1;
}

// Original: sub_42cce5 at 0x42cce5
/**
 * Returns 1 if the command panel shows the button for this command id. Beyond canExecuteCommand it adds the extort
 * gate (isRacketEconomyEnabled) and refuses STAND_GROUND, FRENZY, FORCE_GO_TO and FORCE_ATTACK. A new id goes in both
 * functions.
 */
export function hasCommandButton(character: CCharacter, commandId: number): 0 | 1 {
    const cmd = int16(commandId);
    if (!isCommandableUnit(character)) return 0;
    if (character.isOwnedByLocalPlayer()) {
        if (refusedAsNonFighter(character, cmd)) return 0;
        if (cmd === UNIT_COMMAND.EXTORT && (character.owner as CPlayer).isRacketEconomyEnabled() === 0) return 0;
        if (cmd === UNIT_COMMAND.GO_TO || cmd === UNIT_COMMAND.ATTACK || cmd === UNIT_COMMAND.EXTORT ||
            cmd === UNIT_COMMAND.PATROL) return 1;
        if (cmd !== UNIT_COMMAND.DISGUISE) return 0;
        return canStartDisguise(character);
    }
    if (cmd === UNIT_COMMAND.ASK_COPS_TO_ARREST) {
        return canAskCopsToArrest(character);
    }
    if (cmd !== UNIT_COMMAND.PAY_SNITCH) return 0;
    if (!character.isInformant()) return 0;
    return 1;
}

// Original: sub_42cef8 at 0x42cef8..0x42d24d
/**
 * Selection / order acknowledgement voice for the 16-bit SOUND_EVENTs; other events go to the base class.
 *
 * (The per-type sounds are four jump-table switches in the original: the *_SOUNDS tables.)
 */
export function playEventSound(character: CCharacter, eventId: number) {
    const evt = int16(eventId);
    if (evt === SOUND_EVENT.SELECTED) {
        if (character.isOwnedByLocalPlayer() && character.unitType !== UNIT_TYPE.COLLECTOR && character.isAlive()) {
            playGameSound(forType(OWN_SELECT_SOUNDS, character.unitType), 0);
            return;
        }
        const type = character.unitType;
        if (type === UNIT_TYPE.COLLECTOR) return;
        playGameSound(forType(OTHER_SELECT_SOUNDS, type), 0);
        return;
    }
    if (evt === SOUND_EVENT.ORDER_ACK) {
        const t = readTickCount();
        if ((t | 0) < ((character.lastVoiceTick + QUICK_ORDER_WINDOW_MS) | 0)) {
            playGameSound(forType(QUICK_ORDER_SOUNDS, character.unitType), 0);
        } else {
            playGameSound(forType(ORDER_SOUNDS, character.unitType), 0);
        }
        const tick = readTickCount();
        character.lastVoiceTick = tick | 0;
        return;
    }
    CMobileObject.prototype.playEventSound.call(character, eventId);
}

// Original: sub_42d2c1 at 0x42d2c1..0x42d5e3
/**
 * Command panel plus portrait (a dying unit shows its death sprite).
 *
 * shiftHeld selects the alternate buttons.
 */
export function drawInfoPanel(character: CCharacter, surface: CTileSet, shiftHeld: number) {
    // Button sprites come from COMMAND_BUTTON_SPRITES[command][unit type].
    if (character.isOwnedByLocalPlayer()) {
        setOwnUnitButtons(character, shiftHeld);
    } else {
        if (character.hasCommandButton(UNIT_COMMAND.ASK_COPS_TO_ARREST)) {
            setGameHudButton(UNIT_COMMAND.ASK_COPS_TO_ARREST, 0, HUD_SPRITE.POLICE, G.commandLabelAskCopsToArrest, COMMAND_HOTKEYS[UNIT_COMMAND.FORCE_GO_TO]);
        } else {
            clearGameHudButton(0);
        }
        if (character.hasCommandButton(UNIT_COMMAND.PAY_SNITCH)) {
            // DISGUISE's sprite and FORCE_GO_TO's hotkey: the original's choice.
            setGameHudButton(UNIT_COMMAND.PAY_SNITCH, 1, COMMAND_BUTTON_SPRITES[UNIT_COMMAND.DISGUISE][character.unitType], G.commandLabelPaySnitch, COMMAND_HOTKEYS[UNIT_COMMAND.FORCE_GO_TO]);
        } else {
            clearGameHudButton(1);
        }
        clearGameHudButton(2);
        clearGameHudButton(3);
        clearGameHudButton(4);
        clearGameHudButton(5);
    }
    const state = character.actionState;
    if (state >= ACTION_STATE.DYING_FIRST && state <= ACTION_STATE.GONE) {
        const sprite = character.getSpriteId();
        surface.drawSprite(int16(sprite), HUD_PORTRAIT.X, HUD_PORTRAIT.Y, 0);
        return;
    }
    const portrait = character.getPortraitSprite();
    surface.drawSprite(int16(portrait), HUD_PORTRAIT.X, HUD_PORTRAIT.Y, -1);
}

// Original: sub_42d5e8 at 0x42d5e8..0x42d886
/**
 * Command panel without portrait.
 *
 * shiftHeld selects the alternate buttons.
 */
export function drawGroupPanel(character: CCharacter, surface: CTileSet, shiftHeld: number) {
    // Button sprites come from COMMAND_BUTTON_SPRITES[command][unit type].
    if (character.isOwnedByLocalPlayer()) {
        setOwnUnitButtons(character, shiftHeld);
    } else {
        if (character.hasCommandButton(UNIT_COMMAND.ASK_COPS_TO_ARREST)) {
            // Original quirk: it passes the FORCE_GO_TO sprite, label and hotkey here (not a port slip), while
            // drawInfoPanel shows HUD_SPRITE.POLICE and the "Ask cops to arrest" label.
            setGameHudButton(UNIT_COMMAND.ASK_COPS_TO_ARREST, 0, COMMAND_BUTTON_SPRITES[UNIT_COMMAND.FORCE_GO_TO][character.unitType], G.commandLabelForceGoTo, COMMAND_HOTKEYS[UNIT_COMMAND.FORCE_GO_TO]);
        } else {
            clearGameHudButton(0);
        }
        clearGameHudButton(1);
        clearGameHudButton(2);
        clearGameHudButton(3);
        clearGameHudButton(4);
        clearGameHudButton(5);
    }
}

// Original: sub_42d890 at 0x42d890
/**
 * Returns 1 if the command needs a target cell: commands 0..8 but STAND_GROUND (3) and UNIT_COMMAND.EMPTY (7), if the
 * unit can execute them (canExecuteCommand); the others (STAND_GROUND, DISGUISE, ASK_COPS_TO_ARREST, PAY_SNITCH) are
 * issued at once.
 */
export function needsTargetCell(character: CCharacter, commandId: number): 0 | 1 {
    if (!character.canExecuteCommand(commandId)) return 0;
    const cmd = int16(commandId);
    // (A jump table for commands 0..8 in the original.)
    if (cmd < UNIT_COMMAND.GO_TO || cmd > UNIT_COMMAND.PATROL) return 0;
    if (cmd === UNIT_COMMAND.STAND_GROUND || cmd === UNIT_COMMAND.EMPTY) return 0;
    return 1;
}
