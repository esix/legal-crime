// Menu screen navigation: the click handlers of the open screen (each one opens the next screen and deletes
// the old one) and the polling of the start-net screen. handleGameScreenClick is the game screen's entry in the same
// click dispatch (onLButtonDownMessage in windowMessages.ts); it forwards to CGameScreen.onLeftButtonDown.
// <imports>
import { G } from "../../runtime/globals.ts";
import { NETWORK_SUPPORTED, Sleep } from "../../runtime/win32.ts";
import {
    CCListCommunication, CCreditsScreen, CGameEndScreen, CGameScreen, CInfoWindow, CJoinGameScreen, CLicenceScreen,
    CMainMenuScreen, CNewGameScreen, CPacket, CPreferencesScreen, CScenarioScreen, CStartNetScreen, CWorld,
    INFO_WINDOW_MODE, SCENARIO, prepareStartNetScreen
} from "../classes.ts";
import { crtOperatorDelete, format } from "../crt.ts";
import { TextFile } from "../gameFiles.ts";
import { INFO_BUTTONS } from "../ids.ts";
import { NET_PORT } from "../sockets.ts";
import { MENU_SOUND } from "../soundIds.ts";
import { TEXT_GROUP } from "../textGroups.ts";
import { appendErrorLog } from "../textLog.ts";
import { onWorldLoadNotifyPtr, postCloseToHwnd, postCloseToMainWindow, teardownGameSession } from "./gameSession.ts";
import { createNetworkGameWorld, startNetSession } from "./netSession.ts";
import { playSound, setSoundVolume } from "./sound.ts";
// </imports>
import type { Hwnd } from "../../host/state.ts";
import type { CApp } from "../classes.ts";

// sendPacket only queues the end-of-game NOTICE: this wait is all the time the comm's thread has to send it before
// stop() and destroy.
const LEAVE_NOTICE_FLUSH_MS = 500;
// The original's __LINE__ that the scenario screen's start button logs to lc.err with a failed episode start
// (startSinglePlayerEpisode's logLine; the game menu's restart passes windowMessages.ts RESTART_EPISODE_LOG_LINE).
const SCENARIO_START_LOG_LINE = 3599;

/** CMainMenuScreen.handleMouseDown: the button clicked (0 = none). */
export const MAIN_MENU_BUTTON = {
    /** The scenario screen. */
    SINGLE_PLAYER: 1,
    /** The licence screen (no LCData.bin yet) or the start-net screen. */
    MULTIPLAYER: 2,
    PREFERENCES: 3,
    CREDITS: 4,
    /** Closes the list-server connection and the CD audio, then the main window. */
    EXIT: 5,
} as const;

/** CScenarioScreen.handleMouseDown: 0 = nothing to do. */
export const SCENARIO_SCREEN_RESULT = {
    /** Start the selected episode. */
    START: 1,
    /** Back to the main menu. */
    BACK: 2,
} as const;

/** CNewGameScreen.handleMouseDown: 0 = nothing to do. */
export const NEW_GAME_RESULT = {
    /** Never returned: the kick button returns 0. */
    KICK: 1,
    /** Create the network game world. */
    START: 2,
    /** Back to the start-net screen. */
    CANCEL: 3,
} as const;

/** CStartNetScreen.updateAndDraw: 0 = keep polling. */
export const START_NET_RESULT = {
    /** Join the chosen game. */
    JOIN: 1,
    /** Host a new game. */
    HOST: 2,
    /** Back to the main menu (also when the screen's surfaces are missing). */
    MAIN_MENU: 3,
} as const;

// The result of the mouse-down handlers of the screens with a single exit button (credits, preferences, join game, game
// end): 1 = that button was pressed, else 0.
const EXIT_PRESSED = 1;
// CGameScreen.onLeftButtonDown's result when the confirmation window of the game menu's restart or quit item could not
// be opened, else 0. Choosing quit returns 0: the session ends later, through INFO_WINDOW_MODE.LEAVE_GAME.
const INFO_WINDOW_FAILED = 1;

/**
 * Opens a new main menu; when it cannot be opened, posts WM_CLOSE to hwnd.
 *
 * Returns true when it opened.
 */
export function openMainMenuOrClose(app: CApp, hwnd: Hwnd): boolean {
    const menu = new CMainMenuScreen().initMainMenu();
    app.mainMenu = menu;
    if (menu.openScreen()) {
        return true;
    }
    postCloseToHwnd(hwnd);
    return false;
}

/**
 * Stops and deletes the list-server communication object, if there is one.
 *
 * (The original re-reads the field after stop().)
 */
export function deleteListCommunication(app: CApp) {
    if (app.listCommunication !== 0) {
        app.listCommunication.stop();
        if (app.listCommunication) {
            app.listCommunication.destroyListCommunication();
            crtOperatorDelete(app.listCommunication);
        }
        app.listCommunication = 0;
    }
}

/**
 * Shows the start-net screen's "server unreachable" message box ("Error!" / "Game list server doesn't answer!" /
 * "Press OK to return to main menu!"); its OK opens the main menu (INFO_WINDOW_MODE.START_NET_TO_MAIN_MENU).
 *
 * Helper (not an original function): the box is built as CStartNetScreen.checkServerReachable builds it.
 */
function showNoListServerWindow(app: CApp, hwnd: Hwnd) {
    const infoWindow = new CInfoWindow().initInfoWindow(G.stringTable.getString(TEXT_GROUP.START_NET, 0xf),
        INFO_BUTTONS.OK);
    if (!infoWindow.openWindow()) {
        infoWindow.destroyInfoWindow();
        crtOperatorDelete(infoWindow);
        openMainMenuOrClose(app, hwnd);
        return;
    }
    infoWindow.setBodyLine(0, G.stringTable.getString(TEXT_GROUP.START_NET, 0x10));
    infoWindow.setBodyLine(2, G.stringTable.getString(TEXT_GROUP.START_NET, 0x11));
    app.replaceInfoWindow(infoWindow, INFO_WINDOW_MODE.START_NET_TO_MAIN_MENU);
}

/**
 * Starts the list-server communication (unless it runs already), then replaces the current screen by the start-net
 * screen: creates it, clears the screen, lets closeOldScreen delete the old one and prepares the new one.
 *
 * On any failure posts WM_CLOSE to hwnd.
 *
 * Divergence: when the host cannot run the network code (NETWORK_SUPPORTED, runtime/win32.ts), it closes the current
 * screen and shows the "Game list server doesn't answer!" box, whose OK opens the main menu; otherwise the first
 * unported call would stop the game with a frozen screen.
 *
 * Split from: handleLicenceScreenClick (sub_41d170), handleMainMenuClick (sub_41a7d6) and handleGameEndScreenClick
 * (sub_41abb0), which each have a copy inline: after the licence screen, the main menu's multiplayer button and a
 * network game's end screen.
 */
function openStartNetWithListServer(app: CApp, hwnd: Hwnd, closeOldScreen: () => void) {
    if (!NETWORK_SUPPORTED) {
        closeOldScreen();
        app.clearScreen(1, 0, 0);
        showNoListServerWindow(app, hwnd);
        return;
    }
    if (app.listCommunication === 0) {
        const listComm = new CCListCommunication().initListCommunication(NET_PORT.DISCOVERY_SERVER);
        app.listCommunication = listComm;
        if (listComm.start() !== 0) {
            postCloseToHwnd(hwnd);
            return;
        }
    }
    app.startNetScreen = new CStartNetScreen().initStartNetScreen();
    app.clearScreen(1, 0, 0);
    closeOldScreen();
    if (prepareStartNetScreen(app.startNetScreen as CStartNetScreen)) {
        return;
    }
    postCloseToHwnd(hwnd);
}

/**
 * Creates the world of a single-player episode (G.selectedScenario) and starts loading it; on failure logs the
 * error (logLine is the original's __LINE__) and posts WM_CLOSE to hwnd.
 *
 * Split from: handleScenarioScreenClick (sub_41e590) and CApp.windowProc (sub_41adb0), by way of onInfoWindowClick,
 * which each have a copy: the scenario screen's start button and the game menu's restart item.
 */
export function startSinglePlayerEpisode(app: CApp, hwnd: Hwnd, logLine: number) {
    const str = G.stringTable.getString(TEXT_GROUP.APP, 0x43);   // "Initializing single player game. Please, wait!"
    app.clearScreen(1, str, 0);
    const world = new CWorld().initSinglePlayerWorld(1, 0, 0);
    app.world = world;
    world.setNotifyCallback(onWorldLoadNotifyPtr, app);
    app.isHost = 1;
    app.playerList.clearItems();
    let loaded;
    if (G.selectedScenario === SCENARIO.WITH_MAP_PATH) {
        // G.selectedMapPath is the map path
        loaded = (app.world as CWorld).loadEpisode(G.selectedScenario, G.selectedMapPath);
    } else {
        loaded = (app.world as CWorld).loadEpisode(G.selectedScenario, 0);
    }
    if (!loaded) {
        appendErrorLog("Episode initialization failed!", logLine);
        postCloseToHwnd(hwnd);
        return;
    }
    app.clearScreen(0, 0, 0);
}

// The click handlers below and pollStartNetScreen return nothing: their caller (windowMessages.ts) ignores the
// result.

// Original: sub_41d170 at 0x41d170
/** Forwards a click to the licence screen; on accept (a result above 0) opens the start-net screen. */
export function handleLicenceScreenClick(app: CApp, hwnd: Hwnd, x: number, y: number) {
    if ((app.licenceScreen as CLicenceScreen).handleMouseDown(x, y) <= 0) {
        return;
    }
    openStartNetWithListServer(app, hwnd, () => {
        const licence = app.licenceScreen;
        if (licence !== 0) {
            licence.destroyLicenceScreen();
            crtOperatorDelete(app.licenceScreen);
        }
        app.licenceScreen = 0;
    });
}

// Original: sub_41e590 at 0x41e590
/** Forwards a click to the scenario screen; loads the chosen episode or returns to the menu. */
export function handleScenarioScreenClick(app: CApp, hwnd: Hwnd, x: number, y: number) {
    const res = (app.scenarioScreen as CScenarioScreen).handleMouseDown(x, y);
    if (res === SCENARIO_SCREEN_RESULT.START) {
        G.selectedScenario = (app.scenarioScreen as CScenarioScreen).getSelectedScenario();
        const name = (app.scenarioScreen as CScenarioScreen).getSelectedMapText(0);
        G.selectedMapPath = format("Maps\\%s.map", name);
        const screen = app.scenarioScreen;
        if (screen !== 0) {
            screen.destroyScenarioScreen();
            crtOperatorDelete(app.scenarioScreen);
        }
        app.scenarioScreen = 0;
        startSinglePlayerEpisode(app, hwnd, SCENARIO_START_LOG_LINE);
        return;
    }
    if (res === SCENARIO_SCREEN_RESULT.BACK) {
        app.clearScreen(1, 0, 0);
        const screen = app.scenarioScreen;
        if (screen !== 0) {
            screen.destroyScenarioScreen();
            crtOperatorDelete(app.scenarioScreen);
        }
        app.scenarioScreen = 0;
        openMainMenuOrClose(app, hwnd);
    }
}

/** Deletes the main menu screen. */
function closeMainMenu(app: CApp) {
    if (app.mainMenu !== 0) {
        app.mainMenu.destroyMainMenuScreen();
        crtOperatorDelete(app.mainMenu);
    }
    app.mainMenu = 0;
}

// Original: sub_41a7d6 at 0x41a7d6
/** Forwards a click to the main menu and opens the chosen screen (licence, net, prefs...). */
export function handleMainMenuClick(app: CApp, hwnd: Hwnd, x: number, y: number) {
    const button = (app.mainMenu as CMainMenuScreen).handleMouseDown(x, y);
    // (handleMouseDown returns 0..5; the original tests button - 1 > 4 unsigned, then switches on button - 1.)
    switch (button) {
        case MAIN_MENU_BUTTON.MULTIPLAYER: {
            const licenceFile = TextFile.open("LCData.bin");
            if (licenceFile === null) {
                app.licenceScreen = new CLicenceScreen().initLicenceScreen();
                app.clearScreen(1, 0, 0);
                closeMainMenu(app);
                const screen = app.licenceScreen;
                if (!screen) {
                    appendErrorLog("Out of memory while allocation memory to licence input!", 1398);
                    return;
                }
                if (screen.openScreen()) {
                    return;
                }
                appendErrorLog("Licence input initialization failed!", 1403);
                return;
            }
            licenceFile.close();
            openStartNetWithListServer(app, hwnd, () => closeMainMenu(app));
            return;
        }
        case MAIN_MENU_BUTTON.SINGLE_PLAYER: {
            closeMainMenu(app);
            app.clearScreen(1, 0, 0);
            const screen = new CScenarioScreen().initScenarioScreen();
            app.scenarioScreen = screen;
            if (screen.openScreen()) {
                return;
            }
            break;
        }
        case MAIN_MENU_BUTTON.PREFERENCES: {
            app.clearScreen(1, 0, 0);
            closeMainMenu(app);
            const screen = new CPreferencesScreen().initPreferencesScreen();
            app.preferencesScreen = screen;
            if (screen.openScreen()) {
                return;
            }
            break;
        }
        case MAIN_MENU_BUTTON.CREDITS: {
            app.clearScreen(1, 0, 0);
            closeMainMenu(app);
            const screen = new CCreditsScreen().initCreditsScreen();
            app.creditsScreen = screen;
            if (screen.openScreen()) {
                return;
            }
            break;
        }
        case MAIN_MENU_BUTTON.EXIT:
            deleteListCommunication(app);
            G.cdAudio.stop();
            break;
        default:
            return;
    }
    postCloseToHwnd(hwnd);
}

// Original: sub_4199f0 at 0x4199f0
/**
 * Forwards a click to the credits screen; on exit returns to the main menu.
 *
 * x and y are read as 16-bit values by the credits screen.
 */
export function handleCreditsClick(app: CApp, hwnd: Hwnd, x: number, y: number) {
    // No null test of creditsScreen before the call.
    if ((app.creditsScreen as CCreditsScreen).handleMouseDown(x, y) !== EXIT_PRESSED) {
        return;
    }
    app.clearScreen(1, 0, 0);
    const credits = app.creditsScreen;
    if (credits !== 0) {
        credits.destroyCreditsScreen();
        crtOperatorDelete(app.creditsScreen);
    }
    app.creditsScreen = 0;
    openMainMenuOrClose(app, hwnd);
}

// Original: sub_41e790 at 0x41e790
/** Forwards a click to preferences; on exit applies volumes and returns to the main menu. */
export function handlePreferencesScreenClick(app: CApp, hwnd: Hwnd, x: number, y: number) {
    if ((app.preferencesScreen as CPreferencesScreen).handleMouseDown(x, y) !== EXIT_PRESSED) {
        return;
    }
    const cfg = app.config;
    const musicVolume = cfg.getMusicVolume();
    G.cdAudio.setMusicLevel(musicVolume);
    const soundVolume = cfg.getSoundVolume();
    setSoundVolume(app, soundVolume);
    app.musicVolume = cfg.getMusicVolume();
    app.soundVolume = cfg.getSoundVolume();
    playSound(app, MENU_SOUND.BUTTON_CLICK, 0);
    app.clearScreen(1, 0, 0);
    const prefs = app.preferencesScreen;
    if (prefs !== 0) {
        prefs.destroyPreferencesScreen();
        crtOperatorDelete(app.preferencesScreen);
    }
    app.preferencesScreen = 0;
    if (openMainMenuOrClose(app, hwnd)) {
        app.clearScreen(0, 0, 0);
    }
}

// Original: sub_41d5c0 at 0x41d5c0
/** Forwards a click to the new-game screen; starts the net game or goes back. */
export function handleNewGameScreenClick(app: CApp, hwnd: Hwnd, x: number, y: number) {
    const res = (app.newGameScreen as CNewGameScreen).handleMouseDown(x, y);
    if (res === NEW_GAME_RESULT.KICK) {
        return;
    }
    if (res === NEW_GAME_RESULT.START) {
        if (createNetworkGameWorld(app) !== 0) {
            postCloseToHwnd(hwnd);
        }
        return;
    }
    if (res !== NEW_GAME_RESULT.CANCEL) {
        return;
    }
    teardownGameSession(app, 0);
    const screen = new CStartNetScreen().initStartNetScreen();
    app.startNetScreen = screen;
    if (prepareStartNetScreen(screen)) {
        return;
    }
    postCloseToMainWindow();
}

// Original: sub_41c951 at 0x41c951
/**
 * Forwards a click to the join screen; on exit tears down and opens the start-net screen.
 *
 * On failure posts WM_CLOSE to hwnd.
 */
export function handleJoinScreenClick(app: CApp, hwnd: Hwnd, x: number, y: number) {
    if ((app.joinGameScreen as CJoinGameScreen).handleMouseDown(x, y) !== EXIT_PRESSED) {
        return;
    }
    teardownGameSession(app, 0);
    const screen = new CStartNetScreen().initStartNetScreen();
    app.startNetScreen = screen;
    if (prepareStartNetScreen(screen)) {
        return;
    }
    postCloseToHwnd(hwnd);
}

// Original: sub_41abb0 at 0x41abb0
/**
 * Forwards a click to the game-end screen; on exit opens the start-net or scenario screen.
 *
 * On the exit button: if a comm object exists it sends a CPacket, stops and deletes the comm object; deletes the
 * game-end screen; then opens either the start-net screen (after the comm path) or the scenario screen. Posts
 * WM_CLOSE to hwnd when the new screen fails.
 */
export function handleGameEndScreenClick(app: CApp, hwnd: Hwnd, x: number, y: number) {
    if ((app.gameEndScreen as CGameEndScreen).handleMouseDown(x, y) !== EXIT_PRESSED) {
        return;
    }
    app.clearScreen(1, 0, 0);
    let hadComm = false;
    if (app.gameComm !== 0) {
        const packet = new CPacket().initPacket();
        const playerName = app.config.getPlayerName();
        packet.writeNoticeMessage(playerName, app.gameEndMessage, 0);
        const noticeComm = app.gameComm;
        if (!noticeComm.sendPacket(packet)) {
            packet.destroy(1);
        }
        Sleep(LEAVE_NOTICE_FLUSH_MS);
        const comm = app.gameComm;
        comm.stop();
        const oldComm = app.gameComm;
        if (oldComm) {
            oldComm.destroy(1);
        }
        app.gameComm = 0;
        hadComm = true;
    }
    if (app.gameEndScreen !== 0) {
        app.gameEndScreen.destroyGameEndScreen();
        crtOperatorDelete(app.gameEndScreen);
    }
    app.gameEndScreen = 0;
    if (!hadComm) {
        app.scenarioScreen = new CScenarioScreen().initScenarioScreen();
        app.clearScreen(1, 0, 0);
        const scenarioScreen = app.scenarioScreen;
        if (scenarioScreen && scenarioScreen.openScreen()) {
            return;
        }
        postCloseToHwnd(hwnd);
        return;
    }
    openStartNetWithListServer(app, hwnd, () => {});
}

// Original: sub_41ab30 at 0x41ab30
/** Forwards a click to the game screen; posts WM_CLOSE when a confirmation window could not be opened. */
export function handleGameScreenClick(app: CApp, hwnd: Hwnd, x: number, y: number) {
    if ((app.gameScreen as CGameScreen).onLeftButtonDown(x, y) === INFO_WINDOW_FAILED) {
        postCloseToHwnd(hwnd);
    }
}

// Original: sub_41e893 at 0x41e893
/** Polls the start-net screen: joins, hosts or returns to the main menu. */
export function pollStartNetScreen(app: CApp) {
    const res = (app.startNetScreen as CStartNetScreen).updateAndDraw();
    if (res === START_NET_RESULT.JOIN) {
        if (startNetSession(app, 0) !== 0) {
            postCloseToMainWindow();
        }
        return;
    }
    if (res === START_NET_RESULT.HOST) {
        if (startNetSession(app, 1) !== 0) {
            postCloseToMainWindow();
        }
        return;
    }
    if (res === START_NET_RESULT.MAIN_MENU) {
        app.clearScreen(1, 0, 0);
        const screen = app.startNetScreen;
        if (screen !== 0) {
            screen.destroyStartNetScreen();
            crtOperatorDelete(app.startNetScreen);
        }
        app.startNetScreen = 0;
        openMainMenuOrClose(app, G.mainWindow);
    }
}
