// Network game startup: hosting or joining a session, connecting by address or from the command line,
// processing the game comm packets and creating the network game world. (The network's channels are described in
// the header of CGameCommunication.ts.)
// <imports>
import { WM_CLOSE } from "../../host/msgqueue.ts";
import { G } from "../../runtime/globals.ts";
import { highInt16, highUint16, int16, pack16, uint16 } from "../../runtime/mem.ts";
import { PostMessageA, Sleep } from "../../runtime/win32.ts";
import { CAddPlayerControl, CCListCommunication, CCUDPGameCommunication, CCUDPGameServerComm, CDatagram, CInfoWindow, CJoinGameScreen, CMapSetupControl, CNewGameScreen, CONTROL_MSG, CPacket, CStartNetScreen, CWorld, INFO_WINDOW_MODE } from "../classes.ts";
import { cString, crtOperatorDelete, crtSleep, format } from "../crt.ts";
import { MESSAGE_KIND } from "../ids.ts";
import { TEXT_GROUP } from "../textGroups.ts";
import { appendErrorLog } from "../textLog.ts";
import { NET_PORT } from "../sockets.ts";
import { onWorldLoadNotifyPtr } from "./gameSession.ts";
// </imports>
import type { CApp, GameCommunication } from "../classes.ts";

// The peer-to-peer comm's tuning when it is not read from the config: the three resend timeouts (by resend count),
// the keep-alive interval (ms) and the send window (packets in flight).
const DEFAULT_RETRY0_MS = 300;
const DEFAULT_RETRY1_MS = 1000;
const DEFAULT_RETRY2_MS = 2000;
const DEFAULT_KEEPALIVE_MS = 1500;
const DEFAULT_SEND_WINDOW = 2;
// The indices of the config's comm settings (CAppConfig.getCommSetting).
// TODO(r13): move to CAppConfig (P5).
const COMM_SETTING = { RETRY0_MS: 0, RETRY1_MS: 1, RETRY2_MS: 2, KEEPALIVE_MS: 3, SEND_WINDOW: 4 } as const;
const COMM_SETUP_SLEEP_MS = 100;          // the pause after opening the socket

// Original: sub_41c250 at 0x41c250
// Host: create the comm object (server or client, per shouldUseServerComm), start it, then the new-game
// screen. Join: pick a received packet from the game list, check its version against G.versionAndUnlicensedFlag (low word
// a flag, high word the version), then join (CDatagram packet + CJoinGameScreen) or show a CInfoWindow error.
// Returns 0 (ok), 1, 3, 4, 5, 6 or 7.
/** Hosts (comm object + new-game screen) or joins a received game; returns 0 or an error code. */
export function startNetSession(app: CApp, isHost: number) {
    app.joinViaServer = 0;
    app.isHost = isHost;
    if (isHost !== 0) {
        app.isJoinPending = 0;
        app.clearScreen(1, 0, 0);
        if (app.shouldUseServerComm() !== 0) {
            app.gameComm = new CCUDPGameServerComm().initCUDPGameServerComm();
        } else {
            app.gameComm = new CCUDPGameCommunication().initCUDPGameCommunication();
        }
        const comm = app.gameComm;
        if (!comm) {
            // "Game communication creation failed!"
            appendErrorLog("Game communication creation failed!", 1);
            return 3;
        }
        if (comm.openSocket() !== 0) {
            return 4;
        }
        Sleep(COMM_SETUP_SLEEP_MS);
        if (app.shouldUseServerComm() !== 0) {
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
            udpComm.setRetryTimeout(0, DEFAULT_RETRY0_MS);
            udpComm.setRetryTimeout(1, DEFAULT_RETRY1_MS);
            udpComm.setRetryTimeout(2, DEFAULT_RETRY2_MS);
            udpComm.setKeepAliveInterval(DEFAULT_KEEPALIVE_MS);
            udpComm.setSendWindow(DEFAULT_SEND_WINDOW);
            if (udpComm.start(0, NET_PORT.GAME) !== 0) {
                const str = G.stringTable.getString(TEXT_GROUP.APP, 8);   // "Server setup failed!"
                app.clearScreen(1, str, 1);
                return 5;
            }
        }
        if (app.startNetScreen) {
            app.startNetScreen.destroyStartNetScreen();
            crtOperatorDelete(app.startNetScreen);
        }
        app.startNetScreen = 0;
        const newGameScreen = new CNewGameScreen().initNewGameScreen();
        app.newGameScreen = newGameScreen;
        if (!newGameScreen || newGameScreen.loadMapListAndBitmaps() === 0) {
            // "New game display creation failed!"
            appendErrorLog("New game display creation failed!", 1);
            return 6;
        }
        app.clearScreen(0, 0, 0);
        return 0;
    }

    // join path
    const peers = app.gameList;
    let session = peers.getFirstOrNextItem(1);
    if (session && session.isSessionChosen() === 0) {
        for (;;) {
            session = peers.getFirstOrNextItem(0);
            if (!session) {
                break;
            }
            if (session.isSessionChosen() !== 0) {
                break;
            }
        }
    }
    if (!session) {
        return 1;
    }
    // Shared tail (InfoWindow failure): delete it if present, then return 1.
    const discardInfoWindow = (infoWin: CInfoWindow | 0) => {
        if (!infoWin) {
            return 1;
        }
        if (!infoWin) {
            return 1;
        }
        infoWin.releaseSurface();
        crtOperatorDelete(infoWin);
        return 1;
    };
    if (app.kickedGames.isKickedFrom(session) !== 0) {
        // CInfoWindow with strings (9, 9..0xd)
        const newWindow = new CInfoWindow();
        const str = G.stringTable.getString(TEXT_GROUP.APP, 9);   // "Error!"
        const infoWin = newWindow.initInfoWindow(str, 1);
        if (!infoWin || infoWin.openWindow() === 0) {
            return discardInfoWindow(infoWin);
        }
        infoWin.setBodyLine(0, G.stringTable.getString(TEXT_GROUP.APP, 0xa));   // "You have been kicked from this game!"
        infoWin.setBodyLine(1, G.stringTable.getString(TEXT_GROUP.APP, 0xb));   // "You can't join again to this game within"
        infoWin.setBodyLine(2, G.stringTable.getString(TEXT_GROUP.APP, 0xc));   // "next ten minutes!"
        infoWin.setBodyLine(4, G.stringTable.getString(TEXT_GROUP.APP, 0xd));   // "Try another game!"
        app.replaceInfoWindow(infoWin, INFO_WINDOW_MODE.NONE);
        (app.startNetScreen as CStartNetScreen).clearChosenButton();
        return 0;
    }
    // Shared block (version mismatch): CInfoWindow with strings (9, 0xe..0x14)
    const showVersionMismatch = () => {
        const newWindow = new CInfoWindow();
        const str = G.stringTable.getString(TEXT_GROUP.APP, 0xe);   // "Error!"
        const infoWin = newWindow.initInfoWindow(str, 1);
        if (!infoWin || infoWin.openWindow() === 0) {
            return discardInfoWindow(infoWin);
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
    };
    if (uint16(session.getVersionCode()) !== highUint16(G.versionAndUnlicensedFlag)) {
        const nextVersion = highInt16(G.versionAndUnlicensedFlag) + 1;
        if (nextVersion !== int16(session.getVersionCode())) {
            return showVersionMismatch();
        }
        // signed remainder v % 2
        const v = int16(session.getVersionCode());
        const sign = v >> 31;
        if ((sign + ((v ^ sign) & 1)) !== 0) {
            return showVersionMismatch();
        }
        if (uint16(G.versionAndUnlicensedFlag) !== 0) {
            return showVersionMismatch();
        }
        app.joinViaServer = 1;
    }
    // join request packet
    const datagram = new CDatagram().initDatagram();
    if (!datagram) {
        return 1;
    }
    const clientId = (app.listCommunication as CCListCommunication).getClientId();
    const sessionId = session.getSessionId();
    datagram.buildListJoinRequest(sessionId, clientId);
    const sessionHost = session.getHostAddress();
    datagram.setPeerAddress(sessionHost);
    (app.listCommunication as CCListCommunication).queueOutgoingMessage(datagram);
    app.hostAddress = "";
    app.clearScreen(1, 0, 0);
    if (app.startNetScreen) {
        app.startNetScreen.destroyStartNetScreen();
        crtOperatorDelete(app.startNetScreen);
    }
    app.startNetScreen = 0;
    const joinScreen = new CJoinGameScreen().initJoinGameScreen();
    app.joinGameScreen = joinScreen;
    if (!joinScreen || joinScreen.prepareSurfaces() === 0) {
        PostMessageA(G.mainWindow, WM_CLOSE, 0, 0);
        return 7;
    }
    app.isJoinPending = 1;
    app.joinRetryCount = 0;
    return 0;
}

// Original: sub_41c9c3 at 0x41c9c3
// If the host address is set, drops everything up to and including its first '/', creates the client comm
// object and connects to (hostAddress, hostPort); on connect failure, or when the retry counter exceeds 3,
// shows a CInfoWindow. Returns the original's leftover value on each path (the caller ignores it).
/** Creates a client comm object and connects to the host address; shows errors on failure. */
export function tryJoinByAddress(app: CApp) {
    let textBuf = "";
    let result: any = app.hostAddress;
    // Shared tail: delete the InfoWindow, then return.
    const discardInfoWindow = (infoWin: CInfoWindow) => {
        infoWin.releaseSurface();
        crtOperatorDelete(infoWin);
        // UNVERIFIED: the original returns operator delete's leftover value, not representable; the only
        // caller does not read it.
        return;
    };
    if (app.hostAddress !== "") {
        // drop everything up to the first '/'
        const slash = app.hostAddress.indexOf("/");
        if (slash >= 0) {
            app.hostAddress = app.hostAddress.slice(slash + 1);
        }
        if (app.shouldUseServerComm() !== 0) {
            app.gameComm = new CCUDPGameServerComm().initCUDPGameServerComm();
        } else {
            app.gameComm = new CCUDPGameCommunication().initCUDPGameCommunication();
        }
        const comm = app.gameComm;
        if (!comm || comm.openSocket() !== 0) {
            return PostMessageA(G.mainWindow, WM_CLOSE, 0, 0);
        }
        let startError;
        if (app.shouldUseServerComm() !== 0) {
            startError = comm.start(app.hostAddress, int16(app.hostPort));
        } else {
            const udpComm = comm as CCUDPGameCommunication;   // shouldUseServerComm() was 0 when it was created
            udpComm.setRetryTimeout(0, DEFAULT_RETRY0_MS);
            udpComm.setRetryTimeout(1, DEFAULT_RETRY1_MS);
            udpComm.setRetryTimeout(2, DEFAULT_RETRY2_MS);
            udpComm.setKeepAliveInterval(DEFAULT_KEEPALIVE_MS);
            udpComm.setSendWindow(DEFAULT_SEND_WINDOW);
            startError = udpComm.start(app.hostAddress, int16(app.hostPort));
        }
        if (startError !== 0) {
            // connect failed
            app.isJoinPending = 0;
            app.joinViaServer = 0;
            const infoWin = new CInfoWindow().initInfoWindow(G.stringTable.getString(TEXT_GROUP.APP, 0x15), 1);   // "Error!"
            if (infoWin.openWindow() !== 0) {
                textBuf = format(G.stringTable.getString(TEXT_GROUP.APP, 0x16), app.hostAddress);   // "Target game in address %s do not answer!"
                infoWin.setBodyLine(0, textBuf);
                infoWin.setBodyLine(2, G.stringTable.getString(TEXT_GROUP.APP, 0x17));   // "Try another game!"
                return app.replaceInfoWindow(infoWin, INFO_WINDOW_MODE.JOIN_FAILED);
            }
            return discardInfoWindow(infoWin);
        }
        result = 0;
        app.isJoinPending = result;
        app.joinViaServer = result;
    }
    // retry counter
    if (app.joinRetryCount <= 3) {
        return result;
    }
    app.isJoinPending = 0;
    app.joinViaServer = 0;
    const infoWin = new CInfoWindow().initInfoWindow(G.stringTable.getString(TEXT_GROUP.APP, 0x18), 1);   // "Error!"
    if (infoWin.openWindow() !== 0) {
        infoWin.setBodyLine(0, G.stringTable.getString(TEXT_GROUP.APP, 0x19));   // "Can't get game address!"
        infoWin.setBodyLine(2, G.stringTable.getString(TEXT_GROUP.APP, 0x1a));   // "Game list server might be busy!"
        infoWin.setBodyLine(3, G.stringTable.getString(TEXT_GROUP.APP, 0x1b));   // "Try another game!"
        return app.replaceInfoWindow(infoWin, INFO_WINDOW_MODE.JOIN_FAILED);
    }
    return discardInfoWindow(infoWin);
}

// Original: sub_41cd36 at 0x41cd36
// Called from initWindowAndDisplay. Creates the CCListCommunication if missing. hostAddress == 0 (host):
// client comm object configured from CAppConfig, started, then the new-game screen. Otherwise (join): join
// screen, copy hostAddress to this.hostAddress, comm object connected to (hostAddress, NET_PORT.GAME).
// Returns 1 on success, else 0.
/** Hosts (no address) or joins the given host at launch; returns 1 on success. */
export function startNetworkFromCommandLine(app: CApp, hostAddress: string | 0) {
    let msgBuf = "";
    if (app.listCommunication === 0) {
        const listComm = new CCListCommunication().initListCommunication(NET_PORT.LIST_SERVER);
        app.listCommunication = listComm;
        if (!listComm) {
            return 0;
        }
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
        if (!comm) {
            const str = G.stringTable.getString(TEXT_GROUP.APP, 0x1f);   // "Game communication creation failed!"
            appendErrorLog(str, 1);
            return 0;
        }
        if (comm.openSocket() !== 0) {
            return 0;
        }
        Sleep(COMM_SETUP_SLEEP_MS);
        const hostCfg = app.config;
        let r = hostCfg.getCommSetting(COMM_SETTING.RETRY0_MS);
        comm.setRetryTimeout(0, r);
        r = hostCfg.getCommSetting(COMM_SETTING.RETRY1_MS);
        comm.setRetryTimeout(1, r);
        r = hostCfg.getCommSetting(COMM_SETTING.RETRY2_MS);
        comm.setRetryTimeout(2, r);
        r = hostCfg.getCommSetting(COMM_SETTING.KEEPALIVE_MS);
        comm.setKeepAliveInterval(r);
        r = hostCfg.getCommSetting(COMM_SETTING.SEND_WINDOW);
        comm.setSendWindow(r);
        if (comm.start(0, NET_PORT.GAME) !== 0) {
            const str = G.stringTable.getString(TEXT_GROUP.APP, 0x20);   // "Server setup failed!"
            app.clearScreen(1, str, 1);
            return 0;
        }
        const newGameScreen = new CNewGameScreen().initNewGameScreen();
        app.newGameScreen = newGameScreen;
        if (!newGameScreen || newGameScreen.loadMapListAndBitmaps() === 0) {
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
    if (!joinScreen) {
        return 0;
    }
    if (joinScreen.prepareSurfaces() === 0) {
        return 0;
    }
    app.hostAddress = cString(hostAddress);
    const comm = new CCUDPGameCommunication().initCUDPGameCommunication();
    app.gameComm = comm;
    if (!comm) {
        return 0;
    }
    if (comm.openSocket() !== 0) {
        return 0;
    }
    const joinCfg = app.config;
    let r = joinCfg.getCommSetting(COMM_SETTING.RETRY0_MS);
    comm.setRetryTimeout(0, r);
    r = joinCfg.getCommSetting(COMM_SETTING.RETRY1_MS);
    comm.setRetryTimeout(1, r);
    r = joinCfg.getCommSetting(COMM_SETTING.RETRY2_MS);
    comm.setRetryTimeout(2, r);
    r = joinCfg.getCommSetting(COMM_SETTING.KEEPALIVE_MS);
    comm.setKeepAliveInterval(r);
    // Quirk of the original: the send window is read from setting 2 (the third resend timeout) here; the host path
    // above reads SEND_WINDOW.
    r = joinCfg.getCommSetting(COMM_SETTING.RETRY2_MS);
    comm.setSendWindow(r);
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
    const infoWin = newWindow.initInfoWindow(str, 1);
    if (infoWin && infoWin.openWindow() !== 0) {
        msgBuf = format(G.stringTable.getString(TEXT_GROUP.APP, 0x23), app.hostAddress);   // "Target game in address %s do not answer!"
        infoWin.setBodyLine(0, msgBuf);
        infoWin.setBodyLine(2, G.stringTable.getString(TEXT_GROUP.APP, 0x24));   // "Try another game!"
        app.replaceInfoWindow(infoWin, INFO_WINDOW_MODE.JOIN_FAILED);
        return 0;
    }
    if (infoWin) {
        infoWin.releaseSurface();
        crtOperatorDelete(infoWin);
    }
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
                    const msgPos = pack16(0xffff, 0xffff);
                    const chat = packet.readChatMessage();
                    chatSender = chat.senderName ?? chatSender;
                    chatText = chat.text ?? chatText;
                    const chatLine = format("%s: %s", chatSender, chatText);
                    const gameScreen = app.gameScreen;
                    if (gameScreen) {
                        gameScreen.addMessage(MESSAGE_KIND.CHAT, chatLine, msgPos);
                    }
                    const endScreen = app.gameEndScreen;
                    if (endScreen) {
                        endScreen.addChatMessage(chatLine, msgPos);
                    }
                }
                break;
            case CONTROL_MSG.TARGETED_CHAT: {
                const gameScreen = app.gameScreen;
                if (gameScreen) {
                    gameScreen.addChatPacketMessage(packet);
                }
                break;
            }
            case CONTROL_MSG.DROP_PLAYER:
                if (app.isInGame !== 0 && app.world !== 0) {
                    // The original reads the two numbers into 16-bit variables 2 bytes apart, so a missing
                    // second number reads as the high half of the first. dropPlayerById reads only low words.
                    // UNVERIFIED: with both numbers missing the original reads stack garbage; 0 here.
                    const [playerId = 0, reasonFlag = playerId >> 16] = packet.readValuePairMessage()!;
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
                    if (joinScreen) {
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
    return 0;
}

// Original: sub_41e140 at 0x41e140
/** Creates the CWorld and players for a hosted or joined game; returns 0 or an error code. */
export function createNetworkGameWorld(app: CApp) {
    if (app.isHost === 0) {
        const str = G.stringTable.getString(TEXT_GROUP.APP, 0x42);   // "Game starting! Building city! Please Wait!"
        app.clearScreen(1, str, 0);
        const world = new CWorld().initWorldB(app.gameComm, 0);
        app.world = world;
        if (!world) {
            return 5;
        }
        if (world.getInitError() !== 0) {
            return 6;
        }
        (app.world as CWorld).setNotifyCallback(onWorldLoadNotifyPtr, app);
        const slotList = (app.joinGameScreen as CJoinGameScreen).getPlayerSlotList();
        app.playerList.clearItems();
        let entry = slotList.popFirstItem();
        if (entry) {
            do {
                app.playerList.appendItem(entry);
                entry = slotList.popFirstItem();
            } while (entry);
        }
        if (app.joinGameScreen) {
            app.joinGameScreen.destroyJoinGameScreen();
            crtOperatorDelete(app.joinGameScreen);
        }
        app.joinGameScreen = 0;
        app.clearScreen(0, 0, 0);
        app.isInGame = 1;
        return 0;
    }
    const map = (app.newGameScreen as CNewGameScreen).getSelectedMapName(0);
    const mapPath = format("Maps\\%s.map", map);
    const peerId = (app.newGameScreen as CNewGameScreen).getRegisteredPeerId();
    const gameKey = (app.newGameScreen as CNewGameScreen).getRegisteredGameKey();
    if ((gameKey | 0) !== -1 && (peerId | 0) !== -1 && app.isListServerConnected() !== 0) {
        const serverMsg = new CDatagram().initDatagram();
        if (!serverMsg) {
            return 1;
        }
        serverMsg.buildListRemove(peerId, gameKey);
        app.listServerLink.enqueuePacket(serverMsg);
    }
    const listMsg = new CDatagram().initDatagram();
    if (!listMsg) {
        return 1;
    }
    const playerEntries = (app.newGameScreen as CNewGameScreen).getPlayerEntryList();
    // playerEntries is a CGameSetupPlayerList; the count is read from its embedded CList
    const playerCount = playerEntries.items.getSignedCount();
    listMsg.buildGameStarted(playerCount);
    (app.listCommunication as CCListCommunication).queueOutgoingMessage(listMsg);
    const str = G.stringTable.getString(TEXT_GROUP.APP, 0x41);   // "Starting game! Building city! Please, wait!"
    app.clearScreen(1, str, 1);
    const startPacket = new CPacket().initPacket();
    if (!startPacket) {
        return 5;
    }
    startPacket.writeStartGameMessage();
    if ((app.gameComm as GameCommunication).sendPacket(startPacket) === 0) {   // hosting: there is one
        if (startPacket) {
            startPacket.destroy(1);
        }
        return 6;
    }
    const world = new CWorld().initWorld(app.gameComm);
    app.world = world;
    if (!world) {
        appendErrorLog("Game world creation failed!", 1);
        return 2;
    }
    world.setNotifyCallback(onWorldLoadNotifyPtr, app);
    let setupControl;
    if ((app.newGameScreen as CNewGameScreen).isAlliedVictoryChecked() !== 0) {
        const control = new CMapSetupControl();
        const startingMoney = (app.newGameScreen as CNewGameScreen).getStartingMoney();
        setupControl = control.initMapSetupControl((app.world as CWorld), startingMoney, 1);
    } else {
        const control = new CMapSetupControl();
        const startingMoney = (app.newGameScreen as CNewGameScreen).getStartingMoney();
        setupControl = control.initMapSetupControl((app.world as CWorld), startingMoney, 0);
    }
    if (!setupControl || setupControl.loadMapFile(mapPath) === 0) {
        appendErrorLog("World creation failed!", 1);
        return 3;
    }
    (app.world as CWorld).issueCommand(setupControl);
    crtSleep(1);
    const entryList = (app.newGameScreen as CNewGameScreen).getPlayerEntryList();
    app.playerList.clearItems();
    let entry = entryList.popFirstItem();
    if (entry) {
        do {
            const control = new CAddPlayerControl();
            const playerName = entry.getPlayerName();
            const playerId = entry.getPlayerId();
            const addPlayer = control.initAddPlayerControl(playerId, 0, playerName);
            (app.world as CWorld).issueCommand(addPlayer);
            app.playerList.appendItem(entry);
            entry = entryList.popFirstItem();
        } while (entry);
    }
    if (app.newGameScreen) {
        app.newGameScreen.destroyNewGameScreen();
        crtOperatorDelete(app.newGameScreen);
    }
    app.newGameScreen = 0;
    app.clearScreen(0, 0, 0);
    return 0;
}
