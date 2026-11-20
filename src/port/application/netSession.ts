// Network game startup: hosting or joining a session, connecting by address or from the command line,
// processing the game comm packets and creating the network game world. (The network's channels are described in
// the header of CGameCommunication.ts.)
// <imports>
import { G } from "../../runtime/globals.ts";
import { highInt16, highUint16, int16, uint16 } from "../../runtime/mem.ts";
import { PostMessageA, Sleep } from "../../runtime/win32.ts";
import { WM_CLOSE } from "../../runtime/winsdk.ts";
import {
    CAddPlayerControl, CCListCommunication, CCUDPGameCommunication, CCUDPGameServerComm, CDatagram, CInfoWindow,
    CJoinGameScreen, CMapSetupControl, CNewGameScreen, COMM_SETTING, CONTROL_MSG, CPacket, CStartNetScreen, CWorld,
    INFO_WINDOW_MODE
} from "../classes.ts";
import { NO_MESSAGE_POS } from "../app.ts";
import { cString, crtOperatorDelete, crtSleep, format } from "../crt.ts";
import { INFO_BUTTONS, MESSAGE_KIND } from "../ids.ts";
import { TEXT_GROUP } from "../textGroups.ts";
import { appendErrorLog } from "../textLog.ts";
import { NET_PORT } from "../sockets.ts";
import { onWorldLoadNotifyPtr } from "./gameSession.ts";
// </imports>
import type { CApp, CAppConfig, GameCommunication } from "../classes.ts";

// The peer-to-peer comm's tuning when it is not read from the config: the three resend timeouts (by resend count),
// the keep-alive interval (ms) and the send window (packets in flight).
const DEFAULT_RETRY0_MS = 300;
const DEFAULT_RETRY1_MS = 1000;
const DEFAULT_RETRY2_MS = 2000;
const DEFAULT_KEEPALIVE_MS = 1500;
const DEFAULT_SEND_WINDOW = 2;
const COMM_SETUP_SLEEP_MS = 100;          // the pause after opening the socket

/**
 * Applies the default tuning of a peer-to-peer comm.
 *
 * Split from: startNetSession (sub_41c250), by way of hostNetSession, and tryJoinByAddress (sub_41c9c3): the original
 * repeats these five calls in two places.
 */
function applyDefaultTuning(comm: CCUDPGameCommunication) {
    comm.setRetryTimeout(0, DEFAULT_RETRY0_MS);
    comm.setRetryTimeout(1, DEFAULT_RETRY1_MS);
    comm.setRetryTimeout(2, DEFAULT_RETRY2_MS);
    comm.setKeepAliveInterval(DEFAULT_KEEPALIVE_MS);
    comm.setSendWindow(DEFAULT_SEND_WINDOW);
}

/**
 * Applies the tuning from the config; sendWindowSetting is the comm setting read for the send window, which differs
 * between the two places.
 *
 * Split from: startNetworkFromCommandLine (sub_41cd36), which repeats it in two places.
 */
function applyConfigTuning(comm: CCUDPGameCommunication, config: CAppConfig, sendWindowSetting: number) {
    let r = config.getCommSetting(COMM_SETTING.RETRY0_MS);
    comm.setRetryTimeout(0, r);
    r = config.getCommSetting(COMM_SETTING.RETRY1_MS);
    comm.setRetryTimeout(1, r);
    r = config.getCommSetting(COMM_SETTING.RETRY2_MS);
    comm.setRetryTimeout(2, r);
    r = config.getCommSetting(COMM_SETTING.KEEPALIVE_MS);
    comm.setKeepAliveInterval(r);
    r = config.getCommSetting(sendWindowSetting);
    comm.setSendWindow(r);
}

// Original: sub_41c250 at 0x41c250
/**
 * Hosts (comm object + new-game screen) or joins a received game; returns 0 or an error code.
 *
 * Returns 0 (ok), 1, 4, 5, 6 or 7.
 */
export function startNetSession(app: CApp, isHost: number) {
    app.joinViaServer = 0;
    app.isHost = isHost;
    if (isHost !== 0) {
        return hostNetSession(app);
    }
    return joinNetSession(app);
}

/**
 * Runs the host's side of a session (step 4 of the session order in CGameCommunication.ts): creates the comm object
 * (server comm or peer-to-peer comm, per shouldUseServerComm), starts it, then the new-game screen.
 *
 * Returns 0, 4 (no socket), 5 (the comm did not start) or 6 (no new-game screen).
 *
 * Split from: startNetSession (sub_41c250).
 */
function hostNetSession(app: CApp): number {
    app.isJoinPending = 0;
    app.clearScreen(1, 0, 0);
    if (app.shouldUseServerComm()) {
        app.gameComm = new CCUDPGameServerComm().initCUDPGameServerComm();
    } else {
        app.gameComm = new CCUDPGameCommunication().initCUDPGameCommunication();
    }
    const comm = app.gameComm;
    if (comm.openSocket() !== 0) {
        return 4;
    }
    Sleep(COMM_SETUP_SLEEP_MS);
    if (app.shouldUseServerComm()) {
        const cfg = app.config;
        const port = int16(cfg.getServerPort());
        const host = cfg.getHostAddress();
        if (comm.start(host, port) !== 0) {
            const str = G.stringTable.getString(TEXT_GROUP.APP, 7);   // "Server setup failed!"
            app.clearScreen(1, str, 1);
            return 5;
        }
    } else {
        const udpComm = comm as CCUDPGameCommunication;   // shouldUseServerComm() was 0 when it was created
        applyDefaultTuning(udpComm);
        if (udpComm.start(0, NET_PORT.GAME) !== 0) {
            const str = G.stringTable.getString(TEXT_GROUP.APP, 8);   // "Server setup failed!"
            app.clearScreen(1, str, 1);
            return 5;
        }
    }
    if (app.startNetScreen !== 0) {
        app.startNetScreen.destroyStartNetScreen();
        crtOperatorDelete(app.startNetScreen);
    }
    app.startNetScreen = 0;
    const newGameScreen = new CNewGameScreen().initNewGameScreen();
    app.newGameScreen = newGameScreen;
    if (!newGameScreen.loadMapListAndBitmaps()) {
        // "New game display creation failed!"
        appendErrorLog("New game display creation failed!", 1);
        return 6;
    }
    app.clearScreen(0, 0, 0);
    return 0;
}

/**
 * Runs the joiner's side of a session (step 5 of the session order in CGameCommunication.ts): takes the chosen game
 * from the game list and checks it against G.versionAndUnlicensedFlag (low word a flag, high word the version), then
 * sends the JOIN_REQUEST datagram and opens the join screen, or shows a CInfoWindow error.
 *
 * Returns 0 (also after the error window), 1 (no chosen game, or the error window did not open) or 7 (no join screen).
 *
 * Split from: startNetSession (sub_41c250).
 */
function joinNetSession(app: CApp): number {
    const session = app.gameList.findChosenSession();
    if (session === 0) {
        return 1;
    }
    if (app.kickedGames.isKickedFrom(session)) {
        return showKickedFromGameWindow(app);
    }
    if (session.getVersionCode() !== highUint16(G.versionAndUnlicensedFlag)) {
        const nextVersion = highInt16(G.versionAndUnlicensedFlag) + 1;
        if (nextVersion !== int16(session.getVersionCode())) {
            return showVersionMismatchWindow(app);
        }
        // an odd version (the original computes the signed remainder v % 2 branch-free)
        const v = int16(session.getVersionCode());
        if ((v % 2) !== 0) {
            return showVersionMismatchWindow(app);
        }
        if (uint16(G.versionAndUnlicensedFlag) !== 0) {
            return showVersionMismatchWindow(app);
        }
        app.joinViaServer = 1;
    }
    // join request packet
    const datagram = new CDatagram().initDatagram();
    const clientId = (app.listCommunication as CCListCommunication).getClientId();
    const sessionId = session.getSessionId();
    datagram.buildListJoinRequest(sessionId, clientId);
    const sessionHost = session.getHostAddress();
    datagram.setPeerAddress(sessionHost);
    (app.listCommunication as CCListCommunication).queueOutgoingMessage(datagram);
    app.hostAddress = "";
    app.clearScreen(1, 0, 0);
    if (app.startNetScreen !== 0) {
        app.startNetScreen.destroyStartNetScreen();
        crtOperatorDelete(app.startNetScreen);
    }
    app.startNetScreen = 0;
    const joinScreen = new CJoinGameScreen().initJoinGameScreen();
    app.joinGameScreen = joinScreen;
    if (!joinScreen.prepareSurfaces()) {
        PostMessageA(G.mainWindow, WM_CLOSE, 0, 0);
        return 7;
    }
    app.isJoinPending = 1;
    app.joinRetryCount = 0;
    return 0;
}

/**
 * Deletes the window, then returns 1.
 *
 * Split from: startNetSession (sub_41c250), by way of joinNetSession: the shared tail of the two error windows.
 */
function discardFailedInfoWindow(infoWin: CInfoWindow | 0) {
    if (infoWin === 0) {
        return 1;
    }
    infoWin.destroyInfoWindow();
    crtOperatorDelete(infoWin);
    return 1;
}

/**
 * Opens the error window of a game this player was kicked from.
 *
 * Split from: startNetSession (sub_41c250), by way of joinNetSession.
 */
function showKickedFromGameWindow(app: CApp): number {
    // CInfoWindow with the APP strings 9..0xd
    const newWindow = new CInfoWindow();
    const str = G.stringTable.getString(TEXT_GROUP.APP, 9);   // "Error!"
    const infoWin = newWindow.initInfoWindow(str, INFO_BUTTONS.OK);
    if (!infoWin.openWindow()) {
        return discardFailedInfoWindow(infoWin);
    }
    infoWin.setBodyLine(0, G.stringTable.getString(TEXT_GROUP.APP, 0xa));   // "You have been kicked from this game!"
    infoWin.setBodyLine(1, G.stringTable.getString(TEXT_GROUP.APP, 0xb));   // "You can't join again to this game within"
    infoWin.setBodyLine(2, G.stringTable.getString(TEXT_GROUP.APP, 0xc));   // "next ten minutes!"
    infoWin.setBodyLine(4, G.stringTable.getString(TEXT_GROUP.APP, 0xd));   // "Try another game!"
    app.replaceInfoWindow(infoWin, INFO_WINDOW_MODE.NONE);
    (app.startNetScreen as CStartNetScreen).clearChosenButton();
    return 0;
}

/**
 * Opens the error window of a game of another version (the APP strings 0xe..0x14).
 *
 * Split from: startNetSession (sub_41c250), by way of joinNetSession.
 */
function showVersionMismatchWindow(app: CApp) {
    const newWindow = new CInfoWindow();
    const str = G.stringTable.getString(TEXT_GROUP.APP, 0xe);   // "Error!"
    const infoWin = newWindow.initInfoWindow(str, INFO_BUTTONS.OK);
    if (!infoWin.openWindow()) {
        return discardFailedInfoWindow(infoWin);
    }
    infoWin.setBodyLine(0, G.stringTable.getString(TEXT_GROUP.APP, 0xf));   // "Your game client and game starter's client are n..."
    infoWin.setBodyLine(1, G.stringTable.getString(TEXT_GROUP.APP, 0x10));   // "compatible! Demo game can't join to server game(..."
    infoWin.setBodyLine(2, G.stringTable.getString(TEXT_GROUP.APP, 0x11));   // "Use the same version of the game!"
    infoWin.setBodyLine(3, G.stringTable.getString(TEXT_GROUP.APP, 0x12));   // "Compatible games are listed with yellow or green..."
    infoWin.setBodyLine(5, G.stringTable.getString(TEXT_GROUP.APP, 0x13));   // "Get current version from our www server."
    infoWin.setBodyLine(6, G.stringTable.getString(TEXT_GROUP.APP, 0x14));   // "http://www.byteenchanters.net"
    app.replaceInfoWindow(infoWin, INFO_WINDOW_MODE.NONE);
    (app.startNetScreen as CStartNetScreen).clearChosenButton();
    return 0;
}

// Original: sub_41c9c3 at 0x41c9c3
/**
 * Creates the comm object and connects to the host address; shows errors on failure.
 *
 * Only if the host address is set; everything up to and including its first '/' is dropped. The comm object is a server
 * comm or a peer-to-peer comm (shouldUseServerComm), connected to (hostAddress, hostPort); a CInfoWindow shows a
 * connect failure, or a retry counter above 3.
 */
export function tryJoinByAddress(app: CApp): void {
    let textBuf = "";
    // Shared tail: delete the InfoWindow, then return.
    const discardInfoWindow = (infoWin: CInfoWindow) => {
        infoWin.destroyInfoWindow();
        crtOperatorDelete(infoWin);
    };
    if (app.hostAddress !== "") {
        // drop everything up to the first '/'
        const slash = app.hostAddress.indexOf("/");
        if (slash >= 0) {
            app.hostAddress = app.hostAddress.slice(slash + 1);
        }
        if (app.shouldUseServerComm()) {
            app.gameComm = new CCUDPGameServerComm().initCUDPGameServerComm();
        } else {
            app.gameComm = new CCUDPGameCommunication().initCUDPGameCommunication();
        }
        const comm = app.gameComm;
        if (comm.openSocket() !== 0) {
            PostMessageA(G.mainWindow, WM_CLOSE, 0, 0);
            return;
        }
        let startError;
        if (app.shouldUseServerComm()) {
            startError = comm.start(app.hostAddress, int16(app.hostPort));
        } else {
            const udpComm = comm as CCUDPGameCommunication;   // shouldUseServerComm() was 0 when it was created
            applyDefaultTuning(udpComm);
            startError = udpComm.start(app.hostAddress, int16(app.hostPort));
        }
        if (startError !== 0) {
            // connect failed
            app.isJoinPending = 0;
            app.joinViaServer = 0;
            const infoWin = new CInfoWindow().initInfoWindow(G.stringTable.getString(TEXT_GROUP.APP, 0x15),   // "Error!"
                INFO_BUTTONS.OK);
            if (infoWin.openWindow()) {
                textBuf = format(G.stringTable.getString(TEXT_GROUP.APP, 0x16), app.hostAddress);   // "Target game in address %s do not answer!"
                infoWin.setBodyLine(0, textBuf);
                infoWin.setBodyLine(2, G.stringTable.getString(TEXT_GROUP.APP, 0x17));   // "Try another game!"
                app.replaceInfoWindow(infoWin, INFO_WINDOW_MODE.JOIN_FAILED);
                return;
            }
            discardInfoWindow(infoWin);
            return;
        }
        app.isJoinPending = 0;
        app.joinViaServer = 0;
    }
    // retry counter
    if (app.joinRetryCount <= 3) {
        return;
    }
    app.isJoinPending = 0;
    app.joinViaServer = 0;
    const infoWin = new CInfoWindow().initInfoWindow(G.stringTable.getString(TEXT_GROUP.APP, 0x18),   // "Error!"
        INFO_BUTTONS.OK);
    if (infoWin.openWindow()) {
        infoWin.setBodyLine(0, G.stringTable.getString(TEXT_GROUP.APP, 0x19));   // "Can't get game address!"
        infoWin.setBodyLine(2, G.stringTable.getString(TEXT_GROUP.APP, 0x1a));   // "Game list server might be busy!"
        infoWin.setBodyLine(3, G.stringTable.getString(TEXT_GROUP.APP, 0x1b));   // "Try another game!"
        app.replaceInfoWindow(infoWin, INFO_WINDOW_MODE.JOIN_FAILED);
        return;
    }
    discardInfoWindow(infoWin);
}

// Original: sub_41cd36 at 0x41cd36
/**
 * Hosts (no address) or joins the given host at launch; returns 1 on success.
 *
 * The direct path, the original's "-host" / "-client <address>" options (its texts call this mode "KALI"). Unreachable
 * in the browser: boot passes an empty command line, so G.networkFromCommandLine stays 0. That flag is also what lets
 * the new-game screen run and start without a list-server connection or registration (updateNetworkAnnouncements,
 * updateButtonFlags).
 * Called from initWindowAndDisplay. Creates the CCListCommunication if missing. hostAddress == 0 (host):
 * peer-to-peer comm object configured from CAppConfig, started, then the new-game screen. Otherwise (join): join
 * screen, copy hostAddress to this.hostAddress, comm object connected to (hostAddress, NET_PORT.GAME).
 * Returns 1 on success, else 0.
 */
export function startNetworkFromCommandLine(app: CApp, hostAddress: string | 0): 0 | 1 {
    let msgBuf = "";
    if (app.listCommunication === 0) {
        const listComm = new CCListCommunication().initListCommunication(NET_PORT.DISCOVERY_SERVER);
        app.listCommunication = listComm;
        if (listComm.start() !== 0) {
            return 0;
        }
    }
    if (hostAddress === 0) {
        app.isHost = 1;
    } else {
        app.isHost = 0;
    }
    if (app.isHost !== 0) {
        app.clearScreen(1, 0, 0);
        const comm = new CCUDPGameCommunication().initCUDPGameCommunication();
        app.gameComm = comm;
        if (comm.openSocket() !== 0) {
            return 0;
        }
        Sleep(COMM_SETUP_SLEEP_MS);
        applyConfigTuning(comm, app.config, COMM_SETTING.SEND_WINDOW);
        if (comm.start(0, NET_PORT.GAME) !== 0) {
            const str = G.stringTable.getString(TEXT_GROUP.APP, 0x20);   // "Server setup failed!"
            app.clearScreen(1, str, 1);
            return 0;
        }
        const newGameScreen = new CNewGameScreen().initNewGameScreen();
        app.newGameScreen = newGameScreen;
        if (!newGameScreen.loadMapListAndBitmaps()) {
            const str = G.stringTable.getString(TEXT_GROUP.APP, 0x21);   // "New game display creation failed!"
            appendErrorLog(str, 1);
            return 0;
        }
        app.clearScreen(0, 0, 0);
        return 1;
    }

    // join path
    app.clearScreen(1, 0, 0);
    const joinScreen = new CJoinGameScreen().initJoinGameScreen();
    app.joinGameScreen = joinScreen;
    if (!joinScreen.prepareSurfaces()) {
        return 0;
    }
    app.hostAddress = cString(hostAddress);
    const comm = new CCUDPGameCommunication().initCUDPGameCommunication();
    app.gameComm = comm;
    if (comm.openSocket() !== 0) {
        return 0;
    }
    // Original quirk: the send window is read from setting 2 (the third resend timeout) here; the host path
    // above reads SEND_WINDOW.
    applyConfigTuning(comm, app.config, COMM_SETTING.RETRY2_MS);
    if (comm.start(app.hostAddress, NET_PORT.GAME) === 0) {
        app.joinRetryCount = 0;
        app.isJoinPending = 0;
        app.joinViaServer = 0;
        return 1;
    }
    // connect failed
    app.isJoinPending = 0;
    app.joinViaServer = 0;
    app.joinRetryCount = 0;
    const newWindow = new CInfoWindow();
    const str = G.stringTable.getString(TEXT_GROUP.APP, 0x22);   // "Error!"
    const infoWin = newWindow.initInfoWindow(str, INFO_BUTTONS.OK);
    if (infoWin.openWindow()) {
        msgBuf = format(G.stringTable.getString(TEXT_GROUP.APP, 0x23), app.hostAddress);   // "Target game in address %s do not answer!"
        infoWin.setBodyLine(0, msgBuf);
        infoWin.setBodyLine(2, G.stringTable.getString(TEXT_GROUP.APP, 0x24));   // "Try another game!"
        app.replaceInfoWindow(infoWin, INFO_WINDOW_MODE.JOIN_FAILED);
        return 0;
    }
    infoWin.destroyInfoWindow();
    crtOperatorDelete(infoWin);
    return 0;
}

// Original: sub_41d700 at 0x41d700
/** Drains received packets from the comm object and dispatches them by packet type. */
export function processCommPackets(app: CApp) {
    // The last chat sender and text (char[0x34] and char[0x68] in the original); a chat message that does not
    // parse keeps what it did not reach.
    let chatSender = "";
    let chatText = "";
    // (only called while there is a comm object)
    let packet = (app.gameComm as GameCommunication).receiveMessagePacket();
    while (packet !== 0) {
        const msgType = packet.getControlMessageType();
        let deletePacket = true;
        switch (msgType) {
            case CONTROL_MSG.START_GAME:
                if (app.isHost === 0) {
                    createNetworkGameWorld(app);
                }
                break;
            case CONTROL_MSG.CHAT:
                if (app.gameScreen !== 0 || app.gameEndScreen !== 0) {
                    const msgPos = NO_MESSAGE_POS;   // pack16(0xffff, 0xffff) in the original: the same -1
                    const chat = packet.readChatMessage();
                    chatSender = chat.senderName ?? chatSender;
                    chatText = chat.text ?? chatText;
                    const chatLine = format("%s: %s", chatSender, chatText);
                    const gameScreen = app.gameScreen;
                    if (gameScreen !== 0) {
                        gameScreen.addMessage(MESSAGE_KIND.CHAT, chatLine, msgPos);
                    }
                    const endScreen = app.gameEndScreen;
                    if (endScreen !== 0) {
                        endScreen.addChatMessage(chatLine, msgPos);
                    }
                }
                break;
            case CONTROL_MSG.TARGETED_CHAT: {
                const gameScreen = app.gameScreen;
                if (gameScreen !== 0) {
                    gameScreen.addChatPacketMessage(packet);
                }
                break;
            }
            case CONTROL_MSG.DROP_PLAYER:
                if (app.isInGame !== 0 && app.world !== 0) {
                    // The original reads the two numbers into 16-bit variables 2 bytes apart, so a missing
                    // second number reads as the high half of the first. dropPlayerById reads only low words.
                    // Original bug: with both numbers missing the original reads stack garbage; 0 here.
                    const [playerId = 0, reasonFlag = playerId >> 16] = packet.readDropPlayerMessage()!;
                    app.world.dropPlayerById(playerId, reasonFlag);
                }
                break;
            case CONTROL_MSG.NOTICE:
            default:
                if (app.newGameScreen !== 0) {
                    app.newGameScreen.handleControlMessage(packet);
                    deletePacket = false;
                } else {
                    const joinScreen = app.joinGameScreen;
                    if (joinScreen !== 0) {
                        joinScreen.handleNetworkPacket(packet);
                        deletePacket = false;
                    }
                }
                break;
        }
        if (deletePacket) {
            packet.destroy(1);
        }
        packet = (app.gameComm as GameCommunication).receiveMessagePacket();
    }
}

// Original: sub_41e140 at 0x41e140
/** Creates the CWorld and players for a hosted or joined game; returns 0 or an error code. */
export function createNetworkGameWorld(app: CApp) {
    if (app.isHost === 0) {
        return createJoinerWorld(app);
    }
    return createHostWorld(app);
}

/**
 * Builds a joiner's world on receipt of START_GAME (step 6 of the session order in CGameCommunication.ts): moves the
 * join screen's player slots to the player list and deletes the screen.
 *
 * Returns 0, or 6 when the world failed.
 *
 * Split from: createNetworkGameWorld (sub_41e140).
 */
function createJoinerWorld(app: CApp): number {
    const str = G.stringTable.getString(TEXT_GROUP.APP, 0x42);   // "Game starting! Building city! Please Wait!"
    app.clearScreen(1, str, 0);
    const world = new CWorld().initJoiningWorld(app.gameComm, 0);
    app.world = world;
    if (world.getInitError() !== 0) {
        return 6;
    }
    (app.world as CWorld).setNotifyCallback(onWorldLoadNotifyPtr, app);
    const slotList = (app.joinGameScreen as CJoinGameScreen).getPlayerSlotList();
    app.playerList.clearItems();
    let entry = slotList.popFirstItem();
    while (entry !== 0) {
        app.playerList.appendItem(entry);
        entry = slotList.popFirstItem();
    }
    if (app.joinGameScreen !== 0) {
        app.joinGameScreen.destroyJoinGameScreen();
        crtOperatorDelete(app.joinGameScreen);
    }
    app.joinGameScreen = 0;
    app.clearScreen(0, 0, 0);
    app.isInGame = 1;
    return 0;
}

/**
 * Builds the host's world (step 6 of the session order in CGameCommunication.ts): tells the servers, sends START_GAME
 * to the players, then issues the map's setup control and a CAddPlayerControl per player, and deletes the new-game
 * screen.
 *
 * Returns 0, 3 when the map did not load or 6 when START_GAME could not be sent.
 *
 * Split from: createNetworkGameWorld (sub_41e140).
 */
function createHostWorld(app: CApp): number {
    const map = (app.newGameScreen as CNewGameScreen).getSelectedMapName(0);
    const mapPath = format("Maps\\%s.map", map);
    tellServersGameStarted(app);
    const str = G.stringTable.getString(TEXT_GROUP.APP, 0x41);   // "Starting game! Building city! Please, wait!"
    app.clearScreen(1, str, 1);
    const startPacket = new CPacket().initPacket();
    startPacket.writeStartGameMessage();
    if (!(app.gameComm as GameCommunication).sendPacket(startPacket)) {   // hosting: there is one
        startPacket.destroy(1);
        return 6;
    }
    const world = new CWorld().initHostWorld(app.gameComm);
    app.world = world;
    world.setNotifyCallback(onWorldLoadNotifyPtr, app);
    // (the original writes the next three lines twice, once per allied-victory value)
    const alliedVictory = (app.newGameScreen as CNewGameScreen).isAlliedVictoryChecked() !== 0 ? 1 : 0;
    const control = new CMapSetupControl();
    const startingMoney = (app.newGameScreen as CNewGameScreen).getStartingMoney();
    const setupControl = control.initMapSetupControl((app.world as CWorld), startingMoney, alliedVictory);
    if (!setupControl.loadMapFile(mapPath)) {
        appendErrorLog("World creation failed!", 1);
        return 3;
    }
    (app.world as CWorld).issueCommand(setupControl);
    crtSleep(1);                                        // a second's pause (the original's; its reason is not known)
    addSetupPlayersToWorld(app);
    if (app.newGameScreen !== 0) {
        app.newGameScreen.destroyNewGameScreen();
        crtOperatorDelete(app.newGameScreen);
    }
    app.newGameScreen = 0;
    app.clearScreen(0, 0, 0);
    return 0;
}

/**
 * Sends LIST_REMOVE through the link when the game is registered and the list server connected, and GAME_STARTED
 * through the list comm, to the licence server.
 *
 * Split from: createNetworkGameWorld (sub_41e140), by way of createHostWorld.
 */
function tellServersGameStarted(app: CApp) {
    const sessionId = (app.newGameScreen as CNewGameScreen).getRegisteredSessionId();
    const gameKey = (app.newGameScreen as CNewGameScreen).getRegisteredGameKey();
    if ((gameKey | 0) !== -1 && (sessionId | 0) !== -1 && app.isListServerConnected()) {
        const serverMsg = new CDatagram().initDatagram();
        serverMsg.buildListRemove(sessionId, gameKey);
        app.listServerLink.enqueuePacket(serverMsg);
    }
    const listMsg = new CDatagram().initDatagram();
    const playerEntries = (app.newGameScreen as CNewGameScreen).getPlayerEntryList();
    // playerEntries is a CGameSetupPlayerList; the count is read from its embedded CList
    const playerCount = playerEntries.items.getSignedCount();
    listMsg.buildGameStarted(playerCount);
    (app.listCommunication as CCListCommunication).queueOutgoingMessage(listMsg);
}

/**
 * Moves the new-game screen's player entries to the player list, issuing a CAddPlayerControl for each.
 *
 * Split from: createNetworkGameWorld (sub_41e140), by way of createHostWorld.
 */
function addSetupPlayersToWorld(app: CApp) {
    const entryList = (app.newGameScreen as CNewGameScreen).getPlayerEntryList();
    app.playerList.clearItems();
    let entry = entryList.popFirstItem();
    while (entry !== 0) {
        const control = new CAddPlayerControl();
        const playerName = entry.getPlayerName();
        const playerId = entry.getPlayerId();
        const addPlayer = control.initAddPlayerControl(playerId, 0, playerName);
        (app.world as CWorld).issueCommand(addPlayer);
        app.playerList.appendItem(entry);
        entry = entryList.popFirstItem();
    }
}
