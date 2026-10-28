// Lobby lists: players, chat lines and messages waiting for acknowledgement.
// The lobby lists are plain CList members of CStartNetScreen (lobbyPlayers, chatLines, pendingMessages); the
// original's helpers for them are functions on such a CList, not methods of a class of their own, so they are free
// functions here that take the list as their first argument.
// <imports>
import { cbyte, int16 } from "../runtime/mem.ts";
import { CLobbyChatLine, CLobbyPlayer, CPendingLobbyMessage } from "./classes.ts";
import { strcmp } from "./crt.ts";
import { LIST_INSERT } from "./ids.ts";
// </imports>
import type { CDatagram, CList } from "./classes.ts";

// Original: sub_436c90 at 0x436c90
/** Returns the number of unacknowledged packets in the pending-packet list. */
export function countPendingPackets(pendingList: CList<CPendingLobbyMessage>): number {
    return int16(pendingList.getCount());
}

// Original: sub_436cf0 at 0x436cf0
// Same body as sub_436c90.
/** Returns the number of entries in the lobby player list. */
export function countLobbyPlayers(playerList: CList<CLobbyPlayer>): number {
    return int16(playerList.getCount());
}

// Original: sub_45f400 at 0x45f400
/** Initializes a list of pending reliable network messages and returns it. */
export function initReliableMessageList(list: CList<CPendingLobbyMessage>): CList<CPendingLobbyMessage> {
  list.initList();
  return list;
}

// Original: sub_45f416 at 0x45f416
/** Deletes every pending reliable message in the list, then destroys the list. */
export function destroyReliableMessageList(list: CList<CPendingLobbyMessage>): void {
  let item = list.moveFirst();
  if (item !== 0) {
    do {
      list.removeCurrent();
      if ((item as CPendingLobbyMessage | 0) !== 0) {
        item.destroy(1);
      }
      item = list.moveFirst();
    } while (item !== 0);
  }
  list.destroyList();
  return; // the original returns a stale value
}

// Original: sub_45f460 at 0x45f460
// Returns 1 if the item could not be built, 0 if inserted, 2 if the insert failed (item deleted).
/** Appends a packet awaiting acknowledgement to the pending-packet list. */
export function addPendingPacket(pendingList: CList<CPendingLobbyMessage>, packet: CDatagram, sequenceId: number): number {
    let item: CPendingLobbyMessage | 0 = new CPendingLobbyMessage().initPendingLobbyMessage(packet, sequenceId);
    if ((item as CPendingLobbyMessage | 0) === 0) {
        return 1;
    }
    const r = pendingList.insertItem(LIST_INSERT.BACK, item);
    if ((r & 0xffff) === 1) {
        return 0;
    }
    if ((item as CPendingLobbyMessage | 0) !== 0) {
        item.destroy(1);
    }
    return 2;
}

// Original: sub_45f4d0 at 0x45f4d0
/** Deletes the pending packet matched by an ack packet; the ack packet is always freed. */
export function removeAckedPacket(pendingList: CList<CPendingLobbyMessage>, ackPacket: CDatagram): any {
    let result: any = pendingList.moveFirst();
    let item: CPendingLobbyMessage | 0 = result;
    if (item !== 0) {
        for (;;) {
            result = item.matchesAckPacket(ackPacket);
            if (result !== 0) {
                if ((ackPacket as CDatagram | 0) !== 0) {
                    result = ackPacket.destroy(1);
                }
                result = pendingList.removeCurrent();
                if ((item as CPendingLobbyMessage | 0) !== 0) {
                    result = item.destroy(1);
                }
                return result;
            }
            result = pendingList.moveNext();
            item = result;
            if (item === 0) break;
        }
    }
    // result is 0 here
    if ((ackPacket as CDatagram | 0) !== 0) {
        result = ackPacket.destroy(1);
    }
    return result;
}

// Original: sub_45f540 at 0x45f540
/** Resends every pending packet whose retry timeout has elapsed. */
export function resendDuePackets(pendingList: CList<CPendingLobbyMessage>): CPendingLobbyMessage | 0 {
    let result = pendingList.moveFirst();
    let item = result;
    if (item !== 0) {
        do {
            item.resendIfDue();
            result = pendingList.moveNext();
            item = result;
        } while (item !== 0);
    }
    return result;
}

// Original: sub_45f730 at 0x45f730
/** Initializes the embedded chat-line list and returns it. */
export function initChatLineList(chatList: CList<CLobbyChatLine>): CList<CLobbyChatLine> {
    chatList.initList();
    return chatList;
}

// Original: sub_45f746 at 0x45f746
/** Deletes every chat-line item and destroys the list. */
export function destroyChatLineList(chatList: CList<CLobbyChatLine>): void {
    let item = chatList.moveFirst();
    if (item !== 0) {
        do {
            chatList.removeCurrent();
            if ((item as CLobbyChatLine | 0) !== 0) {
                item.destroy(1);
            }
            item = chatList.moveFirst();
        } while (item !== 0);
    }
    chatList.destroyList();
    return; // the original returns a stale value
}

// Original: sub_45f790 at 0x45f790
// Trims head nodes while both line totals (with and without the head) exceed 10.
// Returns 1 if the item could not be built, 2 if the insert failed, else 0.
/** Appends a word-wrapped chat line and trims old lines to keep at most 10 total. */
export function addChatLine(chatList: CList<CLobbyChatLine>, text: string, messageId: number): number {
    if (!text) {
        return 0;
    }
    if (cbyte(text, 0) === 0) {
        return 0;
    }
    let item: CLobbyChatLine | 0 = new CLobbyChatLine().initLobbyChatLine(text, messageId);
    if ((item as CLobbyChatLine | 0) === 0) {
        return 1;
    }
    const r = chatList.insertItem(LIST_INSERT.BACK, item);
    if ((r & 0xffff) !== 1) {
        if ((item as CLobbyChatLine | 0) !== 0) {
            item.destroy(1);
        }
        return 2;
    }
    if (sumChatLineCounts(chatList, 0) > 0xa) {
        for (;;) {
            if (!(sumChatLineCounts(chatList, 1) > 0xa)) break;
            item = chatList.moveFirst();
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
/** Sums the wrapped line counts of all chat items, optionally skipping the head. */
export function sumChatLineCounts(chatList: CList<CLobbyChatLine>, skipFirst: number): number {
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
/** Returns the head chat item when first is set, else the next one (0 if empty). */
export function iterateChatLines(chatList: CList<CLobbyChatLine>, first: number): CLobbyChatLine | 0 {
    if ((chatList.getCount() & 0xffff) === 0) {
        return 0;
    }
    let item: CLobbyChatLine | 0;
    if (first !== 0) {
        item = chatList.moveFirst();
    } else {
        item = chatList.moveNext();
    }
    return item;
}

// Original: sub_45f935 at 0x45f935
/** Returns 1 if a chat item with the given message id is already in the list. */
export function hasChatMessageId(chatList: CList<CLobbyChatLine>, messageId: number): number {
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
/** Initializes the embedded lobby player list and returns it. */
export function initPlayerList(playerList: CList<CLobbyPlayer>): CList<CLobbyPlayer> {
    playerList.initList();
    return playerList;
}

// Original: sub_45fad0 at 0x45fad0
/** Deletes every lobby player item and destroys the list. */
export function destroyPlayerList(playerList: CList<CLobbyPlayer>): void {
    let item = playerList.moveFirst();
    if (item !== 0) {
        do {
            playerList.removeCurrent();
            if ((item as CLobbyPlayer | 0) !== 0) {
                item.destroy(1);
            }
            item = playerList.moveFirst();
        } while (item !== 0);
    }
    playerList.destroyList();
    return; // the original returns a stale value
}

// Original: sub_45fb13 at 0x45fb13
// Inserts before the first node whose name compares greater (LIST_INSERT.FRONT at the head, BEFORE otherwise);
// appends (BACK) if there is none.
/** Inserts a lobby player into the list in name order; deletes it if insertion fails. */
export function insertPlayerSorted(playerList: CList<CLobbyPlayer>, player: CLobbyPlayer | 0): any {
    let atHead = 1;
    let result: any = playerList.moveFirst();
    let item: CLobbyPlayer | 0 = result;
    let found = false;
    while (item !== 0) {
        const playerName = (player as CLobbyPlayer).getName();
        const itemName = item.getName();
        result = strcmp(itemName, playerName);
        if (result > 0) {
            found = true;
            break;
        }
        atHead = 0;
        result = playerList.moveNext();
        item = result;
    }
    if (!found) {
        result = playerList.insertItem(LIST_INSERT.BACK, player as CLobbyPlayer);
        if ((result & 0xffff) === 1) {
            return result;
        }
    } else if (atHead !== 0) {
        result = playerList.insertItem(LIST_INSERT.FRONT, player as CLobbyPlayer);
        if ((result & 0xffff) === 1) {
            return result;
        }
    } else {
        result = playerList.insertItem(LIST_INSERT.BEFORE, player as CLobbyPlayer);
        if ((result & 0xffff) === 1) {
            return result;
        }
    }
    if (player !== 0) {
        result = player.destroy(1);
    }
    return result;
}

// Original: sub_45fbb5 at 0x45fbb5
/** Returns the head lobby player when first is set, else the next one. */
export function iteratePlayerList(playerList: CList<CLobbyPlayer>, first: number): CLobbyPlayer | 0 {
    if (first !== 0) {
        return playerList.moveFirst();
    }
    return playerList.moveNext();
}

// Original: sub_45fbe2 at 0x45fbe2
// Offers the packet to every player; if none accepts it, builds a new CLobbyPlayer from it and inserts it in
// name order.
/** Updates the matching lobby player from a packet, or creates and inserts a new one. */
export function addOrUpdatePlayer(playerList: CList<CLobbyPlayer>, packet: CDatagram): any {
    let msg: CDatagram | 0 = packet;
    let result: any = playerList.moveFirst();
    let item: CLobbyPlayer | 0 = result;
    while (item !== 0) {
        result = item.updateFromPacket(msg as CDatagram);
        if (result !== 0) {
            msg = 0;
            item = 0;
        } else {
            result = playerList.moveNext();
            item = result;
        }
    }
    if (msg === 0) {
        return result;
    }
    item = new CLobbyPlayer().initLobbyPlayer(msg);
    result = item;
    if ((item as CLobbyPlayer | 0) !== 0) {
        result = insertPlayerSorted(playerList, item);
        return result;
    }
    if ((msg as CDatagram | 0) !== 0) {
        result = msg.destroy(1);
    }
    return result;
}

// Original: sub_45fc61 at 0x45fc61
/** Deletes lobby players not marked present, then clears the mark on the rest. */
export function pruneAbsentPlayers(playerList: CList<CLobbyPlayer>): any {
    let result: any = playerList.moveFirst();
    let item: CLobbyPlayer | 0 = result;
    while (item !== 0) {
        result = item.isMarkedPresent();
        if (result === 0) {
            playerList.removeCurrent();
            if ((item as CLobbyPlayer | 0) !== 0) {
                item.destroy(1);
            }
            result = playerList.moveFirst();
            item = result;
        } else {
            result = playerList.moveNext();
            item = result;
        }
    }
    result = playerList.moveFirst();
    item = result;
    if (item !== 0) {
        do {
            item.clearPresentMark();
            result = playerList.moveNext();
            item = result;
        } while (item !== 0);
    }
    return result;
}
