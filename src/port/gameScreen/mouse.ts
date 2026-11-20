// Game screen mouse handlers: button presses and releases, and mouse moves over the map, minimap, HUD panels,
// menu and sub-windows. CURSOR_BY_COMMAND holds the cursor of each armed command (a jump table in the original).
// <imports>
import { G } from "../../runtime/globals.ts";
import { int16, ugt, uint16 } from "../../runtime/mem.ts";
import { MK_SHIFT, VK_SHIFT } from "../../runtime/winsdk.ts";
import { playGameSound } from "../app.ts";
import {
    CAllyWindow, CInfoWindow, CMessageSendWindow, CMoneyWindow, CObjectActionCommand, CRankWindow, CTileSet,
    INFO_WINDOW_MODE
} from "../classes.ts";
import { crtOperatorDelete } from "../crt.ts";
import { readTickCount } from "../gameTime.ts";
import { BUILDING_COMMAND, CURSOR } from "../hudIds.ts";
import { INFO_BUTTONS, INFO_CLICK, KIND, LIST_OP, UNIT_TYPE, WORLD_LIST } from "../ids.ts";
import { isKeyDown } from "../keyState.ts";
import { SOUND } from "../soundIds.ts";
import { TEXT_GROUP } from "../textGroups.ts";
import { packPos, posX, posY, withPosX, withPosY } from "../world/pos.ts";
import { rebalanceSliders } from "./budget.ts";
import { FIRST_SMALL_BUTTON, HUD, LARGE_BUTTONS, MENU_HOVER, MENU_ITEMS, SLIDERS, SLIDER_HIT_RECTS } from "./layout.ts";
import { cellToScreen, centerViewOnCell, findObjectAtScreen } from "./mapView.ts";
import { selectOnly, toggleObjectSelection } from "./selection.ts";
import { SUB_WINDOW_FIELDS, closeSubWindow, openSubWindow } from "./subWindows.ts";
import type { PackedPos } from "../world/pos.ts";
// </imports>
import type { CBusinessBuilding, CGameScreen, CHotelHQ, CLocalPlayer, CMapObject } from "../classes.ts";

// Mouse click on a large button: the cursor of the armed command, by unit command id - 1 (ids 1..6; the original's
// jump table at 0x4771e8 holds the address of each setCursor call). Any other id shows CURSOR.GOTO.
const CURSOR_BY_COMMAND = [CURSOR.ATTACK, CURSOR.EXTORT, CURSOR.GOTO, CURSOR.ATTACK, CURSOR.GOTO, CURSOR.ATTACK];

// The shared tails of the original (0x412421, 0x412884, 0x412ee7), called by the click handlers below.

/** Deletes the CInfoWindow and returns 1. */
function discardInfoWindow(infoWindow: CInfoWindow) {
    infoWindow.destroyInfoWindow();
    crtOperatorDelete(infoWindow);
    return 1;
}

/** No command armed: scrolls the map view to the clicked cell; returns 0. */
function scrollToClickedCell(screen: CGameScreen, clickPos: PackedPos) {
    playGameSound(SOUND.CLICK, 0);
    centerViewOnCell(screen, clickPos);
    return 0;
}

/** Clears the armed command and marks the object at the target cell; returns 0. */
function markTargetCell(screen: CGameScreen, clickPos: PackedPos) {
    screen.armedCommand = -1;
    screen.markedObject = screen.world.getStaticObjectAt(clickPos);
    screen.markerAnimFrame = 0;
    return 0;
}

/**
 * Opens the "Exit game!" / "** Are you sure? **" confirmation window for the restart and quit menu items; the window's
 * answer acts as mode (an INFO_WINDOW_MODE). Returns the click's result.
 *
 * Split from: onLeftButtonDown (sub_411f84), by way of clickGameMenu; the original has two copies.
 */
function openExitConfirmWindow(mode: number): number {
    const confirmWindow = new CInfoWindow().initInfoWindow(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x52),   // "Exit game"
        INFO_BUTTONS.OK_CANCEL);
    if (!confirmWindow.openWindow()) {
        return discardInfoWindow(confirmWindow);
    }
    confirmWindow.setBodyLine(0, G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x53));   // "Exit game!"
    confirmWindow.setBodyLine(4, G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x54));   // "** Are you sure? **"
    G.app.replaceInfoWindow(confirmWindow, mode);
    return 0;
}

/**
 * Drags a budget slider: sets the active slider to the mouse x (clamped to the slider track) and rebalances the others.
 *
 * Split from: onMouseButtonUp (sub_413350) and onMouseMove (sub_413a04), which each have a copy.
 */
function dragActiveSlider(screen: CGameScreen, mx: number) {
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

/**
 * Returns true if (x, y) lies in the map view (left / top inclusive, right / bottom exclusive, signed).
 *
 * Split from: onMouseButtonUp (sub_413350) and onMouseMove (sub_413a04), which each have a copy.
 */
function isInMapView(screen: CGameScreen, x: number, y: number): boolean {
    return x >= screen.mapViewLeft && ((screen.mapViewLeft + screen.mapViewWidth) | 0) > x
        && y >= screen.mapViewTop && ((screen.mapViewTop + screen.mapViewHeight) | 0) > y;
}

/**
 * Sets the rubber band's end point to the mouse position clamped to the map view.
 *
 * Split from: onMouseButtonUp (sub_413350), by way of finishRubberBandSelection, and onMouseMove (sub_413a04), which
 * each have a copy.
 */
function setRubberBandEndInView(screen: CGameScreen, mx: number, mouseY: number) {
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
}

// Mouse move over the open game menu: the items in the original's test order, with the hoveredMenuButton value each
// sets.
const MENU_HOVER_ZONES = [
    { item: MENU_ITEMS.allies, hover: MENU_HOVER.ALLIES },
    { item: MENU_ITEMS.message, hover: MENU_HOVER.MESSAGE },
    { item: MENU_ITEMS.rank, hover: MENU_HOVER.RANK },
    { item: MENU_ITEMS.money, hover: MENU_HOVER.MONEY },
    { item: MENU_ITEMS.help, hover: MENU_HOVER.HELP },
    { item: MENU_ITEMS.restart, hover: MENU_HOVER.RESTART },
    { item: MENU_ITEMS.quit, hover: MENU_HOVER.QUIT },
];

/**
 * Lets an open sub-window take the click.
 *
 * Returns true when one is open.
 *
 * Split from: onLeftButtonDown (sub_411f84), part 1.
 */
function clickOpenWindow(screen: CGameScreen, mouseX: number, mouseY: number): boolean {
    if (screen.infoWindow !== 0) {
        if (screen.infoWindow.handleMouseDown(mouseX, mouseY) !== INFO_CLICK.NONE) {
            if (screen.infoWindow) {
                screen.infoWindow.destroyInfoWindow();
                crtOperatorDelete(screen.infoWindow);
            }
            screen.infoWindow = 0;
        }
        return true;
    }
    for (const field of SUB_WINDOW_FIELDS) {
        const win = screen[field];
        if (win !== 0) {
            if (win.handleMouseDown(mouseX, mouseY) !== 0) {
                closeSubWindow(screen, field);
            }
            return true;
        }
    }

    return false;
}

/**
 * Handles a click on the menu button and the items of the open game menu.
 *
 * Returns the click's result, or null when the click is not on them.
 *
 * Split from: onLeftButtonDown (sub_411f84), part 2.
 */
function clickGameMenu(screen: CGameScreen, x: number, y: number, menuHover: number): number | null {
    // the menu button (signed compares)
    if (x >= HUD.menuButton.left && x <= HUD.menuButton.right &&
        y >= HUD.menuButton.top && y <= HUD.menuButton.bottom) {
        if (menuHover >= 0) {
            return 0;
        }
        screen.hoveredMenuButton = MENU_HOVER.NONE;
        return 0;
    }

    const noButton = MENU_HOVER.CLOSED;
    const menuOpen = menuHover > noButton;
    // menu item: allies
    if (menuHover > noButton && x >= MENU_ITEMS.allies.left && x <= MENU_ITEMS.allies.right && y >= MENU_ITEMS.allies.top && y <= MENU_ITEMS.allies.bottom) {
        screen.hoveredMenuButton = noButton;
        // (the original first deletes an open allyWindow here; there is none: an open window takes the click above)
        openSubWindow(screen, "allyWindow", new CAllyWindow().initAllyWin(screen.world));
        return 0;
    }
    // menu item: rank
    if (menuOpen && x >= MENU_ITEMS.rank.left && x <= MENU_ITEMS.rank.right && y >= MENU_ITEMS.rank.top && y <= MENU_ITEMS.rank.bottom) {
        screen.hoveredMenuButton = noButton;
        // (the original first deletes an open rankWindow here; there is none: an open window takes the click above)
        openSubWindow(screen, "rankWindow", new CRankWindow().initGameRank(screen.world));
        return 0;
    }
    // menu item: message
    if (menuOpen && x >= MENU_ITEMS.message.left && x <= MENU_ITEMS.message.right && y >= MENU_ITEMS.message.top && y <= MENU_ITEMS.message.bottom) {
        screen.hoveredMenuButton = noButton;
        // (the original first deletes an open messageSendWindow here; there is none: an open window takes
        // the click above)
        openSubWindow(screen, "messageSendWindow", new CMessageSendWindow().initMessSend(screen.world));
        return 0;
    }
    // menu item: money
    if (menuOpen && x >= MENU_ITEMS.money.left && x <= MENU_ITEMS.money.right && y >= MENU_ITEMS.money.top && y <= MENU_ITEMS.money.bottom) {
        screen.hoveredMenuButton = noButton;
        // (the original first deletes an open moneyWindow here; there is none: an open window takes the click above)
        openSubWindow(screen, "moneyWindow", new CMoneyWindow().initMoneyWin(screen.world));
        return 0;
    }
    // menu item: help
    if (menuOpen && x >= MENU_ITEMS.help.left && x <= MENU_ITEMS.help.right && y >= MENU_ITEMS.help.top && y <= MENU_ITEMS.help.bottom) {
        screen.hoveredMenuButton = noButton;
        screen.openInfoWindow(1);
        return 0;
    }
    // menu item: restart
    if (menuOpen && x >= MENU_ITEMS.restart.left && x <= MENU_ITEMS.restart.right && y >= MENU_ITEMS.restart.top &&
        y <= MENU_ITEMS.restart.bottom && !screen.world.isInNetworkGame()) {
        screen.hoveredMenuButton = noButton;
        return openExitConfirmWindow(INFO_WINDOW_MODE.RESTART_EPISODE);
    }
    // menu item: quit
    if (menuHover > noButton && x >= MENU_ITEMS.quit.left && x <= MENU_ITEMS.quit.right && y >= MENU_ITEMS.quit.top && y <= MENU_ITEMS.quit.bottom) {
        screen.hoveredMenuButton = noButton;
        return openExitConfirmWindow(INFO_WINDOW_MODE.LEAVE_GAME);
    }
    return null;
}

/**
 * Handles a click below the map view (y > HUD.minimap.top): the recruit buttons, the budget sliders, the large command
 * buttons and the minimap.
 *
 * Split from: onLeftButtonDown (sub_411f84), part 3.
 */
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

/**
 * Handles a click in the recruit panel: a click on the pending recruit's button cancels it, a click on another small
 * button orders that recruit.
 *
 * Split from: onLeftButtonDown (sub_411f84), part 3, by way of clickLowerHud.
 */
function clickRecruitPanel(screen: CGameScreen, x: number, y: number, localPlayer: CLocalPlayer | 0): number {
    const recruitSlot = screen.recruitButtonSlot;
    if (recruitSlot >= 0 &&
        screen.hudButtons[FIRST_SMALL_BUTTON + recruitSlot].containsPoint((screen.sprites as CTileSet), x, y, 1)) {
        if (localPlayer === 0) {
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
    let slot = 0;
    const hasPlayer = localPlayer !== 0;
    let k = 0;
    do {
        const slotBtn = screen.hudButtons[FIRST_SMALL_BUTTON + k];
        if (slotBtn.containsPoint((screen.sprites as CTileSet), x, y, 0)) {
            if (hasPlayer) {
                screen.recruitButtonSlot = slot;
                screen.recruitIconSprite = (screen.hudButtons[FIRST_SMALL_BUTTON + k].getSpriteIndex() + 1) | 0;
                const commandCode = screen.hudButtons[FIRST_SMALL_BUTTON + k].getCommandCode();
                // getCommandCode returns only 16 bits (the original's upper half is stale); every possible callee reads
                // only the low 16 bits.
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
    } while (slot < 12);
    return 0;
}

/**
 * Handles a click in the budget panel: a click on a slider sets its value and rebalances the others.
 *
 * Split from: onLeftButtonDown (sub_411f84), part 3, by way of clickLowerHud.
 */
function clickBudgetSliders(screen: CGameScreen, x: number, y: number): number {
    let sliderIndex = 0;                                            // index into SLIDER_HIT_RECTS
    for (;;) {
        // hit test against slider entry {left, top, right, bottom} (signed)
        const rect = SLIDER_HIT_RECTS[sliderIndex];
        if (rect.left <= x && x <= rect.right && y >= rect.top && y <= rect.bottom) {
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

/**
 * Handles a click in the selection panel: a click on a large button arms its command (it needs a target cell) or issues
 * it to every selected object at once.
 *
 * Split from: onLeftButtonDown (sub_411f84), part 3, by way of clickLowerHud.
 */
function clickCommandButtons(screen: CGameScreen, x: number, y: number): number {
    let shouldDisarm = true;
    const selection = screen.selectionList;
    let k = 0;
    do {
        const cmdBtn = screen.hudButtons[k];
        if (cmdBtn.containsPoint((screen.sprites as CTileSet), x, y, 0)) {
            let unit = screen.selectionList.seek(LIST_OP.FIRST, 0);
            if (!unit) {
                return 0;
            }
            const btn = screen.hudButtons[k];
            const commandCode = btn.getCommandCode();
            // getCommandCode returns only 16 bits (the original's upper half is stale); every possible callee reads
            // only the low 16 bits.
            if (unit.needsTargetCell(commandCode)) {
                playGameSound(SOUND.CLICK, 0);
                btn.setPressed(1);
                const armedCode = btn.getCommandCode();
                screen.armedCommand = int16(armedCode);
                const cursorIndex = int16(armedCode) - 1;
                G.app.setCursor(ugt(cursorIndex, 5) ? CURSOR.GOTO : CURSOR_BY_COMMAND[cursorIndex]);
                shouldDisarm = false;
            } else {
                // always true (tested above); the cast lets the redundant test compile
                if ((unit as CMapObject | 0) !== 0) {
                    const issueBtn = screen.hudButtons[k];
                    do {
                        // getCommandCode returns only 16 bits (the original's upper half is stale); every possible
                        // callee reads only the low 16 bits.
                        unit.issueHudCommand(issueBtn.getCommandCode());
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
        k = k + 1;
    } while (k < LARGE_BUTTONS.length);
    if (!shouldDisarm) {
        return 0;
    }
    screen.armedCommand = -1;
    G.app.setCursor(CURSOR.ARROW);
    return 0;
}

/**
 * Handles a click on the minimap: scrolls the view to the clicked cell, or issues the armed command there.
 *
 * Split from: onLeftButtonDown (sub_411f84), part 3, by way of clickLowerHud.
 */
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
    const big = int16(screen.world.getMapWidth()) > 100;
    const pos = minimapPointToCell(screen, x, y, big);
    if (pos === null) {
        return 0;
    }
    let clickPos = pos;
    // clamp negative halves to 0
    if (posX(clickPos) < 0) {
        clickPos = withPosX(clickPos, 0);
    }
    if (posY(clickPos) < 0) {
        clickPos = withPosY(clickPos, 0);
    }
    if (int16(screen.world.getMapWidth()) <= posX(clickPos)) {
        clickPos = withPosX(clickPos, (screen.world.getMapWidth() + 0xffff) | 0);
    }
    if (int16(screen.world.getMapHeight()) <= posY(clickPos)) {
        clickPos = withPosY(clickPos, (screen.world.getMapHeight() + 0xffff) | 0);
    }
    const cellX = posX(clickPos);
    if (cellX < 0) {
        return 0;
    }
    const cellY = posY(clickPos);
    if (cellY < 0) {
        return 0;
    }
    if (int16(screen.world.getMapWidth()) <= posX(clickPos)) {
        return 0;
    }
    if (int16(screen.world.getMapHeight()) <= cellY) {
        return 0;
    }
    if (screen.armedCommand === -1) {
        return scrollToClickedCell(screen, clickPos);
    }
    G.app.setCursor(CURSOR.ARROW);
    const selList = screen.selectionList;
    let unit = selList.seek(LIST_OP.FIRST, 0);
    if (!big) {
        while (unit) {
            // armedCommand is passed as the command id here; for a map wider than 100 cells the original instead uses
            // it as a HUD button index (below)
            unit.issueHudCommandAtCell(screen.armedCommand, clickPos);
            unit = selList.seek(LIST_OP.NEXT, 0);
        }
        return markTargetCell(screen, clickPos);
    }
    if (!unit) {
        return markTargetCell(screen, clickPos);
    }
    while (unit) {
        // Original bug: armedCommand, a command id, is used as a HUD button index, and that button's code is issued (a
        // cleared button keeps its last code). Ids 0..2 sit on their own buttons. FORCE_GO_TO (5) reads large button 5
        // and issues PATROL; FORCE_ATTACK (6) reads recruit slot 0 and issues GO_TO; PATROL (8) reads recruit slot 2
        // and issues EXTORT once the Thompson button has been filled (on the cell object, with no kind test, see
        // issueHudCommandAtCell), GO_TO before that. A new targeted id 13..17 issues what that recruit button holds:
        // GO_TO while unfilled, and 14 becomes PATROL once the thief button has been filled.
        const bi = int16(screen.armedCommand);
        // Original bug: an index outside 0..17 addresses memory outside the 18 hudButtons elements; the port throws.
        if (bi < 0 || bi >= 18) throw new Error("clickLowerHud: hudButtons index " + bi +
            " is outside its 18 elements");
        const commandCode = screen.hudButtons[bi].getCommandCode();
        // getCommandCode returns only 16 bits (the original's upper half is stale); every possible callee reads only
        // the low 16 bits.
        unit.issueHudCommandAtCell(commandCode, clickPos);
        unit = selList.seek(LIST_OP.NEXT, 0);
    }
    return markTargetCell(screen, clickPos);
}

/**
 * Returns the map cell under the minimap point (x, y).
 *
 * The minimap shows the map as a diamond centred in HUD.minimap: one pixel per cell for a map up to 100 cells wide, one
 * pixel per two cells for a wider one (big). Returns the cell packed (x | y << 16; the left click clamps it, the right
 * click range-checks it), or null when the point lies right of or below the diamond's box. getMapWidth / getMapHeight
 * are called in the original's order.
 *
 * Split from: onLeftButtonDown (sub_411f84), by way of clickMinimap, and onRightButtonDown (sub_413ea2); the original
 * has four copies: left and right click, each for both map sizes.
 */
function minimapPointToCell(screen: CGameScreen, x: number, y: number, big: boolean): PackedPos | null {
    const minimapWidth = (HUD.minimap.right - HUD.minimap.left) | 0;
    const diamondSize = big ? int16(screen.world.getMapWidth())
        : (int16(screen.world.getMapWidth()) + int16(screen.world.getMapHeight())) | 0;
    const margin = (((minimapWidth - diamondSize) | 0) / 2) | 0;
    const diamondTop = (((((((HUD.minimap.bottom - HUD.minimap.top) | 0) - diamondSize) | 0) / 2) | 0) + HUD.minimap.top) | 0;
    let localY = (y - diamondTop) | 0;
    let localX = (x - ((margin + HUD.minimap.left) | 0)) | 0;
    if (localX >= diamondSize) {
        return null;
    }
    if (localY >= diamondSize) {
        return null;
    }
    if (big) {
        localX = (localX + localX) | 0;
        localY = (localY + localY) | 0;
    }
    let cellY;
    if (int16(screen.world.getMapHeight()) > localY) {
        const fromLeftEdge = (int16(screen.world.getMapHeight()) - localY) | 0;
        const half = (((localX - fromLeftEdge) | 0) / 2) | 0;
        cellY = (localY - half) | 0;
    } else {
        const overflow = (localY - (int16(screen.world.getMapHeight()) - 1)) | 0;
        // Divergence: in the original the upper 16 bits of the getMapHeight result are garbage (half of the world
        // pointer); the port's value has none. Only the low 16 bits reach the result, so nothing differs.
        const mapHeight = screen.world.getMapHeight();
        const half = (((localX - overflow) | 0) / 2) | 0;
        cellY = (mapHeight - half) | 0;
    }
    return packPos((localY - cellY) | 0, cellY);
}

/**
 * Handles a click on a message icon, then on the map view: starts a rubber band, or issues the armed command at the
 * clicked object.
 *
 * Split from: onLeftButtonDown (sub_411f84), part 4.
 */
function clickMapView(screen: CGameScreen, x: number, y: number): number {
    // click on a message icon
    if (x > 5 && x < 21 && y > HUD.menuButton.bottom) {
        const row = (((y - HUD.menuButton.bottom) | 0) / 16) | 0;
        const messagePos = screen.messageLog.getMessageCell(row);
        if (posX(messagePos) >= 0 && posY(messagePos) >= 0) {
            centerViewOnCell(screen, messagePos);
            selectOnly(screen, screen.world.getStaticObjectAt(messagePos));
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
    const clickPos = target.getPosition();
    const selList = screen.selectionList;
    let unit = selList.seek(LIST_OP.FIRST, 0);
    if (!unit) {
        return markTargetCell(screen, clickPos);
    }
    while (unit) {
        // armedCommand is passed as the command id here, as on the minimap of a map up to 100 cells wide
        unit.issueHudCommandAtCell(screen.armedCommand, clickPos);
        unit = selList.seek(LIST_OP.NEXT, 0);
    }
    return markTargetCell(screen, clickPos);
}

// Original: sub_411f84 at 0x411f84
/**
 * Left-click handler for HUD, minimap and map; returns 1 if the info window failed, else 0.
 *
 * Only the low 16 bits of mouseX/mouseY are used. Returns 0, or 1 when the CInfoWindow could not be
 * created/initialised.
 */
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
    screen.hoveredMenuButton = MENU_HOVER.CLOSED;
    if (y > HUD.minimap.top) {
        return clickLowerHud(screen, x, y, localPlayer);
    }
    return clickMapView(screen, x, y);
}

// Original: sub_413350 at 0x413350
/**
 * Mouse-up: forwards to a sub-window or finishes a rubber-band selection or click.
 *
 * Only the low 16 bits of mouseX/mouseY are used. A rubber-band selection is rubberBandState == 2, a click
 * rubberBandState == 1.
 */
export function onMouseButtonUp(screen: CGameScreen, mouseX: number, mouseY: number, keyFlags: number) {
    const mx = uint16(mouseX);
    const allyWindow = screen.allyWindow;
    if (allyWindow !== 0) {
        // reads only the low 16 bits of both
        allyWindow.handleMouseUp(mx, mouseY);
        return;
    }
    if (screen.messageSendWindow !== 0) {
        screen.messageSendWindow.handleMouseUp(mx, mouseY);
        return;
    }
    if (screen.rankWindow !== 0) {
        return;
    }
    if (screen.infoWindow !== 0) {
        return;
    }
    if (screen.moneyWindow !== 0) {
        screen.moneyWindow.handleMouseUp(mx, mouseY);
        return;
    }
    if (screen.isSyncWindowShown !== 0) {
        return;
    }
    if (screen.isBannerShown !== 0) {
        return;
    }
    if (screen.activeSlider > -1) {
        dragActiveSlider(screen, mx);
        screen.activeSlider = -1;
    }
    if (!isInMapView(screen, mx, uint16(mouseY)) && screen.rubberBandState !== 2) {
        screen.rubberBandState = 0;
        return;
    }
    const state = screen.rubberBandState;
    if (state === 1) {
        finishClickSelection(screen, mx, mouseY, keyFlags);
        screen.rubberBandState = 0;
        return;
    }
    if (state !== 2) {
        screen.rubberBandState = 0;
        return;
    }
    finishRubberBandSelection(screen, mx, mouseY);
    screen.rubberBandState = 0;
}

/**
 * Finishes a click (rubberBandState 1): selects only the object under the cursor, if any (a road or empty lot clears
 * the selection); with Shift it toggles it instead when it is the local player's unit and the selection is empty or
 * starts with one.
 *
 * Split from: onMouseButtonUp (sub_413350).
 */
function finishClickSelection(screen: CGameScreen, mx: number, mouseY: number, keyFlags: number) {
    let clicked = findObjectAtScreen(screen, mx, uint16(mouseY), 0);
    if (clicked !== 0) {
        let canAddToSelection = false;
        const firstSel = screen.selectionList.seek(LIST_OP.FIRST, 0);
        if (firstSel === 0) {
            canAddToSelection = true;
        } else if (firstSel.isMobileObject()) {
            const t = firstSel.getOwner();
            if (t === screen.world.getLocalPlayer()) {
                canAddToSelection = true;
            }
        }
        if (canAddToSelection && clicked.isMobileObject()) {
            const t = clicked.getOwner();
            if (t === screen.world.getLocalPlayer()) {
                canAddToSelection = true;
            } else {
                canAddToSelection = false;
            }
        } else {
            canAddToSelection = false;
        }
        if (clicked.getKind() === KIND.ROAD || clicked.getKind() === KIND.EMPTY_LOT) {
            canAddToSelection = false;
            clicked = 0;
        }
        if ((keyFlags & MK_SHIFT) !== 0 && canAddToSelection) {
            toggleObjectSelection(screen, clicked as CMapObject);   // canAddToSelection is 0 where clicked was cleared
        } else {
            selectOnly(screen, clicked);
        }
    }
}

/**
 * Finishes a drag (rubberBandState 2): orders the band's corners and turns them into map coordinates, then selects the
 * local player's units inside it, collectors excepted (the selection stays as it is when there are none).
 *
 * Split from: onMouseButtonUp (sub_413350).
 */
function finishRubberBandSelection(screen: CGameScreen, mx: number, mouseY: number) {
    let selectedAny = false;
    // rubber-band end point, clamped to the view rectangle
    setRubberBandEndInView(screen, mx, mouseY);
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
    for (let unit = units.seek(LIST_OP.FIRST, 0); unit !== 0; unit = units.seek(LIST_OP.NEXT, 0)) {
        const { x: screenX, y: screenY } = cellToScreen(screen, unit.getPosition());
        if (screen.rubberBandStartX < screenX
            && screen.rubberBandEndX > screenX
            && screen.rubberBandStartY < screenY
            && ((unit.getPickHeight() + screen.rubberBandEndY) | 0) > screenY
            && unit.getUnitType() !== UNIT_TYPE.COLLECTOR) {
            if (selectedAny) {
                toggleObjectSelection(screen, unit);
            } else {
                selectedAny = true;
                selectOnly(screen, unit);
            }
        }
    }
}

// Original: sub_413a04 at 0x413a04
/**
 * Mouse move: updates cursor zone, hovered button, rubber band and edge-scroll flags.
 *
 * Only the low 16 bits of mouseX/mouseY are used. An open sub-window gets the move instead; otherwise the fields
 * updated are hoveredMenuButton (the menu hover zone) and tooltipButtonIndex (the hovered HUD button), besides the
 * rubber band and the edge-scroll directions.
 */
export function onMouseMove(screen: CGameScreen, mouseX: number, mouseY: number) {
    const mx = uint16(mouseX);
    const infoWindow = screen.infoWindow;
    if (infoWindow !== 0) {
        infoWindow.handleMouseMove(mx, mouseY);
        return;
    }
    for (const field of SUB_WINDOW_FIELDS) {
        const win = screen[field];
        if (win !== 0) {
            win.handleMouseMove(mx, mouseY);
            return;
        }
    }
    if (screen.hoveredMenuButton > MENU_HOVER.CLOSED) {
        screen.hoveredMenuButton = MENU_HOVER.NONE;
        const y = uint16(mouseY);
        // the last item containing the point wins (inclusive bounds, signed)
        for (const { item, hover } of MENU_HOVER_ZONES) {
            if (mx >= item.left && mx <= item.right && y >= item.top && y <= item.bottom) {
                screen.hoveredMenuButton = hover;
            }
        }
    }
    if (screen.isSyncWindowShown !== 0 || screen.isBannerShown !== 0) {
        return;
    }
    screen.tooltipButtonIndex = -1;
    // the HUD button under the cursor: the large buttons 0..5, then the small ones 6..17 (two loops in the original)
    const cursorY = uint16(mouseY);
    let buttonIndex = 0;
    do {
        if (screen.hudButtons[buttonIndex].containsPoint((screen.sprites as CTileSet), mx, cursorY, 0)) {
            screen.tooltipButtonIndex = buttonIndex;
        }
        buttonIndex = (buttonIndex + 1) | 0;
    } while (buttonIndex < 18);
    if (screen.activeSlider > -1) {
        dragActiveSlider(screen, mx);
    }
    if (isInMapView(screen, mx, uint16(mouseY))) {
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
            setRubberBandEndInView(screen, mx, mouseY);
        } else {
            screen.rubberBandState = 0;
        }
    }
    screen.edgeScrollDirX = -1;
    screen.edgeScrollDirY = -1;
    if (mx <= 1) {
        screen.edgeScrollDirX = 0;
    } else if (mx >= 798) {                          // SCREEN_W - 2
        screen.edgeScrollDirX = 1;
    }
    if (uint16(mouseY) <= 1) {
        screen.edgeScrollDirY = 0;
    } else if (uint16(mouseY) >= 598) {             // SCREEN_H - 2
        screen.edgeScrollDirY = 1;
    }
}

// Original: sub_413ea2 at 0x413ea2
/**
 * Right-click: orders the selected units to the clicked map object or minimap cell.
 *
 * Only the low 16 bits of mouseX/mouseY are used. Only when no sub-window is open; the target is an object hit in the
 * map view, or a map cell clicked on the minimap rectangle.
 */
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
    if (mx >= HUD.minimap.left && mx <= HUD.minimap.right
        && uint16(mouseY) >= HUD.minimap.top && uint16(mouseY) <= HUD.minimap.bottom) {
        // click on the minimap rectangle
        const big = int16(screen.world.getMapWidth()) > 100;
        const pos = minimapPointToCell(screen, mx, uint16(mouseY), big);
        if (pos === null) return;
        const cellX = posX(pos);                         // target cell x
        const cellY = posY(pos);                         // target cell y
        if (cellX < 0) return;
        if (cellY < 0) return;
        if (int16(screen.world.getMapWidth()) <= cellX) return;
        if (int16(screen.world.getMapHeight()) <= cellY) return;
        let unit = screen.selectionList.seek(LIST_OP.FIRST, 0);
        if (unit !== 0 && unit.isMobileObject()) {
            screen.markedObject = screen.world.getStaticObjectAt(packPos(cellX, cellY));
            screen.markerAnimFrame = 0;
        }
        if (unit === 0) {
            return;
        }
        while (unit !== 0) {
            const target = screen.world.getStaticObjectAt(packPos(cellX, cellY));
            unit.issueOrderOnTarget(target, shiftHeld);
            unit = screen.selectionList.seek(LIST_OP.NEXT, 0);
        }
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
    if (unit !== 0 && unit.isMobileObject()) {
        screen.markedObject = clickedObj;
        screen.markerAnimFrame = 0;
    }
    if (unit === 0) {
        return;
    }
    while (unit !== 0) {
        unit.issueOrderOnTarget(clickedObj, shiftHeld);
        unit = screen.selectionList.seek(LIST_OP.NEXT, 0);
    }
}
