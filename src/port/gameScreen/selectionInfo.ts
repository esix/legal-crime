// Game screen info panel: name, owner, status and detail lines of the selected unit or building.
// <imports>
import { fillRect } from "../../host/draw.ts";
import { G } from "../../runtime/globals.ts";
import { int16, ugt } from "../../runtime/mem.ts";
import { VK_SHIFT } from "../../runtime/winsdk.ts";
import { fromDouble, mul, toDouble } from "../../runtime/x87.ts";
import { CTileSet, NO_PROGRESS, Rect } from "../classes.ts";
import { cString, crtFtol, format } from "../crt.ts";
import { HUD_PORTRAIT, HUD_SPRITE } from "../hudIds.ts";
import { DISTRICT_CLASS, FACTORY_ID, ILLEGAL_KIND, KIND, LIST_OP, PERCENT, RELATION, UNIT_TYPE } from "../ids.ts";
import { isKeyDown } from "../keyState.ts";
import { formatNumberWithSpaces } from "../text.ts";
import { TEXT_GROUP } from "../textGroups.ts";
import { HUD } from "./layout.ts";
import { FONT, TEXT_COLOR, showShadowedText } from "../textStyle.ts";
// </imports>
import type {
    CBusinessBuilding, CCharacter, CCityBlock, CCommand, CGameScreen, CLocalPlayer, CMapObject
} from "../classes.ts";
import type { Surface } from "../../host/display.ts";
import type { CText } from "../../runtime/mem.ts";

const DEFAULT_PROGRESS = 50;                // progress shown instead of NO_PROGRESS
const PROGRESS_BAR_WIDTH = 252;             // command progress bar width in pixels at progress 1

// The info panel's text column, and the y of each of its lines.
const INFO_TEXT_X = 320;
const INFO_TEXT_WIDTH = 165;
const INFO_ROW = {
    NAME: 395,
    STATUS: 419,
    // an own HQ's market shares
    HQ_BOOTLEGGING: 434,
    HQ_ENTERTAINMENT: 449,
    HQ_GAMBLING: 464,
    HQ_TROUBLESHOOTING: 479,
    // a unit's salary, a building's income, or another player's name
    SALARY_INCOME_OWNER: 437,
    // uncollected income or carried money
    MONEY: 455,
    MARKET_SHARE: 470,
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

/** Shows a line of the info panel's text column (an HTML label). */
function drawInfoText(text: CText | 0, row: number, font: number, color: number) {
    showShadowedText(text, INFO_TEXT_X, row, INFO_TEXT_WIDTH, font, color);
}

/**
 * Draws the status line (the unit or business type) at the colour of the relation; relations above maxRelation
 * draw in MINT.
 */
function drawStatusLine(text: string, relation: number, maxRelation: number) {
    const color = ugt(relation, maxRelation) ? TEXT_COLOR.MINT : STATUS_COLOR_BY_RELATION[relation];
    if (color !== NO_STATUS_LINE) {
        drawInfoText(text, INFO_ROW.STATUS, FONT.ARIAL16_BOLD, color);
    }
}

/**
 * Draws the status line of a unit or a business, or the HQ lines.
 *
 * Split from: drawSelectionInfo (sub_40a997).
 */
function drawStatusLines(screen: CGameScreen, localPlayer: CLocalPlayer | 0, selected: CMapObject) {
    let textBuf: string;
    let sharePercent: number;
    if (selected.isMobileObject()) {
        const kind = selected.getKind();
        if (kind === KIND.CHARACTER) {
            const character = selected as CCharacter;
            const unitType = character.getUnitType();
            // sprintf with the string as format, no arguments
            textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, unitType > 0xc ? 0xb : UNIT_NAME_TEXT[unitType]));
            if (character.isDisguised()) {
                textBuf += cString(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0xc));   // "(Disguised)"
            }
        } else if (kind === KIND.COP) {
            textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0xd));   // "Sergeant"
        } else {
            textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0xe));   // "Unkonwn"
        }
        drawStatusLine(textBuf, selected.getLocalRelation(), 4);
    } else if (selected.getKind() === KIND.BUSINESS) {
        // the business type is shown for the local player's own, enemy and ownerless businesses (relation 4 is tested
        // by the original but never stored; RELATION.UNSEEN is 5)
        if (selected.getLocalRelation() === RELATION.SELF || selected.getLocalRelation() === 4 ||
            selected.getLocalRelation() === RELATION.ENEMY || selected.getLocalRelation() === RELATION.NO_OWNER) {
            const illegalKind = (selected as CBusinessBuilding).getIllegalKind();
            if (illegalKind > 5) {
                textBuf = cString(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x18));   // "Unknown"
            } else if (illegalKind === ILLEGAL_KIND.LEGAL) {
                const districtClass = (selected.getParentBlock() as CCityBlock).getDistrictClass();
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
        drawStatusLine(textBuf, selected.getLocalRelation(), 5);
    } else if (selected.getKind() === KIND.HQ) {
        if (selected.getOwner() !== screen.world.getLocalPlayer()) {
            const relation = selected.getLocalRelation();
            if (relation === RELATION.ENEMY) {
                drawInfoText(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x1f), INFO_ROW.STATUS, FONT.ARIAL16_BOLD, TEXT_COLOR.RED);   // "Headquarters"
            } else if (relation === RELATION.ALLY) {
                drawInfoText(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x20), INFO_ROW.STATUS, FONT.ARIAL16_BOLD, TEXT_COLOR.PALE_YELLOW);   // "Headquarters"
            }
        } else {
            drawInfoText(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x19), INFO_ROW.STATUS, FONT.ARIAL16_BOLD, TEXT_COLOR.GREEN);   // "Headquarters"
            const player = localPlayer as CLocalPlayer;
            sharePercent = toDouble(mul(fromDouble(player.getMarketShare(ILLEGAL_KIND.BOOTLEGGING)),
                fromDouble(PERCENT)));
            // sprintf(buf, fmt, double)
            // "Bootlegging: %3.0f%%"
            textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x1b), sharePercent);
            drawInfoText(textBuf, INFO_ROW.HQ_BOOTLEGGING, FONT.ARIAL16, TEXT_COLOR.GREEN);
            sharePercent = toDouble(mul(fromDouble(player.getMarketShare(ILLEGAL_KIND.ENTERTAINMENT)),
                fromDouble(PERCENT)));
            // "Entertainment: %3.0f%%"
            textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x1c), sharePercent);
            drawInfoText(textBuf, INFO_ROW.HQ_ENTERTAINMENT, FONT.ARIAL16, TEXT_COLOR.GREEN);
            sharePercent = toDouble(mul(fromDouble(player.getMarketShare(ILLEGAL_KIND.GAMBLING)), fromDouble(PERCENT)));
            // "Gambling: %3.0f%%"
            textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x1d), sharePercent);
            drawInfoText(textBuf, INFO_ROW.HQ_GAMBLING, FONT.ARIAL16, TEXT_COLOR.GREEN);
            sharePercent = toDouble(mul(fromDouble(player.getMarketShare(ILLEGAL_KIND.TROUBLESHOOTING)), fromDouble(PERCENT)));
            // "Troubleshooting: %3.0f%%"
            textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x1e), sharePercent);
            drawInfoText(textBuf, INFO_ROW.HQ_TROUBLESHOOTING, FONT.ARIAL16, TEXT_COLOR.GREEN);
        }
    }
}

/**
 * Draws the health bar.
 *
 * Split from: drawSelectionInfo (sub_40a997).
 */
function drawHealthBar(backBuf: Surface, selected: CMapObject) {
    let healthPercent: number;
    let barColor: number;
    const boxRect = new Rect();                          // Win32 RECT {left, top, right, bottom}
    if (selected.getMaxHitPoints() === 0) {
        healthPercent = 100;
    } else {
        const scaledHitPoints = Math.imul(selected.getHitPoints(), 100);
        healthPercent = (scaledHitPoints / selected.getMaxHitPoints()) | 0;
    }
    // health bar: green above 50 %, yellow above 25 %, else red, on a black box
    if (healthPercent > 50) {
        barColor = 0x00ff00;
    } else if (healthPercent > 25) {
        barColor = 0x00ffff;
    } else {
        barColor = 0x0000ff;
    }
    boxRect.left = 233;
    boxRect.top = 493;
    boxRect.right = 318;
    boxRect.bottom = 502;
    fillRect(backBuf, boxRect.left, boxRect.top, boxRect.right, boxRect.bottom, 0x000000);
    boxRect.left = 235;
    boxRect.top = 495;
    boxRect.bottom = 500;
    boxRect.right = (Math.floor((Math.imul(healthPercent, 81) >>> 0) / 100) + boxRect.left) | 0;
    fillRect(backBuf, boxRect.left, boxRect.top, boxRect.right, boxRect.bottom, barColor);
}

/**
 * Draws the details of the local player's own object: salary or income, uncollected income and market share, carried
 * money.
 *
 * Split from: drawSelectionInfo (sub_40a997).
 */
function drawOwnObjectDetails(localPlayer: CLocalPlayer | 0, selected: CMapObject) {
    let textBuf: string;
    // selected, typed for the branches below that find it a unit or a business
    const character = selected as CCharacter;
    const business = selected as CBusinessBuilding;
    if (selected.isMobileObject()) {
        if (character.getSalary() !== 0) {
            const salary = formatNumberWithSpaces(character.getSalary());
            textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x21), salary);   // "Salary: $%s"
            drawInfoText(textBuf, INFO_ROW.SALARY_INCOME_OWNER, FONT.ARIAL16, TEXT_COLOR.GREEN);
        }
    } else if (selected.getKind() !== KIND.HQ) {
        const income = formatNumberWithSpaces(business.computeIncome());
        textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x22), income);   // "Income: $%s"
        drawInfoText(textBuf, INFO_ROW.SALARY_INCOME_OWNER, FONT.ARIAL16, TEXT_COLOR.GREEN);
    }
    if (selected.getKind() === KIND.BUSINESS) {
        const accumulated = formatNumberWithSpaces(business.getAccumulatedIncome());
        textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x23), accumulated);   // "Uncollected: $%s"
        if (business.getIllegalKind() !== ILLEGAL_KIND.SUPPORT) {
            drawInfoText(textBuf, INFO_ROW.MONEY, FONT.ARIAL16, TEXT_COLOR.GREEN);
        }
        // the market share of the four illegal kinds with a market (illegal kind 1..4)
        if (!ugt((business.getIllegalKind() - 1) | 0, 3)) {
            const sharePercent = toDouble(mul(fromDouble((localPlayer as CLocalPlayer).getMarketShare(business.getIllegalKind())), fromDouble(PERCENT)));
            textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x24), sharePercent);   // "Market share: %3.0f%%"
            drawInfoText(textBuf, INFO_ROW.MARKET_SHARE, FONT.ARIAL16, TEXT_COLOR.GREEN);
        }
    }
    if (selected.getKind() === KIND.CHARACTER && character.getUnitType() === UNIT_TYPE.COLLECTOR) {
        const carried = formatNumberWithSpaces(character.getCarriedMoney());
        textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x25), carried);   // "Money carried: $%s"
        drawInfoText(textBuf, INFO_ROW.MONEY, FONT.ARIAL16, TEXT_COLOR.GREEN);
    }
    if (selected.getKind() === KIND.CHARACTER && character.getUnitType() === UNIT_TYPE.THIEF && character.getCarriedMoney() > 0) {
        const carried = formatNumberWithSpaces(character.getCarriedMoney());
        textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x26), carried);   // "Money carried: $%s"
        drawInfoText(textBuf, INFO_ROW.MONEY, FONT.ARIAL16, TEXT_COLOR.GREEN);
    }
}

/**
 * Draws the owner of another player's object, once seen.
 *
 * Split from: drawSelectionInfo (sub_40a997).
 */
function drawOwnerLine(screen: CGameScreen, selected: CMapObject) {
    let textBuf: string;
    const owner = selected.getOwner();
    if (owner !== 0) {
        const ownerName = owner.getName();
        textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x27), ownerName);   // "Owner: %s"
        if ((screen.world.getLocalPlayer() as CLocalPlayer).getRelation(owner) === RELATION.ALLY) {
            drawInfoText(textBuf, INFO_ROW.SALARY_INCOME_OWNER, FONT.ARIAL16, TEXT_COLOR.PALE_YELLOW);
        } else {
            drawInfoText(textBuf, INFO_ROW.SALARY_INCOME_OWNER, FONT.ARIAL16, TEXT_COLOR.RED);
        }
    }
}

/**
 * Draws the progress bar of the command running in the local player's own business (not a recruit).
 *
 * Split from: drawSelectionInfo (sub_40a997).
 */
function drawCommandProgress(screen: CGameScreen, backBuf: Surface, selected: CMapObject) {
    if (selected.getKind() !== KIND.BUSINESS) {
        return;
    }
    if (selected.getOwner() !== screen.world.getLocalPlayer()) {
        return;
    }
    if (selected.getCurrentCommand() === 0) {
        return;
    }
    if ((selected.getCurrentCommand() as CCommand).getFactoryId() === FACTORY_ID.RECRUIT) {
        return;
    }
    let progress = (selected.getCurrentCommand() as CCommand).getProgress();
    if (NO_PROGRESS === progress) {
        progress = DEFAULT_PROGRESS;
    }
    const boxRect = new Rect();                          // Win32 RECT {left, top, right, bottom}
    boxRect.left = 0;
    boxRect.top = 0;
    boxRect.right = 258;
    boxRect.bottom = 43;
    backBuf.drawSurface(screen.buttonSurface, boxRect, HUD.selectionPanel.left, (HUD.selectionPanel.bottom - 49) | 0);
    boxRect.left = 0;
    boxRect.top = 63;
    boxRect.right = crtFtol(mul(fromDouble(progress), fromDouble(PROGRESS_BAR_WIDTH)));
    boxRect.bottom = 100;
    backBuf.drawSurface(screen.buttonSurface, boxRect, (HUD.selectionPanel.left + 3) | 0, (HUD.selectionPanel.bottom - 46) | 0);
}

// Original: sub_40a997 at 0x40a997
/**
 * Draws the info panel (portrait, name, status, health, details) of the first selected object.
 *
 * With more than one selected object only a sprite and the object's group panel; otherwise portrait, name and status
 * lines, a health bar and, for the local player's own objects, the per-kind detail lines and the GameButt.bmp gauge.
 *
 * (The original's flow jumps between shared tails and through six jump tables; it is structured here, with the same
 * calls in the same order. The jump tables are the *_BY_RELATION and *_TEXT tables above.)
 */
export function drawSelectionInfo(screen: CGameScreen) {
    const backBuf = G.app.getBackBuffer() as Surface;
    const localPlayer = screen.world.getLocalPlayer();
    if (screen.selectionList.items.getCount() === 0) {
        return;
    }
    const shiftHeld = isKeyDown(VK_SHIFT) ? 1 : 0;
    // the list is not empty (tested above)
    const selected = screen.selectionList.seek(LIST_OP.FIRST, 0) as CMapObject;
    const sprites = screen.sprites as CTileSet;
    sprites.setClipRect(HUD.selectionPanel.left, HUD.selectionPanel.top, HUD.selectionPanel.right, HUD.selectionPanel.bottom);
    if (int16(screen.selectionList.items.getCount()) > 1) {
        sprites.drawSprite(HUD_SPRITE.GROUP_PORTRAIT, HUD_PORTRAIT.X, HUD_PORTRAIT.Y, -1);
        selected.drawGroupPanel(sprites, shiftHeld);
        return;
    }
    selected.drawInfoPanel(sprites, shiftHeld);
    const nameText = format("%s", selected.getTypeName());
    const nameRelation = selected.getLocalRelation();
    drawInfoText(nameText, INFO_ROW.NAME, FONT.ARIAL24_BOLD,
        ugt(nameRelation, 4) ? TEXT_COLOR.MINT : NAME_COLOR_BY_RELATION[nameRelation]);
    drawStatusLines(screen, localPlayer, selected);
    drawHealthBar(backBuf, selected);
    if (selected.getOwner() === screen.world.getLocalPlayer()) {
        drawOwnObjectDetails(localPlayer, selected);
    } else if (selected.getLocalRelation() !== RELATION.UNSEEN) {
        drawOwnerLine(screen, selected);
    }
    drawCommandProgress(screen, backBuf, selected);
}
