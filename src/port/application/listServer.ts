// List-server connection: draining and dispatching the list-comm packets, and the per-tick announce,
// keep-alive and housekeeping of the menu screens.
// See also: CCListCommunication (the socket and queues), CListServerLink (reliable sends), the network map in
// CGameCommunication.ts.
// <imports>
import { G } from "../../runtime/globals.ts";
import { int16 } from "../../runtime/mem.ts";
import { CCListCommunication, CDatagram, CInfoWindow, DATAGRAM_TYPE, INFO_WINDOW_MODE, LIST_RECORD_KIND, VERSION_STRING } from "../classes.ts";
import { crtOperatorDelete, format, memmove } from "../crt.ts";
import { readTickCount } from "../gameTime.ts";
import { TEXT_GROUP } from "../textGroups.ts";
// </imports>
import type { CApp } from "../classes.ts";

// The SERVER_LOGIN is retried every ANNOUNCE_RETRY_MS while the list-server link is not connected; the housekeeping
// (kicked-game expiry, server reachability, join retries) runs every HOUSEKEEPING_PERIOD_MS.
const ANNOUNCE_RETRY_MS = 2000;
const HOUSEKEEPING_PERIOD_MS = 5000;

// The info windows of the licence messages (the original writes the four out one after another): the title string,
// the body lines (line index, TEXT_GROUP.APP string) and what the OK button does.
// (A function, so that the constants are read when it runs, not while the modules load.)
const licenceWindows = () => [
    {
        type: DATAGRAM_TYPE.LICENCE_IN_USE, title: 0x30,             // "Alert!"
        lines: [[0, 0x31], [1, 0x32], [4, 0x33]],   // "There is already instance of game which has" / "same license number as you." / "License permits only one instance of game."
        mode: INFO_WINDOW_MODE.QUIT,
    },
    {
        type: DATAGRAM_TYPE.LICENCE_INVALID, title: 0x34,            // "Alert!"
        lines: [[0, 0x35], [3, 0x36], [4, 0x37]],   // "Your game license is invalid!" / "Please, contact your license reseller." / "Or our web site http://www.byteenchanters.net"
        mode: INFO_WINDOW_MODE.QUIT,
    },
    {
        type: DATAGRAM_TYPE.LICENCE_NOT_FOUND, title: 0x38,          // "Alert!"
        lines: [[0, 0x39], [1, 0x3a], [4, 0x3b]],   // "Can't find your license!" / "Network game requires that you have obtained lic..." / "Contact your reseller or sales@byteenchanters.co..."
        mode: INFO_WINDOW_MODE.BACK_TO_MAIN_MENU,
    },
    {
        type: DATAGRAM_TYPE.LICENCE_UNVERIFIED, title: 0x3c,         // "Alert!"
        lines: [[0, 0x3d], [1, 0x3e], [2, 0x3f], [4, 0x40]],   // "Can't verify your license!" / "Make sure that you have access to internet." / "Firewall may prevent also your access to our ser..." / "Check our web site http://www.byteenchanters.net"
        mode: INFO_WINDOW_MODE.BACK_TO_MAIN_MENU,
    },
];


// Original: sub_419a92 at 0x419a92
// (The original returns the start-net screen's resend result, or 0; no caller reads it.)
/** Per-tick update of menu screens, server announce/keep-alive and the 5-second housekeeping. */
export function tickMenusAndNetwork(app: CApp): void {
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
                const listServerAddr = app.listCommunication.findFirstActiveListServerAddress();
                if (listServerAddr) {
                    memmove(app.listServerLink.getServerAddress(), listServerAddr, 0x10);
                    let packet = new CDatagram().initDatagram();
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
        netScreen.resendPendingMessages();
    }
}

// Original: sub_41d8f0 at 0x41d8f0
// Finally runs tickMenusAndNetwork.
/** Drains list-comm packets, dispatching each by type to screens, lists and info windows. */
export function dispatchListCommPackets(app: CApp): void {
    let message: CDatagram | 0;                        // the current incoming message
    message = (app.listCommunication as CCListCommunication).popIncomingMessage();

    while (message !== 0) {
        let deletePacket = false;
        const msgType = message.getMessageType();
        if (msgType === DATAGRAM_TYPE.HOST_ADDRESS) {
            const server = message.readHostAddress();
            if (server !== null) {
                app.hostAddress = server.host;
                app.hostPort = server.port;
            }
            const pkt = message;
            pkt.destroy(1);
        } else if (msgType === DATAGRAM_TYPE.GAME_DELETED) {
            showGameDeletedWindow(app);
        } else if (msgType === DATAGRAM_TYPE.VERSION_TOO_OLD) {
            showVersionTooOldWindow(app);
            deletePacket = true;
        } else if (licenceWindows().some((w) => w.type === msgType)) {
            const licenceWindow = licenceWindows().find((w) => w.type === msgType)!;
            showLicenceWindow(app, licenceWindow);
        } else if (msgType === DATAGRAM_TYPE.LIST_RECORD || msgType === DATAGRAM_TYPE.LIST_REMOVE) {
            const subType = message.readListRecordKind();
            if (subType === null) {
                deletePacket = true;
            } else {
                const listKind = int16(subType);
                if (listKind === LIST_RECORD_KIND.GAME_SESSION) {
                    app.gameList.handleGameListPacket(message);
                } else if (listKind === LIST_RECORD_KIND.SERVER_ENTRY) {
                    app.serverList.handleServerListPacket(message);
                } else {
                    deletePacket = true;
                }
            }
        } else if (msgType === DATAGRAM_TYPE.SERVER_PRESENCE) {
            handleServerPresence(app, message);
        } else if (msgType === DATAGRAM_TYPE.GAME_REGISTERED) {
            if (app.newGameScreen !== 0) {
                app.newGameScreen.handleRegistrationMessage(message);
            }
        } else if (msgType === DATAGRAM_TYPE.SERVER_ACK) {
            app.listServerLink.handleServerReply(message);
        } else {
            if (app.newGameScreen !== 0) {
                app.newGameScreen.handleRegistrationMessage(message);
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
            const pkt = message;
            pkt.destroy(1);
        }
        message = (app.listCommunication as CCListCommunication).popIncomingMessage();
    }

    tickMenusAndNetwork(app);
}

// Helper (not an original function): the shared tail of the info windows that did not open: deletes the new window.
function discardNewInfoWindow(infoWin: CInfoWindow | 0) {
    if (infoWin !== 0) {
        infoWin.destroyInfoWindow();
        crtOperatorDelete(infoWin);
    }
}

// Helper (not an original function): deletes the open info window and clears the pointer.
function deleteInfoWindow(app: CApp) {
    const openWindow = app.infoWindow;
    if (openWindow) {
        (app.infoWindow as CInfoWindow).destroyInfoWindow();
        crtOperatorDelete(app.infoWindow);
    }
    app.infoWindow = 0;
}

// Helper (not an original function): a new CInfoWindow with the title string TEXT_GROUP.APP / strId and an OK button.
function newInfoWindow(strId: number) {
    return new CInfoWindow().initInfoWindow(G.stringTable.getString(TEXT_GROUP.APP, strId), 1);
}

// Helper (not an original function): GAME_DELETED: the error window, while a join is pending.
function showGameDeletedWindow(app: CApp) {
    if (app.isJoinPending !== 0) {
        const win = newInfoWindow(0x27);             // "Error!"
        if (win && win.openWindow() !== 0) {
            win.setBodyLine(0, G.stringTable.getString(TEXT_GROUP.APP, 0x28));   // "Selected game is deleted!"
            win.setBodyLine(2, G.stringTable.getString(TEXT_GROUP.APP, 0x29));   // "Try another game!"
            app.replaceInfoWindow(win, INFO_WINDOW_MODE.JOIN_FAILED);
        } else {
            discardNewInfoWindow(win);
        }
    }
}

// Helper (not an original function): VERSION_TOO_OLD: the error window, whose OK button quits, unless a window is open.
function showVersionTooOldWindow(app: CApp) {
    if (app.infoWindow === 0) {
        const win = newInfoWindow(0x2a);             // "Error!"
        if (win && win.openWindow() !== 0) {
            win.setBodyLine(0, G.stringTable.getString(TEXT_GROUP.APP, 0x2b));   // "Your game version is too old!"
            const fmt = G.stringTable.getString(TEXT_GROUP.APP, 0x2c);   // "This version (%s) is not supported anymore!"
            const textBuf = format(fmt, VERSION_STRING);
            win.setBodyLine(1, textBuf);
            win.setBodyLine(3, G.stringTable.getString(TEXT_GROUP.APP, 0x2d));   // "Your must update your game before you may play a..."
            win.setBodyLine(4, G.stringTable.getString(TEXT_GROUP.APP, 0x2e));   // "Get current version from our www server."
            win.setBodyLine(5, G.stringTable.getString(TEXT_GROUP.APP, 0x2f));   // "http://www.byteenchanters.net"
            app.replaceInfoWindow(win, INFO_WINDOW_MODE.QUIT);
        } else {
            if (win) {
                win.destroyInfoWindow();
                crtOperatorDelete(win);
            }
        }
    }
}

// Helper (not an original function): a licence message (licenceWindows): its window replaces the open one.
function showLicenceWindow(app: CApp, licenceWindow: ReturnType<typeof licenceWindows>[number]) {
    deleteInfoWindow(app);
    const win = newInfoWindow(licenceWindow.title);
    if (win && win.openWindow() !== 0) {
        for (const [line, stringId] of licenceWindow.lines) {
            win.setBodyLine(line, G.stringTable.getString(TEXT_GROUP.APP, stringId));
        }
        app.replaceInfoWindow(win, licenceWindow.mode);
    } else {
        discardNewInfoWindow(win);
    }
}

// Helper (not an original function): SERVER_PRESENCE, the answer to SERVER_LOGIN (step 3 of the session order in
// CGameCommunication.ts): an online status shows the player count on the start-net screen and connects the list server
// link, whose address becomes the sender's. The link then handles the reply.
function handleServerPresence(app: CApp, message: CDatagram) {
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
}
