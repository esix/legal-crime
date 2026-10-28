// Game screen message log and tooltips: adding messages (game and chat), and drawing the log, the hover texts of
// the HUD and the map, and the text-entry prompt.
// <imports>
import { G } from "../../runtime/globals.ts";
import { highInt16, int16, pack16, setHi16, setLo16, ugt } from "../../runtime/mem.ts";
import { GetCursorPos } from "../../runtime/win32.ts";
import { fromDouble, toDouble, x87Gt } from "../../runtime/x87.ts";
import { playGameSound } from "../app.ts";
import { CPacket, Point, Rect } from "../classes.ts";
import { crtFloor, format } from "../crt.ts";
import { BRIBE_BODY, BRIBE_BODY_COUNT, KIND, LIST_OP, MESSAGE_KIND, RELATION, WORLD_LIST } from "../ids.ts";
import { SOUND } from "../soundIds.ts";
import { drawShadowedText } from "../text.ts";
import { TEXT_GROUP } from "../textGroups.ts";
import { HUD, SLIDERS } from "./layout.ts";
import { cellToScreen, findObjectAtScreen } from "./mapView.ts";
import { ALIGN_CENTER, FONT, TEXT_COLOR } from "../textStyle.ts";
// </imports>
import type { CGameScreen, CLocalPlayer } from "../classes.ts";
import type { Surface } from "../../host/display.ts";
import type { CText } from "../../host/draw.ts";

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

// Original: sub_40ffd0 at 0x40ffd0
// position is packed (low 16 bits x, high 16 bits y). If it is negative, the position of the first HQ
// (KIND.HQ) of WORLD_LIST.LOCAL_BUILDINGS is used; MESSAGE_KIND.CHAT plays Message.wav. Appends the message to
// messageLog and returns its result.
/** Appends a message to the log, defaulting position to the HQ and playing a sound for a chat line. */
export function addMessage(screen: CGameScreen, kind: number, text: CText | 0, position: number) {
  if (int16(position) < 0 || highInt16(position) < 0) {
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
      position = setLo16(position, 0);
      position = setHi16(position, 0);
    }
  }
  if (kind === MESSAGE_KIND.CHAT) {
    playGameSound(SOUND.MESSAGE, 0);
  }
  return screen.messageLog.addMessage(text, position, kind);
}

// Original: sub_410080 at 0x410080
// Splits the message into sender and text; on success formats "%s: %s" and appends it as a MESSAGE_KIND.CHAT
// message with position (-1,-1) via addMessage. Returns 0 on failure or addMessage's result.
/** Parses a chat packet into sender and text and appends "sender: text" to the message log. */
export function addChatPacketMessage(screen: CGameScreen, packet: CPacket) {
  let message = "";
  const localPlayer = screen.world.getLocalPlayer();
  const playerNumber = (localPlayer as CLocalPlayer).getPlayerNumber();
  // Original bug: the original can overflow its two buffers here (the lengths come from the packet); the port copies
  // into JS strings, so nothing is overwritten.
  const chat = packet.readTargetedChatMessage(playerNumber);
  if (chat.ok === 0) {
    return 0;
  }
  const noPosition = -1;
  const posLo = noPosition & 0xffff;
  const posHi = noPosition & 0xffff;
  message = format("%s: %s", chat.sender, chat.text);
  // packed posLo | posHi<<16
  return addMessage(screen, MESSAGE_KIND.CHAT, message, pack16(posLo, posHi));
}

// Original: sub_40c2c2 at 0x40c2c2
// Returns 0, or the result of the text-entry widget's first virtual method.
// Draws the message log, the HUD tooltip values under the cursor (y >= 0x17c) or the hover text of the
// map object under the cursor, the text-entry prompt, then blits one icon per message.
/** Draws the message log, HUD/map hover texts, the text-entry prompt and message icons. */
export function drawMessagesAndTooltips(screen: CGameScreen) {
  const backBuf = G.app.getBackBuffer() as Surface;
  let lineY = HUD.menuButton.bottom;
  let textBuf = "";
  const msgLog = screen.messageLog;
  let msg = screen.messageLog.iterateMessages(1);
  if (msg !== null) {
    do {
      const msgText = msg.text;
      // The text colour by message kind (an int32: CMessageLogEntry stores kind | 0).
      switch (msg.kind) {
        case MESSAGE_KIND.CHAT:
          drawShadowedText(backBuf, msgText, 0x19, lineY, 0x2bc, FONT.ARIAL16_BOLD, TEXT_COLOR.GREEN);
          break;
        case MESSAGE_KIND.DEFEAT:
        case MESSAGE_KIND.VICTORY:
        case MESSAGE_KIND.ELIMINATED:
          if (screen.world.isCommandRelayEnabled() !== 0) {
            drawShadowedText(backBuf, msgText, 0x19, lineY, 0x2bc, FONT.ARIAL16_BOLD, TEXT_COLOR.RED);
          }
          break;
        default:                                          // INFO, WARNING and unknown kinds
          drawShadowedText(backBuf, msgText, 0x19, lineY, 0x2bc, FONT.ARIAL16_BOLD, TEXT_COLOR.PALE_YELLOW);
          break;
      }
      lineY = (lineY + 0x10) | 0;
      msg = msgLog.iterateMessages(0);
    } while (msg !== null);
  }
  const cursor = new Point();
  GetCursorPos(cursor);
  let labelX = 0;
  let labelY = 0;
  L_hoverText: {
    if (cursor.y < 0x17c) {
      const hovered = findObjectAtScreen(screen, cursor.x, cursor.y, 0);
      if (hovered === 0) break L_hoverText;
      // The hover label's colour (a TEXT_COLOR, centred) for the shared drawShadowedText call at the end; -1 = no
      // hover label.
      let tail = -1;
      L_tail: {
        if (hovered.getKind() === KIND.BUSINESS || hovered.getKind() === KIND.HQ) {
          ({ x: labelX, y: labelY } = cellToScreen(screen, hovered.getPosition()));
          labelX = (((labelX - screen.scrollX) | 0) + screen.mapViewLeft) | 0;
          labelY = (((labelY - screen.scrollY) | 0) + screen.mapViewTop) | 0;
          // Original bug: the unbounded sprintf can overflow the 0x54-byte textBuf here; the port formats into a JS
          // string, so nothing is overwritten.
          textBuf = format("%s", hovered.getTypeName());
          if (screen.mapViewLeft >= labelX) break L_tail;
          if (((screen.mapViewLeft + screen.mapViewWidth) | 0) <= labelX) break L_tail;
          if (screen.mapViewTop >= labelY) break L_tail;
          if (((screen.mapViewTop + screen.mapViewHeight) | 0) <= labelY) break L_tail;
          const relation = hovered.getLocalRelation();
          if (ugt(relation, 4)) break L_tail;
          switch (relation) {
            case RELATION.SELF: case 4:
              tail = TEXT_COLOR.GREEN + ALIGN_CENTER;
              break;
            case RELATION.ENEMY: {
              tail = TEXT_COLOR.RED + ALIGN_CENTER;
              const lst = screen.selectionList;
              const b = lst.seek(LIST_OP.FIRST, 0);
              if (b === 0) break;
              if (b.isMobileObject() === 0) break;
              if (screen.armedCommand <= -1) break;
              // Original bug: an index >= 18 addresses memory past the 18 hudButtons elements; the port throws.
              if (screen.armedCommand >= 18) throw new Error('drawMessagesAndTooltips: hudButtons index ' + screen.armedCommand + ' is past its 18 elements');
              const t = int16(screen.hudButtons[screen.armedCommand].getCommandCode());
              if (ugt(t, 6)) break;
              switch (t) {
                case 0: case 5:
                  if (hovered.getKind() === KIND.HQ) {
                    const name = hovered.getTypeName();
                    textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x28), name);   // "Attack %s"
                  } else {
                    // same with string (5, 0x29)
                    const name = hovered.getTypeName();
                    textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x29), name);   // "Extort %s"
                  }
                  break;
                case 1: case 6: {
                  const name = hovered.getTypeName();
                  textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x2a), name);   // "Attack %s"
                  break;
                }
                case 2: {
                  const name = hovered.getTypeName();
                  textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x2b), name);   // "Extort %s"
                  break;
                }
                case 3:
                  break;
                case 4: {
                  const name = hovered.getTypeName();
                  textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x2c), name);   // "Destroy %s"
                  break;
                }
              }
              break;
            }
            case RELATION.ALLY: {
              tail = TEXT_COLOR.PALE_YELLOW + ALIGN_CENTER;
              const lst = screen.selectionList;
              const b = lst.seek(LIST_OP.FIRST, 0);
              if (b === 0) break;
              if (b.isMobileObject() === 0) break;
              if (screen.armedCommand <= -1) break;
              // Original bug: an index >= 18 addresses memory past the 18 hudButtons elements; the port throws.
              if (screen.armedCommand >= 18) throw new Error('drawMessagesAndTooltips: hudButtons index ' + screen.armedCommand + ' is past its 18 elements');
              const t = int16(screen.hudButtons[screen.armedCommand].getCommandCode());
              if (ugt(t, 6)) break;
              switch (t) {
                case 0: case 5:
                  if (hovered.getKind() === KIND.HQ) {
                    const name = hovered.getTypeName();
                    textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x2d), name);   // "Attack %s"
                  } else {
                    const name = hovered.getTypeName();
                    textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x2e), name);   // "Extort %s"
                  }
                  break;
                case 1: case 6: {
                  const name = hovered.getTypeName();
                  textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x2f), name);   // "Attack %s"
                  break;
                }
                case 2: {
                  const name = hovered.getTypeName();
                  textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x30), name);   // "Extort %s"
                  break;
                }
                case 3:
                  break;
                case 4: {
                  const name = hovered.getTypeName();
                  textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x31), name);   // "Destroy %s"
                  break;
                }
              }
              break;
            }
            case RELATION.NO_OWNER: {
              tail = TEXT_COLOR.MINT + ALIGN_CENTER;
              const lst = screen.selectionList;
              const b = lst.seek(LIST_OP.FIRST, 0);
              if (b === 0) break;
              if (b.isMobileObject() === 0) break;
              if (screen.armedCommand <= -1) break;
              // Original bug: an index >= 18 addresses memory past the 18 hudButtons elements; the port throws.
              if (screen.armedCommand >= 18) throw new Error('drawMessagesAndTooltips: hudButtons index ' + screen.armedCommand + ' is past its 18 elements');
              const t = int16(screen.hudButtons[screen.armedCommand].getCommandCode());
              if (ugt(t, 6)) break;
              switch (t) {
                case 0: case 5:
                  if (hovered.getKind() === KIND.HQ) {
                    const name = hovered.getTypeName();
                    textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x32), name);   // "Attack %s"
                  } else {
                    const name = hovered.getTypeName();
                    textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x33), name);   // "Extort %s"
                  }
                  break;
                case 1: case 3:
                  break;
                case 2: {
                  const name = hovered.getTypeName();
                  textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x35), name);   // "Extort %s"
                  break;
                }
                case 4: {
                  const name = hovered.getTypeName();
                  textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x36), name);   // "Destroy %s"
                  break;
                }
                case 6: {
                  const name = hovered.getTypeName();
                  textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x34), name);   // "Attack %s"
                  break;
                }
              }
              break;
            }
          }
        } else {
          if (hovered.getKind() === KIND.POLICE_STATION) {
            ({ x: labelX, y: labelY } = cellToScreen(screen, hovered.getPosition()));
            labelX = (((labelX - screen.scrollX) | 0) + screen.mapViewLeft) | 0;
            labelY = (((labelY - screen.scrollY) | 0) + screen.mapViewTop) | 0;
            // Original bug: the unbounded sprintf can overflow the 0x54-byte textBuf here; the port formats into a JS
            // string, so nothing is overwritten.
            textBuf = format("%s", hovered.getTypeName());
            if (screen.mapViewLeft >= labelX) break L_tail;
            if (((screen.mapViewLeft + screen.mapViewWidth) | 0) <= labelX) break L_tail;
            if (screen.mapViewTop >= labelY) break L_tail;
            if (((screen.mapViewTop + screen.mapViewHeight) | 0) <= labelY) break L_tail;
            tail = TEXT_COLOR.MINT + ALIGN_CENTER;
            break L_tail;
          }
          if (hovered.isMobileObject() === 0) break L_tail;
          ({ x: labelX, y: labelY } = cellToScreen(screen, hovered.getPosition()));
          labelX = (((labelX - screen.scrollX) | 0) + screen.mapViewLeft) | 0;
          labelY = (((labelY - screen.scrollY) | 0) + screen.mapViewTop) | 0;
          // Original bug: the unbounded sprintf can overflow the 0x54-byte textBuf here; the port formats into a JS
          // string, so nothing is overwritten.
          textBuf = format("%s", hovered.getTypeName());
          if (screen.mapViewLeft >= labelX) break L_tail;
          if (((screen.mapViewLeft + screen.mapViewWidth) | 0) <= labelX) break L_tail;
          if (screen.mapViewTop >= labelY) break L_tail;
          if (((screen.mapViewTop + screen.mapViewHeight) | 0) <= labelY) break L_tail;
          const relation = hovered.getLocalRelation();
          if (ugt(relation, 4)) break L_tail;
          switch (relation) {
            case RELATION.SELF: case 4:
              tail = TEXT_COLOR.GREEN + ALIGN_CENTER;
              break;
            case RELATION.NO_OWNER:
              tail = TEXT_COLOR.MINT + ALIGN_CENTER;
              break;
            case RELATION.ENEMY: {
              const lst = screen.selectionList;
              const b = lst.seek(LIST_OP.FIRST, 0);
              if (b !== 0 && b.isMobileObject() !== 0 && screen.armedCommand > -1) {
                // Original bug: an index >= 18 addresses memory past the 18 hudButtons elements; the port throws.
                if (screen.armedCommand >= 18) throw new Error('drawMessagesAndTooltips: hudButtons index ' + screen.armedCommand + ' is past its 18 elements');
                const t = int16(screen.hudButtons[screen.armedCommand].getCommandCode());
                if (!ugt(t, 6)) {
                  switch (t) {
                    case 0: case 5: {
                      const name = hovered.getTypeName();
                      textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x37), name);   // "Attack %s"
                      break;
                    }
                    case 1: case 6: {
                      const name = hovered.getTypeName();
                      textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x38), name);   // "Attack %s"
                      break;
                    }
                    case 2: {
                      const name = hovered.getTypeName();
                      textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x39), name);   // "Attack %s"
                      break;
                    }
                    case 3:
                      break;
                    case 4: {
                      const name = hovered.getTypeName();
                      textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x3a), name);   // "Terminate %s"
                      break;
                    }
                  }
                }
              }
              const owner = hovered.getHostObject();
              if (owner.isVisible() === 0) break L_tail;
              tail = TEXT_COLOR.RED + ALIGN_CENTER;
              break;
            }
            case RELATION.ALLY: {
              const lst = screen.selectionList;
              const b = lst.seek(LIST_OP.FIRST, 0);
              if (b !== 0 && b.isMobileObject() !== 0 && screen.armedCommand > -1) {
                // Original bug: an index >= 18 addresses memory past the 18 hudButtons elements; the port throws.
                if (screen.armedCommand >= 18) throw new Error('drawMessagesAndTooltips: hudButtons index ' + screen.armedCommand + ' is past its 18 elements');
                const t = int16(screen.hudButtons[screen.armedCommand].getCommandCode());
                if (!ugt(t, 6)) {
                  switch (t) {
                    case 0: case 5: {
                      const name = hovered.getTypeName();
                      textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x3b), name);   // "Attack %s"
                      break;
                    }
                    case 1: case 6: {
                      const name = hovered.getTypeName();
                      textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x3c), name);   // "Attack %s"
                      break;
                    }
                    case 2: {
                      const name = hovered.getTypeName();
                      textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x3d), name);   // "Attack %s"
                      break;
                    }
                    case 3:
                      break;
                    case 4: {
                      const name = hovered.getTypeName();
                      textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x3e), name);   // "Terminate %s"
                      break;
                    }
                  }
                }
              }
              const owner = hovered.getHostObject();
              if (owner.isVisible() === 0) break L_tail;
              tail = TEXT_COLOR.PALE_YELLOW + ALIGN_CENTER;
              break;
            }
          }
        }
      }
      if (tail !== -1) {
        drawShadowedText(backBuf, textBuf, labelX, labelY, 0x96, FONT.ARIAL16_BOLD, tail);
      }
      break L_hoverText;
    }
    if (screen.tooltipButtonIndex !== -1) break L_hoverText;
    const localPlayer = screen.world.getLocalPlayer();
    // The budget sliders, one per bribe body: hovering one (its rectangle widened by 0x28 to the right) shows the
    // body's income share and, for the four bribed bodies, the favour points it owes. (The original loops over
    // "categories" 5..9 and switches on category - 5, one copy of the texts per case.)
    for (let body = 0; body < BRIBE_BODY_COUNT; body++) {
      const slider = SLIDERS[body];
      if (slider.left < cursor.x &&
          ((slider.right + 0x28) | 0) > cursor.x &&
          slider.top < cursor.y &&
          slider.bottom > cursor.y) {
        const texts = BRIBE_HOVER_TEXTS[body];
        const p = screen.world.getBribeSharePercent(body);
        const d = toDouble(fromDouble(p));
        textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, texts.share), d);
        drawShadowedText(backBuf, textBuf, 0xe8, 0x22b, 0xf8, FONT.ARIAL16, TEXT_COLOR.PALE_YELLOW);
        if (body !== BRIBE_BODY.KEPT) {
          const q = (localPlayer as CLocalPlayer).getFavourPoints(body);
          const [lo, hi] = qwordSlots(toDouble(fromDouble(q)));
          const favourFloor = crtFloor(lo, hi);
          const favour = toDouble(favourFloor);
          if (x87Gt(favourFloor, fromDouble(FAVOUR_TEXT_THRESHOLD))) {
            textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, texts.points), favour);
          } else {
            textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, texts.point), favour);
          }
          drawShadowedText(backBuf, textBuf, 0xe8, 0x23d, 0xf8, FONT.ARIAL16, TEXT_COLOR.PALE_YELLOW);
        }
      }
    }
  }
  if (screen.textEntryWidget !== 0) {
    textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x4c));   // "Message:"
    const mode = screen.textEntryMode;
    if (mode === 0) {
      textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x4d));   // "Message (enter):"
    } else if (mode === 9) {
      textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x4e));   // "Message (F9):"
    } else if (mode === 0xb) {
      textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x4f));   // "Message (F11):"
    } else if (mode === 0xc) {
      textBuf = format(G.stringTable.getString(TEXT_GROUP.GAME_SCREEN, 0x50));   // "Message (F12):"
    }
    drawShadowedText(backBuf, textBuf, 5, (HUD.minimap.top + -0x1e) | 0, 0x60, FONT.ARIAL16_BOLD, TEXT_COLOR.PALE_YELLOW);
  }
  let iconY = HUD.menuButton.bottom;
  const iconRect = new Rect();
  iconRect.left = 0;
  iconRect.top = 0x2b;
  iconRect.right = 0x10;
  iconRect.bottom = 0x3b;
  const iconLog = screen.messageLog;
  if (screen.messageLog.iterateMessages(1) !== null) {
    do {
      backBuf.drawSurface(screen.buttonSurface, iconRect, 5, iconY);
      iconY = (iconY + 0x10) | 0;
    } while (iconLog.iterateMessages(0) !== null);
  }
  const widget = screen.textEntryWidget;
  if (widget !== 0) {
    // textEntryWidget is either 0 or a CTextWidget, so this is CTextWidget.draw. Divergence: on its early exits
    // draw() returns nothing; the original returns a stale value (the CTextWidget vtable pointer) and the port
    // returns undefined. The only caller ignores the result.
    return widget.draw();
  }
  return 0;
}

// The two 32-bit halves (low, high) of a double, for crtFloor, which takes them as separate arguments.
const qwordView = new DataView(new ArrayBuffer(8));
function qwordSlots(x: number) {
  qwordView.setFloat64(0, x, true);
  return [qwordView.getInt32(0, true), qwordView.getInt32(4, true)];
}
