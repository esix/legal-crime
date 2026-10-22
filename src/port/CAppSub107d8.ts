// CAppSub107d8 — embedded struct at CApp+0x107d8, size 0x30, no vtable (CApp.md §6).
// Holds a CList (field_0x0, composition per X5) of pending CRefItem_48e7f4 packet records, a sequence
// counter, a periodic-send timestamp/flag pair and a 16-byte opaque block (field_0x20).
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { G } from "../runtime/globals.js";
import { initLayout } from "../runtime/layouts.js";
import { localRef } from "../runtime/mem.js";
import { CBuffer256, CRefItem_48e7f4 } from "./classes.ts";
import { memset } from "./crt.js";
import { readTickCount } from "./free_407e51.js";
// </imports>

// CAppSub107d8 has no vtable; its member functions are methods of this class (create one with new CAppSub107d8()).
export class CAppSub107d8 {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }


    // Port of sub_461180 — PseudoC-result/sub_461180.c; ghidra fcn.00461180.c; disasm 0x461180
    // Ctor. __fastcall (ecx = this), plain ret. Returns this. field_0x1c is not written (CApp.md §6).
    /** Constructor: inits the pending-packet list, sequence counter, timers and data block. */
    initPacketQueue(): any {
      this.pendingPackets.initList();            // 0x461186..0x461188: mov ecx, ebx; call sub_41f2b0 (CList ctor at +0)
      this.sequenceNumber = 1;                   // 0x46118d: mov dword [ebx+0x10], 1
      // 0x461194: xor eax, eax
      this.lastKeepaliveTick = 0;                   // 0x461196: mov [ebx+0x14], eax
      this.hasServerReply = 0;                   // 0x461199: mov [ebx+0x18], eax
      // 0x46119c..0x4611a3: push 0x10; push eax (0); lea eax, [ebx+0x20]; push eax; call memset; add esp, 0xc
      memset(this.serverAddressBlock, 0, 0x10);
      return this;                           // 0x4611ab: mov eax, ebx
    }

    // Port of sub_4611b0 — PseudoC-result/sub_4611b0.c; ghidra fcn.004611b0.c; disasm 0x4611b0
    // Dtor. __fastcall (ecx = this), plain ret. Drains the list (delete each item), then CList destroy.
    /** Destructor: deletes every pending packet, then destroys the list. */
    destroyPacketQueue(): any {
      let ebx: any = this.pendingPackets.navigate(0x4); // 0x4611b7..0x4611c0: push 4; mov ecx, esi; call sub_41f3c2; mov ebx, eax
      if (ebx !== 0) {                      // 0x4611c2..0x4611c4: test ebx, ebx; je 0x4611e8
        do {
          this.pendingPackets.removeCurrent();        // 0x4611c6..0x4611c8: mov ecx, esi; call sub_41f670
          if (ebx !== 0) {                  // 0x4611cd..0x4611cf: test ebx, ebx; je 0x4611d9
            ebx.destroy(0x1);      // 0x4611d1..0x4611d7: push 1; mov ecx, ebx; call [vt+0] (deleting dtor)
          }
          ebx = this.pendingPackets.navigate(0x4); // 0x4611d9..0x4611e2: push 4; mov ecx, esi; call sub_41f3c2; mov ebx, eax
        } while (ebx !== 0);                // 0x4611e4..0x4611e6: test ebx, ebx; jne 0x4611c6
      }
      this.pendingPackets.destroyList();            // 0x4611e8..0x4611ea: mov ecx, esi; call sub_41f2c7
      return; // eax not set: original returns caller's stale eax (sub_41f2c7 returns "none")
    }

    // Port of sub_41ee70 — PseudoC-result/sub_41ee70.c; ghidra fcn.0041ee70.c; disasm 0x41ee70
    // __fastcall (ecx = this), plain ret. Returns field_0x18.
    /** Returns the connected flag field_0x18. */
    isConnected(): any {
      return this.hasServerReply;               // 0x41ee77..0x41ee7a: mov eax, [ebp-4]; mov eax, [eax+0x18]
    }

    // Port of sub_41ee90 — PseudoC-result/sub_41ee90.c; ghidra fcn.0041ee90.c; disasm 0x41ee90
    // __fastcall (ecx = this), plain ret. Returns this+0x20 (the 16-byte block field_0x20).
    /** Returns the 16-byte server address block at +0x20. */
    getServerAddress(): any {
      return this.serverAddressBlock;               // 0x41ee97..0x41ee9a: mov eax, [ebp-4]; add eax, 0x20
    }

    // Port of sub_41f090 — PseudoC-result/sub_41f090.c; ghidra fcn.0041f090.c; disasm 0x41f090
    // __fastcall (ecx = this), plain ret. eax at return = this (0x41f097).
    /** Sets the connected flag and zeroes the keepalive timestamp so a ping is sent at once. */
    markConnected(): any {
      this.hasServerReply = 1;                   // 0x41f09a: mov dword [eax+0x18], 1
      this.lastKeepaliveTick = 0;                   // 0x41f0a1: mov dword [eax+0x14], 0
      return this;                           // 0x41f0ab: ret
    }

    // Port of sub_4611f3 — PseudoC-result/sub_4611f3.c; ghidra fcn.004611f3.c; disasm 0x4611f3
    // __thiscall (ecx = this), 1 stack slot (ret 4): s0 = packet (CBuffer256).
    // Returns 1 (record allocation failed), 0 (queued) or 2 (insert failed; record deleted).
    /** Stamps a packet with the next sequence number and server address and queues it for resend. */
    enqueuePacket(packet: any): any {
      // 0x4611fb..0x461206: lea eax, [esi+0x10]; push dword [eax]; mov ecx, [ebp+8]; mov [ebp-4], eax; call sub_43ffe6
      packet.patchPayloadDwordAt0a(this.sequenceNumber);
      this.sequenceNumber = (this.sequenceNumber + 1) | 0; // 0x46120b..0x46120e: mov eax, [ebp-4]; inc dword [eax]
      // 0x461210..0x461214: mov ecx, [eax]; test ecx, ecx; jns 0x46121c
      if (this.sequenceNumber < 0) {
        this.sequenceNumber = 1;                 // 0x461216: mov dword [eax], 1
      }
      // 0x46121c..0x461226: push 0x14; call operator new; add esp, 4; mov ebx, eax
      let ebx: any = new CRefItem_48e7f4(); // decision X2 (ctor sub_461030 = CRefItem_48e7f4)
      if (ebx !== 0) {                      // 0x461228..0x46122a: test ebx, ebx; je 0x461238
        ebx = ebx.initRefItem48e7f4(packet);        // 0x46122c..0x461236: push dword [ebp+8]; mov ecx, ebx; call sub_461030; mov ebx, eax
      }
      if (ebx === 0) {                      // 0x461238..0x46123a: test ebx, ebx; jne 0x461249
        return 1;                           // 0x46123c: mov eax, 1
      }
      // 0x461249..0x461250: lea ecx, [esi+0x20]; push ecx; mov ecx, [ebp+8]; call sub_4191e0
      packet.setPeerAddress(this.serverAddressBlock);
      // 0x461255..0x46125a: push ebx; push 8; mov ecx, esi; call sub_41f3e0
      const ax = this.pendingPackets.insertItem(0x8, ebx);
      if ((ax & 0xffff) === 0x1) {          // 0x46125f..0x461263: cmp ax, 1; jne 0x46126f
        return 0;                           // 0x461265: xor eax, eax
      }
      if (ebx !== 0) {                      // 0x46126f..0x461271: test ebx, ebx; je 0x46127b
        ebx.destroy(0x1);          // 0x461273..0x461279: push 1; mov ecx, ebx; call [vt+0] (deleting dtor)
      }
      return 2;                             // 0x46127b: mov eax, 2
    }

    // Port of sub_461288 — PseudoC-result/sub_461288.c; ghidra fcn.00461288.c; disasm 0x461288
    // __thiscall (ecx = this), 1 stack slot (ret 4): s0 = received packet (CBuffer256, deleted here).
    // Returns the eax left by the last call on the taken path (no constant return value).
    /** Handles ack 0x7e (drops matching queued packet) and 0x79 (sets connected state); frees packet. */
    handleServerReply(packet: any): any {
      const var_8 = localRef(0);            // 0x461296: mov word [ebp-8], 0
      // [ebp-4] is uninitialised in the original; its address goes to sub_43fbd4 (@0x4612f0) as an out-param and the
      // slot is never read in this function (the only [ebp-0x4] reference is that lea), so the 0 here is never observed.
      const var_4 = localRef(0);
      let eax: any = packet.getMessageType();            // 0x46129c..0x46129e: mov ecx, esi; call sub_41f040
      if (eax === 0x7e) {                   // 0x4612a3..0x4612a6: cmp eax, 0x7e; je 0x4612af
        let ebx: any = this.pendingPackets.navigate(0x4); // 0x4612af..0x4612b8: push 4; mov ecx, edi; call sub_41f3c2; mov ebx, eax
        eax = ebx;
        // 0x4612ba..0x4612bc: test ebx, ebx; jne 0x4612d3
        while (ebx !== 0) {
          eax = ebx.matchesPendingPacketSequence(packet);       // 0x4612d3..0x4612d6: push esi; mov ecx, ebx; call sub_461085
          if (eax !== 0) {                  // 0x4612db..0x4612dd: test eax, eax; jne 0x461313
            if (packet !== 0) {                // 0x461313..0x461315: test esi, esi; je 0x46131f
              eax = packet.destroy(0x1); // 0x461317..0x46131d: push 1; mov ecx, esi; call [vt+0] (deleting dtor)
            }
            eax = this.pendingPackets.removeCurrent(); // 0x46131f..0x461321: mov ecx, edi; call sub_41f670
            if (ebx !== 0) {                // 0x461326..0x461328: test ebx, ebx; je 0x461332
              eax = ebx.destroy(0x1); // 0x46132a..0x461330: push 1; mov ecx, ebx; call [vt+0] (deleting dtor)
            }
            return eax;                     // 0x461332..0x461338: ret 4
          }
          ebx = this.pendingPackets.navigate(0x5); // 0x4612df..0x4612e8: push 5; mov ecx, edi; call sub_41f3c2; mov ebx, eax
          eax = ebx;
          // 0x4612ea..0x4612ee: test ebx, ebx; jne 0x4612d3; jmp 0x4612be
        }
      } else if (eax === 0x79) {            // 0x4612a8..0x4612ab: cmp eax, 0x79; je 0x4612f0
        // 0x4612f0..0x4612fa: lea ecx, [ebp-4]; push ecx; lea ecx, [ebp-8]; push ecx; mov ecx, esi; call sub_43fbd4
        eax = packet.readMsg79(var_8, var_4);
        if (eax !== 0) {                    // 0x4612ff..0x461301: test eax, eax; je 0x4612be
          if ((var_8.get() & 0xffff) === 0x1) { // 0x461303..0x461308: cmp word [ebp-8], 1; je 0x46133b
            this.hasServerReply = 1;             // 0x46133b: mov dword [edi+0x18], 1
            eax = readTickCount();             // 0x461342: call sub_408b87 (GetTickCount)
            this.replyTick = eax | 0;       // 0x461347: mov [edi+0x1c], eax
            // 0x46134a: jmp 0x4612be
          } else {
            this.hasServerReply = 0;             // 0x46130a: mov dword [edi+0x18], 0
            // 0x461311: jmp 0x4612be
          }
        }
      }
      // 0x4612ad: jmp 0x4612be (any other packet type)
      if (packet !== 0) {                      // 0x4612be..0x4612c0: test esi, esi; je 0x4612ca
        eax = packet.destroy(0x1);    // 0x4612c2..0x4612c8: push 1; mov ecx, esi; call [vt+0] (deleting dtor)
      }
      return eax;                           // 0x4612ca..0x4612d0: ret 4
    }

    // Port of sub_461350 — PseudoC-result/sub_461350.c; ghidra fcn.00461350.c; disasm 0x461350
    // Periodic update. __fastcall (ecx = this), plain ret. Every return path has eax = 0 (the last
    // sub_41f3c2 result, tested zero before returning).
    /** Periodic tick: sends keepalives, resends queued packets and drops all after too many retries. */
    updateQueue(): any {
      let eax: any = G.data_477994.getListCommunication();  // 0x461358..0x46135e: mov ecx, [0x477994]; call sub_419160
      let ebx: any;
      if (eax === 0) {                      // 0x461363..0x461365: test eax, eax; jne 0x461417
        ebx = this.pendingPackets.navigate(0x4); // 0x46136b..0x461374: push 4; mov ecx, esi; call sub_41f3c2; mov ebx, eax
        eax = ebx;
        // 0x461376..0x461378: test ebx, ebx; jne 0x4613ef
        while (ebx !== 0) {
          this.pendingPackets.removeCurrent();        // 0x4613ef..0x4613f1: mov ecx, esi; call sub_41f670
          if (ebx !== 0) {                  // 0x4613f6..0x4613f8: test ebx, ebx; je 0x461402
            ebx.destroy(0x1);      // 0x4613fa..0x461400: push 1; mov ecx, ebx; call [vt+0] (deleting dtor)
          }
          ebx = this.pendingPackets.navigate(0x4); // 0x461402..0x46140b: push 4; mov ecx, esi; call sub_41f3c2; mov ebx, eax
          eax = ebx;
          // 0x46140d..0x461415: test ebx, ebx; je 0x46137a; jmp 0x4613ef
        }
        return eax;                         // 0x46137a..0x46137e: ret
      }
      // 0x461417..0x46141b: cmp dword [esi+0x18], 0; je 0x46146c
      if (this.hasServerReply !== 0) {
        // 0x46141d..0x46142d: call sub_408b87; ecx = [esi+0x14] + 0x7530; cmp eax, ecx; jle 0x46146c (signed)
        // GetTickCount is unsigned; cmp/jle is a signed 32-bit compare, so the result is read as int32
        if ((readTickCount() | 0) > ((this.lastKeepaliveTick + 0x7530) | 0)) {
          // 0x46142f..0x46143c: push 0x11c; call operator new; add esp, 4; mov ebx, eax
          ebx = new CBuffer256(); // decision X2 (ctor sub_43e618 = CBuffer256)
          if (ebx !== 0) {                  // 0x46143e..0x461440: test ebx, ebx; je 0x46144b
            ebx = ebx.initBuffer256();          // 0x461442..0x461449: mov ecx, ebx; call sub_43e618; mov ebx, eax
          }
          if (ebx !== 0) {                  // 0x46144b..0x46144d: test ebx, ebx; je 0x46146c
            ebx.buildMsg79(0x1);           // 0x46144f..0x461453: push 1; mov ecx, ebx; call sub_43efd4
            eax = this.enqueuePacket(ebx);     // 0x461458..0x46145b: push ebx; mov ecx, esi; call sub_4611f3
            if (eax === 0) {                // 0x461460..0x461462: test eax, eax; jne 0x46146c
              this.lastKeepaliveTick = readTickCount() | 0; // 0x461464..0x461469: call sub_408b87; mov [esi+0x14], eax
            }
          }
        }
      }
      ebx = this.pendingPackets.navigate(0x4); // 0x46146c..0x461475: push 4; mov ecx, esi; call sub_41f3c2; mov ebx, eax
      // 0x461477..0x461479: test ebx, ebx; jne 0x46137f
      while (ebx !== 0) {
        ebx.resendPendingPacketIfDue();                    // 0x46137f..0x461381: mov ecx, ebx; call sub_4610c8
        ebx = this.pendingPackets.navigate(0x5); // 0x461386..0x46138f: push 5; mov ecx, esi; call sub_41f3c2; mov ebx, eax
        // 0x461391..0x461395: test ebx, ebx; jne 0x46137f; jmp 0x46147f
      }
      ebx = this.pendingPackets.navigate(0x4); // 0x46147f..0x461488: push 4; mov ecx, esi; call sub_41f3c2; mov ebx, eax
      eax = ebx;
      if (ebx === 0) {                      // 0x46148a..0x46148c: test ebx, ebx; je 0x46137a
        return eax;                         // 0x46137a..0x46137e: ret
      }
      // 0x461492: lea edi, [esi+0x18] (edi = &esi.field_0x18)
      for (;;) {
        // 0x461495..0x46149f: mov ecx, ebx; call sub_4614f0; cmp eax, 5; jg 0x46139a (signed)
        if (ebx.getPendingResendCount() > 0x5) {
          this.hasServerReply = 0;               // 0x46139a: mov dword [edi], 0
          this.pendingPackets.removeCurrent();        // 0x4613a0..0x4613a2: mov ecx, esi; call sub_41f670
          if (ebx !== 0) {                  // 0x4613a7..0x4613a9: test ebx, ebx; je 0x4613b3
            ebx.destroy(0x1);      // 0x4613ab..0x4613b1: push 1; mov ecx, ebx; call [vt+0] (deleting dtor)
          }
          ebx = this.pendingPackets.navigate(0x4); // 0x4613b3..0x4613bc: push 4; mov ecx, esi; call sub_41f3c2; mov ebx, eax
          eax = ebx;
          // 0x4613be..0x4613c0: test ebx, ebx; jne 0x4613cb
          while (ebx !== 0) {
            this.pendingPackets.removeCurrent();      // 0x4613cb..0x4613cd: mov ecx, esi; call sub_41f670
            if (ebx !== 0) {                // 0x4613d2..0x4613d4: test ebx, ebx; je 0x4613de
              ebx.destroy(0x1);    // 0x4613d6..0x4613dc: push 1; mov ecx, ebx; call [vt+0] (deleting dtor)
            }
            ebx = this.pendingPackets.navigate(0x4); // 0x4613de..0x4613e7: push 4; mov ecx, esi; call sub_41f3c2; mov ebx, eax
            eax = ebx;
            // 0x4613e9..0x4613ed: test ebx, ebx; je 0x4613c2; jmp 0x4613cb
          }
        } else {
          ebx = this.pendingPackets.navigate(0x5); // 0x4614a5..0x4614ae: push 5; mov ecx, esi; call sub_41f3c2; mov ebx, eax
          eax = ebx;
          // 0x4614b0: jmp 0x4613c2
        }

        // 0x4613c2..0x4613c6: test ebx, ebx; je 0x46137a; jmp 0x461495
        if (ebx === 0) {
          return eax;                       // 0x46137a..0x46137e: ret
        }
      }
    }
}

