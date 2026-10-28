// Game screen chat entry: opening and closing the text entry line for chat to all or one player.
// <imports>
import { G } from "../../runtime/globals.ts";
import { cbyte, int16 } from "../../runtime/mem.ts";
import { CPacket, CTextWidget } from "../classes.ts";
import { crtOperatorDelete, format } from "../crt.ts";
import { LIST_OP, WORLD_LIST } from "../ids.ts";
import { FONT } from "../textStyle.ts";
import { HUD } from "./layout.ts";
// </imports>
import type { CGameScreen, CPlayer } from "../classes.ts";

// The recipients of the chat entry (CGameScreen.textEntryMode; -1 while no entry is open): everybody (opened with
// Enter), or the players of message group 1, 2 or 3 (opened with F9, F11 or F12). The value is the key's number,
// which also prefixes a targeted message as "(F%ld)".
export const CHAT_TARGET = { ALL: 0, GROUP_1: 9, GROUP_2: 0xb, GROUP_3: 0xc };

// The message group (CPlayer.getMessageGroup) each chat target addresses. (The original tests the four targets in
// turn.)
const CHAT_TARGET_GROUPS: Record<number, number> = {
    [CHAT_TARGET.ALL]: 0, [CHAT_TARGET.GROUP_1]: 1, [CHAT_TARGET.GROUP_2]: 2, [CHAT_TARGET.GROUP_3]: 3,
};

// Original: sub_40f2b7 at 0x40f2b7
// With no textEntryWidget and cancel == 0 it creates and shows the text-entry CTextWidget; otherwise it closes
// the widget and, when cancel == 0 and the text is not empty, sends the text as CPacket(s) through the comm
// object. textEntryMode selects the recipients. The callers ignore the original's result, so the port returns
// nothing.
/** Opens the chat widget, or closes it and sends the typed text as chat packet(s) unless cancelled. */
export function toggleChatEntry(screen: CGameScreen, cancel: number): void {
    const comm = G.app.getCommObject();
    if (comm === 0) {
        return;
    }

    if (screen.textEntryWidget === 0) {
        if (cancel !== 0) {
            return;
        }
        const widget = new CTextWidget().initTextWidget();
        screen.textEntryWidget = widget;
        if ((widget as CTextWidget | 0) === 0) {
            return;
        }
        widget.configureTextBox(0x65, 0x56, (HUD.minimap.top - 0x1e) | 0, 0x26c, FONT.ARIAL16_BOLD, 0xa);
        (screen.textEntryWidget as CTextWidget).setFocused(1);
        G.app.setFocusedWidget(screen.textEntryWidget);
        screen.textEntryMode = CHAT_TARGET.ALL;
        return;
    }

    G.app.setFocusedWidget(0);
    const text = screen.textEntryWidget.getText();
    // char buffer for sprintf (0x78 bytes in the original stack frame)
    let message = "";
    let packet: CPacket | 0 = 0;                                    // set on every path below before it is read
    if (cancel === 0 && cbyte(text, 0) !== 0) {
        if (!(int16(screen.textEntryMode) > 0)) {
            packet = new CPacket().initPacket();
            if (packet !== 0) {
                packet.writeChatMessage(G.app.getConfig().getPlayerName(), text as string);   // cbyte above already read it
                if (comm.sendPacket(packet) === 0) {
                    if ((packet as CPacket | 0) !== 0) {
                        packet.destroy(1);
                    }
                }
            }
        } else {
            message = format("(F%ld) %s", int16(screen.textEntryMode), text);
            let chatPacket = new CPacket().initPacket();
            packet = chatPacket;
            if (chatPacket !== 0) {
                chatPacket.writeTargetedChatMessage(G.app.getConfig().getPlayerName(), message);
                const players = screen.world.getCategoryList(WORLD_LIST.PLAYERS);
                let player: CPlayer | 0 = players.seek(LIST_OP.FIRST, 0);
                if (player !== 0) {
                    do {
                        let isRecipient = 0;
                        // a player of the target's message group; for a group target only a live one
                        const group = CHAT_TARGET_GROUPS[int16(screen.textEntryMode)];
                        if (group !== undefined && (player.getMessageGroup() & 0xffff) === group &&
                            (group === 0 || player.isAlive() !== 0)) {
                            isRecipient = 1;
                        }
                        if (screen.world.getLocalPlayer() === player) {
                            isRecipient = 1;
                        }
                        // packet is non-zero here: it was tested when created and every replacement is tested too
                        if (isRecipient !== 0 && (packet as CPacket).appendChatRecipientId(player.getPlayerNumber()) === 0) {
                            let cont = 0;                   // 1 = continue with the next player
                            if (comm.sendPacket(packet as CPacket) !== 0) {
                                packet = new CPacket().initPacket();
                                if (packet === 0) {
                                    closeChatEntry(screen);
                                    return;
                                }
                                packet.writeTargetedChatMessage(G.app.getConfig().getPlayerName(), message);
                                if (packet.appendChatRecipientId(player.getPlayerNumber()) !== 0) {
                                    cont = 1;
                                }
                            }
                            if (!cont) {
                                if (packet !== 0) {
                                    packet.destroy(1);
                                }
                                closeChatEntry(screen);
                                return;
                            }
                        }
                        player = players.seek(LIST_OP.NEXT, 0);
                    } while (player !== 0);
                }
                if (packet !== 0 && comm.sendPacket(packet) === 0) {
                    if ((packet as CPacket | 0) !== 0) {
                        packet.destroy(1);
                    }
                }
            }
        }
    }
    closeChatEntry(screen);
}

// Deletes the text-entry widget and marks the chat entry closed. (The original's three copies in toggleChatEntry.)
function closeChatEntry(screen: CGameScreen) {
    const p = screen.textEntryWidget as CTextWidget | 0;
    if (p !== 0) {
        p.destructTextBox();
        crtOperatorDelete(screen.textEntryWidget);
    }
    screen.textEntryWidget = 0;
    screen.textEntryMode = -1;
}

// Original: sub_410ae5 at 0x410ae5
// In network games with no text entry active (textEntryMode < 0), keys 9 / 0xb / 0xc open the text-entry
// CTextWidget addressed to the first other live player of message group 1 / 2 / 3 (WORLD_LIST.PLAYERS), and store
// the key in textEntryMode. The only caller ignores the original's result, so the port returns nothing.
/** In network games opens the chat widget addressed to a player chosen by key 9/0xb/0xc. */
export function openPrivateChatEntry(screen: CGameScreen, keyCode: number): void {
  if (G.app.getCommObject() === 0) {
    return;
  }
  if (!(int16(screen.textEntryMode) < 0)) {
    return;
  }
  const mode = int16(keyCode);
  // The three keys run the same code (one copy per key in the original); they differ only in the message group
  // of the addressee and the x position of the text-entry widget.
  let messageGroup;
  let widgetX;
  if (mode === CHAT_TARGET.GROUP_1) {
    messageGroup = 1;
    widgetX = 0x64;
  } else if (mode === CHAT_TARGET.GROUP_2) {
    messageGroup = 2;
    widgetX = 0x69;
  } else if (mode === CHAT_TARGET.GROUP_3) {
    messageGroup = 3;
    widgetX = 0x69;
  } else {
    return;                                                // no case matched
  }
  if (screen.textEntryWidget !== 0) {
    return;
  }

  // the first live player of the message group
  const players = screen.world.getCategoryList(WORLD_LIST.PLAYERS);
  let player = players.seek(LIST_OP.FIRST, 0);
  if (player !== 0) {
    let found = false;
    if ((player.getMessageGroup() & 0xffff) === messageGroup) {
      if (player.isAlive() !== 0) found = true;
    }
    if (!found) {
      for (;;) {
        player = players.seek(LIST_OP.NEXT, 0);
        if (player === 0) break;
        if ((player.getMessageGroup() & 0xffff) !== messageGroup) continue;
        if (player.isAlive() !== 0) break;
      }
    }
  }
  if (player === 0) {
    return;
  }

  // the local player itself: the next one
  if (screen.world.getLocalPlayer() === player) {
    for (;;) {
      player = players.seek(LIST_OP.NEXT, 0);
      if (player === 0) break;
      if ((player.getMessageGroup() & 0xffff) !== messageGroup) continue;
      if (player.isAlive() !== 0) break;
    }
  }
  if (player === 0) {
    return;
  }

  const widget = new CTextWidget().initTextWidget();
  screen.textEntryWidget = widget;
  if ((widget as CTextWidget | 0) === 0) {
    return;
  }

  widget.configureTextBox(0x5f, widgetX, (HUD.minimap.top + -0x1e) | 0, 0x26c, FONT.ARIAL16_BOLD, 0xa);
  (screen.textEntryWidget as CTextWidget).setFocused(1);
  G.app.setFocusedWidget(screen.textEntryWidget);
  screen.textEntryMode = mode;
}
