// The message handlers of CApp.windowProc (one per window message, plus the shared tail blocks of the original
// function) and the frame timer tuning. windowProc itself, the dispatcher, stays in CApp.ts.
// <imports>
import { MCI_MODE_STOP } from "../../host/mm.ts";
import { WM_CLOSE } from "../../host/msgqueue.ts";
import { G } from "../../runtime/globals.ts";
import { byteN, idiv32, int8, setByteN, uge, ugt } from "../../runtime/mem.ts";
import { KillTimer, PostMessageA, SetTimer, Sleep } from "../../runtime/win32.ts";
import { setCdMusicMode } from "../app.ts";
import { CGameEndScreen, CInfoWindow, CMainMenuScreen, CPacket, CStartNetScreen, CVideoPlayer, CVoiceMessageCommand, CWorld, MUSIC_MODE, SCENARIO, prepareStartNetScreen } from "../classes.ts";
import { cString, crtOperatorDelete, ctypeFlags } from "../crt.ts";
import { readTickCount } from "../gameTime.ts";
import { VK_CONTROL, VK_SHIFT, isKeyDown } from "../keyState.ts";
import { MENU_SOUND } from "../soundIds.ts";
import { TEXT_GROUP } from "../textGroups.ts";
import { appendErrorLog } from "../textLog.ts";
import { emptyProcedure } from "../trivial.ts";
import { onWorldLoadNotify, teardownGameSession } from "./gameSession.ts";
import { dispatchListCommPackets } from "./listServer.ts";
import { handleCreditsClick, handleGameEndScreenClick, handleGameScreenClick, handleJoinScreenClick, handleLicenceScreenClick, handleMainMenuClick, handleNewGameScreenClick, handlePreferencesScreenClick, handleScenarioScreenClick, pollStartNetScreen } from "./menuScreens.ts";
import { processCommPackets, tryJoinByAddress } from "./netSession.ts";
import { SOUND_SLOT_COUNT, playSound, shutdownAudio, startAudio } from "./sound.ts";
// </imports>
import type { Hwnd } from "../../host/state.ts";
import type { CApp, CTextWidget } from "../classes.ts";

// Virtual-key codes (winuser.h) the handlers test. TODO(r13): move to keyState.ts with the other VK_* names.
const VK_TAB = 0x09;
const VK_RETURN = 0x0d;
const VK_ESCAPE = 0x1b;
const VK_PRIOR = 0x21;
const VK_F1 = 0x70;
const VK_F8 = 0x77;
const VK_F9 = 0x78;
const VK_F11 = 0x7a;
const VK_F12 = 0x7b;
const VK_SCROLL = 0x91;
// lParam bit 24 of WM_KEYDOWN / WM_CHAR: an extended key (arrows, PageUp, ...). TODO(r13): move to keyState.ts.
const KEY_EXTENDED_FLAG = 0x1000000;
// The ctype bit of control characters (crt.ts ctypeFlags). TODO(r13): use crt.ts CTYPE.CONTROL.
const CTYPE_CONTROL = 0x20;
// The highest sound / music volume level.
const MAX_VOLUME_LEVEL = 0xf;
// retuneFrameTimer: the sample counts it waits for, its clamps, and the 1011 "milliseconds per second" the original
// uses (1011, not 1000) to turn a period into ticks per second and back.
const MIN_SYNC_SAMPLES = 0xf;
const MIN_FRAME_SAMPLES = 0xa;
const MIN_FRAME_MS = 0x32;
const MIN_SCHEDULER_TIME_SUM = 0xa;
const MIN_SCHEDULER_STEP_MS = 0xa;
const MS_PER_SECOND = 0x3e8;
const SCHEDULER_MARGIN_MS = 0x32;
const PERIOD_SLACK_MS = 0xa;
const MIN_TIMER_PERIOD_MS = 0x65;
const IDLE_TIMER_PERIOD_MS = 0x64;
const MIN_TICKS_PER_SECOND = 3;
export const TIMER_MS_PER_SECOND = 0x3f3;

// Shared tail blocks (targets of several jumps in the original, at the address in each comment); each call
// ends the message (it is followed by `return` in the handlers below, by `break dflt` in windowProc).
// 0x41b063: WM_CLOSE to hwnd
function postCloseToHwnd(hwnd: Hwnd) {
    PostMessageA(hwnd, WM_CLOSE, 0, 0);
}

// 0x41be41: WM_CLOSE to the main window
function postCloseToMainWindow() {
    PostMessageA(G.mainWindow, WM_CLOSE, 0, 0);
}

// 0x41bb74: CD music level from the config, then Welcome.wav
function applyMusicVolumeAndWelcome(app: CApp) {
    const r = app.config.getMusicVolume();
    G.cdAudio.setMusicLevel(r);
    playSound(app, MENU_SOUND.WELCOME, 0);
}

// 0x41b174: tail of the WM_TIMER handler
function finishTimerTick(app: CApp) {
    const infoWin = app.infoWindow;
    if (infoWin) {
        infoWin.drawInfoWindow();
    }
    app.flipPrimarySurface();
    retuneFrameTimer(app);
}

// 0x41b349: apply musicVolume
function applyMusicVolume(app: CApp) {
    G.cdAudio.setMusicLevel(app.musicVolume);
}

// 0x41bcaf: apply soundVolume to every sound slot
function applySoundVolume(app: CApp) {
    let i = 0;
    for (;;) {
        app.soundSlots[i].setVolumeLevel(app.soundVolume);
        i = i + 1;
        if (uge(i, SOUND_SLOT_COUNT)) {
            break;
        }
    }
}

// Opens a new main menu (WM_KEYDOWN while the video plays, and MCIWNDM_NOTIFYMODE), then
// applyMusicVolumeAndWelcome; on failure posts WM_CLOSE first.
function openMainMenu(app: CApp, hwnd: Hwnd) {
    const menu = new CMainMenuScreen().initMainMenu();
    app.mainMenu = menu;
    if (menu && menu.openScreen() !== 0) {
        applyMusicVolumeAndWelcome(app);
        return;
    }
    PostMessageA(hwnd, WM_CLOSE, 0, 0);
    applyMusicVolumeAndWelcome(app);
}

// Opens a new start-net screen; on failure posts WM_CLOSE to the main window.
function openStartNetScreen(app: CApp) {
    const screen = new CStartNetScreen().initStartNetScreen();
    app.startNetScreen = screen;
    if (screen && prepareStartNetScreen(screen) !== 0) {
        return;
    }
    postCloseToMainWindow();
}

/** WM_TIMER, one frame: scheduler tick, network packets, then the game frame or the menu screens, the info window and the flip. */
export function onTimerMessage(app: CApp, hwnd: Hwnd) {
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
    if (netScreen) {
        netScreen.resendPendingMessages();
        (app.startNetScreen as CStartNetScreen).updateGameConnection();
    }
    if (app.isActive === 0) {
        retuneFrameTimer(app);
        return;
    }
    if (app.isInGame !== 0) {
        if (app.hasGameStarted === 0) {
            const world = app.world;
            if (world) {
                if (int8(world.getSyncPhase()) > 0) {
                    app.hasGameStarted = 1;
                }
            }
        }
        if (app.gameScreen === 0) {
            finishTimerTick(app);
            return;
        }
        if (app.hasGameStarted !== 0 && (app.world as CWorld).isGameRunning() === 0 && app.infoWindow === 0) {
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
            if (endScreen && endScreen.openScreen() !== 0) {
                finishTimerTick(app);
                return;
            }
            postCloseToHwnd(hwnd);
            return;
        }
        const frameStart = readTickCount();
        app.gameScreen.runFrame(phaseChanged);
        elapsed = (readTickCount() - frameStart) | 0;
        if (elapsed > 0) {
            app.frameTimeSum = (app.frameTimeSum + elapsed) | 0;
            app.frameSamples = (app.frameSamples + 1) | 0;
        }
        finishTimerTick(app);
        return;
    }
    // no game running; tick the menu screens
    if (app.scenarioScreen) {
        app.scenarioScreen.drawScenarioScreen();
    }
    if (app.licenceScreen) {
        app.licenceScreen.drawLicenceScreen();
    }
    if (app.mainMenu) {
        app.mainMenu.drawScreen();
    }
    if (app.creditsScreen) {
        app.creditsScreen.drawScreen();
    }
    if (app.preferencesScreen) {
        app.preferencesScreen.drawScreen();
    }
    if (app.newGameScreen) {
        app.newGameScreen.drawScreen();
    }
    if (app.joinGameScreen) {
        app.joinGameScreen.drawFrame();
    }
    if (app.videoPlayer) {
        emptyProcedure();
    }
    if (app.startNetScreen !== 0) {
        pollStartNetScreen(app);
    }
    if (app.gameEndScreen) {
        app.gameEndScreen.drawScreen();
    }
    finishTimerTick(app);
}

/** WM_CHAR / WM_DEADCHAR (keyCode already translated): to the focused text widget, or Tab selects the next object. */
export function onCharMessage(app: CApp, keyCode: number, lParam: number) {
    const focused = app.focusedWidget;
    if (focused && focused.getWidgetKind() === 0 && (ctypeFlags(keyCode) & CTYPE_CONTROL) === 0) {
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

/** WM_KEYDOWN: skips the intro video, Enter / Esc, navigation keys, F1..F12 and Scroll Lock; other keys go to the game screen. */
export function onKeyDownMessage(app: CApp, hwnd: Hwnd, keyCode: number, lParam: number) {
    if (app.videoPlayer !== 0) {
        const player = app.videoPlayer;
        if (player) {
            player.destroyVideoWindow();
            crtOperatorDelete(app.videoPlayer);
        }
        app.videoPlayer = 0;
        app.clearScreen(1, 0, 0);
        startAudio(app);
        openMainMenu(app, hwnd);
        return;
    }
    if (keyCode === VK_RETURN) {
        if (app.gameScreen) {
            app.gameScreen.toggleChatEntry(0);
        }
        if (app.startNetScreen) {
            app.startNetScreen.sendChatInput();
        }
        if (app.gameEndScreen) {
            app.gameEndScreen.submitChatText(0);
        }
    }
    const focused = app.focusedWidget;
    if (focused && focused.getWidgetKind() === 0 &&
        ((ctypeFlags(keyCode) & CTYPE_CONTROL) !== 0 || (lParam & KEY_EXTENDED_FLAG) !== 0)) {
        const keyHandled = (app.focusedWidget as CTextWidget).handleKey(keyCode, lParam);
        if (keyHandled !== 0) {
            return;
        }
    }
    if ((lParam & KEY_EXTENDED_FLAG) !== 0) {
        onNavigationKey(app, keyCode);
        return;
    }
    if (keyCode === VK_ESCAPE) {
        if (app.mainMenu !== 0) {
            PostMessageA(hwnd, WM_CLOSE, 0, 0);
        }
        if (app.gameScreen) {
            app.gameScreen.toggleChatEntry(1);
        }
        if (app.gameEndScreen) {
            app.gameEndScreen.submitChatText(1);
        }
        if (app.newGameScreen) {
            app.newGameScreen.clearFocusedTextInput();
        }
        if (app.joinGameScreen) {
            app.joinGameScreen.clearFocusedChatInput();
        }
        if (app.startNetScreen) {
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
            if (gameScreen) {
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
        if (gameScreen) {
            gameScreen.openPrivateChatEntry(keyCode === VK_F9 ? 9 : (keyCode === VK_F11 ? 0xb : 0xc));
        }
        return;
    }
    if (keyCode === VK_SCROLL) {
        // toggles only the low byte of the field
        app.isCharTranslationOn = setByteN(app.isCharTranslationOn, 0, byteN(app.isCharTranslationOn, 0) ^ 1);
        return;
    }
    // other keys
    const gameScreen = app.gameScreen;
    if (gameScreen) {
        gameScreen.onKeyDown(keyCode, lParam);
    }
}

// scrollViewHalfPage direction (0 up, 1 right, 2 down, 3 left) for VK_LEFT, VK_UP, VK_RIGHT, VK_DOWN.
const ARROW_SCROLL_DIRECTIONS = [3, 0, 1, 2];

/** Extended keys: the arrow keys scroll the map; PageUp / PageDown / End / Home set the sound / music volume with
 *  Ctrl / Shift, else the map view size. */
function onNavigationKey(app: CApp, keyCode: number) {
    // index into VK_PRIOR, VK_NEXT, VK_END, VK_HOME, VK_LEFT, VK_UP, VK_RIGHT, VK_DOWN
    const navKey = (keyCode - VK_PRIOR) | 0;
    if (ugt(navKey, 7)) {
        return;
    }
    if (navKey >= 4) {                      // VK_LEFT, VK_UP, VK_RIGHT, VK_DOWN
        const gameScreen = app.gameScreen;
        if (gameScreen) {
            gameScreen.scrollViewHalfPage(ARROW_SCROLL_DIRECTIONS[navKey - 4]);
        }
        return;
    }
    // entries 0..3: VK_PRIOR, VK_NEXT, VK_END, VK_HOME
    if (isKeyDown(VK_CONTROL)) {
        if (!ugt(navKey, 3)) {
            switch (navKey) {
                case 0:
                    app.soundVolume = (app.soundVolume + 1) | 0;
                    if (app.soundVolume > MAX_VOLUME_LEVEL) {
                        app.soundVolume = MAX_VOLUME_LEVEL;
                    }
                    break;
                case 1:
                    app.soundVolume = (app.soundVolume - 1) | 0;
                    if (app.soundVolume < 0) {
                        app.soundVolume = 0;
                    }
                    break;
                case 2:
                    app.soundVolume = 0;
                    break;
                case 3:
                    app.soundVolume = MAX_VOLUME_LEVEL;
                    break;
            }
        }
        applySoundVolume(app);
        return;
    }
    if (isKeyDown(VK_SHIFT)) {
        if (!ugt(navKey, 3)) {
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
        }
        applyMusicVolume(app);
        return;
    }
    const screen = app.gameScreen;
    if (screen) {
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
    let handled = 0;                            // set once a screen has taken the click
    const player = app.videoPlayer;
    if (player) {
        player.destroyVideoWindow();
        crtOperatorDelete(app.videoPlayer);
        app.videoPlayer = 0;
        startAudio(app);
        handled = 1;
        app.clearScreen(1, 0, 0);
        const menuScreen = new CMainMenuScreen().initMainMenu();
        app.mainMenu = menuScreen;
        if (!(menuScreen && menuScreen.openScreen() !== 0)) {
            PostMessageA(hwnd, WM_CLOSE, 0, 0);
        }
        const r = app.config.getMusicVolume();
        G.cdAudio.setMusicLevel(r);
        playSound(app, MENU_SOUND.WELCOME, 0);
    }
    // offer the click to the open screen; handled is already 1 after the movie branch above
    if (app.licenceScreen !== 0) {               // no handled test
        handled = 1;
        handleLicenceScreenClick(app, hwnd, lParam, mouseY);
    }
    if (app.scenarioScreen !== 0 && handled === 0) {
        handled = 1;
        handleScenarioScreenClick(app, hwnd, lParam, mouseY);
    }
    if (app.mainMenu !== 0 && handled === 0) {
        handled = 1;
        handleMainMenuClick(app, hwnd, lParam, mouseY);
    }
    if (app.creditsScreen !== 0 && handled === 0) {
        handled = 1;
        handleCreditsClick(app, hwnd, lParam, mouseY);
    }
    if (app.preferencesScreen !== 0 && handled === 0) {
        handled = 1;
        handlePreferencesScreenClick(app, hwnd, lParam, mouseY);
    }
    if (app.newGameScreen !== 0 && handled === 0) {
        handled = 1;
        handleNewGameScreenClick(app, hwnd, lParam, mouseY);
    }
    if (app.joinGameScreen !== 0 && handled === 0) {
        handled = 1;
        handleJoinScreenClick(app, hwnd, lParam, mouseY);
    }
    const netScreen = app.startNetScreen;
    if (netScreen && handled === 0) {
        handled = 1;
        netScreen.handleMouseDown(lParam, mouseY);
    }
    if (app.gameEndScreen !== 0 && handled === 0) {
        handleGameEndScreenClick(app, hwnd, lParam, mouseY);
    }
}

/** A click while an info window is open: when the window closes, acts on infoWindowMode (INFO_WINDOW_MODE). */
function onInfoWindowClick(app: CApp, hwnd: Hwnd, lParam: number, mouseY: number) {
    let clickResult = (app.infoWindow as CInfoWindow).handleClick(lParam, mouseY);
    if (clickResult === 0) {
        return;
    }
    const oldWindow = app.infoWindow;
    if (oldWindow) {
        oldWindow.releaseSurface();
        crtOperatorDelete(app.infoWindow);
    }
    app.infoWindow = 0;
    const modeIndex = (app.infoWindowMode - 1) | 0;
    if (ugt(modeIndex, 0xb)) {
        return;
    }
    // dispatch on infoWindowMode 1..12 (case = mode - 1)
    switch (modeIndex) {
        case 0: {                                   // INFO_WINDOW_MODE.START_NET_TO_MAIN_MENU
            app.clearScreen(1, 0, 0);
            const netScreen = app.startNetScreen;
            if (netScreen) {
                netScreen.destroyStartNetScreen();
                crtOperatorDelete(app.startNetScreen);
            }
            app.startNetScreen = 0;
            const menu = new CMainMenuScreen().initMainMenu();
            app.mainMenu = menu;
            if (menu && menu.openScreen() !== 0) {
                return;
            }
            postCloseToHwnd(hwnd);
            return;
        }
        case 1:                                     // INFO_WINDOW_MODE.BACK_TO_GAME_LIST
            if (teardownGameSession(app, 0) !== 0) {
                postCloseToHwnd(hwnd);
                return;
            }
            setCdMusicMode(MUSIC_MODE.MENU, 1);
            openStartNetScreen(app);
            return;
        case 2:                                     // INFO_WINDOW_MODE.JOIN_FAILED
            if (teardownGameSession(app, 0) !== 0) {
                postCloseToMainWindow();
                return;
            }
            app.isJoinPending = 0;
            app.joinViaServer = 0;
            openStartNetScreen(app);
            return;
        case 3:                                     // INFO_WINDOW_MODE.QUIT
            postCloseToMainWindow();
            return;
        case 4: {                                   // INFO_WINDOW_MODE.LEAVE_GAME
            if (clickResult !== 1) {
                return;
            }
            if (app.gameComm !== 0) {
                const packet = new CPacket().initPacket();
                if (packet) {
                    const str = G.stringTable.getString(TEXT_GROUP.APP, 2);   // "I left game!"
                    const playerName = app.config.getPlayerName();
                    packet.writeNoticeMessage(playerName, str, 0);
                    const sent = app.gameComm.sendPacket(packet);
                    if (sent === 0 && packet) {
                        packet.destroy(1);
                    }
                    Sleep(0x3e8);
                }
            }
            teardownGameSession(app, 0);
            const menu = new CMainMenuScreen().initMainMenu();
            app.mainMenu = menu;
            if (menu && menu.openScreen() !== 0) {
                return;
            }
            postCloseToHwnd(hwnd);
            return;
        }
        case 5: {                                   // INFO_WINDOW_MODE.GAME_OVER
            const startingMoney = (app.world as CWorld).getStartingMoney();
            teardownGameSession(app, 1);
            const newEndScreen = new CGameEndScreen().initGameEndScreen(startingMoney);
            app.gameEndScreen = newEndScreen;
            if (newEndScreen && newEndScreen.openScreen() !== 0) {
                return;
            }
            postCloseToHwnd(hwnd);
            return;
        }
        case 6: {                                   // INFO_WINDOW_MODE.BACK_TO_MAIN_MENU
            if (teardownGameSession(app, 0) !== 0) {
                postCloseToHwnd(hwnd);
                return;
            }
            const netScreen = app.startNetScreen;
            if (netScreen) {
                netScreen.destroyStartNetScreen();
                crtOperatorDelete(app.startNetScreen);
                app.startNetScreen = 0;
                const listComm = app.listCommunication;
                if (listComm) {
                    listComm.stop();
                    const stoppedComm = app.listCommunication;
                    if (stoppedComm) {
                        stoppedComm.destroyListCommunication();
                        crtOperatorDelete(app.listCommunication);
                    }
                    app.listCommunication = 0;
                }
            }
            const menu = new CMainMenuScreen().initMainMenu();
            app.mainMenu = menu;
            if (menu && menu.openScreen() !== 0) {
                return;
            }
            postCloseToHwnd(hwnd);
            return;
        }
        case 7: {                                   // INFO_WINDOW_MODE.RESTART_EPISODE
            if (clickResult !== 1) {
                return;
            }
            if (teardownGameSession(app, 0) !== 0) {
                postCloseToHwnd(hwnd);
                return;
            }
            const str = G.stringTable.getString(TEXT_GROUP.APP, 0x43);   // "Initializing single player game. Please, wait!"
            app.clearScreen(1, str, 0);
            const world = new CWorld().initWorldC(1, 0, 0);
            app.world = world;
            if (!world) {
                // "Game world creation failed!"
                appendErrorLog("Game world creation failed!", 1);
                PostMessageA(hwnd, WM_CLOSE, 0, 0);
                return;
            }
            world.setNotifyCallback(onWorldLoadNotify, app);
            app.isHost = 1;
            app.playerList.clearItems();
            if (G.selectedScenario === SCENARIO.WITH_MAP_PATH) {
                // G.selectedMapPath is the map path
                clickResult = (app.world as CWorld).loadEpisode(G.selectedScenario, G.selectedMapPath);
            } else {
                clickResult = (app.world as CWorld).loadEpisode(G.selectedScenario, 0);
            }
            if (clickResult === 0) {
                // "Episode initialization failed!"
                appendErrorLog("Episode initialization failed!", 0x8b0);
                PostMessageA(hwnd, WM_CLOSE, 0, 0);
                return;
            }
            app.clearScreen(0, 0, 0);
            return;
        }
        case 8:
        case 9:
        case 10:
            return;
        case 11: {                                  // INFO_WINDOW_MODE.FINAL_VIDEO
            (app.world as CWorld).getStartingMoney();
            teardownGameSession(app, 1);
            shutdownAudio(app);
            Sleep(0x3e8);
            const player = new CVideoPlayer().initVideoPlayer("Final.avi");
            app.videoPlayer = player;
            if (player) {
                if (player.openVideoWindow(G.mainWindow, G.hInstance) !== 0) {
                    return;
                }
            }
            // "Out of memory while allocation memory to video display!"
            appendErrorLog("Out of memory while allocation memory to video display!", 0x8c0);
            return;
        }
    }
}

/** WM_LBUTTONUP: to the game screen or the open menu screens (ignored while an info window is open). */
export function onLButtonUpMessage(app: CApp, keyCode: number, lParam: number, mouseY: number) {
    if (app.infoWindow !== 0) {
        return;
    }
    if (app.isInGame !== 0) {
        const gameScreen = app.gameScreen;
        if (gameScreen) {
            gameScreen.onMouseButtonUp(lParam, mouseY, keyCode);
        }
        return;
    }
    if (app.scenarioScreen) {
        app.scenarioScreen.handleMouseRelease(lParam, mouseY);
    }
    if (app.preferencesScreen) {
        app.preferencesScreen.handleMouseUp(lParam, mouseY);
    }
    if (app.newGameScreen) {
        app.newGameScreen.handleMouseUp(lParam, mouseY);
    }
    if (app.joinGameScreen) {
        app.joinGameScreen.handleMouseUp(lParam, mouseY);
    }
    if (app.startNetScreen) {
        app.startNetScreen.handleMouseUp(lParam, mouseY);
    }
}

/** WM_MOUSEMOVE: to the open info window, else to the game screen or the open menu screens. */
export function onMouseMoveMessage(app: CApp, lParam: number, mouseY: number) {
    if (app.infoWindow !== 0) {
        app.infoWindow.updateHoveredButton(lParam, mouseY);
        return;
    }
    if (app.isInGame !== 0) {
        const gameScreen = app.gameScreen;
        if (gameScreen) {
            gameScreen.onMouseMove(lParam, mouseY);
        }
        return;
    }
    if (app.scenarioScreen) {
        app.scenarioScreen.updateHoveredButton(lParam, mouseY);
    }
    if (app.licenceScreen) {
        app.licenceScreen.handleMouseMove(lParam, mouseY);
    }
    if (app.mainMenu) {
        app.mainMenu.handleMouseMove(lParam, mouseY);
    }
    if (app.preferencesScreen) {
        app.preferencesScreen.handleMouseMove(lParam, mouseY);
    }
    if (app.startNetScreen) {
        app.startNetScreen.handleMouseMove(lParam, mouseY);
    }
    if (app.newGameScreen) {
        app.newGameScreen.handleMouseMove(lParam, mouseY);
    }
    if (app.joinGameScreen) {
        app.joinGameScreen.handleMouseMove(lParam, mouseY);
    }
    if (app.gameEndScreen) {
        app.gameEndScreen.handleMouseMove(lParam, mouseY);
    }
    if (app.creditsScreen) {
        app.creditsScreen.handleMouseMove(lParam, mouseY);
    }
}

/** MCIWNDM_NOTIFYMODE from the video window: when the new mode (lParam) is MCI_MODE_STOP, opens the main menu. */
export function onVideoNotifyMessage(app: CApp, hwnd: Hwnd, lParam: number) {
    if (lParam !== MCI_MODE_STOP) {
        return;
    }
    const player = app.videoPlayer;
    if (player) {
        player.destroyVideoWindow();
        crtOperatorDelete(app.videoPlayer);
    }
    app.videoPlayer = 0;
    startAudio(app);
    app.clearScreen(1, 0, 0);
    openMainMenu(app, hwnd);
}

// Original: sub_4198a0 at 0x4198a0
/** Recomputes frame timing from sampled durations and re-arms window timer 1. */
export function retuneFrameTimer(app: CApp) {
    if (app.syncPhaseSamples < MIN_SYNC_SAMPLES) {
        return; // the original returns no value here
    }
    const frameCount = app.frameSamples;
    if (frameCount > MIN_FRAME_SAMPLES) {
        const avgMs = idiv32(app.frameTimeSum, frameCount, 0x4198d0);
        if (avgMs > MIN_FRAME_MS) {
            app.avgFrameMs = avgMs;
        }
    }
    const oldPeriod = app.timerPeriodMs;
    const schedulerTimeSum = app.schedulerTimeSum;
    if (schedulerTimeSum > MIN_SCHEDULER_TIME_SUM) {
        let avgMs = idiv32(schedulerTimeSum, app.syncPhaseSamples, 0x4198f8);
        if (avgMs > 0xf) {
            let divisor = idiv32((MS_PER_SECOND - ((avgMs + SCHEDULER_MARGIN_MS) | 0)) | 0, app.avgFrameMs, 0x419910);
            if (divisor < 1) {
                divisor = 1;
            }
            avgMs = idiv32(avgMs, divisor, 0x419928);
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
        let ticksPerSec = idiv32(TIMER_MS_PER_SECOND, app.timerPeriodMs, 0x419963);
        if (ticksPerSec < MIN_TICKS_PER_SECOND) {
            ticksPerSec = MIN_TICKS_PER_SECOND;
        }
        app.timerPeriodMs = idiv32(TIMER_MS_PER_SECOND, ticksPerSec, 0x41997c);
    }
    if (app.schedulerTimeSum === 0) {
        app.timerPeriodMs = IDLE_TIMER_PERIOD_MS;
    }
    app.schedulerTimeSum = 0;
    app.frameTimeSum = 0;
    app.syncPhaseSamples = 0;
    app.frameSamples = 0;
    if (G.mainWindow === 0) {                   // no window (yet)
        return 0;
    }
    const newPeriod = app.timerPeriodMs;
    if (newPeriod === oldPeriod) {
        return newPeriod;
    }
    KillTimer(G.mainWindow, 1);
    return SetTimer(G.mainWindow, 1, app.timerPeriodMs, 0);
}
