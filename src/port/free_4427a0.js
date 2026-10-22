// free_4427a0.js — free functions (no owning class per _owners_final.json), batch B_4427a0.
// Strict port of: sub_4427a0, sub_4427c0, sub_4427d6, sub_442800, sub_442840, sub_442870, sub_442890,
// sub_4428b0, sub_4428d0, sub_4428f0, sub_442945, sub_442960, sub_4429e0, sub_442a07, sub_442a18, sub_442a30,
// sub_442aa1, sub_442ab2, sub_442ac8, sub_442ae0, sub_442af8, sub_442b10, sub_442b26, sub_442b50, sub_442c32.
//
// Representations used in this file (_conventions.md §1, §12):
//  - `this` of sub_4427a0, sub_4427c0, sub_4427d6, sub_442800, sub_442b50 is an element of G.data_4a1978
//    (Pool8C_4a1978, 1000 × 0x8c, _globals.md 0x4a1978): sub_442960 / sub_442a30 call them with ecx = [Pool80+0x64],
//    which sub_4429e0 sets from sub_442660's Pool8C `this` (free_440430.js). _layouts.json lists no fields for
//    Pool8C_4a1978 (Q6), so fields are field_0xNN with the widths the instructions use, matching free_440430.js:
//    +0x68 Pool80 pointer (list head), +0x74/+0x78 int16 (word inc/write; signed jl at 0x442764), +0x76 int8
//    (movsx at 0x44276c), +0x7c int32.
//  - `this` of sub_442870, sub_442890, sub_4428b0, sub_4428d0, sub_442945, sub_442960, sub_4429e0, sub_442a07,
//    sub_442a18, sub_442a30, sub_442aa1, sub_442ab2, sub_442ac8, sub_442ae0, sub_442af8, sub_442b10 is an element of
//    G.data_4c3c58 (Pool80_4c3c58, 1000 × 0x80, _globals.md 0x4c3c58; handed out by sub_4428f0). _layouts.json lists
//    no fields (Q6); widths per instructions: +0x64 Pool8C pointer, +0x68 int32, +0x6c/+0x70 Pool80 pointers
//    (prev/next, sub_442538 / sub_442660), +0x74 int32, +0x78 int8 (byte; written -1 at 0x4429f1), +0x7a int16,
//    +0x7c int32.
//  - `this` of sub_442c32 is a CPacket (_layouts.json CPacket: +0x8 u8[256] Pascal-style buffer, length byte at
//    [0], text from [1]); byte pointer `esi + ebx + 8` is field_0x8.subarray(ebx) (§12b).
// <imports>
import { G } from "../runtime/globals.js";
import { lo16s, uge, ult } from "../runtime/mem.js";
import { atoi, crtVecCtor } from "./crt.js";
import { advanceSessionTurn, appendSessionRecord, formatPlayerCaughtUpRecord, markGameSessionClosing, parseMessageCode, parseMessageThirdByte } from "./free_440430.js";
// </imports>

// Port of sub_4427a0 — PseudoC-result/sub_4427a0.c; ghidra fcn.004427a0.c; disasm 0x4427a0
// thiscall on Pool8C: ++(int16)+0x74, then sub_442750 (which resets the counter and writes a record when it
// reaches +0x72). Returns ax-only per _abi.json: eax is whatever sub_442750 left.
/** Counts one more player done with the turn; advances the session turn when all are done. */
export function registerSessionTurnDone(session) {
  const eax = session;                                  // 0x4427a4..0x4427a7: mov [ebp-4], ecx; mov eax, [ebp-4]
  eax.field_0x74 = ((eax.field_0x74 + 1) << 16) >> 16; // 0x4427aa: inc word [eax+0x74]
  return advanceSessionTurn(eax);                           // 0x4427ae..0x4427b0: mov ecx, eax; call sub_442750
}

// Port of sub_4427d6 — PseudoC-result/sub_4427d6.c; ghidra fcn.004427d6.c; disasm 0x4427d6
// thiscall on Pool8C: returns the dword at +0x7c.
/** Returns the session log file's write position (bytes logged so far). */
export function getSessionLogLength(session) {
  const eax = session;                                  // 0x4427da..0x4427dd: mov [ebp-4], ecx; mov eax, [ebp-4]
  return eax.field_0x7c | 0;                        // 0x4427e0: mov eax, dword [eax+0x7c]
}

// Port of sub_442800 — PseudoC-result/sub_442800.c; ghidra fcn.00442800.c; disasm 0x442800
// thiscall on Pool8C: (int16)+0x74 = number of Pool80 list entries (from head +0x68, linked by +0x70) whose
// byte +0x78 equals this byte +0x76.
/** Recounts session players whose turn byte equals the session's current turn. */
export function recountSessionTurnDone(session) {
  const self = session;
  let ebx = self.field_0x68;                        // 0x442806: mov ebx, [ecx+0x68]
  self.field_0x74 = 0x0;                            // 0x442809: mov word [ecx+0x74], 0
  if (ebx) {                                        // 0x44280f..0x442811: test ebx, ebx; je 0x442834
    // 0x442813..0x442816: lea esi, [ecx+0x76]; lea edi, [ecx+0x74] (pointers to this's fields, read below)
    do {
      const al = getPlayerNodeTurn(ebx);                   // 0x442819..0x44281b: mov ecx, ebx; call sub_442aa1
      if ((al & 0xff) === (self.field_0x76 & 0xff)) { // 0x442820..0x442822: cmp al, byte [esi]; jne 0x442827
        self.field_0x74 = ((self.field_0x74 + 1) << 16) >> 16; // 0x442824: inc word [edi]
      }
      ebx = getPlayerNodeNext(ebx);                        // 0x442827..0x44282e: mov ecx, ebx; call sub_442890; mov ebx, eax
    } while (ebx);                                  // 0x442830..0x442832: test ebx, ebx; jne 0x442819
  }
  return; // eax not set: original returns caller's stale eax (or sub_442890's 0 when the loop ran)
}

// Port of sub_442840 — PseudoC-result/sub_442840.c; ghidra (absent); disasm 0x442840
// Static initializer: construct the 1000 Pool8C elements of G.data_4a1978 with sub_442432.
/** Static initializer: constructs the 1000 game session slots. */
export function initGameSessionPool() {
  // 0x442843..0x442859: push 0 (dtor); push 0x442432 (ctor); push 0x3e8 (count); push 0x8c (size);
  // push 0x4a1978 (array); call sub_46b8e8 (__vec_ctor); 0x44285e: add esp, 0x14
  return crtVecCtor(G.data_4a1978, 0x8c, 0x3e8, 0x442432, 0);
}

// Port of sub_442870 — PseudoC-result/sub_442870.c; ghidra fcn.00442870.c; disasm 0x442870
// thiscall on Pool80: returns the dword at +0x6c (previous entry).
/** Returns the previous player node in the session list. */
export function getPlayerNodePrev(node) {
  const eax = node;                                  // 0x442874..0x442877: mov [ebp-4], ecx; mov eax, [ebp-4]
  return eax.field_0x6c;                            // 0x44287a: mov eax, dword [eax+0x6c]
}

// Port of sub_442890 — PseudoC-result/sub_442890.c; ghidra fcn.00442890.c; disasm 0x442890
// thiscall on Pool80: returns the dword at +0x70 (next entry).
/** Returns the next player node in the session list. */
export function getPlayerNodeNext(node) {
  const eax = node;                                  // 0x442894..0x442897: mov [ebp-4], ecx; mov eax, [ebp-4]
  return eax.field_0x70;                            // 0x44289a: mov eax, dword [eax+0x70]
}

// Port of sub_4428b0 — PseudoC-result/sub_4428b0.c; ghidra fcn.004428b0.c; disasm 0x4428b0
// thiscall on Pool80, ret 4: +0x70 = s0. eax = s0 on return.
/** Sets the next-node link of a player node. */
export function setPlayerNodeNext(node, next) {
  const eax = next;                                   // 0x4428b7: mov eax, [ebp+8]
  node.field_0x70 = eax;                             // 0x4428ba..0x4428bd: mov ecx, [ebp-4]; mov [ecx+0x70], eax
  return eax;
}

// Port of sub_4428d0 — PseudoC-result/sub_4428d0.c; ghidra fcn.004428d0.c; disasm 0x4428d0
// thiscall on Pool80, ret 4: +0x6c = s0. eax = s0 on return.
/** Sets the previous-node link of a player node. */
export function setPlayerNodePrev(node, prev) {
  const eax = prev;                                   // 0x4428d7: mov eax, [ebp+8]
  node.field_0x6c = eax;                             // 0x4428da..0x4428dd: mov ecx, [ebp-4]; mov [ecx+0x6c], eax
  return eax;
}

// Port of sub_4428f0 — PseudoC-result/sub_4428f0.c; ghidra fcn.004428f0.c; disasm 0x4428f0
// Returns the first element of G.data_4c3c58 (Pool80[1000], stride 0x80) whose state sub_442a90 (+0x74) is 0,
// or 0 if none.
/** Returns the first free player node in the pool of 1000, or 0. */
export function findFreePlayerNode() {
  let bx = 0;                                       // 0x4428f5: xor ebx, ebx; 0x4428f7: jmp 0x442900
  do {
    // 0x442900..0x44290c: movsx ecx, bx; shl ecx, 7; add ecx, 0x4c3c58; mov [ebp-4], ecx
    const var_4 = G.data_4c3c58[(bx << 16) >> 16];
    const eax = var_4.getState();                  // 0x44290f: call sub_442a90 (ecx = element)
    if (eax === 0) {                                // 0x442914..0x442916: test eax, eax; jne 0x442920
      return var_4;                                 // 0x442918: mov eax, [ebp-4]
    }
    bx = (bx + 1) & 0xffff;                         // 0x442920: inc bx
  } while (ult(bx, 0x3e8));                         // 0x442922..0x442927: cmp bx, 0x3e8; jb 0x442900 (unsigned)
  return 0;                                         // 0x442929: jmp 0x4428f9; 0x4428f9: xor eax, eax
}

// Port of sub_442945 — PseudoC-result/sub_442945.c; ghidra fcn.00442945.c; disasm 0x442945
// thiscall on Pool80: state +0x74 = 0. eax = this on return.
/** Marks a player node free (state 0). */
export function freePlayerNode(node) {
  const eax = node;                                  // 0x442949..0x44294c: mov [ebp-4], ecx; mov eax, [ebp-4]
  eax.field_0x74 = 0x0;                             // 0x44294f: mov dword [eax+0x74], 0
  return eax;
}

// Port of sub_442960 — PseudoC-result/sub_442960.c; ghidra fcn.00442960.c; disasm 0x442960
// thiscall on Pool80, ret 4: s0 = Pascal-style message buffer (byte view). Dispatches on the message code parsed
// by sub_442210. Always returns 0.
/** Dispatches a player's message: start, turn-done ack, or append to the session log. */
export function handlePlayerNodeMessage(node, message) {
  const ebx = node;                                  // 0x442966: mov ebx, ecx
  const esi = message;                                   // 0x442968: mov esi, [ebp+8]
  // 0x44296b..0x442974: push esi; call sub_442210; add esp, 4; cwde
  const eax = (parseMessageCode(esi) << 16) >> 16;
  if (eax === 0x3) {                                // 0x442975..0x442978: cmp eax, 3; je 0x442981
    markGameSessionClosing(ebx.field_0x64);                     // 0x442981..0x442984: mov ecx, [ebx+0x64]; call sub_442520
    appendSessionRecord(ebx.field_0x64, esi);                // 0x442989..0x44298d: push esi; mov ecx, [ebx+0x64]; call sub_4426d0
  } else if (eax === 0x4) {                         // 0x44297a..0x44297d: cmp eax, 4; je 0x442994
    if ((ebx.field_0x74 | 0) === 0x2) {             // 0x442994..0x442998: cmp dword [ebx+0x74], 2; jne 0x4429d3
      const al = parseMessageThirdByte(esi);                   // 0x44299a..0x4429a0: push esi; call sub_442275; add esp, 4
      // 0x4429a3..0x4429ad: lea ecx, [ebx+0x78]; mov dl, byte [ecx]; cmp dl, al; mov [ebp-4], ecx; je 0x4429d3
      if ((ebx.field_0x78 & 0xff) !== (al & 0xff)) {
        ebx.field_0x78 = (al << 24) >> 24;          // 0x4429af: mov byte [ecx], al
        const al_1 = getSessionTurn(ebx.field_0x64);    // 0x4429b1..0x4429b4: mov ecx, [ebx+0x64]; call sub_442b50
        // 0x4429b9..0x4429be: mov ecx, [ebp-4]; cmp al, byte [ecx]; jne 0x4429d3
        if ((al_1 & 0xff) === (ebx.field_0x78 & 0xff)) {
          registerSessionTurnDone(ebx.field_0x64);               // 0x4429c0..0x4429c3: mov ecx, [ebx+0x64]; call sub_4427a0
        }
      }
    }
  } else {
    appendSessionRecord(ebx.field_0x64, esi);                // 0x4429ca..0x4429ce: push esi; mov ecx, [ebx+0x64]; call sub_4426d0
  }
  return 0;                                         // 0x4429d3: xor eax, eax
}

// Port of sub_442a07 — PseudoC-result/sub_442a07.c; ghidra fcn.00442a07.c; disasm 0x442a07
// thiscall on Pool80: returns the dword at +0x64 (owning Pool8C).
/** Returns the game session that owns a player node. */
export function getPlayerNodeSession(node) {
  const eax = node;                                  // 0x442a0b..0x442a0e: mov [ebp-4], ecx; mov eax, [ebp-4]
  return eax.field_0x64;                            // 0x442a11: mov eax, dword [eax+0x64]
}

// Port of sub_442a18 — PseudoC-result/sub_442a18.c; ghidra fcn.00442a18.c; disasm 0x442a18
// thiscall on Pool80: returns the dword at +0x68.
/** Returns how many bytes of the session log were sent to this player. */
export function getPlayerNodeSentOffset(node) {
  const eax = node;                                  // 0x442a1c..0x442a1f: mov [ebp-4], ecx; mov eax, [ebp-4]
  return eax.field_0x68 | 0;                        // 0x442a22: mov eax, dword [eax+0x68]
}

// Port of sub_442a30 — PseudoC-result/sub_442a30.c; ghidra fcn.00442a30.c; disasm 0x442a30
// thiscall on Pool80, ret 4: +0x68 = s0; if state is 1 and the owner's +0x7c equals it, set state 2, format a
// record (sub_442380) and write it through the owner (sub_4426d0), then sub_4427a0 on the owner.
// Returns ax-only per _abi.json; eax per path is returned as the original leaves it (no caller reads it).
/** Stores the sent offset; once a joining player catches up, logs its join and counts it. */
export function updatePlayerSentOffset(node, offset) {
  const var_104 = new Uint8Array(0x104);            // [ebp-0x104]: char[0x104] local (sub esp, 0x104 @0x442a33)
  const ebx = node;                                  // 0x442a3a: mov ebx, ecx
  let eax = offset;                                     // 0x442a3c: mov eax, [ebp+8]
  ebx.field_0x68 = eax;                             // 0x442a3f: mov [ebx+0x68], eax
  if ((ebx.field_0x74 | 0) !== 0x1) {               // 0x442a42..0x442a46: cmp dword [ebx+0x74], 1; jne 0x442a88
    return eax;
  }
  eax = getSessionLogLength(ebx.field_0x64);                 // 0x442a48..0x442a4b: mov ecx, [ebx+0x64]; call sub_4427d6
  if (eax !== (ebx.field_0x68 | 0)) {               // 0x442a50..0x442a53: cmp eax, [ebx+0x68]; jne 0x442a88
    return eax;
  }
  ebx.field_0x74 = 0x2;                             // 0x442a55: mov dword [ebx+0x74], 2
  // 0x442a5c..0x442a69: push dword [ebx+0x7a]; push dword [ebx+0x7c]; push &[ebp-0x104]; call sub_442380.
  // The dword pushed from +0x7a is read by sub_442380 as a word (movsx word [ebp+0x10] @0x442388), so only the
  // int16 field +0x7a is passed (decision X1).
  formatPlayerCaughtUpRecord(var_104, ebx.field_0x7c, ebx.field_0x7a);
  appendSessionRecord(ebx.field_0x64, var_104);              // 0x442a6e..0x442a78: push &[ebp-0x104]; mov ecx, [ebx+0x64]; call sub_4426d0
  eax = registerSessionTurnDone(ebx.field_0x64);                 // 0x442a7d..0x442a80: mov ecx, [ebx+0x64]; call sub_4427a0
  // 0x442a85: add esp, 0xc (sub_442380's three slots)
  return eax;
}

// Port of sub_442aa1 — PseudoC-result/sub_442aa1.c; ghidra fcn.00442aa1.c; disasm 0x442aa1
// thiscall on Pool80: returns the byte at +0x78 in al.
/** Returns the player's last acknowledged turn byte. */
export function getPlayerNodeTurn(node) {
  const eax = node;                                  // 0x442aa5..0x442aa8: mov [ebp-4], ecx; mov eax, [ebp-4]
  // 0x442aab: mov al, byte [eax+0x78]. The upper 24 bits of eax are the object pointer's; the only caller
  // (0x44281b, sub_442800) compares al only.
  return eax.field_0x78 & 0xff;
}

// Port of sub_442ab2 — PseudoC-result/sub_442ab2.c; ghidra fcn.00442ab2.c; disasm 0x442ab2
// thiscall on Pool80, ret 4: state +0x74 = s0. eax = s0 on return.
/** Sets a player node's state (0 free, 1 joining, 2 active, 3 disconnected). */
export function setPlayerNodeState(node, state) {
  const eax = state;                                   // 0x442ab9: mov eax, [ebp+8]
  node.field_0x74 = eax | 0;                         // 0x442abc..0x442abf: mov ecx, [ebp-4]; mov [ecx+0x74], eax
  return eax;
}

// Port of sub_442ac8 — PseudoC-result/sub_442ac8.c; ghidra fcn.00442ac8.c; disasm 0x442ac8
// thiscall on Pool80: returns the word at +0x7a in ax.
/** Returns a player node's player id word. */
export function getPlayerNodeId(node) {
  const eax = node;                                  // 0x442acc..0x442acf: mov [ebp-4], ecx; mov eax, [ebp-4]
  // 0x442ad2: mov ax, word [eax+0x7a]. The upper 16 bits of eax are the object pointer's; the only caller
  // (0x444ec8, sub_444de7) stores ax only.
  return eax.field_0x7a;
}

// Port of sub_442ae0 — PseudoC-result/sub_442ae0.c; ghidra fcn.00442ae0.c; disasm 0x442ae0
// thiscall on Pool80, ret 4: (int16)+0x7a = low word of s0. Returns ax-only (the stored word).
/** Sets a player node's player id word. */
export function setPlayerNodeId(node, playerId) {
  const ax = lo16s(playerId);                             // 0x442ae7: mov ax, word [ebp+8]
  node.field_0x7a = ax;                              // 0x442aeb..0x442aee: mov ecx, [ebp-4]; mov word [ecx+0x7a], ax
  return ax;
}

// Port of sub_442af8 — PseudoC-result/sub_442af8.c; ghidra (absent); disasm 0x442af8
// thiscall on Pool80 (ecx param per Q10, _abi.json q10_ecx_added): returns the dword at +0x7c.
/** Returns the player node's start offset dword (+0x7c). */
export function getPlayerNodeStartOffset(node) {
  const eax = node;                                  // 0x442afc..0x442aff: mov [ebp-4], ecx; mov eax, [ebp-4]
  return eax.field_0x7c | 0;                        // 0x442b02: mov eax, dword [eax+0x7c]
}

// Port of sub_442b10 — PseudoC-result/sub_442b10.c; ghidra fcn.00442b10.c; disasm 0x442b10
// thiscall on Pool80, ret 4: +0x7c = s0. eax = s0 on return.
/** Sets the player node's start offset dword (+0x7c). */
export function setPlayerNodeStartOffset(node, offset) {
  const eax = offset;                                   // 0x442b17: mov eax, [ebp+8]
  node.field_0x7c = eax | 0;                         // 0x442b1a..0x442b1d: mov ecx, [ebp-4]; mov [ecx+0x7c], eax
  return eax;
}

// Port of sub_442b26 — PseudoC-result/sub_442b26.c; ghidra (absent); disasm 0x442b26
// Static initializer: construct the 1000 Pool80 elements of G.data_4c3c58 with sub_442930.
/** Static initializer: constructs the 1000 player node slots. */
export function initPlayerNodePool() {
  // 0x442b29..0x442b3f: push 0 (dtor); push 0x442930 (ctor); push 0x3e8 (count); push 0x80 (size);
  // push 0x4c3c58 (array); call sub_46b8e8 (__vec_ctor); 0x442b44: add esp, 0x14
  return crtVecCtor(G.data_4c3c58, 0x80, 0x3e8, 0x442930, 0);
}

// Port of sub_442b50 — PseudoC-result/sub_442b50.c; ghidra fcn.00442b50.c; disasm 0x442b50
// thiscall on Pool8C: returns the byte at +0x76 in al.
/** Returns the session's current turn byte. */
export function getSessionTurn(session) {
  const eax = session;                                  // 0x442b54..0x442b57: mov [ebp-4], ecx; mov eax, [ebp-4]
  // 0x442b5a: mov al, byte [eax+0x76]. The upper 24 bits of eax are the object pointer's; the only caller
  // (0x4429b4, sub_442960) compares al only.
  return eax.field_0x76 & 0xff;
}

// Port of sub_442c32 — PseudoC-result/sub_442c32.c; ghidra fcn.00442c32.c; disasm 0x442c32
// thiscall on CPacket, ret 4: returns 1 if the packet text (field_0x8 from [1]) contains two spaces and the
// number after the second one (atoi) equals the low word of s0; else 0.
/** True if the packet's third token parses to the given player number. */
export function isPacketForPlayer(packet, playerNumber) {
  const esi = packet;                                  // 0x442c37: mov esi, ecx
  let ebx = 0x1;                                    // 0x442c39: mov ebx, 1
  let edx = 0;                                      // 0x442c3e: xor edx, edx
  if (esi.field_0x8[1] !== 0) {                     // 0x442c40..0x442c43: cmp byte [esi+9], dl; jne 0x442c7a
    let ecxIdx = 1;                                 // 0x442c7a: lea ecx, [esi+9] (= field_0x8 + 1)
    for (;;) {
      // UNVERIFIED: if field_0x8 holds no NUL after [1] before the second space, the original reads past the
      // 256-byte array (into +0x108 and beyond) here.
      if (esi.field_0x8[ecxIdx] === 0x20) {         // 0x442c7d..0x442c80: cmp byte [ecx], 0x20; jne 0x442c83
        edx = (edx + 1) | 0;                        // 0x442c82: inc edx
      }
      ecxIdx = ecxIdx + 1;                          // 0x442c83: inc ecx
      ebx = (ebx + 1) | 0;                          // 0x442c84: inc ebx
      if (uge(edx, 0x2)) break;                     // 0x442c85..0x442c88: cmp edx, 2; jae 0x442c45
      if (esi.field_0x8[ecxIdx] === 0) break;       // 0x442c8a..0x442c8d: cmp byte [ecx], 0; jne 0x442c7d; jmp 0x442c45
    }
  }
  // 0x442c45..0x442c48: cmp edx, 2; jne 0x442c72
  if (edx === 0x2) {
    if (esi.field_0x8[ebx] !== 0) {                 // 0x442c4a..0x442c4f: cmp byte [esi+ebx+8], 0; je 0x442c72
      // 0x442c51..0x442c5e: ecx = esi + ebx + 8; push ecx; call sub_46c9dc (atoi); add esp, 4
      const eax = atoi(esi.field_0x8.subarray(ebx));
      if ((eax & 0xffff) === (playerNumber & 0xffff)) {       // 0x442c61..0x442c65: cmp ax, word [ebp+8]; jne 0x442c72
        return 0x1;                                 // 0x442c67: mov eax, 1
      }
    }
  }
  return 0;                                         // 0x442c72: xor eax, eax
}
