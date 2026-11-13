// Game screen message log and tooltips: adding messages (game and chat), and drawing the log, the hover texts of
// the HUD and the map, and the text-entry prompt.
// <imports>
import { G } from "../../runtime/globals.ts";
import { int16, ugt } from "../../runtime/mem.ts";
import { GetCursorPos } from "../../runtime/win32.ts";
import { toDouble } from "../../runtime/x87.ts";
import { playGameSound } from "../app.ts";
import { CPacket, Point, Rect } from "../classes.ts";
import { crtFloorOf, format } from "../crt.ts";
import { UNIT_COMMAND } from "../hudIds.ts";
import { BRIBE_BODY, BRIBE_BODY_COUNT, KIND, LIST_OP, MESSAGE_KIND, RELATION, WORLD_LIST } from "../ids.ts";
import { SOUND } from "../soundIds.ts";
import { TEXT_GROUP } from "../textGroups.ts";
import { packPos, posX, posY, withPosX, withPosY } from "../world/pos.ts";
import { CHAT_TARGET } from "./chatEntry.ts";
import { HUD, SLIDERS } from "./layout.ts";
import { cellToScreen, findObjectAtScreen, viewX, viewY } from "./mapView.ts";
import { ALIGN_CENTER, FONT, TEXT_COLOR, showShadowedText } from "../textStyle.ts";
import type { PackedPos } from "../world/pos.ts";
// </imports>
import type { CGameScreen, CLocalPlayer, CMapObject, CMobileObject } from "../classes.ts";
import type { Surface } from "../../host/display.ts";
import type { CText } from "../../runtime/mem.ts";

const FAVOUR_TEXT_THRESHOLD = 1.5;          // favour above this selects the second hover text

// Hover texts of the budget sliders per bribe body (TEXT_GROUP.GAME_SCREEN indices): the income share, and the
// favour points when above / at most FAVOUR_TEXT_THRESHOLD.
const BRIBE_HOVER_TEXTS = [
    { share: 0x3f, points: 0, point: 0 },          // "%1.0f%% of income goes to savings" (no favour line)
    { share: 0x40, points: 0x41, point: 0x42 },    // "%1.0f%% of income is used to bribe army", "Army own %1.0f points
                                                   // worth of favour", "... point worth ..."
    { share: 0x43, points: 0x44, point: 0x45 },    // "... bribe FBI", "FBI own %1.0f points worth of favour", ...
    { share: 0x46, points: 0x47, point: 0x48 },    // "... bribe politician", "Politician own %1.0f points ...", ...
    { share: 0x49, points: 0x4a, point: 0x4b },    // "... bribe police", "Police own %1.0f points ...", ...
];

// The hover text of the armed command over a map object (TEXT_GROUP.GAME_SCREEN indices; every text is "<verb> %s"
// with the object's type name), by target and relation. byCommand is indexed by the code of hudButtons[armedCommand]
// (see below): GO_TO, ATTACK, EXTORT, STAND_GROUND, FRENZY, FORCE_GO_TO, FORCE_ATTACK (UNIT_COMMAND 0..6); 0 = no text.
// hq replaces the GO_TO / FORCE_GO_TO text over an HQ (buildings only; 0 = no HQ case). No button is filled with
// STAND_GROUND or FRENZY; those entries are read only through a code that another button left behind. (The original
// has one switch per copy.)
interface ArmedCommandTexts { hq: number; byCommand: number[] }
const ARMED_COMMAND_TEXTS: Record<string, ArmedCommandTexts> = {
    // "Attack" over an HQ, else "Extort"; "Attack", "Extort", -, "Destroy", as GO_TO, as ATTACK
    BUILDING_ENEMY: { hq: 0x28, byCommand: [0x29, 0x2a, 0x2b, 0, 0x2c, 0x29, 0x2a] },
    BUILDING_ALLY: { hq: 0x2d, byCommand: [0x2e, 0x2f, 0x30, 0, 0x31, 0x2e, 0x2f] },
    // ATTACK has no text over an ownerless building, FORCE_ATTACK has its own ("Attack")
    BUILDING_NO_OWNER: { hq: 0x32, byCommand: [0x33, 0, 0x35, 0, 0x36, 0x33, 0x34] },
    // "Attack" for GO_TO, ATTACK and EXTORT, -, "Terminate", as GO_TO, as ATTACK
    UNIT_ENEMY: { hq: 0, byCommand: [0x37, 0x38, 0x39, 0, 0x3a, 0x37, 0x38] },
    UNIT_ALLY: { hq: 0, byCommand: [0x3b, 0x3c, 0x3d, 0, 0x3e, 0x3b, 0x3c] },
};

/**
 * Returns the hover label's position: the object's cell in screen coordinates.
 *
 * Split from: drawMessagesAndTooltips (sub_40c2c2), by way of drawMapHoverLabel; the original has three copies.
 */
function hoverLabelPosition(screen: CGameScreen, hovered: CMapObject): { x: number; y: number } {
    const { x, y } = cellToScreen(screen, hovered.getPosition());
    return { x: viewX(screen, x), y: viewY(screen, y) };
}

/**
 * Returns true if (x, y) lies strictly inside the map view (all four bounds exclusive): the hover label test.
 *
 * Split from: drawMessagesAndTooltips (sub_40c2c2), by way of drawMapHoverLabel; the original has three copies.
 */
function isInsideMapView(screen: CGameScreen, x: number, y: number): boolean {
    return !(screen.mapViewLeft >= x) && !(((screen.mapViewLeft + screen.mapViewWidth) | 0) <= x)
        && !(screen.mapViewTop >= y) && !(((screen.mapViewTop + screen.mapViewHeight) | 0) <= y);
}

/**
 * Returns the text of the command armed for the selection over `hovered`, or null when there is none: nothing is
 * selected, the first selected object is not a unit, no command is armed, the code of hudButtons[armedCommand] (not the
 * armed button's, see below) is past FORCE_ATTACK, or `texts` has no text for it.
 *
 * The caller keeps textBuf on null.
 *
 * Split from: drawMessagesAndTooltips (sub_40c2c2), by way of drawMapHoverLabel; the original has five copies, each a
 * switch on the code.
 */
function formatArmedCommandText(screen: CGameScreen, hovered: CMapObject, texts: ArmedCommandTexts): string | null {
    const lst = screen.selectionList;
    const b = lst.seek(LIST_OP.FIRST, 0);
    if (b === 0) return null;
    if (!b.isMobileObject()) return null;
    if (screen.armedCommand <= -1) return null;
    // Original bug: armedCommand, a command id, is used as a HUD button index, on every map. Ids 0..2 sit on their own
    // buttons. FORCE_ATTACK (6) reads recruit slot 0 and shows GO_TO's text, FORCE_GO_TO (5) reads large button 5
    // (PATROL) and shows none, PATROL (8) reads recruit slot 2 and shows EXTORT's text, or GO_TO's before that
    // button is filled.
    // An index >= 18 addresses memory past the 18 hudButtons elements; the port throws.
    if (screen.armedCommand >= 18) throw new Error("drawMessagesAndTooltips: hudButtons index " + screen.armedCommand + " is past its 18 elements");
    const t = int16(screen.hudButtons[screen.armedCommand].getCommandCode());
    if (t > 6) return null;
    let textIndex = texts.byCommand[t];
    if ((t === UNIT_COMMAND.GO_TO || t === UNIT_COMMAND.FORCE_GO_TO) && texts.hq !== 0 &&
        hovered.getKind() === KIND.HQ) {
        textIndex = texts.hq;
    }
    if (textIndex === 0) return null;
    const name = hovered.getTypeName();
    return format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, textIndex), name);
}

// Original: sub_40ffd0 at 0x40ffd0
/**
 * Appends a message to the log, defaulting position to the HQ and playing a sound for a chat line.
 *
 * position is packed (low 16 bits x, high 16 bits y). If it is negative, the position of the first HQ
 * (KIND.HQ) of WORLD_LIST.LOCAL_BUILDINGS is used; MESSAGE_KIND.CHAT plays Message.wav. Appends the message to
 * messageLog.
 */
export function addMessage(screen: CGameScreen, kind: number, text: CText | 0, position: PackedPos) {
    if (posX(position) < 0 || posY(position) < 0) {
        const list = screen.world.getCategoryList(WORLD_LIST.LOCAL_BUILDINGS);
        let object = list.seek(LIST_OP.FIRST, 0);
        if (object !== 0 && object.getKind() !== KIND.HQ) {
            do {
                object = list.seek(LIST_OP.NEXT, 0);
                if (object === 0) break;
            } while (object.getKind() !== KIND.HQ);
        }
        if (object !== 0) {
            position = object.getPosition();
        } else {
            position = withPosX(position, 0);
            position = withPosY(position, 0);
        }
    }
    if (kind === MESSAGE_KIND.CHAT) {
        playGameSound(SOUND.MESSAGE, 0);
    }
    screen.messageLog.addMessage(text, position, kind);
}

// Original: sub_410080 at 0x410080
/**
 * Parses a chat packet into sender and text and appends "sender: text" to the message log.
 *
 * Splits the message into sender and text; on success formats "%s: %s" and appends it as a MESSAGE_KIND.CHAT
 * message with position (-1,-1) via addMessage.
 */
export function addChatPacketMessage(screen: CGameScreen, packet: CPacket) {
    let message = "";
    const localPlayer = screen.world.getLocalPlayer();
    const playerNumber = (localPlayer as CLocalPlayer).getPlayerNumber();
    // Original bug: the original can overflow its two buffers here (the lengths come from the packet); the port copies
    // into JS strings, so nothing is overwritten.
    const chat = packet.readTargetedChatMessage(playerNumber);
    if (chat.ok === 0) {
        return;
    }
    const noPosition = -1;
    const posLo = noPosition & 0xffff;
    const posHi = noPosition & 0xffff;
    message = format("%s: %s", chat.sender, chat.text);
    // packed posLo | posHi<<16
    addMessage(screen, MESSAGE_KIND.CHAT, message, packPos(posLo, posHi));
}

// Original: sub_40c2c2 at 0x40c2c2
/**
 * Draws the message log, HUD/map hover texts, the text-entry prompt and message icons.
 *
 * The hover text is the HUD tooltip values under the cursor (y >= 380), or else the hover text of the map object
 * under the cursor. The texts are HTML labels (ui/labels.ts); one icon per message is blitted last.
 */
export function drawMessagesAndTooltips(screen: CGameScreen) {
    const backBuf = G.app.getBackBuffer() as Surface;
    drawMessageLog(screen);
    const cursor = new Point();
    GetCursorPos(cursor);
    drawHoverText(screen, cursor);
    drawTextEntryPrompt(screen);
    drawMessageIcons(screen, backBuf);
    const widget = screen.textEntryWidget;
    if (widget !== 0) {
        // textEntryWidget is either 0 or a CTextWidget, so this is CTextWidget.draw.
        widget.draw();
    }
}

/**
 * Draws the message log, one line per message, coloured by message kind.
 *
 * Split from: drawMessagesAndTooltips (sub_40c2c2), part 1.
 */
function drawMessageLog(screen: CGameScreen) {
    let lineY = HUD.menuButton.bottom;
    const msgLog = screen.messageLog;
    let msg = screen.messageLog.iterateMessages(1);
    while (msg !== null) {
        const msgText = msg.text;
        // The text colour by message kind (an int32: CMessageLogEntry stores kind | 0).
        switch (msg.kind) {
            case MESSAGE_KIND.CHAT:
                showShadowedText(msgText, 25, lineY, 700, FONT.ARIAL16_BOLD, TEXT_COLOR.GREEN);
                break;
            case MESSAGE_KIND.DEFEAT:
            case MESSAGE_KIND.VICTORY:
            case MESSAGE_KIND.ELIMINATED:
                if (screen.world.isInNetworkGame()) {
                    showShadowedText(msgText, 25, lineY, 700, FONT.ARIAL16_BOLD, TEXT_COLOR.RED);
                }
                break;
            default:                                          // INFO, WARNING and unknown kinds
                showShadowedText(msgText, 25, lineY, 700, FONT.ARIAL16_BOLD, TEXT_COLOR.PALE_YELLOW);
                break;
        }
        lineY = (lineY + 16) | 0;
        msg = msgLog.iterateMessages(0);
    }
}

/**
 * Draws the hover text under the cursor.
 *
 * Above the HUD (y < 380) it is the label of the map object under the cursor; over the HUD, unless a HUD button shows
 * its tooltip, the budget slider texts.
 *
 * Split from: drawMessagesAndTooltips (sub_40c2c2), part 2.
 */
function drawHoverText(screen: CGameScreen, cursor: Point) {
    if (cursor.y < 380) {
        drawMapHoverLabel(screen, cursor);
        return;
    }
    if (screen.tooltipButtonIndex !== -1) return;
    drawBudgetSliderTexts(screen, cursor);
}

/**
 * The label of the map object under the cursor: its type name, or the armed command's text for it, coloured by
 * relation.
 */
function drawMapHoverLabel(screen: CGameScreen, cursor: Point) {
    let labelX = 0;
    let labelY = 0;
    let textBuf = "";
    const hovered = findObjectAtScreen(screen, cursor.x, cursor.y, 0);
    if (hovered === 0) return;
    // The hover label's colour (a TEXT_COLOR, centred) for the shared showShadowedText call at the end; -1 = no
    // hover label.
    let tail = -1;
    L_tail: {
        if (hovered.getKind() === KIND.BUSINESS || hovered.getKind() === KIND.HQ) {
            ({ x: labelX, y: labelY } = hoverLabelPosition(screen, hovered));
            // Original bug: the unbounded sprintf can overflow the 0x54-byte textBuf here; the port formats into a JS
            // string, so nothing is overwritten.
            textBuf = format("%s", hovered.getTypeName());
            if (!isInsideMapView(screen, labelX, labelY)) break L_tail;
            const relation = hovered.getLocalRelation();
            if (ugt(relation, 4)) break L_tail;
            switch (relation) {
                case RELATION.SELF: case 4:                    // 4: tested by the original, never stored
                    tail = TEXT_COLOR.GREEN + ALIGN_CENTER;
                    break;
                case RELATION.ENEMY: {
                    tail = TEXT_COLOR.RED + ALIGN_CENTER;
                    const armedText = formatArmedCommandText(screen, hovered, ARMED_COMMAND_TEXTS.BUILDING_ENEMY);
                    if (armedText !== null) textBuf = armedText;
                    break;
                }
                case RELATION.ALLY: {
                    tail = TEXT_COLOR.PALE_YELLOW + ALIGN_CENTER;
                    const armedText = formatArmedCommandText(screen, hovered, ARMED_COMMAND_TEXTS.BUILDING_ALLY);
                    if (armedText !== null) textBuf = armedText;
                    break;
                }
                case RELATION.NO_OWNER: {
                    tail = TEXT_COLOR.MINT + ALIGN_CENTER;
                    const armedText = formatArmedCommandText(screen, hovered, ARMED_COMMAND_TEXTS.BUILDING_NO_OWNER);
                    if (armedText !== null) textBuf = armedText;
                    break;
                }
            }
        } else {
            if (hovered.getKind() === KIND.POLICE_STATION) {
                ({ x: labelX, y: labelY } = hoverLabelPosition(screen, hovered));
                // Original bug: the unbounded sprintf can overflow the 0x54-byte textBuf here; the port formats into a
                // JS string, so nothing is overwritten.
                textBuf = format("%s", hovered.getTypeName());
                if (!isInsideMapView(screen, labelX, labelY)) break L_tail;
                tail = TEXT_COLOR.MINT + ALIGN_CENTER;
                break L_tail;
            }
            if (!hovered.isMobileObject()) break L_tail;
            ({ x: labelX, y: labelY } = hoverLabelPosition(screen, hovered));
            // Original bug: the unbounded sprintf can overflow the 0x54-byte textBuf here; the port formats into a JS
            // string, so nothing is overwritten.
            textBuf = format("%s", hovered.getTypeName());
            if (!isInsideMapView(screen, labelX, labelY)) break L_tail;
            const relation = hovered.getLocalRelation();
            if (ugt(relation, 4)) break L_tail;
            switch (relation) {
                case RELATION.SELF: case 4:                    // 4: tested by the original, never stored
                    tail = TEXT_COLOR.GREEN + ALIGN_CENTER;
                    break;
                case RELATION.NO_OWNER:
                    tail = TEXT_COLOR.MINT + ALIGN_CENTER;
                    break;
                case RELATION.ENEMY: {
                    const armedText = formatArmedCommandText(screen, hovered, ARMED_COMMAND_TEXTS.UNIT_ENEMY);
                    if (armedText !== null) textBuf = armedText;
                    const owner = (hovered as CMobileObject).getHostObject();
                    if (!owner.isVisible()) break L_tail;
                    tail = TEXT_COLOR.RED + ALIGN_CENTER;
                    break;
                }
                case RELATION.ALLY: {
                    const armedText = formatArmedCommandText(screen, hovered, ARMED_COMMAND_TEXTS.UNIT_ALLY);
                    if (armedText !== null) textBuf = armedText;
                    const owner = (hovered as CMobileObject).getHostObject();
                    if (!owner.isVisible()) break L_tail;
                    tail = TEXT_COLOR.PALE_YELLOW + ALIGN_CENTER;
                    break;
                }
            }
        }
    }
    if (tail !== -1) {
        showShadowedText(textBuf, labelX, labelY, 150, FONT.ARIAL16_BOLD, tail);
    }
    return;
}

/** The budget slider under the cursor: its income share and, for a bribed body, the favour points owed. */
function drawBudgetSliderTexts(screen: CGameScreen, cursor: Point) {
    let textBuf: string;
    const localPlayer = screen.world.getLocalPlayer();
    // The budget sliders, one per bribe body: hovering one (its rectangle widened by 40 to the right) shows the
    // body's income share and, for the four bribed bodies, the favour points it owes. (The original loops over
    // "categories" 5..9 and switches on category - 5, one copy of the texts per case.)
    for (let body = 0; body < BRIBE_BODY_COUNT; body++) {
        const slider = SLIDERS[body];
        if (slider.left < cursor.x &&
            ((slider.right + 40) | 0) > cursor.x &&
            slider.top < cursor.y &&
            slider.bottom > cursor.y) {
            const texts = BRIBE_HOVER_TEXTS[body];
            const p = screen.world.getBribeSharePercent(body);
            textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, texts.share), p);
            showShadowedText(textBuf, 232, 555, 248, FONT.ARIAL16, TEXT_COLOR.PALE_YELLOW);
            if (body !== BRIBE_BODY.KEPT) {
                const q = (localPlayer as CLocalPlayer).getFavourPoints(body);
                const favour = toDouble(crtFloorOf(q));
                if (favour > FAVOUR_TEXT_THRESHOLD) {
                    textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, texts.points), favour);
                } else {
                    textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, texts.point), favour);
                }
                showShadowedText(textBuf, 232, 573, 248, FONT.ARIAL16, TEXT_COLOR.PALE_YELLOW);
            }
        }
    }
}

/**
 * Draws the prompt of the open chat entry ("Message:", or the mode's key).
 *
 * Split from: drawMessagesAndTooltips (sub_40c2c2), part 3.
 */
function drawTextEntryPrompt(screen: CGameScreen) {
    let textBuf: string;
    if (screen.textEntryWidget !== 0) {
        textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x4c));   // "Message:"
        const mode = screen.textEntryMode;
        if (mode === CHAT_TARGET.ALL) {
            textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x4d));   // "Message (enter):"
        } else if (mode === CHAT_TARGET.GROUP_1) {
            textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x4e));   // "Message (F9):"
        } else if (mode === CHAT_TARGET.GROUP_2) {
            textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x4f));   // "Message (F11):"
        } else if (mode === CHAT_TARGET.GROUP_3) {
            textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x50));   // "Message (F12):"
        }
        showShadowedText(textBuf, 5, (HUD.minimap.top - 30) | 0, 96, FONT.ARIAL16_BOLD, TEXT_COLOR.PALE_YELLOW);
    }
}

/**
 * Draws one message icon per log line.
 *
 * Split from: drawMessagesAndTooltips (sub_40c2c2), part 4.
 */
function drawMessageIcons(screen: CGameScreen, backBuf: Surface) {
    let iconY = HUD.menuButton.bottom;
    const iconRect = new Rect();
    iconRect.left = 0;
    iconRect.top = 43;
    iconRect.right = 16;
    iconRect.bottom = 59;
    const iconLog = screen.messageLog;
    if (screen.messageLog.iterateMessages(1) !== null) {
        do {
            backBuf.drawSurface(screen.buttonSurface, iconRect, 5, iconY);
            iconY = (iconY + 16) | 0;
        } while (iconLog.iterateMessages(0) !== null);
    }
}
