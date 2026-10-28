// Game screen info panel: name, owner, status and detail lines of the selected unit or building.
// <imports>
import { fillRect } from "../../host/draw.ts";
import { G } from "../../runtime/globals.ts";
import { int16, udiv32, ugt, uint16 } from "../../runtime/mem.ts";
import { fromDouble, mul, toDouble, toFloat32, x87Eq } from "../../runtime/x87.ts";
import { CTileSet, Rect } from "../classes.ts";
import { cString, crtFtol, format } from "../crt.ts";
import { HUD_PORTRAIT, HUD_SPRITE } from "../hudIds.ts";
import { DISTRICT_CLASS, FACTORY_ID, ILLEGAL_KIND, KIND, LIST_OP, RELATION, UNIT_TYPE } from "../ids.ts";
import { VK_SHIFT, isKeyDown } from "../keyState.ts";
import { drawShadowedText, formatNumberWithSpaces } from "../text.ts";
import { TEXT_GROUP } from "../textGroups.ts";
import { HUD } from "./layout.ts";
import { FONT, TEXT_COLOR } from "../textStyle.ts";
// </imports>
import type { CGameScreen, CLocalPlayer } from "../classes.ts";
import type { Surface } from "../../host/display.ts";

const PERCENT_SCALE = 100;                  // fraction to percent in the info texts
const NO_PROGRESS = -1;                     // command progress value meaning "none"
const DEFAULT_PROGRESS = 50;                // progress shown instead of NO_PROGRESS
const PROGRESS_BAR_WIDTH = 252;             // command progress bar width in pixels at progress 1

// Jump tables of the original's goto-heavy code (block addresses, used as state-machine states).
// drawSelectionInfo: by relation (0..4), table at 0x476db0.
const INFO_NAME_BY_RELATION = [0x40b07f, 0x40b0ab, 0x40b0d7, 0x40aa98, 0x40b07f];
// drawSelectionInfo: by unit type (0..12), table at 0x476dc4.
const INFO_BY_UNIT_TYPE = [
  0x40b138, 0x40b15b, 0x40b17e, 0x40b1a1, 0x40b1c4, 0x40b20a, 0x40b2ad, 0x40b1e7, 0x40b22d, 0x40b24d, 0x40b2ad,
  0x40b26d, 0x40b28d,
];
// drawSelectionInfo: status line by relation (0..4), table at 0x476df8.
const INFO_STATUS_BY_RELATION = [0x40b8e8, 0x40b680, 0x40b6ac, 0x40b34f, 0x40b8e8];
// drawSelectionInfo: market share line by illegal kind - 1 (0..3), table at 0x476e0c.
const INFO_SHARE_BY_ILLEGAL_KIND = [0x40b482, 0x40b482, 0x40b482, 0x40b482];
// drawSelectionInfo: building status line by relation (0..5), table at 0x476e1c.
const INFO_BUILDING_STATUS_BY_RELATION = [0x40b8e8, 0x40b680, 0x40b6ac, 0x40b34f, 0x40b8e8, 0x40ad3e];
// drawSelectionInfo: detail lines by illegal kind (0..5), table at 0x476e34.
const INFO_DETAIL_BY_ILLEGAL_KIND = [0x40b764, 0x40b816, 0x40b839, 0x40b85c, 0x40b87f, 0x40b8a2];

// Original: sub_40a997 at 0x40a997
// Draws the info panel of the first selected object: with more than one selected object only a sprite and the
// object's group panel; otherwise portrait, name and status lines, a health bar and, for the local player's own
// objects, the per-kind detail lines and the GameButt.bmp gauge.
// The original's goto-heavy flow (shared tails and six jump tables) is mirrored as a state machine whose states
// are the original block addresses; jump-table targets come from the INFO_* tables.
/** Draws the info panel (portrait, name, status, health, details) of the first selected object. */
export function drawSelectionInfo(screen: CGameScreen) {
  const backBuf = G.app.getBackBuffer() as Surface;
  const localPlayer = screen.world.getLocalPlayer();
  if (uint16(screen.selectionList.items.getCount()) === 0) {
    return;
  }
  const shiftHeld = isKeyDown(VK_SHIFT) ? 1 : 0;
  const selected = screen.selectionList.seek(LIST_OP.FIRST, 0);
  (screen.sprites as CTileSet).setClipRect(HUD.selectionPanel.left, HUD.selectionPanel.top, HUD.selectionPanel.right, HUD.selectionPanel.bottom);
  if (int16(screen.selectionList.items.getCount()) > 1) {
    (screen.sprites as CTileSet).drawSprite(HUD_SPRITE.GROUP_PORTRAIT, HUD_PORTRAIT.X, HUD_PORTRAIT.Y, -1);
    selected.drawGroupPanel(screen.sprites, shiftHeld);
    return;
  }
  selected.drawInfoPanel(screen.sprites, shiftHeld);
  let textBuf = "";
  textBuf = format("%s", selected.getTypeName());
  const nameRelation = selected.getLocalRelation();
  const boxRect = new Rect();                          // Win32 RECT {left, top, right, bottom}
  let barColor = 0;
  let progress = 0;
  let healthPercent = 0;
  let sharePercent = 0;
  let jumpIndex = 0;
  let pc = ugt(nameRelation, 4) ? 0x40aa98 : INFO_NAME_BY_RELATION[nameRelation];
  for (;;) {
    switch (pc) {
      case 0x40aa98:
        drawShadowedText(backBuf, textBuf, 0x140, 0x18b, 0xa5, FONT.ARIAL24_BOLD, TEXT_COLOR.MINT);
        pc = 0x40aabf;
        continue;
      case 0x40b07f:
        drawShadowedText(backBuf, textBuf, 0x140, 0x18b, 0xa5, FONT.ARIAL24_BOLD, TEXT_COLOR.GREEN);
        pc = 0x40aabf;
        continue;
      case 0x40b0ab:
        drawShadowedText(backBuf, textBuf, 0x140, 0x18b, 0xa5, FONT.ARIAL24_BOLD, TEXT_COLOR.RED);
        pc = 0x40aabf;
        continue;
      case 0x40b0d7:
        drawShadowedText(backBuf, textBuf, 0x140, 0x18b, 0xa5, FONT.ARIAL24_BOLD, TEXT_COLOR.PALE_YELLOW);
        pc = 0x40aabf;
        continue;
      case 0x40aabf:
        if (selected.isMobileObject() !== 0) {
          pc = 0x40b103;
          continue;
        }
        if (selected.getKind() === KIND.BUSINESS) {
          pc = 0x40b5fd;
          continue;
        }
        if (selected.getKind() !== KIND.HQ) {
          pc = 0x40ad3e;
          continue;
        }
        if (selected.getOwner() !== screen.world.getLocalPlayer()) {
          pc = 0x40acc8;
          continue;
        }
        drawShadowedText(backBuf, G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x19), 0x140, 0x1a3, 0xa5,
            FONT.ARIAL16_BOLD, TEXT_COLOR.GREEN);   // "Headquarters"
        sharePercent = toDouble(mul(fromDouble((localPlayer as CLocalPlayer).getMarketShare(ILLEGAL_KIND.BOOTLEGGING)), fromDouble(PERCENT_SCALE)));
        // sprintf(buf, fmt, double)
        textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x1b), sharePercent);   // "Bootlegging: %3.0f%%"
        drawShadowedText(backBuf, textBuf, 0x140, 0x1b2, 0xa5, FONT.ARIAL16, TEXT_COLOR.GREEN);
        sharePercent = toDouble(mul(fromDouble((localPlayer as CLocalPlayer).getMarketShare(ILLEGAL_KIND.ENTERTAINMENT)), fromDouble(PERCENT_SCALE)));
        textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x1c), sharePercent);   // "Entertainment: %3.0f%%"
        drawShadowedText(backBuf, textBuf, 0x140, 0x1c1, 0xa5, FONT.ARIAL16, TEXT_COLOR.GREEN);
        sharePercent = toDouble(mul(fromDouble((localPlayer as CLocalPlayer).getMarketShare(ILLEGAL_KIND.GAMBLING)), fromDouble(PERCENT_SCALE)));
        textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x1d), sharePercent);   // "Gambling: %3.0f%%"
        drawShadowedText(backBuf, textBuf, 0x140, 0x1d0, 0xa5, FONT.ARIAL16, TEXT_COLOR.GREEN);
        sharePercent = toDouble(mul(fromDouble((localPlayer as CLocalPlayer).getMarketShare(ILLEGAL_KIND.TROUBLESHOOTING)), fromDouble(PERCENT_SCALE)));
        textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x1e), sharePercent);   // "Troubleshooting: %3.0f%%"
        drawShadowedText(backBuf, textBuf, 0x140, 0x1df, 0xa5, FONT.ARIAL16, TEXT_COLOR.GREEN);
        pc = 0x40ad3e;
        continue;
      case 0x40acc8: {
        const relation = selected.getLocalRelation();
        if (relation === RELATION.ENEMY) {
          drawShadowedText(backBuf, G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x1f), 0x140, 0x1a3, 0xa5,
              FONT.ARIAL16_BOLD, TEXT_COLOR.RED);   // "Headquarters"
        } else if (relation === RELATION.ALLY) {
          drawShadowedText(backBuf, G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x20), 0x140, 0x1a3, 0xa5,
              FONT.ARIAL16_BOLD, TEXT_COLOR.PALE_YELLOW);   // "Headquarters"
        }
        pc = 0x40ad3e;
        continue;
      }
      case 0x40ad3e: {
        if (selected.getMaxHitPoints() === 0) {
          healthPercent = 0x64;
        } else {
          const scaledHitPoints = Math.imul(selected.getHitPoints(), 0x64);
          healthPercent = udiv32(scaledHitPoints, selected.getMaxHitPoints(), 0x40ad70);
        }
        // health bar: green above 50 %, yellow above 25 %, else red, on a black box
        if (ugt(healthPercent, 0x32)) {
          barColor = 0x00ff00;
        } else if (ugt(healthPercent, 0x19)) {
          barColor = 0x00ffff;
        } else {
          barColor = 0x0000ff;
        }
        boxRect.left = 0xe9;
        boxRect.top = 0x1ed;
        boxRect.right = 0x13e;
        boxRect.bottom = 0x1f6;
        fillRect(backBuf, boxRect.left, boxRect.top, boxRect.right, boxRect.bottom, 0x000000);
        boxRect.left = 0xeb;
        boxRect.top = 0x1ef;
        boxRect.bottom = 0x1f4;
        boxRect.right = (Math.floor((Math.imul(healthPercent, 0x51) >>> 0) / 0x64) + boxRect.left) | 0;
        fillRect(backBuf, boxRect.left, boxRect.top, boxRect.right, boxRect.bottom, barColor);
        if (selected.getOwner() === screen.world.getLocalPlayer()) {
          pc = 0x40b37b;
          continue;
        }
        if (selected.getLocalRelation() === RELATION.UNSEEN) {
          pc = 0x40af11;
          continue;
        }
        const owner = selected.getOwner();
        if (owner === 0) {
          pc = 0x40af11;
          continue;
        }
        const ownerName = owner.getName();
        textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x27), ownerName);   // "Owner: %s"
        if ((screen.world.getLocalPlayer() as CLocalPlayer).getRelation(owner) === RELATION.ALLY) {
          drawShadowedText(backBuf, textBuf, 0x140, 0x1b5, 0xa5, FONT.ARIAL16, TEXT_COLOR.PALE_YELLOW);
        } else {
          drawShadowedText(backBuf, textBuf, 0x140, 0x1b5, 0xa5, FONT.ARIAL16, TEXT_COLOR.RED);
        }
        pc = 0x40af11;
        continue;
      }
      case 0x40af11: {
        if (selected.getKind() !== KIND.BUSINESS) {
          return;
        }
        if (selected.getOwner() !== screen.world.getLocalPlayer()) {
          return;
        }
        if (selected.getCurrentCommand() === 0) {
          return;
        }
        if ((selected.getCurrentCommand().getFactoryId() & 0xff) === FACTORY_ID.RECRUIT) {
          return;
        }
        const commandProgress = fromDouble(selected.getCurrentCommand().getProgress());
        progress = toFloat32(commandProgress);
        if (x87Eq(fromDouble(NO_PROGRESS), commandProgress)) {
          progress = toFloat32(fromDouble(DEFAULT_PROGRESS));
        }
        boxRect.left = 0;
        boxRect.top = 0;
        boxRect.right = 0x102;
        boxRect.bottom = 0x2b;
        backBuf.drawSurface(screen.buttonSurface, boxRect, HUD.selectionPanel.left, (HUD.selectionPanel.bottom + -0x31) | 0);
        boxRect.left = 0;
        boxRect.top = 0x3f;
        boxRect.right = crtFtol(mul(fromDouble(progress), fromDouble(PROGRESS_BAR_WIDTH)));
        boxRect.bottom = 0x64;
        backBuf.drawSurface(screen.buttonSurface, boxRect, (HUD.selectionPanel.left + 3) | 0, (HUD.selectionPanel.bottom + -0x2e) | 0);
        return;
      }
      case 0x40b103: {
        const kind = selected.getKind();
        if (kind === KIND.CHARACTER) {
          const unitType = selected.getUnitType();
          pc = ugt(unitType, 0xc) ? 0x40b2ad : INFO_BY_UNIT_TYPE[unitType];
          continue;
        }
        if (kind === KIND.COP) {
          pc = 0x40b2f9;
          continue;
        }
        pc = 0x40b319;
        continue;
      }
      case 0x40b138:
        // sprintf with the string as format, no arguments
        textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 1));   // "Thug"
        pc = 0x40b2cb;
        continue;
      case 0x40b15b:
        textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 2));   // "Pistol man"
        pc = 0x40b2cb;
        continue;
      case 0x40b17e:
        textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 3));   // "Thompson man"
        pc = 0x40b2cb;
        continue;
      case 0x40b1a1:
        textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 4));   // "Terrorist"
        pc = 0x40b2cb;
        continue;
      case 0x40b1c4:
        textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 5));   // "Sniper"
        pc = 0x40b2cb;
        continue;
      case 0x40b1e7:
        textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 6));   // "Collector"
        pc = 0x40b2cb;
        continue;
      case 0x40b20a:
        textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 7));   // "Cadillac"
        pc = 0x40b2cb;
        continue;
      case 0x40b22d:
        textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 8));   // "Shotgun man"
        pc = 0x40b2cb;
        continue;
      case 0x40b24d:
        textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 9));   // "Hit man"
        pc = 0x40b2cb;
        continue;
      case 0x40b26d:
        textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0xa));   // "Thief"
        pc = 0x40b2cb;
        continue;
      case 0x40b28d:
        textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x57));   // "Godfather"
        pc = 0x40b2cb;
        continue;
      case 0x40b2ad:
        textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0xb));   // "Unknown"
        pc = 0x40b2cb;
        continue;
      case 0x40b2cb:
        if (selected.isDisguised() !== 0) {
          textBuf += cString(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0xc));   // "(Disguised)"
        }
        pc = 0x40b337;
        continue;
      case 0x40b2f9:
        textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0xd));   // "Sergeant"
        pc = 0x40b337;
        continue;
      case 0x40b319:
        textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0xe));   // "Unkonwn"
        pc = 0x40b337;
        continue;
      case 0x40b337:
        jumpIndex = selected.getLocalRelation();
        pc = ugt(jumpIndex, 4) ? 0x40b34f : INFO_STATUS_BY_RELATION[jumpIndex];
        continue;
      case 0x40b34f:
        drawShadowedText(backBuf, textBuf, 0x140, 0x1a3, 0xa5, FONT.ARIAL16_BOLD, TEXT_COLOR.MINT);
        pc = 0x40ad3e;
        continue;
      case 0x40b37b:
        if (selected.isMobileObject() !== 0) {
          pc = 0x40b6d8;
          continue;
        }
        if (selected.getKind() !== KIND.HQ) {
          const income = formatNumberWithSpaces(selected.computeIncome());
          textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x22), income);   // "Income: $%s"
          drawShadowedText(backBuf, textBuf, 0x140, 0x1b5, 0xa5, FONT.ARIAL16, TEXT_COLOR.GREEN);
        }
        pc = 0x40b3f1;
        continue;
      case 0x40b3f1: {
        if (selected.getKind() !== KIND.BUSINESS) {
          pc = 0x40b4f0;
          continue;
        }
        const accumulated = formatNumberWithSpaces(selected.getAccumulatedIncome());
        textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x23), accumulated);   // "Uncollected: $%s"
        if (selected.getIllegalKind() !== ILLEGAL_KIND.SUPPORT) {
          drawShadowedText(backBuf, textBuf, 0x140, 0x1c7, 0xa5, FONT.ARIAL16, TEXT_COLOR.GREEN);
        }
        jumpIndex = (selected.getIllegalKind() - 1) | 0;
        if (ugt(jumpIndex, 3)) {
          pc = 0x40b4f0;
          continue;
        }
        pc = INFO_SHARE_BY_ILLEGAL_KIND[jumpIndex];
        continue;
      }
      case 0x40b482:
        sharePercent = toDouble(mul(fromDouble((localPlayer as CLocalPlayer).getMarketShare(selected.getIllegalKind())), fromDouble(PERCENT_SCALE)));
        textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x24), sharePercent);   // "Market share: %3.0f%%"
        drawShadowedText(backBuf, textBuf, 0x140, 0x1d6, 0xa5, FONT.ARIAL16, TEXT_COLOR.GREEN);
        pc = 0x40b4f0;
        continue;
      case 0x40b4f0:
        if (selected.getKind() === KIND.CHARACTER) {
          if (selected.getUnitType() === UNIT_TYPE.COLLECTOR) {
            const carried = formatNumberWithSpaces(selected.getCarriedMoney());
            textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x25), carried);   // "Money carried: $%s"
            drawShadowedText(backBuf, textBuf, 0x140, 0x1c7, 0xa5, FONT.ARIAL16, TEXT_COLOR.GREEN);
          }
        }
        pc = 0x40b567;
        continue;
      case 0x40b567: {
        if (selected.getKind() !== KIND.CHARACTER) {
          pc = 0x40af11;
          continue;
        }
        if (selected.getUnitType() !== UNIT_TYPE.THIEF) {
          pc = 0x40af11;
          continue;
        }
        if (selected.getCarriedMoney() <= 0) {
          pc = 0x40af11;
          continue;
        }
        const carried = formatNumberWithSpaces(selected.getCarriedMoney());
        textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x26), carried);   // "Money carried: $%s"
        drawShadowedText(backBuf, textBuf, 0x140, 0x1c7, 0xa5, FONT.ARIAL16, TEXT_COLOR.GREEN);
        pc = 0x40af11;
        continue;
      }
      case 0x40b5fd:
        if (selected.getLocalRelation() === RELATION.SELF) {
          pc = 0x40b748;
          continue;
        }
        if (selected.getLocalRelation() === 4) {
          pc = 0x40b748;
          continue;
        }
        if (selected.getLocalRelation() === RELATION.ENEMY) {
          pc = 0x40b748;
          continue;
        }
        if (selected.getLocalRelation() === RELATION.NO_OWNER) {
          pc = 0x40b748;
          continue;
        }
        textBuf = format("%s", selected.getTypeName());
        pc = 0x40b664;
        continue;
      case 0x40b664:
        jumpIndex = selected.getLocalRelation();
        pc = ugt(jumpIndex, 5) ? 0x40b34f : INFO_BUILDING_STATUS_BY_RELATION[jumpIndex];
        continue;
      case 0x40b680:
        drawShadowedText(backBuf, textBuf, 0x140, 0x1a3, 0xa5, FONT.ARIAL16_BOLD, TEXT_COLOR.RED);
        pc = 0x40ad3e;
        continue;
      case 0x40b6ac:
        drawShadowedText(backBuf, textBuf, 0x140, 0x1a3, 0xa5, FONT.ARIAL16_BOLD, TEXT_COLOR.PALE_YELLOW);
        pc = 0x40ad3e;
        continue;
      case 0x40b6d8: {
        if (selected.getSalary() === 0) {
          pc = 0x40b3f1;
          continue;
        }
        const salary = formatNumberWithSpaces(selected.getSalary());
        textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x21), salary);   // "Salary: $%s"
        drawShadowedText(backBuf, textBuf, 0x140, 0x1b5, 0xa5, FONT.ARIAL16, TEXT_COLOR.GREEN);
        pc = 0x40b3f1;
        continue;
      }
      case 0x40b748:
        jumpIndex = selected.getIllegalKind();
        pc = ugt(jumpIndex, 5) ? 0x40b8c5 : INFO_DETAIL_BY_ILLEGAL_KIND[jumpIndex];
        continue;
      case 0x40b764: {
        const districtClass = selected.getParentBlock().getDistrictClass();
        if (districtClass === DISTRICT_CLASS.SLUM) {
          textBuf = cString(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0xf));   // "Legal/Slum"
        } else if (districtClass === DISTRICT_CLASS.MIDDLE_CLASS) {
          textBuf = cString(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x10));   // "Legal/Middle class"
        } else if (districtClass === DISTRICT_CLASS.CENTER) {
          textBuf = cString(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x11));   // "Legal/Center"
        } else {
          textBuf = cString(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x12));   // "Legal"
        }
        pc = 0x40b664;
        continue;
      }
      case 0x40b816:
        textBuf = cString(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x13));   // "Bootlegging"
        pc = 0x40b664;
        continue;
      case 0x40b839:
        textBuf = cString(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x14));   // "Entertainment"
        pc = 0x40b664;
        continue;
      case 0x40b85c:
        textBuf = cString(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x15));   // "Gambling"
        pc = 0x40b664;
        continue;
      case 0x40b87f:
        textBuf = cString(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x16));   // "Troubleshooting"
        pc = 0x40b664;
        continue;
      case 0x40b8a2:
        textBuf = cString(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x17));   // "Support"
        pc = 0x40b664;
        continue;
      case 0x40b8c5:
        textBuf = cString(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x18));   // "Unknown"
        pc = 0x40b664;
        continue;
      case 0x40b8e8:
        drawShadowedText(backBuf, textBuf, 0x140, 0x1a3, 0xa5, FONT.ARIAL16_BOLD, TEXT_COLOR.GREEN);
        pc = 0x40ad3e;
        continue;
      default:
        // Every state above is a block address of the original; jump-table entries were checked against the image.
        throw new Error('sub_40a997: no block at 0x' + (pc >>> 0).toString(16));
    }
  }
}
