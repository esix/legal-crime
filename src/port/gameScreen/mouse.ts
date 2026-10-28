// Game screen mouse handlers: button presses and releases, and mouse moves over the map, minimap, HUD panels,
// menu and sub-windows. CURSOR_BY_COMMAND is a jump table of the original (block addresses, used as
// state-machine states).
// <imports>
import { G } from "../../runtime/globals.ts";
import { highInt16, int16, pack16, setHi16, setLo16, uge, ugt, uint16, ult } from "../../runtime/mem.ts";
import { VK_SHIFT } from "../../runtime/winsdk.ts";
import { playGameSound } from "../app.ts";
import { CAllyWindow, CInfoWindow, CMessageSendWindow, CMoneyWindow, CObjectActionCommand, CRankWindow, CTileSet, INFO_WINDOW_MODE } from "../classes.ts";
import { crtOperatorDelete } from "../crt.ts";
import { readTickCount } from "../gameTime.ts";
import { BUILDING_COMMAND, CURSOR } from "../hudIds.ts";
import { KIND, LIST_OP, UNIT_TYPE, WORLD_LIST } from "../ids.ts";
import { isKeyDown } from "../keyState.ts";
import { SOUND } from "../soundIds.ts";
import { TEXT_GROUP } from "../textGroups.ts";
import { rebalanceSliders } from "./budget.ts";
import { FIRST_SMALL_BUTTON, HUD, MENU_ITEMS, SLIDERS, SLIDER_HIT_RECTS } from "./layout.ts";
import { cellToScreen, centerViewOnCell, findObjectAtScreen } from "./mapView.ts";
import { selectOnly, toggleObjectSelection } from "./selection.ts";
// </imports>
import type { CBusinessBuilding, CGameScreen, CHotelHQ, CLocalPlayer, CStaticObject } from "../classes.ts";

// Mouse click on a large button: the cursor of the armed command, by unit command id - 1 (ids 1..6; the original's
// jump table at 0x4771e8 holds the address of each setCursor call). Any other id shows CURSOR.GOTO.
const CURSOR_BY_COMMAND = [CURSOR.ATTACK, CURSOR.PROTECT, CURSOR.GOTO, CURSOR.ATTACK, CURSOR.GOTO, CURSOR.ATTACK];

// The shared tails of the original (0x412421, 0x412884, 0x412ee7), called by the click handlers below.

// Deletes the CInfoWindow (or 0) and returns 1.
function discardInfoWindow(infoWindow: CInfoWindow | 0) {
  if (infoWindow) {
    infoWindow.releaseSurface();
    crtOperatorDelete(infoWindow);
  }
  return 1;
}

// No command armed: scrolls the map view to the clicked cell; returns 0.
function scrollToClickedCell(screen: CGameScreen, clickCell: number) {
  playGameSound(SOUND.CLICK, 0);
  centerViewOnCell(screen, clickCell);
  return 0;
}

// Clears the armed command and marks the object at the target cell; returns 0.
function markTargetCell(screen: CGameScreen, clickCell: number) {
  screen.armedCommand = -1;
  screen.markedObject = screen.world.getObjectById(screen.world.getCellObjectId(clickCell)) as CStaticObject;
  screen.markerAnimFrame = 0;
  return 0;
}

// onLeftButtonDown, part 1: an open sub-window takes the click. Returns true when one is open.
function clickOpenWindow(screen: CGameScreen, mouseX: number, mouseY: number): boolean {
  if (screen.infoWindow) {
    if (screen.infoWindow.handleMouseDown(mouseX, mouseY) !== 0) {
      if (screen.infoWindow) {
        screen.infoWindow.releaseSurface();
        crtOperatorDelete(screen.infoWindow);
      }
      screen.infoWindow = 0;
    }
    return true;
  }
  if (screen.allyWindow !== 0) {
    if (screen.allyWindow.handleMouseDown(mouseX, mouseY) !== 0) {
      if (screen.allyWindow) {
        screen.allyWindow.destroyAllyWin();
        crtOperatorDelete(screen.allyWindow);
      }
      screen.allyWindow = 0;
    }
    return true;
  }
  if (screen.messageSendWindow !== 0) {
    if (screen.messageSendWindow.handleMouseDown(mouseX, mouseY) !== 0) {
      if (screen.messageSendWindow) {
        screen.messageSendWindow.destroyMessSend();
        crtOperatorDelete(screen.messageSendWindow);
      }
      screen.messageSendWindow = 0;
    }
    return true;
  }
  if (screen.rankWindow !== 0) {
    if (screen.rankWindow.handleMouseDown(mouseX, mouseY) !== 0) {
      if (screen.rankWindow) {
        screen.rankWindow.releaseSurface();
        crtOperatorDelete(screen.rankWindow);
      }
      screen.rankWindow = 0;
    }
    return true;
  }
  if (screen.moneyWindow !== 0) {
    if (screen.moneyWindow.handleMouseDown(mouseX, mouseY) !== 0) {
      if (screen.moneyWindow) {
        screen.moneyWindow.destroyMoneyWin();
        crtOperatorDelete(screen.moneyWindow);
      }
      screen.moneyWindow = 0;
    }
    return true;
  }

  return false;
}

// onLeftButtonDown, part 2: the menu button and the items of the open game menu. Returns the click's result, or
// null when the click is not on them.
function clickGameMenu(screen: CGameScreen, x: number, y: number, menuHover: number): number | null {
  // the menu button (signed compares)
  if (x >= HUD.menuButton.left && x <= HUD.menuButton.right && y >= HUD.menuButton.top && y <= HUD.menuButton.bottom) {
    if (menuHover >= 0) {
      return 0;
    }
    screen.hoveredMenuButton = 0;
    return 0;
  }

  const noButton = -1;
  const menuOpen = (menuHover > noButton) ? 1 : 0;
  // menu item: allies
  if (menuHover > noButton && x >= MENU_ITEMS.allies.left && x <= MENU_ITEMS.allies.right && y >= MENU_ITEMS.allies.top && y <= MENU_ITEMS.allies.bottom) {
    screen.hoveredMenuButton = noButton;
    // (the original first deletes an open allyWindow here; there is none: an open window takes the click above)
    screen.allyWindow = new CAllyWindow().initAllyWin(screen.world);
    if (!screen.allyWindow) {
      return 0;
    }
    if (screen.allyWindow.openWindow() !== 0) {
      return 0;
    }
    if (screen.allyWindow) {
      screen.allyWindow.destroyAllyWin();
      crtOperatorDelete(screen.allyWindow);
    }
    screen.allyWindow = 0;
    return 0;
  }
  // menu item: rank
  if (menuOpen !== 0 && x >= MENU_ITEMS.rank.left && x <= MENU_ITEMS.rank.right && y >= MENU_ITEMS.rank.top && y <= MENU_ITEMS.rank.bottom) {
    screen.hoveredMenuButton = noButton;
    // (the original first deletes an open rankWindow here; there is none: an open window takes the click above)
    screen.rankWindow = new CRankWindow().initGameRank(screen.world);
    if (!screen.rankWindow) {
      return 0;
    }
    if (screen.rankWindow.openWindow() !== 0) {
      return 0;
    }
    if (screen.rankWindow) {
      screen.rankWindow.releaseSurface();
      crtOperatorDelete(screen.rankWindow);
    }
    screen.rankWindow = 0;
    return 0;
  }
  // menu item: message
  if (menuOpen !== 0 && x >= MENU_ITEMS.message.left && x <= MENU_ITEMS.message.right && y >= MENU_ITEMS.message.top && y <= MENU_ITEMS.message.bottom) {
    screen.hoveredMenuButton = noButton;
    // (the original first deletes an open messageSendWindow here; there is none: an open window takes the click above)
    screen.messageSendWindow = new CMessageSendWindow().initMessSend(screen.world);
    if (!screen.messageSendWindow) {
      return 0;
    }
    if (screen.messageSendWindow.openWindow() !== 0) {
      return 0;
    }
    if (screen.messageSendWindow) {
      screen.messageSendWindow.destroyMessSend();
      crtOperatorDelete(screen.messageSendWindow);
    }
    screen.messageSendWindow = 0;
    return 0;
  }
  // menu item: money
  if (menuOpen !== 0 && x >= MENU_ITEMS.money.left && x <= MENU_ITEMS.money.right && y >= MENU_ITEMS.money.top && y <= MENU_ITEMS.money.bottom) {
    screen.hoveredMenuButton = noButton;
    // (the original first deletes an open moneyWindow here; there is none: an open window takes the click above)
    screen.moneyWindow = new CMoneyWindow().initMoneyWin(screen.world);
    if (!screen.moneyWindow) {
      return 0;
    }
    if (screen.moneyWindow.openWindow() !== 0) {
      return 0;
    }
    if (screen.moneyWindow) {
      screen.moneyWindow.destroyMoneyWin();
      crtOperatorDelete(screen.moneyWindow);
    }
    screen.moneyWindow = 0;
    return 0;
  }
  // menu item: help
  if (menuOpen !== 0 && x >= MENU_ITEMS.help.left && x <= MENU_ITEMS.help.right && y >= MENU_ITEMS.help.top && y <= MENU_ITEMS.help.bottom) {
    screen.hoveredMenuButton = noButton;
    screen.openInfoWindow(1);
    return 0;
  }
  // menu item: restart
  if (menuOpen !== 0 && x >= MENU_ITEMS.restart.left && x <= MENU_ITEMS.restart.right && y >= MENU_ITEMS.restart.top && y <= MENU_ITEMS.restart.bottom) {
    if (screen.world.isCommandRelayEnabled() === 0) {
      screen.hoveredMenuButton = noButton;
      const confirmWindow = new CInfoWindow().initInfoWindow(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x52), 2);   // "Exit game"
      if (!confirmWindow) {
        return discardInfoWindow(confirmWindow);
      }
      if (confirmWindow.openWindow() === 0) {
        return discardInfoWindow(confirmWindow);
      }
      confirmWindow.setBodyLine(0, G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x53));   // "Exit game!"
      confirmWindow.setBodyLine(4, G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x54));   // "** Are you sure? **"
      G.app.replaceInfoWindow(confirmWindow, INFO_WINDOW_MODE.RESTART_EPISODE);
      return 0;
    }
  }
  // menu item: quit
  if (menuHover > noButton && x >= MENU_ITEMS.quit.left && x <= MENU_ITEMS.quit.right && y >= MENU_ITEMS.quit.top && y <= MENU_ITEMS.quit.bottom) {
    screen.hoveredMenuButton = noButton;
    const confirmWindow = new CInfoWindow().initInfoWindow(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x52), 2);   // "Exit game"
    if (!confirmWindow) {
      return discardInfoWindow(confirmWindow);
    }
    if (confirmWindow.openWindow() === 0) {
      return discardInfoWindow(confirmWindow);
    }
    confirmWindow.setBodyLine(0, G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x53));   // "Exit game!"
    confirmWindow.setBodyLine(4, G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x54));   // "** Are you sure? **"
    G.app.replaceInfoWindow(confirmWindow, INFO_WINDOW_MODE.LEAVE_GAME);
    return 0;
  }
  return null;
}

// onLeftButtonDown, part 3: a click below the map view (y > HUD.minimap.top): the recruit buttons, the budget
// sliders, the large command buttons and the minimap.
function clickLowerHud(screen: CGameScreen, x: number, y: number, localPlayer: CLocalPlayer | 0): number {
  // ---- lower HUD panel / minimap ----
  // the recruit panel: the small (recruit) buttons
  if (x >= HUD.recruitPanel.left && x <= HUD.recruitPanel.right && y >= HUD.recruitPanel.top && y <= HUD.recruitPanel.bottom) {
    return clickRecruitPanel(screen, x, y, localPlayer);
  }
  // the budget panel: the sliders
  if (x >= HUD.budgetPanel.left && x <= HUD.budgetPanel.right && y >= HUD.budgetPanel.top && y <= HUD.budgetPanel.bottom) {
    return clickBudgetSliders(screen, x, y);
  }
  // the selection panel: the large command buttons
  if (x >= HUD.selectionPanel.left && x <= HUD.selectionPanel.right && y >= HUD.selectionPanel.top && y <= HUD.selectionPanel.bottom) {
    return clickCommandButtons(screen, x, y);
  }
  // the minimap
  return clickMinimap(screen, x, y);
}

// clickLowerHud, the recruit panel: a click on the pending recruit's button cancels it, a click on another small
// button orders that recruit.
function clickRecruitPanel(screen: CGameScreen, x: number, y: number, localPlayer: CLocalPlayer | 0): number {
  const recruitSlot = screen.recruitButtonSlot;
  if (!(recruitSlot < 0)) {
    if (screen.hudButtons[FIRST_SMALL_BUTTON + recruitSlot].containsPoint((screen.sprites as CTileSet), x, y, 1) !== 0) {
      if (!localPlayer) {
        return 0;
      }
      if (localPlayer.findRecruitBase() === 0) {
        return 0;
      }
      screen.recruitButtonSlot = -1;
      screen.recruitIconSprite = -1;
      const command = new CObjectActionCommand().initObjectActionCommand(screen.world, localPlayer.findRecruitBase() as CBusinessBuilding | CHotelHQ,
        BUILDING_COMMAND.CANCEL_RECRUIT);
      screen.world.issueCommand(command);
      playGameSound(SOUND.CLICK, 0);
      return 0;
    }
  }
  let slot = 0;
  const hasPlayer = (localPlayer !== 0) ? 1 : 0;
  let k = 0;
  do {
    const slotBtn = screen.hudButtons[FIRST_SMALL_BUTTON + k];
    if (slotBtn.containsPoint((screen.sprites as CTileSet), x, y, 0) !== 0) {
      if (hasPlayer !== 0) {
        screen.recruitButtonSlot = slot;
        screen.recruitIconSprite = (screen.hudButtons[FIRST_SMALL_BUTTON + k].getSpriteIndex() + 1) | 0;
        const commandCode = screen.hudButtons[FIRST_SMALL_BUTTON + k].getCommandCode();
        // getCommandCode returns only 16 bits (the original's upper half is stale); every possible callee reads only
        // the low 16 bits.
        (localPlayer as CLocalPlayer).orderRecruit(commandCode);
        screen.recruitOrderTick = readTickCount() >>> 0;
      }
      playGameSound(SOUND.CLICK, 0);
      screen.hudButtons[FIRST_SMALL_BUTTON + k].setPressed(1);
    } else {
      slotBtn.setPressed(0);
    }
    k = k + 1;
    slot = (slot + 1) | 0;
  } while (!uge(slot, 0xc));
  return 0;
}

// clickLowerHud, the budget panel: a click on a slider sets its value and rebalances the others.
function clickBudgetSliders(screen: CGameScreen, x: number, y: number): number {
  let sliderIndex = 0;                                            // index into SLIDER_HIT_RECTS
  for (;;) {
    // hit test against slider entry {left, top, right, bottom} (signed)
    const rect = SLIDER_HIT_RECTS[sliderIndex];
    if (!(rect.left > x) && !(x > rect.right) && !(y < rect.top) && !(y > rect.bottom)) {
      screen.activeSlider = sliderIndex;
      const value = (x - rect.left) | 0;
      // Original bug: the original writes past the end of sliderValues (int32[5]) for table entry 5
      // (MENU_ITEMS.restart {5, 93, 96, 107}). Not reachable from the budget panel (x >= 507).
      screen.sliderValues[sliderIndex] = value;
      rebalanceSliders(screen, screen.activeSlider, 1);
      return 0;
    }
    sliderIndex = sliderIndex + 1;
    if (sliderIndex >= SLIDER_HIT_RECTS.length) {
      return 0;
    }
  }
}

// clickLowerHud, the selection panel: a click on a large button arms its command (it needs a target cell) or issues
// it to every selected object at once.
function clickCommandButtons(screen: CGameScreen, x: number, y: number): number {
  let shouldDisarm = 1;
  const selection = screen.selectionList;
  let btnOffset = 0;                                                // byte offset k*0x78
  let k = 0;
  do {
    const cmdBtn = screen.hudButtons[k];
    if (cmdBtn.containsPoint((screen.sprites as CTileSet), x, y, 0) !== 0) {
      let unit = screen.selectionList.seek(LIST_OP.FIRST, 0);
      if (!unit) {
        return 0;
      }
      const btn = screen.hudButtons[k];
      const commandCode = btn.getCommandCode();
      // getCommandCode returns only 16 bits (the original's upper half is stale); every possible callee reads only
      // the low 16 bits.
      if (unit.needsTargetCell(commandCode) !== 0) {
        playGameSound(SOUND.CLICK, 0);
        btn.setPressed(1);
        const armedCode = btn.getCommandCode();
        screen.armedCommand = int16(armedCode);
        const cursorIndex = int16(armedCode) - 1;
        G.app.setCursor(ugt(cursorIndex, 5) ? CURSOR.GOTO : CURSOR_BY_COMMAND[cursorIndex]);
        shouldDisarm = 0;
      } else {
        if (unit !== 0) {
          const issueBtn = screen.hudButtons[k];
          do {
            // getCommandCode returns only 16 bits (the original's upper half is stale); every possible callee reads only
            // the low 16 bits.
            unit.issueCommand(issueBtn.getCommandCode());
            unit = selection.seek(LIST_OP.NEXT, 0);
          } while (unit);
        }
        screen.armedCommand = -1;
        G.app.setCursor(CURSOR.ARROW);
        screen.hudButtons[k].setPressed(1);
      }
    } else {
      cmdBtn.setPressed(0);
    }
    btnOffset = (btnOffset + 0x78) | 0;
    k = k + 1;
  } while (ult(btnOffset, 0x2d0));
  if (shouldDisarm === 0) {
    return 0;
  }
  screen.armedCommand = -1;
  G.app.setCursor(CURSOR.ARROW);
  return 0;
}

// clickLowerHud, the minimap: scrolls the view to the clicked cell, or issues the armed command there.
function clickMinimap(screen: CGameScreen, x: number, y: number): number {
  if (x < HUD.minimap.left) {
    return 0;
  }
  if (x > HUD.minimap.right) {
    return 0;
  }
  if (y < HUD.minimap.top) {
    return 0;
  }
  if (y > HUD.minimap.bottom) {
    return 0;
  }
  const minimapLeft = HUD.minimap.left;
  const minimapTop = HUD.minimap.top;
  const minimapRight = HUD.minimap.right;
  const minimapBottom = HUD.minimap.bottom;
  let clickCell = 0;                                                  // both halves are written below before any read
  if (!(int16(screen.world.getMapWidth()) > 0x64)) {
    // ---- map width <= 100 ----
    const minimapWidth = (minimapRight - minimapLeft) | 0;
    const diamondSize = (int16(screen.world.getMapWidth()) + int16(screen.world.getMapHeight())) | 0;
    const margin = (((minimapWidth - diamondSize) | 0) / 2) | 0;
    const diamondTop = (((((((minimapBottom - minimapTop) | 0) - diamondSize) | 0) / 2) | 0) + minimapTop) | 0;
    const localY = (y - diamondTop) | 0;
    const localX = (x - ((margin + minimapLeft) | 0)) | 0;
    if (localX >= diamondSize) {
      return 0;
    }
    if (localY >= diamondSize) {
      return 0;
    }
    if (int16(screen.world.getMapHeight()) > localY) {
      const fromLeftEdge = (int16(screen.world.getMapHeight()) - localY) | 0;
      const half = (((localX - fromLeftEdge) | 0) / 2) | 0;
      const cellYWord = (localY - half) | 0;
      clickCell = setHi16(clickCell, cellYWord);
      clickCell = setLo16(clickCell, (localY - cellYWord) | 0);
    } else {
      const overflow = (localY - (int16(screen.world.getMapHeight()) - 1)) | 0;
      // only its low 16 bits reach the stores below
      const mapHeight = screen.world.getMapHeight();
      const half = (((localX - overflow) | 0) / 2) | 0;
      const cellYWord = (mapHeight - half) | 0;
      clickCell = setHi16(clickCell, cellYWord);
      clickCell = setLo16(clickCell, (localY - cellYWord) | 0);
    }
    // clamp negative halves to 0
    if (int16(clickCell) < 0) {
      clickCell = setLo16(clickCell, 0);
    }
    if (highInt16(clickCell) < 0) {
      clickCell = setHi16(clickCell, 0);
    }
    if (!(int16(screen.world.getMapWidth()) > int16(clickCell))) {
      clickCell = setLo16(clickCell, (screen.world.getMapWidth() + 0xffff) | 0);
    }
    if (!(int16(screen.world.getMapHeight()) > highInt16(clickCell))) {
      clickCell = setHi16(clickCell, (screen.world.getMapHeight() + 0xffff) | 0);
    }
    const cellX = int16(clickCell);
    if (cellX < 0) {
      return 0;
    }
    const cellY = highInt16(clickCell);
    if (cellY < 0) {
      return 0;
    }
    if (int16(screen.world.getMapWidth()) <= int16(clickCell)) {
      return 0;
    }
    if (int16(screen.world.getMapHeight()) <= cellY) {
      return 0;
    }
    if (screen.armedCommand === -1) {
      return scrollToClickedCell(screen, clickCell);
    }
    G.app.setCursor(CURSOR.ARROW);
    const selList = screen.selectionList;
    let unit = selList.seek(LIST_OP.FIRST, 0);
    while (unit) {
      // armedCommand is passed as the command id here; for a map wider than 100 cells the original instead uses it
      // as a HUD button index (below)
      unit.issueCommandAtCell(screen.armedCommand, clickCell);
      unit = selList.seek(LIST_OP.NEXT, 0);
    }
    return markTargetCell(screen, clickCell);
  }
  // ---- map width > 100 ----
  const minimapWidth = (minimapRight - minimapLeft) | 0;
  const diamondSize = int16(screen.world.getMapWidth());
  const margin = (((minimapWidth - diamondSize) | 0) / 2) | 0;
  const diamondTop = (((((((minimapBottom - minimapTop) | 0) - diamondSize) | 0) / 2) | 0) + minimapTop) | 0;
  let localY = (y - diamondTop) | 0;
  let localX = (x - ((margin + minimapLeft) | 0)) | 0;
  if (localX >= diamondSize) {
    return 0;
  }
  if (localY >= diamondSize) {
    return 0;
  }
  localX = (localX + localX) | 0;
  localY = (localY + localY) | 0;
  if (int16(screen.world.getMapHeight()) > localY) {
    const fromLeftEdge = (int16(screen.world.getMapHeight()) - localY) | 0;
    const half = (((localX - fromLeftEdge) | 0) / 2) | 0;
    const cellYWord = (localY - half) | 0;
    clickCell = setHi16(clickCell, cellYWord);
    clickCell = setLo16(clickCell, (localY - cellYWord) | 0);
  } else {
    const overflow = (localY - (int16(screen.world.getMapHeight()) - 1)) | 0;
    // only its low 16 bits reach the stores below
    const mapHeight = screen.world.getMapHeight();
    const half = (((localX - overflow) | 0) / 2) | 0;
    const cellYWord = (mapHeight - half) | 0;
    clickCell = setHi16(clickCell, cellYWord);
    clickCell = setLo16(clickCell, (localY - cellYWord) | 0);
  }
  // clamp negative halves to 0
  if (int16(clickCell) < 0) {
    clickCell = setLo16(clickCell, 0);
  }
  if (highInt16(clickCell) < 0) {
    clickCell = setHi16(clickCell, 0);
  }
  if (!(int16(screen.world.getMapWidth()) > int16(clickCell))) {
    clickCell = setLo16(clickCell, (screen.world.getMapWidth() + 0xffff) | 0);
  }
  if (!(int16(screen.world.getMapHeight()) > highInt16(clickCell))) {
    clickCell = setHi16(clickCell, (screen.world.getMapHeight() + 0xffff) | 0);
  }
  const cellX = int16(clickCell);
  if (cellX < 0) {
    return 0;
  }
  const cellY = highInt16(clickCell);
  if (cellY < 0) {
    return 0;
  }
  if (int16(screen.world.getMapWidth()) <= int16(clickCell)) {
    return 0;
  }
  if (int16(screen.world.getMapHeight()) <= cellY) {
    return 0;
  }
  if (screen.armedCommand === -1) {
    return scrollToClickedCell(screen, clickCell);
  }
  G.app.setCursor(CURSOR.ARROW);
  const selList = screen.selectionList;
  let unit = selList.seek(LIST_OP.FIRST, 0);
  if (!unit) {
    return markTargetCell(screen, clickCell);
  }
  do {
    // the original uses armedCommand as a HUD button index here and issues that button's command (see the
    // declaration in CGameScreen)
    const bi = int16(screen.armedCommand);
    // Original bug: an index outside 0..17 addresses memory outside the 18 hudButtons elements; the port throws.
    if (bi < 0 || bi >= 18) throw new Error('clickLowerHud: hudButtons index ' + bi + ' is outside its 18 elements');
    const commandCode = screen.hudButtons[bi].getCommandCode();
    // getCommandCode returns only 16 bits (the original's upper half is stale); every possible callee reads only
    // the low 16 bits.
    unit.issueCommandAtCell(commandCode, clickCell);
    unit = selList.seek(LIST_OP.NEXT, 0);
  } while (unit);
  return markTargetCell(screen, clickCell);
}

// onLeftButtonDown, part 4: a message icon, then the map view: start a rubber band, or issue the armed command at
// the clicked object.
function clickMapView(screen: CGameScreen, x: number, y: number): number {
  // click on a message icon
  if (!(x <= 5) && !(x >= 0x15) && !(y <= HUD.menuButton.bottom)) {
    const row = (((y - HUD.menuButton.bottom) | 0) / 0x10) | 0;
    const messageCell = screen.messageLog.getMessageCell(row);
    if (!(int16(messageCell) < 0) && !(highInt16(messageCell) < 0)) {
      centerViewOnCell(screen, messageCell);
      selectOnly(screen, screen.world.getObjectById(screen.world.getCellObjectId(messageCell)) as CStaticObject);
      return 0;
    }
  }
  if (x < screen.mapViewLeft) {
    return 0;
  }
  if (((screen.mapViewLeft + screen.mapViewWidth) | 0) <= x) {
    return 0;
  }
  if (y < screen.mapViewTop) {
    return 0;
  }
  if (((screen.mapViewTop + screen.mapViewHeight) | 0) <= y) {
    return 0;
  }
  if (screen.armedCommand === -1) {
    screen.rubberBandState = 1;
    screen.rubberBandStartX = x;
    screen.rubberBandStartY = y;
    screen.rubberBandEndX = x;
    screen.rubberBandEndY = y;
    return 0;
  }
  const target = findObjectAtScreen(screen, x, y, 1);
  if (!target) {
    return 0;
  }
  G.app.setCursor(CURSOR.ARROW);
  const clickCell = target.getPosition();
  const selList = screen.selectionList;
  let unit = selList.seek(LIST_OP.FIRST, 0);
  if (!unit) {
    return markTargetCell(screen, clickCell);
  }
  do {
    // armedCommand is passed as the command id here, as on the minimap of a map up to 100 cells wide
    unit.issueCommandAtCell(screen.armedCommand, clickCell);
    unit = selList.seek(LIST_OP.NEXT, 0);
  } while (unit);
  return markTargetCell(screen, clickCell);
}

// Original: sub_411f84 at 0x411f84
// Only the low 16 bits of mouseX/mouseY are used. Returns 0, or 1 when the CInfoWindow could not be
// created/initialised.
/** Left-click handler for HUD, minimap and map; returns 1 if the info window failed, else 0. */
export function onLeftButtonDown(screen: CGameScreen, mouseX: number, mouseY: number) {
  // (One function in the original; its parts are the click* functions above, tried in the original order.)
  const localPlayer = screen.world.getLocalPlayer();
  const menuHover = screen.hoveredMenuButton;
  if (clickOpenWindow(screen, mouseX, mouseY)) {
    return 0;
  }
  const x = uint16(mouseX);
  const y = uint16(mouseY);
  const menuResult = clickGameMenu(screen, x, y, menuHover);
  if (menuResult !== null) {
    return menuResult;
  }
  if (screen.isSyncWindowShown !== 0) {
    return 0;
  }
  if (screen.isBannerShown !== 0) {
    return 0;
  }
  screen.hoveredMenuButton = -1;
  if (y > HUD.minimap.top) {
    return clickLowerHud(screen, x, y, localPlayer);
  }
  return clickMapView(screen, x, y);
}

// Original: sub_413350 at 0x413350
// Only the low 16 bits of mouseX/mouseY are used.
// Mouse button up: forwards to an open sub-window, or ends a rubber-band selection (rubberBandState == 2)
// or a click (rubberBandState == 1). Returns 0 on every path.
/** Mouse-up: forwards to a sub-window or finishes a rubber-band selection or click; returns 0. */
export function onMouseButtonUp(screen: CGameScreen, mouseX: number, mouseY: number, keyFlags: number) {
  const mx = uint16(mouseX);
  let selectedAny = 0;
  const allyWindow = screen.allyWindow;
  if (allyWindow !== 0) {
    // reads only the low 16 bits of both
    allyWindow.handleMouseUp(mx, mouseY);
    return 0;
  }
  if (screen.messageSendWindow !== 0) {
    screen.messageSendWindow.handleMouseUp(mx, mouseY);
    return 0;
  }
  if (screen.rankWindow !== 0) {
    return 0;
  }
  if (screen.infoWindow !== 0) {
    return 0;
  }
  if (screen.moneyWindow !== 0) {
    screen.moneyWindow.handleMouseUp(mx, mouseY);
    return 0;
  }
  if (screen.isSyncWindowShown !== 0) {
    return 0;
  }
  if (screen.isBannerShown !== 0) {
    return 0;
  }
  if (screen.activeSlider > -1) {
    let value = (mx - SLIDERS[0].left) | 0;
    if (value < 0) {
      value = 0;
    }
    const sliderMax = (SLIDERS[0].right - SLIDERS[0].left) | 0;
    if (sliderMax < value) {
      value = sliderMax;
    }
    screen.sliderValues[screen.activeSlider] = value;
    rebalanceSliders(screen, screen.activeSlider, 1);
    screen.activeSlider = -1;
  }
  // inside the view rectangle?
  let inView = false;
  if (!(mx < screen.mapViewLeft)) {
    if (!(((screen.mapViewLeft + screen.mapViewWidth) | 0) <= mx)) {
      const y = uint16(mouseY);
      if (!(y < screen.mapViewTop)) {
        if (((screen.mapViewTop + screen.mapViewHeight) | 0) > y) {
          inView = true;
        }
      }
    }
  }
  if (!inView) {
    if (screen.rubberBandState !== 2) {
      screen.rubberBandState = 0;
      return 0;
    }
  }
  const state = screen.rubberBandState;
  if (state === 1) {
    let clicked = findObjectAtScreen(screen, mx, uint16(mouseY), 0);
    if (clicked !== 0) {
      let canAddToSelection = 0;
      const firstSel = screen.selectionList.seek(LIST_OP.FIRST, 0);
      if (firstSel === 0) {
        canAddToSelection = 1;
      } else if (firstSel.isMobileObject() !== 0) {
        const t = firstSel.getOwner();
        if (t === screen.world.getLocalPlayer()) {
          canAddToSelection = 1;
        }
      }
      if (canAddToSelection !== 0 && clicked.isMobileObject() !== 0) {
        const t = clicked.getOwner();
        if (t === screen.world.getLocalPlayer()) {
          canAddToSelection = 1;
        } else {
          canAddToSelection = 0;
        }
      } else {
        canAddToSelection = 0;
      }
      if (clicked.getKind() === KIND.ROAD || clicked.getKind() === KIND.EMPTY_LOT) {
        canAddToSelection = 0;
        clicked = 0;
      }
      if ((keyFlags & 4) !== 0 && canAddToSelection !== 0) {
        toggleObjectSelection(screen, clicked);
      } else {
        selectOnly(screen, clicked);
      }
    }
    screen.rubberBandState = 0;
    return 0;
  }
  if (state !== 2) {
    screen.rubberBandState = 0;
    return 0;
  }
  // rubber-band end point, clamped to the view rectangle
  screen.rubberBandEndX = mx;
  if (mx < screen.mapViewLeft) {
    screen.rubberBandEndX = screen.mapViewLeft;
  }
  const viewRight = (screen.mapViewLeft + screen.mapViewWidth) | 0;
  if (viewRight < screen.rubberBandEndX) {
    screen.rubberBandEndX = viewRight;
  }
  const my = uint16(mouseY);
  screen.rubberBandEndY = my;
  if (my < screen.mapViewTop) {
    screen.rubberBandEndY = screen.mapViewTop;
  }
  const viewBottom = (screen.mapViewTop + screen.mapViewHeight) | 0;
  if (viewBottom < screen.rubberBandEndY) {
    screen.rubberBandEndY = viewBottom;
  }
  // order the corners
  const startX = screen.rubberBandStartX;
  const endX = screen.rubberBandEndX;
  if (startX > endX) {
    screen.rubberBandStartX = endX;
    screen.rubberBandEndX = startX;
  }
  const startY = screen.rubberBandStartY;
  const endY = screen.rubberBandEndY;
  if (startY > endY) {
    screen.rubberBandStartY = endY;
    screen.rubberBandEndY = startY;
  }
  // convert from screen to map coordinates (+ scroll - view origin)
  screen.rubberBandStartX = (screen.rubberBandStartX + ((screen.scrollX - screen.mapViewLeft) | 0)) | 0;
  screen.rubberBandEndX = (screen.rubberBandEndX + ((screen.scrollX - screen.mapViewLeft) | 0)) | 0;
  screen.rubberBandStartY = (screen.rubberBandStartY + ((screen.scrollY - screen.mapViewTop) | 0)) | 0;
  screen.rubberBandEndY = (screen.rubberBandEndY + ((screen.scrollY - screen.mapViewTop) | 0)) | 0;
  const units = screen.world.getCategoryList(WORLD_LIST.LOCAL_CHARACTERS);
  let unit = units.seek(LIST_OP.FIRST, 0);
  if (unit !== 0) {
    do {
      const { x: screenX, y: screenY } = cellToScreen(screen, unit.getPosition());
      if (screen.rubberBandStartX < screenX
          && screen.rubberBandEndX > screenX
          && screen.rubberBandStartY < screenY
          && ((unit.getPickHeight() + screen.rubberBandEndY) | 0) > screenY
          && unit.getUnitType() !== UNIT_TYPE.COLLECTOR) {
        if (selectedAny !== 0) {
          toggleObjectSelection(screen, unit);
        } else {
          selectedAny = 1;
          selectOnly(screen, unit);
        }
      }
      unit = units.seek(LIST_OP.NEXT, 0);
    } while (unit !== 0);
  }
  screen.rubberBandState = 0;
  return 0;
}

// Original: sub_413a04 at 0x413a04
// Only the low 16 bits of mouseX/mouseY are used.
// Mouse move: forwards to an open sub-window, else updates the menu hover zone (hoveredMenuButton), the hovered
// HUD button (tooltipButtonIndex), the rubber band and the edge-scroll directions.
// The only caller ignores the result; the port returns the sub-window handler's result, else nothing (the
// original leaves a stale register value).
/** Mouse move: updates cursor zone, hovered button, rubber band and edge-scroll flags. */
export function onMouseMove(screen: CGameScreen, mouseX: number, mouseY: number) {
  const mx = uint16(mouseX);
  const infoWindow = screen.infoWindow;
  if (infoWindow !== 0) {
    return infoWindow.handleMouseMove(mx, mouseY);
  }
  if (screen.allyWindow !== 0) {
    return screen.allyWindow.handleMouseMove(mx, mouseY);
  }
  if (screen.messageSendWindow !== 0) {
    return screen.messageSendWindow.handleMouseMove(mx, mouseY);
  }
  if (screen.rankWindow !== 0) {
    return screen.rankWindow.handleMouseMove(mx, mouseY);
  }
  if (screen.moneyWindow !== 0) {
    return screen.moneyWindow.handleMouseMove(mx, mouseY);
  }
  if (screen.hoveredMenuButton > -1) {
    screen.hoveredMenuButton = 0;
    const y = uint16(mouseY);
    // zone 1 = allies (inclusive bounds, signed)
    if (!(mx < MENU_ITEMS.allies.left) && !(mx > MENU_ITEMS.allies.right)
        && !(y < MENU_ITEMS.allies.top) && !(y > MENU_ITEMS.allies.bottom)) {
      screen.hoveredMenuButton = 1;
    }
    // zone 2 = message
    if (!(mx < MENU_ITEMS.message.left) && !(mx > MENU_ITEMS.message.right)
        && !(y < MENU_ITEMS.message.top) && !(y > MENU_ITEMS.message.bottom)) {
      screen.hoveredMenuButton = 2;
    }
    // zone 3 = rank
    if (!(mx < MENU_ITEMS.rank.left) && !(mx > MENU_ITEMS.rank.right)
        && !(y < MENU_ITEMS.rank.top) && !(y > MENU_ITEMS.rank.bottom)) {
      screen.hoveredMenuButton = 3;
    }
    // zone 4 = money
    if (!(mx < MENU_ITEMS.money.left) && !(mx > MENU_ITEMS.money.right)
        && !(y < MENU_ITEMS.money.top) && !(y > MENU_ITEMS.money.bottom)) {
      screen.hoveredMenuButton = 4;
    }
    // zone 5 = help
    if (!(mx < MENU_ITEMS.help.left) && !(mx > MENU_ITEMS.help.right)
        && !(y < MENU_ITEMS.help.top) && !(y > MENU_ITEMS.help.bottom)) {
      screen.hoveredMenuButton = 5;
    }
    // zone 6 = restart
    if (!(mx < MENU_ITEMS.restart.left) && !(mx > MENU_ITEMS.restart.right)
        && !(y < MENU_ITEMS.restart.top) && !(y > MENU_ITEMS.restart.bottom)) {
      screen.hoveredMenuButton = 6;
    }
    // zone 7 = quit
    if (!(mx < MENU_ITEMS.quit.left) && !(mx > MENU_ITEMS.quit.right)
        && !(y < MENU_ITEMS.quit.top) && !(y > MENU_ITEMS.quit.bottom)) {
      screen.hoveredMenuButton = 7;
    }
  }
  if (screen.isSyncWindowShown !== 0 || screen.isBannerShown !== 0) {
    return; // the original returns a stale value here
  }
  screen.tooltipButtonIndex = -1;
  const cursorY = uint16(mouseY);
  let buttonIndex = 0;
  do {
    if (screen.hudButtons[buttonIndex].containsPoint((screen.sprites as CTileSet), mx, cursorY, 0) !== 0) {
      screen.tooltipButtonIndex = buttonIndex;
    }
    buttonIndex = (buttonIndex + 1) | 0;
  } while (ult(buttonIndex, 6));
  buttonIndex = 6;
  // the small buttons, elements 6..17
  const cursorY2 = uint16(mouseY);
  do {
    if (screen.hudButtons[buttonIndex].containsPoint((screen.sprites as CTileSet), mx, cursorY2, 0) !== 0) {
      screen.tooltipButtonIndex = buttonIndex;
    }
    buttonIndex = (buttonIndex + 1) | 0;
  } while (ult(buttonIndex, 0x12));
  if (screen.activeSlider > -1) {
    let value = (mx - SLIDERS[0].left) | 0;
    if (value < 0) {
      value = 0;
    }
    const sliderMax = (SLIDERS[0].right - SLIDERS[0].left) | 0;
    if (sliderMax < value) {
      value = sliderMax;
    }
    screen.sliderValues[screen.activeSlider] = value;
    rebalanceSliders(screen, screen.activeSlider, 1);
  }
  // inside the view rectangle?
  let inView = false;
  if (!(mx < screen.mapViewLeft)) {
    if (!(((screen.mapViewLeft + screen.mapViewWidth) | 0) <= mx)) {
      const y = uint16(mouseY);
      if (!(y < screen.mapViewTop)) {
        if (!(((screen.mapViewTop + screen.mapViewHeight) | 0) <= y)) {
          inView = true;
        }
      }
    }
  }
  if (inView) {
    // (the original subtracts y from the x end point here; ported as written)
    let distY = (screen.rubberBandEndX - uint16(mouseY)) | 0;
    let distX = (screen.rubberBandStartX - mx) | 0;
    if (distX < 0) {
      distX = (-distX) | 0;
    }
    if (distY < 0) {
      distY = (-distY) | 0;
    }
    if (screen.rubberBandState > 0 && distX > 5 && distY > 5) {
      screen.rubberBandState = 2;
      screen.rubberBandEndX = mx;
      screen.rubberBandEndY = uint16(mouseY);
    }
  } else {
    if (screen.rubberBandState === 2) {
      screen.rubberBandEndX = mx;
      if (mx < screen.mapViewLeft) {
        screen.rubberBandEndX = screen.mapViewLeft;
      }
      const viewRight = (screen.mapViewLeft + screen.mapViewWidth) | 0;
      if (viewRight < screen.rubberBandEndX) {
        screen.rubberBandEndX = viewRight;
      }
      const my = uint16(mouseY);
      screen.rubberBandEndY = my;
      if (my < screen.mapViewTop) {
        screen.rubberBandEndY = screen.mapViewTop;
      }
      const viewBottom = (screen.mapViewTop + screen.mapViewHeight) | 0;
      if (viewBottom < screen.rubberBandEndY) {
        screen.rubberBandEndY = viewBottom;
      }
    } else {
      screen.rubberBandState = 0;
    }
  }
  screen.edgeScrollDirX = -1;
  screen.edgeScrollDirY = -1;
  if (!(mx > 1)) {
    screen.edgeScrollDirX = 0;
  } else if (!(mx < 0x31e)) {
    screen.edgeScrollDirX = 1;
  }
  if (!(uint16(mouseY) > 1)) {
    screen.edgeScrollDirY = 0;
  } else if (!(uint16(mouseY) < 0x256)) {
    screen.edgeScrollDirY = 1;
  }
  return;
}

// Original: sub_413ea2 at 0x413ea2
// Only the low 16 bits of mouseX/mouseY are used.
// Right-button press: when no sub-window is open, orders the selected units to the clicked target (an object
// hit in the map view, or a map cell clicked on the minimap rectangle).
// Divergence: the only caller ignores the result, so the port returns nothing; the original returns what it leaves in
// a register, on several early exits with garbage in the upper 16 bits.
/** Right-click: orders the selected units to the clicked map object or minimap cell. */
export function onRightButtonDown(screen: CGameScreen, mouseX: number, mouseY: number) {
  let shiftHeld = 0;
  if (isKeyDown(VK_SHIFT)) {
    shiftHeld = 1;
  }
  // any sub-window open: return
  if (screen.infoWindow !== 0) return;
  if (screen.allyWindow !== 0) return;
  if (screen.messageSendWindow !== 0) return;
  if (screen.rankWindow !== 0) return;
  if (screen.isSyncWindowShown !== 0) return;
  if (screen.isBannerShown !== 0) return;
  if (screen.moneyWindow !== 0) return;
  const mx = uint16(mouseX);
  if (!(mx < HUD.minimap.left) && !(mx > HUD.minimap.right)
      && !(uint16(mouseY) < HUD.minimap.top) && uint16(mouseY) <= HUD.minimap.bottom) {
    // click on the minimap rectangle
    const rectLeft = HUD.minimap.left;
    const rectTop = HUD.minimap.top;
    const rectRight = HUD.minimap.right;
    const rectBottom = HUD.minimap.bottom;
    const big = int16(screen.world.getMapWidth()) > 0x64;
    let cellX;                                         // target cell x
    let cellY;                                         // target cell y
    let mapSpan;
    if (!big) {
      mapSpan = int16(screen.world.getMapWidth());
      mapSpan = (mapSpan + int16(screen.world.getMapHeight())) | 0;
      const marginX = ((((rectRight - rectLeft) | 0) - mapSpan) | 0) / 2 | 0;
      const diamondTop = ((((((rectBottom - rectTop) | 0) - mapSpan) | 0) / 2 | 0) + rectTop) | 0;
      const relY = (uint16(mouseY) - diamondTop) | 0;
      const relX = (uint16(mouseX) - ((marginX + rectLeft) | 0)) | 0;
      if (relX >= mapSpan) return;
      if (relY >= mapSpan) return;
      if (int16(screen.world.getMapHeight()) > relY) {
        let half = (int16(screen.world.getMapHeight()) - relY) | 0;
        half = (((relX - half) | 0) / 2) | 0;
        const rowY = (relY - half) | 0;
        cellY = int16(rowY);
        cellX = int16((relY - rowY) | 0);
      } else {
        const overflow = (relY - (int16(screen.world.getMapHeight()) - 1)) | 0;
        const mapHeight = screen.world.getMapHeight();
        const half = (((relX - overflow) | 0) / 2) | 0;
        // Divergence: in the original the upper 16 bits of the getMapHeight result are garbage (half of the world
        // pointer); the port's value has none. Only the low 16 bits are stored below, so nothing differs.
        const rowY = (mapHeight - half) | 0;
        cellY = int16(rowY);
        cellX = int16((relY - rowY) | 0);
      }
    } else {
      mapSpan = int16(screen.world.getMapWidth());
      const marginX = ((((rectRight - rectLeft) | 0) - mapSpan) | 0) / 2 | 0;
      const diamondTop = ((((((rectBottom - rectTop) | 0) - mapSpan) | 0) / 2 | 0) + rectTop) | 0;
      let relY = (uint16(mouseY) - diamondTop) | 0;
      let relX = (uint16(mouseX) - ((marginX + rectLeft) | 0)) | 0;
      if (relX >= mapSpan) return;
      if (relY >= mapSpan) return;
      relX = (relX + relX) | 0;
      relY = (relY + relY) | 0;
      if (int16(screen.world.getMapHeight()) > relY) {
        let half = (int16(screen.world.getMapHeight()) - relY) | 0;
        half = (((relX - half) | 0) / 2) | 0;
        const rowY = (relY - half) | 0;
        cellY = int16(rowY);
        cellX = int16((relY - rowY) | 0);
      } else {
        const overflow = (relY - (int16(screen.world.getMapHeight()) - 1)) | 0;
        const mapHeight = screen.world.getMapHeight();
        const half = (((relX - overflow) | 0) / 2) | 0;
        // Divergence: the same upper-16-bit garbage as above.
        const rowY = (mapHeight - half) | 0;
        cellY = int16(rowY);
        cellX = int16((relY - rowY) | 0);
      }
    }
    if (cellX < 0) return;
    if (cellY < 0) return;
    if (int16(screen.world.getMapWidth()) <= cellX) return;
    if (int16(screen.world.getMapHeight()) <= cellY) return;
    let unit = screen.selectionList.seek(LIST_OP.FIRST, 0);
    if (unit !== 0) {
      if (unit.isMobileObject() !== 0) {
        const cell = screen.world.getCellObjectId(pack16(cellX, cellY));
        screen.markedObject = screen.world.getObjectById(cell) as CStaticObject;
        screen.markerAnimFrame = 0;
      }
    }
    if (unit === 0) {
      return;
    }
    do {
      const cell = screen.world.getCellObjectId(pack16(cellX, cellY));
      const target = screen.world.getObjectById(cell);
      unit.issueOrderOnTarget(target, shiftHeld);
      unit = screen.selectionList.seek(LIST_OP.NEXT, 0);
    } while (unit !== 0);
    return;
  }
  // inside the view rectangle? (signed)
  if (mx < screen.mapViewLeft) return;
  if (((screen.mapViewLeft + screen.mapViewWidth) | 0) <= mx) return;
  const my = uint16(mouseY);
  if (my < screen.mapViewTop) return;
  if (((screen.mapViewTop + screen.mapViewHeight) | 0) <= my) return;
  if (int16(screen.armedCommand) !== -1) return;
  const clickedObj = findObjectAtScreen(screen, mx, uint16(mouseY), 0);
  if (clickedObj === 0) {
    return;
  }
  let unit = screen.selectionList.seek(LIST_OP.FIRST, 0);
  if (unit !== 0) {
    if (unit.isMobileObject() !== 0) {
      screen.markedObject = clickedObj;
      screen.markerAnimFrame = 0;
    }
  }
  if (unit === 0) {
    return;
  }
  do {
    unit.issueOrderOnTarget(clickedObj, shiftHeld);
    unit = screen.selectionList.seek(LIST_OP.NEXT, 0);
  } while (unit !== 0);
}
