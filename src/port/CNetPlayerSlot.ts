// CNetPlayerSlot (part 1) — vtable 0x48df50, base CRefItem 0x477800, size 0xe0 (docs/specs/structs/Network.md
// §CNetPlayerSlot; _layouts.json "CNetPlayerSlot"). One slot per remote player (CCUDPGameCommunication +0x188).
// Fields: CList +0x8/+0x18/+0x28/+0x38/+0x48 (nested, X5/§4), +0x58 out seq, +0x5c last acked seq, +0x60/+0x64 ticks,
// i16 +0x68..+0x6e, i8 +0x70/+0x71, SOCKADDR_IN +0x78 (nested, X4), i8 +0x88 id, i8 +0x89, i32[10] +0x8c / +0xb4,
// +0xdc ring index.
// Faithful port; see docs/specs/structs/_conventions.md.
//
// CNetPlayerSlot (part 2) — vtable 0x48df50, base CRefItem, size 0xe0 (docs/specs/structs/Network.md §CNetPlayerSlot;
// _layouts.json "CNetPlayerSlot"). Virtual getters/setters and list helpers 0x45b218..0x45b5a0.
// Faithful port; see docs/specs/structs/_conventions.md.
//
// CNetPlayerSlot_part3.js — CNetPlayerSlot (vtable 0x48df50, size 0xe0, Network.md §CNetPlayerSlot), batch N_45b5c0.
// Strict port of: sub_45b5c0, sub_45b5e0, sub_45b600, sub_45b620, sub_45b640, sub_45b660, sub_45b680, sub_45b6a0,
// sub_45b6c0. All are vtable 0x48df50 slot targets (ecx = this, _abi.md Q1).
//
// Fields (per _layouts.json CNetPlayerSlot): +0x64 i32, +0x6e i16, +0x71 i8, +0x72 i16, +0x74 i16 (all sign
// "undetermined"; stored in the canonical signed form, §2).
// <imports>
import { G } from "../runtime/globals.js";
import { zeroInit } from "../runtime/layouts.js";
import { hi16u, lo16s, lo16u, localRef, ugt, ule, ult, wr32 } from "../runtime/mem.js";
import { Ordinal_WSOCK32_10, Ordinal_WSOCK32_9 } from "../runtime/win32.js";
import { sub_414d80, sub_41f2b0, sub_41f2c7, sub_41f3c2, sub_41f3e0, sub_41f670 } from "./CList.js";
import { CRefItem, setClass, sub_442e25, sub_443fd0, sub_459c60, sub_45a0f8, sub_45a8b5, sub_45a8e4, sub_45a956, sub_45b6e0 } from "./classes.ts";
import { sub_46956c, sub_46a378, sub_46af0c, sub_46b37c } from "./crt.js";
import { sub_408b87 } from "./free_407e51.js";
import { sub_443752, sub_443814 } from "./free_4431c0.js";
import { sub_45a560, sub_45a908 } from "./free_457d79.js";
// </imports>

// vtable 0x48df50
export class CNetPlayerSlot extends CRefItem {
    // Port of sub_45ac41 — PseudoC-result/sub_45ac41.c; ghidra fcn.0045ac41.c; disasm 0x45ac41
    // vt+0x4c. __thiscall (ecx = this), 1 stack slot (ret 4). Sets +0x5c (last acknowledged sequence); returns s0.
    /** Set last in-order received sequence (+0x5c). */
    setAckSequence(seq: any): any {
      this.field_0x5c = seq | 0;                       // 0x45ac4b..0x45ac4e: mov ecx, [ebp-4]; mov [ecx+0x5c], eax
      return seq;                                       // 0x45ac54: ret 0x4
    }

    // Port of sub_45ac57 — PseudoC-result/sub_45ac57.c; ghidra fcn.0045ac57.c; disasm 0x45ac57
    // vt+0x08 (send). __thiscall (ecx = this), 1 stack slot (ret 4): s0 = CPacketAck to send. Stamps it with
    // (+0x58 seq, +0x89 byte, +0x5c ack), queues it in the unacknowledged list +0x8, advances +0x58 modulo 0xffffffff, and
    // for message types 0xb / 0xc forwards it to the comm object data_4e3a04 (sub_459c60).
    /** Stamp seq/sender/ack, queue in outgoing list; send types 0xb/0xc immediately. */
    sendPacket(packet: any): any {
      // 0x45ac63: push dword [esi+0x5c] (s2)
      // 0x45ac66: push dword [esi+0x89] (s1). The dword push covers +0x89..+0x8c; sub_45a8e4 reads only the low byte
      // (mov al, byte [ebp+0xc]) — decision X1, _layouts.json 0x89:i32-arg8.
      // 0x45ac6c..0x45ac71: lea ecx, [esi+0x58]; push dword [ecx] (s0); mov [ebp-4], ecx
      // 0x45ac74..0x45ac76: mov ecx, edi; call sub_45a8e4
      sub_45a8e4(packet, this.field_0x58, this.field_0x89, this.field_0x5c);
      // 0x45ac7b: push ecx — ecx is still edi (sub_45a8e4 uses edx and leaves ecx unchanged, disasm 0x45a8e4..0x45a905)
      // 0x45ac7c..0x45ac81: push 0x8; lea ecx, [esi+0x8]; call sub_41f3e0
      sub_41f3e0(this.field_0x8, 8, packet);
      // 0x45ac86..0x45ac96: mov ecx, [ebp-4]; inc dword [ecx]; mov ebx, 0xffffffff; mov eax, [ecx]; xor edx, edx; div ebx
      const t = (this.field_0x58 + 1) >>> 0;
      this.field_0x58 = (t % 0xffffffff) | 0;            // 0x45ac96: mov [ecx], edx (unsigned remainder)
      let eax: any = sub_443fd0(packet);                        // 0x45ac98..0x45ac9a: mov ecx, edi; call sub_443fd0
      if (eax !== 0xb) {                                // 0x45ac9f..0x45aca2: cmp eax, 0xb; je 0x45acb0
        eax = sub_443fd0(packet);                          // 0x45aca4..0x45aca6: mov ecx, edi; call sub_443fd0
        if (eax !== 0xc) {                              // 0x45acab..0x45acae: cmp eax, 0xc; jne 0x45acbd
          return eax;                                   // 0x45acbd..0x45acc3: ret 0x4
        }
      }
      // 0x45acb0..0x45acb8: push esi; push edi; mov ecx, [0x4e3a04]; call sub_459c60
      return sub_459c60(G.data_4e3a04, packet, this);       // 0x45acc3: ret 0x4
    }

    // Port of sub_45acc6 — PseudoC-result/sub_45acc6.c; ghidra fcn.0045acc6.c; disasm 0x45acc6
    // vt+0x10. __thiscall (ecx = this), plain ret. Returns op 4 (first item) of the unacknowledged list +0x8.
    /** Return first packet of the outgoing queue (+0x8). */
    peekOutgoingPacket(): any {
      // 0x45accd..0x45acd5: push 0x4; mov ecx, [ebp-4]; add ecx, 0x8; call sub_41f3c2
      return sub_41f3c2(this.field_0x8, 4);            // 0x45acdd: ret
    }

    // Port of sub_45ace0 — PseudoC-result/sub_45ace0.c; ghidra fcn.0045ace0.c; disasm 0x45ace0
    // vt+0x28. __thiscall (ecx = this), 1 stack slot (ret 4): s0 = object whose vt+0x58 (1 slot: byte) gives a
    // timeout and vt+0x5c (no slot) a count. Walks list +0x18 while sub_408b87() <= item+0x12c + s0->vt58(item+0x118);
    // returns the last item reached if s0->vt5c() > number of items walked, else 0.
    /** Return an awaiting-ack packet whose retry timeout expired within the send window. */
    findPacketToResend(comm: any): any {
      let edi: any = 0;                                      // 0x45acef: xor edi, edi
      const var_4 = this.field_0x18;                   // 0x45acf3..0x45acf9: mov ecx, [ebp-0xc]; add ecx, 0x18; mov [ebp-4], ecx
      let esi: any = sub_41f3c2(var_4, 4);                   // 0x45acf1/0x45acfc..0x45ad01: push 0x4; call sub_41f3c2; mov esi, eax
      L8d: {
        if (esi === 0) break L8d;                       // 0x45ad03..0x45ad05: test esi, esi; je 0x45ad8d
        {
          const tick = sub_408b87();                    // 0x45ad0b: call sub_408b87
          // 0x45ad10: push eax (tick, spill)
          const v = sub_45a0f8(esi);                    // 0x45ad11..0x45ad13: mov ecx, esi; call sub_45a0f8 (+0x12c)
          // 0x45ad18..0x45ad1a: mov edx, eax; push edx (spill)
          // 0x45ad1b: call sub_45b6e0 — ecx is still esi (sub_45a0f8 leaves ecx unchanged, disasm 0x45a0f8..0x45a10b)
          const al = sub_45b6e0(esi) & 0xff;            // 0x45ad20: movzx eax, al
          // 0x45ad23..0x45ad28: push eax; mov ecx, ebx; mov edx, [ebx]; call [edx+0x58]
          const r = comm.vt58(al);
          const edx = (v + r) | 0;                      // 0x45ad2b..0x45ad2c: pop edx; add edx, eax
          if ((tick | 0) > edx) break L8d;              // 0x45ad2e..0x45ad31: pop eax; cmp eax, edx; jg 0x45ad8d (signed; GetTickCount is u32)
        }
        {
          const eax = comm.vt5c();            // 0x45ad33..0x45ad37: mov ecx, ebx; mov edx, [ebx]; call [edx+0x5c]
          const ecx_1 = edi;                            // 0x45ad3a: mov ecx, edi
          edi = (edi + 1) | 0;                          // 0x45ad3c: inc edi
          if ((eax | 0) <= ecx_1) break L8d;            // 0x45ad3d..0x45ad3f: cmp eax, ecx; jle 0x45ad8d (signed)
        }
        const var_8 = var_4;                            // 0x45ad41..0x45ad44: mov ecx, [ebp-4]; mov [ebp-8], ecx
        for (;;) {
          esi = sub_41f3c2(var_8, 5);                   // 0x45ad47..0x45ad51: push 0x5; mov ecx, [ebp-8]; call sub_41f3c2; mov esi, eax
          if (esi === 0) break L8d;                     // 0x45ad53..0x45ad55: test esi, esi; je 0x45ad8d
          const tick = sub_408b87();                    // 0x45ad57: call sub_408b87
          // 0x45ad5c: push eax (spill)
          const v = sub_45a0f8(esi);                    // 0x45ad5d..0x45ad5f: mov ecx, esi; call sub_45a0f8
          // 0x45ad64..0x45ad66: mov edx, eax; push edx (spill); 0x45ad67: call sub_45b6e0 (ecx = esi)
          const al = sub_45b6e0(esi) & 0xff;            // 0x45ad6c: movzx eax, al
          // 0x45ad6f..0x45ad74: push eax; mov ecx, ebx; mov edx, [ebx]; call [edx+0x58]
          const r = comm.vt58(al);
          const edx = (v + r) | 0;                      // 0x45ad77..0x45ad78: pop edx; add edx, eax
          if ((tick | 0) > edx) break L8d;              // 0x45ad7a..0x45ad7d: pop eax; cmp eax, edx; jg 0x45ad8d (signed; GetTickCount is u32)
          const eax = comm.vt5c();            // 0x45ad7f..0x45ad83: mov ecx, ebx; mov edx, [ebx]; call [edx+0x5c]
          const ecx_1 = edi;                            // 0x45ad86: mov ecx, edi
          edi = (edi + 1) | 0;                          // 0x45ad88: inc edi
          if (!((eax | 0) > ecx_1)) break L8d;          // 0x45ad89..0x45ad8b: cmp eax, ecx; jg 0x45ad47 (signed)
        }
      }
      const eax = comm.vt5c();                // 0x45ad8d..0x45ad91: mov ecx, ebx; mov edx, [ebx]; call [edx+0x5c]
      if ((eax | 0) <= edi) {                           // 0x45ad94..0x45ad96: cmp eax, edi; jle 0x45ad9c (signed)
        return 0;                                       // 0x45ad9c: xor eax, eax
      }
      return esi;                                       // 0x45ad98: mov eax, esi; 0x45ada4: ret 0x4
    }

    // Port of sub_45ada7 — PseudoC-result/sub_45ada7.c; ghidra fcn.0045ada7.c; disasm 0x45ada7
    // vt+0x2c. __thiscall (ecx = this), 1 stack slot (ret 4): s0 = acknowledged sequence number. Pops and deletes every
    // item at the head of list +0x18 whose id (+0x10c) satisfies this->vt90(id, s0) (sub_45b170: id <= s0 unsigned),
    // formatting the debug text "Msg %ld (player %d) acknowledged." (0x48dec0) into a stack buffer for each.
    /** Delete awaiting-ack packets with sequence <= ackSeq. */
    acknowledgeUpTo(ackSeq: any): any {
      const var_4 = this.field_0x18;                     // 0x45adb7..0x45adba: lea ecx, [esi+0x18]; mov [ebp-4], ecx
      let ebx: any = sub_41f3c2(var_4, 4);                   // 0x45adb5/0x45adbd..0x45adc2: push 0x4; call sub_41f3c2; mov ebx, eax
      if (ebx === 0) {                                  // 0x45adc4..0x45adc6: test ebx, ebx; je 0x45ae55
        return ebx;                                     // 0x45ae55..0x45ae5b: eax = 0; ret 0x4
      }
      // 0x45adcc: push dword [ebp+0x8] (s1); 0x45adcf..0x45add1: mov ecx, ebx; call sub_45a8b5; 0x45add6: push eax (s0)
      // 0x45add7..0x45addb: mov ecx, esi; mov edx, [esi]; call [edx+0x90]
      let eax: any = this.isSeqAtOrBefore(sub_45a8b5(ebx), ackSeq);
      if ((eax & 0xffff) === 0) {                       // 0x45ade1..0x45ade4: test ax, ax; je 0x45ae55
        return eax;                                     // 0x45ae5b: ret 0x4 (eax = vt90 result)
      }
      const edi = var_4;                                // 0x45adef: mov edi, [ebp-4]
      const var_208 = new Uint8Array(0x208);            // [ebp-0x208] char[0x208] stack buffer (sprintf destination)
      for (;;) {
        // 0x45adf2..0x45adf9: xor ecx, ecx; mov edx, [ebp-8]; mov cl, byte [edx]; movsx ecx, cx (byte zero-extended,
        // since ch = 0)
        const ecx_1 = this.field_0x88 & 0xff;
        // 0x45adfc: push ecx; 0x45adfd..0x45adff: mov ecx, ebx; call sub_45a8b5; 0x45ae04: push eax;
        // 0x45ae05: push 0x48dec0 ("Msg %ld (player %d) acknowledged."); 0x45ae0a..0x45ae10: lea edx, [ebp-0x208]; push edx
        sub_46956c(var_208, 0x48dec0, sub_45a8b5(ebx), ecx_1); // 0x45ae11: call sub_46956c (sprintf; 4 slots, popped @0x45ae29)
        sub_41f670(edi);                                // 0x45ae16..0x45ae18: mov ecx, edi; call sub_41f670 (remove head)
        if (ebx !== 0) {                                // 0x45ae1d..0x45ae1f: test ebx, ebx; je 0x45ae29
          ebx.vt0(1);                      // 0x45ae21..0x45ae27: push 0x1; mov ecx, ebx; mov edx, [ebx]; call [edx]
        }
        // 0x45ae29: add esp, 0x10
        ebx = sub_41f3c2(edi, 4);                       // 0x45ae2c..0x45ae35: push 0x4; mov ecx, edi; call sub_41f3c2; mov ebx, eax
        if (ebx === 0) {                                // 0x45ae37..0x45ae39: test ebx, ebx; je 0x45ae55
          return ebx;                                   // 0x45ae5b: ret 0x4 (eax = 0)
        }
        // 0x45ae3b: push dword [ebp+0x8]; 0x45ae3e..0x45ae40: mov ecx, ebx; call sub_45a8b5; 0x45ae45: push eax
        // 0x45ae46..0x45ae4a: mov ecx, esi; mov edx, [esi]; call [edx+0x90]
        eax = this.isSeqAtOrBefore(sub_45a8b5(ebx), ackSeq);
        if ((eax & 0xffff) === 0) {                     // 0x45ae50..0x45ae53: test ax, ax; jne 0x45adf2
          return eax;                                   // 0x45ae5b: ret 0x4
        }
      }
    }

    // Port of sub_45ae60 — PseudoC-result/sub_45ae60.c; ghidra fcn.0045ae60.c; disasm 0x45ae60
    // vt+0x0c (receive). __thiscall (ecx = this), 1 stack slot (ret 4): s0 = received CPacketAck. Records the receive
    // tick, acknowledges up to its ack field (vt+0x2c), and if it is not already delivered (vt+0x90 against +0x5c)
    // inserts it in order into list +0x28, then advances +0x5c over the in-order run (vt+0x98). Message type 0xb is
    // answered with a type-0xc CPacketAck (sub_442e25) sent through vt+0x08; type 0xc is passed to vt+0xa8.
    /** Record receive, process ack, insert in order, answer pings. */
    receivePacket(packet: any): any {
      this.field_0x60 = sub_408b87() | 0;                // 0x45ae6b..0x45ae70: call sub_408b87; mov [esi+0x60], eax
      const var_28 = localRef(0);                       // [ebp-0x28] dword (sequence +0x10c)
      const var_24 = localRef(0);                       // [ebp-0x24] byte (+0x110)
      const var_20 = localRef(0);                       // [ebp-0x20] dword (ack +0x114)
      // 0x45ae73..0x45ae7e: push &[ebp-0x20]; push &[ebp-0x24]; push &[ebp-0x28]; 0x45ae7f..0x45ae82: mov ecx, [ebp+8];
      // call sub_45a908
      sub_45a908(packet, var_28, var_24, var_20);
      // 0x45ae87: push dword [ebp-0x20]; 0x45ae8a..0x45ae8e: mov ecx, esi; mov eax, [esi]; call [eax+0x2c]
      this.acknowledgeUpTo(var_20.get());
      // 0x45ae91: push dword [esi+0x5c] (s1); 0x45ae94: push dword [ebp-0x28] (s0)
      // 0x45ae97..0x45ae9b: mov ecx, esi; mov eax, [esi]; call [eax+0x90]
      let eax: any = this.isSeqAtOrBefore(var_28.get(), this.field_0x5c);
      L86: {
        if ((eax & 0xffff) !== 0) break L86;            // 0x45aea1..0x45aea4: test ax, ax; jne 0x45af86
        const var_8 = this.field_0x28;                   // 0x45aeac..0x45aeaf: lea ecx, [esi+0x28]; mov [ebp-8], ecx
        let ebx: any = sub_41f3c2(var_8, 4);                 // 0x45aeaa/0x45aeb2..0x45aeb7: push 0x4; call sub_41f3c2; mov ebx, eax
        L03: {
          if (ebx === 0) break L03;                     // 0x45aeb9..0x45aebb: test ebx, ebx; je 0x45af03
          // 0x45aebd: push dword [ebp-0x28] (s1); 0x45aec0..0x45aec2: mov ecx, ebx; call sub_45a8b5; 0x45aec7: push eax
          // 0x45aec8..0x45aecc: mov ecx, esi; mov edx, [esi]; call [edx+0x94]
          let ax: any = this.isSeqBefore(sub_45a8b5(ebx), var_28.get());
          if ((ax & 0xffff) === 0) break L03;           // 0x45aed2..0x45aed5: test ax, ax; je 0x45af03
          const edi = var_8;                            // 0x45aed7: mov edi, [ebp-8]
          for (;;) {
            ebx = sub_41f3c2(edi, 5);                   // 0x45aeda..0x45aee3: push 0x5; mov ecx, edi; call sub_41f3c2; mov ebx, eax
            if (ebx === 0) break L03;                   // 0x45aee5..0x45aee7: test ebx, ebx; je 0x45af03
            // 0x45aee9: push dword [ebp-0x28]; 0x45aeec..0x45aeee: mov ecx, ebx; call sub_45a8b5; 0x45aef3: push eax
            // 0x45aef4..0x45aef8: mov ecx, esi; mov edx, [esi]; call [edx+0x94]
            ax = this.isSeqBefore(sub_45a8b5(ebx), var_28.get());
            if ((ax & 0xffff) === 0) break L03;         // 0x45aefe..0x45af01: test ax, ax; jne 0x45aeda
          }
        }
        if (ebx === 0) {                                // 0x45af03..0x45af05: test ebx, ebx; jne 0x45af16
          // 0x45af07..0x45af0f: push dword [ebp+0x8]; push 0x8; lea ecx, [esi+0x28]; call sub_41f3e0
          sub_41f3e0(this.field_0x28, 8, packet);
        } else {                                        // 0x45af14: jmp 0x45af2f (skips this branch)
          eax = sub_45a8b5(ebx);                        // 0x45af16..0x45af18: mov ecx, ebx; call sub_45a8b5
          if (eax === var_28.get()) break L86;          // 0x45af1d..0x45af20: cmp eax, [ebp-0x28]; je 0x45af86
          // 0x45af22..0x45af2a: push dword [ebp+0x8]; push 0x6; lea ecx, [esi+0x28]; call sub_41f3e0
          sub_41f3e0(this.field_0x28, 6, packet);
        }
        // 0x45af2f..0x45af3c: push 0x4; lea ecx, [esi+0x28]; mov [ebp-4], ecx; call sub_41f3c2; mov ebx, eax
        const var_4 = this.field_0x28;
        ebx = sub_41f3c2(var_4, 4);
        if (ebx !== 0) {                                // 0x45af3e..0x45af40: test ebx, ebx; jne 0x45af9e
          // 0x45af9e: lea edi, [esi+0x5c]; 0x45afa1..0x45afa4: mov ecx, [ebp-4]; mov [ebp-0xc], ecx
          const var_c = var_4;
          do {
            // 0x45afa7: push dword [edi] (s1); 0x45afa9..0x45afab: mov ecx, ebx; call sub_45a8b5; 0x45afb0: push eax
            // 0x45afb1..0x45afb5: mov ecx, esi; mov edx, [esi]; call [edx+0x98]
            const ax = this.isNextSeq(sub_45a8b5(ebx), this.field_0x5c);
            if ((ax & 0xffff) !== 0) {                  // 0x45afbb..0x45afbe: test ax, ax; je 0x45afcf
              // 0x45afc0..0x45afcb: inc dword [edi]; mov ecx, 0xffffffff; mov eax, [edi]; xor edx, edx; div ecx
              const t = (this.field_0x5c + 1) >>> 0;
              this.field_0x5c = (t % 0xffffffff) | 0;    // 0x45afcd: mov [edi], edx (unsigned remainder)
            }
            ebx = sub_41f3c2(var_c, 5);                 // 0x45afcf..0x45afd9: push 0x5; mov ecx, [ebp-0xc]; call sub_41f3c2; mov ebx, eax
          } while (ebx !== 0);                          // 0x45afdb..0x45afdd: test ebx, ebx; jne 0x45afa7
          // 0x45afdf: jmp 0x45af42
        }
        // 0x45af42..0x45af45: mov ecx, [ebp+0x8]; call sub_443fd0
        eax = sub_443fd0(packet);
        if (eax === 0xb) {                              // 0x45af4a..0x45af4d: cmp eax, 0xb; je 0x45afe4
          const var_18 = localRef(0);                   // [ebp-0x18] int16 out-param of sub_443752
          const var_1c = localRef(0);                   // [ebp-0x1c] int32 out-param of sub_443752
          // 0x45afe4..0x45afef: lea ecx, [ebp-0x1c]; push ecx; lea ecx, [ebp-0x18]; push ecx; mov ecx, [ebp+0x8];
          // call sub_443752
          // UNVERIFIED: when sub_443752 fails to parse it returns 0 without writing [ebp-0x1c]; the original then pushes
          // stack garbage at 0x45b010. The port keeps the zero.
          sub_443752(packet, var_18, var_1c);
          let ebx_1: any = sub_46a378(0x134);                // 0x45aff4..0x45b001: push 0x134; call sub_46a378; add esp, 0x4; mov ebx, eax
          zeroInit(ebx_1, 'CPacketAck');                // decision X2: new memory is zero-filled (ctor sub_45a000)
          if (ebx_1 !== 0) {                            // 0x45b003..0x45b005: test ebx, ebx; je 0x45b010
            ebx_1 = ebx_1.initPacketAck();                  // 0x45b007..0x45b00e: mov ecx, ebx; call sub_45a000; mov ebx, eax
          }
          // 0x45b010: push dword [ebp-0x1c] (s1); 0x45b013..0x45b01b: xor ecx, ecx; mov cl, byte [esi+0x89]; push ecx (s0)
          // 0x45b01c..0x45b01e: mov ecx, ebx; call sub_442e25
          sub_442e25(ebx_1, this.field_0x89 & 0xff, var_1c.get());
          // 0x45b023..0x45b028: push ebx; mov ecx, esi; mov edx, [esi]; call [edx+0x8]
          return this.sendPacket(ebx_1);           // 0x45b02b: jmp 0x45af7d; 0x45af83: ret 0x4
        }
        eax = sub_443fd0(packet);                           // 0x45af53..0x45af56: mov ecx, [ebp+0x8]; call sub_443fd0
        if (eax !== 0xc) {                              // 0x45af5b..0x45af5e: cmp eax, 0xc; jne 0x45af7d
          return eax;                                   // 0x45af7d..0x45af83: ret 0x4
        }
        const var_10 = localRef(0);                     // [ebp-0x10] int16 out-param of sub_443814
        const var_14 = localRef(0);                     // [ebp-0x14] int32 out-param of sub_443814
        // 0x45af60..0x45af6b: lea eax, [ebp-0x14]; push eax; lea eax, [ebp-0x10]; push eax; mov ecx, [ebp+0x8];
        // call sub_443814
        // UNVERIFIED: when sub_443814 fails to parse it returns 0 without writing [ebp-0x14]; the original then pushes
        // stack garbage at 0x45af70. The port keeps the zero.
        sub_443814(packet, var_10, var_14);
        // 0x45af70: push dword [ebp-0x14]; 0x45af73..0x45af77: mov ecx, esi; mov eax, [esi]; call [eax+0xa8]
        return this.recordPingReply(var_14.get());     // 0x45af7d..0x45af83: ret 0x4
      }
      // 0x45af86..0x45af8a: cmp dword [ebp+0x8], 0x0; je 0x45af95
      if (packet !== 0) {
        eax = packet.vt0(1);                    // 0x45af8c..0x45af93: push 0x1; mov ecx, [ebp+8]; mov eax, [ecx]; call [eax]
      }
      return eax;                                       // 0x45af95..0x45af9b: ret 0x4
    }

    // Port of sub_45b030 — PseudoC-result/sub_45b030.c; ghidra fcn.0045b030.c; disasm 0x45b030
    // vt+0x1c. __thiscall (ecx = this), plain ret. Pops the head of list +0x28 if this->vt90(head id, +0x5c) holds
    // (sub_45b170: id <= +0x5c unsigned) and returns it; else 0.
    /** Pop head of received list if in sequence, else 0. */
    popReceivedPacket(): any {
      const var_4 = this.field_0x28;                     // 0x45b03a..0x45b03d: lea ecx, [ebx+0x28]; mov [ebp-4], ecx
      const esi = sub_41f3c2(var_4, 4);                 // 0x45b038/0x45b040..0x45b045: push 0x4; call sub_41f3c2; mov esi, eax
      if (esi === 0) {                                  // 0x45b047..0x45b049: test esi, esi; je 0x45b075
        return 0;                                       // 0x45b075: xor eax, eax; 0x45b07c: ret
      }
      // 0x45b04b: push dword [ebx+0x5c] (s1); 0x45b04e..0x45b050: mov ecx, esi; call sub_45a8b5; 0x45b055: push eax (s0)
      // 0x45b056..0x45b05a: mov ecx, ebx; mov edx, [ebx]; call [edx+0x90]
      const ax = this.isSeqAtOrBefore(sub_45a8b5(esi), this.field_0x5c);
      if ((ax & 0xffff) === 0) {                        // 0x45b060..0x45b063: test ax, ax; je 0x45b075
        return 0;                                       // 0x45b075: xor eax, eax; 0x45b07c: ret
      }
      sub_41f670(var_4);                                // 0x45b065..0x45b068: mov ecx, [ebp-4]; call sub_41f670
      return esi;                                       // 0x45b06d: mov eax, esi; 0x45b074: ret
    }

    // Port of sub_45b080 — PseudoC-result/sub_45b080.c; ghidra fcn.0045b080.c; disasm 0x45b080
    // vt+0x20. __thiscall (ecx = this), 1 stack slot (ret 4): s0 = packet. Inserts it in list +0x38 and counts it in
    // +0x68 when sub_45a560 (payload type field == 4) is true.
    /** Append to turn packet list, counting end-of-turn packets. */
    queueTurnPacket(packet: any): any {
      // 0x45b087..0x45b092: push dword [ebp+0x8]; push 0x8; mov ecx, [ebp-4]; add ecx, 0x38; call sub_41f3e0
      sub_41f3e0(this.field_0x38, 8, packet);
      const eax = sub_45a560(packet);                       // 0x45b097..0x45b09a: mov ecx, [ebp+0x8]; call sub_45a560
      if (eax === 0) {                                  // 0x45b09f..0x45b0a1: test eax, eax; je 0x45b0aa
        return eax;                                     // 0x45b0ad: ret 0x4 (eax = 0)
      }
      // 0x45b0a3..0x45b0a6: mov eax, [ebp-4]; inc word [eax+0x68]
      this.field_0x68 = ((this.field_0x68 + 1) << 16) >> 16;
      return this;                                     // 0x45b0ad: ret 0x4 (eax = this, from 0x45b0a3)
    }

    // Port of sub_45b0b0 — PseudoC-result/sub_45b0b0.c; ghidra fcn.0045b0b0.c; disasm 0x45b0b0
    // vt+0x34. __thiscall (ecx = this), 1 stack slot (ret 4): s0 = argument of sub_45a956. Builds a new CPacketAck
    // (sub_45a000), fills it with sub_45a956(s0) and inserts it in list +0x48.
    /** Store a copy of the packet in the archived turn list (+0x48). */
    archiveTurnPacket(packet: any): any {
      let ebx: any = sub_46a378(0x134);                      // 0x45b0b8..0x45b0c5: push 0x134; call sub_46a378; add esp, 0x4; mov ebx, eax
      zeroInit(ebx, 'CPacketAck');                      // decision X2: new memory is zero-filled (ctor sub_45a000)
      if (ebx !== 0) {                                  // 0x45b0c7..0x45b0c9: test ebx, ebx; je 0x45b0d4
        ebx = ebx.initPacketAck();                          // 0x45b0cb..0x45b0d2: mov ecx, ebx; call sub_45a000; mov ebx, eax
      }
      sub_45a956(ebx, packet);                              // 0x45b0d4..0x45b0d9: push dword [ebp+0x8]; mov ecx, ebx; call sub_45a956
      // 0x45b0de..0x45b0e7: push ebx; push 0x8; mov ecx, [ebp-4]; add ecx, 0x48; call sub_41f3e0
      return sub_41f3e0(this.field_0x48, 8, ebx);      // 0x45b0f0: ret 0x4
    }

    // Port of sub_45b0f3 — PseudoC-result/sub_45b0f3.c; ghidra fcn.0045b0f3.c; disasm 0x45b0f3
    // vt+0x24. __thiscall (ecx = this), plain ret. Pops the head of list +0x38 (uncounting it from +0x68 when
    // sub_45a560 is true) and returns it; 0 if the list is empty.
    /** Pop head of turn packet list, uncounting end-of-turn packets. */
    popTurnPacket(): any {
      const esi = sub_41f3c2(this.field_0x38, 4);        // 0x45b0fa..0x45b104: push 0x4; lea ecx, [ebx+0x38]; call sub_41f3c2; mov esi, eax
      if (esi === 0) {                                  // 0x45b106..0x45b108: test esi, esi; jne 0x45b110
        return 0;                                       // 0x45b10a: xor eax, eax; 0x45b10f: ret
      }
      const eax = sub_45a560(esi);                      // 0x45b110..0x45b112: mov ecx, esi; call sub_45a560
      if (eax !== 0) {                                  // 0x45b117..0x45b119: test eax, eax; je 0x45b11f
        this.field_0x68 = ((this.field_0x68 - 1) << 16) >> 16; // 0x45b11b: dec word [ebx+0x68]
      }
      sub_41f670(this.field_0x38);                       // 0x45b11f..0x45b122: lea ecx, [ebx+0x38]; call sub_41f670
      return esi;                                       // 0x45b127: mov eax, esi; 0x45b12c: ret
    }

    // Port of sub_45b130 — PseudoC-result/sub_45b130.c; ghidra fcn.0045b130.c; disasm 0x45b130
    // vt+0x7c. __thiscall (ecx = this), 1 stack slot (ret 4): s0 = flag (word compare). Returns op 4 (first) of list
    // +0x48 if the low word of s0 is nonzero, else op 5 (next); 0 if none.
    /** Iterate archived turn list: first if restart nonzero, else next. */
    nextArchivedPacket(restart: any): any {
      let ebx: any;
      if ((restart & 0xffff) !== 0) {                        // 0x45b138..0x45b13d: cmp word [ebp+0x8], 0x0; je 0x45b150
        ebx = sub_41f3c2(this.field_0x48, 4);          // 0x45b13f..0x45b14c: push 0x4; mov ecx, [ebp-4]; add ecx, 0x48; call sub_41f3c2; mov ebx, eax
      } else {                                          // 0x45b14e: jmp 0x45b15f (skips this branch)
        ebx = sub_41f3c2(this.field_0x48, 5);          // 0x45b150..0x45b15d: push 0x5; mov ecx, [ebp-4]; add ecx, 0x48; call sub_41f3c2; mov ebx, eax
      }
      if (ebx === 0) {                                  // 0x45b15f..0x45b161: test ebx, ebx; jne 0x45b167
        return 0;                                       // 0x45b163: xor eax, eax
      }
      return ebx;                                       // 0x45b167: mov eax, ebx; 0x45b16d: ret 0x4
    }

    // Port of sub_45b170 — PseudoC-result/sub_45b170.c; ghidra fcn.0045b170.c; disasm 0x45b170
    // vt+0x90. 2 stack slots (ret 8); ecx unread (Q1: vtable-slot target takes ecx). Returns 1 if s0 <= s1 (unsigned).
    /** Returns 1 if seq <= ref (unsigned). */
    isSeqAtOrBefore(seq: any, ref: any): any {
      // 0x45b173..0x45b17e: mov eax, [ebp+0x8]; cmp eax, [ebp+0xc]; mov eax, 0x1; jbe 0x45b182
      if (ule(seq, ref)) {
        return 1;                                       // 0x45b182..0x45b183: ret 0x8
      }
      return 0;                                         // 0x45b180: xor eax, eax; 0x45b183: ret 0x8
    }

    // Port of sub_45b186 — PseudoC-result/sub_45b186.c; ghidra fcn.0045b186.c; disasm 0x45b186
    // vt+0x94. 2 stack slots (ret 8); ecx unread (Q1). Returns 1 if s0 < s1 (unsigned), else 0.
    /** Returns 1 if seq < ref (unsigned). */
    isSeqBefore(seq: any, ref: any): any {
      // 0x45b189..0x45b191: mov eax, [ebp+0x8]; cmp eax, [ebp+0xc]; sbb eax, eax; and eax, 0x1 (eax = CF)
      return ult(seq, ref) ? 1 : 0;                       // 0x45b197: ret 0x8
    }

    // Port of sub_45b1a0 — PseudoC-result/sub_45b1a0.c; ghidra fcn.0045b1a0.c; disasm 0x45b1a0
    // vt+0x98. 2 stack slots (ret 8); ecx unread (Q1). Returns 1 if s0 is the successor of s1 (s0 == s1 + 1, or the
    // wrap case s0 == 0 && s1 == -2), else 0.
    /** Returns 1 if seq is the successor of ref (with wrap). */
    isNextSeq(seq: any, ref: any): any {
      // 0x45b1a3..0x45b1ad: cmp dword [ebp+0x8], 0x0; jne 0x45b1af; cmp dword [ebp+0xc], -0x2; je 0x45b1b8
      if (!((seq | 0) !== 0) && (ref | 0) === -2) {
        return 1;                                       // 0x45b1b8..0x45b1be: mov eax, 0x1; ret 0x8
      }
      const eax = (ref + 1) | 0;                         // 0x45b1af..0x45b1b2: mov eax, [ebp+0xc]; inc eax
      if (eax === (seq | 0)) {                           // 0x45b1b3..0x45b1b6: cmp eax, [ebp+0x8]; jne 0x45b1c1
        return 1;                                       // 0x45b1b8..0x45b1be: mov eax, 0x1; ret 0x8
      }
      return 0;                                         // 0x45b1c1..0x45b1c4: xor eax, eax; ret 0x8
    }

    // Port of sub_45b1c7 — PseudoC-result/sub_45b1c7.c; ghidra fcn.0045b1c7.c; disasm 0x45b1c7
    // vt+0x18. __thiscall (ecx = this), plain ret. Stores sub_408b87() at +0x64 and returns it.
    /** Store current tick as last send time (+0x64). */
    touchSendTime(): any {
      const eax = sub_408b87();                         // 0x45b1ce: call sub_408b87
      this.field_0x64 = eax | 0;                       // 0x45b1d3..0x45b1d6: mov ecx, [ebp-4]; mov [ecx+0x64], eax
      return eax;                                       // 0x45b1dc: ret
    }

    // Port of sub_45b1e0 — PseudoC-result/sub_45b1e0.c; ghidra fcn.0045b1e0.c; disasm 0x45b1e0
    // vt+0x14. __thiscall (ecx = this), plain ret. Moves the head of list +0x8 to list +0x18 (no NULL check on the
    // popped item, as in the original) and stores sub_408b87() at +0x64; returns it.
    /** Move head of outgoing queue to awaiting-ack list and stamp send time. */
    markHeadSent(): any {
      const var_4 = this.field_0x8;                      // 0x45b1ea..0x45b1ed: lea ecx, [ebx+0x8]; mov [ebp-4], ecx
      const esi = sub_41f3c2(var_4, 4);                 // 0x45b1e8/0x45b1f0..0x45b1f5: push 0x4; call sub_41f3c2; mov esi, eax
      sub_41f670(var_4);                                // 0x45b1f7..0x45b1fa: mov ecx, [ebp-4]; call sub_41f670
      // 0x45b1ff..0x45b205: push esi; push 0x8; lea ecx, [ebx+0x18]; call sub_41f3e0
      sub_41f3e0(this.field_0x18, 8, esi);
      const eax = sub_408b87();                         // 0x45b20a: call sub_408b87
      this.field_0x64 = eax | 0;                         // 0x45b20f: mov [ebx+0x64], eax
      return eax;                                       // 0x45b217: ret
    }

    // Port of sub_45b218 — PseudoC-result/sub_45b218.c; ghidra fcn.0045b218.c; disasm 0x45b218
    // Vtable slot +0x3c (0x48df50). __fastcall (ecx = this), plain ret. Returns &this->field_0x78 (embedded SOCKADDR_IN).
    /** Return pointer to the slot's SOCKADDR_IN (+0x78). */
    getAddress(): any {
      return this.field_0x78;                          // 0x45b21f..0x45b222: mov eax, [ebp-0x4]; add eax, 0x78 (embedded struct, §4)
    }

    // Port of sub_45b230 — PseudoC-result/sub_45b230.c; ghidra fcn.0045b230.c; disasm 0x45b230
    // Vtable slot +0x40 (0x48df50). __thiscall (ecx = this), 1 stack slot (ret 4): s0 = byte stored to +0x89.
    // al-only return (al = byte s0; the upper 24 bits of eax are the caller's stale eax).
    /** Set own player id byte stamped into packets sent to this slot. */
    setSenderId(id: any): any {
      const al = id & 0xff;                             // 0x45b237: mov al, byte [ebp+0x8]
      this.field_0x89 = (al << 24) >> 24;              // 0x45b23a..0x45b23d: mov ecx, [ebp-0x4]; mov byte [ecx+0x89], al
      return al;                                        // 0x45b246: ret 0x4 — al-only result
    }

    // Port of sub_45b250 — PseudoC-result/sub_45b250.c; ghidra fcn.0045b250.c; disasm 0x45b250
    // Vtable slot +0x44 (0x48df50). __fastcall (ecx = this), plain ret. Getter of byte +0x88 (player id).
    // _abi.json says returns eax, but only al is written: bits 8..31 of eax are the upper bytes of the `this` pointer
    // (mov eax, [ebp-0x4] @0x45b257). JS returns the byte only.
    // UNVERIFIED: a caller that uses bits 8..31 of the result would see the pointer's upper bytes in the original.
    /** Return the remote player's id byte (+0x88). */
    getPlayerId(): any {
      return this.field_0x88 & 0xff;                     // 0x45b25a: mov al, byte [eax+0x88]; 0x45b263: ret
    }

    // Port of sub_45b264 — PseudoC-result/sub_45b264.c; ghidra fcn.0045b264.c; disasm 0x45b264
    // Vtable slot +0x88 (0x48df50). __fastcall (ecx = this), plain ret. Getter of dword +0x60 (tick of last receive).
    /** Return tick of the last received packet (+0x60). */
    getLastReceiveTime(): any {
      return this.field_0x60;                            // 0x45b26e: mov eax, [eax+0x60]; 0x45b274: ret
    }

    // Port of sub_45b275 — PseudoC-result/sub_45b275.c; ghidra fcn.0045b275.c; disasm 0x45b275
    // Vtable slot +0xac (0x48df50). __fastcall (ecx = this), plain ret.
    // Sums the 10 dwords of the array +0x8c (+0x8c..+0xb3) and returns sum / 10 (signed idiv).
    /** Average of the 10 round-trip time samples. */
    getAverageRoundTrip(): any {
      let ebx: any = 0;                                      // 0x45b27d: xor ebx, ebx
      let i: any = 0;                                        // 0x45b27f..0x45b282: mov ecx, [ebp-0x4]; add ecx, 0x8c (&field_0x8c[0])
      const end = 10;                                   // 0x45b288..0x45b28b: mov edx, [ebp-0x4]; add edx, 0xb4 (&field_0x8c[10])
      do {
        ebx = (ebx + this.field_0x8c[i]) | 0;          // 0x45b291: add ebx, dword [ecx]
        i = i + 1;                                      // 0x45b293: add ecx, 0x4
      } while (end > i);                                // 0x45b296..0x45b298: cmp edx, ecx; ja 0x45b291 (unsigned pointer compare)
      // 0x45b29a..0x45b2a2: mov eax, ebx; mov ecx, 0xa; cdq; idiv ecx (signed, truncates toward zero)
      return (ebx / 0xa) | 0;
    }

    // Port of sub_45b2b0 — PseudoC-result/sub_45b2b0.c; ghidra fcn.0045b2b0.c; disasm 0x45b2b0
    // Vtable slot +0xa4 (0x48df50). __thiscall (ecx = this), 1 stack slot (ret 4): s0 = value.
    // Stores s0 into the ring +0xb4 at index +0xdc, then +0xdc = (+0xdc + 1) % 10.
    // Returns eax = the idiv quotient ((+0xdc + 1) / 10).
    /** Store ping timestamp into the 10-entry ring and advance index. */
    recordPingSent(timestamp: any): any {
      // 0x45b2ba: lea ecx, [esi+0xdc]
      const edx = this.field_0xdc;                       // 0x45b2c0: mov edx, [ecx]
      // No bounds check in the original (index taken from +0xdc as is).
      this.field_0xb4[edx] = timestamp | 0;                    // 0x45b2c2: mov [esi+4*edx+0xb4], eax
      this.field_0xdc = (this.field_0xdc + 1) | 0;        // 0x45b2c9: inc dword [ecx]
      const ebx = 0xa;                                  // 0x45b2cb: mov ebx, 0xa
      const eax_2 = this.field_0xdc;                     // 0x45b2d0: mov eax, [ecx]
      // 0x45b2d2..0x45b2d3: cdq; idiv ebx (signed)
      const quot = (eax_2 / ebx) | 0;
      const rem = (eax_2 % ebx) | 0;
      this.field_0xdc = rem;                             // 0x45b2d5: mov [ecx], edx
      return quot;                                      // 0x45b2da: ret 0x4 (eax = quotient)
    }

    // Port of sub_45b2e0 — PseudoC-result/sub_45b2e0.c; ghidra fcn.0045b2e0.c; disasm 0x45b2e0
    // Vtable slot +0xa8 (0x48df50). __thiscall (ecx = this), 1 stack slot (ret 4): s0 = value to match.
    // Finds the first slot of +0xb4 equal to s0; stores (sub_408b87() - slot) into the same index of +0x8c and resets
    // the slot to -1000. Returns that difference; if nothing matches, eax = the last slot read (field_0xb4[9]).
    /** Match echoed ping timestamp, store round-trip time sample. */
    recordPingReply(timestamp: any): any {
      const edx = timestamp | 0;                               // 0x45b2e9: mov edx, [ebp+0x8] (32-bit register; cmp eax, edx is a 32-bit equality)
      let ebx: any = 0;                                      // 0x45b2ec..0x45b2f2: lea ebx, [esi+0xb4]; mov [ebp-0x4], ebx (index into field_0xb4)
      const end = 10;                                   // 0x45b2f5..0x45b2f8: mov ecx, [ebp-0x4]; add ecx, 0x28 (&field_0xb4[10])
      let eax: any;
      do {
        eax = this.field_0xb4[ebx];                      // 0x45b2fb: mov eax, [ebx]
        if ((eax | 0) === edx) {                        // 0x45b2fd..0x45b2ff: cmp eax, edx; jne 0x45b33a
          const t = sub_408b87();                       // 0x45b301: call sub_408b87; 0x45b306: push eax
          // 0x45b307..0x45b312: mov eax, ebx; sub eax, [ebp-0x4]; mov ecx, 0x4; cdq; idiv ecx (byte offset / 4)
          const edi = ebx;                              // 0x45b314: mov edi, eax
          // 0x45b316: pop eax; 0x45b317: sub eax, [esi+4*edi+0xb4]
          eax = (t - this.field_0xb4[edi]) | 0;
          // 0x45b31e: lea ecx, [esi+4*edi]
          this.field_0x8c[edi] = eax;                    // 0x45b321: mov [ecx+0x8c], eax
          this.field_0xb4[edi] = -1000;                  // 0x45b327: mov dword [ecx+0xb4], 0xfffffc18
          return eax;                                   // 0x45b331..0x45b337: ret 0x4
        }
        ebx = ebx + 1;                                  // 0x45b33a: add ebx, 0x4
      } while (end > ebx);                              // 0x45b33d..0x45b33f: cmp ecx, ebx; ja 0x45b2fb (unsigned pointer compare)
      return eax;                                       // 0x45b341..0x45b347: ret 0x4 (eax = last [ebx] loaded @0x45b2fb)
    }

    // Port of sub_45b350 — PseudoC-result/sub_45b350.c; ghidra fcn.0045b350.c; disasm 0x45b350
    // Vtable slot +0x30 (0x48df50). __fastcall (ecx = this), plain ret.
    // Drains the CList +0x48: repeatedly takes op 4 (sub_41f3c2), removes the cursor node (sub_41f670) and deletes the
    // item through its vtable slot +0x0 (deleting dtor, flag 1). Returns eax = 0 (the final sub_41f3c2 result).
    /** Delete every packet in the archived turn list (+0x48). */
    clearTurnHistory(): any {
      // 0x45b35d..0x45b363: mov ecx, [ebp-0x8]; add ecx, 0x48; mov [ebp-0x4], ecx
      const var_4 = this.field_0x48;
      let ebx: any = sub_41f3c2(var_4, 0x4);                 // 0x45b35b: push 0x4; 0x45b366: call sub_41f3c2; 0x45b36b: mov ebx, eax
      if (ebx !== 0) {                                  // 0x45b36d..0x45b36f: test ebx, ebx; je 0x45b396
        const esi = var_4;                              // 0x45b371: mov esi, [ebp-0x4]
        do {
          sub_41f670(esi);                              // 0x45b374..0x45b376: mov ecx, esi; call sub_41f670
          if (ebx !== 0) {                              // 0x45b37b..0x45b37d: test ebx, ebx; je 0x45b387
            ebx.vt0(0x1);                  // 0x45b37f..0x45b385: push 0x1; mov ecx, ebx; mov edx, [ebx]; call [edx]
          }
          ebx = sub_41f3c2(esi, 0x4);                   // 0x45b387..0x45b390: push 0x4; mov ecx, esi; call sub_41f3c2; mov ebx, eax
        } while (ebx !== 0);                            // 0x45b392..0x45b394: test ebx, ebx; jne 0x45b374
      }
      return ebx;                                       // 0x45b396..0x45b39b: ret (eax = last sub_41f3c2 result = 0)
    }

    // Port of sub_45b440 — PseudoC-result/sub_45b440.c; ghidra fcn.0045b440.c; disasm 0x45b440
    // Vtable slot +0x0 (0x48df50): deleting destructor. __thiscall (ecx = this), 1 stack slot (ret 4): s0 = flags.
    // Destroys the five embedded CLists (+0x48, +0x38, +0x28, +0x18, +0x8), then the CRefItem base (sub_417710);
    // operator delete if (flags & 1). Returns this.
    destroy(flags: any): any {
        setClass(this, CNetPlayerSlot);                         // 0x45b44a: mov dword [ebx], 0x48df50
        sub_41f2c7(this.field_0x48);                     // 0x45b450..0x45b453: lea ecx, [ebx+0x48]; call sub_41f2c7 (CList dtor)
        sub_41f2c7(this.field_0x38);                     // 0x45b458..0x45b45b: lea ecx, [ebx+0x38]; call sub_41f2c7
        sub_41f2c7(this.field_0x28);                     // 0x45b460..0x45b463: lea ecx, [ebx+0x28]; call sub_41f2c7
        sub_41f2c7(this.field_0x18);                     // 0x45b468..0x45b46b: lea ecx, [ebx+0x18]; call sub_41f2c7
        sub_41f2c7(this.field_0x8);                      // 0x45b470..0x45b473: lea ecx, [ebx+0x8]; call sub_41f2c7
        this.destructRefItem();                                // 0x45b478..0x45b47a: mov ecx, ebx; call sub_417710 (CRefItem dtor)
        if ((flags & 0x1) !== 0) {                         // 0x45b47f..0x45b483: test byte [ebp+0x8], 0x1; je 0x45b48e
          sub_46af0c(this);                              // 0x45b485..0x45b486: push ebx; call sub_46af0c (operator delete)
          // 0x45b48b: add esp, 0x4
        }
      return this;                                       // 0x45b48e: mov eax, ebx; 0x45b492: ret 0x4
    }

    // Port of sub_45b4a0 — PseudoC-result/sub_45b4a0.c; ghidra fcn.0045b4a0.c; disasm 0x45b4a0
    // Vtable slot +0x38 (0x48df50). __fastcall (ecx = this), plain ret. Forwards to sub_414d80 on the CList +0x18;
    // eax = its result.
    /** Return number of packets awaiting acknowledgement. */
    getUnackedCount(): any {
      return sub_414d80(this.field_0x18);              // 0x45b4a7..0x45b4ad: mov ecx, [ebp-0x4]; add ecx, 0x18; call sub_414d80
    }

    // Port of sub_45b4c0 — PseudoC-result/sub_45b4c0.c; ghidra fcn.0045b4c0.c; disasm 0x45b4c0
    // Vtable slot +0x48 (0x48df50). __fastcall (ecx = this), plain ret. Getter of dword +0x5c (last acknowledged sequence).
    /** Return last in-order received sequence (+0x5c), sent as ack. */
    getAckSequence(): any {
      return this.field_0x5c;                            // 0x45b4ca: mov eax, [eax+0x5c]; 0x45b4d0: ret
    }

    // Port of sub_45b4e0 — PseudoC-result/sub_45b4e0.c; ghidra fcn.0045b4e0.c; disasm 0x45b4e0
    // Vtable slot +0x50 (0x48df50). __fastcall (ecx = this), plain ret.
    // If word +0x6a != 0 returns word +0x68 (ax only), else eax = 1.
    /** If in game, return count of queued end-of-turn packets; else 1. */
    isTurnReady(): any {
      if ((this.field_0x6a & 0xffff) !== 0) {            // 0x45b4ea..0x45b4ef: cmp word [eax+0x6a], 0x0; je 0x45b4f7
        // 0x45b4f1: mov ax, word [eax+0x68]; 0x45b4f5: jmp 0x45b4fc
        // UNVERIFIED: only ax is written on this path; bits 16..31 of eax are the upper half of the `this` pointer in the
        // original (JS returns the int16 value only). A caller using the upper bits would differ.
        return this.field_0x68;
      }
      return 0x1;                                       // 0x45b4f7: mov eax, 0x1; 0x45b4ff: ret
    }

    // Port of sub_45b500 — PseudoC-result/sub_45b500.c; ghidra fcn.0045b500.c; disasm 0x45b500
    // Vtable slot +0x54 (0x48df50). __thiscall (ecx = this), 1 stack slot (ret 4): s0 = word stored to +0x6a.
    // ax-only return (ax = word s0; the upper 16 bits of eax are the caller's stale eax).
    /** Set the in-game flag word (+0x6a). */
    setInGame(value: any): any {
      const ax = lo16s(value);                             // 0x45b507: mov ax, word [ebp+0x8]
      this.field_0x6a = ax;                            // 0x45b50b..0x45b50e: mov ecx, [ebp-0x4]; mov word [ecx+0x6a], ax
      return ax;                                        // 0x45b515: ret 0x4 — ax-only result
    }

    // Port of sub_45b520 — PseudoC-result/sub_45b520.c; ghidra fcn.0045b520.c; disasm 0x45b520
    // Vtable slot +0x58 (0x48df50). __fastcall (ecx = this), plain ret. Getter of word +0x6a.
    // _abi.json says returns eax, but only ax is written: bits 16..31 of eax are the upper half of the `this` pointer.
    // UNVERIFIED: JS returns the int16 value only; a caller using the upper bits would differ.
    /** Return the in-game flag word (+0x6a). */
    isInGame(): any {
      return this.field_0x6a;                            // 0x45b52a: mov ax, word [eax+0x6a]; 0x45b531: ret
    }

    // Port of sub_45b540 — PseudoC-result/sub_45b540.c; ghidra fcn.0045b540.c; disasm 0x45b540
    // Vtable slot +0x5c (0x48df50). __thiscall (ecx = this), 1 stack slot (ret 4): s0 = word stored to +0x6c.
    // ax-only return (ax = word s0; the upper 16 bits of eax are the caller's stale eax).
    /** Set the connected flag word (+0x6c); cleared on drop. */
    setConnected(value: any): any {
      const ax = lo16s(value);                             // 0x45b547: mov ax, word [ebp+0x8]
      this.field_0x6c = ax;                            // 0x45b54b..0x45b54e: mov ecx, [ebp-0x4]; mov word [ecx+0x6c], ax
      return ax;                                        // 0x45b555: ret 0x4 — ax-only result
    }

    // Port of sub_45b560 — PseudoC-result/sub_45b560.c; ghidra fcn.0045b560.c; disasm 0x45b560
    // Vtable slot +0x60 (0x48df50). __fastcall (ecx = this), plain ret. Getter of word +0x6c.
    // _abi.json says returns eax, but only ax is written: bits 16..31 of eax are the upper half of the `this` pointer.
    // UNVERIFIED: JS returns the int16 value only; a caller using the upper bits would differ.
    /** Return the connected flag word (+0x6c). */
    isConnected(): any {
      return this.field_0x6c;                            // 0x45b56a: mov ax, word [eax+0x6c]; 0x45b571: ret
    }

    // Port of sub_45b580 — PseudoC-result/sub_45b580.c; ghidra fcn.0045b580.c; disasm 0x45b580
    // Vtable slot +0x64 (0x48df50). __fastcall (ecx = this), plain ret. Returns byte +0x70 zero-extended.
    /** Return turn sequence byte recorded when the player dropped (+0x70). */
    getDropTurn(): any {
      // 0x45b587: xor eax, eax; 0x45b589..0x45b58c: mov ecx, [ebp-0x4]; mov al, byte [ecx+0x70]
      return this.field_0x70 & 0xff;                   // 0x45b592: ret
    }

    // Port of sub_45b5a0 — PseudoC-result/sub_45b5a0.c; ghidra fcn.0045b5a0.c; disasm 0x45b5a0
    // Vtable slot +0x68 (0x48df50). __thiscall (ecx = this), 1 stack slot (ret 4): s0 = byte stored to +0x70.
    // al-only return (al = byte s0; the upper 24 bits of eax are the caller's stale eax).
    /** Record turn sequence byte at which the player dropped (+0x70). */
    setDropTurn(turn: any): any {
      const al = turn & 0xff;                             // 0x45b5a7: mov al, byte [ebp+0x8]
      this.field_0x70 = (al << 24) >> 24;              // 0x45b5aa..0x45b5ad: mov ecx, [ebp-0x4]; mov byte [ecx+0x70], al
      return al;                                        // 0x45b5b3: ret 0x4 — al-only result
    }

    // Port of sub_45b5c0 — PseudoC-result/sub_45b5c0.c; ghidra (absent); disasm 0x45b5c0
    // Slot 0x48df50+0x6c. thiscall: returns the word at +0x6e.
    /** Return number of drop notices received for this player (+0x6e). */
    getDropNoticeCount(): any {
      // 0x45b5ca: mov ax, word [eax+0x6e]. _abi.json returns "eax": the upper 16 bits of eax are the high half of the
      // object pointer. UNVERIFIED: that pointer half is not modelled (JS returns the int16 only); a caller that uses
      // the upper bits must be marked there.
      return this.field_0x6e;
    }

    // Port of sub_45b5e0 — PseudoC-result/sub_45b5e0.c; ghidra (absent); disasm 0x45b5e0
    // Slot 0x48df50+0x70. thiscall: ++(int16)+0x6e. eax still holds `this` on return (PseudoC: return arg1).
    /** Increment drop notice counter word (+0x6e). */
    incrementDropNoticeCount(): any {
      this.field_0x6e = ((this.field_0x6e + 1) << 16) >> 16; // 0x45b5ea: inc word [eax+0x6e]
      return this;                                       // 0x45b5ee..0x45b5f1: ret (eax = this)
    }

    // Port of sub_45b600 — PseudoC-result/sub_45b600.c; ghidra (absent); disasm 0x45b600
    // Slot 0x48df50+0x74. thiscall, ret 4: (int8)+0x71 = low byte of s0. Returns al-only (the stored byte); the
    // upper 24 bits of eax are the caller's stale eax (0x45b603 push eax does not change it).
    /** Set id of peer chosen to resupply this dropped player's turns (+0x71). */
    setRecoveryPeerId(id: any): any {
      const al = (id << 24) >> 24;                      // 0x45b607: mov al, byte [ebp+8]
      this.field_0x71 = al;                              // 0x45b60a..0x45b60d: mov ecx, [ebp-4]; mov byte [ecx+0x71], al
      return al;                                        // 0x45b613: ret 4
    }

    // Port of sub_45b620 — PseudoC-result/sub_45b620.c; ghidra (absent); disasm 0x45b620
    // Slot 0x48df50+0x78. thiscall: returns the byte at +0x71.
    /** Return id of peer resupplying this dropped player's turns (+0x71). */
    getRecoveryPeerId(): any {
      // 0x45b62a: mov al, byte [eax+0x71]. _abi.json returns "eax": the upper 24 bits of eax are the object pointer's.
      // UNVERIFIED: that pointer part is not modelled (JS returns the int8 only); a caller that uses the upper bits
      // must be marked there.
      return this.field_0x71;
    }

    // Port of sub_45b640 — PseudoC-result/sub_45b640.c; ghidra (absent); disasm 0x45b640
    // Slot 0x48df50+0x80. thiscall: returns the word at +0x72.
    /** Return drop reason word (+0x72). */
    getDropReason(): any {
      // 0x45b64a: mov ax, word [eax+0x72]. _abi.json returns "eax": the upper 16 bits of eax are the high half of the
      // object pointer. UNVERIFIED: not modelled (JS returns the int16 only); a caller that uses them must be marked.
      return this.field_0x72;
    }

    // Port of sub_45b660 — PseudoC-result/sub_45b660.c; ghidra (absent); disasm 0x45b660
    // Slot 0x48df50+0x84. thiscall, ret 4: (int16)+0x72 = low word of s0. Returns ax-only (the stored word); the
    // upper 16 bits of eax are the caller's stale eax.
    /** Store drop reason word (+0x72). */
    setDropReason(reason: any): any {
      const ax = lo16s(reason);                             // 0x45b667: mov ax, word [ebp+8]
      this.field_0x72 = ax;                              // 0x45b66b..0x45b66e: mov ecx, [ebp-4]; mov word [ecx+0x72], ax
      return ax;                                        // 0x45b675: ret 4
    }

    // Port of sub_45b680 — PseudoC-result/sub_45b680.c; ghidra (absent); disasm 0x45b680
    // Slot 0x48df50+0x8c. thiscall: returns the dword at +0x64.
    /** Return tick of the last send (+0x64). */
    getLastSendTime(): any {
      return this.field_0x64 | 0;                        // 0x45b68a: mov eax, dword [eax+0x64]
    }

    // Port of sub_45b6a0 — PseudoC-result/sub_45b6a0.c; ghidra (absent); disasm 0x45b6a0
    // Slot 0x48df50+0x9c. thiscall: returns the word at +0x74.
    /** Return mark word set while rebuilding from the player table (+0x74). */
    isListed(): any {
      // 0x45b6aa: mov ax, word [eax+0x74]. _abi.json returns "eax": the upper 16 bits of eax are the high half of the
      // object pointer. UNVERIFIED: not modelled (JS returns the int16 only); a caller that uses them must be marked.
      return this.field_0x74;
    }

    // Port of sub_45b6c0 — PseudoC-result/sub_45b6c0.c; ghidra (absent); disasm 0x45b6c0
    // Slot 0x48df50+0xa0. thiscall, ret 4: (int16)+0x74 = low word of s0. Returns ax-only (the stored word); the
    // upper 16 bits of eax are the caller's stale eax.
    /** Set player-table mark word (+0x74); unmarked slots get deleted. */
    setListed(value: any): any {
      const ax = lo16s(value);                             // 0x45b6c7: mov ax, word [ebp+8]
      this.field_0x74 = ax;                              // 0x45b6cb..0x45b6ce: mov ecx, [ebp-4]; mov word [ecx+0x74], ax
      return ax;                                        // 0x45b6d5: ret 4
    }

    // Port of sub_45aa34 — PseudoC-result/sub_45aa34.c; ghidra fcn.0045aa34.c; disasm 0x45aa34
    // Ctor. __thiscall (ecx = this), 4 stack slots (ret 0x10): s0 = id (byte), s1 = host string (char*, inet_addr),
    // s2 = port (dword push, htons reads the low word), s3 = byte stored at +0x89.
    /** Constructor (CNetPlayerSlot). */
    initNetPlayerSlotFromHost(s0: any, s1: any, s2: any, s3: any): any {
      this.initRefItem(0);                               // 0x45aa3f..0x45aa43: push 0x0; mov ecx, esi; call sub_4176c0 (CRefItem ctor)
      sub_41f2b0(this.field_0x8);                        // 0x45aa48..0x45aa4b: lea ecx, [esi+0x8]; call sub_41f2b0 (CList ctor)
      sub_41f2b0(this.field_0x18);                       // 0x45aa50..0x45aa53: lea ecx, [esi+0x18]; call sub_41f2b0
      sub_41f2b0(this.field_0x28);                       // 0x45aa58..0x45aa5b: lea ecx, [esi+0x28]; call sub_41f2b0
      sub_41f2b0(this.field_0x38);                       // 0x45aa60..0x45aa63: lea ecx, [esi+0x38]; call sub_41f2b0
      sub_41f2b0(this.field_0x48);                       // 0x45aa68..0x45aa6b: lea ecx, [esi+0x48]; call sub_41f2b0
      setClass(this, CNetPlayerSlot);                           // 0x45aa70: mov dword [esi], 0x48df50
      this.field_0x88 = (s0 << 24) >> 24;                // 0x45aa76..0x45aa79: mov cl, byte [ebp+0x8]; mov byte [esi+0x88], cl
      this.field_0x89 = (s3 << 24) >> 24;                // 0x45aa7f..0x45aa82: mov cl, byte [ebp+0x14]; mov byte [esi+0x89], cl
      this.field_0x58 = 1;                               // 0x45aa88: mov dword [esi+0x58], 0x1
      this.field_0x5c = 0;                               // 0x45aa8f: mov dword [esi+0x5c], 0x0
      this.field_0x60 = sub_408b87() | 0;                // 0x45aa96..0x45aa9b: call sub_408b87; mov [esi+0x60], eax
      this.field_0x68 = 0;                               // 0x45aa9e: mov word [esi+0x68], 0x0
      sub_46b37c(this.field_0x78, 0, 0x10);              // 0x45aaa4..0x45aaac: push 0x10; push 0x0; lea ecx, [esi+0x78]; push ecx; call sub_46b37c (memset)
      this.field_0x78.field_0x0 = 2;                     // 0x45aab1: mov word [esi+0x78], 0x2 (sin_family = AF_INET)
      // 0x45aab7..0x45aaba: push dword [ebp+0x10]; call 0x472c6e (WSOCK32 #9 htons)
      this.field_0x78.field_0x2 = Ordinal_WSOCK32_9(s2) & 0xffff; // 0x45aabf: mov word [esi+0x7a], ax (sin_port)
      // 0x45aac3..0x45aac6: push dword [ebp+0xc]; call 0x472c50 (WSOCK32 #10 inet_addr)
      this.field_0x78.field_0x4 = Ordinal_WSOCK32_10(s1) >>> 0; // 0x45aacb: mov dword [esi+0x7c], eax (sin_addr)
      let ecx_1: any = 1;                                    // 0x45aace: mov ecx, 0x1
      this.field_0x6a = ecx_1;                           // 0x45aad3: mov word [esi+0x6a], cx
      this.field_0x6c = ecx_1;                           // 0x45aad7: mov word [esi+0x6c], cx
      this.field_0x6e = 0;                               // 0x45aadb: mov word [esi+0x6e], 0x0
      ecx_1 = (ecx_1 >> 8) & 0xff;                      // 0x45aae1: mov cl, ch (ch of 1 = 0)
      this.field_0x70 = (ecx_1 << 24) >> 24;             // 0x45aae3: mov byte [esi+0x70], cl
      this.field_0x71 = (ecx_1 << 24) >> 24;             // 0x45aae6: mov byte [esi+0x71], cl
      // 0x45aae9..0x45aafb: ebx = edi = [ebp-4] = &+0xb4; [ebp-8] = &+0xdc; 0x45aafe: add esp, 0xc (memset);
      // 0x45ab01: jmp 0x45ab18 (loop body first). k = (ebx - edi) / 4.
      let k: any = 0;
      do {
        this.field_0x8c[k] = 0x3e8;                      // 0x45ab18..0x45ab1c: mov ecx, ebx; sub ecx, edi; mov dword [ecx+esi+0x8c], 0x3e8
        this.field_0xb4[k] = -1000;                      // 0x45ab27: mov dword [ebx], 0xfffffc18
        k = k + 1;                                      // 0x45ab2d: add ebx, 0x4
      } while (ugt(0x28, Math.imul(k, 4)));             // 0x45ab30..0x45ab35: mov ecx, [ebp-8]; cmp ecx, ebx; ja 0x45ab18 (&+0xdc > ebx, unsigned)
      this.field_0xdc = 0;                               // 0x45ab03: mov dword [esi+0xdc], 0x0
      return this;                                       // 0x45ab0d: mov eax, esi; 0x45ab15: ret 0x10
    }

    // Port of sub_45ab40 — PseudoC-result/sub_45ab40.c; ghidra fcn.0045ab40.c; disasm 0x45ab40
    // Ctor. __thiscall (ecx = this), 6 stack slots (ret 0x18): s0 = id (byte), s1..s4 = SOCKADDR_IN by value (4 dwords:
    // s1 = sin_family | sin_port << 16, s2 = sin_addr, s3/s4 = sin_zero[0..3]/[4..7]), s5 = byte stored at +0x89.
    /** Constructor (CNetPlayerSlot). */
    initNetPlayerSlot(s0: any, s1: any, s2: any, s3: any, s4: any, s5: any): any {
      this.initRefItem(0);                            // 0x45ab4c..0x45ab51: push 0x0; mov ecx, [ebp-0x10]; call sub_4176c0 (CRefItem ctor)
      // 0x45ab56: add ecx, 0x8 (ecx after sub_4176c0 is still this: sub_4176c0 uses edx only, disasm 0x4176c0..0x4176dc)
      sub_41f2b0(this.field_0x8);                     // 0x45ab59: call sub_41f2b0 (CList ctor)
      sub_41f2b0(this.field_0x18);                    // 0x45ab5e..0x45ab64: mov ecx, [ebp-0x10]; add ecx, 0x18; call sub_41f2b0
      sub_41f2b0(this.field_0x28);                    // 0x45ab69..0x45ab6f: mov ecx, [ebp-0x10]; add ecx, 0x28; call sub_41f2b0
      sub_41f2b0(this.field_0x38);                    // 0x45ab74..0x45ab7a: mov ecx, [ebp-0x10]; add ecx, 0x38; call sub_41f2b0
      sub_41f2b0(this.field_0x48);                    // 0x45ab7f..0x45ab85: mov ecx, [ebp-0x10]; add ecx, 0x48; call sub_41f2b0
      setClass(this, CNetPlayerSlot);                           // 0x45ab8d: mov dword [eax], 0x48df50
      this.field_0x88 = (s0 << 24) >> 24;                // 0x45ab93..0x45ab96: mov cl, byte [ebp+0x8]; mov byte [eax+0x88], cl
      this.field_0x89 = (s5 << 24) >> 24;                // 0x45ab9c..0x45ab9f: mov cl, byte [ebp+0x1c]; mov byte [eax+0x89], cl
      this.field_0x58 = 1;                               // 0x45aba5: mov dword [eax+0x58], 0x1
      this.field_0x5c = 0;                               // 0x45abac: mov dword [eax+0x5c], 0x0
      const tick = sub_408b87();                        // 0x45abb3: call sub_408b87
      this.field_0x60 = tick | 0;                      // 0x45abbb: mov [ecx+0x60], eax
      this.field_0x68 = 0;                             // 0x45abbe: mov word [ecx+0x68], 0x0
      // 0x45abc4..0x45abcf: lea esi, [ebp+0xc]; mov edi, ecx; add edi, 0x78; 4 x movsd (16-byte copy into the nested
      // SOCKADDR_IN at +0x78)
      const edi = this.field_0x78;
      edi.field_0x0 = lo16u(s1);                        // 0x45abcc: movsd -> +0x78 sin_family (low word of slot 1)
      edi.field_0x2 = hi16u(s1);                        // 0x45abcc: movsd -> +0x7a sin_port (high word of slot 1)
      edi.field_0x4 = s2 >>> 0;                         // 0x45abcd: movsd -> +0x7c sin_addr
      wr32(edi.field_0x8, 0, s3);                       // 0x45abce: movsd -> +0x80 sin_zero[0..3]
      wr32(edi.field_0x8, 4, s4);                       // 0x45abcf: movsd -> +0x84 sin_zero[4..7]
      let eax_1: any = 1;                                    // 0x45abd0: mov eax, 0x1
      this.field_0x6a = eax_1;                         // 0x45abd5: mov word [ecx+0x6a], ax
      this.field_0x6c = eax_1;                         // 0x45abd9: mov word [ecx+0x6c], ax
      this.field_0x6e = 0;                             // 0x45abdd: mov word [ecx+0x6e], 0x0
      eax_1 = (eax_1 >> 8) & 0xff;                      // 0x45abe3: mov al, ah (ah of 1 = 0)
      this.field_0x70 = (eax_1 << 24) >> 24;           // 0x45abe5: mov byte [ecx+0x70], al
      this.field_0x71 = (eax_1 << 24) >> 24;           // 0x45abe8: mov byte [ecx+0x71], al
      // 0x45abeb..0x45ac02: ebx = [ebp-4] = [ebp-0xc] = &+0xb4; [ebp-8] = &+0xdc; 0x45ac05: jmp 0x45ac1c (body first).
      // k = (ebx - [ebp-0xc]) / 4.
      let k: any = 0;
      do {
        // 0x45ac1c..0x45ac24: mov eax, ebx; sub eax, [ebp-0xc]; mov ecx, [ebp-0x10]; mov dword [eax+ecx+0x8c], 0x3e8
        this.field_0x8c[k] = 0x3e8;
        this.field_0xb4[k] = -1000;                   // 0x45ac2f: mov dword [ebx], 0xfffffc18
        k = k + 1;                                      // 0x45ac35: add ebx, 0x4
      } while (ugt(0x28, Math.imul(k, 4)));             // 0x45ac38..0x45ac3d: mov eax, [ebp-8]; cmp eax, ebx; ja 0x45ac1c (unsigned)
      this.field_0xdc = 0;                            // 0x45ac07: mov dword [ecx+0xdc], 0x0 (ecx = [ebp-0x10] from 0x45ac21)
      return this;                                    // 0x45ac11: mov eax, ecx; 0x45ac19: ret 0x18
    }

    vt8(...args: any[]): any { return (this as any).sendPacket(...args); }   // call sites not yet resolved

    vtc(...args: any[]): any { return (this as any).receivePacket(...args); }   // call sites not yet resolved

    vt10(...args: any[]): any { return (this as any).peekOutgoingPacket(...args); }   // call sites not yet resolved

    vt14(...args: any[]): any { return (this as any).markHeadSent(...args); }   // call sites not yet resolved

    vt18(...args: any[]): any { return (this as any).touchSendTime(...args); }   // call sites not yet resolved

    vt1c(...args: any[]): any { return (this as any).popReceivedPacket(...args); }   // call sites not yet resolved

    vt20(...args: any[]): any { return (this as any).queueTurnPacket(...args); }   // call sites not yet resolved

    vt24(...args: any[]): any { return (this as any).popTurnPacket(...args); }   // call sites not yet resolved

    vt28(...args: any[]): any { return (this as any).findPacketToResend(...args); }   // call sites not yet resolved

    vt2c(...args: any[]): any { return (this as any).acknowledgeUpTo(...args); }   // call sites not yet resolved

    vt30(...args: any[]): any { return (this as any).clearTurnHistory(...args); }   // call sites not yet resolved

    vt34(...args: any[]): any { return (this as any).archiveTurnPacket(...args); }   // call sites not yet resolved

    vt38(...args: any[]): any { return (this as any).getUnackedCount(...args); }   // call sites not yet resolved

    vt3c(...args: any[]): any { return (this as any).getAddress(...args); }   // call sites not yet resolved

    vt40(...args: any[]): any { return (this as any).setSenderId(...args); }   // call sites not yet resolved

    vt44(...args: any[]): any { return (this as any).getPlayerId(...args); }   // call sites not yet resolved

    vt48(...args: any[]): any { return (this as any).getAckSequence(...args); }   // call sites not yet resolved

    vt4c(...args: any[]): any { return (this as any).setAckSequence(...args); }   // call sites not yet resolved

    vt50(...args: any[]): any { return (this as any).isTurnReady(...args); }   // call sites not yet resolved

    vt54(...args: any[]): any { return (this as any).setInGame(...args); }   // call sites not yet resolved

    vt58(...args: any[]): any { return (this as any).isInGame(...args); }   // call sites not yet resolved

    vt5c(...args: any[]): any { return (this as any).setConnected(...args); }   // call sites not yet resolved

    vt60(...args: any[]): any { return (this as any).isConnected(...args); }   // call sites not yet resolved

    vt64(...args: any[]): any { return (this as any).getDropTurn(...args); }   // call sites not yet resolved

    vt68(...args: any[]): any { return (this as any).setDropTurn(...args); }   // call sites not yet resolved

    vt6c(...args: any[]): any { return (this as any).getDropNoticeCount(...args); }   // call sites not yet resolved

    vt70(...args: any[]): any { return (this as any).incrementDropNoticeCount(...args); }   // call sites not yet resolved

    vt74(...args: any[]): any { return (this as any).setRecoveryPeerId(...args); }   // call sites not yet resolved

    vt78(...args: any[]): any { return (this as any).getRecoveryPeerId(...args); }   // call sites not yet resolved

    vt7c(...args: any[]): any { return (this as any).nextArchivedPacket(...args); }   // call sites not yet resolved

    vt80(...args: any[]): any { return (this as any).getDropReason(...args); }   // call sites not yet resolved

    vt84(...args: any[]): any { return (this as any).setDropReason(...args); }   // call sites not yet resolved

    vt88(...args: any[]): any { return (this as any).getLastReceiveTime(...args); }   // call sites not yet resolved

    vt8c(...args: any[]): any { return (this as any).getLastSendTime(...args); }   // call sites not yet resolved

    vt98(...args: any[]): any { return (this as any).isNextSeq(...args); }   // call sites not yet resolved

    vt9c(...args: any[]): any { return (this as any).isListed(...args); }   // call sites not yet resolved

    vta0(...args: any[]): any { return (this as any).setListed(...args); }   // call sites not yet resolved

    vta4(...args: any[]): any { return (this as any).recordPingSent(...args); }   // call sites not yet resolved
}
