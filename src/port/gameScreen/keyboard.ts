// Game screen keyboard handler: command and recruit hotkeys, unit groups, scrolling and chat.
// KEY_ACTIONS maps each key to its action (KEY_ACTION); a button's hotkey is never read. Tab and the F keys are handled
// in application/windowMessages.ts.
// <imports>
import { G } from "../../runtime/globals.ts";
import { int16, ugt } from "../../runtime/mem.ts";
import { VK_CONTROL, VK_SHIFT } from "../../runtime/winsdk.ts";
import { playGameSound } from "../app.ts";
import { CAllyWindow, CMessageSendWindow, CMoneyWindow, CRankWindow } from "../classes.ts";
import { CURSOR, RECRUIT_SLOT } from "../hudIds.ts";
import { KIND, LIST_INSERT, LIST_OP, UNIT_TYPE, WORLD_LIST } from "../ids.ts";
import { isKeyDown } from "../keyState.ts";
import { SOUND } from "../soundIds.ts";
import { FIRST_SMALL_BUTTON } from "./layout.ts";
import { centerViewOnCell } from "./mapView.ts";
import { UNIT_GROUP_COUNT, toggleObjectSelection } from "./selection.ts";
import { openSubWindow } from "./subWindows.ts";
// </imports>
import type { CCharacter, CGameScreen, CLocalPlayer, CMapObject } from "../classes.ts";

/**
 * The action of each hotkey (the original's jump table holds the address of each action's code block).
 */
const KEY_ACTION = {
    /** No action. */
    NONE: 0,
    /** '0'..'9': select the unit group (Ctrl: assign the selection to it). */
    UNIT_GROUP: 1,
    /** 'H': centre the view on the local player's first HQ. */
    CENTER_ON_HQ: 2,
    /** 'T': recruit slot RECRUIT_SLOT.THUG. */
    RECRUIT_THUG: 3,
    /** 'P': recruit slot RECRUIT_SLOT.PISTOL_MAN. */
    RECRUIT_PISTOL_MAN: 4,
    /** 'M': Ctrl opens the message window, else recruit slot RECRUIT_SLOT.THOMPSON_MAN. */
    MESSAGE_OR_RECRUIT_THOMPSON_MAN: 5,
    /** 'B': recruit slot RECRUIT_SLOT.TERRORIST. */
    RECRUIT_TERRORIST: 6,
    /** 'S': recruit slot RECRUIT_SLOT.SNIPER. */
    RECRUIT_SNIPER: 7,
    /** 'L': recruit slot RECRUIT_SLOT.SHOTGUN_MAN. */
    RECRUIT_SHOTGUN_MAN: 8,
    /** 'K': recruit slot RECRUIT_SLOT.HITMAN. */
    RECRUIT_HITMAN: 9,
    /** 'C': recruit slot RECRUIT_SLOT.CADILLAC. */
    RECRUIT_CADILLAC: 10,
    /** 'I': Ctrl opens the rank window, else recruit slot RECRUIT_SLOT.THIEF. */
    RANK_OR_RECRUIT_THIEF: 11,
    /** 'G': Ctrl opens the money window, else arms large button 0. */
    MONEY_OR_BUTTON_0: 12,
    /** 'A': Ctrl opens the ally window, else arms large button 1. */
    ALLY_OR_BUTTON_1: 13,
    /** 'E': arms large button 2. */
    BUTTON_2: 14,
    /** 'D': issues large button 4's command to the selected unit. */
    ISSUE_BUTTON_4: 15,
    /** 'O': arms large button 5. */
    BUTTON_5: 16,
    /** 'R': issues large button 5's command to the selected business. */
    BUSINESS_BUTTON_5: 17,
};

// The action of each letter key, either case. Digits are UNIT_GROUP; every other key has none.
const LETTER_ACTIONS: { [letter: string]: number } = {
    A: KEY_ACTION.ALLY_OR_BUTTON_1,
    B: KEY_ACTION.RECRUIT_TERRORIST,
    C: KEY_ACTION.RECRUIT_CADILLAC,
    D: KEY_ACTION.ISSUE_BUTTON_4,
    E: KEY_ACTION.BUTTON_2,
    G: KEY_ACTION.MONEY_OR_BUTTON_0,
    H: KEY_ACTION.CENTER_ON_HQ,
    I: KEY_ACTION.RANK_OR_RECRUIT_THIEF,
    K: KEY_ACTION.RECRUIT_HITMAN,
    L: KEY_ACTION.RECRUIT_SHOTGUN_MAN,
    M: KEY_ACTION.MESSAGE_OR_RECRUIT_THOMPSON_MAN,
    O: KEY_ACTION.BUTTON_5,
    P: KEY_ACTION.RECRUIT_PISTOL_MAN,
    R: KEY_ACTION.BUSINESS_BUTTON_5,
    S: KEY_ACTION.RECRUIT_SNIPER,
    T: KEY_ACTION.RECRUIT_THUG,
};
// Hotkey action by key code - 0x30 ('0'..'t'), the jump table at 0x4770d4.
const KEY_ACTIONS = new Array<number>(0x45).fill(KEY_ACTION.NONE);
KEY_ACTIONS.fill(KEY_ACTION.UNIT_GROUP, 0, 10);
for (const letter of Object.keys(LETTER_ACTIONS)) {
    KEY_ACTIONS[letter.charCodeAt(0) - 0x30] = LETTER_ACTIONS[letter];
    KEY_ACTIONS[letter.toLowerCase().charCodeAt(0) - 0x30] = LETTER_ACTIONS[letter];
}

// Original: sub_410ec3 at 0x410ec3
/**
 * Keyboard command handler for the game screen (hotkeys, groups, scrolling, chat).
 *
 * Only the low 16 bits of keyCode are used; unused1 is never read.
 */
export function onKeyDown(screen: CGameScreen, keyCode: number, unused1: number) {
    const localPlayer = screen.world.getLocalPlayer();
    // Original bug: the rank window is not among these guards. With it open the hotkeys still act, and Ctrl+M, G or A
    // opens a second window: clicks go to the first open one in SUB_WINDOW_FIELDS order, while runFrame draws the last
    // on top (the rank window hides the message window entirely, which still takes the clicks).
    if (screen.infoWindow !== 0) {
        return;
    }
    if (screen.allyWindow !== 0) {
        return;
    }
    if (screen.messageSendWindow !== 0) {
        return;
    }
    if (screen.textEntryWidget !== 0) {
        return;
    }
    if (screen.moneyWindow !== 0) {
        return;
    }
    if (screen.isSyncWindowShown !== 0) {
        return;
    }
    if (screen.isBannerShown !== 0) {
        return;
    }
    const keyIndex = (keyCode & 0xffff) - 0x30;
    if (ugt(keyIndex, 0x44)) {
        return;
    }
    switch (KEY_ACTIONS[keyIndex]) {
        case KEY_ACTION.CENTER_ON_HQ: {                                    // 'H' / 'h'
            centerViewOnFirstHq(screen);
            return;
        }
        case KEY_ACTION.RECRUIT_THUG: {                                    // 'T' / 't'
            orderRecruitSlot(screen, localPlayer, RECRUIT_SLOT.THUG);
            return;
        }
        case KEY_ACTION.RECRUIT_PISTOL_MAN: {                                    // 'P' / 'p'
            orderRecruitSlot(screen, localPlayer, RECRUIT_SLOT.PISTOL_MAN);
            return;
        }
        case KEY_ACTION.MESSAGE_OR_RECRUIT_THOMPSON_MAN: {                                    // 'M' / 'm': Ctrl → message window
            if (isKeyDown(VK_CONTROL)) {
                if (screen.messageSendWindow === 0) {
                    openSubWindow(screen, "messageSendWindow", new CMessageSendWindow().initMessSend(screen.world));
                }
                return;
            }
            orderRecruitSlot(screen, localPlayer, RECRUIT_SLOT.THOMPSON_MAN);
            return;
        }
        case KEY_ACTION.RECRUIT_SNIPER: {                                    // 'S' / 's'
            orderRecruitSlot(screen, localPlayer, RECRUIT_SLOT.SNIPER);
            return;
        }
        case KEY_ACTION.RECRUIT_TERRORIST: {                                    // 'B' / 'b'
            orderRecruitSlot(screen, localPlayer, RECRUIT_SLOT.TERRORIST);
            return;
        }
        case KEY_ACTION.RECRUIT_HITMAN: {                                    // 'K' / 'k'
            orderRecruitSlot(screen, localPlayer, RECRUIT_SLOT.HITMAN);
            return;
        }
        case KEY_ACTION.RECRUIT_SHOTGUN_MAN: {                                    // 'L' / 'l'
            orderRecruitSlot(screen, localPlayer, RECRUIT_SLOT.SHOTGUN_MAN);
            return;
        }
        case KEY_ACTION.RECRUIT_CADILLAC: {                                    // 'C' / 'c'
            orderRecruitSlot(screen, localPlayer, RECRUIT_SLOT.CADILLAC);
            return;
        }
        case KEY_ACTION.RANK_OR_RECRUIT_THIEF: {                                    // 'I' / 'i': Ctrl → rank window
            if (isKeyDown(VK_CONTROL)) {
                if (screen.rankWindow === 0) {
                    openSubWindow(screen, "rankWindow", new CRankWindow().initGameRank(screen.world));
                }
                return;
            }
            orderRecruitSlot(screen, localPlayer, RECRUIT_SLOT.THIEF);
            return;
        }
        case KEY_ACTION.MONEY_OR_BUTTON_0: {                                    // 'G' / 'g': Ctrl → money window, else large button 0
            if (isKeyDown(VK_CONTROL)) {
                if (screen.moneyWindow === 0) {
                    openSubWindow(screen, "moneyWindow", new CMoneyWindow().initMoneyWin(screen.world));
                }
                return;
            }
            armLargeButton(screen, 0, CURSOR.GOTO);
            return;
        }
        case KEY_ACTION.ALLY_OR_BUTTON_1: {                                    // 'A' / 'a': Ctrl → ally window, else large button 1
            if (isKeyDown(VK_CONTROL)) {
                if (screen.allyWindow === 0) {
                    openSubWindow(screen, "allyWindow", new CAllyWindow().initAllyWin(screen.world));
                }
                return;
            }
            armLargeButton(screen, 1, CURSOR.ATTACK);
            return;
        }
        case KEY_ACTION.BUTTON_2: {                                    // 'E' / 'e': large button 2
            armLargeButton(screen, 2, CURSOR.EXTORT);
            return;
        }
        case KEY_ACTION.BUTTON_5: {                                    // 'O' / 'o': large button 5
            armLargeButton(screen, 5, CURSOR.GOTO);
            return;
        }
        case KEY_ACTION.ISSUE_BUTTON_4: {                                    // 'D' / 'd': large button 4, issued to the unit directly
            issueUnitButton4(screen);
            return;
        }
        case KEY_ACTION.BUSINESS_BUTTON_5: {                                    // 'R' / 'r'
            issueBusinessButton5(screen);
            return;
        }
        case KEY_ACTION.UNIT_GROUP: {                                    // '0'..'9': unit groups
            const groupIdx = keyIndex;                                   // the digit
            if (isKeyDown(VK_CONTROL)) {
                // Ctrl held: assign the selection to group groupIdx.
                assignUnitGroup(screen, groupIdx);
                return;
            }
            // no Ctrl: select group groupIdx.
            recallUnitGroup(screen, groupIdx);
            return;
        }
        case KEY_ACTION.NONE:                                      // keys 0x3a..0x40, 'F', 'J', 'N', 'Q', 0x55..0x60, 'f', 'j', 'n', 'q'
            return;
    }
}

// The recruit and large-button hotkeys of onKeyDown each ran their own copy of one of these two blocks in the
// original.

/**
 * Orders the unit of small button FIRST_SMALL_BUTTON + slot (a RECRUIT_SLOT) unless a recruit is pending (localPlayer
 * is the local player when the key came).
 *
 * Split from: onKeyDown (sub_410ec3), its recruit hotkeys.
 */
function orderRecruitSlot(screen: CGameScreen, localPlayer: CLocalPlayer | 0, slot: number) {
    if (screen.recruitButtonSlot >= 0) {
        return;
    }
    if (!screen.hudButtons[FIRST_SMALL_BUTTON + slot].hasCommand()) {
        return;
    }
    const button = screen.hudButtons[FIRST_SMALL_BUTTON + slot];
    if (localPlayer !== 0) {
        screen.recruitButtonSlot = slot;
        screen.recruitIconSprite = (screen.hudButtons[FIRST_SMALL_BUTTON + slot].getSpriteIndex() + 1) | 0;
        localPlayer.orderRecruit(button.getCommandCode());
    }
    playGameSound(SOUND.CLICK, 0);
    screen.hudButtons[FIRST_SMALL_BUTTON + slot].setPressed(1);
}

/**
 * Arms the command of large button buttonIndex for the local player's selected unit and sets cursor cursorIndex.
 *
 * Unlike a click it does not ask needsTargetCell.
 *
 * Split from: onKeyDown (sub_410ec3), its large-button hotkeys.
 */
function armLargeButton(screen: CGameScreen, buttonIndex: number, cursorIndex: number) {
    const unit = screen.selectionList.seek(LIST_OP.FIRST, 0);
    if (unit === 0) {
        return;
    }
    if (!unit.isMobileObject()) {
        return;
    }
    if (unit.getOwner() !== screen.world.getLocalPlayer()) {
        return;
    }
    if (!screen.hudButtons[buttonIndex].hasCommand()) {
        return;
    }
    const button = screen.hudButtons[buttonIndex];
    playGameSound(SOUND.CLICK, 0);
    button.setPressed(1);
    screen.armedCommand = int16(button.getCommandCode());
    G.app.setCursor(cursorIndex);
}

/**
 * Centres the view on the local player's first HQ.
 *
 * Split from: onKeyDown (sub_410ec3), key 'H'.
 */
function centerViewOnFirstHq(screen: CGameScreen) {
    // the first HQ of WORLD_LIST.LOCAL_BUILDINGS
    const list = screen.world.getCategoryList(WORLD_LIST.LOCAL_BUILDINGS);
    let headquarters = list.seek(LIST_OP.FIRST, 0);
    if (headquarters !== 0 && headquarters.getKind() !== KIND.HQ) {
        do {
            headquarters = list.seek(LIST_OP.NEXT, 0);
            if (headquarters === 0) {
                break;
            }
        } while (headquarters.getKind() !== KIND.HQ);
    }
    if (headquarters === 0) {
        return;
    }
    centerViewOnCell(screen, headquarters.getPosition());
    playGameSound(SOUND.CLICK, 0);
}

/**
 * Issues large button 4's command to the first selected object, if it is one of the local player's units.
 *
 * Split from: onKeyDown (sub_410ec3), key 'D'.
 */
function issueUnitButton4(screen: CGameScreen) {
    const selected = screen.selectionList.seek(LIST_OP.FIRST, 0);
    if (selected === 0) {
        return;
    }
    if (!selected.isMobileObject()) {
        return;
    }
    if (selected.getOwner() !== screen.world.getLocalPlayer()) {
        return;
    }
    if (!screen.hudButtons[4].hasCommand()) {
        return;
    }
    const btnD = screen.hudButtons[4];
    playGameSound(SOUND.CLICK, 0);
    btnD.setPressed(1);
    selected.issueHudCommand(btnD.getCommandCode());
    G.app.setCursor(CURSOR.ARROW);
}

/**
 * Issues large button 5's command to the one selected business, if it is the local player's and idle.
 *
 * Split from: onKeyDown (sub_410ec3), key 'R'.
 */
function issueBusinessButton5(screen: CGameScreen) {
    // selection count
    if (screen.selectionList.items.getCount() !== 1) {
        return;
    }
    const selected = screen.selectionList.seek(LIST_OP.FIRST, 0);
    if (selected === 0) {
        return;
    }
    if (selected.getKind() !== KIND.BUSINESS) {
        return;
    }
    if (selected.getOwner() !== screen.world.getLocalPlayer()) {
        return;
    }
    if (selected.getCurrentCommand() !== 0) {
        return;
    }
    if (!screen.hudButtons[5].hasCommand()) {
        return;
    }
    const btnR = screen.hudButtons[5];
    playGameSound(SOUND.CLICK, 0);
    selected.issueHudCommand(btnR.getCommandCode());
}

/**
 * Assigns the selection to unit group groupIdx (own units except collectors, removed from the other groups; or one
 * building).
 *
 * Split from: onKeyDown (sub_410ec3), keys Ctrl+'0'..'9'.
 */
function assignUnitGroup(screen: CGameScreen, groupIdx: number) {
    let entry = screen.selectionList.seek(LIST_OP.FIRST, 0);
    if (entry === 0) {
        return;
    }
    if (entry.isMobileObject() && entry.getOwner() === screen.world.getLocalPlayer() &&
        (entry as CCharacter).getUnitType() !== UNIT_TYPE.COLLECTOR) {   // a mobile of the local player is a CCharacter
        playGameSound(SOUND.CLICK, 0);
        const grp = screen.unitGroups[groupIdx];
        while (grp.seek(LIST_OP.FIRST, 0) !== 0) {
            grp.removeCurrent();
        }
        if ((entry as CMapObject | 0) !== 0) {   // always true (tested above); the cast lets the redundant test compile
            const targetGroup = screen.unitGroups[groupIdx];
            const allGroups = screen.unitGroups;
            const selList = screen.selectionList;
            for (;;) {
                targetGroup.insert(LIST_INSERT.BACK, entry);
                let gi = 0;
                do {
                    if (gi !== groupIdx) {
                        const otherGroup = allGroups[gi];
                        let member = otherGroup.seek(LIST_OP.FIRST, 0);
                        if (member !== 0) {
                            for (;;) {
                                if (member === entry) {
                                    otherGroup.removeCurrent();
                                    member = 0;
                                } else {
                                    member = otherGroup.seek(LIST_OP.NEXT, 0);
                                }
                                if (member === 0) {
                                    break;
                                }
                            }
                        }
                    }
                    gi = (gi + 1) | 0;
                } while (gi < UNIT_GROUP_COUNT);
                entry = selList.seek(LIST_OP.NEXT, 0);
                if (entry === 0) {
                    break;
                }
            }
        }
        screen.selectedGroupNumber = groupIdx;
        return;
    }
    if (!entry.isStaticObject()) {
        return;
    }
    playGameSound(SOUND.CLICK, 0);
    const staticGroup = screen.unitGroups[groupIdx];
    while (staticGroup.seek(LIST_OP.FIRST, 0) !== 0) {
        staticGroup.removeCurrent();
    }
    screen.unitGroups[groupIdx].insert(LIST_INSERT.BACK, entry);
    screen.selectedGroupNumber = -1;
}

/**
 * Selects unit group groupIdx (a building group centres the view on it; Shift also centres on the first unit).
 *
 * Split from: onKeyDown (sub_410ec3), keys '0'..'9' without Ctrl.
 */
function recallUnitGroup(screen: CGameScreen, groupIdx: number) {
    if (int16(screen.unitGroups[groupIdx].items.getCount()) <= 0) {
        return;
    }
    playGameSound(SOUND.CLICK, 0);
    const curSel = screen.selectionList;
    let entry = curSel.seek(LIST_OP.FIRST, 0);
    while (entry !== 0) {
        entry.setSelected(0);
        curSel.removeCurrent();
        entry = curSel.seek(LIST_OP.FIRST, 0);
    }
    entry = screen.unitGroups[groupIdx].seek(LIST_OP.FIRST, 0);
    if (entry === 0) {
        return;
    }
    if (entry.isStaticObject()) {
        centerViewOnCell(screen, entry.getPosition());
        screen.selectedGroupNumber = -1;
        return;
    }
    if (isKeyDown(VK_SHIFT)) {
        centerViewOnCell(screen, entry.getPosition());
    }
    if ((entry as CMapObject | 0) !== 0) {   // always true (tested above); the cast lets the redundant test compile
        const recallGroup = screen.unitGroups[groupIdx];
        do {
            toggleObjectSelection(screen, entry);
            entry = recallGroup.seek(LIST_OP.NEXT, 0);
        } while (entry !== 0);
    }
    screen.selectedGroupNumber = groupIdx;
}
