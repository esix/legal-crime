// Game screen chat entry: opening and closing the text entry line for chat to all or one player.
// <imports>
import { G } from "../../runtime/globals.ts";
import { cbyte, fieldPtr, int16 } from "../../runtime/mem.ts";
import { CPacket, CTextWidget } from "../classes.ts";
import { crtOperatorDelete, format } from "../crt.ts";
import { LIST_OP, WORLD_LIST } from "../ids.ts";
import { FONT } from "../textStyle.ts";
import { HUD } from "./layout.ts";
// </imports>
import type { CGameScreen, CPlayer } from "../classes.ts";

// Original: sub_40f2b7 at 0x40f2b7
// With no textEntryWidget and cancel == 0 it creates and shows the text-entry CTextWidget; otherwise it closes
// the widget and, when cancel == 0 and the text is not empty, sends the text as CPacket(s) through the comm
// object. textEntryMode selects the recipients.
/** Opens the chat widget, or closes it and sends the typed text as chat packet(s) unless cancelled. */
export function toggleChatEntry(screen: CGameScreen, cancel: number) {
    const comm = G.app.getCommObject();
    if (comm === 0) {
        return 0;
    }

    if (screen.textEntryWidget === 0) {
        if (cancel !== 0) {
            return fieldPtr(screen, 0x93c);
        }
        const widget = new CTextWidget().initTextWidget();
        screen.textEntryWidget = widget;
        if ((widget as CTextWidget | 0) === 0) {
            return fieldPtr(screen, 0x93c);
        }
        widget.configureTextBox(0x65, 0x56, (HUD.minimap.top - 0x1e) | 0, 0x26c, FONT.ARIAL16_BOLD, 0xa);
        (screen.textEntryWidget as CTextWidget).setFocused(1);
        G.app.setFocusedWidget(screen.textEntryWidget);
        screen.textEntryMode = 0;
        return screen;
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
                        const mode = int16(screen.textEntryMode);
                        if (mode === 0) {
                            if ((player.getMessageGroup() & 0xffff) === 0) {
                                isRecipient = 1;
                            }
                        } else if (mode === 9) {
                            if ((player.getMessageGroup() & 0xffff) === 1 && player.isAlive() !== 0) {
                                isRecipient = 1;
                            }
                        } else if (mode === 0xb) {
                            if ((player.getMessageGroup() & 0xffff) === 2 && player.isAlive() !== 0) {
                                isRecipient = 1;
                            }
                        } else if (mode === 0xc) {
                            if ((player.getMessageGroup() & 0xffff) === 3 && player.isAlive() !== 0) {
                                isRecipient = 1;
                            }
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
                                    // same cleanup as at the end
                                    const p = screen.textEntryWidget as CTextWidget | 0;
                                    if (p !== 0) {
                                        p.destructTextBox();
                                        crtOperatorDelete(screen.textEntryWidget);
                                    }
                                    screen.textEntryWidget = 0;
                                    screen.textEntryMode = -1;
                                    return screen;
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
                                const p = screen.textEntryWidget as CTextWidget | 0;
                                if (p !== 0) {
                                    p.destructTextBox();
                                    crtOperatorDelete(screen.textEntryWidget);
                                }
                                screen.textEntryWidget = 0;
                                screen.textEntryMode = -1;
                                return screen;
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

    const p = screen.textEntryWidget as CTextWidget | 0;
    if (p !== 0) {
        p.destructTextBox();
        crtOperatorDelete(screen.textEntryWidget);
    }
    screen.textEntryWidget = 0;
    screen.textEntryMode = -1;
    return screen;
}

// Original: sub_410ae5 at 0x410ae5
// In network games with no text entry active (textEntryMode < 0), keys 9 / 0xb / 0xc open the text-entry
// CTextWidget addressed to the first other live player of message group 1 / 2 / 3 (WORLD_LIST.PLAYERS), and store
// the key in textEntryMode.
/** In network games opens the chat widget addressed to a player chosen by key 9/0xb/0xc. */
export function openPrivateChatEntry(screen: CGameScreen, keyCode: number) {
  let retVal: any = G.app.getCommObject();   // any: the comm object, then players, widgets and numbers
  if (retVal === 0) {
    return retVal;
  }
  if (!(int16(screen.textEntryMode) < 0)) {
    return retVal;
  }
  retVal = int16(keyCode);
  // The three keys run the same code (one copy per key in the original); they differ only in the message group
  // of the addressee and the x position of the text-entry widget.
  let messageGroup;
  let widgetX;
  if (retVal === 9) {
    messageGroup = 1;
    widgetX = 0x64;
  } else if (retVal === 0xb) {
    messageGroup = 2;
    widgetX = 0x69;
  } else if (retVal === 0xc) {
    messageGroup = 3;
    widgetX = 0x69;
  } else {
    return retVal;                                         // no case matched
  }
  const mode = retVal;
  if (screen.textEntryWidget !== 0) {
    return retVal;
  }

  // the first live player of the message group
  const players = screen.world.getCategoryList(WORLD_LIST.PLAYERS);
  let player = players.seek(LIST_OP.FIRST, 0);
  retVal = player;
  if (player !== 0) {
    let found = false;
    retVal = player.getMessageGroup();
    if ((retVal & 0xffff) === messageGroup) {
      retVal = player.isAlive();
      if (retVal !== 0) found = true;
    }
    if (!found) {
      for (;;) {
        player = players.seek(LIST_OP.NEXT, 0);
        retVal = player;
        if (player === 0) break;
        retVal = player.getMessageGroup();
        if ((retVal & 0xffff) !== messageGroup) continue;
        retVal = player.isAlive();
        if (retVal !== 0) break;
      }
    }
  }
  if (player === 0) {
    return retVal;                                         // the list call result
  }

  // the local player itself: the next one
  retVal = screen.world.getLocalPlayer();
  if (retVal === player) {
    for (;;) {
      player = players.seek(LIST_OP.NEXT, 0);
      retVal = player;
      if (player === 0) break;
      retVal = player.getMessageGroup();
      if ((retVal & 0xffff) !== messageGroup) continue;
      retVal = player.isAlive();
      if (retVal !== 0) break;
    }
  }
  if (player === 0) {
    return retVal;                                         // the list call result
  }

  const widget = new CTextWidget().initTextWidget();
  retVal = widget;
  screen.textEntryWidget = widget;
  if ((widget as CTextWidget | 0) === 0) {
    return retVal;                                         // operator new / ctor result
  }

  widget.configureTextBox(0x5f, widgetX, (HUD.minimap.top + -0x1e) | 0, 0x26c, FONT.ARIAL16_BOLD, 0xa);
  (screen.textEntryWidget as CTextWidget).setFocused(1);
  retVal = G.app.setFocusedWidget(screen.textEntryWidget);
  screen.textEntryMode = mode;
  return retVal;                                           // the setFocusedWidget result
}
