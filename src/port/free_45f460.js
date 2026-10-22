// free_45f460.js — free functions (no owning class per _owners_final.json), batch B_45f460.
// Strict port of: sub_45f460, sub_45f4d0, sub_45f540, sub_45f730, sub_45f746, sub_45f790, sub_45f860,
// sub_45f8b8, sub_45f8f4, sub_45f935, sub_45f9b0, sub_45fa40, sub_45fab8, sub_45fad0, sub_45fb13,
// sub_45fbb5, sub_45fbe2, sub_45fc61, sub_4603a2, sub_4610c8, sub_4614f0, sub_461660, sub_4643a0,
// sub_4643c0, sub_464440.
//
// Representations used in this file:
//  - Most functions here are __thiscall helpers whose ecx is an embedded CList (the lobby lists at
//    +0x288 / +0x2a8 / +0x2bc of the UIObjectsBig owner, UIObjectsBig.md:578..583). The list items are
//    CRefItem_48e4a4 (0x14), CRefItem_48e4bc (0x138) and CRefItem_48e4c4 (0x88) (Network.md:1776..1877).
//  - `call [[obj]]` with push 1 is the deleting destructor: obj.vtable[0x0](obj, 1).
//  - Class allocations are zeroInit(sub_46a378(size), 'Class') followed by the ctor; the
//    original NULL check after operator new is ported literally (X9).
//  - Stack char buffers are Int8Array of the stack-frame size; scalar out-params are localRef().
//  - Where the original's eax at `ret` is the result of the last call, the port tracks it in a local
//    `eax` and returns it, because _abi.json lists returns: eax for these functions.
// <imports>
import { G } from "../runtime/globals.js";
import { ro_i32 } from "../runtime/image.js";
import { cbyte, highUint16, localRef } from "../runtime/mem.js";
import { CRefItem_48e4a4, CRefItem_48e4bc, CRefItem_48e4c4 } from "./classes.ts";
import { strcmp, strcpy } from "./crt.js";
import { getWrappedLineCount } from "./free_433b20.js";
// </imports>

// Original: sub_45f460 at 0x45f460
// __thiscall, ret 8: ecx = CList (+0x2bc list), s0/s1 = CRefItem_48e4a4 ctor args.
// Returns 1 if the item could not be built, 0 if inserted, 2 if the insert failed (item deleted).
/** Appends a packet awaiting acknowledgement to the pending-packet list. */
export function addPendingPacket(pendingList, packet, sequenceId) {
    let item = new CRefItem_48e4a4().initRefItem48e4a4(packet, sequenceId);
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
// __thiscall, ret 0xc: ecx = CList (+0x288 list), s0 = char* text, s1/s2 = CRefItem_48e4bc ctor args.
// Appends a new CRefItem_48e4bc; then trims head nodes while both line totals exceed 10.
// Returns 1 if the item could not be built, 2 if the insert failed, else 0.
/** Appends a word-wrapped chat line and trims old lines to keep at most 10 total. */
export function addChatLine(chatList, text, hdc, messageId) {
    if (!text) {
        return 0;
    }
    if (cbyte(text, 0) === 0) {
        return 0;
    }
    let item = new CRefItem_48e4bc().initRefItem48e4bc(text, hdc, messageId);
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
// (CRefItem_48e4bc line count, +0x130) over the nodes, skipping the head node when s0 != 0.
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
        total = (total + getWrappedLineCount(item)) | 0;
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
// __thiscall, ret 4: ecx = CList (+0x288 list), s0 = id. Returns 1 if a CRefItem_48e4bc node has
// sub_45f9b0(node) (+0x134) == s0, else 0.
/** Returns 1 if a chat item with the given message id is already in the list. */
export function hasChatMessageId(chatList, messageId) {
    let item = iterateChatLines(chatList, 1);
    while (item !== 0) {
        if (getChatLineMessageId(item) === messageId) {
            return 1;
        }
        item = iterateChatLines(chatList, 0);
    }
    return 0;
}

// Original: sub_45f9b0 at 0x45f9b0
// __fastcall getter: CRefItem_48e4bc +0x134 (stored from the ctor's s2, sub_45f5a0 0x45f5d6).
/** Returns the message id (+0x134) of a chat text item. */
export function getChatLineMessageId(textItem) {
    return textItem.field_0x134;
}

// Original: sub_45fa40 at 0x45fa40
// __thiscall, ret 4: ecx = CRefItem_48e4c4, s0 = message object (ecx of sub_43f643; deleted on match).
// Decodes s0 with sub_43f643; when it succeeds and its id matches +0x68, refreshes the item
// (+0x70 = 1, name +0x8, text +0x59), deletes s0 and returns 1. Otherwise returns 0 (s0 not deleted).
/** Refreshes a lobby player from a matching player-info packet and frees the packet. */
export function updatePlayerFromPacket(player, packet) {
    const unusedOut = localRef(0);                          // [ebp-0x8] dword (written by sub_43f643, never read here)
    const playerId = localRef(0);                          // [ebp-0x4] dword
    const nameBuf = new Int8Array(0x50);                 // [ebp-0x64..ebp-0x15]: 0x50-byte stack char buffer (sub esp, 0x64 frame)
    const infoBuf = new Int8Array(0xc);                  // [ebp-0x14..ebp-0x9]: 0xc-byte stack char buffer
    const ok = packet.readMsg3ePlayerInfo(unusedOut, playerId, nameBuf, infoBuf);
    if (ok === 0) {
        return 0;
    }
    if (player.field_0x68 !== playerId.get()) {
        return 0;
    }
    player.field_0x70 = 1;
    // UNVERIFIED: original can overflow field_0x8 (20 bytes, Network.md:1873) here — the source is a 0x50-byte buffer (X8).
    strcpy(player.field_0x8, nameBuf);
    strcpy(player.field_0x59, infoBuf);
    if (packet !== 0) {
        packet.destroy(1);
    }
    // two strcpy calls
    return 1;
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
// __thiscall, ret 4: ecx = CList (+0x2a8 list), s0 = CRefItem_48e4c4 to insert in name order.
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
// CRefItem_48e4c4 node (sub_45fa40); if none accepts it, builds a new CRefItem_48e4c4 from it and
// inserts it in name order (sub_45fb13).
/** Updates the matching lobby player from a packet, or creates and inserts a new one. */
export function addOrUpdatePlayer(playerList, packet) {
    let msg = packet;
    let result = playerList.navigate(4);
    let item = result;
    while (item !== 0) {
        result = updatePlayerFromPacket(item, msg);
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
    item = new CRefItem_48e4c4();
    result = item;
    result = item.initRefItem48e4c4(msg);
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

// Original: sub_4603a2 at 0x4603a2
// __stdcall, ret 8: s0 = x (low word read, movzx), s1 = y (low word read, movzx). If the point lies
// strictly inside the rectangle (0x48e4dc, 0x48e4e0)-(0x48e4e4, 0x48e4e8) (read-only int32 globals,
// file values 350, 468, 450, 493), calls sub_41d670(app, 0, 0) and returns 1; else returns 0.
/** If the point is inside the game-rank window's close box, plays a click and returns 1. */
export function handleGameRankClick(x, y) {
    let coord = y & 0xffff;
    if (coord <= ro_i32(0x48e4e0)) return 0;
    if (coord >= ro_i32(0x48e4e8)) return 0;
    coord = x & 0xffff;
    if (coord <= ro_i32(0x48e4dc)) return 0;
    if (coord >= ro_i32(0x48e4e4)) return 0;
    G.data_477994.playSound(0, 0);
    return 1;
}

// Original: sub_461660 at 0x461660
// cdecl, no params, plain ret. AI LCG (state 0x491178, Players.md:275): s = s*0x41c64e6d + 0x3039;
// return hi16(s) & 0x7fff.
/** Advances the AI linear congruential generator and returns a 15-bit random value. */
export function aiRand() {
    const state = Math.imul(G.data_491178, 0x41c64e6d);
    G.data_491178 = state;
    G.data_491178 = (G.data_491178 + 0x3039) | 0;
    // high word of the state
    // (the and clears eax's upper half, which held the imul result)
    return highUint16(G.data_491178) & 0x7fff;
}

