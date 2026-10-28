// Lobby / list-server connection: draining and dispatching the list-comm packets, and the per-tick announce,
// keep-alive and housekeeping of the menu screens.
// See also: CCListCommunication (the socket and queues), CListServerLink (reliable sends), the network map in
// CGameCommunication.ts.
// <imports>
import { G } from "../../runtime/globals.ts";
import { int16 } from "../../runtime/mem.ts";
import { CCListCommunication, CDatagram, CInfoWindow, DATAGRAM_TYPE, INFO_WINDOW_MODE, LIST_RECORD_KIND, handleNewGameScreenMessage } from "../classes.ts";
import { crtOperatorDelete, format, memmove } from "../crt.ts";
import { readTickCount } from "../gameTime.ts";
import { TEXT_GROUP } from "../textGroups.ts";
// </imports>
import type { CApp } from "../classes.ts";

// The SERVER_LOGIN is retried every ANNOUNCE_RETRY_MS while the list-server link is not connected; the housekeeping
// (kicked-game expiry, server reachability, join retries) runs every HOUSEKEEPING_PERIOD_MS.
const ANNOUNCE_RETRY_MS = 2000;
const HOUSEKEEPING_PERIOD_MS = 5000;

// Read-only string used in the message-9 info window (the tail of the game title).
const MSG9_NAME_STRING = ": Дон Капоне»";

// Original: sub_419a92 at 0x419a92
/** Per-tick update of menu screens, server announce/keep-alive and the 5-second housekeeping. */
export function tickMenusAndNetwork(app: CApp) {
    const now = readTickCount() | 0;
    if (app.newGameScreen) {
        app.newGameScreen.updateNetworkAnnouncements();
    }
    if (app.joinGameScreen) {
        app.joinGameScreen.updateJoinHandshake();
    }

    if (app.listCommunication !== 0) {
        if (app.listServerLink.isConnected() === 0) {
            const tick = readTickCount() | 0;
            const nextAnnounce = (app.lastAnnounceTick + ANNOUNCE_RETRY_MS) | 0;
            if (tick > nextAnnounce) {
                const peerAddr = app.listCommunication.findFirstActivePeerAddress();
                if (peerAddr) {
                    memmove(app.listServerLink.getServerAddress(), peerAddr, 0x10);
                    let packet = new CDatagram().initDatagram();
                    if (packet) {
                        const locationName = app.config.getLocationName();
                        const playerName = app.config.getPlayerName();
                        const clientId = app.listCommunication.getClientId();
                        // arguments are evaluated last to first, as in the original
                        const licenceId = app.listCommunication.getLicenceId();
                        packet.buildServerLogin(licenceId, clientId, playerName, locationName);
                        app.listServerLink.enqueuePacket(packet);
                        app.lastAnnounceTick = readTickCount() | 0;
                    }
                }
            }
        }
        app.listServerLink.updateQueue();
    }

    if (((app.lastHousekeepingTick + HOUSEKEEPING_PERIOD_MS) | 0) < now) {
        app.kickedGames.expireOldEntries();
        if (app.startNetScreen) {
            app.startNetScreen.checkServerReachable();
        }
        if (app.joinGameScreen !== 0 && app.isJoinPending !== 0) {
            app.joinRetryCount = (app.joinRetryCount + 1) | 0;
        }
        app.lastHousekeepingTick = now;
        if (G.housekeepingCounter > 4) {
            G.housekeepingCounter = 0;
        }
        G.housekeepingCounter = (G.housekeepingCounter + 1) | 0;
    }
    const netScreen = app.startNetScreen;
    if (netScreen) {
        return netScreen.resendPendingMessages();
    }
    return netScreen;
}

// Original: sub_41d8f0 at 0x41d8f0
// Finally runs tickMenusAndNetwork.
/** Drains list-comm packets, dispatching each by type to screens, lists and info windows. */
export function dispatchListCommPackets(app: CApp) {
    let message: any = 0;                              // the current incoming message (a CDatagram), or 0
    let infoWin: CInfoWindow | 0 = 0;                  // info window under construction
    let textBuf = "";
    let more = (message = (app.listCommunication as CCListCommunication).popIncomingMessage()) !== 0;

    // delete infoWin if it exists
    const discardNewInfoWindow = () => {
        if (infoWin !== 0) {
            if ((infoWin as CInfoWindow | 0) !== 0) {
                infoWin.releaseSurface();
                crtOperatorDelete(infoWin);
            }
        }
    };

    // delete the open info window and clear the pointer
    const deleteInfoWindow = () => {
        const openWindow = app.infoWindow;
        if (openWindow) {
            (app.infoWindow as CInfoWindow).releaseSurface();
            crtOperatorDelete(app.infoWindow);
        }
        app.infoWindow = 0;
    };

    // new CInfoWindow with the title string TEXT_GROUP.APP / strId and an OK button
    const newInfoWindow = (strId: number) => {
        let win = new CInfoWindow();
        const str = G.stringTable.getString(TEXT_GROUP.APP, strId);
        win = win.initInfoWindow(str, 1);
        return win;
    };

    while (more) {
        let deletePacket = false;
        const msgType = message.getMessageType();
        if (msgType === DATAGRAM_TYPE.HOST_ADDRESS) {
            const server = message.readHostAddress();
            if (server !== null) {
                app.hostAddress = server.host;
                app.hostPort = server.port;
            }
            if (message !== 0) {
                const pkt = message;
                pkt.destroy(1);
            }
        } else if (msgType === DATAGRAM_TYPE.GAME_DELETED) {
            if (app.isJoinPending !== 0) {
                const win = newInfoWindow(0x27);             // "Error!"
                infoWin = win;
                if (win && win.openWindow() !== 0) {
                    win.setBodyLine(0, G.stringTable.getString(TEXT_GROUP.APP, 0x28));   // "Selected game is deleted!"
                    win.setBodyLine(2, G.stringTable.getString(TEXT_GROUP.APP, 0x29));   // "Try another game!"
                    app.replaceInfoWindow(win, INFO_WINDOW_MODE.JOIN_FAILED);
                } else {
                    discardNewInfoWindow();
                }
            }
        } else if (msgType === DATAGRAM_TYPE.VERSION_TOO_OLD) {
            if (app.infoWindow === 0) {
                const win = newInfoWindow(0x2a);             // "Error!"
                if (win && win.openWindow() !== 0) {
                    win.setBodyLine(0, G.stringTable.getString(TEXT_GROUP.APP, 0x2b));   // "Your game version is too old!"
                    const fmt = G.stringTable.getString(TEXT_GROUP.APP, 0x2c);   // "This version (%s) is not supported anymore!"
                    textBuf = format(fmt, MSG9_NAME_STRING);
                    win.setBodyLine(1, textBuf);
                    win.setBodyLine(3, G.stringTable.getString(TEXT_GROUP.APP, 0x2d));   // "Your must update your game before you may play a..."
                    win.setBodyLine(4, G.stringTable.getString(TEXT_GROUP.APP, 0x2e));   // "Get current version from our www server."
                    win.setBodyLine(5, G.stringTable.getString(TEXT_GROUP.APP, 0x2f));   // "http://www.byteenchanters.net"
                    app.replaceInfoWindow(win, INFO_WINDOW_MODE.QUIT);
                } else {
                    if (win) {
                        win.releaseSurface();
                        crtOperatorDelete(win);
                    }
                }
            }
            deletePacket = true;
        } else if (msgType === DATAGRAM_TYPE.LICENCE_IN_USE) {
            deleteInfoWindow();
            const win = newInfoWindow(0x30);             // "Alert!"
            infoWin = win;
            if (win && win.openWindow() !== 0) {
                win.setBodyLine(0, G.stringTable.getString(TEXT_GROUP.APP, 0x31));   // "There is already instance of game which has"
                win.setBodyLine(1, G.stringTable.getString(TEXT_GROUP.APP, 0x32));   // "same license number as you."
                win.setBodyLine(4, G.stringTable.getString(TEXT_GROUP.APP, 0x33));   // "License permits only one instance of game."
                app.replaceInfoWindow(win, INFO_WINDOW_MODE.QUIT);
            } else {
                discardNewInfoWindow();
            }
        } else if (msgType === DATAGRAM_TYPE.LICENCE_INVALID) {
            deleteInfoWindow();
            const win = newInfoWindow(0x34);             // "Alert!"
            infoWin = win;
            if (win && win.openWindow() !== 0) {
                win.setBodyLine(0, G.stringTable.getString(TEXT_GROUP.APP, 0x35));   // "Your game license is invalid!"
                win.setBodyLine(3, G.stringTable.getString(TEXT_GROUP.APP, 0x36));   // "Please, contact your license reseller."
                win.setBodyLine(4, G.stringTable.getString(TEXT_GROUP.APP, 0x37));   // "Or our web site http://www.byteenchanters.net"
                app.replaceInfoWindow(win, INFO_WINDOW_MODE.QUIT);
            } else {
                discardNewInfoWindow();
            }
        } else if (msgType === DATAGRAM_TYPE.LICENCE_NOT_FOUND) {
            deleteInfoWindow();
            const win = newInfoWindow(0x38);             // "Alert!"
            infoWin = win;
            if (win && win.openWindow() !== 0) {
                win.setBodyLine(0, G.stringTable.getString(TEXT_GROUP.APP, 0x39));   // "Can't find your license!"
                win.setBodyLine(1, G.stringTable.getString(TEXT_GROUP.APP, 0x3a));   // "Network game requires that you have obtained lic..."
                win.setBodyLine(4, G.stringTable.getString(TEXT_GROUP.APP, 0x3b));   // "Contact your reseller or sales@byteenchanters.co..."
                app.replaceInfoWindow(win, INFO_WINDOW_MODE.BACK_TO_MAIN_MENU);
            } else {
                discardNewInfoWindow();
            }
        } else if (msgType === DATAGRAM_TYPE.LICENCE_UNVERIFIED) {
            deleteInfoWindow();
            const win = newInfoWindow(0x3c);             // "Alert!"
            infoWin = win;
            if (win && win.openWindow() !== 0) {
                win.setBodyLine(0, G.stringTable.getString(TEXT_GROUP.APP, 0x3d));   // "Can't verify your license!"
                win.setBodyLine(1, G.stringTable.getString(TEXT_GROUP.APP, 0x3e));   // "Make sure that you have access to internet."
                win.setBodyLine(2, G.stringTable.getString(TEXT_GROUP.APP, 0x3f));   // "Firewall may prevent also your access to our ser..."
                win.setBodyLine(4, G.stringTable.getString(TEXT_GROUP.APP, 0x40));   // "Check our web site http://www.byteenchanters.net"
                app.replaceInfoWindow(win, INFO_WINDOW_MODE.BACK_TO_MAIN_MENU);
            } else {
                discardNewInfoWindow();
            }
        } else if (msgType === DATAGRAM_TYPE.LIST_RECORD || msgType === DATAGRAM_TYPE.LIST_REMOVE) {
            const subType = message.readListRecordKind();
            if (subType === null) {
                deletePacket = true;
            } else {
                const listKind = int16(subType);
                if (listKind === LIST_RECORD_KIND.GAME_SESSION) {
                    app.gameList.handleGameListPacket(message);
                } else if (listKind === LIST_RECORD_KIND.SERVER_ENTRY) {
                    app.serverList.processGameListPacket(message);
                } else {
                    deletePacket = true;
                }
            }
        } else if (msgType === DATAGRAM_TYPE.SERVER_PRESENCE) {
            const reply = message.readServerPresence();
            if (reply !== null) {
                if (int16(reply.status) === 1) {                // online
                    const netScreen = app.startNetScreen;
                    if (netScreen) {
                        netScreen.setOnlinePlayerCount(reply.count);
                    }
                    if (app.listServerLink.isConnected() === 0) {
                        app.listServerLink.markConnected();
                        const blk = app.listServerLink.getServerAddress();
                        message.copyPeerAddressTo(blk);
                    }
                }
                app.listServerLink.handleServerReply(message);
            }
        } else if (msgType === DATAGRAM_TYPE.GAME_REGISTERED) {
            if (app.newGameScreen !== 0) {
                handleNewGameScreenMessage(app.newGameScreen, message);
            }
        } else if (msgType === DATAGRAM_TYPE.SERVER_ACK) {
            app.listServerLink.handleServerReply(message);
        } else {
            if (app.newGameScreen !== 0) {
                handleNewGameScreenMessage(app.newGameScreen, message);
            } else {
                const netScreen = app.startNetScreen;
                if (netScreen) {
                    netScreen.handleNetworkPacket(message);
                } else {
                    deletePacket = true;
                }
            }
        }
        if (deletePacket) {
            if (message !== 0) {
                const pkt = message;
                pkt.destroy(1);
            }
        }
        more = (message = (app.listCommunication as CCListCommunication).popIncomingMessage()) !== 0;
    }

    return tickMenusAndNetwork(app);
}
