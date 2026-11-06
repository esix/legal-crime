// Game screen HUD panels: the command panel (recruit menu, blood meter, small recruit buttons and, with a
// selection, the large command buttons) and the menu button strip with its hover highlight.
// <imports>
import { coverInFrame } from "../../host/overlay.ts";
import { G } from "../../runtime/globals.ts";
import { ugt } from "../../runtime/mem.ts";
import { VK_SHIFT } from "../../runtime/winsdk.ts";
import { fromDouble, mul } from "../../runtime/x87.ts";
import { CTileSet, Rect } from "../classes.ts";
import { crtFtol } from "../crt.ts";
import { readTickCount } from "../gameTime.ts";
import { isKeyDown } from "../keyState.ts";
import { FIRST_SMALL_BUTTON, HUD, SMALL_BUTTONS } from "./layout.ts";
// </imports>
import type { CGameScreen } from "../classes.ts";
import type { Surface } from "../../host/display.ts";

const BLOOD_METER_SCALE = 210;              // recruit progress (0..1) to blood meter pixels

// Original: sub_40a660 at 0x40a660
// Draws the local player's recruit menu and the Blood.bmp meter (recruit progress × 210), the pending recruit
// sprite, the 12 small buttons and their tooltip; with a non-empty selection also the selection frame, the 6
// large buttons and their tooltip.
/** Draws recruit menu, blood meter, small buttons, and with a selection the frame and large buttons. */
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
    } else {
      if (screen.isRecruitInProgress !== 0) {
        screen.isRecruitInProgress = 0;
        screen.recruitButtonSlot = -1;
      }
      const iconSprite = screen.recruitIconSprite;
      if (iconSprite > -1 && screen.recruitButtonSlot > -1) {
        const slotPos = SMALL_BUTTONS[screen.recruitButtonSlot];
        (screen.sprites as CTileSet).drawSprite(iconSprite, (slotPos.x + 0xf) | 0, (slotPos.y + 0x1e) | 0, -1);
        if (screen.isRecruitInProgress === 0) {
          if ((readTickCount() | 0) > ((screen.recruitOrderTick + 0x2710) | 0)) {
            screen.recruitButtonSlot = -1;
          }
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
  (screen.sprites as CTileSet).setClipRect(HUD.selectionPanel.left, (HUD.selectionPanel.bottom + -0x35) | 0, HUD.selectionPanel.right, HUD.selectionPanel.bottom);
  // the 6 large buttons
  k = 0;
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
// Blits the menu button strip (GameButt.bmp) and, if a menu button is hovered (hoveredMenuButton >= 0),
// its highlight cell from Menu.bmp.
/** Blits the menu button strip and the highlight of the hovered menu button. */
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
  if (!ugt(buttonIdx, 7)) {
    switch (buttonIdx) {
      case 0:
        srcRect.left = 0;
        srcRect.top = 0;
        srcRect.right = 0x5c;
        srcRect.bottom = 0x6c;
        break;
      case 1:
        srcRect.left = 0x5c;
        srcRect.top = 0;
        srcRect.right = 0xb8;
        srcRect.bottom = 0x6c;
        break;
      case 2:
        srcRect.left = 0xb8;
        srcRect.top = 0;
        srcRect.right = 0x114;
        srcRect.bottom = 0x6c;
        break;
      case 3:
        srcRect.left = 0x114;
        srcRect.top = 0;
        srcRect.right = 0x170;
        srcRect.bottom = 0x6c;
        break;
      case 4:
        srcRect.left = 0;
        srcRect.top = 0x6c;
        srcRect.right = 0x5c;
        srcRect.bottom = 0xd8;
        break;
      case 5:
        srcRect.left = 0x5c;
        srcRect.top = 0x6c;
        srcRect.right = 0xb8;
        srcRect.bottom = 0xd8;
        break;
      case 6:
        srcRect.left = 0xb8;
        srcRect.top = 0x6c;
        srcRect.right = 0x114;
        srcRect.bottom = 0xd8;
        break;
      case 7:
        srcRect.left = 0x114;
        srcRect.top = 0x6c;
        srcRect.right = 0x170;
        srcRect.bottom = 0xd8;
        break;
    }
  }
  backBuf.drawSurface(screen.menuSurface, srcRect, HUD.menuButton.left, HUD.menuButton.bottom);
  // the open menu hides the HTML labels under it (the message log)
  coverInFrame(HUD.menuButton.left, HUD.menuButton.bottom, (HUD.menuButton.left + srcRect.right - srcRect.left) | 0,
    (HUD.menuButton.bottom + srcRect.bottom - srcRect.top) | 0);
}
