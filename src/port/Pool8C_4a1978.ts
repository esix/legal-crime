// Pool8C_4a1978.js — element functions of the static array Pool8C[1000] at 0x4a1978 (0x8c each, no vtable),
// batch B_442432. Strict port of: sub_442432, sub_4427e7.
//
// _layouts.json lists Pool8C_4a1978 with size 0x8c and NO fields (_globals.md 0x4a1978, Q6: element layout out of
// scope). The only field touched here is +0x88, accessed as a full dword (mov dword ptr [eax+0x88], 0 /
// mov eax, dword ptr [eax+0x88]); it is named useState (+0x88) per _conventions.md §1 (spec gap reported).
// <imports>
import { G } from "../runtime/globals.js";
import { initLayout } from "../runtime/layouts.js";
import { fopen, sprintf } from "./crt.js";
import { getPlayerNodeNext, setPlayerNodeNext, setPlayerNodePrev, setPlayerNodeState, updatePlayerSentOffset } from "./free_4427a0.js";
// </imports>

// Pool8C_4a1978 has no vtable; its member functions are methods of this class. zeroInit(obj, 'Pool8C_4a1978') gives an object its prototype.
export class Pool8C_4a1978 {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }


    // Original: sub_442432 at 0x442432
    // Element ctor: sub_442840 calls sub_46b8e8(0x4a1978, 0x8c, 0x3e8, sub_442432) (_globals.md line 2175).
    // __fastcall/thiscall, no stack slots; eax = this on return (0x442439: mov eax, [ebp-4]).
    /** Element constructor: clears the in-use flag at +0x88; returns this. */
    initPoolEntry(): any {
        this.useState = 0;
        return this;
    }

    // Original: sub_442450 at 0x442450
    // thiscall (ecx = Pool8C element), plain ret. Marks the element in use, opens the next "gam%05ld" file with
    // mode "wb+" into +0x64 and resets the list/counter fields. Returns -1 if fopen fails, else 0.
    /** Marks the entry in use, opens the next gam%05ld file and resets the player list and counters. */
    openGameSession(): any {
      const fileName = new Uint8Array(0x100);            // [ebp-0x100]: char[0x100] local (sub esp, 0x100 @0x442453)
      let value: any = 0x1;
      this.useState = value;
      G.data_48d6f8 = (G.data_48d6f8 + 1) | 0;
      sprintf(fileName, 0x48d700, G.data_48d6f8);
      value = fopen(fileName, 0x48d6fc);
      this.logFile = value;
      if (!value) {
        return -1;
      }
      value = 0;
      this.firstPlayer = value;
      this.lastPlayer = value;
      this.playerNodeCount = 0;
      this.connectedPlayerCount = 0;
      this.turnDoneCount = 0;
      this.currentTurn = 0;
      this.logLength = value;
      this.unknown80 = value;
      this.unknown84 = value;
      this.lastPlayerId = 0x2;
      return value;
    }

    // Original: sub_4425f6 at 0x4425f6
    // thiscall (ecx = Pool8C element), plain ret. Returns the first node from the head +0x68 whose sub_442a90
    // value is 3, or 0.
    /** Returns the first player node whose state is 3 (disconnected), or 0. */
    findDisconnectedPlayer(): any {
      let node: any = this.firstPlayer;
      if (node) {
        if (node.getState() !== 0x3) {
          do {
            node = getPlayerNodeNext(node);
            if (!node) {
              break;
            }
          } while (node.getState() !== 0x3);
        }
      }
      return node;
    }

    // Original: sub_442634 at 0x442634
    // thiscall (ecx = Pool8C element, s0 = Pool80 node), `ret 4`. Returns ax-only per _abi.json: eax at the ret is
    // sub_442a30's eax.
    /** Increments the active player count and sets the node back to state 1. */
    reactivatePlayer(node: any): any {
      this.connectedPlayerCount = ((this.connectedPlayerCount + 1) << 16) >> 16;
      setPlayerNodeState(node, 0x1);
      return updatePlayerSentOffset(node, 0x0);
    }

    // Original: sub_442660 at 0x442660
    // thiscall (ecx = Pool8C element, s0 = Pool80 node), `ret 4`. Appends node s0 at the tail +0x6c (or makes it
    // the only node), calls sub_4429e0(node, this), increments the word counters +0x70 and +0x72.
    /** Appends a player node to the list tail, links it to this session and bumps both counters. */
    appendPlayer(node: any): any {
      const tail = this.lastPlayer;
      if (tail) {
        setPlayerNodeNext(tail, node);
        setPlayerNodePrev(node, this.lastPlayer);
        setPlayerNodeNext(node, 0x0);
        this.lastPlayer = node;
      } else {
        setPlayerNodePrev(node, 0x0);
        setPlayerNodeNext(node, 0x0);
        this.firstPlayer = node;
        this.lastPlayer = node;
      }
      node.attachToTransfer(this);
      this.playerNodeCount = ((this.playerNodeCount + 1) << 16) >> 16;
      this.connectedPlayerCount = ((this.connectedPlayerCount + 1) << 16) >> 16;
      return; // eax not set: original returns caller's stale eax
    }

    // Original: sub_4427c0 at 0x4427c0
    // thiscall on Pool8C: ++(int16)+0x78 and return it in ax.
    /** Increments and returns the next player id counter at +0x78. */
    allocatePlayerId(): any {
      this.lastPlayerId = ((this.lastPlayerId + 1) << 16) >> 16;
      // mov ax, word [eax+0x78]. The upper 16 bits of eax are the high half of the object pointer; both
      // callers (0x444f38, 0x444fee) store ax and push eax to sub_442ae0, which reads only ax.
      return this.lastPlayerId;
    }

    // Original: sub_4427e7 at 0x4427e7
    // Returns the dword at +0x88 (sub_4423c0 0x4423e3 loops i < 0x3e8 and picks the first element returning 0).
    /** Returns the in-use state at +0x88 (0 = free). */
    getUseState(): any {
        return this.useState | 0;
    }
}

