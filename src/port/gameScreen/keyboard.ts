// Game screen keyboard handler: command and recruit hotkeys, unit groups, scrolling and chat.
// KEY_ACTIONS maps each key to its action (KEY_ACTION).
// <imports>
import { G } from "../../runtime/globals.ts";
import { int16, ugt, uint16, ult } from "../../runtime/mem.ts";
import { VK_CONTROL, VK_SHIFT } from "../../runtime/winsdk.ts";
import { playGameSound } from "../app.ts";
import { CAllyWindow, CMessageSendWindow, CMoneyWindow, CRankWindow } from "../classes.ts";
import { crtOperatorDelete } from "../crt.ts";
import { CURSOR } from "../hudIds.ts";
import { KIND, LIST_INSERT, LIST_OP, UNIT_TYPE, WORLD_LIST } from "../ids.ts";
import { isKeyDown } from "../keyState.ts";
import { SOUND } from "../soundIds.ts";
import { FIRST_SMALL_BUTTON } from "./layout.ts";
import { centerViewOnCell } from "./mapView.ts";
import { toggleObjectSelection } from "./selection.ts";
// </imports>
import type { CGameScreen } from "../classes.ts";

// The action of each hotkey (the original's jump table holds the address of each action's code block).
const KEY_ACTION = {
    /** No action. */
    NONE: 0,
    /** '0'..'9': select the unit group (Ctrl: assign the selection to it). */
    UNIT_GROUP: 1,
    /** 'H': centre the view on the local player's first HQ. */
    CENTER_ON_HQ: 2,
    /** 'T': recruit slot 0. */
    RECRUIT_0: 3,
    /** 'P': recruit slot 1. */
    RECRUIT_1: 4,
    /** 'M': Ctrl opens the message window, else recruit slot 2. */
    MESSAGE_OR_RECRUIT_2: 5,
    /** 'B': recruit slot 3. */
    RECRUIT_3: 6,
    /** 'S': recruit slot 4. */
    RECRUIT_4: 7,
    /** 'L': recruit slot 5. */
    RECRUIT_5: 8,
    /** 'K': recruit slot 6. */
    RECRUIT_6: 9,
    /** 'C': recruit slot 7. */
    RECRUIT_7: 10,
    /** 'I': Ctrl opens the rank window, else recruit slot 8. */
    RANK_OR_RECRUIT_8: 11,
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

// Hotkey action by key code - 0x30 ('0'..'t'), the jump table at 0x4770d4.
const KEY_ACTIONS = [
  KEY_ACTION.UNIT_GROUP, KEY_ACTION.UNIT_GROUP, KEY_ACTION.UNIT_GROUP, KEY_ACTION.UNIT_GROUP, KEY_ACTION.UNIT_GROUP, KEY_ACTION.UNIT_GROUP, KEY_ACTION.UNIT_GROUP, KEY_ACTION.UNIT_GROUP, KEY_ACTION.UNIT_GROUP, KEY_ACTION.UNIT_GROUP, // '0'..'9'
  KEY_ACTION.NONE, KEY_ACTION.NONE, KEY_ACTION.NONE, KEY_ACTION.NONE, KEY_ACTION.NONE, KEY_ACTION.NONE, KEY_ACTION.NONE,                               // ':'..'@'
  KEY_ACTION.ALLY_OR_BUTTON_1, KEY_ACTION.RECRUIT_3, KEY_ACTION.RECRUIT_7, KEY_ACTION.ISSUE_BUTTON_4, KEY_ACTION.BUTTON_2, KEY_ACTION.NONE, KEY_ACTION.MONEY_OR_BUTTON_0, KEY_ACTION.CENTER_ON_HQ, KEY_ACTION.RANK_OR_RECRUIT_8, KEY_ACTION.NONE, // 'A'..'J'
  KEY_ACTION.RECRUIT_6, KEY_ACTION.RECRUIT_5, KEY_ACTION.MESSAGE_OR_RECRUIT_2, KEY_ACTION.NONE, KEY_ACTION.BUTTON_5, KEY_ACTION.RECRUIT_1, KEY_ACTION.NONE, KEY_ACTION.BUSINESS_BUTTON_5, KEY_ACTION.RECRUIT_4, KEY_ACTION.RECRUIT_0, // 'K'..'T'
  KEY_ACTION.NONE, KEY_ACTION.NONE, KEY_ACTION.NONE, KEY_ACTION.NONE, KEY_ACTION.NONE, KEY_ACTION.NONE,                                         // 'U'..'Z'
  KEY_ACTION.NONE, KEY_ACTION.NONE, KEY_ACTION.NONE, KEY_ACTION.NONE, KEY_ACTION.NONE, KEY_ACTION.NONE,                                         // '['..'`'
  KEY_ACTION.ALLY_OR_BUTTON_1, KEY_ACTION.RECRUIT_3, KEY_ACTION.RECRUIT_7, KEY_ACTION.ISSUE_BUTTON_4, KEY_ACTION.BUTTON_2, KEY_ACTION.NONE, KEY_ACTION.MONEY_OR_BUTTON_0, KEY_ACTION.CENTER_ON_HQ, KEY_ACTION.RANK_OR_RECRUIT_8, KEY_ACTION.NONE, // 'a'..'j'
  KEY_ACTION.RECRUIT_6, KEY_ACTION.RECRUIT_5, KEY_ACTION.MESSAGE_OR_RECRUIT_2, KEY_ACTION.NONE, KEY_ACTION.BUTTON_5, KEY_ACTION.RECRUIT_1, KEY_ACTION.NONE, KEY_ACTION.BUSINESS_BUTTON_5, KEY_ACTION.RECRUIT_4, KEY_ACTION.RECRUIT_0, // 'k'..'t'
];

// Original: sub_410ec3 at 0x410ec3
// Only the low 16 bits of keyCode are used; unused1 is never read. The only caller ignores the result, so the
// port returns nothing.
/** Keyboard command handler for the game screen (hotkeys, groups, scrolling, chat). */
export function onKeyDown(screen: CGameScreen, keyCode: number, unused1: number) {
  const localPlayer = screen.world.getLocalPlayer();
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
  // The recruit and large-button hotkeys below each ran their own copy of one of these two blocks in the
  // original.
  // Recruit hotkey: orders the unit of small button FIRST_SMALL_BUTTON + slot unless a recruit is pending.
  const orderRecruitSlot = (slot: number) => {
    if (!(screen.recruitButtonSlot < 0)) {
      return;
    }
    if (screen.hudButtons[FIRST_SMALL_BUTTON + slot].hasCommand() === 0) {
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
  };
  // Large-button hotkey: arms the command of large button buttonIndex for the local player's selected unit and
  // sets cursor cursorIndex.
  const armLargeButton = (buttonIndex: number, cursorIndex: number) => {
    const unit = screen.selectionList.seek(LIST_OP.FIRST, 0);
    if (unit === 0) {
      return;
    }
    if (unit.isMobileObject() === 0) {
      return;
    }
    if (unit.getOwner() !== screen.world.getLocalPlayer()) {
      return;
    }
    if (screen.hudButtons[buttonIndex].hasCommand() === 0) {
      return;
    }
    const button = screen.hudButtons[buttonIndex];
    playGameSound(SOUND.CLICK, 0);
    button.setPressed(1);
    screen.armedCommand = int16(button.getCommandCode());
    G.app.setCursor(cursorIndex);
  };
  switch (KEY_ACTIONS[keyIndex]) {
    case KEY_ACTION.CENTER_ON_HQ: {                                    // 'H' / 'h'
      centerViewOnFirstHq(screen);
      return;
    }
    case KEY_ACTION.RECRUIT_0: {                                    // 'T' / 't': recruit slot 0
      orderRecruitSlot(0);
      return;
    }
    case KEY_ACTION.RECRUIT_1: {                                    // 'P' / 'p': recruit slot 1
      orderRecruitSlot(1);
      return;
    }
    case KEY_ACTION.MESSAGE_OR_RECRUIT_2: {                                    // 'M' / 'm': Ctrl → message window, else recruit slot 2
      if (isKeyDown(VK_CONTROL)) {
        openMessageSendWindow(screen);
        return;
      }
      orderRecruitSlot(2);
      return;
    }
    case KEY_ACTION.RECRUIT_4: {                                    // 'S' / 's': recruit slot 4
      orderRecruitSlot(4);
      return;
    }
    case KEY_ACTION.RECRUIT_3: {                                    // 'B' / 'b': recruit slot 3
      orderRecruitSlot(3);
      return;
    }
    case KEY_ACTION.RECRUIT_6: {                                    // 'K' / 'k': recruit slot 6
      orderRecruitSlot(6);
      return;
    }
    case KEY_ACTION.RECRUIT_5: {                                    // 'L' / 'l': recruit slot 5
      orderRecruitSlot(5);
      return;
    }
    case KEY_ACTION.RECRUIT_7: {                                    // 'C' / 'c': recruit slot 7
      orderRecruitSlot(7);
      return;
    }
    case KEY_ACTION.RANK_OR_RECRUIT_8: {                                    // 'I' / 'i': Ctrl → rank window, else recruit slot 8
      if (isKeyDown(VK_CONTROL)) {
        openRankWindow(screen);
        return;
      }
      orderRecruitSlot(8);
      return;
    }
    case KEY_ACTION.MONEY_OR_BUTTON_0: {                                    // 'G' / 'g': Ctrl → money window, else large button 0
      if (isKeyDown(VK_CONTROL)) {
        openMoneyWindow(screen);
        return;
      }
      armLargeButton(0, CURSOR.GOTO);
      return;
    }
    case KEY_ACTION.ALLY_OR_BUTTON_1: {                                    // 'A' / 'a': Ctrl → ally window, else large button 1
      if (isKeyDown(VK_CONTROL)) {
        openAllyWindow(screen);
        return;
      }
      armLargeButton(1, CURSOR.ATTACK);
      return;
    }
    case KEY_ACTION.BUTTON_2: {                                    // 'E' / 'e': large button 2
      armLargeButton(2, CURSOR.PROTECT);
      return;
    }
    case KEY_ACTION.BUTTON_5: {                                    // 'O' / 'o': large button 5
      armLargeButton(5, CURSOR.GOTO);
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
      const groupIdx = (keyCode & 0xffff) + -0x30;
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

// onKeyDown, 'H': centres the view on the local player's first HQ.
function centerViewOnFirstHq(screen: CGameScreen) {
  // the first HQ of WORLD_LIST.LOCAL_BUILDINGS
  const list = screen.world.getCategoryList(WORLD_LIST.LOCAL_BUILDINGS);
  let headquarters = list.seek(LIST_OP.FIRST, 0);
  if (headquarters !== 0) {
    if (headquarters.getKind() !== KIND.HQ) {
      do {
        headquarters = list.seek(LIST_OP.NEXT, 0);
        if (headquarters === 0) {
          break;
        }
      } while (headquarters.getKind() !== KIND.HQ);
    }
  }
  if (headquarters === 0) {
    return;
  }
  centerViewOnCell(screen, headquarters.getPosition());
  playGameSound(SOUND.CLICK, 0);
  return;
}

// onKeyDown, Ctrl+M: opens the message window unless it is open (and deletes it again if it fails to open).
function openMessageSendWindow(screen: CGameScreen) {
  if (screen.messageSendWindow !== 0) {
    return;
  }
  const newWin = new CMessageSendWindow().initMessSend(screen.world);
  screen.messageSendWindow = newWin;
  if ((newWin as CMessageSendWindow | 0) === 0) {
    return;
  }
  if ((screen.messageSendWindow as CMessageSendWindow).openWindow() !== 0) {
    return;
  }
  const oldMsgWin = screen.messageSendWindow;
  if ((oldMsgWin as CMessageSendWindow | 0) !== 0) {
    oldMsgWin.destroyMessSend();
    crtOperatorDelete(screen.messageSendWindow);
  }
  screen.messageSendWindow = 0;
  return;
}

// onKeyDown, Ctrl+I: opens the rank window unless it is open (and deletes it again if it fails to open).
function openRankWindow(screen: CGameScreen) {
  if (screen.rankWindow !== 0) {
    return;
  }
  const newWin = new CRankWindow().initGameRank(screen.world);
  screen.rankWindow = newWin;
  if ((newWin as CRankWindow | 0) === 0) {
    return;
  }
  if ((screen.rankWindow as CRankWindow).openWindow() !== 0) {
    return;
  }
  const oldRankWin = screen.rankWindow;
  if ((oldRankWin as CRankWindow | 0) !== 0) {
    oldRankWin.releaseSurface();
    crtOperatorDelete(screen.rankWindow);
  }
  screen.rankWindow = 0;
  return;
}

// onKeyDown, Ctrl+G: opens the money window unless it is open (and deletes it again if it fails to open).
function openMoneyWindow(screen: CGameScreen) {
  if (screen.moneyWindow !== 0) {
    return;
  }
  const newWin = new CMoneyWindow().initMoneyWin(screen.world);
  screen.moneyWindow = newWin;
  if ((newWin as CMoneyWindow | 0) === 0) {
    return;
  }
  if ((screen.moneyWindow as CMoneyWindow).openWindow() !== 0) {
    return;
  }
  const oldMoneyWin = screen.moneyWindow;
  if ((oldMoneyWin as CMoneyWindow | 0) !== 0) {
    oldMoneyWin.destroyMoneyWin();
    crtOperatorDelete(screen.moneyWindow);
  }
  screen.moneyWindow = 0;
  return;
}

// onKeyDown, Ctrl+A: opens the ally window unless it is open (and deletes it again if it fails to open).
function openAllyWindow(screen: CGameScreen) {
  if (screen.allyWindow !== 0) {
    return;
  }
  const newWin = new CAllyWindow().initAllyWin(screen.world);
  screen.allyWindow = newWin;
  if ((newWin as CAllyWindow | 0) === 0) {
    return;
  }
  if ((screen.allyWindow as CAllyWindow).openWindow() !== 0) {
    return;
  }
  const oldAllyWin = screen.allyWindow;
  if ((oldAllyWin as CAllyWindow | 0) !== 0) {
    oldAllyWin.destroyAllyWin();
    crtOperatorDelete(screen.allyWindow);
  }
  screen.allyWindow = 0;
  return;
}

// onKeyDown, 'D': issues large button 4's command to the first selected object, if it is one of the local player's
// units.
function issueUnitButton4(screen: CGameScreen) {
  const selected = screen.selectionList.seek(LIST_OP.FIRST, 0);
  if (selected === 0) {
    return;
  }
  if (selected.isMobileObject() === 0) {
    return;
  }
  if (selected.getOwner() !== screen.world.getLocalPlayer()) {
    return;
  }
  if (screen.hudButtons[4].hasCommand() === 0) {
    return;
  }
  const btnD = screen.hudButtons[4];
  playGameSound(SOUND.CLICK, 0);
  btnD.setPressed(1);
  selected.issueCommand(btnD.getCommandCode());
  G.app.setCursor(CURSOR.ARROW);
  return;
}

// onKeyDown, 'R': issues large button 5's command to the one selected business, if it is the local player's and idle.
function issueBusinessButton5(screen: CGameScreen) {
  // selection count
  if (uint16(screen.selectionList.items.getCount()) !== 1) {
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
  if (screen.hudButtons[5].hasCommand() === 0) {
    return;
  }
  const btnR = screen.hudButtons[5];
  playGameSound(SOUND.CLICK, 0);
  selected.issueCommand(btnR.getCommandCode());
  return;
}

// onKeyDown, Ctrl+'0'..'9': assigns the selection to unit group groupIdx (own units except collectors,
// removed from the other groups; or one building).
function assignUnitGroup(screen: CGameScreen, groupIdx: number) {
  let entry = screen.selectionList.seek(LIST_OP.FIRST, 0);
  if (entry === 0) {
    return;
  }
  if (entry.isMobileObject() !== 0) {
    if (entry.getOwner() === screen.world.getLocalPlayer()) {
      if (entry.getUnitType() !== UNIT_TYPE.COLLECTOR) {
        playGameSound(SOUND.CLICK, 0);
        const grp = screen.unitGroups[groupIdx];
        if (grp.seek(LIST_OP.FIRST, 0) !== 0) {
          do {
            grp.removeCurrent();
          } while (grp.seek(LIST_OP.FIRST, 0) !== 0);
        }
        if (entry !== 0) {
          const targetGroup = screen.unitGroups[groupIdx];
          const allGroups = screen.unitGroups;
          const selList = screen.selectionList;
          for (;;) {
            targetGroup.insert(LIST_INSERT.BACK, entry);
            let gi = 0;
            let groupOffset = 0;                       // byte offset gi*0x14
            do {
              if (gi !== groupIdx) {
                const otherGroup = allGroups[(groupOffset / 0x14) | 0];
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
              groupOffset = (groupOffset + 0x14) | 0;
              gi = (gi + 1) | 0;
            } while (ult(gi, 0xa));
            entry = selList.seek(LIST_OP.NEXT, 0);
            if (entry === 0) {
              break;
            }
          }
        }
        screen.selectedGroupNumber = groupIdx;
        return;
      }
    }
  }
  if (entry.isStaticObject() === 0) {
    return;
  }
  playGameSound(SOUND.CLICK, 0);
  const staticGroup = screen.unitGroups[groupIdx];
  if (staticGroup.seek(LIST_OP.FIRST, 0) !== 0) {
    do {
      staticGroup.removeCurrent();
    } while (staticGroup.seek(LIST_OP.FIRST, 0) !== 0);
  }
  screen.unitGroups[groupIdx].insert(LIST_INSERT.BACK, entry);
  screen.selectedGroupNumber = -1;
  return;
}

// onKeyDown, '0'..'9' without Ctrl: selects unit group groupIdx (a building group centres the view on it; Shift
// also centres on the first unit).
function recallUnitGroup(screen: CGameScreen, groupIdx: number) {
  if (int16(screen.unitGroups[groupIdx].items.getCount()) <= 0) {
    return;
  }
  playGameSound(SOUND.CLICK, 0);
  const curSel = screen.selectionList;
  let entry = curSel.seek(LIST_OP.FIRST, 0);
  if (entry !== 0) {
    do {
      entry.setSelected(0);
      curSel.removeCurrent();
      entry = curSel.seek(LIST_OP.FIRST, 0);
    } while (entry !== 0);
  }
  entry = screen.unitGroups[groupIdx].seek(LIST_OP.FIRST, 0);
  if (entry === 0) {
    return;
  }
  if (entry.isStaticObject() !== 0) {
    centerViewOnCell(screen, entry.getPosition());
    screen.selectedGroupNumber = -1;
    return;
  }
  if (isKeyDown(VK_SHIFT)) {
    centerViewOnCell(screen, entry.getPosition());
  }
  if (entry !== 0) {
    const recallGroup = screen.unitGroups[groupIdx];
    do {
      toggleObjectSelection(screen, entry);
      entry = recallGroup.seek(LIST_OP.NEXT, 0);
    } while (entry !== 0);
  }
  screen.selectedGroupNumber = groupIdx;
  return;
}
