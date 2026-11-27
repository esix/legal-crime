// The message handlers of CApp.windowProc (one per window message, plus the shared tail blocks of the original
// function) and the frame timer tuning. windowProc itself, the dispatcher, stays in CApp.ts.
// <imports>
import { G } from "../../runtime/globals.ts";
import { int8, ugt } from "../../runtime/mem.ts";
import { KillTimer, SetTimer, Sleep } from "../../runtime/win32.ts";
import {
    KEY_EXTENDED_FLAG, MCI_MODE_STOP, VK_CONTROL, VK_ESCAPE, VK_F1, VK_F11, VK_F12, VK_F8, VK_F9, VK_PRIOR, VK_RETURN,
    VK_SCROLL, VK_SHIFT, VK_TAB
} from "../../runtime/winsdk.ts";
import { setCdMusicMode } from "../app.ts";
import {
    CGameEndScreen, CInfoWindow, CPacket, CStartNetScreen, CVideoPlayer, CVoiceMessageCommand, CWorld, INFO_WINDOW_MODE,
    MUSIC_MODE, prepareStartNetScreen
} from "../classes.ts";
import { CTYPE, cString, crtOperatorDelete, ctypeFlags } from "../crt.ts";
import { CHAT_TARGET } from "../gameScreen/chatEntry.ts";
import { readTickCount } from "../gameTime.ts";
import { INFO_CLICK, WIDGET_KIND } from "../ids.ts";
import { isKeyDown } from "../keyState.ts";
import { MENU_SOUND } from "../soundIds.ts";
import { TEXT_GROUP } from "../textGroups.ts";
import { appendErrorLog } from "../textLog.ts";
import { emptyProcedure } from "../trivial.ts";
import { postCloseToHwnd, postCloseToMainWindow, teardownGameSession } from "./gameSession.ts";
import { dispatchListCommPackets } from "./listServer.ts";
import {
    deleteListCommunication, handleCreditsClick, handleGameEndScreenClick, handleGameScreenClick, handleJoinScreenClick,
    handleLicenceScreenClick, handleMainMenuClick, handleNewGameScreenClick, handlePreferencesScreenClick,
    handleScenarioScreenClick, openMainMenuOrClose, pollStartNetScreen, startSinglePlayerEpisode
} from "./menuScreens.ts";
import { processCommPackets, tryJoinByAddress } from "./netSession.ts";
import { MAX_VOLUME_LEVEL, SOUND_SLOT_COUNT, playSound, shutdownAudio, startAudio } from "./sound.ts";
// </imports>
import type { Hwnd } from "../../host/state.ts";
import type { CApp, CTextWidget } from "../classes.ts";

// sendPacket only queues the "I left game!" NOTICE: this wait is all the time the comm's thread has to send it before
// teardownGameSession stops the comm.
const LEFT_GAME_NOTICE_FLUSH_MS = 1000;
// The wait between shutting down the audio and opening Final.avi (INFO_WINDOW_MODE.FINAL_VIDEO).
const FINAL_VIDEO_DELAY_MS = 1000;
// The original's __LINE__ that onInfoWindowClick's restart case logs to lc.err with a failed episode restart
// (restartEpisode, startSinglePlayerEpisode's logLine).
const RESTART_EPISODE_LOG_LINE = 2224;
// retuneFrameTimer: the sample counts it waits for, its clamps, and the 1011 "milliseconds per second" the original
// uses (1011, not 1000) to turn a period into ticks per second and back.
const MIN_SYNC_SAMPLES = 15;
const MIN_FRAME_SAMPLES = 10;
const MIN_FRAME_MS = 50;
const MIN_SCHEDULER_TIME_SUM = 10;
const MIN_SCHEDULER_STEP_MS = 10;
const MS_PER_SECOND = 1000;
const SCHEDULER_MARGIN_MS = 50;
const SPREAD_SCHEDULER_MS = 15;                // a longer average scheduler step is spread over the frames
const PERIOD_SLACK_MS = 10;
const MIN_TIMER_PERIOD_MS = 101;
const IDLE_TIMER_PERIOD_MS = 100;
const MIN_TICKS_PER_SECOND = 3;
export const TIMER_MS_PER_SECOND = 1011;

// Shared tail blocks (targets of several jumps in the original, at the address in each comment); each call
// ends the message: the handlers below return right after it, except the Esc key in onKeyDownMessage, which
// goes on to the open screens after closing the main menu.
// 0x41b063: WM_CLOSE to hwnd (postCloseToHwnd); 0x41be41: WM_CLOSE to the main window (postCloseToMainWindow).

/**
 * Sets the CD music level from the config (from 0: plays the current track, CCDAudio.setMusicLevel), then plays
 * Welcome.wav.
 *
 * Split from: CApp.windowProc (sub_41adb0), the shared block at 0x41bb74.
 */
function applyMusicVolumeAndWelcome(app: CApp) {
    const r = app.config.getMusicVolume();
    G.cdAudio.setMusicLevel(r);
    playSound(app, MENU_SOUND.WELCOME, 0);
}

/**
 * Draws the open info window, flips the primary surface and retunes the frame timer.
 *
 * Split from: CApp.windowProc (sub_41adb0), the tail of its WM_TIMER handler at 0x41b174.
 */
function finishTimerTick(app: CApp) {
    const infoWin = app.infoWindow;
    if (infoWin !== 0) {
        infoWin.drawWindow();
    }
    app.flipPrimarySurface();
    retuneFrameTimer(app);
}

/**
 * Applies musicVolume to the CD music level: 0 stops the music, a level from 0 plays the current track again, other
 * changes only store the level in the original; the port also sets the music's loudness (CCDAudio.setMusicLevel).
 *
 * Split from: CApp.windowProc (sub_41adb0), the shared block at 0x41b349.
 */
function applyMusicVolume(app: CApp) {
    G.cdAudio.setMusicLevel(app.musicVolume);
}

/**
 * Applies soundVolume to every sound slot.
 *
 * The same loop as setSoundVolume (application/sound.ts, sub_41e9c0), but a separate site in the original (inlined in
 * the window procedure), so it stays separate here.
 *
 * Split from: CApp.windowProc (sub_41adb0), the shared block at 0x41bcaf.
 */
function applySoundVolume(app: CApp) {
    let i = 0;
    for (;;) {
        app.soundSlots[i].setVolumeLevel(app.soundVolume);
        i = i + 1;
        if (i >= SOUND_SLOT_COUNT) {
            break;
        }
    }
}

/**
 * Opens a new main menu (after the intro video: a WM_KEYDOWN or a click while it plays, and MCIWNDM_NOTIFYMODE when
 * it ends), then applyMusicVolumeAndWelcome; on failure posts WM_CLOSE first.
 */
function openMainMenuWithWelcome(app: CApp, hwnd: Hwnd) {
    openMainMenuOrClose(app, hwnd);
    applyMusicVolumeAndWelcome(app);
}

/** Deletes the video player (the intro video). */
function deleteVideoPlayer(app: CApp) {
    const player = app.videoPlayer;
    if (player !== 0) {
        player.destroyVideoWindow();
        crtOperatorDelete(app.videoPlayer);
    }
    app.videoPlayer = 0;
}

/** Opens a new start-net screen; on failure posts WM_CLOSE to the main window. */
function openStartNetScreen(app: CApp) {
    const screen = new CStartNetScreen().initStartNetScreen();
    app.startNetScreen = screen;
    if (prepareStartNetScreen(screen)) {
        return;
    }
    postCloseToMainWindow();
}

/**
 * WM_TIMER, one frame: scheduler tick, network packets, then the game frame or the menu screens, the info window and
 * the flip.
 */
export function onTimerMessage(app: CApp, hwnd: Hwnd) {
    const phaseChanged = sampleSchedulerTick(app);
    pollNetwork(app);
    if (app.isActive === 0) {
        retuneFrameTimer(app);
        return;
    }
    if (app.isInGame !== 0) {
        runGameFrame(app, hwnd, phaseChanged);
        return;
    }
    tickMenuScreens(app);
}

/**
 * Runs the world's scheduler tick, if there is a world, and samples its time and sync phase for retuneFrameTimer;
 * returns 1 when the sync phase changed.
 *
 * Split from: CApp.windowProc (sub_41adb0), by way of onTimerMessage.
 */
function sampleSchedulerTick(app: CApp) {
    let phaseChanged = 0;
    let elapsed = 0;
    if (app.world !== 0) {
        const tickStart = readTickCount();
        app.world.runSchedulerTick(app.schedulerStepMs);
        elapsed = (readTickCount() - tickStart) | 0;
        const lastPhase = app.lastSyncPhase;
        const syncPhase = int8(app.world.getSyncPhase());
        if (lastPhase !== syncPhase) {
            phaseChanged = 1;
            app.syncPhaseSamples = (app.syncPhaseSamples + 1) | 0;
            app.lastSyncPhase = int8(app.world.getSyncPhase());
        }
        app.schedulerTimeSum = (app.schedulerTimeSum + elapsed) | 0;
    }
    return phaseChanged;
}

/**
 * Handles the list comm's and the game comm's packets, a pending join and the start-net screen's resends and lobby
 * connection.
 *
 * Split from: CApp.windowProc (sub_41adb0), by way of onTimerMessage.
 */
function pollNetwork(app: CApp) {
    // Its tail runs the setup screens' network steps (tickMenusAndNetwork), so a network game needs a list comm even on
    // a direct connection: without one, PLAYER_INFO and GAME_SETTINGS stop silently.
    if (app.listCommunication !== 0) {
        dispatchListCommPackets(app);
    }
    if (app.gameComm !== 0) {
        processCommPackets(app);
    }
    if (app.isJoinPending !== 0) {
        tryJoinByAddress(app);
    }
    const netScreen = app.startNetScreen;
    if (netScreen !== 0) {
        netScreen.resendPendingMessages();
        (app.startNetScreen as CStartNetScreen).updateLobbyConnection();
    }
}

/**
 * In a game: notes the game start, ends a game that stopped running (the game end screen), else runs and times the game
 * screen's frame; then calls finishTimerTick (except when the end screen could not open).
 *
 * Split from: CApp.windowProc (sub_41adb0), by way of onTimerMessage.
 */
function runGameFrame(app: CApp, hwnd: Hwnd, phaseChanged: number) {
    if (app.hasGameStarted === 0) {
        const world = app.world;
        if (world !== 0 && int8(world.getSyncPhase()) > 0) {
            app.hasGameStarted = 1;
        }
    }
    if (app.gameScreen === 0) {
        finishTimerTick(app);
        return;
    }
    if (app.hasGameStarted !== 0 && !(app.world as CWorld).isGameRunning() && app.infoWindow === 0) {
        const startingMoney = (app.world as CWorld).getStartingMoney();
        const str = G.stringTable.getString(TEXT_GROUP.APP, 1);   // "Unsolved!!"
        app.gameEndMessage = cString(str);
        if (app.gameComm !== 0) {
            teardownGameSession(app, 1);
        } else {
            teardownGameSession(app, 0);
        }
        const endScreen = new CGameEndScreen().initGameEndScreen(startingMoney);
        app.gameEndScreen = endScreen;
        if (endScreen.openScreen()) {
            finishTimerTick(app);
            return;
        }
        postCloseToHwnd(hwnd);
        return;
    }
    const frameStart = readTickCount();
    app.gameScreen.runFrame(phaseChanged);
    const elapsed = (readTickCount() - frameStart) | 0;
    if (elapsed > 0) {
        app.frameTimeSum = (app.frameTimeSum + elapsed) | 0;
        app.frameSamples = (app.frameSamples + 1) | 0;
    }
    finishTimerTick(app);
}

/**
 * With no game running: draws the open menu screens and polls the start-net screen, then calls finishTimerTick.
 *
 * Split from: CApp.windowProc (sub_41adb0), by way of onTimerMessage.
 */
function tickMenuScreens(app: CApp) {
    if (app.scenarioScreen !== 0) {
        app.scenarioScreen.drawScreen();
    }
    if (app.licenceScreen !== 0) {
        app.licenceScreen.drawScreen();
    }
    if (app.mainMenu !== 0) {
        app.mainMenu.drawScreen();
    }
    if (app.creditsScreen !== 0) {
        app.creditsScreen.drawScreen();
    }
    if (app.preferencesScreen !== 0) {
        app.preferencesScreen.drawScreen();
    }
    if (app.newGameScreen !== 0) {
        app.newGameScreen.drawScreen();
    }
    if (app.joinGameScreen !== 0) {
        app.joinGameScreen.drawScreen();
    }
    if (app.videoPlayer !== 0) {
        emptyProcedure();
    }
    if (app.startNetScreen !== 0) {
        pollStartNetScreen(app);
    }
    if (app.gameEndScreen !== 0) {
        app.gameEndScreen.drawScreen();
    }
    finishTimerTick(app);
}

/**
 * WM_CHAR / WM_DEADCHAR (keyCode is wParam, already translated): to the focused text widget, or Tab selects the next
 * object.
 */
export function onCharMessage(app: CApp, keyCode: number, lParam: number) {
    const focused = app.focusedWidget;
    if (focused && focused.getWidgetKind() === WIDGET_KIND.TEXT_BOX && (ctypeFlags(keyCode) & CTYPE.CONTROL) === 0) {
        (app.focusedWidget as CTextWidget).handleKey(keyCode, lParam);
        return;
    }
    if (keyCode !== VK_TAB) {
        return;
    }
    if (app.hasGameStarted === 0) {
        return;
    }
    if (app.gameScreen === 0) {
        return;
    }
    if (isKeyDown(VK_CONTROL)) {
        return;
    }
    app.gameScreen.selectNextObject();
}

/**
 * WM_KEYDOWN: skips the intro video, Enter / Esc, navigation keys, F1..F12 and Scroll Lock; other keys go to the game
 * screen.
 */
export function onKeyDownMessage(app: CApp, hwnd: Hwnd, keyCode: number, lParam: number) {
    if (app.videoPlayer !== 0) {
        deleteVideoPlayer(app);
        app.clearScreen(1, 0, 0);
        startAudio(app);
        openMainMenuWithWelcome(app, hwnd);
        return;
    }
    if (keyCode === VK_RETURN) {
        if (app.gameScreen !== 0) {
            app.gameScreen.toggleChatEntry(0);
        }
        if (app.startNetScreen !== 0) {
            app.startNetScreen.sendChatInput();
        }
        if (app.gameEndScreen !== 0) {
            app.gameEndScreen.submitChatText(0);
        }
    }
    const focused = app.focusedWidget;
    if (focused && focused.getWidgetKind() === WIDGET_KIND.TEXT_BOX &&
        ((ctypeFlags(keyCode) & CTYPE.CONTROL) !== 0 || (lParam & KEY_EXTENDED_FLAG) !== 0)) {
        const keyHandled = (app.focusedWidget as CTextWidget).handleKey(keyCode, lParam);
        if (keyHandled) {
            return;
        }
    }
    if ((lParam & KEY_EXTENDED_FLAG) !== 0) {
        onNavigationKey(app, keyCode);
        return;
    }
    if (keyCode === VK_ESCAPE) {
        if (app.mainMenu !== 0) {
            postCloseToHwnd(hwnd);
        }
        if (app.gameScreen !== 0) {
            app.gameScreen.toggleChatEntry(1);
        }
        if (app.gameEndScreen !== 0) {
            app.gameEndScreen.submitChatText(1);
        }
        if (app.newGameScreen !== 0) {
            app.newGameScreen.clearFocusedTextInput();
        }
        if (app.joinGameScreen !== 0) {
            app.joinGameScreen.clearFocusedChatInput();
        }
        if (app.startNetScreen !== 0) {
            app.startNetScreen.clearChatInput();
        }
        return;
    }
    if (keyCode >= VK_F1 && keyCode <= VK_F8) {         // (eight identical blocks in the original)
        // k = 0..7 is the voice message each block sends
        const k = (keyCode - VK_F1) | 0;
        if (app.isInGame === 0) {
            return;
        }
        if (app.world === 0) {
            return;
        }
        if (k === 0 && app.gameComm === 0) {   // VK_F1 only
            const gameScreen = app.gameScreen;
            if (gameScreen !== 0) {
                gameScreen.openInfoWindow(0);
            }
            return;
        }
        const command = new CVoiceMessageCommand().initVoiceMessageCommand(app.world, k);
        app.world.issueCommand(command);
        return;
    }
    if (keyCode === VK_F9 || keyCode === VK_F11 || keyCode === VK_F12) {
        const gameScreen = app.gameScreen;
        if (gameScreen !== 0) {
            gameScreen.openPrivateChatEntry(keyCode === VK_F9 ? CHAT_TARGET.GROUP_1 : (keyCode === VK_F11 ? CHAT_TARGET.GROUP_2 : CHAT_TARGET.GROUP_3));
        }
        return;
    }
    if (keyCode === VK_SCROLL) {
        app.isCharTranslationOn ^= 1;
        return;
    }
    // other keys
    const gameScreen = app.gameScreen;
    if (gameScreen !== 0) {
        gameScreen.onKeyDown(keyCode, lParam);
    }
}

// scrollViewHalfPage direction (0 up, 1 right, 2 down, 3 left) for VK_LEFT, VK_UP, VK_RIGHT, VK_DOWN.
const ARROW_SCROLL_DIRECTIONS = [3, 0, 1, 2];

/**
 * Extended keys: the arrow keys scroll the map; PageUp / PageDown / End / Home set the sound / music volume with Ctrl /
 * Shift, else the map view size.
 *
 * The music volume turns the music off (0) and on (from 0); in the original its other levels sound alike, the port
 * also sets the loudness (applyMusicVolume).
 */
function onNavigationKey(app: CApp, keyCode: number) {
    // index into VK_PRIOR, VK_NEXT, VK_END, VK_HOME, VK_LEFT, VK_UP, VK_RIGHT, VK_DOWN
    const navKey = (keyCode - VK_PRIOR) | 0;
    if (ugt(navKey, 7)) {
        return;
    }
    if (navKey >= 4) {                      // VK_LEFT, VK_UP, VK_RIGHT, VK_DOWN
        const gameScreen = app.gameScreen;
        if (gameScreen !== 0) {
            gameScreen.scrollViewHalfPage(ARROW_SCROLL_DIRECTIONS[navKey - 4]);
        }
        return;
    }
    // entries 0..3: VK_PRIOR, VK_NEXT, VK_END, VK_HOME
    // (navKey is 0..3 here; the original tests it against 3 again before each switch.)
    if (isKeyDown(VK_CONTROL)) {
        switch (navKey) {
            case 0:                             // PageUp: louder
                app.soundVolume = (app.soundVolume + 1) | 0;
                if (app.soundVolume > MAX_VOLUME_LEVEL) {
                    app.soundVolume = MAX_VOLUME_LEVEL;
                }
                break;
            case 1:                             // PageDown: quieter
                app.soundVolume = (app.soundVolume - 1) | 0;
                if (app.soundVolume < 0) {
                    app.soundVolume = 0;
                }
                break;
            case 2:                             // End: off
                app.soundVolume = 0;
                break;
            case 3:                             // Home: loudest
                app.soundVolume = MAX_VOLUME_LEVEL;
                break;
        }
        applySoundVolume(app);
        return;
    }
    if (isKeyDown(VK_SHIFT)) {
        switch (navKey) {
            case 0:
                app.musicVolume = (app.musicVolume + 1) | 0;
                if (app.musicVolume > MAX_VOLUME_LEVEL) {
                    app.musicVolume = MAX_VOLUME_LEVEL;
                }
                break;
            case 1:
                app.musicVolume = (app.musicVolume - 1) | 0;
                if (app.musicVolume < 0) {
                    app.musicVolume = 0;
                }
                break;
            case 2:
                app.musicVolume = 0;
                break;
            case 3:
                app.musicVolume = MAX_VOLUME_LEVEL;
                break;
        }
        applyMusicVolume(app);
        return;
    }
    const screen = app.gameScreen;
    if (screen !== 0) {
        screen.zoomViewByKey(keyCode);
    }
}

/** WM_LBUTTONDOWN: to the open info window first, else to the game screen or the open menu screen. */
export function onLButtonDownMessage(app: CApp, hwnd: Hwnd, lParam: number, mouseY: number) {
    if (app.infoWindow !== 0) {
        onInfoWindowClick(app, hwnd, lParam, mouseY);
        return;
    }
    if (app.isInGame !== 0) {
        if (app.gameScreen === 0) {
            return;
        }
        handleGameScreenClick(app, hwnd, lParam, mouseY);
        return;
    }
    let handled = false;                            // set once a screen has taken the click
    const player = app.videoPlayer;
    if (player !== 0) {
        deleteVideoPlayer(app);
        startAudio(app);
        handled = true;
        app.clearScreen(1, 0, 0);
        openMainMenuWithWelcome(app, hwnd);
    }
    // offer the click to the open screen; handled is already 1 after the movie branch above
    if (app.licenceScreen !== 0) {               // no handled test
        handled = true;
        handleLicenceScreenClick(app, hwnd, lParam, mouseY);
    }
    if (app.scenarioScreen !== 0 && !handled) {
        handled = true;
        handleScenarioScreenClick(app, hwnd, lParam, mouseY);
    }
    if (app.mainMenu !== 0 && !handled) {
        handled = true;
        handleMainMenuClick(app, hwnd, lParam, mouseY);
    }
    if (app.creditsScreen !== 0 && !handled) {
        handled = true;
        handleCreditsClick(app, hwnd, lParam, mouseY);
    }
    if (app.preferencesScreen !== 0 && !handled) {
        handled = true;
        handlePreferencesScreenClick(app, hwnd, lParam, mouseY);
    }
    if (app.newGameScreen !== 0 && !handled) {
        handled = true;
        handleNewGameScreenClick(app, hwnd, lParam, mouseY);
    }
    if (app.joinGameScreen !== 0 && !handled) {
        handled = true;
        handleJoinScreenClick(app, hwnd, lParam, mouseY);
    }
    const netScreen = app.startNetScreen;
    if (netScreen !== 0 && !handled) {
        handled = true;
        netScreen.handleMouseDown(lParam, mouseY);
    }
    if (app.gameEndScreen !== 0 && !handled) {
        handleGameEndScreenClick(app, hwnd, lParam, mouseY);
    }
}

/** A click while an info window is open: when the window closes, acts on infoWindowMode (INFO_WINDOW_MODE). */
function onInfoWindowClick(app: CApp, hwnd: Hwnd, lParam: number, mouseY: number) {
    const clickResult = (app.infoWindow as CInfoWindow).handleMouseDown(lParam, mouseY);
    if (clickResult === INFO_CLICK.NONE) {
        return;
    }
    const oldWindow = app.infoWindow;
    if (oldWindow !== 0) {
        oldWindow.destroyInfoWindow();
        crtOperatorDelete(app.infoWindow);
    }
    app.infoWindow = 0;
    // (infoWindowMode is an int32: replaceInfoWindow stores mode | 0. The original tests mode - 1 > 11 unsigned, then
    // switches on mode - 1.)
    switch (app.infoWindowMode) {
        case INFO_WINDOW_MODE.START_NET_TO_MAIN_MENU:
            closeStartNetToMainMenu(app, hwnd);
            return;
        case INFO_WINDOW_MODE.BACK_TO_GAME_LIST:
            returnToGameList(app);
            return;
        case INFO_WINDOW_MODE.JOIN_FAILED:
            dropFailedJoin(app);
            return;
        case INFO_WINDOW_MODE.QUIT:
            postCloseToMainWindow();
            return;
        case INFO_WINDOW_MODE.LEAVE_GAME:
            if (clickResult !== INFO_CLICK.OK) {
                return;
            }
            leaveGame(app, hwnd);
            return;
        case INFO_WINDOW_MODE.GAME_OVER:
            openGameEndScreen(app, hwnd);
            return;
        case INFO_WINDOW_MODE.BACK_TO_MAIN_MENU:
            returnToMainMenu(app, hwnd);
            return;
        case INFO_WINDOW_MODE.RESTART_EPISODE:
            if (clickResult !== INFO_CLICK.OK) {
                return;
            }
            restartEpisode(app, hwnd);
            return;
        case INFO_WINDOW_MODE.FINAL_VIDEO:
            playFinalVideo(app);
            return;
    }
}

/**
 * INFO_WINDOW_MODE.START_NET_TO_MAIN_MENU: clears the screen, deletes the start-net screen and opens the main menu
 * (openMainMenuOrClose).
 *
 * Split from: CApp.windowProc (sub_41adb0), by way of onInfoWindowClick: the case at 0x41bd80.
 */
function closeStartNetToMainMenu(app: CApp, hwnd: Hwnd) {
    app.clearScreen(1, 0, 0);
    const netScreen = app.startNetScreen;
    if (netScreen !== 0) {
        netScreen.destroyStartNetScreen();
        crtOperatorDelete(app.startNetScreen);
    }
    app.startNetScreen = 0;
    openMainMenuOrClose(app, hwnd);
}

/**
 * INFO_WINDOW_MODE.BACK_TO_GAME_LIST: ends the session, sets the CD music mode to MUSIC_MODE.MENU (restart 1) and
 * opens a new start-net screen.
 *
 * Split from: CApp.windowProc (sub_41adb0), by way of onInfoWindowClick: the case at 0x41bdf0.
 */
function returnToGameList(app: CApp) {
    teardownGameSession(app, 0);
    setCdMusicMode(MUSIC_MODE.MENU, 1);
    openStartNetScreen(app);
}

/**
 * INFO_WINDOW_MODE.JOIN_FAILED: ends the session, clears isJoinPending and joinViaServer and opens a new start-net
 * screen.
 *
 * Split from: CApp.windowProc (sub_41adb0), by way of onInfoWindowClick: the case at 0x41c1e7.
 */
function dropFailedJoin(app: CApp) {
    teardownGameSession(app, 0);
    app.isJoinPending = 0;
    app.joinViaServer = 0;
    openStartNetScreen(app);
}

/**
 * INFO_WINDOW_MODE.LEAVE_GAME, after its OK test: with a comm object, queues the "I left game!" NOTICE (deleting the
 * packet if sendPacket refuses it) and waits LEFT_GAME_NOTICE_FLUSH_MS; then ends the session and opens the main menu
 * (openMainMenuOrClose).
 *
 * Split from: CApp.windowProc (sub_41adb0), by way of onInfoWindowClick: the case at 0x41be58.
 */
function leaveGame(app: CApp, hwnd: Hwnd) {
    if (app.gameComm !== 0) {
        const packet = new CPacket().initPacket();
        const str = G.stringTable.getString(TEXT_GROUP.APP, 2);   // "I left game!"
        const playerName = app.config.getPlayerName();
        packet.writeNoticeMessage(playerName, str as string, 0);
        const sent = app.gameComm.sendPacket(packet);
        if (!sent) {
            packet.destroy(1);
        }
        Sleep(LEFT_GAME_NOTICE_FLUSH_MS);
    }
    teardownGameSession(app, 0);
    openMainMenuOrClose(app, hwnd);
}

/**
 * INFO_WINDOW_MODE.GAME_OVER: reads the world's starting money, ends the session (keeping the comm object) and opens
 * a game-end screen with it; on failure posts WM_CLOSE to hwnd.
 *
 * Split from: CApp.windowProc (sub_41adb0), by way of onInfoWindowClick: the case at 0x41bf1c.
 */
function openGameEndScreen(app: CApp, hwnd: Hwnd) {
    const startingMoney = (app.world as CWorld).getStartingMoney();
    teardownGameSession(app, 1);
    const newEndScreen = new CGameEndScreen().initGameEndScreen(startingMoney);
    app.gameEndScreen = newEndScreen;
    if (newEndScreen.openScreen()) {
        return;
    }
    postCloseToHwnd(hwnd);
}

/**
 * INFO_WINDOW_MODE.BACK_TO_MAIN_MENU: ends the session; if a start-net screen is open, deletes it and the list server
 * link; then opens the main menu (openMainMenuOrClose).
 *
 * Split from: CApp.windowProc (sub_41adb0), by way of onInfoWindowClick: the case at 0x41bf7c.
 */
function returnToMainMenu(app: CApp, hwnd: Hwnd) {
    teardownGameSession(app, 0);
    const netScreen = app.startNetScreen;
    if (netScreen !== 0) {
        netScreen.destroyStartNetScreen();
        crtOperatorDelete(app.startNetScreen);
        app.startNetScreen = 0;
        deleteListCommunication(app);
    }
    openMainMenuOrClose(app, hwnd);
}

/**
 * INFO_WINDOW_MODE.RESTART_EPISODE, after its OK test: ends the session and starts the single-player episode again.
 *
 * Split from: CApp.windowProc (sub_41adb0), by way of onInfoWindowClick: the case at 0x41c046.
 */
function restartEpisode(app: CApp, hwnd: Hwnd) {
    teardownGameSession(app, 0);
    startSinglePlayerEpisode(app, hwnd, RESTART_EPISODE_LOG_LINE);
}

/**
 * INFO_WINDOW_MODE.FINAL_VIDEO: ends the session (keeping the comm object), shuts down the audio, waits
 * FINAL_VIDEO_DELAY_MS and plays Final.avi; logs an error if its window does not open.
 *
 * Original quirk: shutdownAudio stops the sound effects only; the CD music goes on playing over the video's sound.
 *
 * Split from: CApp.windowProc (sub_41adb0), by way of onInfoWindowClick: the case at 0x41c131.
 */
function playFinalVideo(app: CApp) {
    (app.world as CWorld).getStartingMoney();          // (result unused; kept: the original calls it)
    teardownGameSession(app, 1);
    shutdownAudio(app);
    Sleep(FINAL_VIDEO_DELAY_MS);
    const player = new CVideoPlayer().initVideoPlayer("Final.avi");
    app.videoPlayer = player;
    if (player.openVideoWindow(G.mainWindow, G.hInstance)) {
        return;
    }
    appendErrorLog("Out of memory while allocation memory to video display!", 2240);
}

/** WM_LBUTTONUP: to the game screen or the open menu screens (ignored while an info window is open). */
export function onLButtonUpMessage(app: CApp, buttonFlags: number, lParam: number, mouseY: number) {
    if (app.infoWindow !== 0) {
        return;
    }
    if (app.isInGame !== 0) {
        const gameScreen = app.gameScreen;
        if (gameScreen !== 0) {
            gameScreen.onMouseButtonUp(lParam, mouseY, buttonFlags);
        }
        return;
    }
    if (app.scenarioScreen !== 0) {
        app.scenarioScreen.handleMouseUp(lParam, mouseY);
    }
    if (app.preferencesScreen !== 0) {
        app.preferencesScreen.handleMouseUp(lParam, mouseY);
    }
    if (app.newGameScreen !== 0) {
        app.newGameScreen.handleMouseUp(lParam, mouseY);
    }
    if (app.joinGameScreen !== 0) {
        app.joinGameScreen.handleMouseUp(lParam, mouseY);
    }
    if (app.startNetScreen !== 0) {
        app.startNetScreen.handleMouseUp(lParam, mouseY);
    }
}

/** WM_MOUSEMOVE: to the open info window, else to the game screen or the open menu screens. */
export function onMouseMoveMessage(app: CApp, lParam: number, mouseY: number) {
    if (app.infoWindow !== 0) {
        app.infoWindow.handleMouseMove(lParam, mouseY);
        return;
    }
    if (app.isInGame !== 0) {
        const gameScreen = app.gameScreen;
        if (gameScreen !== 0) {
            gameScreen.onMouseMove(lParam, mouseY);
        }
        return;
    }
    if (app.scenarioScreen !== 0) {
        app.scenarioScreen.handleMouseMove(lParam, mouseY);
    }
    if (app.licenceScreen !== 0) {
        app.licenceScreen.handleMouseMove(lParam, mouseY);
    }
    if (app.mainMenu !== 0) {
        app.mainMenu.handleMouseMove(lParam, mouseY);
    }
    if (app.preferencesScreen !== 0) {
        app.preferencesScreen.handleMouseMove(lParam, mouseY);
    }
    if (app.startNetScreen !== 0) {
        app.startNetScreen.handleMouseMove(lParam, mouseY);
    }
    if (app.newGameScreen !== 0) {
        app.newGameScreen.handleMouseMove(lParam, mouseY);
    }
    if (app.joinGameScreen !== 0) {
        app.joinGameScreen.handleMouseMove(lParam, mouseY);
    }
    if (app.gameEndScreen !== 0) {
        app.gameEndScreen.handleMouseMove(lParam, mouseY);
    }
    if (app.creditsScreen !== 0) {
        app.creditsScreen.handleMouseMove(lParam, mouseY);
    }
}

/** MCIWNDM_NOTIFYMODE from the video window: when the new mode (lParam) is MCI_MODE_STOP, opens the main menu. */
export function onVideoNotifyMessage(app: CApp, hwnd: Hwnd, lParam: number) {
    if (lParam !== MCI_MODE_STOP) {
        return;
    }
    deleteVideoPlayer(app);
    startAudio(app);
    app.clearScreen(1, 0, 0);
    openMainMenuWithWelcome(app, hwnd);
}

// Original: sub_4198a0 at 0x4198a0
/** Recomputes frame timing from sampled durations and re-arms window timer 1. */
export function retuneFrameTimer(app: CApp) {
    if (app.syncPhaseSamples < MIN_SYNC_SAMPLES) {
        return;
    }
    const frameCount = app.frameSamples;
    if (frameCount > MIN_FRAME_SAMPLES) {
        const avgMs = (app.frameTimeSum / frameCount) | 0;
        if (avgMs > MIN_FRAME_MS) {
            app.avgFrameMs = avgMs;
        }
    }
    const oldPeriod = app.timerPeriodMs;
    const schedulerTimeSum = app.schedulerTimeSum;
    if (schedulerTimeSum > MIN_SCHEDULER_TIME_SUM) {
        let avgMs = (schedulerTimeSum / app.syncPhaseSamples) | 0;
        if (avgMs > SPREAD_SCHEDULER_MS) {
            let divisor = (((MS_PER_SECOND - ((avgMs + SCHEDULER_MARGIN_MS) | 0)) | 0) / app.avgFrameMs) | 0;
            if (divisor < 1) {
                divisor = 1;
            }
            avgMs = (avgMs / divisor) | 0;
        }
        if (avgMs < MIN_SCHEDULER_STEP_MS) {
            avgMs = MIN_SCHEDULER_STEP_MS;
        }
        app.schedulerStepMs = avgMs;
        const period = (((app.avgFrameMs + avgMs) | 0) + PERIOD_SLACK_MS) | 0;
        app.timerPeriodMs = period;
        if (period < MIN_TIMER_PERIOD_MS) {
            app.timerPeriodMs = MIN_TIMER_PERIOD_MS;
        }
        let ticksPerSec = (TIMER_MS_PER_SECOND / app.timerPeriodMs) | 0;
        if (ticksPerSec < MIN_TICKS_PER_SECOND) {
            ticksPerSec = MIN_TICKS_PER_SECOND;
        }
        app.timerPeriodMs = (TIMER_MS_PER_SECOND / ticksPerSec) | 0;
    }
    if (app.schedulerTimeSum === 0) {
        app.timerPeriodMs = IDLE_TIMER_PERIOD_MS;
    }
    app.schedulerTimeSum = 0;
    app.frameTimeSum = 0;
    app.syncPhaseSamples = 0;
    app.frameSamples = 0;
    if (G.mainWindow === 0) {                   // no window (yet)
        return;
    }
    const newPeriod = app.timerPeriodMs;
    if (newPeriod === oldPeriod) {
        return;
    }
    KillTimer(G.mainWindow, 1);
    SetTimer(G.mainWindow, 1, app.timerPeriodMs, 0);
}
