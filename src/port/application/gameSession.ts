// Game session start and end: the world notification callbacks, creating the game screen once the world is
// loaded, and tearing the session down (screens, world, comm object).
// <imports>
import { codePointer } from "../../runtime/codePointer.ts";
import { G } from "../../runtime/globals.ts";
import { PostMessageA } from "../../runtime/win32.ts";
import { WM_CLOSE } from "../../runtime/winsdk.ts";
import { CDatagram, CGameScreen, CStartGameControl, CWorld } from "../classes.ts";
import { crtOperatorDelete } from "../crt.ts";
// </imports>
import type { Display } from "../../host/display.ts";
import type { Hwnd } from "../../host/state.ts";
import type { CApp, CGameObject, CLocalPlayer } from "../classes.ts";

// Posting WM_CLOSE (the application then shuts down), shared by the application modules; the original writes the
// PostMessage call inline at each site.
export function postCloseToHwnd(hwnd: Hwnd) {
    PostMessageA(hwnd, WM_CLOSE, 0, 0);
}

export function postCloseToMainWindow() {
    PostMessageA(G.mainWindow, WM_CLOSE, 0, 0);
}

// The world notification callbacks fn(app, value, code), registered with CWorld.setNotifyCallback: code pointers
// (codePointer) standing for the code addresses of the two CApp methods of the same name, which the original registers.
export const onWorldLoadNotifyPtr = codePointer((app: CApp, value: CGameObject | 0, code: number) => app.onWorldLoadNotify(value, code), 0x4192f5);
export const forwardWorldNotifyPtr = codePointer((app: CApp, value: CGameObject | 0, code: number) => app.forwardWorldNotify(value, code), 0x419310);

// Original: sub_41c843 at 0x41c843
// Called from CApp.onWorldLoadNotify. Also issues a CStartGameControl when hosting, and sets isInGame; on failure
// posts WM_CLOSE.
/** Sets the player name, installs the world callback and creates the CGameScreen. */
export function createGameScreen(app: CApp) {
    const localPlayer = (app.world as CWorld).getLocalPlayer();
    const name = app.config.getPlayerName();
    (localPlayer as CLocalPlayer).setName(name);
    app.clearScreen(1, 0, 0);
    (app.world as CWorld).setNotifyCallback(forwardWorldNotifyPtr, app);
    const screen = new CGameScreen().initGameScreen();
    app.gameScreen = screen;
    // (the display exists from initWindowAndDisplay on)
    if (screen && screen.startScreen(app.display as Display) !== 0) {
        if (app.isHost !== 0) {
            (app.world as CWorld).issueCommand(new CStartGameControl().initStartGameControl());
        }
        app.isInGame = 1;
        return;
    }
    postCloseToMainWindow();
}

// Original: sub_419d00 at 0x419d00
// Returns 0, or 1 when the CDatagram allocation fails.
/** Deletes game/net screens and the world (and the comm object unless keepComm). */
export function teardownGameSession(app: CApp, keepComm: number) {
    let gameKey = -1;
    let sessionId = -1;
    if (app.isHost !== 0) {
        app.clearScreen(1, 0, 0);
        if (app.gameComm && keepComm === 0) {
            const hostComm = app.gameComm;
            hostComm.stop();
            const stoppedComm = app.gameComm;      // re-read after stop()
            if (stoppedComm) {
                stoppedComm.destroy(1);
            }
            app.gameComm = 0;
        }
        if (app.newGameScreen) {
            gameKey = app.newGameScreen.getRegisteredGameKey();
            sessionId = app.newGameScreen.getRegisteredSessionId();
        }
        if (gameKey !== -1 && sessionId !== -1 && app.isListServerConnected() !== 0) {
            const packet = new CDatagram().initDatagram();
            if (!packet) {
                return 1;
            }
            packet.buildListRemove(sessionId, gameKey);
            app.listServerLink.enqueuePacket(packet);
        }
        if (app.gameScreen) {
            app.gameScreen.destroyGameScreen();
            crtOperatorDelete(app.gameScreen);
            app.gameScreen = 0;
        }
        if (app.newGameScreen) {
            app.newGameScreen.destroyNewGameScreen();
            crtOperatorDelete(app.newGameScreen);
            app.newGameScreen = 0;
        }
    } else {
        app.clearScreen(1, 0, 0);
        if (app.gameComm && keepComm === 0) {
            const joinComm = app.gameComm;
            joinComm.stop();
            const stoppedComm = app.gameComm;      // re-read after stop()
            if (stoppedComm) {
                stoppedComm.destroy(1);
            }
            app.gameComm = 0;
        }
        if (app.joinGameScreen) {
            app.joinGameScreen.destroyJoinGameScreen();
            crtOperatorDelete(app.joinGameScreen);
            app.joinGameScreen = 0;
        }
        if (app.gameScreen) {
            app.gameScreen.destroyGameScreen();
            crtOperatorDelete(app.gameScreen);
            app.gameScreen = 0;
        }
    }
    if (app.world) {
        app.world.destroy();
        crtOperatorDelete(app.world);
        app.world = 0;
    }
    app.hasGameStarted = 0;
    app.isInGame = 0;
    return 0;
}
