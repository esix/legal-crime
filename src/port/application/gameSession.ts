// Game session start and end: the world notification callbacks, creating the game screen once the world is
// loaded, and tearing the session down (screens, world, comm object).
// <imports>
import { WM_CLOSE } from "../../host/msgqueue.ts";
import { codePointer } from "../../runtime/codePointer.ts";
import { G } from "../../runtime/globals.ts";
import { PostMessageA } from "../../runtime/win32.ts";
import { CDatagram, CGameScreen, CStartGameControl, CWorld } from "../classes.ts";
import { crtOperatorDelete } from "../crt.ts";
// </imports>
import type { Display } from "../../host/display.ts";
import type { CApp, CGameObject, CLocalPlayer } from "../classes.ts";

// The world notification callbacks fn(app, value, code), registered with CWorld.setNotifyCallback (the original
// registers the code addresses of the two CApp methods).
export const onWorldLoadNotify = codePointer((app: CApp, value: CGameObject | 0, code: number) => app.onWorldLoadNotify(value, code), 0x4192f5);
export const forwardWorldNotify = codePointer((app: CApp, value: CGameObject | 0, code: number) => app.forwardWorldNotify(value, code), 0x419310);

// Original: sub_41c843 at 0x41c843
// Called from onWorldLoadNotify. Also issues a CStartGameControl when hosting, and sets isInGame; on failure
// posts WM_CLOSE. Returns the result of the last call (the caller ignores it).
/** Sets the player name, installs the world callback and creates the CGameScreen. */
export function createGameScreen(app: CApp) {
    const localPlayer = (app.world as CWorld).getLocalPlayer();
    const name = app.config.getPlayerName();
    (localPlayer as CLocalPlayer).setName(name);
    app.clearScreen(1, 0, 0);
    // forwardWorldNotify, as a code address
    (app.world as CWorld).setNotifyCallback(forwardWorldNotify, app);
    const screen = new CGameScreen().initGameScreen();
    app.gameScreen = screen;
    let res: any = screen;
    if (screen) {
        res = screen.startScreen(app.display as Display);   // the display exists from initWindowAndDisplay on
        if (res !== 0) {
            if (app.isHost !== 0) {
                res = (app.world as CWorld).issueCommand(new CStartGameControl().initStartGameControl());
            }
            app.isInGame = 1;
            return res;
        }
    }
    return PostMessageA(G.mainWindow, WM_CLOSE, 0, 0);
}

// Original: sub_419d00 at 0x419d00
// Returns 0, or 1 when the CDatagram allocation fails.
/** Deletes game/net screens and the world (and the comm object unless keepComm). */
export function teardownGameSession(app: CApp, keepComm: number) {
    let gameKey = -1;
    let peerId = gameKey;
    if (app.isHost !== 0) {
        app.clearScreen(1, 0, 0);
        if (app.gameComm && keepComm === 0) {
            const hostComm = app.gameComm;
            hostComm.stop();
            const hostComm2 = app.gameComm;
            if (hostComm2) {
                hostComm2.destroy(1);
            }
            app.gameComm = 0;
        }
        if (app.newGameScreen) {
            gameKey = app.newGameScreen.getRegisteredGameKey();
            peerId = app.newGameScreen.getRegisteredPeerId();
        }
        if (gameKey !== -1 && peerId !== -1 && app.hasServerReply() !== 0) {
            let packet = new CDatagram().initDatagram();
            if (!packet) {
                return 1;
            }
            packet.buildMsg7b(peerId, gameKey);
            app.packetQueue.enqueuePacket(packet);
        }
        if (app.gameScreen) {
            if (app.gameScreen) {
                app.gameScreen.destroyGameScreen();
                crtOperatorDelete(app.gameScreen);
            }
            app.gameScreen = 0;
        }
        if (app.newGameScreen) {
            if (app.newGameScreen) {
                app.newGameScreen.destroyNewGameScreen();
                crtOperatorDelete(app.newGameScreen);
            }
            app.newGameScreen = 0;
        }
    } else {
        app.clearScreen(1, 0, 0);
        if (app.gameComm && keepComm === 0) {
            const joinComm = app.gameComm;
            joinComm.stop();
            const joinComm2 = app.gameComm;
            if (joinComm2) {
                joinComm2.destroy(1);
            }
            app.gameComm = 0;
        }
        if (app.joinGameScreen) {
            if (app.joinGameScreen) {
                app.joinGameScreen.destroyJoinGameScreen();
                crtOperatorDelete(app.joinGameScreen);
            }
            app.joinGameScreen = 0;
        }
        if (app.gameScreen) {
            if (app.gameScreen) {
                app.gameScreen.destroyGameScreen();
                crtOperatorDelete(app.gameScreen);
            }
            app.gameScreen = 0;
        }
    }
    if (app.world) {
        if (app.world) {
            app.world.destroy();
            crtOperatorDelete(app.world);
        }
        app.world = 0;
    }
    const zero = 0;
    app.hasGameStarted = zero;
    app.isInGame = zero;
    return zero;
}
