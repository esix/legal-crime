// CCUDPGameServerComm (part 1) — vtable 0x491780, size 0x208, root class (docs/specs/structs/Network.md
// "CCUDPGameServerComm"; _layouts.json "CCUDPGameServerComm"). Fields: +0x4 SOCKET, +0x8 port, +0xc mutex HANDLE,
// +0x10 thread handle, +0x14/+0x24 embedded SOCKADDR_IN (nested struct, decision X4: field_0x0 u16 family,
// field_0x2 u16 port, field_0x4 u32 address, field_0x8 u8[8]), +0x34 char[0x100] host name, +0x134 next id,
// +0x138, +0x13c count of queued "5 " packets, +0x140, +0x144 int32[3], +0x150, CLists +0x154/+0x164/+0x174/
// +0x184/+0x194, +0x1a4 byte own id, +0x1a6 int16, +0x1a8 thread-loop run flag, +0x1ac, +0x1b0, +0x1b4 int32[10],
// +0x1dc int32[10], +0x204 ring index.
// Win32 imports are host shims named after the import (§8; crt-library.json import table): IAT 0x401ec8
// CreateMutexA, 0x401ecc CloseHandle, 0x401ed0 ReleaseMutex, 0x401ed4 WaitForSingleObject, 0x401ed8 GetLastError,
// 0x401f14 Sleep. The WSOCK32 import thunks (`jmp [IAT]`, _abi.json notes) are called by their import name, as the
// other network ports do: sub_472c32 = Ordinal_WSOCK32_115 (WSAStartup), sub_472c38 = _116 (WSACleanup),
// sub_472c5c = _23 (socket), sub_472c62 = _57 (gethostname), sub_472c68 = _52 (gethostbyname), sub_472c6e = _9
// (htons), sub_472c74 = _2 (bind), sub_472c80 = _3 (closesocket), sub_472c98 = _15 (ntohs), sub_472c50 = _10
// (inet_addr), sub_472c3e = _17 (recvfrom), sub_472c26 = _14 (ntohl), sub_472c2c = _8 (htonl), sub_472c44 = _20
// (sendto).
// Faithful port; see docs/specs/structs/_conventions.md.
//
// CCUDPGameServerComm (part 2) — vtable 0x491780, size 0x208, root class (Network.md "CCUDPGameServerComm";
// _layouts.json "CCUDPGameServerComm"). Batch N_465ed7: sub_465ed7, sub_465f00, sub_465f33, sub_465f50,
// sub_465f70, sub_465f84, sub_465fb0, sub_465fd8, sub_465ff0, sub_466172, sub_4661c3, sub_4661e0, sub_466221,
// sub_466290, sub_466306, sub_466334, sub_466368, sub_466395.
// Representations (_conventions.md §4, §7a, §7b, §11 X2/X5):
//  - +0x144 int32[3], +0x1b4 int32[10], +0x1dc int32[10] are Int32Array (zeroInit); element i = C `this+off+4*i`.
//  - +0x154/+0x164/+0x174/+0x184/+0x194 are embedded CList objects (`lea ecx,[this+off]` → arg1.field_0xNNN).
//  - Out-params of sub_443814 / sub_45a908 are localRef()s (§4).
// Faithful port; see docs/specs/structs/_conventions.md.
//
// CCUDPGameServerComm — vtable 0x491780, size 0x208 (docs/specs/structs/Network.md §CCUDPGameServerComm;
// _layouts.json "CCUDPGameServerComm"), part 3: slots +0x00 sub_466400 (deleting dtor), +0x44 sub_466430,
// +0x4c sub_466440 (address order).
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { zeroInit } from "../runtime/layouts.js";
import { fieldPtr, i16, localRef, pack16, rd16u, rd32, ult, wr32 } from "../runtime/mem.js";
import { CloseHandle, CreateMutexA, GetLastError, Ordinal_WSOCK32_10, Ordinal_WSOCK32_115, Ordinal_WSOCK32_116, Ordinal_WSOCK32_14, Ordinal_WSOCK32_15, Ordinal_WSOCK32_17, Ordinal_WSOCK32_2, Ordinal_WSOCK32_20, Ordinal_WSOCK32_23, Ordinal_WSOCK32_3, Ordinal_WSOCK32_52, Ordinal_WSOCK32_57, Ordinal_WSOCK32_8, Ordinal_WSOCK32_9, ReleaseMutex, Sleep, WaitForSingleObject } from "../runtime/win32.js";
import { setClass } from "./classes.ts";
import { strcpy, memmove, crtOperatorNew, crtOperatorDelete, memset, crtBeginThread, crtEndThread } from "./crt.js";
import { readTickCount } from "./free_407e51.js";
import { setSocketNonBlocking } from "./free_42ff42.js";
import { appendErrorLog } from "./free_433b20.js";
import { parsePingReplyMessage } from "./free_4431c0.js";
import { parsePacketPlayerId, readPacketAckHeader } from "./free_457d79.js";
import { isSequenceAtOrBefore, isSequenceBefore, isSequenceSuccessor, isTurnSequencePacket, doNothing } from "./free_464460.js";
// </imports>

// Port of sub_4654a1 — PseudoC-result/sub_4654a1.c; (no ghidra file); disasm 0x4654a1
// Thread procedure (start address pushed @0x46571c in sub_465670 for _beginthread sub_46cc10). cdecl, s0 = this.
// Runs this->vt[0x18] (sub_465b81, the receive/send loop), then _endthread (sub_46cd58, noreturn).
/** Server comm thread entry: runs the object's loop, then ends the thread. */
export function runUdpServerCommThread(comm: any) {
  const ecx = comm;                                     // 0x4654a4: mov ecx, [ebp+0x8]
  ecx.runThreadLoop();                              // 0x4654a7..0x4654a9: mov eax, [ecx]; call [eax+0x18]
  crtEndThread();                                       // 0x4654ac: call sub_46cd58 (_endthread, noreturn)
  return;                                             // 0x4654b1..0x4654b2: pop ebp; ret (not reached)
  // eax not set: original returns caller's stale eax (_abi.json returns "none", noreturn)
}

// vtable 0x491780
export class CCUDPGameServerComm {
    [key: string]: any;   // fields are not declared yet
    // Port of sub_4654b3 — PseudoC-result/sub_4654b3.c; (no ghidra file); disasm 0x4654b3
    // vt+0x0c. __thiscall (ecx = this, @0x4654bf), plain ret. Initialise: WSAStartup(1.1), creates the UDP socket
    // (+0x4), resolves the local host address into SOCKADDR_IN +0x14 (gethostname/gethostbyname) and binds the socket
    // to port htons(0x2a08) (the loop tries only 0x2a08). Returns 0 on success (or when the socket already exists),
    // 1 (WSAStartup failed), 2 (wrong Winsock version), 3 (socket/host/bind failure).
    /** WSAStartup, create and bind the UDP socket; returns 0 or an error code. */
    openSocket(): any {
      // [ebp-0x2a8..ebp-0x119]: WSADATA (0x190 bytes). No W32_WSADATA layout exists (spec gap): raw buffer (§12c).
      const var_2a8 = new Uint8Array(0x190);
      let var_118: any = 0;                                    // [ebp-0x118]: HOSTENT* (gethostbyname result)
      const var_114 = new Uint8Array(0x100);              // [ebp-0x114..ebp-0x15]: host name buffer (§12c)
      const var_14 = new Uint8Array(4);                   // [ebp-0x14..ebp-0x11]: copy of the first host address (§12c)
      // 0x4654c1..0x4654ce: lea eax, [edi+0x4]; mov ecx, 0xffffffff; cmp [eax], ecx; mov [ebp-0x4], eax; jne 0x465607
      // ([ebp-0x4] = &this->field_0x4 below; its uses are written as direct field accesses)
      if ((this.field_0x4 | 0) !== -1) {
        return 0;                                         // 0x465607: xor eax, eax; 0x46560f: ret
      }
      // 0x4654d4..0x4654e0: lea edx, [ebp-0x2a8]; push edx; push 0x101; call sub_472c32 (WSAStartup)
      let eax: any = Ordinal_WSOCK32_115(0x101, var_2a8);
      if (eax !== 0) {                                    // 0x4654e5..0x4654e7: test eax, eax; jne 0x465610
        return 1;                                         // 0x465610: mov eax, 0x1; 0x46561b: ret
      }
      // 0x4654ed..0x4654f5: mov al, 1; cmp byte [ebp-0x2a8], al; jne 0x46561c (wVersion low byte)
      // 0x4654fb..0x465509: movzx eax, word [ebp-0x2a8]; sar eax, 8; mov cl, 1; cmp al, cl; jne 0x46561c (high byte)
      if (var_2a8[0] !== 1 || ((rd16u(var_2a8, 0) >> 8) & 0xff) !== 1) {
        Ordinal_WSOCK32_116();                            // 0x46561c: call sub_472c38 (WSACleanup)
        return 2;                                         // 0x465621: mov eax, 0x2; 0x46562c: ret
      }
      // 0x46550f..0x465515: push 0; push 2; push 2; call sub_472c5c (socket(AF_INET, SOCK_DGRAM, 0))
      eax = Ordinal_WSOCK32_23(2, 2, 0);
      this.field_0x4 = eax | 0;                            // 0x46551a..0x46551d: mov ecx, [ebp-0x4]; mov [ecx], eax
      if ((eax | 0) === -1) {                             // 0x46551f..0x465522: cmp eax, -1; je 0x46562d
        Ordinal_WSOCK32_116();                            // 0x46562d: call sub_472c38 (WSACleanup)
        return 3;                                         // 0x465632: mov eax, 0x3; 0x46563d: ret
      }
      let fail: any = false;
      // 0x465528..0x465534: push 0xff; lea eax, [ebp-0x114]; push eax; call sub_472c62 (gethostname)
      eax = Ordinal_WSOCK32_57(var_114, 0xff);
      if ((eax | 0) === -1) {                             // 0x465539..0x46553c: cmp eax, -1; je 0x46563e
        fail = true;
      } else {
        // 0x465542..0x465549: lea eax, [ebp-0x114]; push eax; call sub_472c68 (gethostbyname)
        eax = Ordinal_WSOCK32_52(var_114);
        var_118 = eax;                                    // 0x465550: mov [ebp-0x118], eax
        if (eax === 0) fail = true;                       // 0x46554e/0x465556: test eax, eax; je 0x46563e
      }
      if (!fail) {
        this.field_0x14.field_0x0 = 2;                     // 0x46555c: mov word [edi+0x14], 0x2 (sin_family)
        // 0x465562..0x465570: movsx ecx, word [eax+0xa] (h_length); push ecx; mov ecx, [eax+0xc]; push dword [ecx]
        // (h_addr_list[0]); lea ecx, [edi+0x18]; push ecx; call sub_469380 (memcpy)
        // UNVERIFIED: HOSTENT is a host object (no W32_HOSTENT layout). Destination is a struct field, source a host
        // byte buffer: deserialized by the sub_469380 struct<->bytes rule (_conventions.md §12b).
        memmove(fieldPtr(this.field_0x14, 0x4), var_118.field_0xc[0], i16(var_118.field_0xa));
        // 0x465575..0x465586: push 4; ecx = [[ebp-0x118]+0xc]; push dword [ecx]; lea ecx, [ebp-0x14]; push ecx;
        // call sub_469380 (memcpy)
        memmove(var_14, var_118.field_0xc[0], 4);
        let esi: any = 0;                                      // 0x46558b: xor esi, esi
        // 0x46558d..0x46559c: [ebp-0x10] = &this+0x16; [ebp-0xc] = &this+0x14; [ebp-0x8] = [ebp-0x4] (&this+0x4)
        let ebx: any = 0x2a08;                                 // 0x46559f: mov ebx, 0x2a08
        // 0x4655a4: add esp, 0x18 (cleanup of the two memcpy calls)
        do {
          // 0x4655a7..0x4655b0: push ebx; call sub_472c6e (htons); mov ecx, [ebp-0x10]; mov word [ecx], ax
          this.field_0x14.field_0x2 = Ordinal_WSOCK32_9(ebx) & 0xffff;
          // 0x4655b3..0x4655bd: push 0x10; push [ebp-0xc] (&this+0x14); ecx = [ebp-0x8]; push [ecx]; call sub_472c74 (bind)
          eax = Ordinal_WSOCK32_2(this.field_0x4, this.field_0x14, 0x10);
          if (eax === 0) {                                // 0x4655c2..0x4655c4: test eax, eax; jne 0x4655cb
            esi = 1;                                      // 0x4655c6: mov esi, 0x1
          }
          ebx = (ebx & 0xffff0000) | ((ebx + 1) & 0xffff); // 0x4655cb: inc bx
          if ((esi & 0xffff) !== 0) break;                // 0x4655cd..0x4655d0: test si, si; jne 0x4655d9
        } while ((ebx & 0xffff) < 0x2a09);                // 0x4655d2..0x4655d7: cmp bx, 0x2a09; jb 0x4655a7 (unsigned)
        if ((esi & 0xffff) === 0) {                       // 0x4655d9..0x4655dc: test si, si; je 0x46563e
          fail = true;
        } else {
          // 0x4655de..0x4655e1: push dword [edi+0x16]; call sub_472c98 (ntohs). The dword covers the port word and the
          // low half of the address; ntohs reads only the low 16 bits, so the port word is passed (decision X1).
          eax = Ordinal_WSOCK32_15(this.field_0x14.field_0x2);
          if ((eax & 0xffff) > 0x2a08) {                  // 0x4655e6..0x4655ea: cmp ax, 0x2a08; jbe 0x465607 (unsigned)
            // 0x4655ec..0x4655f9: push dword [edi+0x16]; call sub_472c98 (ntohs); and eax, 0xffff; push eax
            eax = Ordinal_WSOCK32_15(this.field_0x14.field_0x2) & 0xffff;
            // 0x4655fa..0x4655ff: push 0x49173c ("Default port is not selected!"); call sub_437280; add esp, 8
            appendErrorLog(0x49173c, eax);
          }
          return 0;                                       // 0x465607: xor eax, eax; 0x46560f: ret
        }
      }
      // ---- 0x46563e
      Ordinal_WSOCK32_3(this.field_0x4);                   // 0x46563e..0x465641: push dword [edi+0x4]; call sub_472c80 (closesocket)
      Ordinal_WSOCK32_116();                              // 0x465646: call sub_472c38 (WSACleanup)
      return 3;                                           // 0x46564b: mov eax, 0x3; 0x465656: ret
    }

    // Port of sub_465657 — PseudoC-result/sub_465657.c; (no ghidra file); disasm 0x465657
    // vt+0x10. __thiscall (ecx = this), plain ret. Returns 1 if the mutex handle +0xc is nonzero, else 0.
    /** Returns 1 if the mutex handle exists (comm initialised). */
    isOpen(): any {
      // 0x46565e..0x465667: mov eax, [ebp-4]; cmp dword [eax+0xc], 1; sbb eax, eax; inc eax
      const eax = (ult(this.field_0xc, 1) ? -1 : 0) + 1;
      return eax;                                         // 0x46566b: ret
    }

    // Port of sub_465670 — PseudoC-result/sub_465670.c; (no ghidra file); disasm 0x465670
    // vt+0x14. __thiscall (ecx = this, @0x46567a), 2 stack slots (ret 8): s0 = host name (char*, 0 = local host),
    // s1 = port. Copies the host name to +0x34, builds the server SOCKADDR_IN +0x24 (inet_addr of +0x34, or the local
    // host's first address), queues a CPacketAck built by sub_45a000/sub_45a133 through this->vt[0x28], makes the
    // socket non-blocking (sub_433af0) and starts the thread sub_4654a1 (sub_46cc10).
    // Returns 0 on success, 1 (gethostname), 2 (gethostbyname), 3 (inet_addr), 5 (ioctlsocket), 6 (thread start).
    /** Resolve server address, queue hello packet, start the network thread. */
    start(hostName: any, port: any): any {
      let var_4: any = 0;                                      // [ebp-0x4]: CPacketAck*
      const var_104 = new Uint8Array(0x100);              // [ebp-0x104..ebp-0x5]: host name buffer (§12c)
      if (hostName !== 0) {                                     // 0x46567c..0x465680: cmp dword [ebp+0x8], 0x0; je 0x465691
        // 0x465682..0x46568e: push dword [ebp+0x8]; lea eax, [ebx+0x34]; push eax; call sub_469210 (strcpy); add esp, 8
        // UNVERIFIED: original can overflow field_0x34 (char[0x100]) here (decision X8).
        strcpy(this.field_0x34, hostName);
      }
      this.field_0x8 = port | 0;                             // 0x465691..0x465694: mov eax, [ebp+0xc]; mov [ebx+0x8], eax
      // 0x465697..0x46569f: push 0x10; push 0x0; lea eax, [ebx+0x24]; push eax; call sub_46b37c (memset)
      memset(this.field_0x24, 0, 0x10);
      this.field_0x24.field_0x0 = 2;                       // 0x4656a4: mov word [ebx+0x24], 0x2 (sin_family)
      // 0x4656aa..0x4656b2: push dword [ebx+0x8]; call sub_472c6e (htons); mov word [ebx+0x26], ax
      this.field_0x24.field_0x2 = Ordinal_WSOCK32_9(this.field_0x8) & 0xffff;
      // 0x4656b6: add esp, 0xc
      let eax: any;
      if (hostName !== 0) {                                     // 0x4656b9..0x4656bd: cmp dword [ebp+0x8], 0x0; je 0x46573a
        // 0x4656bf..0x4656c8: lea eax, [ebx+0x34]; push eax; call sub_472c50 (inet_addr); mov [ebx+0x28], eax
        this.field_0x24.field_0x4 = Ordinal_WSOCK32_10(this.field_0x34) >>> 0;
      } else {
        // ---- 0x46573a
        // 0x46573a..0x465746: push 0xff; lea eax, [ebp-0x104]; push eax; call sub_472c62 (gethostname)
        eax = Ordinal_WSOCK32_57(var_104, 0xff);
        if ((eax | 0) === -1) {                           // 0x46574b..0x46574e: cmp eax, -1; je 0x4657b3
          return 1;                                       // 0x4657b3: mov eax, 0x1; 0x4657bc: ret 0x8
        }
        // 0x465750..0x465757: lea eax, [ebp-0x104]; push eax; call sub_472c68 (gethostbyname)
        eax = Ordinal_WSOCK32_52(var_104);
        if (eax === 0) {                                  // 0x46575c..0x46575e: test eax, eax; je 0x4657bf
          return 2;                                       // 0x4657bf: mov eax, 0x2; 0x4657c8: ret 0x8
        }
        // 0x465760..0x46576e: movsx ecx, word [eax+0xa] (h_length); push ecx; mov eax, [eax+0xc]; push dword [eax]
        // (h_addr_list[0]); lea eax, [ebx+0x28]; push eax; call sub_469380 (memcpy); add esp, 0xc
        // UNVERIFIED: HOSTENT is a host object (no W32_HOSTENT layout). Destination is a struct field, source a host
        // byte buffer: deserialized by the sub_469380 struct<->bytes rule (_conventions.md §12b).
        memmove(fieldPtr(this.field_0x24, 0x4), eax.field_0xc[0], i16(eax.field_0xa));
        // 0x465776: jmp 0x4656cb
      }
      // ---- 0x4656cb
      // 0x4656cb..0x4656d3: mov eax, 0xffffffff; cmp dword [ebx+0x28], eax; je 0x46577b
      if ((this.field_0x24.field_0x4 | 0) === -1) {
        return 3;                                         // 0x46577b: mov eax, 0x3; 0x465784: ret 0x8
      }
      // 0x4656d9..0x4656e3: push 0x134; call sub_46a378 (operator new); add esp, 4
      eax = crtOperatorNew(0x134);
      zeroInit(eax, 'CPacketAck');                        // decision X2: new memory is zero-filled (ctor sub_45a000)
      var_4 = eax;                                        // 0x4656e8: mov [ebp-0x4], eax
      if (eax !== 0) {                                    // 0x4656e6/0x4656eb: test eax, eax; je 0x4656f7
        var_4 = eax.initPacketAck();                          // 0x4656ed..0x4656f4: mov ecx, eax; call sub_45a000; mov [ebp-0x4], eax
      }
      var_4.buildJoinRequest();                                  // 0x4656f7..0x4656fa: mov ecx, [ebp-0x4]; call sub_45a133
      // 0x4656ff..0x465706: push dword [ebp-0x4]; mov ecx, ebx; mov eax, [ebx]; call [eax+0x28]
      this.sendPacket(var_4);
      // 0x465709..0x465711: push dword [ebx+0x4]; call sub_433af0; add esp, 4
      eax = setSocketNonBlocking(this.field_0x4);
      if ((eax | 0) === -1) {                             // 0x465714..0x465717: cmp eax, -1; je 0x465787
        return 5;                                         // 0x465787: mov eax, 0x5; 0x465790: ret 0x8
      }
      // 0x465719..0x465726: push ebx; push 0x0; push 0x4654a1 (thread proc VA); call sub_46cc10; add esp, 0xc
      eax = crtBeginThread(0x4654a1, 0, this);
      this.field_0x10 = eax | 0;                           // 0x465729: mov [ebx+0x10], eax
      if ((eax | 0) === -1) {                             // 0x46572c..0x46572f: cmp eax, -1; je 0x465793
        Ordinal_WSOCK32_3(this.field_0x4);                 // 0x465793..0x465796: push dword [ebx+0x4]; call sub_472c80 (closesocket)
        Ordinal_WSOCK32_116();                            // 0x46579b: call sub_472c38 (WSACleanup)
        this.field_0x4 = -1;                               // 0x4657a0: mov dword [ebx+0x4], 0xffffffff
        return 6;                                         // 0x4657a7: mov eax, 0x6; 0x4657b0: ret 0x8
      }
      return 0;                                           // 0x465731: xor eax, eax; 0x465737: ret 0x8
    }

    // Port of sub_4657d0 — PseudoC-result/sub_4657d0.c; (no ghidra file); disasm 0x4657d0
    // vt+0x1c. __thiscall (ecx = this, @0x4657d6), 1 stack slot (ret 4): s0 = CPacket** out-param (ref).
    // Under the mutex, pops the first item of queue +0x174; if it is a "5 " packet (sub_4651b0) the counter +0x13c is
    // decremented (when nonzero). *s0 = a new CPacket holding a copy of the item's payload; the item is deleted.
    // Returns 1 if an item was taken, else 0.
    /** Pop next queued game ("5 ") packet as a new CPacket; returns 1 if taken. */
    receiveGamePacket(outPacket: any): any {
      let eax: any = this.lock();                          // 0x4657d8..0x4657da: mov ecx, ebx; call sub_465a30 (lock)
      if (eax === 0) {                                    // 0x4657df..0x4657e1: test eax, eax; je 0x46587e
        return 0;                                         // 0x46587e: xor eax, eax; 0x465884: ret 0x4
      }
      // 0x4657e7..0x4657ef: push 4; lea ecx, [ebx+0x174]; call sub_41f3c2
      const esi = this.field_0x174.navigate(4);         // 0x4657f4: mov esi, eax
      if (esi === 0) {                                    // 0x4657f6..0x4657f8: test esi, esi; je 0x465887
        this.unlock();                                  // 0x465887..0x465889: mov ecx, ebx; call sub_465a13 (unlock)
        return 0;                                         // 0x46588e: xor eax, eax; 0x465894: ret 0x4
      }
      // 0x4657fe..0x465804: push esi; call sub_4651b0; add esp, 4
      eax = isTurnSequencePacket(esi);
      // 0x465807..0x465813: test ax, ax; je 0x46581b; cmp dword [ebx+0x13c], 0x0; je 0x46581b
      if ((eax & 0xffff) !== 0 && this.field_0x13c !== 0) {
        this.field_0x13c = (this.field_0x13c - 1) | 0;      // 0x465815: dec dword [ebx+0x13c]
      }
      // 0x46581b..0x465828: push 0x10c; call sub_46a378 (operator new); add esp, 4; mov edi, eax
      let edi: any = crtOperatorNew(0x10c);
      zeroInit(edi, 'CPacket');                           // decision X2: new memory is zero-filled (ctor sub_442b70)
      if (edi !== 0) {                                    // 0x46582a..0x46582c: test edi, edi; je 0x465837
        edi = edi.initPacket();                            // 0x46582e..0x465835: mov ecx, edi; call sub_442b70; mov edi, eax
      }
      outPacket.set(edi);                                        // 0x465837..0x46583a: mov ecx, [ebp+0x8]; mov [ecx], edi
      const len = esi.getPayloadLength();                        // 0x46583c..0x46583e: mov ecx, esi; call sub_405230; 0x465843: push eax
      const data = esi.getPayloadBuffer();                       // 0x465844: call sub_405250 (ecx = esi still); 0x465849: push eax
      // 0x46584a..0x46584f: mov edx, [ebp+0x8]; mov ecx, [edx]; call sub_443150
      outPacket.get().setPayloadBytes(data, len);
      this.field_0x174.removeCurrent();                        // 0x465854..0x46585a: lea ecx, [ebx+0x174]; call sub_41f670
      if (esi !== 0) {                                    // 0x46585f..0x465861: test esi, esi; je 0x46586b
        esi.vt0(1);                          // 0x465863..0x465869: push 1; mov ecx, esi; mov edx, [esi]; call [edx]
      }
      this.unlock();                                    // 0x46586b..0x46586d: mov ecx, ebx; call sub_465a13 (unlock)
      return 1;                                           // 0x465872: mov eax, 0x1; 0x46587b: ret 0x4
    }

    // Port of sub_465897 — PseudoC-result/sub_465897.c; (no ghidra file); disasm 0x465897
    // vt+0x20. __thiscall (ecx = this, @0x46589e), 1 stack slot (ret 4): s0 = CPacket** out-param (ref).
    // Same as sub_4657d0 for queue +0x184, without the "5 " counter. Returns 1 if an item was taken, else 0.
    /** Pop next queued control/message packet as a new CPacket; returns 1 if taken. */
    receiveMessagePacket(outPacket: any): any {
      let eax: any = this.lock();                          // 0x4658a0..0x4658a2: mov ecx, esi; call sub_465a30 (lock)
      if (eax === 0) {                                    // 0x4658a7..0x4658a9: test eax, eax; je 0x465923
        return 0;                                         // 0x465923: xor eax, eax; 0x46592b: ret 0x4
      }
      // 0x4658ab..0x4658b6: push 4; lea ecx, [esi+0x184]; mov [ebp-0x4], ecx; call sub_41f3c2
      const var_4 = this.field_0x184;
      const ebx = var_4.navigate(4);                   // 0x4658bb: mov ebx, eax
      if (ebx === 0) {                                    // 0x4658bd..0x4658bf: test ebx, ebx; je 0x46592e
        this.unlock();                                  // 0x46592e..0x465930: mov ecx, esi; call sub_465a13 (unlock)
        return 0;                                         // 0x465935: xor eax, eax; 0x46593d: ret 0x4
      }
      // 0x4658c1..0x4658ce: push 0x10c; call sub_46a378 (operator new); add esp, 4; mov edi, eax
      let edi: any = crtOperatorNew(0x10c);
      zeroInit(edi, 'CPacket');                           // decision X2: new memory is zero-filled (ctor sub_442b70)
      if (edi !== 0) {                                    // 0x4658d0..0x4658d2: test edi, edi; je 0x4658dd
        edi = edi.initPacket();                            // 0x4658d4..0x4658db: mov ecx, edi; call sub_442b70; mov edi, eax
      }
      outPacket.set(edi);                                        // 0x4658dd..0x4658e0: mov ecx, [ebp+0x8]; mov [ecx], edi
      const len = ebx.getPayloadLength();                        // 0x4658e2..0x4658e4: mov ecx, ebx; call sub_405230; 0x4658e9: push eax
      const data = ebx.getPayloadBuffer();                       // 0x4658ea: call sub_405250 (ecx = ebx still); 0x4658ef: push eax
      // 0x4658f0..0x4658f5: mov edx, [ebp+0x8]; mov ecx, [edx]; call sub_443150
      outPacket.get().setPayloadBytes(data, len);
      var_4.removeCurrent();                                  // 0x4658fa..0x4658fd: mov ecx, [ebp-0x4]; call sub_41f670
      if (ebx !== 0) {                                    // 0x465902..0x465904: test ebx, ebx; je 0x46590e
        ebx.vt0(1);                          // 0x465906..0x46590c: push 1; mov ecx, ebx; mov edx, [ebx]; call [edx]
      }
      this.unlock();                                    // 0x46590e..0x465910: mov ecx, esi; call sub_465a13 (unlock)
      return 1;                                           // 0x465915: mov eax, 0x1; 0x465920: ret 0x4
    }

    // Port of sub_465b81 — PseudoC-result/sub_465b81.c; (no ghidra file); disasm 0x465b81
    // vt+0x18 (thread loop, called from sub_4654a1). __thiscall (ecx = this, @0x465b8a), plain ret.
    // Sets the run flag +0x1a8 and loops while it is nonzero: under the mutex, sends a keep-alive CPacketAck every
    // 1000 ms when +0x1ac is set (time in +0x1b0, reported through vt+0x50), receives all pending datagrams
    // (sub_465940 → sub_465ff0), dispatches queue items from sub_466172 (sub_465a60 / sub_465b00 / sub_465b35), sends
    // the items of sub_4661c3 (dropping each sent one with sub_4661e0) and of sub_466221; then Sleep(10).
    // [ebp-0x10] = &+0x1ac, edi = &+0x1b0, [ebp-0xc] = &+0x1a4, [ebp-0x8] = &+0x138, [ebp-0x4] = &+0x1a8 are written as
    // direct field accesses.
    /** Network thread loop: keep-alives, receive, dispatch, send and resend packets. */
    runThreadLoop(): any {
      const var_14 = localRef(0);                         // [ebp-0x14]: packet pointer (out-param of sub_465940, then plain local)
      let eax: any = 1;                                        // 0x465b8c: mov eax, 0x1
      this.field_0x1a8 = eax;                              // 0x465b91: mov [ebx+0x1a8], eax
      if (eax === 0) {                                    // 0x465b97..0x465b99: test eax, eax; je 0x465cf2 (never taken)
        return;                                           // 0x465cf2..0x465cf8: ret
      }
      // 0x465b9f..0x465bc6: lea of +0x1ac/+0x1b0/+0x1a4/+0x138/+0x1a8 into [ebp-0x10]/edi/[ebp-0xc]/[ebp-0x8]/[ebp-0x4]
      do {
        // ---- 0x465bc9
        eax = this.lock();                            // 0x465bc9..0x465bcb: mov ecx, ebx; call sub_465a30 (lock)
        if (eax !== 0) {                                  // 0x465bd0..0x465bd2: test eax, eax; je 0x465cde
          // 0x465bd8..0x465bde: mov ecx, [ebp-0x10]; cmp dword [ecx], 0x0; je 0x465c4d
          if (this.field_0x1ac !== 0) {
            eax = readTickCount();                           // 0x465be0: call sub_408b87
            // 0x465be5..0x465bf3: mov ecx, [ebx+0x1b0]; add ecx, 0x3e8; cmp eax, ecx; jle 0x465c4d (signed)
            if ((eax | 0) > ((this.field_0x1b0 + 0x3e8) | 0)) {
              // 0x465bf5..0x465c02: push 0x134; call sub_46a378 (operator new); add esp, 4; mov esi, eax
              let esi: any = crtOperatorNew(0x134);
              zeroInit(esi, 'CPacketAck');                // decision X2: new memory is zero-filled (ctor sub_45a000)
              if (esi !== 0) {                            // 0x465c04..0x465c06: test esi, esi; je 0x465c11
                esi = esi.initPacketAck();                    // 0x465c08..0x465c0f: mov ecx, esi; call sub_45a000; mov esi, eax
              }
              if (esi !== 0) {                            // 0x465c11..0x465c13: test esi, esi; je 0x465c4d
                eax = readTickCount();                       // 0x465c15: call sub_408b87
                this.field_0x1b0 = eax | 0;                // 0x465c1a: mov [edi], eax
                // 0x465c1c..0x465c27: push eax; xor ecx, ecx; mov edx, [ebp-0xc]; mov cl, byte [edx]; push ecx;
                // mov ecx, esi; call sub_442dd3
                esi.buildPingRequest(this.field_0x1a4 & 0xff, eax);
                // 0x465c2c..0x465c37: mov ecx, [ebp-0x8]; push dword [ecx]; push 0x0; push 0x0; mov ecx, esi; call sub_45a8e4
                esi.setHeader(0, 0, this.field_0x138);
                this.transmitToServer(esi);                     // 0x465c3c..0x465c3f: push esi; mov ecx, ebx; call sub_465d46
                // 0x465c44..0x465c4a: push dword [edi]; mov ecx, ebx; mov edx, [ebx]; call [edx+0x50]
                this.recordPingSent(this.field_0x1b0);
              }
            }
          }
          // ---- 0x465c4d: receive every pending datagram
          // 0x465c4d..0x465c53: lea ecx, [ebp-0x14]; push ecx; mov ecx, ebx; call sub_465940
          eax = this.receiveDatagram(var_14);
          if (eax !== 0) {                                // 0x465c58..0x465c5a: test eax, eax; je 0x465c75
            do {
              this.acceptIncomingPacket(var_14.get());              // 0x465c5c..0x465c61: push [ebp-0x14]; mov ecx, ebx; call sub_465ff0
              eax = this.receiveDatagram(var_14);              // 0x465c66..0x465c6c: lea ecx, [ebp-0x14]; push ecx; mov ecx, ebx; call sub_465940
            } while (eax !== 0);                          // 0x465c71..0x465c73: test eax, eax; jne 0x465c5c
          }
          // ---- 0x465c75: dispatch the queued messages
          eax = this.popInOrderPacket();                          // 0x465c75..0x465c77: mov ecx, ebx; call sub_466172
          var_14.set(eax);                                // 0x465c7c: mov [ebp-0x14], eax
          if (eax !== 0) {                                // 0x465c7f..0x465c81: test eax, eax; jne 0x465cf9
            do {
              // ---- 0x465cf9
              eax = var_14.get().isAckControlMessage();             // 0x465cf9..0x465cfc: mov ecx, [ebp-0x14]; call sub_45a110
              if (eax !== 0) {                            // 0x465d01..0x465d03: test eax, eax; je 0x465d11
                this.applyControlPacket(var_14.get());            // 0x465d05..0x465d0a: push [ebp-0x14]; mov ecx, ebx; call sub_465a60
                // 0x465d0f: jmp 0x465d33
              } else {
                eax = var_14.get().isTextControlMessage();           // 0x465d11..0x465d14: mov ecx, [ebp-0x14]; call sub_443197
                if (eax !== 0) {                          // 0x465d19..0x465d1b: test eax, eax; je 0x465d29
                  this.enqueueMessagePacket(var_14.get());          // 0x465d1d..0x465d22: push [ebp-0x14]; mov ecx, ebx; call sub_465b00
                  // 0x465d27: jmp 0x465d33
                } else {
                  this.enqueueGamePacket(var_14.get());          // 0x465d29..0x465d2e: push [ebp-0x14]; mov ecx, ebx; call sub_465b35
                }
              }
              // ---- 0x465d33
              eax = this.popInOrderPacket();                      // 0x465d33..0x465d35: mov ecx, ebx; call sub_466172
              var_14.set(eax);                            // 0x465d3a: mov [ebp-0x14], eax
            } while (eax !== 0);                          // 0x465d3d..0x465d3f: test eax, eax; jne 0x465cf9
            // 0x465d41: jmp 0x465c83
          }
          // ---- 0x465c83: send the items of sub_4661c3, dropping each one sent
          eax = this.peekOutgoingPacket();                          // 0x465c83..0x465c85: mov ecx, ebx; call sub_4661c3
          var_14.set(eax);                                // 0x465c8a: mov [ebp-0x14], eax
          if (eax !== 0) {                                // 0x465c8d..0x465c8f: test eax, eax; je 0x465cc9
            for (;;) {
              // ---- 0x465c91
              eax = this.transmitToServer(var_14.get());        // 0x465c91..0x465c96: push [ebp-0x14]; mov ecx, ebx; call sub_465d46
              if (eax === 0) break;                       // 0x465c9b..0x465c9d: test eax, eax; je 0x465cc9
              this.moveSentToAwaitingAck();                            // 0x465c9f..0x465ca1: mov ecx, ebx; call sub_4661e0
              eax = this.peekOutgoingPacket();                      // 0x465ca6..0x465ca8: mov ecx, ebx; call sub_4661c3
              var_14.set(eax);                            // 0x465cad: mov [ebp-0x14], eax
              if (eax === 0) break;                       // 0x465cb0..0x465cb2: test eax, eax; je 0x465cc9
              // 0x465cb4: jmp 0x465c91
            }
          }
          // ---- 0x465cc9: send the items of sub_466221
          for (;;) {
            eax = this.findPacketToResend();                        // 0x465cc9..0x465ccb: mov ecx, ebx; call sub_466221
            var_14.set(eax);                              // 0x465cd0: mov [ebp-0x14], eax
            if (eax === 0) break;                         // 0x465cd3..0x465cd5: test eax, eax; jne 0x465cb6
            // ---- 0x465cb6
            eax = this.transmitToServer(eax);                   // 0x465cb6..0x465cb9: push eax; mov ecx, ebx; call sub_465d46
            if (eax === 0) break;                         // 0x465cbe..0x465cc0: test eax, eax; je 0x465cd7
            // 0x465cc2..0x465cc4: mov ecx, ebx; call sub_466288 (empty body; ecx is not one of its _abi.json params)
            doNothing();
          }
          // ---- 0x465cd7
          this.unlock();                                // 0x465cd7..0x465cd9: mov ecx, ebx; call sub_465a13 (unlock)
        }
        // ---- 0x465cde
        Sleep(0xa);                                       // 0x465cde..0x465ce0: push 0xa; call [0x401f14] (Sleep)
      } while (this.field_0x1a8 !== 0);                    // 0x465ce6..0x465cec: mov ecx, [ebp-0x4]; cmp dword [ecx], 0x0; jne 0x465bc9
      // 0x465cf2..0x465cf8: ret
      // UNVERIFIED: eax at return is the register value left by the Sleep import (VOID API); the only caller,
      // sub_4654a1 @0x4654a9, ignores it, so nothing is returned here.
      return;
    }

    // Port of sub_465e00 — PseudoC-result/sub_465e00.c; ghidra fcn.00465e00.c; disasm 0x465e00
    // Stop. __thiscall (ecx = this, @0x465e04), plain ret. If the run flag +0x1a8 is set, clears it and waits up to
    // 5000 ms for the thread handle +0x10; on WAIT_FAILED logs "CCUDPGameServerComm::Stop wait failed" with
    // GetLastError() (sub_437280).
    /** Clear run flag and wait up to 5 s for the network thread. */
    stop(): any {
      if (this.field_0x1a8 !== 0) {                        // 0x465e06..0x465e0d: cmp dword [ebx+0x1a8], 0x0; je 0x465e40
        this.field_0x1a8 = 0;                              // 0x465e0f: mov dword [ebx+0x1a8], 0x0
        // 0x465e19..0x465e21: push 0x1388; push dword [ebx+0x10]; call [0x401ed4] (WaitForSingleObject)
        const eax = WaitForSingleObject(this.field_0x10, 0x1388);
        if ((eax | 0) === -1) {                           // 0x465e27..0x465e2a: cmp eax, -1; jne 0x465e40
          const err = GetLastError();                     // 0x465e2c: call [0x401ed8] (GetLastError); 0x465e32: push eax
          // 0x465e33..0x465e3d: push 0x49175a ("CCUDPGameServerComm::Stop wait failed"); call sub_437280; add esp, 8
          appendErrorLog(0x49175a, err);
        }
      }
      return;                                             // 0x465e40..0x465e42: ret
      // eax not set: original returns caller's stale eax (_abi.json returns "none"; on the flag-set path eax is the last
      // WaitForSingleObject / sub_437280 result, which no caller reads)
    }

    // Port of sub_465e43 — PseudoC-result/sub_465e43.c; (no ghidra file); disasm 0x465e43
    // vt+0x28. __thiscall (ecx = this, @0x465e4a), 1 stack slot (ret 4): s0 = source packet. Under the mutex, builds a
    // CPacketAck copy of s0 (sub_45a9d0) stamped with sequence +0x134 (then incremented modulo 0xffffffff), id 0 and
    // ack +0x138, and appends it to queue +0x164 (mode 8). Returns 1, or 0 if the mutex was not acquired.
    /** Wrap packet in a sequenced CPacketAck and queue it for sending. */
    sendPacket(packet: any): any {
      const eax = this.lock();                        // 0x465e4c..0x465e4e: mov ecx, esi; call sub_465a30 (lock)
      if (eax === 0) {                                    // 0x465e53..0x465e55: test eax, eax; je 0x465ecc
        return 0;                                         // 0x465ecc: xor eax, eax; 0x465ed4: ret 0x4
      }
      // 0x465e57..0x465e64: push 0x134; call sub_46a378 (operator new); add esp, 4; mov edi, eax
      let edi: any = crtOperatorNew(0x134);
      zeroInit(edi, 'CPacketAck');                        // decision X2: new memory is zero-filled (ctor sub_45a000)
      if (edi !== 0) {                                    // 0x465e66..0x465e68: test edi, edi; je 0x465e73
        edi = edi.initPacketAck();                            // 0x465e6a..0x465e71: mov ecx, edi; call sub_45a000; mov edi, eax
      }
      edi.assignPayloadFrom(packet);                                // 0x465e73..0x465e78: push dword [ebp+0x8]; mov ecx, edi; call sub_45a9d0
      // 0x465e7d..0x465e92: push dword [esi+0x138]; push 0x0; lea ecx, [esi+0x134]; push dword [ecx]; mov [ebp-0x4], ecx;
      // mov ecx, edi; call sub_45a8e4
      edi.setHeader(this.field_0x134, 0, this.field_0x138);
      this.field_0x134 = (this.field_0x134 + 1) | 0;        // 0x465e97..0x465e9a: mov ecx, [ebp-0x4]; inc dword [ecx]
      // 0x465e9c..0x465ea7: mov ebx, 0xffffffff; mov eax, [ecx]; xor edx, edx; div ebx; mov [ecx], edx (unsigned remainder)
      this.field_0x134 = ((this.field_0x134 >>> 0) % 0xffffffff) | 0;
      // 0x465ea9..0x465eb2: push edi; push 0x8; lea ecx, [esi+0x164]; call sub_41f3e0
      this.field_0x164.insertItem(8, edi);
      this.unlock();                                    // 0x465eb7..0x465eb9: mov ecx, esi; call sub_465a13 (unlock)
      return 1;                                           // 0x465ebe: mov eax, 0x1; 0x465ec9: ret 0x4
    }

    // Port of sub_465ed7 — PseudoC-result/sub_465ed7.c; ghidra fcn.00465ed7.c; disasm 0x465ed7
    // vtable 0x491780 slot +0x2c; __thiscall (ecx = this), 2 stack slots (ret 8): s0 = index (int16, low word read),
    // s1 = value (dword). Stores s1 into the +0x144 int32[3] array when index < 3 (signed 16-bit compare).
    // _abi.json returns ax-only.
    /** Store resend timeout for retry index (0..2). */
    setRetryTimeout(index: any, ms: any): any {
      const ax = (index << 16) >> 16;                        // 0x465ede: mov ax, word [ebp+0x8]
      if (ax >= 3) {                                      // 0x465ee2..0x465ee6: cmp ax, 0x3; jge 0x465ef8 (signed)
        // ax-only: ax = word s0; the upper 16 bits of eax are the caller's stale eax.
        return ax;                                        // 0x465ef8..0x465efb: ret 0x8
      }
      const edx = ax;                                     // 0x465eeb: movsx edx, ax
      // UNVERIFIED: a negative index (ax < 0) makes the original write before +0x144 (into +0x140 and lower fields);
      // ported literally as an out-of-range Int32Array index (§7b).
      this.field_0x144[edx] = ms;                       // 0x465eee..0x465ef1: mov eax, [ebp-4]; mov [eax+4*edx+0x144], ecx
      // eax = this (0x465eee) at the return; the ax-only return value is the low word of the pointer.
      // UNVERIFIED: the low 16 bits of a pointer cannot be represented; the object itself is returned instead.
      return this;                                       // 0x465ef8..0x465efb: ret 0x8
    }

    // Port of sub_465f00 — PseudoC-result/sub_465f00.c; ghidra fcn.00465f00.c; disasm 0x465f00
    // vtable 0x491780 slot +0x30; __thiscall (ecx = this), 1 stack slot (ret 4): s0 = index (int16, low word read).
    // Returns +0x144[index] when index < 2 (signed 16-bit compare), else +0x14c (= +0x144[2]).
    /** Return resend timeout for retry index, clamped to entry 2. */
    getRetryTimeout(index: any): any {
      const ax = (index << 16) >> 16;                        // 0x465f07: mov ax, word [ebp+0x8]
      if (ax < 2) {                                       // 0x465f0b..0x465f0f: cmp ax, 0x2; jge 0x465f24 (signed)
        const ecx = ax;                                   // 0x465f11: movsx ecx, ax
        // UNVERIFIED: a negative index (ax < 0) makes the original read before +0x144; ported literally (§7b).
        return this.field_0x144[ecx];                    // 0x465f14..0x465f21: mov eax, [ebp-4]; mov eax, [eax+4*ecx+0x144]; ret 4
      }
      return this.field_0x144[2];                        // 0x465f24..0x465f30: mov eax, [ebp-4]; mov eax, [eax+0x14c]; ret 4
    }

    // Port of sub_465f33 — PseudoC-result/sub_465f33.c; ghidra fcn.00465f33.c; disasm 0x465f33
    // vtable 0x491780 slot +0x34; __thiscall (ecx = this), 1 stack slot (ret 4): s0 = value. Sets +0x140.
    /** Set keep-alive interval field +0x140 (default 1500 ms). */
    setKeepAliveInterval(ms: any): any {
      this.field_0x140 = ms | 0;                        // 0x465f3d..0x465f40: mov ecx, [ebp-4]; mov [ecx+0x140], eax
      return ms;                                         // 0x465f46..0x465f49: ret 4 (eax = s0)
    }

    // Port of sub_465f50 — PseudoC-result/sub_465f50.c; ghidra fcn.00465f50.c; disasm 0x465f50
    // vtable 0x491780 slot +0x3c; __thiscall (ecx = this), 1 stack slot (ret 4): s0 = value. Sets +0x150.
    /** Set in-flight packet window +0x150 (default 2). */
    setSendWindow(count: any): any {
      this.field_0x150 = count | 0;                        // 0x465f5a..0x465f5d: mov ecx, [ebp-4]; mov [ecx+0x150], eax
      return count;                                         // 0x465f63..0x465f66: ret 4 (eax = s0)
    }

    // Port of sub_465f70 — PseudoC-result/sub_465f70.c; ghidra fcn.00465f70.c; disasm 0x465f70
    // vtable 0x491780 slot +0x40; __thiscall (ecx = this), plain ret. Returns +0x150.
    /** Return in-flight packet window +0x150. */
    getSendWindow(): any {
      return this.field_0x150;                           // 0x465f77..0x465f83: mov eax, [ebp-4]; mov eax, [eax+0x150]; ret
    }

    // Port of sub_465f84 — PseudoC-result/sub_465f84.c; ghidra fcn.00465f84.c; disasm 0x465f84
    // vtable 0x491780 slot +0x04; __thiscall (ecx = this), plain ret. Under the mutex (sub_465a30 / sub_465a13)
    // returns word +0x1a6 zero-extended (esi = 2 before `mov si, word`), else 2.
    /** Returns max-player word +0x1a6 read under the mutex, 2 if lock fails. */
    getMaxPlayers(): any {
      let esi: any = 2;                                        // 0x465f8b: mov esi, 0x2
      const eax = this.lock();                        // 0x465f90..0x465f92: mov ecx, ebx; call sub_465a30
      if (eax !== 0) {                                    // 0x465f97..0x465f99: test eax, eax; je 0x465fa9
        esi = (esi & 0xffff0000) | (this.field_0x1a6 & 0xffff); // 0x465f9b: mov si, word [ebx+0x1a6]
        this.unlock();                                  // 0x465fa2..0x465fa4: mov ecx, ebx; call sub_465a13
      }
      return esi;                                         // 0x465fa9..0x465fae: mov eax, esi; ret
    }

    // Port of sub_465fb0 — PseudoC-result/sub_465fb0.c; ghidra fcn.00465fb0.c; disasm 0x465fb0
    // vtable 0x491780 slot +0x38; __thiscall (ecx = this), 1 stack slot (ret 4): s0 = value (int16, low word read).
    // Under the mutex stores word +0x1a6. eax at return = sub_465a30's 0, or sub_465a13's result.
    /** Store max-player word +0x1a6 under the mutex. */
    setMaxPlayers(count: any): any {
      let eax: any = this.lock();                          // 0x465fb6..0x465fb8: mov ecx, ebx; call sub_465a30
      if (eax !== 0) {                                    // 0x465fbd..0x465fbf: test eax, eax; je 0x465fd3
        this.field_0x1a6 = (count << 16) >> 16;               // 0x465fc1..0x465fc5: mov ax, word [ebp+8]; mov word [ebx+0x1a6], ax
        eax = this.unlock();                            // 0x465fcc..0x465fce: mov ecx, ebx; call sub_465a13
      }
      return eax;                                         // 0x465fd3..0x465fd5: ret 4
    }

    // Port of sub_465fd8 — PseudoC-result/sub_465fd8.c; ghidra fcn.00465fd8.c; disasm 0x465fd8
    // vtable 0x491780 slot +0x08; __thiscall (ecx = this), 1 stack slot (ret 4, never read). Tail-calls
    // this->vtable[0x58] (sub_466334, average of +0x1b4) and returns its eax.
    /** Returns average server round-trip time; player id ignored. */
    getPlayerPing(playerId: any): any {
      // s0 is not read (ret 0x4 @0x465fea).
      return this.getAverageRoundTrip();                   // 0x465fdf..0x465fe4: mov ecx, [ebp-4]; mov eax, [ecx]; call [eax+0x58]
    }

    // Port of sub_466306 — PseudoC-result/sub_466306.c; ghidra fcn.00466306.c; disasm 0x466306
    // vtable 0x491780 slot +0x48; __thiscall (ecx = this), plain ret. Under the mutex returns 1 when +0x13c != 0,
    // else 0 (also 0 when the mutex wait fails).
    /** Returns 1 under the mutex when queued "5 " game packet count is nonzero. */
    hasQueuedGamePackets(): any {
      let esi: any = 0;                                        // 0x46630d: xor esi, esi
      const eax = this.lock();                        // 0x46630f..0x466311: mov ecx, ebx; call sub_465a30
      if (eax !== 0) {                                    // 0x466316..0x466318: test eax, eax; je 0x46632e
        if (this.field_0x13c !== esi) {                    // 0x46631a..0x466320: cmp dword [ebx+0x13c], esi; je 0x466327
          esi = 1;                                        // 0x466322: mov esi, 0x1
        }
        this.unlock();                                  // 0x466327..0x466329: mov ecx, ebx; call sub_465a13
      }
      return esi;                                         // 0x46632e..0x466333: mov eax, esi; ret
    }

    // Port of sub_466334 — PseudoC-result/sub_466334.c; ghidra fcn.00466334.c; disasm 0x466334
    // vtable 0x491780 slot +0x58; __thiscall (ecx = this), plain ret. Returns the sum of the 10 int32 samples
    // +0x1b4..+0x1db divided by 10 (signed idiv).
    /** Average of the 10 round-trip time samples. */
    getAverageRoundTrip(): any {
      let ebx: any = 0;                                        // 0x46633c: xor ebx, ebx
      let ecx: any = 0;                                        // 0x46633e..0x466341: ecx = &this->field_0x1b4[0]
      const edx = 10;                                     // 0x466347..0x46634a: edx = this + 0x1dc (= &field_0x1b4[10])
      do {
        ebx = (ebx + this.field_0x1b4[ecx]) | 0;         // 0x466350: add ebx, [ecx]
        ecx = ecx + 1;                                    // 0x466352: add ecx, 0x4
      } while (edx > ecx);                                // 0x466355..0x466357: cmp edx, ecx; ja 0x466350 (unsigned)
      // 0x466359..0x466361: mov eax, ebx; mov ecx, 0xa; cdq; idiv ecx
      return (ebx / 10) | 0;                              // 0x466363..0x466367: ret
    }

    // Port of sub_466368 — PseudoC-result/sub_466368.c; ghidra fcn.00466368.c; disasm 0x466368
    // vtable 0x491780 slot +0x50; __thiscall (ecx = this), 1 stack slot (ret 4): s0 = timestamp. Stores s0 into
    // +0x1dc[+0x204] and advances the ring index +0x204 = (+0x204 + 1) % 10 (signed idiv). eax at return = the
    // idiv quotient.
    /** Store ping timestamp into the 10-entry ring and advance index. */
    recordPingSent(timestamp: any): any {
      let eax: any = timestamp;                                       // 0x46636f: mov eax, [ebp+0x8]
      // 0x466372: lea ecx, [esi+0x204]
      const edx = this.field_0x204;                        // 0x466378: mov edx, [ecx]
      this.field_0x1dc[edx] = eax;                         // 0x46637a: mov [esi+4*edx+0x1dc], eax
      this.field_0x204 = (this.field_0x204 + 1) | 0;        // 0x466381: inc dword [ecx]
      // 0x466383..0x46638b: mov ebx, 0xa; mov eax, [ecx]; cdq; idiv ebx
      eax = (this.field_0x204 / 10) | 0;
      this.field_0x204 = this.field_0x204 % 10;             // 0x46638d: mov [ecx], edx (signed remainder)
      return eax;                                         // 0x46638f..0x466392: ret 4
    }

    // Port of sub_466395 — PseudoC-result/sub_466395.c; ghidra fcn.00466395.c; disasm 0x466395
    // vtable 0x491780 slot +0x54; __thiscall (ecx = this), 1 stack slot (ret 4): s0 = timestamp echoed back.
    // Finds the +0x1dc slot equal to s0; stores now (sub_408b87) - stamp into the matching +0x1b4 slot and resets
    // the +0x1dc slot to -1000. eax at return = the stored difference, or the last +0x1dc value read when no slot matches.
    /** Match echoed ping timestamp, store round-trip time sample. */
    recordPingReply(timestamp: any): any {
      let ebx: any = 0;                                        // 0x4663a1..0x4663a7: lea ebx, [esi+0x1dc]; mov [ebp-4], ebx (index into +0x1dc)
      const ecx = 10;                                     // 0x4663aa..0x4663ad: ecx = [ebp-4] + 0x28 (= &field_0x1dc[10] = this+0x204)
      let eax: any;
      do {
        eax = this.field_0x1dc[ebx];                       // 0x4663b0: mov eax, [ebx]
        if ((eax | 0) === (timestamp | 0)) {                    // 0x4663b2..0x4663b4: cmp eax, edx; jne 0x4663ef
          const now = readTickCount();                       // 0x4663b6..0x4663bb: call sub_408b87; push eax
          // 0x4663bc..0x4663c9: mov eax, ebx; sub eax, [ebp-4]; mov ecx, 4; cdq; idiv ecx; mov edi, eax
          const edi = ebx;
          eax = (now - this.field_0x1dc[edi]) | 0;         // 0x4663cb..0x4663cc: pop eax; sub eax, [esi+4*edi+0x1dc]
          // 0x4663d3: lea ecx, [esi+4*edi]
          this.field_0x1b4[edi] = eax;                     // 0x4663d6: mov [ecx+0x1b4], eax
          this.field_0x1dc[edi] = -1000;                   // 0x4663dc: mov dword [ecx+0x1dc], 0xfffffc18
          return eax;                                     // 0x4663e6..0x4663ec: ret 4
        }
        ebx = ebx + 1;                                    // 0x4663ef: add ebx, 0x4
      } while (ecx > ebx);                                // 0x4663f2..0x4663f4: cmp ecx, ebx; ja 0x4663b0 (unsigned)
      return eax;                                         // 0x4663f6..0x4663fc: ret 4
    }

    // Port of sub_466400 — PseudoC-result/sub_466400.c; ghidra fcn.00466400.c; disasm 0x466400
    // Deleting dtor (vtable 0x491780 slot +0). __thiscall (ecx = this), 1 stack slot (ret 4): s0 = flags.
    /** Deleting destructor; frees memory when flags bit 0 set. */
    destroy(flags: any): any {
        this.destructCUDPGameServerComm();                                // 0x46640a..0x46640c: mov ecx, ebx; call sub_4652f1 (dtor)
        if ((flags & 0x1) !== 0) {                         // 0x466411..0x466415: test byte [ebp+0x8], 0x1; je 0x466420
          crtOperatorDelete(this);                              // 0x466417..0x46641d: push ebx; call sub_46af0c (operator delete); add esp, 0x4
        }
      return this;                                       // 0x466420: mov eax, ebx; 0x466424: ret 0x4
    }

    // Port of sub_466430 — PseudoC-result/sub_466430.c; ghidra fcn.00466430.c; disasm 0x466430
    // Vtable slot +0x44 (0x491780). Empty body. ecx and s0 not read (Q1: takes ecx). 1 stack slot (ret 4).
    /** Empty stub; argument ignored. */
    setServerOption(value: any): any {
      // 0x466430..0x466434: push ebp; mov ebp, esp; pop ebp; ret 0x4
      return; // eax not set: original returns caller's stale eax
    }

    // Port of sub_466440 — PseudoC-result/sub_466440.c; ghidra fcn.00466440.c; disasm 0x466440
    // Vtable slot +0x4c (0x491780). ecx not read (Q1: takes ecx). No stack slots (plain ret).
    /** Stub that always returns 1. */
    isServerConnected(): any {
      return 0x1;                                       // 0x466443: mov eax, 0x1; 0x466449: ret
    }

    // Port of sub_465940 — PseudoC-result/sub_465940.c; ghidra fcn.00465940.c; disasm 0x465940
    // __thiscall (ecx = this, saved at [ebp-0x128] @0x46594c), 1 stack slot (ret 4): s0 = CPacketAck** out-param (ref).
    // recvfrom() one datagram (up to 0x10a bytes); on success *s0 = a new CPacketAck (sub_45a050, constructed with the
    // sender SOCKADDR_IN by value) whose sequence/id/ack (sub_45a8e4) come from the 9-byte header (ntohl dword, byte,
    // ntohl dword) and whose payload (sub_443150) is the rest. Returns 1 when a packet was taken, else 0.
    /** recvfrom one datagram into a new CPacketAck (*outPacket); returns 1 if one was read, else 0. */
    receiveDatagram(outPacket: any): any {
      const var_8 = localRef(0x10);                       // 0x465955: mov dword [ebp-0x8], 0x10 (fromlen)
      const var_18 = zeroInit({}, 'SOCKADDR_IN');         // [ebp-0x18..ebp-0x9]: sender SOCKADDR_IN (decision X4)
      const var_124 = new Uint8Array(0x10a);              // [ebp-0x124..ebp-0x1b]: receive buffer (§12c)
      let var_4: any = 0;                                      // [ebp-0x4]: header byte (low byte of a dword slot)
      // 0x46595c..0x46597b: lea ecx, [ebp-0x8]; push ecx; lea ecx, [ebp-0x18]; push ecx; push 0x0; push 0x10a;
      // lea ecx, [ebp-0x124]; push ecx; ecx = [ebp-0x128]; push dword [ecx+0x4]; call sub_472c3e (recvfrom)
      const edi = Ordinal_WSOCK32_17(this.field_0x4, var_124, 0x10a, 0, var_18, var_8) | 0; // 0x465980: mov edi, eax
      if (edi <= 0) {                                     // 0x465982..0x465986: xor ecx, ecx; cmp edi, ecx; jle 0x4659b6 (signed)
        return 0;                                         // 0x4659b6: xor eax, eax; 0x4659be: ret 0x4
      }
      // 0x465988..0x465995: push 0x134; call sub_46a378 (operator new); add esp, 4; mov ebx, eax
      let ebx: any = crtOperatorNew(0x134);
      zeroInit(ebx, 'CPacketAck');                        // decision X2: new memory is zero-filled (ctor sub_45a050)
      if (ebx !== 0) {                                    // 0x465997..0x465999: test ebx, ebx; je 0x4659b0
        // 0x46599b..0x4659a9: push [ebp-0xc]; push [ebp-0x10]; push [ebp-0x14]; push [ebp-0x18]; mov ecx, ebx;
        // call sub_45a050 (ret 0x10). The 16-byte SOCKADDR_IN is passed by value as 4 dword slots: s0 = family word |
        // port word << 16, s1 = address, s2/s3 = the 8 sin_zero bytes.
        ebx = ebx.initPacketAckFromAddr(pack16(var_18.field_0x0, var_18.field_0x2), var_18.field_0x4 | 0,
          rd32(var_18.field_0x8, 0), rd32(var_18.field_0x8, 4));
        // 0x4659ae: mov ebx, eax
      }
      outPacket.set(ebx);                                       // 0x4659b0: mov [esi], ebx
      if (ebx === 0) {                                    // 0x4659b2..0x4659b4: test ebx, ebx; jne 0x4659c1
        return 0;                                         // 0x4659b6: xor eax, eax; 0x4659be: ret 0x4
      }
      // 0x4659c1..0x4659cc: push dword [ebp-0x124]; call sub_472c26 (ntohl); mov ebx, eax
      ebx = Ordinal_WSOCK32_14(rd32(var_124, 0));
      var_4 = var_124[4];                                 // 0x4659ce..0x4659d4: mov cl, byte [ebp-0x120]; mov byte [ebp-0x4], cl
      // 0x4659d7..0x4659dd: push dword [ebp-0x11f]; call sub_472c26 (ntohl)
      const eax = Ordinal_WSOCK32_14(rd32(var_124, 5));
      // 0x4659e2..0x4659e9: push eax; push dword [ebp-0x4]; push ebx; mov ecx, [esi]; call sub_45a8e4.
      // The [ebp-0x4] dword's upper three bytes are uninitialised; sub_45a8e4 reads only its low byte (0x45a8f2), so the
      // byte is passed (decision X1).
      outPacket.get().setHeader(ebx, var_4, eax);
      if (edi > 9) {                                      // 0x4659ee..0x4659f1: cmp edi, 0x9; jle 0x465a05 (signed)
        // 0x4659f3..0x465a00: lea ecx, [edi-0x9]; push ecx; lea ecx, [ebp-0x11b]; push ecx; mov ecx, [esi]; call sub_443150
        outPacket.get().setPayloadBytes(var_124.subarray(9), (edi - 9) | 0);
      }
      return 1;                                           // 0x465a05: mov eax, 0x1; 0x465a10: ret 0x4
    }

    // Port of sub_465a13 — PseudoC-result/sub_465a13.c; ghidra fcn.00465a13.c; disasm 0x465a13
    // Unlock. __thiscall (ecx = this), plain ret. ReleaseMutex(+0xc); returns its result.
    /** Releases the comm mutex (+0xc); returns ReleaseMutex's result. */
    unlock(): any {
      // 0x465a1a..0x465a20: mov eax, [ebp-4]; push dword [eax+0xc]; call [0x401ed0] (ReleaseMutex)
      const eax = ReleaseMutex(this.field_0xc);
      return eax;                                         // 0x465a29: ret
    }

    // Port of sub_465a30 — PseudoC-result/sub_465a30.c; ghidra fcn.00465a30.c; disasm 0x465a30
    // Lock. __thiscall (ecx = this), plain ret. Returns 1 if the mutex +0xc exists and WaitForSingleObject(+0xc, 2500)
    // returns WAIT_OBJECT_0 (0), else 0.
    /** Waits up to 2500 ms for the comm mutex (+0xc); returns 1 if acquired, else 0. */
    lock(): any {
      let eax: any = this.field_0xc;                          // 0x465a37..0x465a3a: mov eax, [ebp-4]; mov eax, [eax+0xc]
      if (eax !== 0) {                                    // 0x465a3d..0x465a3f: test eax, eax; je 0x465a5a
        // 0x465a41..0x465a47: push 0x9c4; push eax; call [0x401ed4] (WaitForSingleObject)
        eax = WaitForSingleObject(eax, 0x9c4);
        if (eax === 0) {                                  // 0x465a4d..0x465a4f: test eax, eax; jne 0x465a5a
          return 1;                                       // 0x465a51: mov eax, 0x1; 0x465a59: ret
        }
      }
      return 0;                                           // 0x465a5a: xor eax, eax; 0x465a5f: ret
    }

    // Port of sub_465a60 — PseudoC-result/sub_465a60.c; ghidra fcn.00465a60.c; disasm 0x465a60
    // __thiscall (ecx = this, saved at [ebp-0x8] @0x465a68), 1 stack slot (ret 4): s0 = received CPacketAck.
    // Control message: type 0xb (sub_45a6b5) stores the parsed id byte (sub_45a6e0) in +0x1a4; type 0xd queues a new
    // "-1 10" CPacket (sub_443020) on +0x184 (deleted if the insert fails); 0xe and others do nothing. s0 is always
    // deleted (vt[0](1)). Returns the last eax (tracked below; the only caller, sub_465b81 @0x465d0a, ignores it).
    /** Applies a control packet: type 0xb sets own id, 0xd queues a reply message; deletes it. */
    applyControlPacket(packet: any): any {
      let eax: any = packet.parseControlType();                          // 0x465a6e..0x465a70: mov ecx, esi; call sub_45a6b5
      // 0x465a75..0x465a84: cmp eax, 0xb; je 0x465a86; cmp eax, 0xd; je 0x465a9f; cmp eax, 0xe; je 0x465ae9; jmp 0x465ae9
      if (eax === 0xb) {
        const var_4 = localRef(0);                        // [ebp-0x4]: byte out-param (always written by sub_45a6e0)
        eax = parsePacketPlayerId(packet, var_4);                     // 0x465a86..0x465a8c: lea eax, [ebp-0x4]; push eax; mov ecx, esi; call sub_45a6e0
        eax = (eax & ~0xff) | (var_4.get() & 0xff);       // 0x465a91: mov al, byte [ebp-0x4]
        this.field_0x1a4 = ((eax & 0xff) << 24) >> 24;   // 0x465a94..0x465a97: mov ecx, [ebp-0x8]; mov byte [ecx+0x1a4], al
        // 0x465a9d: jmp 0x465ae9
      } else if (eax === 0xd) {
        // 0x465a9f..0x465aac: push 0x10c; call sub_46a378 (operator new); add esp, 4; mov ebx, eax
        eax = crtOperatorNew(0x10c);
        zeroInit(eax, 'CPacket');                         // decision X2: new memory is zero-filled (ctor sub_442b70)
        let ebx: any = eax;
        if (ebx !== 0) {                                  // 0x465aae..0x465ab0: test ebx, ebx; je 0x465abb
          eax = ebx.initPacket();                          // 0x465ab2..0x465ab4: mov ecx, ebx; call sub_442b70
          ebx = eax;                                      // 0x465ab9: mov ebx, eax
        }
        if (ebx !== 0) {                                  // 0x465abb..0x465abd: test ebx, ebx; je 0x465ae9
          eax = ebx.writeControlMessage10();                          // 0x465abf..0x465ac1: mov ecx, ebx; call sub_443020
          // 0x465ac6..0x465ad2: push ebx; push 0x8; mov ecx, [ebp-0x8]; add ecx, 0x184; call sub_41f3e0
          eax = this.field_0x184.insertItem(8, ebx);
          // 0x465ad7..0x465adf: cmp ax, 0x1; je 0x465ae9; test ebx, ebx; je 0x465ae9
          if ((eax & 0xffff) !== 1 && ebx !== 0) {
            eax = ebx.destroy(1);                // 0x465ae1..0x465ae7: push 1; mov ecx, ebx; mov edx, [ebx]; call [edx]
          }
        }
      }
      // ---- 0x465ae9
      if (packet !== 0) {                                    // 0x465ae9..0x465aeb: test esi, esi; je 0x465af5
        eax = packet.vt0(1);                    // 0x465aed..0x465af3: push 1; mov ecx, esi; mov eax, [esi]; call [eax]
      }
      return eax;                                         // 0x465af5..0x465afa: ret 0x4
    }

    // Port of sub_465b00 — PseudoC-result/sub_465b00.c; ghidra fcn.00465b00.c; disasm 0x465b00
    // __thiscall (ecx = this, saved at [ebp-0x4] @0x465b05), 1 stack slot (ret 4): s0 = packet. Appends s0 to queue
    // +0x184 (sub_41f3e0 mode 8); deletes it if the insert fails. Returns the last eax (the only caller ignores it).
    /** Appends a message packet to the message inbox (+0x184); deletes it if insert fails. */
    enqueueMessagePacket(packet: any): any {
      // 0x465b0b..0x465b17: push ebx; push 0x8; mov ecx, [ebp-0x4]; add ecx, 0x184; call sub_41f3e0
      let eax: any = this.field_0x184.insertItem(8, packet);
      // 0x465b1c..0x465b24: cmp ax, 0x1; je 0x465b2e; test ebx, ebx; je 0x465b2e
      if ((eax & 0xffff) !== 1 && packet !== 0) {
        eax = packet.vt0(1);                    // 0x465b26..0x465b2c: push 1; mov ecx, ebx; mov eax, [ebx]; call [eax]
      }
      return eax;                                         // 0x465b2e..0x465b32: ret 0x4
    }

    // Port of sub_465b35 — PseudoC-result/sub_465b35.c; ghidra fcn.00465b35.c; disasm 0x465b35
    // __thiscall (ecx = this, saved at [ebp-0x4] @0x465b3a), 1 stack slot (ret 4): s0 = packet. Counts "5 " packets
    // (sub_4651b0) in +0x13c, then appends s0 to queue +0x174 (mode 8); deletes it if the insert fails. Returns the last
    // eax (the only caller ignores it).
    /** Counts "5 " packets, appends to the game inbox (+0x174); deletes it if insert fails. */
    enqueueGamePacket(packet: any): any {
      let eax: any = isTurnSequencePacket(packet);                          // 0x465b40..0x465b46: push ebx; call sub_4651b0; add esp, 4
      if ((eax & 0xffff) !== 0) {                         // 0x465b49..0x465b4c: test ax, ax; je 0x465b57
        eax = this;                                      // 0x465b4e: mov eax, [ebp-0x4]
        eax.field_0x13c = (eax.field_0x13c + 1) | 0;      // 0x465b51: inc dword [eax+0x13c]
      }
      // 0x465b57..0x465b63: push ebx; push 0x8; mov ecx, [ebp-0x4]; add ecx, 0x174; call sub_41f3e0
      eax = this.field_0x174.insertItem(8, packet);
      // 0x465b68..0x465b70: cmp ax, 0x1; je 0x465b7a; test ebx, ebx; je 0x465b7a
      if ((eax & 0xffff) !== 1 && packet !== 0) {
        eax = packet.vt0(1);                    // 0x465b72..0x465b78: push 1; mov ecx, ebx; mov eax, [ebx]; call [eax]
      }
      return eax;                                         // 0x465b7a..0x465b7e: ret 0x4
    }

    // Port of sub_465d46 — PseudoC-result/sub_465d46.c; ghidra fcn.00465d46.c; disasm 0x465d46
    // __thiscall (ecx = this, saved at [ebp-0x110] @0x465d50), 1 stack slot (ret 4): s0 = CPacketAck to send.
    // Builds the datagram [htonl(seq) dword, id byte, htonl(ack) dword, payload] in a stack buffer and sendto()s it to
    // the server address +0x24. On success marks the packet as sent (sub_45a0d0) and returns 1, else 0.
    /** Serializes header+payload and sendto()s it to the server; marks sent, returns 1 on success. */
    transmitToServer(packet: any): any {
      const var_10c = new Uint8Array(0x10c);              // [ebp-0x10c..ebp-0x1]: send buffer (§12c)
      let eax: any = packet.getSequence();                          // 0x465d59..0x465d5b: mov ecx, ebx; call sub_45a8b5
      eax = Ordinal_WSOCK32_8(eax);                       // 0x465d60..0x465d61: push eax; call sub_472c2c (htonl)
      wr32(var_10c, 0, eax);                              // 0x465d66: mov [ebp-0x10c], eax
      eax = packet.getPlayerId();                              // 0x465d6c..0x465d6e: mov ecx, ebx; call sub_45a8a1
      var_10c[4] = eax & 0xff;                            // 0x465d73: mov byte [ebp-0x108], al
      eax = packet.getAckNumber();                              // 0x465d79..0x465d7b: mov ecx, ebx; call sub_45a8d0
      eax = Ordinal_WSOCK32_8(eax);                       // 0x465d80..0x465d81: push eax; call sub_472c2c (htonl)
      wr32(var_10c, 5, eax);                              // 0x465d86: mov [ebp-0x107], eax
      const len = packet.getPayloadLength();                        // 0x465d8c..0x465d8e: mov ecx, ebx; call sub_405230; 0x465d93: push eax
      const data = packet.getPayloadBuffer();                       // 0x465d94: call sub_405250 (ecx = ebx still); 0x465d99: push eax
      // 0x465d9a..0x465da1: lea eax, [ebp-0x103]; push eax; call sub_469380 (memcpy); 0x465da6: add esp, 0xc
      // UNVERIFIED: original can overflow the 0x103-byte tail of the stack buffer here when the payload length +0x108
      // exceeds 0x103 (decision X8; sub_443150 stores the length unclamped).
      memmove(var_10c.subarray(9), data, len);
      // 0x465da9..0x465db5: push 0x10; mov eax, [ebp-0x110]; add eax, 0x24; push eax; push 0x0
      // 0x465db7..0x465dc1: mov ecx, ebx; call sub_405230; add eax, 0x9; push eax
      const n = (packet.getPayloadLength() + 9) | 0;
      // 0x465dc2..0x465dd2: lea eax, [ebp-0x10c]; push eax; mov eax, [ebp-0x110]; push dword [eax+0x4]; call sub_472c44 (sendto)
      eax = Ordinal_WSOCK32_20(this.field_0x4, var_10c, n, 0, this.field_0x24, 0x10);
      if ((eax | 0) <= 0) {                               // 0x465dd7..0x465ddb: xor ecx, ecx; cmp eax, ecx; jg 0x465de6 (signed)
        return 0;                                         // 0x465ddd: mov eax, ecx; 0x465de3: ret 0x4
      }
      packet.stampSendTimes();                                    // 0x465de6..0x465de8: mov ecx, ebx; call sub_45a0d0
      return 1;                                           // 0x465ded: mov eax, 0x1; 0x465df6: ret 0x4
    }

    // Port of sub_465ff0 — PseudoC-result/sub_465ff0.c; ghidra fcn.00465ff0.c; disasm 0x465ff0
    // __thiscall (ecx = this), 1 stack slot (ret 4): s0 = received packet object. Called from sub_465b81 @0x465c61.
    // A type-0xc message (sub_443197 / sub_443fd0) is forwarded to this->vtable[0x54] (sub_466395) with its
    // second number. Otherwise the CPacketAck header (sub_45a908) is read, list +0x194 is trimmed (sub_466290),
    // and a packet with a new sequence number is inserted into list +0x154 in order; then the in-order counter
    // +0x138 is advanced over consecutive items. A duplicate / old packet is deleted (vtable +0x0, flag 1).
    /** Handles ping replies, trims acked sends, inserts new packets in sequence order and advances seq. */
    acceptIncomingPacket(packet: any): any {
      let eax: any = packet.isTextControlMessage();                           // 0x465ffb..0x465ffe: mov ecx, [ebp+8]; call sub_443197
      if (eax !== 0) {                                    // 0x466003..0x466005: test eax, eax; je 0x466037
        eax = packet.getControlMessageType();                             // 0x466007..0x46600a: mov ecx, [ebp+8]; call sub_443fd0
        if (eax === 0xc) {                                // 0x46600f..0x466012: cmp eax, 0xc; jne 0x466037
          const var_10 = localRef(0);                     // [ebp-0x10]
          const var_14 = localRef(0);                     // [ebp-0x14]
          // 0x466014..0x46601f: lea eax,[ebp-0x14]; push eax; lea eax,[ebp-0x10]; push eax; mov ecx,[ebp+8]; call sub_443814
          parsePingReplyMessage(packet, var_10, var_14);
          // 0x466024..0x46602b: push dword [ebp-0x14]; mov ecx, edi; mov eax, [edi]; call [eax+0x54]
          return this.recordPingReply(var_14.get());    // 0x46602e..0x466034: ret 4
        }
      }
      const var_20 = localRef(0);                         // [ebp-0x20]: dword (sequence)
      const var_1c = localRef(0);                         // [ebp-0x1c]: byte (id)
      const var_18 = localRef(0);                         // [ebp-0x18]: dword (ack)
      // 0x466037..0x466046: lea eax,[ebp-0x18]; push; lea eax,[ebp-0x1c]; push; lea eax,[ebp-0x20]; push;
      //                     mov ecx, [ebp+8]; call sub_45a908
      readPacketAckHeader(packet, var_20, var_1c, var_18);
      this.releaseAckedPackets(var_18.get());                      // 0x46604b..0x466050: push dword [ebp-0x18]; mov ecx, edi; call sub_466290
      // 0x466055..0x466063: push dword [edi+0x138]; push dword [ebp-0x20]; call sub_465160; add esp, 8
      eax = isSequenceAtOrBefore(var_20.get(), this.field_0x138);
      if ((eax & 0xffff) === 0) {                         // 0x466066..0x466069: test ax, ax; jne 0x46615a
        let ebx: any;
        let ecx: any = this.field_0x154;                        // 0x466071: lea ecx, [edi+0x154]
        const var_8 = ecx;                                // 0x466077: mov [ebp-0x8], ecx
        ebx = ecx.navigate(4);                         // 0x46606f..0x46607f: push 4; call sub_41f3c2; mov ebx, eax
        eax = ebx;
        if (ebx !== 0) {                                  // 0x466081..0x466083: test ebx, ebx; je 0x4660c7
          // 0x466085..0x466095: push dword [ebp-0x20]; mov ecx, ebx; call sub_45a8b5; push eax; call sub_465174; add esp, 8
          eax = isSequenceBefore(ebx.getSequence(), var_20.get());
          if ((eax & 0xffff) !== 0) {                     // 0x466098..0x46609b: test ax, ax; je 0x4660c7
            const esi = var_8;                            // 0x46609d: mov esi, [ebp-0x8]
            for (;;) {
              ebx = esi.navigate(5);                   // 0x4660a0..0x4660a9: push 5; mov ecx, esi; call sub_41f3c2; mov ebx, eax
              eax = ebx;
              if (ebx === 0) break;                       // 0x4660ab..0x4660ad: test ebx, ebx; je 0x4660c7
              // 0x4660af..0x4660bf: push dword [ebp-0x20]; mov ecx, ebx; call sub_45a8b5; push eax; call sub_465174; add esp, 8
              eax = isSequenceBefore(ebx.getSequence(), var_20.get());
              if ((eax & 0xffff) === 0) break;            // 0x4660c2..0x4660c5: test ax, ax; jne 0x4660a0
            }
          }
        }
        let goto_46615a: any = false;
        if (ebx === 0) {                                  // 0x4660c7..0x4660c9: test ebx, ebx; jne 0x4660dd
          // 0x4660cb..0x4660d6: push dword [ebp+8]; push 8; lea ecx, [edi+0x154]; call sub_41f3e0
          eax = this.field_0x154.insertItem(8, packet);
        } else {                                          // 0x4660db: jmp 0x4660f9
          eax = ebx.getSequence();                          // 0x4660dd..0x4660df: mov ecx, ebx; call sub_45a8b5
          if ((eax | 0) === (var_20.get() | 0)) {         // 0x4660e4..0x4660e7: cmp eax, [ebp-0x20]; je 0x46615a
            goto_46615a = true;
          } else {
            // 0x4660e9..0x4660f4: push dword [ebp+8]; push 6; lea ecx, [edi+0x154]; call sub_41f3e0
            eax = this.field_0x154.insertItem(6, packet);
          }
        }
        if (!goto_46615a) {
          ecx = this.field_0x154;                          // 0x4660fb: lea ecx, [edi+0x154]
          const var_4 = ecx;                              // 0x466101: mov [ebp-0x4], ecx
          ebx = ecx.navigate(4);                       // 0x4660f9..0x466109: push 4; call sub_41f3c2; mov ebx, eax
          eax = ebx;
          if (ebx !== 0) {                                // 0x46610b..0x46610d: test ebx, ebx; je 0x466151
            // 0x46610f: lea esi, [edi+0x138] (esi = &this->field_0x138)
            const var_c = var_4;                          // 0x466115..0x466118: mov ecx, [ebp-4]; mov [ebp-0xc], ecx
            do {
              // 0x46611b..0x46612a: push dword [esi]; mov ecx, ebx; call sub_45a8b5; push eax; call sub_465186; add esp, 8
              eax = isSequenceSuccessor(ebx.getSequence(), this.field_0x138);
              if ((eax & 0xffff) !== 0) {                 // 0x46612d..0x466130: test ax, ax; je 0x466141
                this.field_0x138 = (this.field_0x138 + 1) | 0; // 0x466132: inc dword [esi]
                // 0x466134..0x46613f: mov ecx, 0xffffffff; mov eax, [esi]; xor edx, edx; div ecx; mov [esi], edx
                eax = Math.floor((this.field_0x138 >>> 0) / 0xffffffff);
                this.field_0x138 = ((this.field_0x138 >>> 0) % 0xffffffff) | 0;
              }
              ebx = var_c.navigate(5);                 // 0x466141..0x46614b: push 5; mov ecx, [ebp-0xc]; call sub_41f3c2; mov ebx, eax
              eax = ebx;
            } while (ebx !== 0);                          // 0x46614d..0x46614f: test ebx, ebx; jne 0x46611b
          }
          return eax;                                     // 0x466151..0x466157: ret 4
        }
      }
      if (packet !== 0) {                                     // 0x46615a..0x46615e: cmp dword [ebp+8], 0; je 0x466169
        eax = packet.vt0(1);                      // 0x466160..0x466167: push 1; mov ecx, [ebp+8]; mov eax, [ecx]; call [eax]
      }
      return eax;                                         // 0x466169..0x46616f: ret 4
    }

    // Port of sub_466172 — PseudoC-result/sub_466172.c; ghidra fcn.00466172.c; disasm 0x466172
    // __thiscall (ecx = this), plain ret. If the head of list +0x154 has sequence <= +0x138 (sub_465160), removes it
    // from the list (sub_41f670) and returns it; else returns 0.
    /** Removes and returns the head of the receive list if its sequence is due, else 0. */
    popInOrderPacket(): any {
      const ecx = this.field_0x154;                        // 0x46617c: lea ecx, [ebx+0x154]
      const var_4 = ecx;                                  // 0x466182: mov [ebp-0x4], ecx
      const esi = ecx.navigate(4);                     // 0x46617a..0x46618a: push 4; call sub_41f3c2; mov esi, eax
      if (esi !== 0) {                                    // 0x46618c..0x46618e: test esi, esi; je 0x4661bb
        // 0x466190..0x4661a3: push dword [ebx+0x138]; mov ecx, esi; call sub_45a8b5; push eax; call sub_465160; add esp, 8
        const eax = isSequenceAtOrBefore(esi.getSequence(), this.field_0x138);
        if ((eax & 0xffff) !== 0) {                       // 0x4661a6..0x4661a9: test ax, ax; je 0x4661bb
          var_4.removeCurrent();                              // 0x4661ab..0x4661ae: mov ecx, [ebp-4]; call sub_41f670
          return esi;                                     // 0x4661b3..0x4661ba: mov eax, esi; ret
        }
      }
      return 0;                                           // 0x4661bb..0x4661c2: xor eax, eax; ret
    }

    // Port of sub_4661c3 — PseudoC-result/sub_4661c3.c; ghidra fcn.004661c3.c; disasm 0x4661c3
    // __thiscall (ecx = this), plain ret. Returns the head of list +0x164 (sub_41f3c2(list, 4)).
    /** Returns the head of the outgoing send queue (+0x164) without removing it. */
    peekOutgoingPacket(): any {
      // 0x4661ca..0x4661d5: push 4; mov ecx, [ebp-4]; add ecx, 0x164; call sub_41f3c2
      return this.field_0x164.navigate(4);            // 0x4661da..0x4661dd: ret
    }

    // Port of sub_4661e0 — PseudoC-result/sub_4661e0.c; ghidra fcn.004661e0.c; disasm 0x4661e0
    // __thiscall (ecx = this), plain ret. Moves the head of list +0x164 to the tail of list +0x194, after
    // sub_45a0d0 on it. eax at return = 0 (empty list) or sub_41f3e0's result.
    /** Timestamps the outgoing queue head and moves it to the awaiting-ack list (+0x194). */
    moveSentToAwaitingAck(): any {
      const ecx = this.field_0x164;                        // 0x4661ea: lea ecx, [ebx+0x164]
      const var_4 = ecx;                                  // 0x4661f0: mov [ebp-0x4], ecx
      const esi = ecx.navigate(4);                     // 0x4661e8..0x4661f8: push 4; call sub_41f3c2; mov esi, eax
      let eax: any = esi;
      if (esi !== 0) {                                    // 0x4661fa..0x4661fc: test esi, esi; je 0x46621b
        esi.stampSendTimes();                                  // 0x4661fe..0x466200: mov ecx, esi; call sub_45a0d0
        var_4.removeCurrent();                                // 0x466205..0x466208: mov ecx, [ebp-4]; call sub_41f670
        // 0x46620d..0x466216: push esi; push 8; lea ecx, [ebx+0x194]; call sub_41f3e0
        eax = this.field_0x194.insertItem(8, esi);
      }
      return eax;                                         // 0x46621b..0x466220: ret
    }

    // Port of sub_466221 — PseudoC-result/sub_466221.c; ghidra fcn.00466221.c; disasm 0x466221
    // __thiscall (ecx = this), plain ret. Scans list +0x194 for the first item whose time (sub_45a0f8) + 0x5dc is
    // before now (sub_408b87; signed compare), calls sub_45a0d0 on it and returns it; else returns 0.
    /** Returns the first awaiting-ack packet older than 1500 ms (re-timestamped), else 0. */
    findPacketToResend(): any {
      const ecx = this.field_0x194;                      // 0x46622e..0x466231: mov ecx, [ebp-8]; add ecx, 0x194
      const var_4 = ecx;                                  // 0x466237: mov [ebp-0x4], ecx
      let ebx: any = ecx.navigate(4);                       // 0x46622c..0x46623f: push 4; call sub_41f3c2; mov ebx, eax
      if (ebx === 0) {                                    // 0x466241..0x466243: test ebx, ebx; jne 0x46624d
        return 0;                                         // 0x466245..0x46624c: xor eax, eax; ret
      }
      const esi = var_4;                                  // 0x46624d: mov esi, [ebp-0x4]
      for (;;) {
        const now = readTickCount();                         // 0x466250..0x466255: call sub_408b87; push eax
        const t = ebx.getLastSendTick();                        // 0x466256..0x466258: mov ecx, ebx; call sub_45a0f8
        const lim = (t + 0x5dc) | 0;                      // 0x46625d: lea ecx, [eax+0x5dc]
        if ((now | 0) > lim) break;                       // 0x466263..0x466266: pop eax; cmp eax, ecx; jg 0x466279 (signed)
        ebx = esi.navigate(5);                         // 0x466268..0x466271: push 5; mov ecx, esi; call sub_41f3c2; mov ebx, eax
        if (ebx === 0) {                                  // 0x466273..0x466275: test ebx, ebx; jne 0x466250
          return 0;                                       // 0x466277: jmp 0x466245 (xor eax, eax; ret)
        }
      }
      ebx.stampSendTimes();                                    // 0x466279..0x46627b: mov ecx, ebx; call sub_45a0d0
      return ebx;                                         // 0x466280..0x466287: mov eax, ebx; ret
    }

    // Port of sub_466290 — PseudoC-result/sub_466290.c; ghidra fcn.00466290.c; disasm 0x466290
    // __thiscall (ecx = this), 1 stack slot (ret 4): s0 = acknowledged sequence. Removes items from the head of list
    // +0x194 while their sequence <= s0 (sub_465160). eax at return = the last sub_41f3c2 / sub_465160 result.
    /** Removes awaiting-ack packets whose sequence is <= the acknowledged sequence. */
    releaseAckedPackets(ackSequence: any): any {
      const ecx = this.field_0x194;                      // 0x4662a1..0x4662a4: mov ecx, [ebp-8]; add ecx, 0x194
      const var_4 = ecx;                                  // 0x4662aa: mov [ebp-0x4], ecx
      let ebx: any = ecx.navigate(4);                       // 0x46629f..0x4662b2: push 4; call sub_41f3c2; mov ebx, eax
      let eax: any = ebx;
      if (ebx !== 0) {                                    // 0x4662b4..0x4662b6: test ebx, ebx; je 0x4662fd
        // 0x4662b8..0x4662c6: push edi; mov ecx, ebx; call sub_45a8b5; push eax; call sub_465160; add esp, 8
        eax = isSequenceAtOrBefore(ebx.getSequence(), ackSequence);
        if ((eax & 0xffff) !== 0) {                       // 0x4662c9..0x4662cc: test ax, ax; je 0x4662fd
          const esi = var_4;                              // 0x4662ce: mov esi, [ebp-0x4]
          for (;;) {
            esi.removeCurrent();                              // 0x4662d1..0x4662d3: mov ecx, esi; call sub_41f670
            ebx = esi.navigate(4);                     // 0x4662d8..0x4662e1: push 4; mov ecx, esi; call sub_41f3c2; mov ebx, eax
            eax = ebx;
            if (ebx === 0) break;                         // 0x4662e3..0x4662e5: test ebx, ebx; je 0x4662fd
            // 0x4662e7..0x4662f5: push edi; mov ecx, ebx; call sub_45a8b5; push eax; call sub_465160; add esp, 8
            eax = isSequenceAtOrBefore(ebx.getSequence(), ackSequence);
            if ((eax & 0xffff) === 0) break;              // 0x4662f8..0x4662fb: test ax, ax; jne 0x4662d1
          }
        }
      }
      return eax;                                         // 0x4662fd..0x466303: ret 4
    }

    // Port of sub_4651e4 — PseudoC-result/sub_4651e4.c; ghidra fcn.004651e4.c; disasm 0x4651e4
    // ctor. __thiscall (ecx = this, @0x4651e9), plain ret. Returns this.
    /** Constructor (CCUDPGameServerComm). */
    initCUDPGameServerComm(): any {
      this.field_0x154.initList();                        // 0x4651eb..0x4651f1: lea ecx, [ebx+0x154]; call sub_41f2b0
      this.field_0x164.initList();                        // 0x4651f6..0x4651fc: lea ecx, [ebx+0x164]; call sub_41f2b0
      this.field_0x174.initList();                        // 0x465201..0x465207: lea ecx, [ebx+0x174]; call sub_41f2b0
      this.field_0x184.initList();                        // 0x46520c..0x465212: lea ecx, [ebx+0x184]; call sub_41f2b0
      this.field_0x194.initList();                        // 0x465217..0x46521d: lea ecx, [ebx+0x194]; call sub_41f2b0
      setClass(this, CCUDPGameServerComm);                             // 0x465222: mov dword [ebx], 0x491780
      this.field_0x4 = -1;                                 // 0x465228: mov dword [ebx+0x4], 0xffffffff
      this.field_0x8 = 0;                                  // 0x46522f..0x465231: xor ecx, ecx; mov [ebx+0x8], ecx
      this.field_0xc = 0;                                  // 0x465234: mov [ebx+0xc], ecx
      // 0x465237..0x465240: push ecx; push ecx; push ecx (0, 0, 0); call [0x401ec8] (CreateMutexA); mov [ebx+0xc], eax
      this.field_0xc = CreateMutexA(0, 0, 0) | 0;
      this.field_0x1a8 = 0;                                // 0x465243: mov dword [ebx+0x1a8], 0x0
      this.field_0x10 = 0;                                 // 0x46524d: mov dword [ebx+0x10], 0x0
      this.field_0x34[0] = 0;                              // 0x465254: mov byte [ebx+0x34], 0x0
      this.field_0x140 = 0x5dc;                            // 0x465258: mov dword [ebx+0x140], 0x5dc
      this.field_0x144[0] = 0x63;                          // 0x465262: mov dword [ebx+0x144], 0x63
      this.field_0x144[1] = 0x7d0;                         // 0x46526c..0x465271: mov ecx, 0x7d0; mov [ebx+0x148], ecx
      this.field_0x144[2] = 0x7d0;                         // 0x465277: mov [ebx+0x14c], ecx
      this.field_0x150 = 2;                                // 0x46527d: mov dword [ebx+0x150], 0x2
      this.field_0x1a4 = 0;                                // 0x465287: mov byte [ebx+0x1a4], 0x0
      this.field_0x1a6 = 2;                                // 0x46528e: mov word [ebx+0x1a6], 0x2
      this.field_0x1ac = 1;                                // 0x465297: mov dword [ebx+0x1ac], 0x1
      this.field_0x1b0 = -1000;                            // 0x4652a1: mov dword [ebx+0x1b0], 0xfffffc18
      let esi: any = 0;                                        // 0x4652ab..0x4652ad: xor esi, esi; jmp 0x4652cd
      do {
        const ecx = (esi << 16) >> 16;                    // 0x4652cd..0x4652d0: movsx ecx, si; lea ecx, [ebx+4*ecx]
        this.field_0x1b4[ecx] = 0x3e8;                     // 0x4652d3: mov dword [ecx+0x1b4], 0x3e8
        this.field_0x1dc[ecx] = -1000;                     // 0x4652dd: mov dword [ecx+0x1dc], 0xfffffc18
        esi = (esi + 1) & 0xffff;                         // 0x4652e7: inc si
      } while (esi < 0xa);                                // 0x4652e9..0x4652ed: cmp si, 0xa; jb 0x4652cd (unsigned)
      // 0x4652ef: jmp 0x4652af
      this.field_0x134 = 1;                                // 0x4652af: mov dword [ebx+0x134], 0x1
      this.field_0x138 = 0;                                // 0x4652b9..0x4652bb: xor eax, eax; mov [ebx+0x138], eax
      this.field_0x13c = 0;                                // 0x4652c1: mov [ebx+0x13c], eax
      return this;                                         // 0x4652c7: mov eax, ebx; 0x4652cc: ret
    }

    // Port of sub_4652f1 — PseudoC-result/sub_4652f1.c; ghidra fcn.004652f1.c; disasm 0x4652f1
    // dtor (non-deleting). __thiscall (ecx = this, @0x4652fa), plain ret. Stops the thread (sub_465e00), drains the
    // queues +0x154, +0x174, +0x184, +0x164, +0x194 (deleting each item through vt[0](1)), closes the socket and the
    // mutex, then runs sub_41f2c7 on the five CLists.
    /** Destructor (CCUDPGameServerComm); does not free the object. */
    destructCUDPGameServerComm(): any {
      setClass(this, CCUDPGameServerComm);                             // 0x4652fc: mov dword [esi], 0x491780
      CCUDPGameServerComm.prototype.stop.call(this);                                    // 0x465302..0x465304: mov ecx, esi; call sub_465e00
      // ---- queue +0x154
      // 0x465309..0x465314: push 4; lea ecx, [esi+0x154]; mov [ebp-0x14], ecx; call sub_41f3c2
      const var_14 = this.field_0x154;
      let ebx: any = var_14.navigate(4);                    // 0x465319: mov ebx, eax
      if (ebx !== 0) {                                    // 0x46531b..0x46531d: test ebx, ebx; je 0x465344
        const edi = var_14;                               // 0x46531f: mov edi, [ebp-0x14]
        do {
          edi.removeCurrent();                                // 0x465322..0x465324: mov ecx, edi; call sub_41f670
          if (ebx !== 0) {                                // 0x465329..0x46532b: test ebx, ebx; je 0x465335
            ebx.vt0(1);                      // 0x46532d..0x465333: push 1; mov ecx, ebx; mov edx, [ebx]; call [edx]
          }
          ebx = edi.navigate(4);                       // 0x465335..0x46533e: push 4; mov ecx, edi; call sub_41f3c2; mov ebx, eax
        } while (ebx !== 0);                              // 0x465340..0x465342: test ebx, ebx; jne 0x465322
      }
      // ---- queue +0x174
      // 0x465344..0x46534f: push 4; lea ecx, [esi+0x174]; mov [ebp-0x10], ecx; call sub_41f3c2
      const var_10 = this.field_0x174;
      ebx = var_10.navigate(4);                        // 0x465354: mov ebx, eax
      if (ebx !== 0) {                                    // 0x465356..0x465358: test ebx, ebx; je 0x46537f
        const edi = var_10;                               // 0x46535a: mov edi, [ebp-0x10]
        do {
          edi.removeCurrent();                                // 0x46535d..0x46535f: mov ecx, edi; call sub_41f670
          if (ebx !== 0) {                                // 0x465364..0x465366: test ebx, ebx; je 0x465370
            ebx.vt0(1);                      // 0x465368..0x46536e: push 1; mov ecx, ebx; mov edx, [ebx]; call [edx]
          }
          ebx = edi.navigate(4);                       // 0x465370..0x465379: push 4; mov ecx, edi; call sub_41f3c2; mov ebx, eax
        } while (ebx !== 0);                              // 0x46537b..0x46537d: test ebx, ebx; jne 0x46535d
      }
      // ---- queue +0x184
      // 0x46537f..0x46538a: push 4; lea ecx, [esi+0x184]; mov [ebp-0xc], ecx; call sub_41f3c2
      const var_c = this.field_0x184;
      ebx = var_c.navigate(4);                         // 0x46538f: mov ebx, eax
      if (ebx !== 0) {                                    // 0x465391..0x465393: test ebx, ebx; je 0x4653ba
        const edi = var_c;                                // 0x465395: mov edi, [ebp-0xc]
        do {
          edi.removeCurrent();                                // 0x465398..0x46539a: mov ecx, edi; call sub_41f670
          if (ebx !== 0) {                                // 0x46539f..0x4653a1: test ebx, ebx; je 0x4653ab
            ebx.vt0(1);                      // 0x4653a3..0x4653a9: push 1; mov ecx, ebx; mov edx, [ebx]; call [edx]
          }
          ebx = edi.navigate(4);                       // 0x4653ab..0x4653b4: push 4; mov ecx, edi; call sub_41f3c2; mov ebx, eax
        } while (ebx !== 0);                              // 0x4653b6..0x4653b8: test ebx, ebx; jne 0x465398
      }
      // ---- queue +0x164
      // 0x4653ba..0x4653c5: push 4; lea ecx, [esi+0x164]; mov [ebp-0x8], ecx; call sub_41f3c2
      const var_8 = this.field_0x164;
      ebx = var_8.navigate(4);                         // 0x4653ca: mov ebx, eax
      if (ebx !== 0) {                                    // 0x4653cc..0x4653ce: test ebx, ebx; je 0x4653f5
        const edi = var_8;                                // 0x4653d0: mov edi, [ebp-0x8]
        do {
          edi.removeCurrent();                                // 0x4653d3..0x4653d5: mov ecx, edi; call sub_41f670
          if (ebx !== 0) {                                // 0x4653da..0x4653dc: test ebx, ebx; je 0x4653e6
            ebx.destroy(1);                      // 0x4653de..0x4653e4: push 1; mov ecx, ebx; mov edx, [ebx]; call [edx]
          }
          ebx = edi.navigate(4);                       // 0x4653e6..0x4653ef: push 4; mov ecx, edi; call sub_41f3c2; mov ebx, eax
        } while (ebx !== 0);                              // 0x4653f1..0x4653f3: test ebx, ebx; jne 0x4653d3
      }
      // ---- queue +0x194
      // 0x4653f5..0x465400: push 4; lea ecx, [esi+0x194]; mov [ebp-0x4], ecx; call sub_41f3c2
      const var_4 = this.field_0x194;
      ebx = var_4.navigate(4);                         // 0x465405: mov ebx, eax
      if (ebx !== 0) {                                    // 0x465407..0x465409: test ebx, ebx; jne 0x465477
        const edi = var_4;                                // 0x465477: mov edi, [ebp-0x4]
        do {
          edi.removeCurrent();                                // 0x46547a..0x46547c: mov ecx, edi; call sub_41f670
          if (ebx !== 0) {                                // 0x465481..0x465483: test ebx, ebx; je 0x46548d
            ebx.destroy(1);                      // 0x465485..0x46548b: push 1; mov ecx, ebx; mov edx, [ebx]; call [edx]
          }
          ebx = edi.navigate(4);                       // 0x46548d..0x465496: push 4; mov ecx, edi; call sub_41f3c2; mov ebx, eax
        } while (ebx !== 0);                              // 0x465498..0x46549a: test ebx, ebx; jne 0x46547a
        // 0x46549c: jmp 0x46540b
      }
      const eax = this.field_0x4;                          // 0x46540b: mov eax, [esi+0x4]
      if ((eax | 0) !== -1) {                             // 0x46540e..0x465415: mov ecx, 0xffffffff; cmp eax, ecx; je 0x465424
        Ordinal_WSOCK32_3(eax);                           // 0x465417..0x465418: push eax; call sub_472c80 (closesocket)
        this.field_0x4 = -1;                               // 0x46541d: mov dword [esi+0x4], 0xffffffff
      }
      const h = this.field_0xc;                            // 0x465424: mov eax, [esi+0xc]
      if (h !== 0) {                                      // 0x465427..0x465429: test eax, eax; je 0x465439
        CloseHandle(h);                                   // 0x46542b..0x46542c: push eax; call [0x401ecc] (CloseHandle)
        this.field_0xc = 0;                                // 0x465432: mov dword [esi+0xc], 0x0
      }
      this.field_0x194.destroyList();                        // 0x465439..0x46543f: lea ecx, [esi+0x194]; call sub_41f2c7
      this.field_0x184.destroyList();                        // 0x465444..0x46544a: lea ecx, [esi+0x184]; call sub_41f2c7
      this.field_0x174.destroyList();                        // 0x46544f..0x465455: lea ecx, [esi+0x174]; call sub_41f2c7
      this.field_0x164.destroyList();                        // 0x46545a..0x465460: lea ecx, [esi+0x164]; call sub_41f2c7
      this.field_0x154.destroyList();                        // 0x465465..0x46546b: lea ecx, [esi+0x154]; call sub_41f2c7
      return;                                             // 0x465476: ret
      // eax not set: original returns caller's stale eax (_abi.json returns "none"; sub_41f2c7 leaves it)
    }

    vt0(...args: any[]): any { return (this as any).destroy(...args); }   // call sites not yet resolved

    vt4(...args: any[]): any { return (this as any).getMaxPlayers(...args); }   // call sites not yet resolved

    vt8(...args: any[]): any { return (this as any).getPlayerPing(...args); }   // call sites not yet resolved

    vtc(...args: any[]): any { return (this as any).openSocket(...args); }   // call sites not yet resolved

    vt10(...args: any[]): any { return (this as any).isOpen(...args); }   // call sites not yet resolved

    vt14(...args: any[]): any { return (this as any).start(...args); }   // call sites not yet resolved

    vt18(...args: any[]): any { return (this as any).runThreadLoop(...args); }   // call sites not yet resolved

    vt1c(...args: any[]): any { return (this as any).receiveGamePacket(...args); }   // call sites not yet resolved

    vt20(...args: any[]): any { return (this as any).receiveMessagePacket(...args); }   // call sites not yet resolved

    vt24(...args: any[]): any { return (this as any).stop(...args); }   // call sites not yet resolved

    vt28(...args: any[]): any { return (this as any).sendPacket(...args); }   // call sites not yet resolved

    vt2c(...args: any[]): any { return (this as any).setRetryTimeout(...args); }   // call sites not yet resolved

    vt30(...args: any[]): any { return (this as any).getRetryTimeout(...args); }   // call sites not yet resolved

    vt34(...args: any[]): any { return (this as any).setKeepAliveInterval(...args); }   // call sites not yet resolved

    vt38(...args: any[]): any { return (this as any).setMaxPlayers(...args); }   // call sites not yet resolved

    vt3c(...args: any[]): any { return (this as any).setSendWindow(...args); }   // call sites not yet resolved

    vt40(...args: any[]): any { return (this as any).getSendWindow(...args); }   // call sites not yet resolved

    vt44(...args: any[]): any { return (this as any).setServerOption(...args); }   // call sites not yet resolved

    vt48(...args: any[]): any { return (this as any).hasQueuedGamePackets(...args); }   // call sites not yet resolved

    vt50(...args: any[]): any { return (this as any).recordPingSent(...args); }   // call sites not yet resolved

    vt54(...args: any[]): any { return (this as any).recordPingReply(...args); }   // call sites not yet resolved

    vt58(...args: any[]): any { return (this as any).getAverageRoundTrip(...args); }   // call sites not yet resolved
}

