// Pool8C_4a1978.js — element functions of the static array Pool8C[1000] at 0x4a1978 (0x8c each, no vtable),
// batch B_442432. Strict port of: sub_442432, sub_4427e7.
//
// _layouts.json lists Pool8C_4a1978 with size 0x8c and NO fields (_globals.md 0x4a1978, Q6: element layout out of
// scope). The only field touched here is +0x88, accessed as a full dword (mov dword ptr [eax+0x88], 0 /
// mov eax, dword ptr [eax+0x88]); it is named field_0x88 per _conventions.md §1 (spec gap reported).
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


    // Port of sub_442432 — PseudoC-result/sub_442432.c; ghidra fcn.00442432.c (absent); disasm 0x442432
    // Element ctor: sub_442840 calls sub_46b8e8(0x4a1978, 0x8c, 0x3e8, sub_442432) (_globals.md line 2175).
    // __fastcall/thiscall, no stack slots; eax = this on return (0x442439: mov eax, [ebp-4]).
    /** Element constructor: clears the in-use flag at +0x88; returns this. */
    initPoolEntry(): any {
        // 0x442436: mov [ebp-4], ecx ; 0x442439: mov eax, [ebp-4]
        // 0x44243c: mov dword ptr [eax+0x88], 0x0
        this.useState = 0;
        // 0x442449: ret — eax = this
        return this;
    }

    // Port of sub_442450 — PseudoC-result/sub_442450.c; ghidra fcn.00442450.c; disasm 0x442450
    // thiscall (ecx = Pool8C element), plain ret. Marks the element in use, opens the next "gam%05ld" file with
    // mode "wb+" into +0x64 and resets the list/counter fields. Returns -1 if fopen fails, else 0.
    /** Marks the entry in use, opens the next gam%05ld file and resets the player list and counters. */
    openGameSession(): any {
      const var_100 = new Uint8Array(0x100);            // [ebp-0x100]: char[0x100] local (sub esp, 0x100 @0x442453)
      let eax: any = 0x1;                                    // 0x44245c: mov eax, 1
      this.useState = eax;                             // 0x442461: mov [ebx+0x88], eax
      G.data_48d6f8 = (G.data_48d6f8 + 1) | 0;          // 0x442467: inc dword [0x48d6f8]
      // 0x44246d..0x442484: push [0x48d6f8]; push 0x48d700 ("gam%05ld"); push &[ebp-0x100]; call sprintf
      sprintf(var_100, 0x48d700, G.data_48d6f8);
      // 0x442487..0x44249b: push 0x48d6fc ("wb+"); push &[ebp-0x100]; call fopen; mov [ebx+0x64], eax
      eax = fopen(var_100, 0x48d6fc);
      this.logFile = eax;
      if (!eax) {                                       // 0x44249e..0x4424a0: test eax, eax; jne 0x4424ac
        return -1;                                      // 0x4424a2: mov eax, 0xffffffff
      }
      eax = 0;                                          // 0x4424ac: xor eax, eax
      this.firstPlayer = eax;                             // 0x4424ae: mov [ebx+0x68], eax (NULL)
      this.lastPlayer = eax;                             // 0x4424b1: mov [ebx+0x6c], eax (NULL)
      this.playerNodeCount = 0;                               // 0x4424b4: mov word [ebx+0x70], ax
      this.connectedPlayerCount = 0;                               // 0x4424b8: mov word [ebx+0x72], ax
      this.turnDoneCount = 0;                               // 0x4424bc: mov word [ebx+0x74], ax
      this.currentTurn = 0;                               // 0x4424c0: mov byte [ebx+0x76], al
      this.logLength = eax;                             // 0x4424c3: mov [ebx+0x7c], eax
      this.unknown80 = eax;                             // 0x4424c6: mov [ebx+0x80], eax
      this.unknown84 = eax;                             // 0x4424cc: mov [ebx+0x84], eax
      this.lastPlayerId = 0x2;                             // 0x4424d2: mov word [ebx+0x78], 2
      return eax;                                       // 0x4424d8..0x4424dc: eax = 0
    }

    // Port of sub_4425f6 — PseudoC-result/sub_4425f6.c; ghidra fcn.004425f6.c; disasm 0x4425f6
    // thiscall (ecx = Pool8C element), plain ret. Returns the first node from the head +0x68 whose sub_442a90
    // value is 3, or 0.
    /** Returns the first player node whose state is 3 (disconnected), or 0. */
    findDisconnectedPlayer(): any {
      let ebx: any = this.firstPlayer;                       // 0x4425fe..0x442601: mov ebx, [eax+0x68]
      if (ebx) {                                        // 0x442604..0x442606: test ebx, ebx; je 0x44262d
        if (ebx.getState() !== 0x3) {                  // 0x442608..0x442612: mov ecx, ebx; call sub_442a90; cmp eax, 3; je
          do {
            ebx = getPlayerNodeNext(ebx);                      // 0x442614..0x44261b: mov ecx, ebx; call sub_442890; mov ebx, eax
            if (!ebx) {                                 // 0x44261d..0x44261f: test ebx, ebx; je 0x44262d
              break;
            }
          } while (ebx.getState() !== 0x3);            // 0x442621..0x44262b: call sub_442a90; cmp eax, 3; jne 0x442614
        }
      }
      return ebx;                                       // 0x44262d: mov eax, ebx
    }

    // Port of sub_442634 — PseudoC-result/sub_442634.c; ghidra fcn.00442634.c; disasm 0x442634
    // thiscall (ecx = Pool8C element, s0 = Pool80 node), `ret 4`. Returns ax-only per _abi.json: eax at the ret is
    // sub_442a30's eax.
    /** Increments the active player count and sets the node back to state 1. */
    reactivatePlayer(node: any): any {
      this.connectedPlayerCount = ((this.connectedPlayerCount + 1) << 16) >> 16; // 0x44263e: inc word [eax+0x72]
      setPlayerNodeState(node, 0x1);                              // 0x442642..0x442647: push 1; mov ecx, [ebp+8]; call sub_442ab2
      return updatePlayerSentOffset(node, 0x0);                       // 0x44264c..0x442651: push 0; mov ecx, [ebp+8]; call sub_442a30
    }

    // Port of sub_442660 — PseudoC-result/sub_442660.c; ghidra fcn.00442660.c; disasm 0x442660
    // thiscall (ecx = Pool8C element, s0 = Pool80 node), `ret 4`. Appends node s0 at the tail +0x6c (or makes it
    // the only node), calls sub_4429e0(node, this), increments the word counters +0x70 and +0x72.
    /** Appends a player node to the list tail, links it to this session and bumps both counters. */
    appendPlayer(node: any): any {
      // 0x44266b..0x442675: lea ecx, [ebx+0x6c]; mov edx, [ecx]; test edx, edx; mov [ebp-4], ecx; je 0x44269b
      const edx = this.lastPlayer;
      if (edx) {
        setPlayerNodeNext(edx, node);                           // 0x442677..0x44267a: push esi; mov ecx, edx; call sub_4428b0
        setPlayerNodePrev(node, this.lastPlayer);                // 0x44267f..0x442686: push [ebx+0x6c]; mov ecx, esi; call sub_4428d0
        setPlayerNodeNext(node, 0x0);                           // 0x44268b..0x44268f: push 0; mov ecx, esi; call sub_4428b0
        this.lastPlayer = node;                           // 0x442694..0x442697: mov [ecx], esi (ecx = &this->+0x6c)
      } else {
        setPlayerNodePrev(node, 0x0);                           // 0x44269b..0x44269f: push 0; mov ecx, esi; call sub_4428d0
        setPlayerNodeNext(node, 0x0);                           // 0x4426a4..0x4426a8: push 0; mov ecx, esi; call sub_4428b0
        this.firstPlayer = node;                           // 0x4426ad: mov [ebx+0x68], esi
        this.lastPlayer = node;                           // 0x4426b0: mov [ebx+0x6c], esi
      }
      node.attachToTransfer(this);                             // 0x4426b3..0x4426b6: push ebx; mov ecx, esi; call sub_4429e0
      this.playerNodeCount = ((this.playerNodeCount + 1) << 16) >> 16; // 0x4426bb: inc word [ebx+0x70]
      this.connectedPlayerCount = ((this.connectedPlayerCount + 1) << 16) >> 16; // 0x4426bf: inc word [ebx+0x72]
      return; // eax not set: original returns caller's stale eax
    }

    // Port of sub_4427c0 — PseudoC-result/sub_4427c0.c; ghidra fcn.004427c0.c; disasm 0x4427c0
    // thiscall on Pool8C: ++(int16)+0x78 and return it in ax.
    /** Increments and returns the next player id counter at +0x78. */
    allocatePlayerId(): any {
      this.lastPlayerId = ((this.lastPlayerId + 1) << 16) >> 16; // 0x4427ca: inc word [eax+0x78]
      // 0x4427ce: mov ax, word [eax+0x78]. The upper 16 bits of eax are the high half of the object pointer; both
      // callers (0x444f38, 0x444fee) store ax and push eax to sub_442ae0, which reads only ax.
      return this.lastPlayerId;
    }

    // Port of sub_4427e7 — PseudoC-result/sub_4427e7.c; ghidra fcn.004427e7.c; disasm 0x4427e7
    // Returns the dword at +0x88 (sub_4423c0 0x4423e3 loops i < 0x3e8 and picks the first element returning 0).
    /** Returns the in-use state at +0x88 (0 = free). */
    getUseState(): any {
        // 0x4427ee: mov eax, [ebp-4] ; 0x4427f1: mov eax, dword ptr [eax+0x88]
        return this.useState | 0;
    }
}

