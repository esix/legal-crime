// Game screen HUD panels: the command panel (recruit menu, blood meter, small recruit buttons and, with a
// selection, the large command buttons) and the menu button strip with its hover highlight.
// <imports>
import { coverBlit } from "../../host/overlay.ts";
import { G } from "../../runtime/globals.ts";
import { VK_SHIFT } from "../../runtime/winsdk.ts";
import { fromDouble, mul } from "../../runtime/x87.ts";
import { CTileSet, Rect } from "../classes.ts";
import { crtFtol } from "../crt.ts";
import { readTickCount } from "../gameTime.ts";
import { isKeyDown } from "../keyState.ts";
import { FIRST_SMALL_BUTTON, HUD, MENU_PICTURE, SMALL_BUTTONS } from "./layout.ts";
// </imports>
import type { CGameScreen } from "../classes.ts";
import type { Surface } from "../../host/display.ts";

const BLOOD_METER_SCALE = 210;              // recruit progress (0..1) to blood meter pixels

// Original: sub_40a660 at 0x40a660
/**
 * Draws recruit menu, blood meter, small buttons, and with a selection the frame and large buttons.
 *
 * Draws the local player's recruit menu and the Blood.bmp meter (recruit progress × 210), the pending recruit
 * sprite, the 12 small buttons and their tooltip; with a non-empty selection also the selection frame, the 6
 * large buttons and their tooltip. In order: the recruit menu, then while recruiting the meter (drawRecruitProgress)
 * or else the pending icon or small buttons (drawRecruitButtons), the small buttons' release, and with a selection
 * the large buttons (drawLargeButtons).
 */
export function drawCommandPanel(screen: CGameScreen): void {
  const backBuffer = G.app.getBackBuffer() as Surface;
  let shiftHeld = 0;
  const localPlayer = screen.world.getLocalPlayer();
  if (isKeyDown(VK_SHIFT)) {
    shiftHeld = 1;
  }
  (screen.sprites as CTileSet).setClipRect(HUD.recruitPanel.left, HUD.recruitPanel.top, HUD.recruitPanel.right, HUD.recruitPanel.bottom);
  if (localPlayer !== 0) {
    localPlayer.fillRecruitMenu((screen.sprites as CTileSet), shiftHeld);
    const progress = localPlayer.getRecruitProgress();
    // skipped when progress is negative or NaN
    if (progress >= 0) {
      drawRecruitProgress(screen, backBuffer, progress);
    } else {
      drawRecruitButtons(screen);
    }
  }
  // release the 12 small buttons
  let k = 0;
  do {
    screen.hudButtons[FIRST_SMALL_BUTTON + k].setPressed(0);
    k = k + 1;
  } while (k < 12);
  // selection count
  if (screen.selectionList.items.getCount() === 0) {
    return;
  }
  drawLargeButtons(screen);
}

// drawCommandPanel, while a recruit is in progress (progress >= 0): the blood meter and the icon of the recruit on its
// small button slot; drawing the icon sets isRecruitInProgress, so drawRecruitButtons clears the slot once the
// recruit is done.
function drawRecruitProgress(screen: CGameScreen, backBuffer: Surface, progress: number) {
  const srcRect = new Rect();                      // Win32 RECT {left, top, right, bottom}
  srcRect.left = Math.imul(screen.bloodAnimFrame, 0x3c);
  srcRect.right = (srcRect.left + 0x3c) | 0;
  // the meter height in pixels, then (reused) the source row offset or the destination y offset
  let meterPx = crtFtol(mul(fromDouble(progress), fromDouble(BLOOD_METER_SCALE)));
  if (meterPx > 0xc8) {
    meterPx = (meterPx - 0xc8) | 0;
    srcRect.top = meterPx;
    srcRect.bottom = (meterPx + 0xc8) | 0;
    meterPx = 0;
  } else {
    srcRect.top = 0;
    srcRect.bottom = meterPx;
    meterPx = (0xc8 - meterPx) | 0;
  }
  backBuffer.drawSurface(screen.bloodSurface, srcRect, (HUD.recruitPanel.left + 2) | 0, (HUD.recruitPanel.top + meterPx) | 0);
  if (screen.recruitIconSprite > -1 && screen.recruitButtonSlot > -1) {
    screen.isRecruitInProgress = 1;
    const iconPos = SMALL_BUTTONS[screen.recruitButtonSlot];
    (screen.sprites as CTileSet).drawSprite(screen.recruitIconSprite, (iconPos.x + 0xf) | 0,
      (iconPos.y + 0x1e) | 0, -1);
  }
}

// drawCommandPanel, with no recruit in progress: the pending recruit's icon (its slot is cleared 10 s after the order)
// or else the 12 small buttons, then a small button's tooltip.
function drawRecruitButtons(screen: CGameScreen) {
  if (screen.isRecruitInProgress !== 0) {
    screen.isRecruitInProgress = 0;
    screen.recruitButtonSlot = -1;
  }
  const iconSprite = screen.recruitIconSprite;
  if (iconSprite > -1 && screen.recruitButtonSlot > -1) {
    const slotPos = SMALL_BUTTONS[screen.recruitButtonSlot];
    (screen.sprites as CTileSet).drawSprite(iconSprite, (slotPos.x + 0xf) | 0, (slotPos.y + 0x1e) | 0, -1);
    if ((readTickCount() | 0) > ((screen.recruitOrderTick + 10000) | 0)) {
      screen.recruitButtonSlot = -1;
    }
  } else {
    // the 12 small buttons (elements 6..17)
    let k = 0;
    do {
      screen.hudButtons[FIRST_SMALL_BUTTON + k].drawIcon((screen.sprites as CTileSet));
      k = k + 1;
    } while (k < 12);
  }
  const tooltipIndex = screen.tooltipButtonIndex;
  if (tooltipIndex > 5 && tooltipIndex < 0x12) {
    if (screen.hudButtons[tooltipIndex].hasCommand() !== 0) {
      screen.hudButtons[screen.tooltipButtonIndex].drawTooltipText();
    } else {
      screen.tooltipButtonIndex = -1;
    }
  }
}

// drawCommandPanel, with a selection: the 6 large buttons in the selection frame and their tooltip, and with no armed
// command their release.
function drawLargeButtons(screen: CGameScreen) {
  (screen.sprites as CTileSet).setClipRect(HUD.selectionPanel.left, (HUD.selectionPanel.bottom + -0x35) | 0, HUD.selectionPanel.right, HUD.selectionPanel.bottom);
  // the 6 large buttons
  let k = 0;
  do {
    screen.hudButtons[k].drawIcon((screen.sprites as CTileSet));
    k = k + 1;
  } while (k < 6);
  const tooltipIndex = screen.tooltipButtonIndex;
  if (tooltipIndex > -1 && tooltipIndex < 6) {
    if (screen.hudButtons[tooltipIndex].hasCommand() !== 0) {
      screen.hudButtons[screen.tooltipButtonIndex].drawTooltipText();
    } else {
      screen.tooltipButtonIndex = -1;
    }
  }
  if (screen.armedCommand === -1) {
    // release the 6 large buttons
    k = 0;
    do {
      screen.hudButtons[k].setPressed(0);
      k = k + 1;
    } while (k < 6);
  }
}

// Original: sub_40c103 at 0x40c103
/**
 * Blits the menu button strip and the open menu.
 *
 * Blits the menu button strip (GameButt.bmp) and, while the menu is open (hoveredMenuButton >= 0), the picture
 * of the open menu with the hovered item highlighted, from Menu.bmp.
 */
export function drawMenuStrip(screen: CGameScreen) {
  const backBuf = G.app.getBackBuffer() as Surface;
  const srcRect = new Rect();
  if (screen.hoveredMenuButton < 0) {
    srcRect.left = 0x9e;
    srcRect.top = 0x2b;
    srcRect.right = 0xd0;
    srcRect.bottom = 0x38;
    backBuf.drawSurface(screen.buttonSurface, srcRect, HUD.menuButton.left, HUD.menuButton.top);
    return;
  }
  srcRect.left = 0xd0;
  srcRect.top = 0x2b;
  srcRect.right = 0x102;
  srcRect.bottom = 0x38;
  backBuf.drawSurface(screen.buttonSurface, srcRect, HUD.menuButton.left, HUD.menuButton.top);
  const buttonIdx = screen.hoveredMenuButton;
  if (buttonIdx <= 7) {
    // the picture of the menu with this item hovered (MENU_PICTURE)
    const left = (buttonIdx % MENU_PICTURE.columns) * MENU_PICTURE.width;
    const top = ((buttonIdx / MENU_PICTURE.columns) | 0) * MENU_PICTURE.height;
    srcRect.left = left;
    srcRect.top = top;
    srcRect.right = left + MENU_PICTURE.width;
    srcRect.bottom = top + MENU_PICTURE.height;
  }
  backBuf.drawSurface(screen.menuSurface, srcRect, HUD.menuButton.left, HUD.menuButton.bottom);
  // the open menu hides the HTML labels under it (the message log)
  coverBlit(srcRect, HUD.menuButton.left, HUD.menuButton.bottom);
}
