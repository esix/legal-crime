// CRelayPlayer.js — element functions of the static array CRelayPlayer[1000] at 0x4c3c58 (0x80 each, no vtable),
// batch B_442432. Strict port of: sub_442930, sub_442a90.
//
// _layouts.json lists CRelayPlayer with size 0x80 and NO fields (_globals.md 0x4c3c58, Q6: element layout out of
// scope). The only field touched here is +0x74, accessed as a full dword (mov dword ptr [eax+0x74], 0 /
// mov eax, dword ptr [eax+0x74]); it is named nodeState (+0x74) per _conventions.md §1 (spec gap reported).
// <imports>
import { initLayout } from "../runtime/layouts.js";
import { int16 } from "../runtime/mem.js";
import { formatPlayerCaughtUpRecord, parseMessageCode, parseMessageThirdByte } from "./packets.js";
// </imports>

// CRelayPlayer has no vtable; its member functions are methods of this class. zeroInit(obj, 'CRelayPlayer') gives an object its prototype.
export class CRelayPlayer {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_442930 at 0x442930
    // Element ctor: sub_442b26 calls sub_46b8e8(0x4c3c58, 0x80, 0x3e8, sub_442930) (_globals.md line 2177).
    // __fastcall/thiscall, no stack slots; eax = this on return (0x442937: mov eax, [ebp-4]).
    /** Element constructor: clears the in-use flag at +0x74; returns this. */
    initPoolEntry(): any {
        this.nodeState = 0;
        return this;
    }

    // Original: sub_4429e0 at 0x4429e0
    // thiscall on CRelayPlayer, ret 4: if state +0x74 is 0, attach to CRelayGame s0 and set state 1.
    /** If free, binds the entry to a CRelayGame transfer object and sets state 1. */
    attachToTransfer(transfer: any) {
      if ((this.nodeState | 0) === 0) {
        this.session = transfer;
        this.ackedTurn = -1;
        this.sentOffset = 0;
        this.nodeState = 1;
      }
      return; // eax not set: original returns caller's stale eax (s0 when the branch ran)
    }

    // Original: sub_442a90 at 0x442a90
    // Returns the dword at +0x74 (sub_4428f0 0x44290f loops i < 0x3e8 and picks the first element returning 0).
    /** Returns the entry state dword at +0x74 (0 = free). */
    getState() {
        return this.nodeState | 0;
    }

    // Original: sub_442870 at 0x442870
    // thiscall on CRelayPlayer: returns the dword at +0x6c (previous entry).
    /** Returns the previous player node in the session list. */
    getPrev() {
      return this.prevNode;
    }

    // Original: sub_442890 at 0x442890
    // thiscall on CRelayPlayer: returns the dword at +0x70 (next entry).
    /** Returns the next player node in the session list. */
    getNext() {
      return this.nextNode;
    }

    // Original: sub_4428b0 at 0x4428b0
    // thiscall on CRelayPlayer, ret 4: +0x70 = s0. eax = s0 on return.
    /** Sets the next-node link of a player node. */
    setNext(next: any) {
      this.nextNode = next;
      return next;
    }

    // Original: sub_4428d0 at 0x4428d0
    // thiscall on CRelayPlayer, ret 4: +0x6c = s0. eax = s0 on return.
    /** Sets the previous-node link of a player node. */
    setPrev(prev: any) {
      this.prevNode = prev;
      return prev;
    }

    // Original: sub_442945 at 0x442945
    // thiscall on CRelayPlayer: state +0x74 = 0. eax = this on return.
    /** Marks a player node free (state 0). */
    markFree() {
      this.nodeState = 0;
      return this;
    }

    // Original: sub_442960 at 0x442960
    // thiscall on CRelayPlayer, ret 4: s0 = Pascal-style message buffer (byte view). Dispatches on the message code parsed
    // by sub_442210. Always returns 0.
    /** Dispatches a player's message: start, turn-done ack, or append to the session log. */
    handleMessage(message: any) {
      const code = (parseMessageCode(message) << 16) >> 16;
      if (code === 3) {
        this.session.markClosing();
        this.session.appendRecord(message);
      } else if (code === 4) {
        if ((this.nodeState | 0) === 2) {
          const turn = parseMessageThirdByte(message);
          if ((this.ackedTurn & 0xff) !== (turn & 0xff)) {
            this.ackedTurn = (turn << 24) >> 24;
            const al_1 = this.session.getCurrentTurn();
            if ((al_1 & 0xff) === (this.ackedTurn & 0xff)) {
              this.session.registerTurnDone();
            }
          }
        }
      } else {
        this.session.appendRecord(message);
      }
      return 0;
    }

    // Original: sub_442a07 at 0x442a07
    // thiscall on CRelayPlayer: returns the dword at +0x64 (owning CRelayGame).
    /** Returns the game session that owns a player node. */
    getSession() {
      return this.session;
    }

    // Original: sub_442a18 at 0x442a18
    // thiscall on CRelayPlayer: returns the dword at +0x68.
    /** Returns how many bytes of the session log were sent to this player. */
    getSentOffset() {
      return this.sentOffset | 0;
    }

    // Original: sub_442a30 at 0x442a30
    // thiscall on CRelayPlayer, ret 4: +0x68 = s0; if state is 1 and the owner's +0x7c equals it, set state 2, format a
    // record (sub_442380) and write it through the owner (sub_4426d0), then sub_4427a0 on the owner.
    // Returns ax-only per _abi.json; eax per path is returned as the original leaves it (no caller reads it).
    /** Stores the sent offset; once a joining player catches up, logs its join and counts it. */
    updateSentOffset(offset: any) {
      const record = new Uint8Array(0x104);            // [ebp-0x104]: char[0x104] local (sub esp, 0x104 @0x442a33)
      let result = offset;
      this.sentOffset = result;
      if ((this.nodeState | 0) !== 1) {
        return result;
      }
      result = this.session.getLogLength();
      if (result !== (this.sentOffset | 0)) {
        return result;
      }
      this.nodeState = 2;
      // The dword pushed from +0x7a is read by sub_442380 as a word (movsx word [ebp+0x10] @0x442388), so only the
      // int16 field +0x7a is passed.
      formatPlayerCaughtUpRecord(record, this.startOffset, this.playerId);
      this.session.appendRecord(record);
      result = this.session.registerTurnDone();
      // sub_442380's three slots
      return result;
    }

    // Original: sub_442aa1 at 0x442aa1
    // thiscall on CRelayPlayer: returns the byte at +0x78 in al.
    /** Returns the player's last acknowledged turn byte. */
    getAckedTurn() {
      // mov al, byte [eax+0x78]. The upper 24 bits of eax are the object pointer's; the only caller
      // (0x44281b, sub_442800) compares al only.
      return this.ackedTurn & 0xff;
    }

    // Original: sub_442ab2 at 0x442ab2
    // thiscall on CRelayPlayer, ret 4: state +0x74 = s0. eax = s0 on return.
    /** Sets a player node's state (0 free, 1 joining, 2 active, 3 disconnected). */
    setState(state: any) {
      this.nodeState = state | 0;
      return state;
    }

    // Original: sub_442ac8 at 0x442ac8
    // thiscall on CRelayPlayer: returns the word at +0x7a in ax.
    /** Returns a player node's player id word. */
    getPlayerId() {
      // mov ax, word [eax+0x7a]. The upper 16 bits of eax are the object pointer's; the only caller
      // (0x444ec8, sub_444de7) stores ax only.
      return this.playerId;
    }

    // Original: sub_442ae0 at 0x442ae0
    // thiscall on CRelayPlayer, ret 4: (int16)+0x7a = low word of s0. Returns ax-only (the stored word).
    /** Sets a player node's player id word. */
    setPlayerId(playerId: any) {
      const id = int16(playerId);
      this.playerId = id;
      return id;
    }

    // Original: sub_442af8 at 0x442af8
    // thiscall on CRelayPlayer (ecx param per Q10, _abi.json q10_ecx_added): returns the dword at +0x7c.
    /** Returns the player node's start offset dword (+0x7c). */
    getStartOffset() {
      return this.startOffset | 0;
    }

    // Original: sub_442b10 at 0x442b10
    // thiscall on CRelayPlayer, ret 4: +0x7c = s0. eax = s0 on return.
    /** Sets the player node's start offset dword (+0x7c). */
    setStartOffset(offset: any) {
      this.startOffset = offset | 0;
      return offset;
    }
}

