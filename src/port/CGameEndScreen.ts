// The game-over / victory screen: win or loss artwork with animation, the chat box and message log,
// and the per-player history graphs (income, cash, unit count) with a tab to switch between them.
// Original: size 0x80, no vtable.
// <imports>
import { loadPictureSurface } from "../host/display.ts";
import { drawLine } from "../host/draw.ts";
import { G } from "../runtime/globals.ts";
import { cbyte, uint16 } from "../runtime/mem.ts";
import { Sleep } from "../runtime/win32.ts";
import { SCREEN_H, SCREEN_W } from "../runtime/winsdk.ts";
import { div, fromDouble, fromInt32, mul, neg, sub, toDouble, x87Lt } from "../runtime/x87.ts";
import { playGameSound, setCdMusicMode } from "./app.ts";
import { CMsgLog, CONFIG_FILE_PATH, CPacket, CTextWidget, MUSIC_MODE, Rect, STATS_COUNTER } from "./classes.ts";
import { crtFtol, crtFtolOf, format } from "./crt.ts";
import { readTickCount } from "./gameTime.ts";
import { MESSAGE_KIND } from "./ids.ts";
import { MENU_SOUND } from "./soundIds.ts";
import { TEXT_GROUP } from "./textGroups.ts";
import { appendErrorLog } from "./textLog.ts";
import { FONT } from "./textStyle.ts";
import { emptyGameEndText, showGameEndText } from "../ui/gameEndScreen.ts";
import type { GameEndText } from "../ui/gameEndScreen.ts";
import { BUTTON_HEIGHT, BUTTON_PRESS_MS } from "./uiStyle.ts";
import type { LineStyle } from "../host/draw.ts";
import type { Surface } from "../host/display.ts";
import type { CAppStats, GameCommunication } from "./classes.ts";
import type { PackedPos } from "./world/pos.ts";
// </imports>

// The heap address used where the original reads an object's address as a number.
const HEAP_ADDRESS_STAND_IN = 0;

// Rectangles (RECT table at 0x48d4a4, stride 0x10): [0] the exit button (inclusive hit-test bounds; its picture is
// blitted at left, top), [1] and [2] not referenced directly, [3..5] the positions (left, top) of the three win
// animations. The win animation is looked up as GAME_END_RECTS[3 + animId]. Original quirk: animId comes from a
// signed tick % 3, so in theory it can reach -2 and read entries 1 and 2.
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
    // incomeStartValue and INCOME_GRAPH_MIN are both -90000 but separate constants in the original: this is the double
    // at 0x48d5a4 (beside unitStartValue's 2.0 at 0x48d5ac), INCOME_GRAPH_MIN the int start of the range.
    incomeStartValue: -90000,   // start value of every income line (graph mode 0)
    unitStartValue: 2,          // start value of every unit-count line (graph mode 2)
};
// History graph x positions and legend rows (ints): the y axis is at axisX, and the zero line and the range-end lines
// run from axisX to rightX. Every player line starts at lineStartX; its sample n is at firstSampleX + n * sampleStep.
// The legend line of player n runs from legendLeft to legendRight at y legendFirstY + n * legendRowStep.
const GRAPH_LAYOUT = {
    axisX: 241,
    rightX: 490,
    lineStartX: 242,
    firstSampleX: 250,
    sampleStep: 8,
    legendLeft: 145,
    legendRight: 175,
    legendFirstY: 187,
    legendRowStep: 15,
};

// The graph's axis and zero line: solid.
const AXIS_COLOR = 0x848c7b;

/** CGameEndScreen.graphMode: which history the graph shows (the tab strip). */
const GRAPH_MODE = { INCOME: 0, CASH: 1, UNITS: 2 };
// The starting range of the income graph is INCOME_GRAPH_MIN..0 (an int in the original; GRAPH.incomeStartValue, where
// the income lines start, is also -90000 but a separate constant); the cash graph starts at 0..starting money, or
// 0..DEFAULT_CASH_GRAPH_MAX when that is not positive.
const INCOME_GRAPH_MIN = -90000;
const DEFAULT_CASH_GRAPH_MAX = 200000;

/** The history sample of a player at a column for a graph mode (INCOME, CASH or UNITS): one getter call. */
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
    backgroundSurface: Surface | 0 = 0;   // +0x00
    buttonSurface: Surface | 0 = 0;       // +0x04
    animSurface: Surface | 0 = 0;         // +0x08
    palette = 0;                          // +0x0c only zeroed by the constructor
    hoveredButton = 0;                    // +0x10 -1 none, else the button index
    animFrame = 0;                        // +0x14
    animId = 0;                           // +0x18
    lastAnimTick = 0;                     // +0x1c
    chatInput = new CTextWidget();        // +0x20 CTextWidget
    chatLog = new CMsgLog();              // +0x68 CMsgLog
    graphMode = 0;                        // +0x78 GRAPH_MODE
    graphMaxValue = 0;                    // +0x7c

    // Original: sub_43c7f0 at 0x43c7f0
    /**
     * Constructor (CGameEndScreen): constructs the chat text box and message log; stores starting money as money-graph
     * maximum.
     */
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
        input.configureTextBox(101, 91, 575, 700, FONT.ARIAL16_BOLD, 10);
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
    /**
     * Destructor (CGameEndScreen): clears surface fields, switches music, clears the message log and destroys the text
     * box.
     *
     * Before that it clears the app's focused widget. There are three surface fields; the music becomes the menu music;
     * the text box is chatInput (destructTextBox).
     */
    destroyGameEndScreen() {
        G.app.setFocusedWidget(0);
        this.backgroundSurface = 0;
        this.buttonSurface = 0;
        this.animSurface = 0;
        setCdMusicMode(MUSIC_MODE.MENU, 1);
        this.chatLog.clearMessages();
        this.chatInput.destructTextBox();
    }

    // Original: sub_43c930 at 0x43c930
    /**
     * Plays win/loss music, records a single-player win in config, loads bitmaps; returns 1 or 0.
     *
     * A single-player win advances the config's current episode (and the highest episode) and writes the config file.
     * Returns 1 after playing WinEffect.wav or LoseEffect.wav, or 0 when loadSurfaces returned 0.
     */
    openScreen(): 0 | 1 {
        if (G.app.isGameWon()) {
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
        if (!this.loadSurfaces()) {
            return 0;
        }
        if (G.app.isGameWon()) {
            playGameSound(MENU_SOUND.WIN_EFFECT, 0);
        } else {
            playGameSound(MENU_SOUND.LOSE_EFFECT, 0);
        }
        return 1;
    }

    // Original: sub_43cab5 at 0x43cab5
    /**
     * Loads the win or loss background, button and animation bitmaps.
     *
     * They go into backgroundSurface / buttonSurface / animSurface.
     */
    loadSurfaces(): 0 | 1 {
        if (G.app.isGameWon()) {
            this.backgroundSurface = loadPictureSurface("Pics\\GameWin.bmp");
        } else {
            this.backgroundSurface = loadPictureSurface("Pics\\GameOver.bmp");
        }
        if (this.backgroundSurface !== 0) {
            if (G.app.isGameWon()) {
                this.buttonSurface = loadPictureSurface("Pics\\GameWinB.bmp");
            } else {
                this.buttonSurface = loadPictureSurface("Pics\\GameOvBu.bmp");
            }
            const btnSurf = this.buttonSurface;
            if (btnSurf !== 0) {
                if (G.app.isGameWon()) {
                    this.animSurface = loadPictureSurface("Pics\\GameWinA.bmp");
                } else {
                    this.animSurface = loadPictureSurface("Pics\\GameOvAn.bmp");
                }
                if (this.animSurface !== 0) {
                    // The original returns a stale, never-written stack value here. The only caller that reads the
                    // result (openScreen) just tests it against 0, and on every path through openScreen that stack slot
                    // holds a nonzero value left by earlier calls. So 1 reproduces the only test made on it.
                    return 1;
                }
            }
        }
        appendErrorLog("Couldn't load bitmap", 0);
        return 0;
    }

    // Original: sub_43ccd0 at 0x43ccd0
    /**
     * Drains network messages and draws background, button, animation, chat log and history graphs.
     *
     * The network part drains the comm object's pending items. Also blitted: the graph-mode tab and the text widget,
     * before the message log; also drawn: the labels and the y-axis min/max values; the graphs are the per-player
     * history lines on the back buffer. (One function in the original; the parts are the draw* methods below, called in
     * the original order.) The texts go into the HTML layer (ui/gameEndScreen.ts) instead of the frame; each place the
     * original draws one says where and how.
     */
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
            return;
        }
        if (this.backgroundSurface === 0) {
            return;
        }
        if (this.buttonSurface === 0) {
            return;
        }
        backBuffer.drawSurface(this.backgroundSurface, srcRect, 0, 0);
        if (this.hoveredButton === 0) {
            srcRect.left = 0;
            srcRect.top = 0;
            srcRect.right = 283;
            srcRect.bottom = BUTTON_HEIGHT;
            backBuffer.drawSurface(this.buttonSurface, srcRect, EXIT_BUTTON.left, EXIT_BUTTON.top);
        }
        this.drawEndAnimation(backBuffer, srcRect);
        this.drawGraphTabs(backBuffer, srcRect);
        this.chatInput.draw();
        const text = emptyGameEndText();
        this.drawMessageLog(text, commObj);
        // the original: ARIAL24_BOLD yellow, centred on x 400 at y 105, at most 790 wide
        text.title = G.app.getGameEndText();
        this.drawHistoryGraph(backBuffer, stats, commObj, text);
        showGameEndText(text);
    }

    /**
     * Draws the win animation (one of three, every 250 ms, restarted at random) or the loss animation.
     *
     * srcRect is drawScreen's blit rectangle, reused.
     *
     * Split from: CGameEndScreen.drawScreen (sub_43ccd0), part 1.
     */
    private drawEndAnimation(backBuffer: Surface, srcRect: Rect) {
        if (this.animId === -1) {
            if (G.app.isGameWon()) {
                const tickMod = (readTickCount() | 0) % 10;
                if (tickMod > 3) {
                    this.animId = (readTickCount() | 0) % 3;
                    srcRect.left = 0;
                    srcRect.top = Math.imul(this.animId, 100);
                    srcRect.right = 100;
                    srcRect.bottom = (srcRect.top + 100) | 0;
                    const animPos = GAME_END_RECTS[3 + this.animId];
                    backBuffer.drawSurface(this.animSurface, srcRect, animPos.left, animPos.top);
                    this.lastAnimTick = readTickCount() >>> 0;
                    this.animFrame = 0;
                }
            } else {
                this.animId = 0;
                srcRect.left = 0;
                srcRect.top = 0;
                srcRect.right = 30;
                srcRect.bottom = 40;
                backBuffer.drawSurface(this.animSurface, srcRect, 750, 470);
                this.lastAnimTick = readTickCount() >>> 0;
                this.animFrame = 0;
            }
        } else {
            const tick = readTickCount();
            if ((tick | 0) > ((this.lastAnimTick + 250) | 0)) {
                this.animFrame = (this.animFrame + 1) | 0;
                if (this.animFrame > 5) {
                    if (G.app.isGameWon()) {
                        this.animId = -1;
                    } else {
                        this.animFrame = 0;
                    }
                }
                this.lastAnimTick = readTickCount() >>> 0;
            }
            if (this.animId > -1) {
                if (G.app.isGameWon()) {
                    if (this.animFrame === 3) {
                        srcRect.left = 400;
                    } else {
                        srcRect.left = Math.imul(this.animFrame, 100);
                    }
                    srcRect.top = Math.imul(this.animId, 100);
                    srcRect.right = (srcRect.left + 100) | 0;
                    srcRect.bottom = (srcRect.top + 100) | 0;
                    const animPos = GAME_END_RECTS[3 + this.animId];
                    backBuffer.drawSurface(this.animSurface, srcRect, animPos.left, animPos.top);
                } else {
                    srcRect.left = Math.imul(this.animFrame, 30);
                    srcRect.top = 0;
                    srcRect.right = (srcRect.left + 30) | 0;
                    srcRect.bottom = 40;
                    backBuffer.drawSurface(this.animSurface, srcRect, 750, 470);
                }
            }
        }
    }

    /**
     * Draws the graph-mode tab strip, its picture chosen by graphMode (any other mode blits whatever srcRect last
     * held).
     *
     * Split from: CGameEndScreen.drawScreen (sub_43ccd0), part 2.
     */
    private drawGraphTabs(backBuffer: Surface, srcRect: Rect) {
        const tabMode = this.graphMode;
        if (tabMode === GRAPH_MODE.INCOME) {
            srcRect.left = 0;
            srcRect.top = 84;
            srcRect.right = 267;
            srcRect.bottom = 110;
        } else if (tabMode === GRAPH_MODE.CASH) {
            srcRect.left = 0;
            srcRect.top = 110;
            srcRect.right = 267;
            srcRect.bottom = 136;
        } else if (tabMode === GRAPH_MODE.UNITS) {
            srcRect.left = 0;
            srcRect.top = 136;
            srcRect.right = 267;
            srcRect.bottom = 162;
        }
        backBuffer.drawSurface(this.buttonSurface, srcRect, 40, 145);
    }

    /**
     * Draws the chat message log (expiring old messages first) and, in a network game, the "Message:" label of the chat
     * box.
     *
     * The original draws the messages in ARIAL16_BOLD at x 5 from y 5, 16 apart, at most 700 wide, and the label in
     * ARIAL16_BOLD yellow at (5, 575), at most 91 wide.
     *
     * Split from: CGameEndScreen.drawScreen (sub_43ccd0), part 3.
     */
    private drawMessageLog(text: GameEndText, commObj: GameCommunication | 0) {
        const msgLog = this.chatLog;
        msgLog.expireOldMessages();
        let msg = msgLog.iterateMessages(1);
        while (msg !== null) {
            const cur = msg.text;
            // The text colour by message kind (an int32: CMessageLogEntry stores kind | 0).
            switch (msg.kind) {
                case MESSAGE_KIND.CHAT:
                    text.log.push({ text: cur, tone: "chat" });   // green
                    break;
                case MESSAGE_KIND.DEFEAT:
                case MESSAGE_KIND.VICTORY:
                case MESSAGE_KIND.ELIMINATED:
                    text.log.push({ text: cur, tone: "alert" });  // red
                    break;
                default:                                      // INFO, WARNING and unknown kinds
                    text.log.push({ text: cur, tone: "info" });   // yellow
                    break;
            }
            msg = msgLog.iterateMessages(0);
        }
        if (commObj !== 0) {
            text.chatLabel = G.stringTable.getString(TEXT_GROUP.GAME_END, 0) || "";   // "Message:"
        }
    }

    /**
     * Draws the history graph of graphMode: the value range over every player's samples, the y-axis labels and lines,
     * then per player (last first) the legend entry, the polyline and, in a network game, the name in the list of
     * players whose ping is positive.
     *
     * Split from: CGameEndScreen.drawScreen (sub_43ccd0), part 4.
     */
    private drawHistoryGraph(backBuffer: Surface, stats: CAppStats, commObj: GameCommunication | 0, text: GameEndText) {
        const { graphMin, graphMax } = this.graphValueRange(stats);
        this.drawGraphAxis(backBuffer, graphMin, graphMax, text);
        const rangeD = graphMax - graphMin;               // double range (max - min)
        this.drawGraphZeroLine(backBuffer, graphMin, graphMax, text);
        let cur = (stats.getCounter(STATS_COUNTER.PLAYER_COUNT) - 1) | 0;
        if (cur >= 0) {
            const startY = this.graphStartY(graphMin, rangeD);
            const hasComm = commObj !== 0;
            // legend row y
            let legendY = (Math.imul(cur, GRAPH_LAYOUT.legendRowStep) + GRAPH_LAYOUT.legendFirstY) | 0;
            do {
                this.drawPlayerLine(backBuffer, stats, cur, legendY, startY, graphMin, rangeD, text);
                if (hasComm) {
                    const pingPlayer = stats.getPlayer(cur);
                    // The original passes the stats table's CPlayer pointer where getPlayerPing expects a player id, so
                    // the slot lookup compares the slot ids' low byte with the low byte of the player's heap address.
                    // Divergence: JS objects have no address; 0 stands in (as in CLocalPlayer.onAddedToWorld). Slot ids
                    // start at 1, so a player matches no slot. The stats table's -1 marker passes through as
                    // in the original.
                    const pingId = typeof pingPlayer === "number" ? pingPlayer : HEAP_ADDRESS_STAND_IN;
                    if (((commObj as GameCommunication).getPlayerPing(pingId) | 0) > 0) {
                        // the original: ARIAL16_BOLD yellow at x 700 from y 0, 15 apart, at most 90 wide
                        text.connected.push(stats.getPlayerName(cur));
                    }
                }
                legendY = (legendY - GRAPH_LAYOUT.legendRowStep) | 0;
                cur = (cur - 1) | 0;
            } while (cur >= 0);
        }
    }

    /**
     * Returns the graph's range: graphMode's starting range, widened to every sample of every player.
     *
     * Split from: CGameEndScreen.drawScreen (sub_43ccd0), by way of drawHistoryGraph.
     */
    private graphValueRange(stats: CAppStats) {
        let graphMin = 0;
        let graphMax = 10;
        // the starting range (any other mode keeps 0..10)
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
        // widened to every sample of every player (the getter is called again for each test and store)
        let cur = 0;
        while ((stats.getCounter(STATS_COUNTER.PLAYER_COUNT) | 0) > cur) {
            let sample = 0;
            while ((stats.getCounter(STATS_COUNTER.SAMPLE_COLUMN) | 0) > sample) {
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
            }
            cur = (cur + 1) | 0;
        }
        const minPlus5 = (graphMin + 5) | 0;
        if (minPlus5 > graphMax) {
            graphMax = minPlus5;
        }
        return { graphMin, graphMax };
    }

    /**
     * Draws the labels of the y axis' two ends and the axis.
     *
     * The original draws the labels in ARIAL14 yellow, right-aligned on x 238, at most 80 wide: min at y 450, max at y
     * 180.
     *
     * Split from: CGameEndScreen.drawScreen (sub_43ccd0), by way of drawHistoryGraph.
     */
    private drawGraphAxis(backBuffer: Surface, graphMin: number, graphMax: number, text: GameEndText) {
        text.axisMin = format("%ld", graphMin);
        text.axisMax = format("%ld", graphMax);
        drawLine(backBuffer, GRAPH_LAYOUT.axisX, GRAPH.top, GRAPH_LAYOUT.axisX, GRAPH.bottom, AXIS_COLOR);
    }

    /**
     * Draws the line and label of value 0, when 0 is on the graph.
     *
     * Split from: CGameEndScreen.drawScreen (sub_43ccd0), by way of drawHistoryGraph.
     */
    private drawGraphZeroLine(backBuffer: Surface, graphMin: number, graphMax: number, text: GameEndText) {
        if (graphMin < 0 && graphMax > 0) {
            // 457.0 - (-min * 280.0) / (max - min)
            const zeroLabelY80 = sub(fromDouble(GRAPH.zeroLabelBaseY),
                div(mul(neg(fromDouble(graphMin)), fromDouble(GRAPH.height)), sub(fromDouble(graphMax), fromDouble(graphMin))));
            const zeroLabelY = crtFtol(zeroLabelY80);
            text.zeroLabelY = zeroLabelY;   // the original: "0" like the axis labels, at y zeroLabelY
            // 465.0 - (-min * 280.0) / (max - min)
            const zeroLineY80 = sub(fromDouble(GRAPH.bottom),
                div(mul(neg(fromDouble(graphMin)), fromDouble(GRAPH.height)), sub(fromDouble(graphMax), fromDouble(graphMin))));
            const zeroLineD = toDouble(zeroLineY80);
            const zeroLineY = crtFtol(zeroLineY80);
            // the line's right end rounds the stored double, its left end the 80-bit value (they can differ by one)
            const zeroLineY2 = crtFtolOf(zeroLineD);
            drawLine(backBuffer, GRAPH_LAYOUT.axisX, zeroLineY, GRAPH_LAYOUT.rightX, zeroLineY2, AXIS_COLOR);
        } else {
            if (graphMin === 0) {
                drawLine(backBuffer, GRAPH_LAYOUT.axisX, GRAPH.bottom, GRAPH_LAYOUT.rightX, GRAPH.bottom, AXIS_COLOR);
            }
            if (graphMax === 0) {
                drawLine(backBuffer, GRAPH_LAYOUT.axisX, GRAPH.top, GRAPH_LAYOUT.rightX, GRAPH.top, AXIS_COLOR);
            }
        }
    }

    /**
     * Returns where every player's line starts: graphMode's start value on the graph, clamped to it.
     *
     * (The original tests the three modes one after the other; graphMode is never anything else.)
     *
     * Split from: CGameEndScreen.drawScreen (sub_43ccd0), by way of drawHistoryGraph.
     */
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
        if (lineY < GRAPH.top) {
            lineY = GRAPH.top;
        }
        if (lineY > GRAPH.bottom) {
            lineY = GRAPH.bottom;
        }
        return crtFtolOf(lineY);
    }

    /**
     * Draws one player's legend entry and polyline.
     *
     * Split from: CGameEndScreen.drawScreen (sub_43ccd0), by way of drawHistoryGraph.
     */
    private drawPlayerLine(backBuffer: Surface, stats: CAppStats, player: number, legendY: number, startY: number, minD: number, rangeD: number,
        text: GameEndText) {
        // Player lines: solid for players 0-10, dotted for 11-21, dashed after that. The original draws them with the
        // DC's default opaque white background, so the gaps of dotted and dashed lines are filled with white.
        let lineStyle: LineStyle;
        let lineColor = 0;
        const gapColor = 0xffffff;
        if (player < 11) {
            lineStyle = "solid";
        } else if (player < 22) {
            lineStyle = "dot";
        } else {
            lineStyle = "dash";
        }
        const colorIndex = player % 11;
        if (colorIndex <= 10) {                        // always true: player is 0 or more here
            lineColor = PLAYER_LINE_COLORS[colorIndex];
        }
        // the original: the name in ARIAL14 yellow at (54, legendY - 7), at most 90 wide
        text.legend.push({ name: stats.getPlayerName(player), y: (legendY - 7) | 0 });
        drawLine(backBuffer, GRAPH_LAYOUT.legendLeft, legendY, GRAPH_LAYOUT.legendRight, legendY, lineColor, lineStyle,
            gapColor);
        // The graph is a polyline starting at (lineStartX, startY).
        let penX = GRAPH_LAYOUT.lineStartX;
        let penY = startY;
        let sample = 0;
        if ((stats.getCounter(STATS_COUNTER.SAMPLE_COLUMN) | 0) > sample) {
            let sampleX = GRAPH_LAYOUT.firstSampleX;
            do {
                const plotMode = this.graphMode;
                if (plotMode === GRAPH_MODE.INCOME || plotMode === GRAPH_MODE.CASH || plotMode === GRAPH_MODE.UNITS) {
                    const baseY = fromDouble(GRAPH.bottom);  // kept as an 80-bit x87 value
                    const sampleVal = sampleOf(stats, plotMode, player, sample);
                    // 465.0 - (v - min) * 280.0 / range
                    const sampleY80 = sub(baseY,
                        div(mul(sub(fromInt32(sampleVal), fromDouble(minD)), fromDouble(GRAPH.height)),
                            fromDouble(rangeD)));
                    let lineY = toDouble(sampleY80);
                    // compared with 185.0 before rounding
                    if (x87Lt(sampleY80, fromDouble(GRAPH.top))) {
                        lineY = GRAPH.top;
                    }
                    if (lineY > GRAPH.bottom) {
                        lineY = GRAPH.bottom;
                    }
                    const sampleY = crtFtolOf(lineY);
                    drawLine(backBuffer, penX, penY, sampleX, sampleY, lineColor, lineStyle, gapColor);
                    penX = sampleX;
                    penY = sampleY;
                }
                sampleX = (sampleX + GRAPH_LAYOUT.sampleStep) | 0;
                sample = (sample + 1) | 0;
            } while ((stats.getCounter(STATS_COUNTER.SAMPLE_COLUMN) | 0) > sample);
        }
    }

    // Original: sub_43db50 at 0x43db50
    /**
     * Presses the exit button (returns 1) or switches the graph mode tab under the point (returns 0).
     *
     * x and y are used as unsigned 16-bit values. On the button (EXIT_BUTTON, signed compares): plays ButtonClick.wav,
     * blits the pressed button, sleeps 250 ms and returns 1. Otherwise, inside the tab strip (144 < y < 170)
     * switches the graph mode by x and plays ButtonClick.wav when it changed; returns 0.
     */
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
            srcRect.right = 283;
            srcRect.bottom = (srcRect.top + BUTTON_HEIGHT) | 0;
            // hoveredButton is only ever 0 or -1
            const pressedPos = this.hoveredButton === 0 ? EXIT_BUTTON : EXIT_BUTTON_UNHOVERED_POS;
            primarySurf.drawSurface(this.buttonSurface, srcRect, pressedPos.left, pressedPos.top);
            Sleep(BUTTON_PRESS_MS);
            return 1;
        }
        if (clickY <= 144) {
            return 0;
        }
        if (clickY >= 170) {
            return 0;
        }
        // (any other mode stays unchanged)
        const mode = this.graphMode;
        if (mode === GRAPH_MODE.INCOME || mode === GRAPH_MODE.CASH) {
            if (mode === GRAPH_MODE.INCOME) {
                if (clickX > 136 && clickX < 206) {
                    this.graphMode = GRAPH_MODE.CASH;
                }
            } else {
                if (clickX > 40 && clickX < 122) {
                    this.graphMode = GRAPH_MODE.INCOME;
                }
            }
            if (clickX > 206 && clickX < 300) {
                this.graphMode = GRAPH_MODE.UNITS;
            }
        } else if (mode === GRAPH_MODE.UNITS) {
            if (clickX > 50 && clickX < 122) {
                this.graphMode = GRAPH_MODE.INCOME;
            }
            if (clickX > 122 && clickX < 204) {
                this.graphMode = GRAPH_MODE.CASH;
            }
        }
        if (this.graphMode !== oldMode) {
            G.app.playSound(MENU_SOUND.BUTTON_CLICK, 0);
        }
        return 0;
    }

    // Original: sub_43dcc0 at 0x43dcc0
    /**
     * Sets the hovered-button state from the point, playing a sound when entering the button.
     *
     * x and y are used as unsigned 16-bit values; compares against the int32 button table are signed.
     * Sets hoveredButton to 0 over the button, else -1; plays OverButton.wav when entering the button.
     */
    handleMouseMove(x: number, y: number) {
        let hovered = -1;
        let coord = uint16(x);
        if (coord >= EXIT_BUTTON.left && coord <= EXIT_BUTTON.right) {
            coord = uint16(y);
            if (coord >= EXIT_BUTTON.top && coord <= EXIT_BUTTON.bottom) {
                hovered = 0;
            }
        }
        if (hovered !== -1 && this.hoveredButton !== hovered) {
            G.app.playSound(MENU_SOUND.OVER_BUTTON, 0);
        }
        this.hoveredButton = hovered;
    }

    // Original: sub_43ca14 at 0x43ca14
    /**
     * Unless cancelled, sends the non-empty chat box text as a packet; always clears the box.
     *
     * It also needs a comm object. The packet carries the player name and the text, and is deleted if the send returns
     * 0. The box is cleared to "".
     */
    submitChatText(cancel: number) {
        const commObj = G.app.getCommObject();
        if (cancel === 0) {
            const input = this.chatInput;
            if (cbyte(input.getText(), 0) !== 0 && commObj !== 0) {
                const packet = new CPacket().initPacket();
                const chatText = input.getText();
                const playerName = G.app.getConfig().getPlayerName();
                packet.writeChatMessage(playerName, chatText as string);
                if (!commObj.sendPacket(packet)) {
                    packet.destroy(1);
                }
            }
        }
        this.chatInput.setText("");
    }

    // Original: sub_43ccb0 at 0x43ccb0
    /** Appends a MESSAGE_KIND.CHAT message to the screen's message log. */
    addChatMessage(text: string, location: PackedPos) {
        this.chatLog.addMessage(text, location, MESSAGE_KIND.CHAT);
    }

}

