// Lobby lists: players, chat lines and messages waiting for acknowledgement.
// <imports>
import { cbyte, int16 } from "../runtime/mem.js";
import { CLobbyChatLine, CLobbyPlayer, CPendingLobbyMessage } from "./classes.ts";
import { strcmp } from "./crt.js";
// </imports>

// Original: sub_436c90 at 0x436c90
// callers pass &CStartNetScreen+0x2bc @0x434627 and &obj+0x13c @0x45e2d5/0x45e310
// Returns the CList count (sub_414d80, ax) sign-extended.
/** Returns the number of unacknowledged packets in the pending-packet list. */
export function countPendingPackets(pendingList) {
    return int16(pendingList.getCount());
}

// Original: sub_436cf0 at 0x436cf0
// Same body as sub_436c90 (ecx = CList; callers pass &CStartNetScreen+0x2a8 @0x43483c/0x4354f4/0x435559 and
// &obj+0x128 @0x45e35d).
/** Returns the number of entries in the lobby player list. */
export function countLobbyPlayers(playerList) {
    return int16(playerList.getCount());
}

// Original: sub_45f400 at 0x45f400
// Ctor: CList init on this. __fastcall (ecx = CList member, see header), plain `ret`. Returns this.
/** Initializes a list of pending reliable network messages and returns it. */
export function initReliableMessageList(list) {
  list.initList();
  return list;
}

// Original: sub_45f416 at 0x45f416
// Dtor: pop every item (deleting dtor on each), then CList destroy. __fastcall (ecx = CList member), plain `ret`.
/** Deletes every pending reliable message in the list, then destroys the list. */
export function destroyReliableMessageList(list) {
  let item = list.navigate(4);
  if (item !== 0) {
    do {
      list.removeCurrent();
      if (item !== 0) {
        item.destroy(1);
      }
      item = list.navigate(4);
    } while (item !== 0);
  }
  list.destroyList();
  return; // eax not set: original returns caller's stale eax (sub_41f2c7 returns "none")
}

// Original: sub_45f460 at 0x45f460
// __thiscall, ret 8: ecx = CList (+0x2bc list), s0/s1 = CPendingLobbyMessage ctor args.
// Returns 1 if the item could not be built, 0 if inserted, 2 if the insert failed (item deleted).
/** Appends a packet awaiting acknowledgement to the pending-packet list. */
export function addPendingPacket(pendingList, packet, sequenceId) {
    let item = new CPendingLobbyMessage().initPendingLobbyMessage(packet, sequenceId);
    if (item === 0) {
        return 1;
    }
    const r = pendingList.insertItem(8, item);
    if ((r & 0xffff) === 1) {
        return 0;
    }
    if (item !== 0) {
        item.destroy(1);
    }
    return 2;
}

// Original: sub_45f4d0 at 0x45f4d0
// __thiscall, ret 4: ecx = CList (+0x2bc list), s0 = CRefItem (key item, consumed: always deleted).
// Walks the list; on the first node for which sub_45f315(node, s0) != 0 the node is unlinked and deleted.
/** Deletes the pending packet matched by an ack packet; the ack packet is always freed. */
export function removeAckedPacket(pendingList, ackPacket) {
    let result = pendingList.navigate(4);
    let item = result;
    if (item !== 0) {
        for (;;) {
            result = item.matchesAckPacket(ackPacket);
            if (result !== 0) {
                if (ackPacket !== 0) {
                    result = ackPacket.destroy(1);
                }
                result = pendingList.removeCurrent();
                if (item !== 0) {
                    result = item.destroy(1);
                }
                return result;
            }
            result = pendingList.navigate(5);
            item = result;
            if (item === 0) break;
        }
    }
    // (eax == ebx == 0 here)
    if (ackPacket !== 0) {
        result = ackPacket.destroy(1);
    }
    return result;
}

// Original: sub_45f540 at 0x45f540
// __fastcall (ecx = CList, +0x2bc list): calls sub_45f350 on every node. Plain ret.
/** Resends every pending packet whose retry timeout has elapsed. */
export function resendDuePackets(pendingList) {
    let result = pendingList.navigate(4);
    let item = result;
    if (item !== 0) {
        do {
            item.resendIfDue();
            result = pendingList.navigate(5);
            item = result;
        } while (item !== 0);
    }
    return result;
}

// Original: sub_45f730 at 0x45f730
// __fastcall: init of the embedded CList at +0x288 (UIObjectsBig.md:578). Returns this.
/** Initializes the embedded chat-line list and returns it. */
export function initChatLineList(chatList) {
    chatList.initList();
    return chatList;
}

// Original: sub_45f746 at 0x45f746
// __fastcall: destroy of the CList at +0x288 — unlink and delete every head node, then sub_41f2c7.
/** Deletes every chat-line item and destroys the list. */
export function destroyChatLineList(chatList) {
    let item = chatList.navigate(4);
    if (item !== 0) {
        do {
            chatList.removeCurrent();
            if (item !== 0) {
                item.destroy(1);
            }
            item = chatList.navigate(4);
        } while (item !== 0);
    }
    chatList.destroyList();
    return; // eax not set: original returns caller's stale eax (0x45f788: ret after sub_41f2c7, which returns none)
}

// Original: sub_45f790 at 0x45f790
// __thiscall, ret 0xc: ecx = CList (+0x288 list), s0 = char* text, s1/s2 = CLobbyChatLine ctor args.
// Appends a new CLobbyChatLine; then trims head nodes while both line totals exceed 10.
// Returns 1 if the item could not be built, 2 if the insert failed, else 0.
/** Appends a word-wrapped chat line and trims old lines to keep at most 10 total. */
export function addChatLine(chatList, text, hdc, messageId) {
    if (!text) {
        return 0;
    }
    if (cbyte(text, 0) === 0) {
        return 0;
    }
    let item = new CLobbyChatLine().initLobbyChatLine(text, hdc, messageId);
    if (item === 0) {
        return 1;
    }
    const r = chatList.insertItem(8, item);
    if ((r & 0xffff) !== 1) {
        if (item !== 0) {
            item.destroy(1);
        }
        return 2;
    }
    if (sumChatLineCounts(chatList, 0) > 0xa) {
        for (;;) {
            if (!(sumChatLineCounts(chatList, 1) > 0xa)) break;
            item = chatList.navigate(4);
            chatList.removeCurrent();
            if (item !== 0) {
                item.destroy(1);
            }
            if (!(sumChatLineCounts(chatList, 0) > 0xa)) break;
        }
    }
    return 0;
}

// Original: sub_45f860 at 0x45f860
// __thiscall, ret 4: ecx = CList (+0x288 list), s0 = skip-first flag. Returns the sum of sub_436dd0
// (CLobbyChatLine line count, +0x130) over the nodes, skipping the head node when s0 != 0.
/** Sums the wrapped line counts of all chat items, optionally skipping the head. */
export function sumChatLineCounts(chatList, skipFirst) {
    let total = 0;
    let item = iterateChatLines(chatList, 1);
    if (skipFirst !== total) {
        if (item === 0) {
            return 0;
        }
        item = iterateChatLines(chatList, total);
    }
    while (item !== 0) {
        total = (total + item.getLineCount()) | 0;
        item = iterateChatLines(chatList, 0);
    }
    return total;
}

// Original: sub_45f8f4 at 0x45f8f4
// __thiscall, ret 4: ecx = CList, s0 = first flag. Returns 0 if the list is empty, else the head
// node item (op 4) when s0 != 0, or the next node item (op 5) when s0 == 0.
/** Returns the head chat item when first is set, else the next one (0 if empty). */
export function iterateChatLines(chatList, first) {
    if ((chatList.getCount() & 0xffff) === 0) {
        return 0;
    }
    let item;
    if (first !== 0) {
        item = chatList.navigate(4);
    } else {
        item = chatList.navigate(5);
    }
    return item;
}

// Original: sub_45f935 at 0x45f935
// __thiscall, ret 4: ecx = CList (+0x288 list), s0 = id. Returns 1 if a CLobbyChatLine node has
// sub_45f9b0(node) (+0x134) == s0, else 0.
/** Returns 1 if a chat item with the given message id is already in the list. */
export function hasChatMessageId(chatList, messageId) {
    let item = iterateChatLines(chatList, 1);
    while (item !== 0) {
        if (item.getMessageId() === messageId) {
            return 1;
        }
        item = iterateChatLines(chatList, 0);
    }
    return 0;
}

// Original: sub_45fab8 at 0x45fab8
// __fastcall: init of the embedded CList at +0x2a8 (UIObjectsBig.md:581). Returns this.
/** Initializes the embedded lobby player list and returns it. */
export function initPlayerList(playerList) {
    playerList.initList();
    return playerList;
}

// Original: sub_45fad0 at 0x45fad0
// __fastcall: destroy of the CList at +0x2a8 — unlink and delete every head node, then sub_41f2c7.
/** Deletes every lobby player item and destroys the list. */
export function destroyPlayerList(playerList) {
    let item = playerList.navigate(4);
    if (item !== 0) {
        do {
            playerList.removeCurrent();
            if (item !== 0) {
                item.destroy(1);
            }
            item = playerList.navigate(4);
        } while (item !== 0);
    }
    playerList.destroyList();
    return; // eax not set: original returns caller's stale eax (0x45fb12: ret after sub_41f2c7, which returns none)
}

// Original: sub_45fb13 at 0x45fb13
// __thiscall, ret 4: ecx = CList (+0x2a8 list), s0 = CLobbyPlayer to insert in name order.
// Finds the first node whose name (sub_436db0) compares > the new item's name (strcmp) and inserts
// before it (mode 4 if it is the head, mode 6 otherwise); appends (mode 8) if none. The item is
// deleted if the insert fails.
/** Inserts a lobby player into the list in name order; deletes it if insertion fails. */
export function insertPlayerSorted(playerList, player) {
    let atHead = 1;
    let result = playerList.navigate(4);
    let item = result;
    let found = false;                                  // (control flow: reached 0x45fb80)
    while (item !== 0) {
        const a = player.getName();
        const b = item.getName();
        result = strcmp(b, a);
        if (result > 0) {
            found = true;
            break;
        }
        atHead = 0;
        result = playerList.navigate(5);
        item = result;
    }
    if (!found) {
        result = playerList.insertItem(8, player);
        if ((result & 0xffff) === 1) {
            return result;
        }
    } else if (atHead !== 0) {
        result = playerList.insertItem(4, player);
        if ((result & 0xffff) === 1) {
            return result;
        }
    } else {
        result = playerList.insertItem(6, player);
        if ((result & 0xffff) === 1) {
            return result;
        }
    }
    if (player !== 0) {
        result = player.destroy(1);
    }
    return result;                                         // 0x45fbb3 -> 0x45fb45..0x45fb4b: ret 0x4
}

// Original: sub_45fbb5 at 0x45fbb5
// __thiscall, ret 4: ecx = CList (+0x2a8 list), s0 = first flag. Returns head item (op 4) when
// s0 != 0, else the next item (op 5).
/** Returns the head lobby player when first is set, else the next one. */
export function iteratePlayerList(playerList, first) {
    if (first !== 0) {
        return playerList.navigate(4);
    }
    return playerList.navigate(5);
}

// Original: sub_45fbe2 at 0x45fbe2
// __thiscall, ret 4: ecx = CList (+0x2a8 list), s0 = message object. Offers s0 to every
// CLobbyPlayer node (sub_45fa40); if none accepts it, builds a new CLobbyPlayer from it and
// inserts it in name order (sub_45fb13).
/** Updates the matching lobby player from a packet, or creates and inserts a new one. */
export function addOrUpdatePlayer(playerList, packet) {
    let msg = packet;
    let result = playerList.navigate(4);
    let item = result;
    while (item !== 0) {
        result = item.updateFromPacket(msg);
        if (result !== 0) {
            msg = 0;
            item = 0;
        } else {
            result = playerList.navigate(5);
            item = result;
        }
    }
    if (msg === 0) {
        return result;
    }
    item = new CLobbyPlayer();
    result = item;
    result = item.initLobbyPlayer(msg);
    item = result;
    if (item !== 0) {
        result = insertPlayerSorted(playerList, item);
        return result;                                     // 0x45fc55 -> 0x45fc2d: ret 0x4
    }
    if (msg !== 0) {
        result = msg.destroy(1);
    }
    return result;
}

// Original: sub_45fc61 at 0x45fc61
// __fastcall (ecx = CList, +0x2a8 list): deletes every node whose sub_45fd10 (+0x70 flag) is 0, then
// clears the flag on all remaining nodes (sub_45fd30). Plain ret.
/** Deletes lobby players not marked present, then clears the mark on the rest. */
export function pruneAbsentPlayers(playerList) {
    let result = playerList.navigate(4);
    let item = result;
    while (item !== 0) {
        result = item.isMarkedPresent();
        if (result === 0) {
            playerList.removeCurrent();
            if (item !== 0) {
                item.destroy(1);
            }
            result = playerList.navigate(4);
            item = result;
        } else {
            result = playerList.navigate(5);
            item = result;
        }
    }
    result = playerList.navigate(4);
    item = result;
    if (item !== 0) {
        do {
            item.clearPresentMark();
            result = playerList.navigate(5);
            item = result;
        } while (item !== 0);
    }
    return result;
}
