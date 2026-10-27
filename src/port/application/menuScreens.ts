// Menu screen navigation: the click handlers of the open screen (each one opens the next screen and deletes
// the old one) and the polling of the start-net screen.
// <imports>
import { WM_CLOSE } from "../../host/msgqueue.ts";
import { G } from "../../runtime/globals.ts";
import { ugt } from "../../runtime/mem.ts";
import { PostMessageA, Sleep } from "../../runtime/win32.ts";
import { CCDAudio, CCListCommunication, CCreditsScreen, CGameEndScreen, CGameScreen, CJoinGameScreen, CLicenceScreen, CMainMenuScreen, CNewGameScreen, CPacket, CPreferencesScreen, CScenarioScreen, CStartNetScreen, CWorld, SCENARIO, prepareStartNetScreen } from "../classes.ts";
import { crtOperatorDelete, format } from "../crt.ts";
import { TextFile } from "../gameFiles.ts";
import { MENU_SOUND } from "../soundIds.ts";
import { TEXT_GROUP } from "../textGroups.ts";
import { appendErrorLog } from "../textLog.ts";
import { onWorldLoadNotify, teardownGameSession } from "./gameSession.ts";
import { createNetworkGameWorld, startNetSession } from "./netSession.ts";
import { playSound, setSoundVolume } from "./sound.ts";
// </imports>
import type { Hwnd } from "../../host/state.ts";
import type { CApp } from "../classes.ts";

// Original: sub_41d170 at 0x41d170
/** Forwards a click to the licence screen; on accept opens the start-net screen. */
export function handleLicenceScreenClick(app: CApp, hwnd: Hwnd, x: number, y: number) {
    let res = (app.licenceScreen as CLicenceScreen).handleClick(x, y);
    if (res <= 0) {
        return res;
    }
    let toClose = false;                                     // skip to the WM_CLOSE post
    if (app.listCommunication === 0) {
        const listComm = new CCListCommunication().initListCommunication(0x31de);
        app.listCommunication = listComm;
        if (!listComm) {
            toClose = true;
        } else if (listComm.start() !== 0) {
            toClose = true;
        }
    }
    if (!toClose) {
        const netScreen = new CStartNetScreen().initStartNetScreen();
        app.startNetScreen = netScreen;
        app.clearScreen(1, 0, 0);
        const licence = app.licenceScreen;
        if (licence) {
            licence.destroyLicenceScreen();
            crtOperatorDelete(app.licenceScreen);
        }
        app.licenceScreen = 0;
        const screen = app.startNetScreen;
        if (screen) {
            res = prepareStartNetScreen(screen);
            if (res !== 0) {
                return res;
            }
        }
    }
    return PostMessageA(hwnd, WM_CLOSE, 0, 0);
}

// Original: sub_41e590 at 0x41e590
/** Forwards a click to the scenario screen; loads the chosen episode or returns to the menu. */
export function handleScenarioScreenClick(app: CApp, hwnd: Hwnd, x: number, y: number) {
    let res: any = (app.scenarioScreen as CScenarioScreen).handleClick(x, y);
    if (res === 1) {
        G.selectedScenario = (app.scenarioScreen as CScenarioScreen).getSelectedScenario();
        const name = (app.scenarioScreen as CScenarioScreen).getSelectedMapText(0);
        G.selectedMapPath = format("Maps\\%s.map", name);
        const screen = app.scenarioScreen;
        if (screen) {
            screen.destroyScenarioScreen();
            crtOperatorDelete(app.scenarioScreen);
        }
        app.scenarioScreen = 0;
        const str = G.stringTable.getString(TEXT_GROUP.APP, 0x43);   // "Initializing single player game. Please, wait!"
        app.clearScreen(1, str, 0);
        const world = new CWorld().initWorldC(1, 0, 0);
        app.world = world;
        if (!world) {
            // "Game world creation failed!"
            appendErrorLog("Game world creation failed!", 1);
            res = PostMessageA(hwnd, WM_CLOSE, 0, 0);
            return res;
        }
        world.setNotifyCallback(onWorldLoadNotify, app);
        app.isHost = 1;
        app.playerList.clearItems();
        let loaded;
        if (G.selectedScenario === SCENARIO.WITH_MAP_PATH) {
            // G.selectedMapPath is the map path
            loaded = (app.world as CWorld).loadEpisode(G.selectedScenario, G.selectedMapPath);
        } else {
            loaded = (app.world as CWorld).loadEpisode(G.selectedScenario, 0);
        }
        if (loaded === 0) {
            // "Episode initialization failed!"
            appendErrorLog("Episode initialization failed!", 0xe0f);
            res = PostMessageA(hwnd, WM_CLOSE, 0, 0);
            return res;
        }
        res = app.clearScreen(0, 0, 0);
        return res;
    }
    if (res === 2) {
        app.clearScreen(1, 0, 0);
        const screen = app.scenarioScreen;
        if (screen) {
            screen.destroyScenarioScreen();
            crtOperatorDelete(app.scenarioScreen);
        }
        app.scenarioScreen = 0;
        const menu = new CMainMenuScreen().initMainMenu();
        app.mainMenu = menu;
        if (menu) {
            res = menu.openScreen();
            if (res !== 0) {
                return res;
            }
        }
        res = PostMessageA(hwnd, WM_CLOSE, 0, 0);
        return res;
    }
    return res;
}

// Original: sub_41a7d6 at 0x41a7d6
// Acts on the menu's choice 1..5. Each return keeps the original's return value; the caller ignores it.
/** Forwards a click to the main menu and opens the chosen screen (licence, net, prefs...). */
export function handleMainMenuClick(app: CApp, hwnd: Hwnd, x: number, y: number) {
    let res: number = (app.mainMenu as CMainMenuScreen).handleClick(x, y);
    const choice = (res - 1) | 0;
    if (ugt(choice, 4)) {
        return res;
    }
    switch (choice) {
    case 1: {
        const licenceFile = TextFile.open("LCData.bin");
        if (licenceFile === null) {
            app.licenceScreen = new CLicenceScreen().initLicenceScreen();
            app.clearScreen(1, 0, 0);
            if (app.mainMenu) {
                app.mainMenu.releaseSurfaces();
                crtOperatorDelete(app.mainMenu);
            }
            app.mainMenu = 0;
            const screen = app.licenceScreen;
            if (!screen) {
                return appendErrorLog("Out of memory while allocation memory to licence input!", 0x576);
            }
            res = screen.setupLicenceScreen();
            if (res !== 0) {
                return res;
            }
            return appendErrorLog("Licence input initialization failed!", 0x57b);
        }
        licenceFile.close();
        let skipToPost = false;                         // skip straight to the WM_CLOSE post below
        if (app.listCommunication === 0) {
            const listComm = new CCListCommunication().initListCommunication(0x31de);
            app.listCommunication = listComm;
            if (!listComm) {
                skipToPost = true;
            } else {
                res = listComm.start();
                if (res !== 0) {
                    skipToPost = true;
                }
            }
        }
        if (!skipToPost) {
            app.startNetScreen = new CStartNetScreen().initStartNetScreen();
            app.clearScreen(1, 0, 0);
            if (app.mainMenu) {
                app.mainMenu.releaseSurfaces();
                crtOperatorDelete(app.mainMenu);
            }
            app.mainMenu = 0;
            const screen = app.startNetScreen;
            if (screen) {
                res = prepareStartNetScreen(screen);
                if (res !== 0) {
                    return res;
                }
            }
        }
        break;
    }
    case 0: {
        if (app.mainMenu) {
            app.mainMenu.releaseSurfaces();
            crtOperatorDelete(app.mainMenu);
        }
        app.mainMenu = 0;
        app.clearScreen(1, 0, 0);
        const screen = new CScenarioScreen().initScenarioScreen();
        app.scenarioScreen = screen;
        if (screen) {
            res = screen.openScenarioScreen();
            if (res !== 0) {
                return res;
            }
        }
        break;
    }
    case 2: {
        app.clearScreen(1, 0, 0);
        if (app.mainMenu) {
            app.mainMenu.releaseSurfaces();
            crtOperatorDelete(app.mainMenu);
        }
        app.mainMenu = 0;
        const screen = new CPreferencesScreen().initPreferencesScreen();
        app.preferencesScreen = screen;
        if (screen) {
            res = screen.openScreen();
            if (res !== 0) {
                return res;
            }
        }
        break;
    }
    case 3: {
        app.clearScreen(1, 0, 0);
        if (app.mainMenu) {
            app.mainMenu.releaseSurfaces();
            crtOperatorDelete(app.mainMenu);
        }
        app.mainMenu = 0;
        const screen = new CCreditsScreen().initCreditsScreen();
        app.creditsScreen = screen;
        if (screen) {
            res = screen.openScreen();
            if (res !== 0) {
                return res;
            }
        }
        // falls through to the WM_CLOSE post
        break;
    }
    case 4: {
        if (app.listCommunication) {
            app.listCommunication.stop();
            if (app.listCommunication) {
                app.listCommunication.destroyListCommunication();
                crtOperatorDelete(app.listCommunication);
            }
            app.listCommunication = 0;
        }
        CCDAudio.prototype.stop.call(G.cdAudio);
        res = PostMessageA(hwnd, WM_CLOSE, 0, 0);
        return res;
    }
    }
    res = PostMessageA(hwnd, WM_CLOSE, 0, 0);
    return res;
}

// Original: sub_4199f0 at 0x4199f0
// x and y are read as 16-bit values by the credits screen.
/** Forwards a click to the credits screen; on exit returns to the main menu. */
export function handleCreditsClick(app: CApp, hwnd: Hwnd, x: number, y: number) {
    // No null test of creditsScreen before the call.
    let res = (app.creditsScreen as CCreditsScreen).handleClick(x, y);
    if (res !== 1) {
        return res;
    }
    app.clearScreen(1, 0, 0);
    const credits = app.creditsScreen;
    if (credits) {
        credits.releaseSurfaces();
        crtOperatorDelete(app.creditsScreen);
    }
    app.creditsScreen = 0;
    let menu = new CMainMenuScreen().initMainMenu();
    app.mainMenu = menu;
    if (menu) {
        res = menu.openScreen();
        if (res !== 0) {
            return res;
        }
    }
    return PostMessageA(hwnd, WM_CLOSE, 0, 0);
}

// Original: sub_41e790 at 0x41e790
/** Forwards a click to preferences; on exit applies volumes and returns to the main menu. */
export function handlePreferencesScreenClick(app: CApp, hwnd: Hwnd, x: number, y: number) {
    let res: any = (app.preferencesScreen as CPreferencesScreen).handleMouseDown(x, y);
    if (res !== 1) {
        return res;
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
    if (prefs) {
        prefs.destroyPreferencesScreen();
        crtOperatorDelete(app.preferencesScreen);
    }
    app.preferencesScreen = 0;
    let menu = new CMainMenuScreen().initMainMenu();
    app.mainMenu = menu;
    if (menu && menu.openScreen() !== 0) {
        res = app.clearScreen(0, 0, 0);
        return res;
    }
    res = PostMessageA(hwnd, WM_CLOSE, 0, 0);
    return res;
}

// Original: sub_41d5c0 at 0x41d5c0
/** Forwards a click to the new-game screen; starts the net game or goes back. */
export function handleNewGameScreenClick(app: CApp, hwnd: Hwnd, x: number, y: number) {
    let res = (app.newGameScreen as CNewGameScreen).handleClick(x, y);
    if (res === 1) {
        return res;
    }
    if (res === 2) {
        res = createNetworkGameWorld(app);
        if (res !== 0) {
            res = PostMessageA(hwnd, WM_CLOSE, 0, 0);
        }
        return res;
    }
    if (res !== 3) {
        return res;
    }
    if (teardownGameSession(app, 0) !== 0) {
        PostMessageA(hwnd, WM_CLOSE, 0, 0);
    }
    let screen = new CStartNetScreen().initStartNetScreen();
    app.startNetScreen = screen;
    if (screen) {
        res = prepareStartNetScreen(screen);
        if (res !== 0) {
            return res;
        }
    }
    return PostMessageA(G.mainWindow, WM_CLOSE, 0, 0);
}

// Original: sub_41c951 at 0x41c951
// On failure posts WM_CLOSE to hwnd. Returns the result of the last call.
/** Forwards a click to the join screen; on exit tears down and opens the start-net screen. */
export function handleJoinScreenClick(app: CApp, hwnd: Hwnd, x: number, y: number) {
    let res = (app.joinGameScreen as CJoinGameScreen).handleMouseDown(x, y);
    if (res !== 1) {
        return res;
    }
    res = teardownGameSession(app, 0);
    if (res === 0) {
        let screen = new CStartNetScreen().initStartNetScreen();
        app.startNetScreen = screen;
        if (screen) {
            res = prepareStartNetScreen(screen);
            if (res !== 0) {
                return res;
            }
        }
    }
    return PostMessageA(hwnd, WM_CLOSE, 0, 0);
}

// Original: sub_41abb0 at 0x41abb0
// On result 1: if a comm object exists it sends a CPacket, stops and deletes the comm object; deletes the
// game-end screen; then opens either the start-net screen (after the comm path) or the scenario screen. Posts
// WM_CLOSE to hwnd when the new screen fails.
/** Forwards a click to the game-end screen; on exit opens the start-net or scenario screen. */
export function handleGameEndScreenClick(app: CApp, hwnd: Hwnd, x: number, y: number) {
    let res: number = (app.gameEndScreen as CGameEndScreen).handleClick(x, y);
    if (res !== 1) {
        return res;
    }
    app.clearScreen(1, 0, 0);
    let hadComm = false;
    if (app.gameComm !== 0) {
        const packet = new CPacket().initPacket();
        if (packet) {
            const playerName = app.config.getPlayerName();
            packet.writeNoticeMessage(playerName, app.gameEndMessage, 0);
            const comm = app.gameComm;
            res = comm.sendPacket(packet);
            if (res === 0 && packet) {
                packet.destroy(1);
            }
            Sleep(0x1f4);
        }
        const comm = app.gameComm;
        comm.stop();
        const oldComm = app.gameComm;
        if (oldComm) {
            oldComm.destroy(1);
        }
        app.gameComm = 0;
        hadComm = true;
    }
    if (app.gameEndScreen) {
        app.gameEndScreen.destroyGameEndScreen();
        crtOperatorDelete(app.gameEndScreen);
    }
    app.gameEndScreen = 0;
    if (!hadComm) {
        app.scenarioScreen = new CScenarioScreen().initScenarioScreen();
        app.clearScreen(1, 0, 0);
        const scenarioScreen = app.scenarioScreen;
        if (scenarioScreen) {
            res = scenarioScreen.openScenarioScreen();
            if (res !== 0) {
                return res;
            }
        }
        res = PostMessageA(hwnd, WM_CLOSE, 0, 0);
        return res;
    }
    let skipToPost = false;                             // skip straight to the WM_CLOSE post below
    if (app.listCommunication === 0) {
        const listComm = new CCListCommunication().initListCommunication(0x31de);
        app.listCommunication = listComm;
        if (!listComm) {
            skipToPost = true;
        } else {
            res = listComm.start();
            if (res !== 0) {
                skipToPost = true;
            }
        }
    }
    if (!skipToPost) {
        app.startNetScreen = new CStartNetScreen().initStartNetScreen();
        app.clearScreen(1, 0, 0);
        const netScreen = app.startNetScreen;
        if (netScreen) {
            res = prepareStartNetScreen(netScreen);
            if (res !== 0) {
                return res;
            }
        }
    }
    res = PostMessageA(hwnd, WM_CLOSE, 0, 0);
    return res;
}

// Original: sub_41ab30 at 0x41ab30
/** Forwards a click to the game screen; posts WM_CLOSE when it returns 1. */
export function handleGameScreenClick(app: CApp, hwnd: Hwnd, x: number, y: number) {
    let res = (app.gameScreen as CGameScreen).onLeftButtonDown(x, y);
    if (res === 1) {
        res = PostMessageA(hwnd, WM_CLOSE, 0, 0);
    }
    return res;
}

// Original: sub_41e893 at 0x41e893
/** Polls the start-net screen: joins, hosts or returns to the main menu. */
export function pollStartNetScreen(app: CApp) {
    let res = (app.startNetScreen as CStartNetScreen).updateAndDraw();
    if (res === 1) {
        res = startNetSession(app, 0);
        if (res === 0) {
            return res;
        }
        res = PostMessageA(G.mainWindow, WM_CLOSE, 0, 0);
        return res;
    }
    if (res === 2) {
        res = startNetSession(app, 1);
        if (res === 0) {
            return res;
        }
        res = PostMessageA(G.mainWindow, WM_CLOSE, 0, 0);
        return res;
    }
    if (res === 3) {
        app.clearScreen(1, 0, 0);
        const screen = app.startNetScreen;
        if (screen) {
            screen.destroyStartNetScreen();
            crtOperatorDelete(app.startNetScreen);
        }
        app.startNetScreen = 0;
        let menu = new CMainMenuScreen().initMainMenu();
        app.mainMenu = menu;
        if (menu) {
            res = menu.openScreen();
            if (res !== 0) {
                return res;
            }
        }
        res = PostMessageA(G.mainWindow, WM_CLOSE, 0, 0);
        return res;
    }
    return res;
}
