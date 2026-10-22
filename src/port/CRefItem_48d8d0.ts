// CRefItem_48d8d0 — vtable 0x48d8d0, size 0x1c, TCP connection item (docs/specs/structs/Network.md §CRefItem_48d8d0).
// Base CRefItem (0x477800, WorldScheduler.md §K), tag 0. +0x8 = error code, +0xc = socket, +0x10 = Pool80 element
// (pointer), +0x14 = owning TCP server object (pointer), +0x18 = state (0/1/2).
// <imports>
import { zeroInit } from "../runtime/layouts.js";
import { lo16s, localRef, pack16 } from "../runtime/mem.js";
import { Ordinal_WSOCK32_3 } from "../runtime/win32.js";
import { CRefItem, setClass } from "./classes.ts";
import { crtOperatorNew, crtOperatorDelete } from "./crt.js";
import { recvWholeMessage, sendLengthPrefixedMessage, sendSocketBytes } from "./free_433b20.js";
import { parseMessageCode, formatJoinReplyMessage, parseJoinRequest, formatPlayerJoinRecord, getGameSession, findFreeGameSession, dropSessionPlayer, appendSessionRecord, readSessionLog } from "./free_440430.js";
import { getSessionLogLength, findFreePlayerNode, handlePlayerNodeMessage, getPlayerNodeSession, getPlayerNodeSentOffset, updatePlayerSentOffset, getPlayerNodeId, setPlayerNodeId, setPlayerNodeStartOffset } from "./free_4427a0.js";
import { nextServerPlayerId } from "./free_443ae4.js";
import { getServerBroadcastList, setServerStartFlag, getServerStartFlag } from "./free_445613.js";
// </imports>

// vtable 0x48d8d0
export class CRefItem_48d8d0 extends CRefItem {
    // Port of sub_445900 — PseudoC-result/sub_445900.c; ghidra (absent); disasm 0x445900
    // Deleting dtor (vtable 0x48d8d0 slot +0). __thiscall (ecx = this), 1 stack slot (ret 4): s0 = flags.
    destroy(flags: any): any {
        this.destructRefItem48d8d0();                                  // 0x44590a..0x44590c: mov ecx, ebx; call sub_444dc3
        if ((flags & 0x1) !== 0) {                           // 0x445911..0x445915: test byte [ebp+0x8], 1; je 0x445920
          crtOperatorDelete(this);                                // 0x445917..0x44591d: push ebx; call sub_46af0c (operator delete); add esp, 4
        }
      return this;                                         // 0x445920: mov eax, ebx
    }

    // Port of sub_444d90 — PseudoC-result/sub_444d90.c; ghidra fcn.00444d90.c; disasm 0x444d90
    // Ctor. __thiscall (ecx = this), 2 stack slots (ret 8): s0 = socket, s1 = owner (server object).
    /** Constructor (CRefItem_48d8d0). */
    initRefItem48d8d0(s0: any, s1: any): any {
      this.initRefItem(0x0);                               // 0x444d96..0x444d9a: push 0; mov ecx, ebx; call sub_4176c0
      setClass(this, CRefItem_48d8d0);                             // 0x444d9f: mov dword [ebx], 0x48d8d0
      this.field_0x8 = 0;                                  // 0x444da5..0x444da7: xor eax, eax; mov [ebx+0x8], eax
      this.field_0xc = s0 | 0;                             // 0x444daa..0x444dad: mov ecx, [ebp+0x8]; mov [ebx+0xc], ecx
      this.field_0x10 = 0;                                 // 0x444db0: mov [ebx+0x10], eax
      // 0x444db3..0x444db6: mov ecx, [ebp+0xc]; mov [ebx+0x14], ecx. The value is the server object pointer
      // (sub_445098 passes [this+0x14] as ecx to sub_445930/sub_445950/sub_445542), kept as a reference.
      this.field_0x14 = s1;
      this.field_0x18 = 0;                                 // 0x444db9: mov [ebx+0x18], eax
      return this;                                         // 0x444dbc: mov eax, ebx
    }

    // Port of sub_444dc3 — PseudoC-result/sub_444dc3.c; ghidra fcn.00444dc3.c; disasm 0x444dc3
    // Dtor (non-deleting). __thiscall (ecx = this), plain ret. Closes the socket +0xc unless it is -1.
    /** Destructor (CRefItem_48d8d0); does not free the object. */
    destructRefItem48d8d0(): any {
      setClass(this, CRefItem_48d8d0);                             // 0x444dc9: mov dword [ebx], 0x48d8d0
      const eax = this.field_0xc;                          // 0x444dcf: mov eax, [ebx+0xc]
      if (eax !== -1) {                                   // 0x444dd2..0x444dd5: cmp eax, -1; je 0x444ddd
        Ordinal_WSOCK32_3(eax);                           // 0x444dd7..0x444dd8: push eax; call sub_472c80 (thunk `jmp [0x401df8]` → WSOCK32 #3 closesocket, called by import name)
      }
      return this.destructRefItem();                             // 0x444ddd..0x444ddf: mov ecx, ebx; call sub_417710 (eax = its result)
    }

    // Port of sub_444de7 — PseudoC-result/sub_444de7.c; ghidra fcn.00444de7.c; disasm 0x444de7
    // __thiscall (ecx = this), plain ret. State-1 handler: receives one message and dispatches on its code
    // (0x32 / 6 / 0x12, parsed by sub_442210). Errors go to +0x8. eax on return = the last value left in eax.
    /** Receives one control message from the socket and dispatches on its code (0x32/6/0x12). */
    receiveCommandMessage(): any {
      const var_118 = new Uint8Array(0x100);              // [ebp-0x118] receive buffer, 0x100 bytes (stack, §12c)
      // [ebp-0x16] (int16 via "%d") and [ebp-0x14] (int32 via "%ld") are sscanf outputs of sub_4422e0. The %d store
      // writes 4 bytes at -0x16; the %ld store at -0x14 then overwrites its upper half, so `push dword [ebp-0x16]`
      // = pack16(low word of %d, low word of %ld).
      // In the 0x32 path [ebp-0x16] is never written (stack garbage; 0 here), but it only reaches the high word of the
      // `push dword [ebp-0x18]` @0x444f58, and sub_4422a4 reads only `movsx eax, word [ebp+0x10]` (0x4422ac), i.e.
      // [ebp-0x18]. The garbage is never observed.
      const var_16 = localRef(0);
      const var_14 = localRef(0);
      let var_18: any = 0;                                     // [ebp-0x18] word
      // 0x444df4..0x444e08: push 0x100; lea ecx, [ebp-0x118]; push ecx; push [ebx+0xc]; call sub_433bf0; add esp, 0xc
      let eax: any = recvWholeMessage(this.field_0xc, var_118, 0x100);
      let esi: any = lo16s(eax);                               // 0x444e0b..0x444e0d: mov esi, eax; movsx esi, si
      if (esi === -1) {                                   // 0x444e10..0x444e13: cmp esi, -1; jne 0x444e22
        this.field_0x8 = 2;                                // 0x444e15: mov dword [ebx+0x8], 2
        return eax;                                       // 0x444e21: ret
      }
      if (esi <= 0) {                                     // 0x444e22..0x444e24: test esi, esi; jle 0x444f02
        return eax;                                       // 0x444f07: ret
      }
      eax = parseMessageCode(var_118);                          // 0x444e2a..0x444e36: lea ecx, [ebp-0x118]; push ecx; call sub_442210
      esi = eax;                                          // 0x444e39: mov esi, eax
      if ((esi & 0xffff) === 0x32) {                      // 0x444e3b..0x444e3f: cmp si, 0x32; je 0x444f08
        // 0x444f08
        esi = findFreeGameSession();                               // 0x444f08..0x444f0d: call sub_442423; mov esi, eax
        if (esi === 0) {                                  // 0x444f0f..0x444f11: test esi, esi; je 0x444f7d
          this.field_0x8 = 6;                              // 0x444f7d: mov dword [ebx+0x8], 6
          return esi;                                     // 0x444f89: ret (eax = 0)
        }

        esi.openGameSession();                                  // 0x444f13..0x444f15: mov ecx, esi; call sub_442450
        this.field_0x18 = 2;                               // 0x444f1a: mov dword [ebx+0x18], 2
        eax = findFreePlayerNode();                               // 0x444f21: call sub_4428f0
        this.field_0x10 = eax;                             // 0x444f26..0x444f29: lea ecx, [ebx+0x10]; mov [ecx], eax (var_4 = &+0x10)
        esi.appendPlayer(eax);                             // 0x444f2b..0x444f31: push eax; mov ecx, esi; call sub_442660
        eax = esi.allocatePlayerId();                            // 0x444f36..0x444f38: mov ecx, esi; call sub_4427c0
        var_18 = eax & 0xffff;                            // 0x444f3d: mov word [ebp-0x18], ax
        setPlayerNodeId(this.field_0x10, eax);                  // 0x444f41..0x444f47: push eax; ecx = [var_4]; call sub_442ae0
        setPlayerNodeStartOffset(this.field_0x10, 0x0);                  // 0x444f4c..0x444f53: push 0; ecx = [var_4]; call sub_442b10
        // 0x444f58..0x444f64: push dword [ebp-0x18]; push 0; lea ecx, [ebp-0x118]; push ecx; call sub_4422a4
        formatJoinReplyMessage(var_118, 0x0, pack16(var_18, var_16.get()));
        // 0x444f69..0x444f78: lea ecx, [ebp-0x118]; push ecx; push [ebx+0xc]; call sub_433d30; add esp, 0x14
        eax = sendLengthPrefixedMessage(this.field_0xc, var_118);
        return eax;                                       // 0x444f7b: jmp 0x444f02 -> ret
      }
      if ((esi & 0xffff) === 0x6) {                       // 0x444e45..0x444e49: cmp si, 6; je 0x444f8a
        // 0x444f8a..0x444f9e: lea eax, [ebp-0x14]; push eax; lea eax, [ebp-0x16]; push eax; lea eax, [ebp-0x118];
        // push eax; call sub_4422e0; add esp, 0xc
        eax = parseJoinRequest(var_118, var_16, var_14);
        if (lo16s(eax) < 0) {                             // 0x444fa1..0x444fa6: xor ecx, ecx; cmp ax, cx; js 0x445071
          this.field_0x8 = 7;                              // 0x445071: mov dword [ebx+0x8], 7
          return eax;                                     // 0x44507d: ret
        }

        // 0x444fac..0x444fb4: push dword [ebp-0x16]; call sub_4423c0; add esp, 4
        eax = getGameSession(pack16(var_16.get(), var_14.get()));
        esi = eax;                                        // 0x444fb7: mov esi, eax
        if (esi === 0) {                                  // 0x444fb9..0x444fbb: test esi, esi; je 0x44507e
          this.field_0x8 = 8;                              // 0x44507e: mov dword [ebx+0x8], 8
          return eax;                                     // 0x44508a: ret
        }
        eax = esi.getUseState();                            // 0x444fc1..0x444fc3: mov ecx, esi; call sub_4427e7
        if (eax === 0) {                                  // 0x444fc8..0x444fca: test eax, eax; je 0x44507e
          this.field_0x8 = 8;                              // 0x44507e: mov dword [ebx+0x8], 8
          return eax;                                     // 0x44508a: ret
        }
        this.field_0x18 = 2;                               // 0x444fd0: mov dword [ebx+0x18], 2
        eax = findFreePlayerNode();                               // 0x444fd7: call sub_4428f0
        this.field_0x10 = eax;                             // 0x444fdc..0x444fdf: lea ecx, [ebx+0x10]; mov [ecx], eax (var_8 = &+0x10)
        esi.appendPlayer(eax);                             // 0x444fe1..0x444fe7: push eax; mov ecx, esi; call sub_442660
        eax = esi.allocatePlayerId();                            // 0x444fec..0x444fee: mov ecx, esi; call sub_4427c0
        var_18 = eax & 0xffff;                            // 0x444ff3: mov word [ebp-0x18], ax
        setPlayerNodeId(this.field_0x10, eax);                  // 0x444ff7..0x444ffd: push eax; ecx = [var_8]; call sub_442ae0
        setPlayerNodeStartOffset(this.field_0x10, var_14.get());         // 0x445002..0x44500a: push [ebp-0x14]; ecx = [var_8]; call sub_442b10
        // 0x44500f..0x44501c: push dword [ebp-0x18]; push [ebp-0x14]; lea ecx, [ebp-0x118]; push ecx; call sub_4422a4
        formatJoinReplyMessage(var_118, var_14.get(), pack16(var_18, var_16.get()));
        // 0x445021..0x44502b: lea ecx, [ebp-0x118]; push ecx; push [ebx+0xc]; call sub_433d30
        sendLengthPrefixedMessage(this.field_0xc, var_118);
        // 0x445030..0x44503c: push 0; push dword [ebp-0x18]; lea ecx, [ebp-0x118]; push ecx; call sub_442344
        formatPlayerJoinRecord(var_118, pack16(var_18, var_16.get()), 0x0);
        // 0x445041..0x44504f: lea ecx, [ebp-0x118]; push ecx; mov ecx, esi; call sub_4426d0; add esp, 0x20
        eax = appendSessionRecord(esi, var_118);
        return eax;                                       // 0x445052: jmp 0x444f02 -> ret
      }
      if ((esi & 0xffff) !== 0x12) {                      // 0x444e4f..0x444e53: cmp si, 0x12; jne 0x444f02
        return eax;                                       // 0x444f07: ret
      }
      // 0x444e59..0x444e6d: lea eax, [ebp-0x14]; push eax; lea eax, [ebp-0x16]; push eax; lea eax, [ebp-0x118];
      // push eax; call sub_4422e0; add esp, 0xc
      eax = parseJoinRequest(var_118, var_16, var_14);
      if (lo16s(eax) < 0) {                               // 0x444e70..0x444e73: test ax, ax; js 0x445057
        this.field_0x8 = 9;                                // 0x445057: mov dword [ebx+0x8], 9
        return eax;                                       // 0x445063: ret
      }
      // 0x444e79..0x444e81: push dword [ebp-0x16]; call sub_4423c0; add esp, 4
      eax = getGameSession(pack16(var_16.get(), var_14.get()));
      esi = eax;                                          // 0x444e84: mov esi, eax
      if (esi === 0) {                                    // 0x444e86..0x444e88: test esi, esi; je 0x445064
        this.field_0x8 = 0xa;                              // 0x445064: mov dword [ebx+0x8], 0xa
        return eax;                                       // 0x445070: ret
      }
      eax = esi.getUseState();                              // 0x444e8e..0x444e90: mov ecx, esi; call sub_4427e7
      if (eax === 0) {                                    // 0x444e95..0x444e97: test eax, eax; je 0x445064
        this.field_0x8 = 0xa;                              // 0x445064: mov dword [ebx+0x8], 0xa
        return eax;                                       // 0x445070: ret
      }
      this.field_0x18 = 2;                                 // 0x444e9d: mov dword [ebx+0x18], 2
      eax = esi.findDisconnectedPlayer();                              // 0x444ea4..0x444ea6: mov ecx, esi; call sub_4425f6
      this.field_0x10 = eax;                               // 0x444eab..0x444eae: lea ecx, [ebx+0x10]; mov [ecx], eax (var_c = &+0x10)
      if (eax === 0) {                                    // 0x444eb0..0x444eb5: test eax, eax; je 0x44508b
        this.field_0x8 = 0xb;                              // 0x44508b: mov dword [ebx+0x8], 0xb
        return eax;                                       // 0x445097: ret
      }
      esi.reactivatePlayer(eax);                               // 0x444ebb..0x444ebe: push eax; mov ecx, esi; call sub_442634
      var_18 = getPlayerNodeId(this.field_0x10) & 0xffff;       // 0x444ec3..0x444ecd: ecx = [var_c]; call sub_442ac8; mov word [ebp-0x18], ax
      setPlayerNodeStartOffset(this.field_0x10, var_14.get());           // 0x444ed1..0x444ed9: push [ebp-0x14]; ecx = [var_c]; call sub_442b10
      // 0x444ede..0x444eeb: push dword [ebp-0x18]; push [ebp-0x14]; lea ecx, [ebp-0x118]; push ecx; call sub_4422a4
      formatJoinReplyMessage(var_118, var_14.get(), pack16(var_18, var_16.get()));
      // 0x444ef0..0x444eff: lea ecx, [ebp-0x118]; push ecx; push [ebx+0xc]; call sub_433d30; add esp, 0x14
      eax = sendLengthPrefixedMessage(this.field_0xc, var_118);
      return eax;                                         // 0x444f02..0x444f07: ret
    }

    // Port of sub_445098 — PseudoC-result/sub_445098.c; ghidra fcn.00445098.c; disasm 0x445098
    // __thiscall (ecx = this), plain ret. Receive state machine on +0x18 (0 = handshake packet, 1 = sub_444de7,
    // 2 = stream data into the Pool80 element +0x10). Error codes go to +0x8. No caller reads eax.
    /** Runs the receive state machine: handshake, command messages, or file data streaming. */
    processReceive(): any {
      const var_108 = new Uint8Array(0x100);              // [ebp-0x108] receive buffer, 0x100 bytes (stack, §12c)
      if (this.field_0x8 !== 0) {                          // 0x4450a6..0x4450aa: cmp dword [edi+0x8], 0; jne 0x44516b
        return;                                           // eax not set: original returns caller's stale eax
      }
      const eax_state = this.field_0x18;                   // 0x4450b0: mov eax, [edi+0x18]
      if (eax_state === 0) {                              // 0x4450b3..0x4450b5: test eax, eax; je 0x4450ce
        // 0x4450ce
        const var_10c = getServerBroadcastList(this.field_0x14);       // 0x4450ce..0x4450d6: mov ecx, [edi+0x14]; call sub_445930; mov [ebp-0x10c], eax
        // 0x4450dc..0x4450f0: push 0x100; lea ecx, [ebp-0x108]; push ecx; push [edi+0xc]; call sub_433bf0; add esp, 0xc
        const eax = recvWholeMessage(this.field_0xc, var_108, 0x100);
        const esi = lo16s(eax);                           // 0x4450f3..0x4450f5: mov esi, eax; movsx esi, si
        if (esi === -1) {                                 // 0x4450f8..0x4450fb: cmp esi, -1; je 0x445172
          this.field_0x8 = 2;                              // 0x445172: mov dword [edi+0x8], 2
          return eax;                                     // 0x44517f: ret
        }
        if (esi < 1) {                                    // 0x4450fd..0x445100: cmp esi, 1; jl 0x44516b
          return eax;                                     // 0x445171: ret
        }
        let ebx: any = crtOperatorNew(0x10c);                      // 0x445102..0x44510f: push 0x10c; call operator new; mov ebx, eax
        if (ebx !== 0) {                                  // 0x445111..0x445113: test ebx, ebx; je 0x44511e
          zeroInit(ebx, 'CPacket');                       // decision X2: new memory is zero-filled
          ebx = ebx.initPacket();                          // 0x445115..0x44511c: mov ecx, ebx; call sub_442b70; mov ebx, eax
        }
        if (ebx === 0) {                                  // 0x44511e..0x445120: test ebx, ebx; je 0x445180
          this.field_0x8 = 1;                              // 0x445180: mov dword [edi+0x8], 1
          return ebx;                                     // 0x44518d: ret (eax = 0)
        }

        ebx.setPayloadBytes(var_108, esi);                    // 0x445122..0x44512c: push esi; lea ecx, [ebp-0x108]; push ecx; mov ecx, ebx; call sub_443150
        let r: any = ebx.isTextControlMessage();                          // 0x445131..0x445133: mov ecx, ebx; call sub_443197
        if (r === 0) {                                    // 0x445138..0x44513a: test eax, eax; je 0x445220
          this.field_0x8 = 3;                              // 0x445220: mov dword [edi+0x8], 3
          if (ebx !== 0) {                                // 0x445227..0x445229: test ebx, ebx; je 0x445233
            r = ebx.destroy(0x1);                // 0x44522b..0x445231: push 1; mov ecx, ebx; mov edx, [ebx]; call [edx]
          }
          return r;                                       // 0x445239: ret
        }
        r = ebx.getControlMessageType();                              // 0x445140..0x445142: mov ecx, ebx; call sub_443fd0
        if (r === 0) {                                    // 0x445147..0x445149: test eax, eax; je 0x445155
          // 0x445155
          if (ebx !== 0) {                                // 0x445155..0x445157: test ebx, ebx; je 0x445161
            ebx.destroy(0x1);                    // 0x445159..0x44515f: push 1; mov ecx, ebx; mov edx, [ebx]; call [edx]
          }
          return setServerStartFlag(this.field_0x14, 0x1);         // 0x445161..0x445166: push 1; mov ecx, [edi+0x14]; call sub_445950 -> ret
        }
        if (r === 0x1) {                                  // 0x44514b..0x44514e: cmp eax, 1; je 0x4451b2
          // 0x4451b2
          // 0x4451b2..0x4451bd: mov ecx, [edi+0x14]; call sub_445542; push eax; mov ecx, ebx; call sub_442c91
          // sub_445542 writes only ax (0x445550); the upper 16 bits of the pushed dword are the server object pointer's
          // high half, but sub_442c91 reads only `movsx eax, word [ebp+0x8]` (0x442ca8), so the 16-bit value is exact.
          ebx.writePlayerIdMessage(nextServerPlayerId(this.field_0x14));
          const len = ebx.getPayloadLength();                    // 0x4451c2..0x4451c9: mov ecx, ebx; call sub_405230; push eax
          const buf = ebx.getPayloadBuffer();                    // 0x4451ca..0x4451d1: mov ecx, ebx; call sub_405250; push eax
          r = sendSocketBytes(this.field_0xc, buf, len);        // 0x4451d2..0x4451d5: push [edi+0xc]; call sub_433d70
          if (ebx !== 0) {                                // 0x4451da..0x4451dc: test ebx, ebx; je 0x4451e6
            r = ebx.destroy(0x1);                // 0x4451de..0x4451e4: push 1; mov ecx, ebx; mov edx, [ebx]; call [edx]
          }
          return r;                                       // 0x4451e6..0x4451e9: add esp, 0xc; jmp 0x44516b -> ret
        }

        // 0x4451ee
        r = var_10c.insertItem(0x8, ebx);                // 0x4451ee..0x4451f7: push ebx; push 8; mov ecx, [ebp-0x10c]; call sub_41f3e0
        if ((r & 0xffff) === 0x1) {                       // 0x4451fc..0x445200: cmp ax, 1; je 0x44516b
          return r;                                       // 0x445171: ret
        }
        this.field_0x8 = 1;                                // 0x445206: mov dword [edi+0x8], 1
        if (ebx !== 0) {                                  // 0x44520d..0x44520f: test ebx, ebx; je 0x445219
          r = ebx.destroy(0x1);                  // 0x445211..0x445217: push 1; mov ecx, ebx; mov edx, [ebx]; call [edx]
        }
        return r;                                         // 0x44521f: ret
      }
      if (eax_state === 0x1) {                            // 0x4450b7..0x4450ba: cmp eax, 1; je 0x44523a
        return this.receiveCommandMessage();                           // 0x44523a..0x445241: mov ecx, edi; call sub_444de7; jmp 0x44516b -> ret
      }
      if (eax_state !== 0x2) {                            // 0x4450c0..0x4450c9: cmp eax, 2; je 0x445246; jmp 0x44516b
        return eax_state;                                 // 0x445171: ret (eax = [edi+0x18])
      }
      // 0x445246
      // 0x445246..0x44525a: push 0x100; lea ecx, [ebp-0x108]; push ecx; push [edi+0xc]; call sub_433bf0; add esp, 0xc
      let eax: any = recvWholeMessage(this.field_0xc, var_108, 0x100);
      let esi: any = lo16s(eax);                               // 0x44525d..0x44525f: mov esi, eax; movsx esi, si
      if (esi !== -1) {                                   // 0x445262..0x445265: cmp esi, -1; je 0x44518e
        // 0x44526b..0x445277: ebx = &edi->+0x10; [ebp-0x8] = &edi->+0x8; [ebp-0x4] = &edi->+0xc
        for (;;) {
          if (esi <= 0) {                                 // 0x44527a..0x44527c: test esi, esi; jle 0x44516b
            return eax;                                   // 0x445171: ret
          }
          // 0x445282..0x44528b: lea ecx, [ebp-0x108]; push ecx; mov ecx, [ebx]; call sub_442960
          eax = handlePlayerNodeMessage(this.field_0x10, var_108);
          if (lo16s(eax) < -1) {                          // 0x445290..0x445294: cmp ax, -1; jge 0x4452b3
            const esi_1 = getPlayerNodeSession(this.field_0x10);     // 0x445296..0x44529d: mov ecx, [ebx]; call sub_442a07; mov esi, eax
            dropSessionPlayer(esi_1, this.field_0x10, 0x1);       // 0x44529f..0x4452a5: push 1; push [ebx]; mov ecx, esi; call sub_442593
            this.field_0x8 = 5;                            // 0x4452aa..0x4452ad: mov ecx, [ebp-0x8]; mov dword [ecx], 5
          }
          // 0x4452b3..0x4452c9: push 0x100; lea ecx, [ebp-0x108]; push ecx; mov ecx, [ebp-0x4]; push [ecx];
          // call sub_433bf0; add esp, 0xc
          eax = recvWholeMessage(this.field_0xc, var_108, 0x100);
          esi = lo16s(eax);                               // 0x4452cc..0x4452ce: mov esi, eax; movsx esi, si
          if (esi === -1) {                               // 0x4452d1..0x4452d4: cmp esi, -1; je 0x44518e
            break;
          }
        }                                                 // 0x4452da: jmp 0x44527a
      }
      // 0x44518e
      const ebx = getPlayerNodeSession(this.field_0x10);             // 0x44518e..0x445196: mov ecx, [edi+0x10]; call sub_442a07; mov ebx, eax
      const ax = dropSessionPlayer(ebx, this.field_0x10, 0x1);    // 0x445198..0x44519f: push 1; push [edi+0x10]; mov ecx, ebx; call sub_442593
      this.field_0x8 = 4;                                  // 0x4451a4: mov dword [edi+0x8], 4
      // eax = sub_442593's ax-only result (_abi.json returns_detail: ax-only at 0x4451b1); no caller reads it.
      return ax;                                          // 0x4451b1: ret
    }

    // Port of sub_4452e0 — PseudoC-result/sub_4452e0.c; ghidra fcn.004452e0.c; disasm 0x4452e0
    // __thiscall (ecx = this), plain ret. Send state machine on +0x18 (0 = flush the server's queued packets, then
    // send a handshake packet; 1 = wait for +0x10; 2 = stream the Pool8C file through the Pool80 element +0x10).
    // No caller reads eax.
    /** Runs the send state machine: flush queue and handshake, wait, or stream file data. */
    processSend(): any {
      const var_408 = new Uint8Array(0x400);              // [ebp-0x408] send buffer, 0x400 bytes (stack, §12c)
      if (this.field_0x8 !== 0) {                          // 0x4452ee..0x4452f2: cmp dword [esi+0x8], 0; jne 0x445420
        return;                                           // eax not set: original returns caller's stale eax
      }
      const eax_state = this.field_0x18;                   // 0x4452f8: mov eax, [esi+0x18]
      if (eax_state === 0) {                              // 0x4452fb..0x4452fd: test eax, eax; je 0x445316
        // 0x445316..0x445329: push 4; mov ecx, [esi+0x14]; call sub_445930; mov edi, eax; mov ecx, edi;
        // call sub_41f3c2; mov ebx, eax. sub_445930 takes no stack slot: the `push 4` @0x445316 is the argument
        // of sub_41f3c2 (stack sharing, _abi.md §8).
        const edi = getServerBroadcastList(this.field_0x14);
        let ebx: any = edi.navigate(0x4);
        if (ebx !== 0) {                                  // 0x44532b..0x44532d: test ebx, ebx; jne 0x445427
          // 0x445427..0x44542a: lea ecx, [esi+0xc]; mov [ebp-0x8], ecx
          do {
            const len = ebx.getPayloadLength();                  // 0x44542d..0x445434: mov ecx, ebx; call sub_405230; push eax
            // 0x445435: call sub_405250 with ecx still = ebx (sub_405230 @0x405234 only stores ecx to [ebp-4]).
            const buf = ebx.getPayloadBuffer();
            // 0x44543a..0x445445: push eax; mov ecx, [ebp-0x8]; push [ecx]; call sub_433d70; add esp, 0xc
            sendSocketBytes(this.field_0xc, buf, len);
            ebx = edi.navigate(0x5);                   // 0x445448..0x445451: push 5; mov ecx, edi; call sub_41f3c2; mov ebx, eax
          } while (ebx !== 0);                            // 0x445453..0x445455: test ebx, ebx; jne 0x44542d
        }                                                 // 0x445457: jmp 0x445333

        // 0x445333
        const r = getServerStartFlag(this.field_0x14);             // 0x445333..0x445336: mov ecx, [esi+0x14]; call sub_445970
        if (r === 0) {                                    // 0x44533b..0x44533d: test eax, eax; je 0x445420
          return r;                                       // 0x445426: ret (eax = 0)
        }
        this.field_0x18 = 1;                               // 0x445343: mov dword [esi+0x18], 1
        ebx = crtOperatorNew(0x10c);                          // 0x44534a..0x445357: push 0x10c; call operator new; mov ebx, eax
        if (ebx !== 0) {                                  // 0x445359..0x44535b: test ebx, ebx; je 0x445366
          zeroInit(ebx, 'CPacket');                       // decision X2: new memory is zero-filled
          ebx = ebx.initPacket();                          // 0x44535d..0x445364: mov ecx, ebx; call sub_442b70; mov ebx, eax
        }
        if (ebx === 0) {                                  // 0x445366..0x445368: test ebx, ebx; je 0x44545c
          this.field_0x8 = 1;                              // 0x44545c: mov dword [esi+0x8], 1
          return ebx;                                     // 0x445469: ret (eax = 0)
        }

        ebx.writeQuitMessage();                                  // 0x44536e..0x445370: mov ecx, ebx; call sub_4430b0
        const len = ebx.getPayloadLength();                      // 0x445375..0x44537c: mov ecx, ebx; call sub_405230; push eax
        // 0x44537d: call sub_405250 with ecx still = ebx (sub_405230 @0x405234 only stores ecx to [ebp-4]).
        const buf = ebx.getPayloadBuffer();
        let eax: any = sendSocketBytes(this.field_0xc, buf, len);    // 0x445382..0x445386: push eax; push [esi+0xc]; call sub_433d70
        if (ebx !== 0) {                                  // 0x44538b..0x44538d: test ebx, ebx; je 0x445397
          eax = ebx.destroy(0x1);                // 0x44538f..0x445395: push 1; mov ecx, ebx; mov edx, [ebx]; call [edx]
        }
        return eax;                                       // 0x445397..0x44539a: add esp, 0xc; jmp 0x445420 -> ret
      }
      if (eax_state === 0x1) {                            // 0x4452ff..0x445302: cmp eax, 1; je 0x44539f
        if (this.field_0x10 !== 0) {                       // 0x44539f..0x4453a3: cmp dword [esi+0x10], 0; je 0x445420
          this.field_0x18 = 2;                             // 0x4453a5: mov dword [esi+0x18], 2
        }
        return eax_state;                                 // 0x445426: ret (eax = 1)
      }
      if (eax_state !== 0x2) {                            // 0x445308..0x445311: cmp eax, 2; je 0x4453ae; jmp 0x445420
        return eax_state;                                 // 0x445426: ret (eax = [esi+0x18])
      }
      // 0x4453ae..0x4453b1: lea ecx, [esi+0x10]; mov [ebp-0x4], ecx — every later `mov ecx, [ebp-4]; mov ecx, [ecx]`
      // re-reads esi->+0x10.
      const ebx = getPlayerNodeSession(this.field_0x10);             // 0x4453b4..0x4453bb: mov ecx, [ecx]; call sub_442a07; mov ebx, eax
      const t = getSessionLogLength(ebx);                          // 0x4453bd..0x4453c4: mov ecx, ebx; call sub_4427d6; push eax
      const c = getPlayerNodeSentOffset(this.field_0x10);               // 0x4453c5..0x4453cf: ecx = [[ebp-4]]; call sub_442a18; mov ecx, eax
      if ((t | 0) <= (c | 0)) {                           // 0x4453d1..0x4453d4: pop eax; cmp eax, ecx; jle 0x445420 (signed)
        return t;                                         // 0x445426: ret (eax = popped sub_4427d6 result)
      }
      const n = getPlayerNodeSentOffset(this.field_0x10);               // 0x4453d6..0x4453e0: ecx = [[ebp-4]]; call sub_442a18; push eax
      // 0x4453e1..0x4453ef: push 0x400; lea ecx, [ebp-0x408]; push ecx; mov ecx, ebx; call sub_442716
      const got = readSessionLog(ebx, var_408, 0x400, n);
      // 0x4453f4..0x445404: push eax; lea ecx, [ebp-0x408]; push ecx; push [esi+0xc]; call sub_433d70; mov edi, eax
      const edi = sendSocketBytes(this.field_0xc, var_408, got);
      // 0x445406..0x445410: ecx = [[ebp-4]]; call sub_442a18; add eax, edi
      const eax = (getPlayerNodeSentOffset(this.field_0x10) + edi) | 0;
      // 0x445412..0x44541d: push eax; ecx = [[ebp-4]]; call sub_442a30; add esp, 0xc
      return updatePlayerSentOffset(this.field_0x10, eax);             // 0x445426: ret (eax = sub_442a30's result)
    }
}
