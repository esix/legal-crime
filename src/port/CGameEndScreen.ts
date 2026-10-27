// The game-over / victory screen: win or loss artwork with animation, the chat box and message log,
// and the per-player history graphs (income, cash, unit count) with a tab to switch between them.
// Original: size 0x80, no vtable.
// <imports>
import { loadPictureSurface } from "../host/display.ts";
import { drawLine } from "../host/draw.ts";
import { G } from "../runtime/globals.ts";
import { initLayout } from "../runtime/layouts.ts";
import { cbyte, ugt, uint16 } from "../runtime/mem.ts";
import { Sleep } from "../runtime/win32.ts";
import { div, fromDouble, fromInt32, mul, neg, sub, toDouble, x87Gt, x87Lt } from "../runtime/x87.ts";
import { playGameSound, setCdMusicMode } from "./app.ts";
import { CPacket, Rect } from "./classes.ts";
import { crtFtol, format } from "./crt.ts";
import { readTickCount } from "./gameTime.ts";
import { MESSAGE_KIND } from "./ids.ts";
import { MENU_SOUND } from "./soundIds.ts";
import { drawShadowedTextAligned } from "./text.ts";
import { TEXT_GROUP } from "./textGroups.ts";
import { appendErrorLog } from "./textLog.ts";
import type { LineStyle } from "../host/draw.ts";
import type { Surface } from "../host/display.ts";
import type { CMsgLog, CTextWidget, GameCommunication } from "./classes.ts";
// </imports>

// The settings file.
const CONFIG_FILE_PATH = "Capone.config";
// The heap address used where the original reads an object's address as a number.
const HEAP_ADDRESS_STAND_IN = 0;

// Rectangles (RECT table at 0x48d4a4, stride 0x10): [0] the exit button (inclusive hit-test bounds; its picture is
// blitted at left, top), [1] and [2] not referenced directly, [3..5] the positions (left, top) of the three win
// animations. The win animation is looked up as GAME_END_RECTS[3 + animId]; animId comes from a signed tick % 3, so
// in theory it can reach -2 and read entries 1 and 2, as the original does.
const GAME_END_RECTS = [
    { left: 259, top: 527, right: 542, bottom: 569 },
    { left: 292, top: 468, right: 493, bottom: 546 },
    { left: 552, top: 468, right: 753, bottom: 546 },
    { left: 599, top: 420, right: 699, bottom: 520 },
    { left: 559, top: 340, right: 659, bottom: 440 },
    { left: 548, top: 410, right: 648, bottom: 510 },
];
const EXIT_BUTTON = GAME_END_RECTS[0];
// When the exit button is clicked with hoveredButton == -1, the original reads its blit position 0x10 bytes before
// the table (the float constants 1.0f and 0.75f as int32), i.e. far off screen.
const EXIT_BUTTON_UNHOVERED_POS = { left: 1065353216, top: 1061158912 };

// History graph geometry (doubles): the plot spans y = GRAPH.top (max value) .. GRAPH.bottom (min value).
const GRAPH = {
    zeroLabelBaseY: 457,   // y of the "0" label is zeroLabelBaseY - (-min * height) / (max - min)
    height: 280,
    bottom: 465,
    top: 185,
    incomeStartValue: -90000,   // start value of every income line (graph mode 0)
    unitStartValue: 2,          // start value of every unit-count line (graph mode 2)
};

// Code addresses of two switch jump tables of the original drawScreen: the message-log text colour by
// message kind - 2 (table at 0x48d5bc), and the graph line colour by player index % 11 (table at 0x48d5cc).
const LOG_COLOR_JUMP_TABLE = [0x43d57d, 0x43d57d, 0x43d558, 0x43d57d];
const LINE_COLOR_JUMP_TABLE = [
    0x43d795, 0x43d7b0, 0x43d7cb, 0x43d7e6, 0x43d801, 0x43d819, 0x43d879, 0x43d831, 0x43d849, 0x43d861, 0x43d879,
];

// CGameEndScreen has no vtable; its member functions are methods of this class (create one with new CGameEndScreen()).
export class CGameEndScreen {
    // Fields in layout order (runtime/layouts.ts "CGameEndScreen").
    declare backgroundSurface: Surface | 0;
    declare buttonSurface: Surface | 0;
    declare animSurface: Surface | 0;
    declare palette: number;                       // only zeroed by the constructor
    declare hoveredButton: number;
    declare animFrame: number;
    declare animId: number;
    declare lastAnimTick: number;
    declare chatInput: CTextWidget;
    declare chatLog: CMsgLog;
    declare graphMode: number;
    declare graphMaxValue: number;
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_43c7f0 at 0x43c7f0
    // Returns this.
    /** Constructs the chat text box and message log; stores starting money as money-graph maximum. */
    initGameEndScreen(startingMoney: number): this {
      this.chatInput.initTextWidget();
      this.chatLog.initMsgLog();
      this.backgroundSurface = 0;
      this.buttonSurface = 0;
      this.animSurface = 0;
      this.palette = 0;
      this.hoveredButton = -1;
      this.animFrame = 0;
      this.animId = -1;
      this.lastAnimTick = readTickCount() >>> 0;
      const input = this.chatInput;
      input.initLayout(0x65, 0x5b, 0x23f, 0x2bc, 3, 0xa);
      if (G.app.getCommObject() !== 0) {
        input.setFocused(1);
        G.app.setFocusedWidget(input);
      } else {
        this.chatInput.setFocused(0);
      }
      this.graphMode = 0;
      this.graphMaxValue = startingMoney | 0;
      return this;
    }

    // Original: sub_43c891 at 0x43c891
    // Clears the app's focused widget and the three surface fields, then setCdMusicMode(1, 1), empties the message
    // log and destroys the text widget.
    // Returns the text widget destructor's result.
    /** Clears surface fields, switches music, clears the message log and destroys the text box. */
    destroyGameEndScreen() {
      G.app.setFocusedWidget(0);
      this.backgroundSurface = 0;
      this.buttonSurface = 0;
      this.animSurface = 0;
      setCdMusicMode(1, 1);
      this.chatLog.clearMessages();
      const retVal = this.chatInput.destructTextBox();
      return retVal;
    }

    // Original: sub_43c930 at 0x43c930
    // On a win plays setCdMusicMode(0, 1) and, in single player, advances the config's
    // current episode (and the highest episode) and writes the config file; on a loss setCdMusicMode(4, 1).
    // Then loads the bitmaps. Returns 1 after playing WinEffect.wav or LoseEffect.wav, or 0 when loadSurfaces returned
    // 0.
    /** Plays win/loss music, records a single-player win in config, loads bitmaps; returns 1 or 0. */
    openScreen() {
      if (G.app.isGameWon() !== 0) {
        setCdMusicMode(0, 1);
        if (G.app.getCommObject() === 0) {
          const config = G.app.getConfig();
          config.setCurrentEpisode((config.getCurrentEpisode() + 1) | 0);
          const highest = config.getHighestEpisode();
          const current = config.getCurrentEpisode();
          if ((highest | 0) < (current | 0)) {
            config.setHighestEpisode(config.getCurrentEpisode());
          }
          config.saveConfigFile(CONFIG_FILE_PATH);
        }
      } else {
        setCdMusicMode(4, 1);
      }
      // (loadSurfaces' success value is a stale stack value in the original, nonzero on every path here; see the
      // note there.)
      if (this.loadSurfaces() === 0) {
        return 0;
      }
      if (G.app.isGameWon() !== 0) {
        playGameSound(MENU_SOUND.WIN_EFFECT, 0);
      } else {
        playGameSound(MENU_SOUND.LOSE_EFFECT, 0);
      }
      return 1;
    }

    // Original: sub_43cab5 at 0x43cab5
    // Loads the win or loss bitmaps into backgroundSurface / buttonSurface / animSurface.
    /** Loads the win or loss background, button and animation bitmaps. */
    loadSurfaces() {
      if (G.app.isGameWon() !== 0) {
        this.backgroundSurface = loadPictureSurface("Pics\\GameWin.bmp");
      } else {
        this.backgroundSurface = loadPictureSurface("Pics\\GameOver.bmp");
      }
      if (this.backgroundSurface !== 0) {
        if (G.app.isGameWon() !== 0) {
          this.buttonSurface = loadPictureSurface("Pics\\GameWinB.bmp");
        } else {
          this.buttonSurface = loadPictureSurface("Pics\\GameOvBu.bmp");
        }
        const btnSurf = this.buttonSurface;
        if (btnSurf !== 0) {
          if (G.app.isGameWon() !== 0) {
            this.animSurface = loadPictureSurface("Pics\\GameWinA.bmp");
          } else {
            this.animSurface = loadPictureSurface("Pics\\GameOvAn.bmp");
          }
          if (this.animSurface !== 0) {
            // The original returns a stale, never-written stack value here. The only caller that reads the result
            // (openScreen) just tests it against 0, and on every path through openScreen that stack slot holds a
            // nonzero value left by earlier calls. So 1 reproduces the only test made
            // on it.
            return 1;
          }
        }
      }
      // "Couldn't load bitmap"
      appendErrorLog("Couldn't load bitmap", 0);
      return 0;
    }

    // Original: sub_43ccd0 at 0x43ccd0
    // Drains the comm object's pending items, blits the background, the hovered button, the animation, the
    // graph-mode tab and the text widget, then draws the message log, the labels, the y-axis min/max values and
    // the per-player history graph lines on the back buffer.
    // Returns 0 (no back buffer or done) or this (a surface missing).
    /** Drains network messages and draws background, button, animation, chat log and history graphs. */
    drawScreen() {
      const backBuffer = G.app.getBackBuffer();
      let logY = 5;                                     // message log y
      let graphMin = 0;
      let graphMax = 0xa;
      let playerListY = 0;                                     // player list y
      const commObj = G.app.getCommObject();
      const stats = G.app.getStats();
      if (commObj !== 0) {
        // Drop the game packets that are still queued.
        for (let packet = commObj.receiveGamePacket(); packet !== 0; packet = commObj.receiveGamePacket()) {
          packet.destroy(1);
        }
      }
      const srcRect = new Rect();
      srcRect.left = 0;
      srcRect.top = 0;
      srcRect.right = 0x320;
      srcRect.bottom = 0x258;
      if (backBuffer === 0) {
        return 0;
      }
      if (this.backgroundSurface === 0) {
        return this;
      }
      if (this.buttonSurface === 0) {
        return this;
      }
      backBuffer.drawSurface(this.backgroundSurface, srcRect, 0, 0);
      if (this.hoveredButton === 0) {
        srcRect.left = 0;
        srcRect.top = 0;
        srcRect.right = 0x11b;
        srcRect.bottom = 0x2a;
        backBuffer.drawSurface(this.buttonSurface, srcRect, EXIT_BUTTON.left, EXIT_BUTTON.top);
      }
      if (this.animId === -1) {
        if (G.app.isGameWon() !== 0) {
          const tickMod = (readTickCount() | 0) % 0xa;
          if (tickMod > 3) {
            this.animId = (readTickCount() | 0) % 3;
            srcRect.left = 0;
            srcRect.top = Math.imul(this.animId, 0x64);
            srcRect.right = 0x64;
            srcRect.bottom = (srcRect.top + 0x64) | 0;
            const animPos = GAME_END_RECTS[3 + this.animId];
            backBuffer.drawSurface(this.animSurface, srcRect, animPos.left, animPos.top);
            this.lastAnimTick = readTickCount() >>> 0;
            this.animFrame = 0;
          }
        } else {
          this.animId = 0;
          srcRect.left = 0;
          srcRect.top = 0;
          srcRect.right = 0x1e;
          srcRect.bottom = 0x28;
          backBuffer.drawSurface(this.animSurface, srcRect, 0x2ee, 0x1d6);
          this.lastAnimTick = readTickCount() >>> 0;
          this.animFrame = 0;
        }
      } else {
        const tick = readTickCount();
        if ((tick | 0) > ((this.lastAnimTick + 0xfa) | 0)) {
          this.animFrame = (this.animFrame + 1) | 0;
          if (this.animFrame > 5) {
            if (G.app.isGameWon() !== 0) {
              this.animId = -1;
            } else {
              this.animFrame = 0;
            }
          }
          this.lastAnimTick = readTickCount() >>> 0;
        }
        if (this.animId > -1) {
          if (G.app.isGameWon() !== 0) {
            if (this.animFrame === 3) {
              srcRect.left = 0x190;
            } else {
              srcRect.left = Math.imul(this.animFrame, 0x64);
            }
            srcRect.top = Math.imul(this.animId, 0x64);
            srcRect.right = (srcRect.left + 0x64) | 0;
            srcRect.bottom = (srcRect.top + 0x64) | 0;
            const animPos2 = GAME_END_RECTS[3 + this.animId];
            backBuffer.drawSurface(this.animSurface, srcRect, animPos2.left, animPos2.top);
          } else {
            srcRect.left = Math.imul(this.animFrame, 0x1e);
            srcRect.top = 0;
            srcRect.right = (srcRect.left + 0x1e) | 0;
            srcRect.bottom = 0x28;
            backBuffer.drawSurface(this.animSurface, srcRect, 0x2ee, 0x1d6);
          }
        }
      }
      // switch 0 / 1 / 2 (else rect unchanged)
      {
        const tabMode = this.graphMode;
        if (tabMode === 0) {
          srcRect.left = 0;
          srcRect.top = 0x54;
          srcRect.right = 0x10b;
          srcRect.bottom = 0x6e;
        } else if (tabMode === 1) {
          srcRect.left = 0;
          srcRect.top = 0x6e;
          srcRect.right = 0x10b;
          srcRect.bottom = 0x88;
        } else if (tabMode === 2) {
          srcRect.left = 0;
          srcRect.top = 0x88;
          srcRect.right = 0x10b;
          srcRect.bottom = 0xa2;
        }
      }
      backBuffer.drawSurface(this.buttonSurface, srcRect, 0x28, 0x91);
      this.chatInput.draw();
      const msgLog = this.chatLog;
      msgLog.expireOldMessages();                                  // expire old messages
      let msg = msgLog.iterateMessages(1);
      if (msg !== null) {
        do {
          const cur = msg.text;
          const kindIndex = (msg.kind - 2) | 0;
          const tgt = ugt(kindIndex, 3) ? 0x43d5a2 : LOG_COLOR_JUMP_TABLE[kindIndex];
          // The jump table picks the text colour by message kind.
          switch (tgt) {
            case 0x43d558:                                // entry 2 (MESSAGE_KIND.CHAT)
              drawShadowedTextAligned(backBuffer, cur, 5, logY, 0x2bc, 3, 0);
              break;
            case 0x43d57d:                                // entries 0, 1, 3 (DEFEAT, VICTORY, ELIMINATED)
              drawShadowedTextAligned(backBuffer, cur, 5, logY, 0x2bc, 3, 1);
              break;
            case 0x43d5a2:                                // default (kind out of range)
              drawShadowedTextAligned(backBuffer, cur, 5, logY, 0x2bc, 3, 2);
              break;
            default:
              // Unreachable: the 4 table entries are 0x43d57d, 0x43d57d, 0x43d558, 0x43d57d (all handled above),
              // and an index > 3 goes to 0x43d5a2.
              throw new Error('sub_43ccd0: log colour jump table target ' + tgt);
          }
          logY = (logY + 0x10) | 0;
          msg = msgLog.iterateMessages(0);
        } while (msg !== null);
      }
      if (commObj !== 0) {
        const commLabel = G.stringTable.getString(TEXT_GROUP.GAME_END, 0);   // "Message:"
        drawShadowedTextAligned(backBuffer, commLabel, 5, 0x23f, 0x5b, 3, 2);
      }
      const endText = G.app.getGameEndText();
      drawShadowedTextAligned(backBuffer, endText, 0x190, 0x69, 0x316, 0x66, 2);
      // switch 0 / 1 / 2 (else min/max unchanged)
      {
        const rangeMode = this.graphMode;
        if (rangeMode === 0) {
          graphMin = 0xfffea070 | 0;
          graphMax = 0;
        } else if (rangeMode === 1) {
          graphMin = 0;
          const maxValue = this.graphMaxValue;
          if (maxValue > 0) {
            graphMax = maxValue;
          } else {
            graphMax = 0x30d40;
          }
        } else if (rangeMode === 2) {
          graphMin = 0;
          graphMax = 5;
        }
      }
      let cur = 0;
      if ((stats.getCounter(cur) | 0) > cur) {
        do {
          let sample = 0;
          if ((stats.getCounter(1) | 0) > sample) {
            do {
              // switch 0 / 1 / 2 (else nothing)
              const scanMode = this.graphMode;
              if (scanMode === 0) {
                if ((stats.getIncomeSample(cur, sample) | 0) < graphMin) {
                  graphMin = stats.getIncomeSample(cur, sample);
                }
                if ((stats.getIncomeSample(cur, sample) | 0) > graphMax) {
                  graphMax = stats.getIncomeSample(cur, sample);
                }
              } else if (scanMode === 1) {
                if ((stats.getCashSample(cur, sample) | 0) < graphMin) {
                  graphMin = stats.getCashSample(cur, sample);
                }
                if ((stats.getCashSample(cur, sample) | 0) > graphMax) {
                  graphMax = stats.getCashSample(cur, sample);
                }
              } else if (scanMode === 2) {
                if ((stats.getUnitCountSample(cur, sample) | 0) < graphMin) {
                  graphMin = stats.getUnitCountSample(cur, sample);
                }
                if ((stats.getUnitCountSample(cur, sample) | 0) > graphMax) {
                  graphMax = stats.getUnitCountSample(cur, sample);
                }
              }
              sample = (sample + 1) | 0;
            } while ((stats.getCounter(1) | 0) > sample);
          }
          cur = (cur + 1) | 0;
        } while ((stats.getCounter(0) | 0) > cur);
      }
      {
        const minPlus5 = (graphMin + 5) | 0;
        if (minPlus5 > graphMax) {
          graphMax = minPlus5;
        }
      }
      // char[0x14]; fully written by sprintf before each use
      let numText = "";
      numText = format("%ld", graphMin);
      drawShadowedTextAligned(backBuffer, numText, 0xee, 0x1c2, 0x50, 0xc8, 2);
      numText = format("%ld", graphMax);
      drawShadowedTextAligned(backBuffer, numText, 0xee, 0xb4, 0x50, 0xc8, 2);
      // Axis and zero line: solid 0x848c7b.
      const axisColor = 0x848c7b;
      drawLine(backBuffer, 0xf1, 0xb9, 0xf1, 0x1d1, axisColor);
      const max80 = fromInt32(graphMax);
      const maxD = toDouble(max80);                     // double max
      const min80 = fromInt32(graphMin);
      const minD = toDouble(min80);                     // double min
      const rangeD = toDouble(sub(max80, min80));       // double range (max - min)
      // lineY is uninitialised in the original but never read before a write (graphMode is always 0, 1 or 2, so
      // one of the stores below always runs first).
      let lineY = 0;
      if (graphMin < 0 && graphMax > 0) {
        // 457.0 - (-min * 280.0) / (max - min)
        const zeroLabelY80 = sub(fromDouble(GRAPH.zeroLabelBaseY),
          div(mul(neg(fromDouble(minD)), fromDouble(GRAPH.height)), sub(fromDouble(maxD), fromDouble(minD))));
        const zeroLabelY = crtFtol(zeroLabelY80);
        drawShadowedTextAligned(backBuffer, "0", 0xee, zeroLabelY, 0x50, 0xc8, 2);
        // 465.0 - (-min * 280.0) / (max - min)
        const zeroLineY80 = sub(fromDouble(GRAPH.bottom),
          div(mul(neg(fromDouble(minD)), fromDouble(GRAPH.height)), sub(fromDouble(maxD), fromDouble(minD))));
        lineY = toDouble(zeroLineY80);
        const zeroLineY = crtFtol(zeroLineY80);
        const zeroLineY2 = crtFtol(fromDouble(lineY));
        drawLine(backBuffer, 0xf1, zeroLineY, 0x1ea, zeroLineY2, axisColor);
      } else {
        if (graphMin === 0) {
          drawLine(backBuffer, 0xf1, 0x1d1, 0x1ea, 0x1d1, axisColor);
        }
        if (graphMax === 0) {
          drawLine(backBuffer, 0xf1, 0xb9, 0x1ea, 0xb9, axisColor);
        }
      }
      cur = (stats.getCounter(0) - 1) | 0;
      if (cur >= 0) {
        const incomeRefY = toDouble(sub(fromDouble(GRAPH.bottom),
          div(mul(sub(fromDouble(GRAPH.incomeStartValue), fromDouble(minD)), fromDouble(GRAPH.height)), fromDouble(rangeD))));
        const unitRefY = toDouble(sub(fromDouble(GRAPH.bottom),
          div(mul(sub(fromDouble(GRAPH.unitStartValue), fromDouble(minD)), fromDouble(GRAPH.height)), fromDouble(rangeD))));
        const hasComm = (commObj === 0) ? 0 : 1;
        // legend row y
        let legendY = (Math.imul(cur, 0xf) + 0xbb) | 0;
        // Player lines: solid for players 0-10, dotted for 11-21, dashed after that. The original draws them with the
        // DC's default opaque white background, so the gaps of dotted and dashed lines are filled with white.
        let lineStyle: LineStyle;
        let lineColor = 0;
        const gapColor = 0xffffff;
        do {
          if (cur < 0xb) {
            lineStyle = 'solid';
          } else if (cur < 0x16) {
            lineStyle = 'dot';
          } else {
            lineStyle = 'dash';
          }
          const colorIndex = cur % 0xb;
          // The jump table picks the line colour by player index % 11.
          if (!ugt(colorIndex, 0xa)) {
            const tgt = LINE_COLOR_JUMP_TABLE[colorIndex];
            switch (tgt) {
              case 0x43d795: lineColor = 0x00ff00; break;
              case 0x43d7b0: lineColor = 0x0000ff; break;
              case 0x43d7cb: lineColor = 0xff0000; break;
              case 0x43d7e6: lineColor = 0x00ffff; break;
              case 0x43d801: lineColor = 0xff00ff; break;
              case 0x43d819: lineColor = 0xffff00; break;
              case 0x43d831: lineColor = 0x800000; break;
              case 0x43d849: lineColor = 0x008080; break;
              case 0x43d861: lineColor = 0x808000; break;
              case 0x43d879: lineColor = 0x000080; break;
              default:


                throw new Error('sub_43ccd0: line colour jump table target ' + tgt);
            }
          }
          const legendName = stats.getPlayerName(cur);
          drawShadowedTextAligned(backBuffer, legendName, 0x36, (legendY + -7) | 0, 0x5a, 0, 2);
          drawLine(backBuffer, 0x91, legendY, 0xaf, legendY, lineColor, lineStyle, gapColor);
          if (this.graphMode === 0) {
            lineY = incomeRefY;
          }
          if (this.graphMode === 1) {
            lineY = toDouble(sub(fromDouble(GRAPH.bottom),
              div(mul(sub(fromInt32(this.graphMaxValue), fromDouble(minD)), fromDouble(GRAPH.height)), fromDouble(rangeD))));
          }
          if (this.graphMode === 2) {
            lineY = unitRefY;
          }
          if (x87Lt(fromDouble(lineY), fromDouble(GRAPH.top))) {
            lineY = GRAPH.top;
          }
          if (x87Gt(fromDouble(lineY), fromDouble(GRAPH.bottom))) {
            lineY = GRAPH.bottom;
          }
          const startY = crtFtol(fromDouble(lineY));
          // The graph is a polyline starting at (0xf2, startY).
          let penX = 0xf2;
          let penY = startY;
          let sample = 0;
          if ((stats.getCounter(1) | 0) > sample) {
            let sampleX = 0xfa;
            do {
              // switch 0 / 1 / 2 (else nothing)
              const plotMode = this.graphMode;
              if (plotMode === 0 || plotMode === 1 || plotMode === 2) {
                const baseY = fromDouble(GRAPH.bottom);  // kept as an 80-bit x87 value
                let sampleVal;
                if (plotMode === 0) {
                  sampleVal = stats.getIncomeSample(cur, sample);
                } else if (plotMode === 1) {
                  sampleVal = stats.getCashSample(cur, sample);
                } else {
                  sampleVal = stats.getUnitCountSample(cur, sample);
                }
                // 465.0 - (v - min) * 280.0 / range
                const sampleY80 = sub(baseY,
                  div(mul(sub(fromInt32(sampleVal), fromDouble(minD)), fromDouble(GRAPH.height)), fromDouble(rangeD)));
                lineY = toDouble(sampleY80);
                // compared with 185.0 before rounding
                if (x87Lt(sampleY80, fromDouble(GRAPH.top))) {
                  lineY = GRAPH.top;
                }
                if (x87Gt(fromDouble(lineY), fromDouble(GRAPH.bottom))) {
                  lineY = GRAPH.bottom;
                }
                const sampleY = crtFtol(fromDouble(lineY));
                drawLine(backBuffer, penX, penY, sampleX, sampleY, lineColor, lineStyle, gapColor);
                penX = sampleX;
                penY = sampleY;
              }
              sampleX = (sampleX + 8) | 0;
              sample = (sample + 1) | 0;
            } while ((stats.getCounter(1) | 0) > sample);
          }
          if (hasComm !== 0) {
            const pingPlayer = stats.getPlayer(cur);
            // The original passes the stats table's CPlayer pointer where getPlayerPing expects a player id, so the
            // slot lookup compares the slot ids' low byte with the low byte of the player's heap address.
            // UNVERIFIED: JS objects have no address; 0 stands in (as in CLocalPlayer.onAddedToWorld). Slot ids start
            // at 1, so a player matches no slot. The stats table's -1 marker passes through as in the original.
            const pingId = typeof pingPlayer === "number" ? pingPlayer : HEAP_ADDRESS_STAND_IN;
            if (((commObj as GameCommunication).getPlayerPing(pingId) | 0) > 0) {
              const pingName = stats.getPlayerName(cur);
              drawShadowedTextAligned(backBuffer, pingName, 0x2bc, playerListY, 0x5a, 3, 2);
              playerListY = (playerListY + 0xf) | 0;
            }
          }
          legendY = (legendY + -0xf) | 0;
          cur = (cur - 1) | 0;
        } while (cur >= 0);
      }
      return 0;
    }

    // Original: sub_43db50 at 0x43db50
    // x and y are used as unsigned 16-bit values. On the button (EXIT_BUTTON, signed compares): plays ButtonClick.wav,
    // blits the pressed button, sleeps 250 ms and returns 1. Otherwise, inside the tab strip (0x90 < y < 0xaa)
    // switches the graph mode by x and plays ButtonClick.wav when it changed; returns 0.
    /** Presses the exit button (returns 1) or switches the graph mode tab under the point (returns 0). */
    handleClick(x: number, y: number) {
      const clickX = uint16(x);
      const clickY = uint16(y);
      const primarySurf = G.app.getPrimarySurface();
      const oldMode = this.graphMode;
      if (clickX >= EXIT_BUTTON.left && clickX <= EXIT_BUTTON.right && clickY >= EXIT_BUTTON.top && clickY <= EXIT_BUTTON.bottom) {
        G.app.playSound(MENU_SOUND.BUTTON_CLICK, 0);
        const srcRect = new Rect();
        srcRect.left = 0;
        srcRect.top = 0x2a;
        srcRect.right = 0x11b;
        srcRect.bottom = (srcRect.top + 0x2a) | 0;
        // hoveredButton is only ever 0 or -1
        const pressedPos = this.hoveredButton === 0 ? EXIT_BUTTON : EXIT_BUTTON_UNHOVERED_POS;
        primarySurf.drawSurface(this.buttonSurface, srcRect, pressedPos.left, pressedPos.top);
        Sleep(0xfa);
        return 1;
      }
      if (clickY <= 0x90) {
        return 0;
      }
      if (clickY >= 0xaa) {
        return 0;
      }
      // switch 0 / 1 / 2 (else unchanged)
      const mode = this.graphMode;
      if (mode === 0 || mode === 1) {
        if (mode === 0) {
          if (clickX > 0x88 && clickX < 0xce) {
            this.graphMode = 1;
          }
        } else {
          if (clickX > 0x28 && clickX < 0x7a) {
            this.graphMode = 0;
          }
        }
        if (clickX > 0xce && clickX < 0x12c) {
          this.graphMode = 2;
        }
      } else if (mode === 2) {
        if (clickX > 0x32 && clickX < 0x7a) {
          this.graphMode = 0;
        }
        if (clickX > 0x7a && clickX < 0xcc) {
          this.graphMode = 1;
        }
      }
      if (this.graphMode !== oldMode) {
        G.app.playSound(MENU_SOUND.BUTTON_CLICK, 0);
      }
      return 0;
    }

    // Original: sub_43dcc0 at 0x43dcc0
    // x and y are used as unsigned 16-bit values; compares against the int32 button table are signed.
    // Sets hoveredButton to 0 over the button, else -1; plays OverButton.wav when entering the button. Returns this.
    /** Sets the hovered-button state from the point, playing a sound when entering the button. */
    handleMouseMove(x: number, y: number) {
      let hovered = -1;
      let coord = uint16(x);
      if (coord >= EXIT_BUTTON.left) {
        if (coord <= EXIT_BUTTON.right) {
          coord = uint16(y);
          if (coord >= EXIT_BUTTON.top) {
            if (coord <= EXIT_BUTTON.bottom) {
              hovered = 0;
            }
          }
        }
      }
      if (hovered !== -1 && this.hoveredButton !== hovered) {
        G.app.playSound(MENU_SOUND.OVER_BUTTON, 0);
      }
      this.hoveredButton = hovered;
      return this;
    }

    // Original: sub_43ca14 at 0x43ca14
    // When cancel == 0, the text box holds non-empty text and a comm object exists, builds a chat CPacket with the
    // player name and the text and sends it; if the send returns 0 the packet is deleted. Always clears the text
    // box to "". Returns setText()'s result.
    /** Unless cancelled, sends the non-empty chat box text as a packet; always clears the box. */
    submitChatText(cancel: number) {
      const commObj = G.app.getCommObject();
      if (cancel === 0) {
        const input = this.chatInput;
        if (cbyte(input.getText(), 0) !== 0) {
          if (commObj !== 0) {
            let packet = new CPacket().initPacket();
            if (packet !== 0) {
              const chatText = input.getText();
              const playerName = G.app.getConfig().getPlayerName();
              packet.writeChatMessage(playerName, chatText);
              if (commObj.sendPacket(packet) === 0) {
                if (packet !== 0) {
                  packet.destroy(1);
                }
              }
            }
          }
        }
      }
      // empty string
      return this.chatInput.setText("");
    }

    // Original: sub_43ccb0 at 0x43ccb0
    /** Appends a kind-4 (chat) message to the screen's message log. */
    addChatMessage(text: string, location: number) {
      return this.chatLog.addMessage(text, location, MESSAGE_KIND.CHAT);
    }

}


