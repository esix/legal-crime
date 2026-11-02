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
import { SCREEN_H, SCREEN_W } from "../runtime/winsdk.ts";
import { div, fromDouble, fromInt32, mul, neg, sub, toDouble, x87Gt, x87Lt } from "../runtime/x87.ts";
import { playGameSound, setCdMusicMode } from "./app.ts";
import { CONFIG_FILE_PATH, CPacket, MUSIC_MODE, Rect, STATS_COUNTER } from "./classes.ts";
import { crtFtol, format } from "./crt.ts";
import { readTickCount } from "./gameTime.ts";
import { MESSAGE_KIND } from "./ids.ts";
import { MENU_SOUND } from "./soundIds.ts";
import { TEXT_GROUP } from "./textGroups.ts";
import { appendErrorLog } from "./textLog.ts";
import { ALIGNED_TEXT_COLOR, ALIGN_CENTER, ALIGN_RIGHT, FONT, drawShadowedTextAligned } from "./textStyle.ts";
import { BUTTON_HEIGHT, BUTTON_PRESS_MS } from "./uiStyle.ts";
import type { LineStyle } from "../host/draw.ts";
import type { Surface } from "../host/display.ts";
import type { CAppStats, CMsgLog, CTextWidget, GameCommunication } from "./classes.ts";
// </imports>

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

// The graph's axis and zero line: solid.
const AXIS_COLOR = 0x848c7b;

/** CGameEndScreen.graphMode: which history the graph shows (the tab strip). */
const GRAPH_MODE = { INCOME: 0, CASH: 1, UNITS: 2 };
// The starting range of the income graph is INCOME_GRAPH_MIN..0; the cash graph starts at 0..starting money, or
// 0..DEFAULT_CASH_GRAPH_MAX when that is not positive.
const INCOME_GRAPH_MIN = -90000;
const DEFAULT_CASH_GRAPH_MAX = 0x30d40;

// The history sample of a player at a column for a graph mode (INCOME, CASH or UNITS): one getter call.
function sampleOf(stats: CAppStats, mode: number, player: number, column: number): number {
    if (mode === GRAPH_MODE.INCOME) {
        return stats.getIncomeSample(player, column);
    }
    if (mode === GRAPH_MODE.CASH) {
        return stats.getCashSample(player, column);
    }
    return stats.getUnitCountSample(player, column);
}

// The graph line colour of each player, by player index % 11.
const PLAYER_LINE_COLORS = [
    0x00ff00, 0x0000ff, 0xff0000, 0x00ffff, 0xff00ff, 0xffff00, 0x000080, 0x800000, 0x008080, 0x808000, 0x000080,
];

// CGameEndScreen has no vtable; its member functions are methods of this class (create one with new CGameEndScreen()).
export class CGameEndScreen {
    // Fields in layout order (runtime/layouts.ts "CGameEndScreen").
    declare backgroundSurface: Surface | 0;
    declare buttonSurface: Surface | 0;
    declare animSurface: Surface | 0;
    declare palette: number;                       // only zeroed by the constructor
    declare hoveredButton: number;                 // -1 none, else the button index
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
      input.configureTextBox(0x65, 0x5b, 0x23f, 0x2bc, FONT.ARIAL16_BOLD, 0xa);
      if (G.app.getCommObject() !== 0) {
        input.setFocused(1);
        G.app.setFocusedWidget(input);
      } else {
        this.chatInput.setFocused(0);
      }
      this.graphMode = GRAPH_MODE.INCOME;
      this.graphMaxValue = startingMoney | 0;
      return this;
    }

    // Original: sub_43c891 at 0x43c891
    // Clears the app's focused widget and the three surface fields, then switches to the menu music, empties the
    // message log and destroys the text widget.
    // Returns the text widget destructor's result.
    /** Clears surface fields, switches music, clears the message log and destroys the text box. */
    destroyGameEndScreen() {
      G.app.setFocusedWidget(0);
      this.backgroundSurface = 0;
      this.buttonSurface = 0;
      this.animSurface = 0;
      setCdMusicMode(MUSIC_MODE.MENU, 1);
      this.chatLog.clearMessages();
      const retVal = this.chatInput.destructTextBox();
      return retVal;
    }

    // Original: sub_43c930 at 0x43c930
    // On a win plays the victory music and, in single player, advances the config's current episode (and the highest
    // episode) and writes the config file; on a loss plays the defeat music.
    // Then loads the bitmaps. Returns 1 after playing WinEffect.wav or LoseEffect.wav, or 0 when loadSurfaces returned
    // 0.
    /** Plays win/loss music, records a single-player win in config, loads bitmaps; returns 1 or 0. */
    openScreen() {
      if (G.app.isGameWon() !== 0) {
        setCdMusicMode(MUSIC_MODE.VICTORY, 1);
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
        setCdMusicMode(MUSIC_MODE.DEFEAT, 1);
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
      appendErrorLog("Couldn't load bitmap", 0);
      return 0;
    }

    // Original: sub_43ccd0 at 0x43ccd0
    // Drains the comm object's pending items, blits the background, the hovered button, the animation, the
    // graph-mode tab and the text widget, then draws the message log, the labels, the y-axis min/max values and
    // the per-player history graph lines on the back buffer. (One function in the original; the parts are the
    // draw* methods below, called in the original order.)
    // Returns 0 (no back buffer or done) or this (a surface missing).
    /** Drains network messages and draws background, button, animation, chat log and history graphs. */
    drawScreen() {
      const backBuffer = G.app.getBackBuffer();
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
      srcRect.right = SCREEN_W;
      srcRect.bottom = SCREEN_H;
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
        srcRect.bottom = BUTTON_HEIGHT;
        backBuffer.drawSurface(this.buttonSurface, srcRect, EXIT_BUTTON.left, EXIT_BUTTON.top);
      }
      this.drawEndAnimation(backBuffer, srcRect);
      this.drawGraphTabs(backBuffer, srcRect);
      this.chatInput.draw();
      this.drawMessageLog(backBuffer, commObj);
      const endText = G.app.getGameEndText();
      drawShadowedTextAligned(backBuffer, endText, 0x190, 0x69, 0x316, FONT.ARIAL24_BOLD + ALIGN_CENTER, ALIGNED_TEXT_COLOR.YELLOW);
      this.drawHistoryGraph(backBuffer, stats, commObj);
      return 0;
    }

    // drawScreen, part 1: the win animation (one of three, every 250 ms, restarted at random) or the loss animation.
    // srcRect is drawScreen's blit rectangle, reused.
    private drawEndAnimation(backBuffer: Surface, srcRect: Rect) {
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
            const animPos = GAME_END_RECTS[3 + this.animId];
            backBuffer.drawSurface(this.animSurface, srcRect, animPos.left, animPos.top);
          } else {
            srcRect.left = Math.imul(this.animFrame, 0x1e);
            srcRect.top = 0;
            srcRect.right = (srcRect.left + 0x1e) | 0;
            srcRect.bottom = 0x28;
            backBuffer.drawSurface(this.animSurface, srcRect, 0x2ee, 0x1d6);
          }
        }
      }
    }

    // drawScreen, part 2: the graph-mode tab strip, its picture chosen by graphMode (any other mode blits whatever
    // srcRect last held).
    private drawGraphTabs(backBuffer: Surface, srcRect: Rect) {
      const tabMode = this.graphMode;
      if (tabMode === GRAPH_MODE.INCOME) {
        srcRect.left = 0;
        srcRect.top = 0x54;
        srcRect.right = 0x10b;
        srcRect.bottom = 0x6e;
      } else if (tabMode === GRAPH_MODE.CASH) {
        srcRect.left = 0;
        srcRect.top = 0x6e;
        srcRect.right = 0x10b;
        srcRect.bottom = 0x88;
      } else if (tabMode === GRAPH_MODE.UNITS) {
        srcRect.left = 0;
        srcRect.top = 0x88;
        srcRect.right = 0x10b;
        srcRect.bottom = 0xa2;
      }
      backBuffer.drawSurface(this.buttonSurface, srcRect, 0x28, 0x91);
    }

    // drawScreen, part 3: the chat message log (expiring old messages first) and, in a network game, the "Message:"
    // label of the chat box.
    private drawMessageLog(backBuffer: Surface, commObj: GameCommunication | 0) {
      let logY = 5;
      const msgLog = this.chatLog;
      msgLog.expireOldMessages();
      let msg = msgLog.iterateMessages(1);
      if (msg !== null) {
        do {
          const cur = msg.text;
          // The text colour by message kind (an int32: CMessageLogEntry stores kind | 0).
          switch (msg.kind) {
            case MESSAGE_KIND.CHAT:
              drawShadowedTextAligned(backBuffer, cur, 5, logY, 0x2bc, FONT.ARIAL16_BOLD, ALIGNED_TEXT_COLOR.GREEN);
              break;
            case MESSAGE_KIND.DEFEAT:
            case MESSAGE_KIND.VICTORY:
            case MESSAGE_KIND.ELIMINATED:
              drawShadowedTextAligned(backBuffer, cur, 5, logY, 0x2bc, FONT.ARIAL16_BOLD, ALIGNED_TEXT_COLOR.RED);
              break;
            default:                                      // INFO, WARNING and unknown kinds
              drawShadowedTextAligned(backBuffer, cur, 5, logY, 0x2bc, FONT.ARIAL16_BOLD, ALIGNED_TEXT_COLOR.YELLOW);
              break;
          }
          logY = (logY + 0x10) | 0;
          msg = msgLog.iterateMessages(0);
        } while (msg !== null);
      }
      if (commObj !== 0) {
        const commLabel = G.stringTable.getString(TEXT_GROUP.GAME_END, 0);   // "Message:"
        drawShadowedTextAligned(backBuffer, commLabel, 5, 0x23f, 0x5b, FONT.ARIAL16_BOLD, ALIGNED_TEXT_COLOR.YELLOW);
      }
    }

    // drawScreen, part 4: the history graph of graphMode: the value range over every player's samples, the y-axis
    // labels and lines, then per player (last first) the legend entry, the polyline and, in a network game, the
    // name in the list of players whose ping is positive.
    private drawHistoryGraph(backBuffer: Surface, stats: CAppStats, commObj: GameCommunication | 0) {
      const { graphMin, graphMax } = this.graphValueRange(stats);
      this.drawGraphAxis(backBuffer, graphMin, graphMax);
      const max80 = fromInt32(graphMax);
      const maxD = toDouble(max80);                     // double max
      const min80 = fromInt32(graphMin);
      const minD = toDouble(min80);                     // double min
      const rangeD = toDouble(sub(max80, min80));       // double range (max - min)
      this.drawGraphZeroLine(backBuffer, graphMin, graphMax, minD, maxD);
      let playerListY = 0;
      let cur = (stats.getCounter(STATS_COUNTER.PLAYER_COUNT) - 1) | 0;
      if (cur >= 0) {
        const startY = this.graphStartY(minD, rangeD);
        const hasComm = (commObj === 0) ? 0 : 1;
        // legend row y
        let legendY = (Math.imul(cur, 0xf) + 0xbb) | 0;
        do {
          this.drawPlayerLine(backBuffer, stats, cur, legendY, startY, minD, rangeD);
          if (hasComm !== 0) {
            const pingPlayer = stats.getPlayer(cur);
            // The original passes the stats table's CPlayer pointer where getPlayerPing expects a player id, so the
            // slot lookup compares the slot ids' low byte with the low byte of the player's heap address.
            // Divergence: JS objects have no address; 0 stands in (as in CLocalPlayer.onAddedToWorld). Slot ids start
            // at 1, so a player matches no slot. The stats table's -1 marker passes through as in the original.
            const pingId = typeof pingPlayer === "number" ? pingPlayer : HEAP_ADDRESS_STAND_IN;
            if (((commObj as GameCommunication).getPlayerPing(pingId) | 0) > 0) {
              const pingName = stats.getPlayerName(cur);
              drawShadowedTextAligned(backBuffer, pingName, 0x2bc, playerListY, 0x5a, FONT.ARIAL16_BOLD, ALIGNED_TEXT_COLOR.YELLOW);
              playerListY = (playerListY + 0xf) | 0;
            }
          }
          legendY = (legendY + -0xf) | 0;
          cur = (cur - 1) | 0;
        } while (cur >= 0);
      }
    }

    // drawHistoryGraph: the graph's range: graphMode's starting range, widened to every sample of every player.
    private graphValueRange(stats: CAppStats) {
      let graphMin = 0;
      let graphMax = 0xa;
      // the starting range (any other mode keeps 0..10)
      {
        const rangeMode = this.graphMode;
        if (rangeMode === GRAPH_MODE.INCOME) {
          graphMin = INCOME_GRAPH_MIN;
          graphMax = 0;
        } else if (rangeMode === GRAPH_MODE.CASH) {
          graphMin = 0;
          const maxValue = this.graphMaxValue;
          if (maxValue > 0) {
            graphMax = maxValue;
          } else {
            graphMax = DEFAULT_CASH_GRAPH_MAX;
          }
        } else if (rangeMode === GRAPH_MODE.UNITS) {
          graphMin = 0;
          graphMax = 5;
        }
      }
      // widened to every sample of every player (the getter is called again for each test and store)
      let cur = 0;
      if ((stats.getCounter(STATS_COUNTER.PLAYER_COUNT) | 0) > cur) {
        do {
          let sample = 0;
          if ((stats.getCounter(STATS_COUNTER.SAMPLE_COLUMN) | 0) > sample) {
            do {
              const scanMode = this.graphMode;
              if (scanMode === GRAPH_MODE.INCOME || scanMode === GRAPH_MODE.CASH || scanMode === GRAPH_MODE.UNITS) {
                if ((sampleOf(stats, scanMode, cur, sample) | 0) < graphMin) {
                  graphMin = sampleOf(stats, scanMode, cur, sample);
                }
                if ((sampleOf(stats, scanMode, cur, sample) | 0) > graphMax) {
                  graphMax = sampleOf(stats, scanMode, cur, sample);
                }
              }
              sample = (sample + 1) | 0;
            } while ((stats.getCounter(STATS_COUNTER.SAMPLE_COLUMN) | 0) > sample);
          }
          cur = (cur + 1) | 0;
        } while ((stats.getCounter(STATS_COUNTER.PLAYER_COUNT) | 0) > cur);
      }
      {
        const minPlus5 = (graphMin + 5) | 0;
        if (minPlus5 > graphMax) {
          graphMax = minPlus5;
        }
      }
      return { graphMin, graphMax };
    }

    // drawHistoryGraph: the labels of the y axis' two ends and the axis.
    private drawGraphAxis(backBuffer: Surface, graphMin: number, graphMax: number) {
      // char[0x14]; fully written by sprintf before each use
      let numText = "";
      numText = format("%ld", graphMin);
      drawShadowedTextAligned(backBuffer, numText, 0xee, 0x1c2, 0x50, FONT.ARIAL14 + ALIGN_RIGHT, ALIGNED_TEXT_COLOR.YELLOW);
      numText = format("%ld", graphMax);
      drawShadowedTextAligned(backBuffer, numText, 0xee, 0xb4, 0x50, FONT.ARIAL14 + ALIGN_RIGHT, ALIGNED_TEXT_COLOR.YELLOW);
      drawLine(backBuffer, 0xf1, GRAPH.top, 0xf1, GRAPH.bottom, AXIS_COLOR);
    }

    // drawHistoryGraph: the line and label of value 0, when 0 is on the graph.
    private drawGraphZeroLine(backBuffer: Surface, graphMin: number, graphMax: number, minD: number, maxD: number) {
      if (graphMin < 0 && graphMax > 0) {
        // 457.0 - (-min * 280.0) / (max - min)
        const zeroLabelY80 = sub(fromDouble(GRAPH.zeroLabelBaseY),
          div(mul(neg(fromDouble(minD)), fromDouble(GRAPH.height)), sub(fromDouble(maxD), fromDouble(minD))));
        const zeroLabelY = crtFtol(zeroLabelY80);
        drawShadowedTextAligned(backBuffer, "0", 0xee, zeroLabelY, 0x50, FONT.ARIAL14 + ALIGN_RIGHT, ALIGNED_TEXT_COLOR.YELLOW);
        // 465.0 - (-min * 280.0) / (max - min)
        const zeroLineY80 = sub(fromDouble(GRAPH.bottom),
          div(mul(neg(fromDouble(minD)), fromDouble(GRAPH.height)), sub(fromDouble(maxD), fromDouble(minD))));
        const zeroLineD = toDouble(zeroLineY80);
        const zeroLineY = crtFtol(zeroLineY80);
        // the line's right end rounds the stored double, its left end the 80-bit value (they can differ by one)
        const zeroLineY2 = crtFtol(fromDouble(zeroLineD));
        drawLine(backBuffer, 0xf1, zeroLineY, 0x1ea, zeroLineY2, AXIS_COLOR);
      } else {
        if (graphMin === 0) {
          drawLine(backBuffer, 0xf1, GRAPH.bottom, 0x1ea, GRAPH.bottom, AXIS_COLOR);
        }
        if (graphMax === 0) {
          drawLine(backBuffer, 0xf1, GRAPH.top, 0x1ea, GRAPH.top, AXIS_COLOR);
        }
      }
    }

    // drawHistoryGraph: where every player's line starts: graphMode's start value on the graph, clamped to it.
    // (The original tests the three modes one after the other; graphMode is never anything else.)
    private graphStartY(minD: number, rangeD: number) {
      let lineY: number;
      if (this.graphMode === GRAPH_MODE.INCOME) {
        lineY = toDouble(sub(fromDouble(GRAPH.bottom),
          div(mul(sub(fromDouble(GRAPH.incomeStartValue), fromDouble(minD)), fromDouble(GRAPH.height)), fromDouble(rangeD))));
      } else if (this.graphMode === GRAPH_MODE.CASH) {
        lineY = toDouble(sub(fromDouble(GRAPH.bottom),
          div(mul(sub(fromInt32(this.graphMaxValue), fromDouble(minD)), fromDouble(GRAPH.height)), fromDouble(rangeD))));
      } else {
        lineY = toDouble(sub(fromDouble(GRAPH.bottom),
          div(mul(sub(fromDouble(GRAPH.unitStartValue), fromDouble(minD)), fromDouble(GRAPH.height)), fromDouble(rangeD))));
      }
      if (x87Lt(fromDouble(lineY), fromDouble(GRAPH.top))) {
        lineY = GRAPH.top;
      }
      if (x87Gt(fromDouble(lineY), fromDouble(GRAPH.bottom))) {
        lineY = GRAPH.bottom;
      }
      return crtFtol(fromDouble(lineY));
    }

    // drawHistoryGraph: one player's legend entry and polyline.
    private drawPlayerLine(backBuffer: Surface, stats: CAppStats, player: number, legendY: number, startY: number, minD: number, rangeD: number) {
      // Player lines: solid for players 0-10, dotted for 11-21, dashed after that. The original draws them with the
      // DC's default opaque white background, so the gaps of dotted and dashed lines are filled with white.
      let lineStyle: LineStyle;
      let lineColor = 0;
      const gapColor = 0xffffff;
      if (player < 0xb) {
        lineStyle = 'solid';
      } else if (player < 0x16) {
        lineStyle = 'dot';
      } else {
        lineStyle = 'dash';
      }
      const colorIndex = player % 0xb;
      if (!ugt(colorIndex, 0xa)) {                    // always true: player is 0 or more here
        lineColor = PLAYER_LINE_COLORS[colorIndex];
      }
      const legendName = stats.getPlayerName(player);
      drawShadowedTextAligned(backBuffer, legendName, 0x36, (legendY + -7) | 0, 0x5a, FONT.ARIAL14, ALIGNED_TEXT_COLOR.YELLOW);
      drawLine(backBuffer, 0x91, legendY, 0xaf, legendY, lineColor, lineStyle, gapColor);
      // The graph is a polyline starting at (0xf2, startY).
      let penX = 0xf2;
      let penY = startY;
      let sample = 0;
      if ((stats.getCounter(STATS_COUNTER.SAMPLE_COLUMN) | 0) > sample) {
        let sampleX = 0xfa;
        do {
          const plotMode = this.graphMode;
          if (plotMode === GRAPH_MODE.INCOME || plotMode === GRAPH_MODE.CASH || plotMode === GRAPH_MODE.UNITS) {
            const baseY = fromDouble(GRAPH.bottom);  // kept as an 80-bit x87 value
            const sampleVal = sampleOf(stats, plotMode, player, sample);
            // 465.0 - (v - min) * 280.0 / range
            const sampleY80 = sub(baseY,
              div(mul(sub(fromInt32(sampleVal), fromDouble(minD)), fromDouble(GRAPH.height)), fromDouble(rangeD)));
            let lineY = toDouble(sampleY80);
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
        } while ((stats.getCounter(STATS_COUNTER.SAMPLE_COLUMN) | 0) > sample);
      }
    }

    // Original: sub_43db50 at 0x43db50
    // x and y are used as unsigned 16-bit values. On the button (EXIT_BUTTON, signed compares): plays ButtonClick.wav,
    // blits the pressed button, sleeps 250 ms and returns 1. Otherwise, inside the tab strip (0x90 < y < 0xaa)
    // switches the graph mode by x and plays ButtonClick.wav when it changed; returns 0.
    /** Presses the exit button (returns 1) or switches the graph mode tab under the point (returns 0). */
    handleMouseDown(x: number, y: number) {
      const clickX = uint16(x);
      const clickY = uint16(y);
      const primarySurf = G.app.getPrimarySurface();
      const oldMode = this.graphMode;
      if (clickX >= EXIT_BUTTON.left && clickX <= EXIT_BUTTON.right && clickY >= EXIT_BUTTON.top && clickY <= EXIT_BUTTON.bottom) {
        G.app.playSound(MENU_SOUND.BUTTON_CLICK, 0);
        const srcRect = new Rect();
        srcRect.left = 0;
        srcRect.top = BUTTON_HEIGHT;
        srcRect.right = 0x11b;
        srcRect.bottom = (srcRect.top + BUTTON_HEIGHT) | 0;
        // hoveredButton is only ever 0 or -1
        const pressedPos = this.hoveredButton === 0 ? EXIT_BUTTON : EXIT_BUTTON_UNHOVERED_POS;
        primarySurf.drawSurface(this.buttonSurface, srcRect, pressedPos.left, pressedPos.top);
        Sleep(BUTTON_PRESS_MS);
        return 1;
      }
      if (clickY <= 0x90) {
        return 0;
      }
      if (clickY >= 0xaa) {
        return 0;
      }
      // (any other mode stays unchanged)
      const mode = this.graphMode;
      if (mode === GRAPH_MODE.INCOME || mode === GRAPH_MODE.CASH) {
        if (mode === GRAPH_MODE.INCOME) {
          if (clickX > 0x88 && clickX < 0xce) {
            this.graphMode = GRAPH_MODE.CASH;
          }
        } else {
          if (clickX > 0x28 && clickX < 0x7a) {
            this.graphMode = GRAPH_MODE.INCOME;
          }
        }
        if (clickX > 0xce && clickX < 0x12c) {
          this.graphMode = GRAPH_MODE.UNITS;
        }
      } else if (mode === GRAPH_MODE.UNITS) {
        if (clickX > 0x32 && clickX < 0x7a) {
          this.graphMode = GRAPH_MODE.INCOME;
        }
        if (clickX > 0x7a && clickX < 0xcc) {
          this.graphMode = GRAPH_MODE.CASH;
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
            const packet = new CPacket().initPacket();
            if (packet !== 0) {
              const chatText = input.getText();
              const playerName = G.app.getConfig().getPlayerName();
              packet.writeChatMessage(playerName, chatText);
              if (commObj.sendPacket(packet) === 0) {
                packet.destroy(1);                        // (the original tests packet again)
              }
            }
          }
        }
      }
      return this.chatInput.setText("");
    }

    // Original: sub_43ccb0 at 0x43ccb0
    /** Appends a MESSAGE_KIND.CHAT message to the screen's message log. */
    addChatMessage(text: string, location: number) {
      return this.chatLog.addMessage(text, location, MESSAGE_KIND.CHAT);
    }

}


