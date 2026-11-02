// Game screen info panel: name, owner, status and detail lines of the selected unit or building.
// <imports>
import { fillRect } from "../../host/draw.ts";
import { G } from "../../runtime/globals.ts";
import { int16, udiv32, ugt, uint16 } from "../../runtime/mem.ts";
import { VK_SHIFT } from "../../runtime/winsdk.ts";
import { fromDouble, mul, toDouble, toFloat32, x87Eq } from "../../runtime/x87.ts";
import { CTileSet, NO_PROGRESS, Rect } from "../classes.ts";
import { cString, crtFtol, format } from "../crt.ts";
import { HUD_PORTRAIT, HUD_SPRITE } from "../hudIds.ts";
import { DISTRICT_CLASS, FACTORY_ID, ILLEGAL_KIND, KIND, LIST_OP, PERCENT, RELATION, UNIT_TYPE } from "../ids.ts";
import { isKeyDown } from "../keyState.ts";
import { formatNumberWithSpaces } from "../text.ts";
import { TEXT_GROUP } from "../textGroups.ts";
import { HUD } from "./layout.ts";
import { FONT, TEXT_COLOR, drawShadowedText } from "../textStyle.ts";
// </imports>
import type { CGameScreen, CLocalPlayer } from "../classes.ts";
import type { Surface } from "../../host/display.ts";
import type { CText } from "../../runtime/mem.ts";

const DEFAULT_PROGRESS = 50;                // progress shown instead of NO_PROGRESS
const PROGRESS_BAR_WIDTH = 252;             // command progress bar width in pixels at progress 1

// any: selectionList is an untyped CObList. A unit or a building; the kind tests below pick the methods each may call.
type SelectedObject = any;

// The info panel's text column, and the y of each of its lines.
const INFO_TEXT_X = 0x140;
const INFO_TEXT_WIDTH = 0xa5;
const INFO_ROW = {
    NAME: 0x18b,
    STATUS: 0x1a3,
    // an own HQ's market shares
    HQ_BOOTLEGGING: 0x1b2,
    HQ_ENTERTAINMENT: 0x1c1,
    HQ_GAMBLING: 0x1d0,
    HQ_TROUBLESHOOTING: 0x1df,
    // a unit's salary, a building's income, or another player's name
    SALARY_INCOME_OWNER: 0x1b5,
    // uncollected income or carried money
    MONEY: 0x1c7,
    MARKET_SHARE: 0x1d6,
};

// The colour of the name line by the object's local relation (RELATION, 0..4; any other relation: MINT).
// (The original's jump table at 0x476db0 holds the addresses of the draw calls.)
const NAME_COLOR_BY_RELATION = [TEXT_COLOR.GREEN, TEXT_COLOR.RED, TEXT_COLOR.PALE_YELLOW, TEXT_COLOR.MINT, TEXT_COLOR.GREEN];
// The colour of the status line by local relation; NO_STATUS_LINE draws none. Units use entries 0..4 (table at
// 0x476df8), buildings entries 0..5 (table at 0x476e1c); a larger relation draws in MINT.
const NO_STATUS_LINE = -1;
const STATUS_COLOR_BY_RELATION = [TEXT_COLOR.GREEN, TEXT_COLOR.RED, TEXT_COLOR.PALE_YELLOW, TEXT_COLOR.MINT, TEXT_COLOR.GREEN,
  NO_STATUS_LINE];
// The unit name (TEXT_GROUP.GAME_SCREEN index) by unit type 0..12 (table at 0x476dc4); any other type: 0xb
// "Unknown". The cheat console (dev/cheat.ts) names unit types with it too.
export const UNIT_NAME_TEXT = [1, 2, 3, 4, 5, 7, 0xb, 6, 8, 9, 0xb, 0xa, 0x57];
// The business type name (TEXT_GROUP.GAME_SCREEN index) by illegal kind 1..5 (table at 0x476e34; kind 0, legal, is
// named by district); any other kind: 0x18 "Unknown".
const ILLEGAL_KIND_NAME_TEXT = [0, 0x13, 0x14, 0x15, 0x16, 0x17];

// Draws a line of the info panel's text column.
function drawInfoText(backBuf: Surface, text: CText | 0, row: number, font: number, color: number) {
  drawShadowedText(backBuf, text, INFO_TEXT_X, row, INFO_TEXT_WIDTH, font, color);
}

// Draws the status line (the unit or business type) at the colour of the relation; relations above maxRelation
// draw in MINT.
function drawStatusLine(backBuf: Surface, text: string, relation: number, maxRelation: number) {
  const color = ugt(relation, maxRelation) ? TEXT_COLOR.MINT : STATUS_COLOR_BY_RELATION[relation];
  if (color !== NO_STATUS_LINE) {
    drawInfoText(backBuf, text, INFO_ROW.STATUS, FONT.ARIAL16_BOLD, color);
  }
}

// drawSelectionInfo: the status line of a unit or a business, or the HQ lines.
function drawStatusLines(screen: CGameScreen, backBuf: Surface, localPlayer: CLocalPlayer | 0, selected: SelectedObject) {
  let textBuf: string;
  let sharePercent: number;
  if (selected.isMobileObject() !== 0) {
    const kind = selected.getKind();
    if (kind === KIND.CHARACTER) {
      const unitType = selected.getUnitType();
      // sprintf with the string as format, no arguments
      textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, ugt(unitType, 0xc) ? 0xb : UNIT_NAME_TEXT[unitType]));
      if (selected.isDisguised() !== 0) {
        textBuf += cString(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0xc));   // "(Disguised)"
      }
    } else if (kind === KIND.COP) {
      textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0xd));   // "Sergeant"
    } else {
      textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0xe));   // "Unkonwn"
    }
    drawStatusLine(backBuf, textBuf, selected.getLocalRelation(), 4);
  } else if (selected.getKind() === KIND.BUSINESS) {
    // the business type is shown for the local player's own, enemy and ownerless businesses (relation 4 is tested
    // by the original but never stored; RELATION.UNSEEN is 5)
    if (selected.getLocalRelation() === RELATION.SELF || selected.getLocalRelation() === 4 ||
        selected.getLocalRelation() === RELATION.ENEMY || selected.getLocalRelation() === RELATION.NO_OWNER) {
      const illegalKind = selected.getIllegalKind();
      if (ugt(illegalKind, 5)) {
        textBuf = cString(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x18));   // "Unknown"
      } else if (illegalKind === ILLEGAL_KIND.LEGAL) {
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
      } else {
        // "Bootlegging", "Entertainment", "Gambling", "Troubleshooting", "Support"
        textBuf = cString(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, ILLEGAL_KIND_NAME_TEXT[illegalKind]));
      }
    } else {
      textBuf = format("%s", selected.getTypeName());
    }
    drawStatusLine(backBuf, textBuf, selected.getLocalRelation(), 5);
  } else if (selected.getKind() === KIND.HQ) {
    if (selected.getOwner() !== screen.world.getLocalPlayer()) {
      const relation = selected.getLocalRelation();
      if (relation === RELATION.ENEMY) {
        drawInfoText(backBuf, G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x1f), INFO_ROW.STATUS, FONT.ARIAL16_BOLD, TEXT_COLOR.RED);   // "Headquarters"
      } else if (relation === RELATION.ALLY) {
        drawInfoText(backBuf, G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x20), INFO_ROW.STATUS, FONT.ARIAL16_BOLD, TEXT_COLOR.PALE_YELLOW);   // "Headquarters"
      }
    } else {
      drawInfoText(backBuf, G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x19), INFO_ROW.STATUS, FONT.ARIAL16_BOLD, TEXT_COLOR.GREEN);   // "Headquarters"
      sharePercent = toDouble(mul(fromDouble((localPlayer as CLocalPlayer).getMarketShare(ILLEGAL_KIND.BOOTLEGGING)), fromDouble(PERCENT)));
      // sprintf(buf, fmt, double)
      textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x1b), sharePercent);   // "Bootlegging: %3.0f%%"
      drawInfoText(backBuf, textBuf, INFO_ROW.HQ_BOOTLEGGING, FONT.ARIAL16, TEXT_COLOR.GREEN);
      sharePercent = toDouble(mul(fromDouble((localPlayer as CLocalPlayer).getMarketShare(ILLEGAL_KIND.ENTERTAINMENT)), fromDouble(PERCENT)));
      textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x1c), sharePercent);   // "Entertainment: %3.0f%%"
      drawInfoText(backBuf, textBuf, INFO_ROW.HQ_ENTERTAINMENT, FONT.ARIAL16, TEXT_COLOR.GREEN);
      sharePercent = toDouble(mul(fromDouble((localPlayer as CLocalPlayer).getMarketShare(ILLEGAL_KIND.GAMBLING)), fromDouble(PERCENT)));
      textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x1d), sharePercent);   // "Gambling: %3.0f%%"
      drawInfoText(backBuf, textBuf, INFO_ROW.HQ_GAMBLING, FONT.ARIAL16, TEXT_COLOR.GREEN);
      sharePercent = toDouble(mul(fromDouble((localPlayer as CLocalPlayer).getMarketShare(ILLEGAL_KIND.TROUBLESHOOTING)), fromDouble(PERCENT)));
      textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x1e), sharePercent);   // "Troubleshooting: %3.0f%%"
      drawInfoText(backBuf, textBuf, INFO_ROW.HQ_TROUBLESHOOTING, FONT.ARIAL16, TEXT_COLOR.GREEN);
    }
  }
}

// drawSelectionInfo: the health bar.
function drawHealthBar(backBuf: Surface, selected: SelectedObject) {
  let healthPercent: number;
  let barColor: number;
  const boxRect = new Rect();                          // Win32 RECT {left, top, right, bottom}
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
}

// drawSelectionInfo: the local player's own object: salary or income, uncollected income and market share, carried money.
function drawOwnObjectDetails(backBuf: Surface, localPlayer: CLocalPlayer | 0, selected: SelectedObject) {
  let textBuf: string;
  if (selected.isMobileObject() !== 0) {
    if (selected.getSalary() !== 0) {
      const salary = formatNumberWithSpaces(selected.getSalary());
      textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x21), salary);   // "Salary: $%s"
      drawInfoText(backBuf, textBuf, INFO_ROW.SALARY_INCOME_OWNER, FONT.ARIAL16, TEXT_COLOR.GREEN);
    }
  } else if (selected.getKind() !== KIND.HQ) {
    const income = formatNumberWithSpaces(selected.computeIncome());
    textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x22), income);   // "Income: $%s"
    drawInfoText(backBuf, textBuf, INFO_ROW.SALARY_INCOME_OWNER, FONT.ARIAL16, TEXT_COLOR.GREEN);
  }
  if (selected.getKind() === KIND.BUSINESS) {
    const accumulated = formatNumberWithSpaces(selected.getAccumulatedIncome());
    textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x23), accumulated);   // "Uncollected: $%s"
    if (selected.getIllegalKind() !== ILLEGAL_KIND.SUPPORT) {
      drawInfoText(backBuf, textBuf, INFO_ROW.MONEY, FONT.ARIAL16, TEXT_COLOR.GREEN);
    }
    // the market share of the four illegal kinds with a market (illegal kind 1..4)
    if (!ugt((selected.getIllegalKind() - 1) | 0, 3)) {
      const sharePercent = toDouble(mul(fromDouble((localPlayer as CLocalPlayer).getMarketShare(selected.getIllegalKind())), fromDouble(PERCENT)));
      textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x24), sharePercent);   // "Market share: %3.0f%%"
      drawInfoText(backBuf, textBuf, INFO_ROW.MARKET_SHARE, FONT.ARIAL16, TEXT_COLOR.GREEN);
    }
  }
  if (selected.getKind() === KIND.CHARACTER) {
    if (selected.getUnitType() === UNIT_TYPE.COLLECTOR) {
      const carried = formatNumberWithSpaces(selected.getCarriedMoney());
      textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x25), carried);   // "Money carried: $%s"
      drawInfoText(backBuf, textBuf, INFO_ROW.MONEY, FONT.ARIAL16, TEXT_COLOR.GREEN);
    }
  }
  if (selected.getKind() === KIND.CHARACTER && selected.getUnitType() === UNIT_TYPE.THIEF && !(selected.getCarriedMoney() <= 0)) {
    const carried = formatNumberWithSpaces(selected.getCarriedMoney());
    textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x26), carried);   // "Money carried: $%s"
    drawInfoText(backBuf, textBuf, INFO_ROW.MONEY, FONT.ARIAL16, TEXT_COLOR.GREEN);
  }
}

// drawSelectionInfo: another player's object, once seen: its owner.
function drawOwnerLine(screen: CGameScreen, backBuf: Surface, selected: SelectedObject) {
  let textBuf: string;
  const owner = selected.getOwner();
  if (owner !== 0) {
    const ownerName = owner.getName();
    textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x27), ownerName);   // "Owner: %s"
    if ((screen.world.getLocalPlayer() as CLocalPlayer).getRelation(owner) === RELATION.ALLY) {
      drawInfoText(backBuf, textBuf, INFO_ROW.SALARY_INCOME_OWNER, FONT.ARIAL16, TEXT_COLOR.PALE_YELLOW);
    } else {
      drawInfoText(backBuf, textBuf, INFO_ROW.SALARY_INCOME_OWNER, FONT.ARIAL16, TEXT_COLOR.RED);
    }
  }
}

// drawSelectionInfo: the progress bar of the command running in the local player's own business (not a recruit).
function drawCommandProgress(screen: CGameScreen, backBuf: Surface, selected: SelectedObject) {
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
  let progress = toFloat32(commandProgress);
  if (x87Eq(fromDouble(NO_PROGRESS), commandProgress)) {
    progress = toFloat32(fromDouble(DEFAULT_PROGRESS));
  }
  const boxRect = new Rect();                          // Win32 RECT {left, top, right, bottom}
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
}

// Original: sub_40a997 at 0x40a997
// Draws the info panel of the first selected object: with more than one selected object only a sprite and the
// object's group panel; otherwise portrait, name and status lines, a health bar and, for the local player's own
// objects, the per-kind detail lines and the GameButt.bmp gauge.
// (The original's flow jumps between shared tails and through six jump tables; it is structured here, with the
// same calls in the same order. The jump tables are the *_BY_RELATION and *_TEXT tables above.)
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
  const nameText = format("%s", selected.getTypeName());
  const nameRelation = selected.getLocalRelation();
  drawInfoText(backBuf, nameText, INFO_ROW.NAME, FONT.ARIAL24_BOLD,
      ugt(nameRelation, 4) ? TEXT_COLOR.MINT : NAME_COLOR_BY_RELATION[nameRelation]);
  drawStatusLines(screen, backBuf, localPlayer, selected);
  drawHealthBar(backBuf, selected);
  if (selected.getOwner() === screen.world.getLocalPlayer()) {
    drawOwnObjectDetails(backBuf, localPlayer, selected);
  } else if (selected.getLocalRelation() !== RELATION.UNSEEN) {
    drawOwnerLine(screen, backBuf, selected);
  }
  drawCommandProgress(screen, backBuf, selected);
}
