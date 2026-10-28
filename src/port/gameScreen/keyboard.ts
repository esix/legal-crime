// Game screen keyboard handler: command and recruit hotkeys, unit groups, scrolling and chat.
// KEY_HANDLERS is a jump table of the original (block addresses, used as state-machine states).
// <imports>
import { G } from "../../runtime/globals.ts";
import { int16, ugt, uint16, ult } from "../../runtime/mem.ts";
import { playGameSound } from "../app.ts";
import { CAllyWindow, CMessageSendWindow, CMoneyWindow, CRankWindow, CURSOR } from "../classes.ts";
import { crtOperatorDelete } from "../crt.ts";
import { KIND, LIST_INSERT, LIST_OP, UNIT_TYPE, WORLD_LIST } from "../ids.ts";
import { VK_CONTROL, VK_SHIFT, isKeyDown } from "../keyState.ts";
import { SOUND } from "../soundIds.ts";
import { FIRST_SMALL_BUTTON } from "./layout.ts";
import { centerViewOnCell } from "./mapView.ts";
import { toggleObjectSelection } from "./selection.ts";
// </imports>
import type { CGameScreen } from "../classes.ts";

// Key handler by key code - 0x30 ('0'..'t'), table at 0x4770d4.
const KEY_HANDLERS = [
  0x41194a, 0x41194a, 0x41194a, 0x41194a, 0x41194a, 0x41194a, 0x41194a, 0x41194a, 0x41194a, 0x41194a, // '0'..'9'
  0x411b54, 0x411b54, 0x411b54, 0x411b54, 0x411b54, 0x411b54, 0x411b54,                               // ':'..'@'
  0x411594, 0x41120e, 0x4113a6, 0x4117ce, 0x411660, 0x411b54, 0x4114cb, 0x410f60, 0x41142e, 0x411b54, // 'A'..'J'
  0x411296, 0x41131e, 0x4110e9, 0x411b54, 0x411717, 0x411060, 0x411b54, 0x411883, 0x411186, 0x410fd7, // 'K'..'T'
  0x411b54, 0x411b54, 0x411b54, 0x411b54, 0x411b54, 0x411b54,                                         // 'U'..'Z'
  0x411b54, 0x411b54, 0x411b54, 0x411b54, 0x411b54, 0x411b54,                                         // '['..'`'
  0x411594, 0x41120e, 0x4113a6, 0x4117ce, 0x411660, 0x411b54, 0x4114cb, 0x410f60, 0x41142e, 0x411b54, // 'a'..'j'
  0x411296, 0x41131e, 0x4110e9, 0x411b54, 0x411717, 0x411060, 0x411b54, 0x411883, 0x411186, 0x410fd7, // 'k'..'t'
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
    screen.armedCommand = (button.getCommandCode() << 16) >> 16;
    G.app.setCursor(cursorIndex);
  };
  switch (KEY_HANDLERS[keyIndex]) {
    case 0x410f60: {                                    // 'H' / 'h'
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
    case 0x410fd7: {                                    // 'T' / 't': recruit slot 0
      orderRecruitSlot(0);
      return;
    }
    case 0x411060: {                                    // 'P' / 'p': recruit slot 1
      orderRecruitSlot(1);
      return;
    }
    case 0x4110e9: {                                    // 'M' / 'm': Ctrl → message window, else recruit slot 2
      if (isKeyDown(VK_CONTROL)) {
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
      orderRecruitSlot(2);
      return;
    }
    case 0x411186: {                                    // 'S' / 's': recruit slot 4
      orderRecruitSlot(4);
      return;
    }
    case 0x41120e: {                                    // 'B' / 'b': recruit slot 3
      orderRecruitSlot(3);
      return;
    }
    case 0x411296: {                                    // 'K' / 'k': recruit slot 6
      orderRecruitSlot(6);
      return;
    }
    case 0x41131e: {                                    // 'L' / 'l': recruit slot 5
      orderRecruitSlot(5);
      return;
    }
    case 0x4113a6: {                                    // 'C' / 'c': recruit slot 7
      orderRecruitSlot(7);
      return;
    }
    case 0x41142e: {                                    // 'I' / 'i': Ctrl → rank window, else recruit slot 8
      if (isKeyDown(VK_CONTROL)) {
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
      orderRecruitSlot(8);
      return;
    }
    case 0x4114cb: {                                    // 'G' / 'g': Ctrl → money window, else large button 0
      if (isKeyDown(VK_CONTROL)) {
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
      armLargeButton(0, CURSOR.GOTO);
      return;
    }
    case 0x411594: {                                    // 'A' / 'a': Ctrl → ally window, else large button 1
      if (isKeyDown(VK_CONTROL)) {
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
      armLargeButton(1, CURSOR.ATTACK);
      return;
    }
    case 0x411660: {                                    // 'E' / 'e': large button 2
      armLargeButton(2, CURSOR.PROTECT);
      return;
    }
    case 0x411717: {                                    // 'O' / 'o': large button 5
      armLargeButton(5, CURSOR.GOTO);
      return;
    }
    case 0x4117ce: {                                    // 'D' / 'd': large button 4, issued to the unit directly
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
    case 0x411883: {                                    // 'R' / 'r'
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
    case 0x41194a: {                                    // '0'..'9': unit groups
      const groupIdx = (keyCode & 0xffff) + -0x30;
      if (isKeyDown(VK_CONTROL)) {
        // Ctrl held: assign the selection to group groupIdx.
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
      // no Ctrl: select group groupIdx.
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
    case 0x411b54:                                      // keys 0x3a..0x40, 'F', 'J', 'N', 'Q', 0x55..0x60, 'f', 'j', 'n', 'q'
      return;
  }
}
