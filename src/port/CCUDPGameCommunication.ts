// CCUDPGameCommunication (part 1) — vtable 0x48dee4, size 0x2c8, base CGameCommunication (Network.md
// "CCUDPGameCommunication"; _layouts.json "CCUDPGameCommunication"). Batch N_458200: sub_458200 .. sub_459300.
// Representations (_conventions.md §4, §11 X1/X2/X4, §12):
//  - WSOCK32 imports are called by their import names (crt-library.md import table, thunks 0x472c32..0x472c98):
//    #115 WSAStartup (0x472c32), #116 WSACleanup (0x472c38), #17 recvfrom (0x472c3e), #10 inet_addr (0x472c50),
//    #23 socket (0x472c5c), #57 gethostname (0x472c62), #52 gethostbyname (0x472c68), #9 htons (0x472c6e),
//    #2 bind (0x472c74), #3 closesocket (0x472c80), #15 ntohs (0x472c98).
//    KERNEL32: 0x401ec8 CreateMutexA, 0x401ecc CloseHandle, 0x401ed0 ReleaseMutex, 0x401ed4 WaitForSingleObject.
//  - Embedded / local SOCKADDR_IN are struct objects (decision X4): +0x0 family, +0x2 port, +0x4 addr, +0x8 zero[8].
//    A SOCKADDR_IN passed by value (4 dword stack slots) is passed as pack16(family, port), addr, and the two
//    sin_zero dwords (rd32), as in free_457d79.js sub_45a710.
//  - HOSTENT results: as in free_433b20.js / CCListCommunication_part2.js, field_0xa = h_length (int16),
//    field_0xc = h_addr_list (Array of buffers). WSADATA has no W32_ layout: raw buffer (§12c).
//  - Out-params (`CPacket**`, byte/word locals passed by address) are refs from mem.js (§4).
//  - `push dword [byte field]` arguments whose callee reads only the low byte/word are passed as the narrow value
//    (decision X1).
// Faithful port; see docs/specs/structs/_conventions.md.
//
// CCUDPGameCommunication (part 2) — vtable 0x48dee4, size 0x2c8, base CGameCommunication (Network.md
// "CCUDPGameCommunication"; _layouts.json "CCUDPGameCommunication"). Methods 0x459340..0x459fc8: broadcast to every
// player slot (sub_459340), SOCKADDR_IN copy-out (sub_4593c1), the per-tick sequence/ack round (sub_4593e5), the
// receive/ack thread loop (vt+0x18 sub_4595d0), player drop (vt+0x48 sub_459bb0), the two sendto helpers
// (sub_459c60 / sub_459d30), Stop (vt+0x24 sub_459dc0), locked send (vt+0x28 sub_459e06) and the small accessors.
// List +0x188 holds CNetPlayerSlot items (vtable 0x48df50); the virtual calls on them name their slot target from
// _vtables.json 0x48df50. +0x168 / +0x178 receive CPacketAck (new 0x134 + sub_45a000) / CPacket (new 0x10c +
// sub_442b70) objects.
// WSOCK32 import thunk sub_472c44 (`jmp [0x401dd0]`, WSOCK32 #20 sendto(s, buf, len, flags, to, tolen)) is called by
// import name (crt-library.md import table), as CCListCommunication_part3.js does.
// Win32 imports through the IAT (crt-library.md import table): 0x401ed4 WaitForSingleObject, 0x401ed8 GetLastError,
// 0x401f14 Sleep.
// Faithful port; see docs/specs/structs/_conventions.md.
//
// CCUDPGameCommunication (part 3) — vtable 0x48dee4, size 0x2c8, base CGameCommunication (Network.md
// "CCUDPGameCommunication"; _layouts.json "CCUDPGameCommunication"). Deleting destructor (vt+0x00).
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { G } from "../runtime/globals.js";
import { ro_u32 } from "../runtime/image.js";
import { zeroInit } from "../runtime/layouts.js";
import { fieldPtr, i16, i8, lo16s, localRef, pack16, rd16u, rd32, setLo16, u8, ugt, wr32 } from "../runtime/mem.js";
import { CloseHandle, CreateMutexA, GetLastError, Ordinal_WSOCK32_10, Ordinal_WSOCK32_115, Ordinal_WSOCK32_116, Ordinal_WSOCK32_15, Ordinal_WSOCK32_17, Ordinal_WSOCK32_2, Ordinal_WSOCK32_20, Ordinal_WSOCK32_23, Ordinal_WSOCK32_3, Ordinal_WSOCK32_52, Ordinal_WSOCK32_57, Ordinal_WSOCK32_9, ReleaseMutex, Sleep, WaitForSingleObject } from "../runtime/win32.js";
import { CGameCommunication, setClass } from "./classes.ts";
import { strcpy, memmove, crtOperatorNew, crtOperatorDelete, memset, crtBeginThread, crtEndThread } from "./crt.js";
import { readTickCount } from "./free_407e51.js";
import { setSocketNonBlocking } from "./free_42ff42.js";
import { appendErrorLog } from "./free_433b20.js";
import { parseDropNoticePacket, unwrapRelayedPacket, parseTurnEndSequence, isTurnEndPacket, isImmediatePacketType, parsePacketPlayerId, syncPlayerSlotsFromTable } from "./free_457d79.js";
// </imports>

// Port of sub_4584a0 — PseudoC-result/sub_4584a0.c; ghidra fcn.004584a0.c; disasm 0x4584a0
// Receive-thread procedure (start address pushed by sub_4586a8 @0x45884b for _beginthread, s0 = the
// CCUDPGameCommunication). Runs this->vt[0x18] (sub_4595d0, the receive loop) and ends the thread (_endthread,
// noreturn).
/** Receive thread entry: runs the communication object's loop, then ends the thread. */
export function runUdpCommReceiveThread(comm: any) {
  const ecx = comm;                                     // 0x4584a3: mov ecx, [ebp+0x8]
  ecx.runThreadLoop();                              // 0x4584a6..0x4584a8: mov eax, [ecx]; call [eax+0x18]
  crtEndThread();                                       // 0x4584ab: call sub_46cd58 (_endthread, noreturn)
  // 0x4584b0..0x4584b1: pop ebp; ret (unreachable after _endthread)
  return;                                             // eax not set: original returns caller's stale eax
}

// vtable 0x48dee4
export class CCUDPGameCommunication extends CGameCommunication {
    // Port of sub_4584b2 — PseudoC-result/sub_4584b2.c; ghidra fcn.004584b2.c; disasm 0x4584b2
    // vt+0x0c. __thiscall (ecx = this, spilled to [ebp-0x2b0] @0x4584be), plain ret. Start as client-side endpoint:
    // WSAStartup(1.1), creates the UDP socket (+0x4), stores the local host address into the SOCKADDR_IN +0x2ac,
    // binds the socket to the first free local port in [0x2a08, 0x2a09) and stores that port in +0x2ae.
    // Returns 0 on success (or when the socket already exists), 1/2/3 at the failure points.
    openSocket(): any {
      // [ebp-0x2ac..ebp-0x11d]: WSADATA (0x190 bytes). No W32_WSADATA layout exists (spec gap): raw buffer (§12c).
      const var_2ac = new Uint8Array(0x190);
      const var_118 = new Uint8Array(0x100);              // [ebp-0x118..ebp-0x19]: host name buffer (§12c)
      let var_11c: any = 0;                                    // [ebp-0x11c]: HOSTENT* (gethostbyname result)
      const var_18 = new Uint8Array(4);                   // [ebp-0x18..ebp-0x15]: 4-byte local, written once, never read (§12c)
      const var_14 = zeroInit({}, 'SOCKADDR_IN');         // [ebp-0x14..ebp-0x5]: bind address SOCKADDR_IN (decision X4)
      // 0x4584c4..0x4584ce: mov eax, [ebp-0x2b0]; cmp dword [eax+0x4], -1; je 0x4584d9
      if ((this.field_0x4 | 0) !== -1) {
        return 0;                                         // 0x4584d0: xor eax, eax; 0x4584d8: ret
      }
      // 0x4584d9..0x4584e5: lea eax, [ebp-0x2ac]; push eax; push 0x101; call 0x472c32 (WSAStartup)
      let eax: any = Ordinal_WSOCK32_115(0x101, var_2ac);
      if (eax !== 0) {                                    // 0x4584ea..0x4584ec: test eax, eax; jne 0x45863f
        return 1;                                         // 0x45863f: mov eax, 0x1; 0x45864a: ret
      }
      // 0x4584f2..0x4584fa: mov al, 1; cmp byte [ebp-0x2ac], al; jne 0x45864b (wVersion low byte)
      // 0x458500..0x45850e: movzx eax, word [ebp-0x2ac]; sar eax, 8; mov cl, 1; cmp al, cl; jne 0x45864b (high byte)
      if (var_2ac[0] !== 1 || ((rd16u(var_2ac, 0) >> 8) & 0xff) !== 1) {
        Ordinal_WSOCK32_116();                            // 0x45864b: call 0x472c38 (WSACleanup)
        return 2;                                         // 0x458650: mov eax, 0x2; 0x45865b: ret
      }
      // 0x458514..0x45851a: push 0; push 2; push 2; call 0x472c5c (socket(AF_INET, SOCK_DGRAM, 0))
      eax = Ordinal_WSOCK32_23(2, 2, 0);
      this.field_0x4 = eax | 0;                        // 0x45851f..0x458525: mov ecx, [ebp-0x2b0]; mov [ecx+0x4], eax
      if ((eax | 0) === -1) {                             // 0x458528..0x45852b: cmp eax, -1; je 0x45865c
        Ordinal_WSOCK32_116();                            // 0x45865c: call 0x472c38 (WSACleanup)
        return 3;                                         // 0x458661: mov eax, 0x3; 0x45866c: ret
      }
      // 0x458531..0x45853d: push 0xff; lea eax, [ebp-0x118]; push eax; call 0x472c62 (gethostname)
      eax = Ordinal_WSOCK32_57(var_118, 0xff);
      let fail: any = false;
      if ((eax | 0) === -1) {                             // 0x458542..0x458545: cmp eax, -1; je 0x45866d
        fail = true;
      } else {
        // 0x45854b..0x458552: lea eax, [ebp-0x118]; push eax; call 0x472c68 (gethostbyname)
        eax = Ordinal_WSOCK32_52(var_118);
        var_11c = eax;                                    // 0x458559: mov [ebp-0x11c], eax
        if (eax === 0) fail = true;                       // 0x458557/0x45855f: test eax, eax; je 0x45866d
      }
      if (!fail) {
        let ecx: any = 2;                                      // 0x458565: mov ecx, 0x2
        this.field_0x2ac.field_0x0 = ecx;                  // 0x458570: mov word [edx+0x2ac], cx (sin_family)
        // 0x458577..0x458588: movsx ebx, word [eax+0xa] (h_length); push ebx; mov ebx, [eax+0xc]; push dword [ebx]
        // (h_addr_list[0]); add edx, 0x2b0; push edx; call 0x469380 (memmove)
        // The h_length host bytes are deserialized into sin_addr (and on into sin_zero when h_length > 4) by the
        // sub_469380 struct<->bytes rule (_conventions.md §12b).
        memmove(fieldPtr(this.field_0x2ac, 0x4), eax.field_0xc[0], i16(eax.field_0xa));
        var_14.field_0x0 = 2;                             // 0x45858d: mov word [ebp-0x14], 0x2 (sin_family)
        var_14.field_0x4 = 0;                             // 0x458593: mov dword [ebp-0x10], 0x0 (sin_addr)
        // UNVERIFIED: sin_zero [ebp-0xc..ebp-0x5] is never written (stack garbage); it stays 0 from zeroInit (§12d).
        // 0x45859a..0x4585ab: push 4; mov ecx, [ebp-0x11c]; mov ecx, [ecx+0xc]; push dword [ecx] (h_addr_list[0]);
        // lea ecx, [ebp-0x18]; push ecx; call 0x469380 (memmove)
        memmove(var_18, var_11c.field_0xc[0], 4);
        let edi: any = 0;                                      // 0x4585b0: xor edi, edi
        // 0x4585b2..0x4585bb: mov ecx, [ebp-0x2b0]; add ecx, 0x4; mov [ebp-0x4], ecx (&this->field_0x4)
        let esi: any = 0x2a08;                                 // 0x4585be: mov esi, 0x2a08
        // 0x4585c3: add esp, 0x18 (two memmove calls)
        do {
          // 0x4585c6..0x4585cc: push esi; call 0x472c6e (htons); mov word [ebp-0x12], ax
          var_14.field_0x2 = Ordinal_WSOCK32_9(esi) & 0xffff;
          // 0x4585d0..0x4585db: push 0x10; lea ecx, [ebp-0x14]; push ecx; mov ecx, [ebp-0x4]; push dword [ecx];
          // call 0x472c74 (bind)
          eax = Ordinal_WSOCK32_2(this.field_0x4, var_14, 0x10);
          if (eax === 0) {                                // 0x4585e0..0x4585e2: test eax, eax; jne 0x4585e9
            edi = 1;                                      // 0x4585e4: mov edi, 0x1
          }
          esi = (esi & 0xffff0000) | ((esi + 1) & 0xffff); // 0x4585e9: inc si
          if ((edi & 0xffff) !== 0) break;                // 0x4585eb..0x4585ee: test di, di; jne 0x4585f7
        } while ((esi & 0xffff) < 0x2a09);                // 0x4585f0..0x4585f5: cmp si, 0x2a09; jb 0x4585c6 (unsigned)
        if ((edi & 0xffff) !== 0) {                       // 0x4585f7..0x4585fa: test di, di; je 0x45866d
          // 0x4585fc..0x4585ff: push dword [ebp-0x12]; call 0x472c98 (ntohs). The dword is sin_port plus the low word
          // of sin_addr; ntohs reads only the low word, so the port word is passed (decision X1).
          eax = Ordinal_WSOCK32_15(var_14.field_0x2);
          if ((eax & 0xffff) > 0x2a08) {                  // 0x458604..0x458608: cmp ax, 0x2a08; jbe 0x458625 (unsigned)
            // 0x45860a..0x458612: push dword [ebp-0x12]; call 0x472c98 (ntohs); and eax, 0xffff
            eax = Ordinal_WSOCK32_15(var_14.field_0x2) & 0xffff;
            // 0x458617..0x458622: push eax; push 0x48ddd0 ("Default port is not selected!"); call sub_437280; add esp, 8
            appendErrorLog(0x48ddd0, eax);
          }
          const ax = var_14.field_0x2;                    // 0x458625: mov ax, word [ebp-0x12]
          this.field_0x2ac.field_0x2 = ax & 0xffff;    // 0x458629..0x45862f: mov ecx, [ebp-0x2b0]; mov word [ecx+0x2ae], ax
          return 0;                                       // 0x458636: xor eax, eax; 0x45863e: ret
        }
      }
      // ---- 0x45866d
      Ordinal_WSOCK32_3(this.field_0x4);               // 0x45866d..0x458676: mov eax, [ebp-0x2b0]; push [eax+0x4]; call 0x472c80 (closesocket)
      Ordinal_WSOCK32_116();                              // 0x45867b: call 0x472c38 (WSACleanup)
      return 3;                                           // 0x458680: mov eax, 0x3; 0x45868b: ret
    }

    // Port of sub_458690 — PseudoC-result/sub_458690.c; ghidra fcn.00458690.c; disasm 0x458690
    // vt+0x10. __thiscall (ecx = this), plain ret. Returns 1 if the mutex handle +0x10c is nonzero, else 0.
    isOpen(): any {
      // 0x45869a..0x4586a3: cmp dword [eax+0x10c], 0x1; sbb eax, eax; inc eax → 0 if +0x10c == 0, else 1
      // (+0x10c holds the CreateMutexA HANDLE, a host object: unsigned < 1 is the NULL test, §4)
      const eax = (this.field_0x10c === 0 ? -1 : 0) + 1;
      return eax;                                         // 0x4586a4..0x4586a7: ret
    }

    // Port of sub_4586a8 — PseudoC-result/sub_4586a8.c; ghidra fcn.004586a8.c; disasm 0x4586a8
    // vt+0x14. __thiscall (ecx = this, @0x4586b2), 2 stack slots (ret 8): s0 = host name (char*, NULL = host the game),
    // s1 = port. Copies the host name into +0x8, stores the port in +0x108, builds the server SOCKADDR_IN (local host
    // address when s0 is NULL, else inet_addr(+0x8)), creates the player slot for the server (CNetPlayerSlot, id 1)
    // in list +0x188 and queues its first packet, makes the socket non-blocking (sub_433af0) and starts the receive
    // thread sub_4584a0. Returns 0 on success, 1..6 at the failure points.
    start(hostName: any, port: any): any {
      const var_120 = zeroInit({}, 'SOCKADDR_IN');        // [ebp-0x120..ebp-0x111]: server SOCKADDR_IN (decision X4)
      const var_110 = new Uint8Array(0x100);              // [ebp-0x110..ebp-0x11]: host name buffer (§12c)
      if (hostName !== 0) {                                     // 0x4586b4..0x4586b8: cmp dword [ebp+0x8], 0x0; je 0x4586c9
        // 0x4586ba..0x4586c6: push [ebp+0x8]; lea eax, [ebx+0x8]; push eax; call sub_469210 (strcpy); add esp, 8
        // UNVERIFIED: original can overflow field_0x8 (char[0x100]) here (decision X8).
        strcpy(this.field_0x8, hostName);
      }
      this.field_0x108 = port | 0;                           // 0x4586c9..0x4586cc: mov eax, [ebp+0xc]; mov [ebx+0x108], eax
      // 0x4586d2..0x4586dd: push 0x10; push 0; lea eax, [ebp-0x120]; push eax; call sub_46b37c (memset)
      memset(var_120, 0, 0x10);
      var_120.field_0x0 = 2;                              // 0x4586e2: mov word [ebp-0x120], 0x2 (sin_family)
      // 0x4586eb..0x4586f6: push dword [ebx+0x108]; call 0x472c6e (htons); mov word [ebp-0x11e], ax
      var_120.field_0x2 = Ordinal_WSOCK32_9(this.field_0x108) & 0xffff;
      // 0x4586fd: add esp, 0xc (memset)
      let eax: any;
      if (hostName === 0) {                                     // 0x458700..0x458704: cmp dword [ebp+0x8], 0x0; je 0x45886c
        // ---- 0x45886c
        // 0x45886c..0x458878: push 0xff; lea eax, [ebp-0x110]; push eax; call 0x472c62 (gethostname)
        eax = Ordinal_WSOCK32_57(var_110, 0xff);
        if ((eax | 0) === -1) {                           // 0x45887d..0x458880: cmp eax, -1; je 0x4588e8
          return 1;                                       // 0x4588e8: mov eax, 0x1; 0x4588f1: ret 0x8
        }
        // 0x458882..0x458889: lea eax, [ebp-0x110]; push eax; call 0x472c68 (gethostbyname)
        eax = Ordinal_WSOCK32_52(var_110);
        if (eax === 0) {                                  // 0x45888e..0x458890: test eax, eax; je 0x4588f4
          return 2;                                       // 0x4588f4: mov eax, 0x2; 0x4588fd: ret 0x8
        }
        // 0x458892..0x4588a8: movsx ecx, word [eax+0xa] (h_length); push ecx; mov eax, [eax+0xc]; push dword [eax]
        // (h_addr_list[0]); lea eax, [ebp-0x11c]; push eax; call 0x469380 (memmove); add esp, 0xc
        // The h_length host bytes are deserialized into sin_addr (and on into sin_zero when h_length > 4) by the
        // sub_469380 struct<->bytes rule (_conventions.md §12b).
        memmove(fieldPtr(var_120, 0x4), eax.field_0xc[0], i16(eax.field_0xa));
        // 0x4588ab: jmp 0x458719
      } else {
        // 0x45870a..0x45870e: lea eax, [ebx+0x8]; push eax; call 0x472c50 (inet_addr)
        eax = Ordinal_WSOCK32_10(this.field_0x8);
        var_120.field_0x4 = eax >>> 0;                    // 0x458713: mov [ebp-0x11c], eax (sin_addr)
      }
      // ---- 0x458719
      if ((var_120.field_0x4 | 0) === -1) {               // 0x458719..0x458720: cmp dword [ebp-0x11c], -1; je 0x4588b0
        return 3;                                         // 0x4588b0: mov eax, 0x3; 0x4588b9: ret 0x8
      }
      if (hostName === 0) {                                     // 0x458726..0x45872a: cmp dword [ebp+0x8], 0x0; jne 0x4587bd
        this.field_0x2a8 = 1;                              // 0x458730..0x458732: mov al, 0x1; mov byte [ebx+0x2a8], al
        // 0x458738..0x458742: push 0xe0; call sub_46a378 (operator new); add esp, 4
        let var_10: any = crtOperatorNew(0xe0);
        zeroInit(var_10, 'CNetPlayerSlot');               // decision X2: new memory is zero-filled (ctor sub_45ab40)
        if (var_10 !== 0) {                               // 0x458745..0x45874a: test eax, eax; mov [ebp-0x10], eax; je 0x458772
          // 0x45874c..0x45876a: push 1; push [ebp-0x114]; push [ebp-0x118]; push [ebp-0x11c]; push [ebp-0x120];
          // push 1; mov ecx, eax; call sub_45ab40 (ret 0x18). s1..s4 = the SOCKADDR_IN by value (4 dwords).
          var_10 = var_10.initNetPlayerSlot(1, pack16(var_120.field_0x0, var_120.field_0x2), var_120.field_0x4 | 0,
            rd32(var_120.field_0x8, 0), rd32(var_120.field_0x8, 4), 1);
          // 0x45876f: mov [ebp-0x10], eax
        }
        if (var_10 === 0) {                               // 0x458772..0x458776: cmp dword [ebp-0x10], 0x0; je 0x4587eb
          return 4;                                       // 0x4587eb: mov eax, 0x4; 0x4587f4: ret 0x8
        }
        // 0x458778..0x458783: push [ebp-0x10]; push 8; lea ecx, [ebx+0x188]; call sub_41f3e0 (insert mode 8)
        this.field_0x188.insertItem(8, var_10);
        // 0x458788..0x458792: push 0x134; call sub_46a378 (operator new); add esp, 4
        let var_c: any = crtOperatorNew(0x134);
        zeroInit(var_c, 'CPacketAck');                    // decision X2: new memory is zero-filled (ctor sub_45a000)
        if (var_c !== 0) {                                // 0x458795..0x45879a: test eax, eax; mov [ebp-0xc], eax; je 0x4587a6
          var_c = var_c.initPacketAck();                      // 0x45879c..0x4587a3: mov ecx, eax; call sub_45a000; mov [ebp-0xc], eax
        }
        // 0x4587a6..0x4587ab: push 1; mov ecx, [ebp-0xc]; call sub_442c91 (called even when NULL, as in the original)
        var_c.writePlayerIdMessage(1);
        // 0x4587b0..0x4587b8: push [ebp-0xc]; mov ecx, [ebp-0x10]; mov eax, [ecx]; call [eax+0x8]
        var_10.sendPacket(var_c);
        // 0x4587bb: jmp 0x458838
      } else {
        // ---- 0x4587bd
        // 0x4587bd..0x4587c7: push 0xe0; call sub_46a378 (operator new); add esp, 4
        let var_8: any = crtOperatorNew(0xe0);
        zeroInit(var_8, 'CNetPlayerSlot');                // decision X2: new memory is zero-filled (ctor sub_45aa34)
        if (var_8 !== 0) {                                // 0x4587ca..0x4587cf: test eax, eax; mov [ebp-0x8], eax; je 0x4587e5
          // 0x4587d1..0x4587dd: push 0; push [ebp+0xc]; push [ebp+0x8]; push 1; mov ecx, eax; call sub_45aa34 (ret 0x10)
          var_8 = var_8.initNetPlayerSlotFromHost(1, hostName, port, 0);
          // 0x4587e2: mov [ebp-0x8], eax
        }
        if (var_8 === 0) {                                // 0x4587e5..0x4587e9: cmp dword [ebp-0x8], 0x0; jne 0x4587f7
          return 4;                                       // 0x4587eb: mov eax, 0x4; 0x4587f4: ret 0x8
        }
        // 0x4587f7..0x458802: push [ebp-0x8]; push 8; lea ecx, [ebx+0x188]; call sub_41f3e0 (insert mode 8)
        this.field_0x188.insertItem(8, var_8);
        // 0x458807..0x458811: push 0x134; call sub_46a378 (operator new); add esp, 4
        let var_4: any = crtOperatorNew(0x134);
        zeroInit(var_4, 'CPacketAck');                    // decision X2: new memory is zero-filled (ctor sub_45a000)
        if (var_4 !== 0) {                                // 0x458814..0x458819: test eax, eax; mov [ebp-0x4], eax; je 0x458825
          var_4 = var_4.initPacketAck();                      // 0x45881b..0x458822: mov ecx, eax; call sub_45a000; mov [ebp-0x4], eax
        }
        var_4.buildJoinRequest();                                // 0x458825..0x458828: mov ecx, [ebp-0x4]; call sub_45a133 (even when NULL)
        // 0x45882d..0x458835: push [ebp-0x4]; mov ecx, [ebp-0x8]; mov eax, [ecx]; call [eax+0x8]
        var_8.sendPacket(var_4);
      }
      // ---- 0x458838
      eax = setSocketNonBlocking(this.field_0x4);                    // 0x458838..0x458840: push [ebx+0x4]; call sub_433af0; add esp, 4
      if ((eax | 0) === -1) {                             // 0x458843..0x458846: cmp eax, -1; je 0x4588bc
        return 5;                                         // 0x4588bc: mov eax, 0x5; 0x4588c5: ret 0x8
      }
      // 0x458848..0x458855: push ebx; push 0; push 0x4584a0 (thread proc VA); call sub_46cc10 (_beginthread); add esp, 0xc
      eax = crtBeginThread(0x4584a0, 0, this);
      this.field_0x110 = eax;                              // 0x458858: mov [ebx+0x110], eax (thread HANDLE, §4)
      if ((eax | 0) === -1) {                             // 0x45885e..0x458861: cmp eax, -1; je 0x4588c8
        Ordinal_WSOCK32_3(this.field_0x4);                 // 0x4588c8..0x4588cb: push [ebx+0x4]; call 0x472c80 (closesocket)
        Ordinal_WSOCK32_116();                            // 0x4588d0: call 0x472c38 (WSACleanup)
        this.field_0x4 = -1;                               // 0x4588d5: mov dword [ebx+0x4], 0xffffffff
        return 6;                                         // 0x4588dc: mov eax, 0x6; 0x4588e5: ret 0x8
      }
      return 0;                                           // 0x458863: xor eax, eax; 0x458869: ret 0x8
    }

    // Port of sub_458900 — PseudoC-result/sub_458900.c; ghidra fcn.00458900.c; disasm 0x458900
    // vt+0x1c. __thiscall (ecx = this, @0x458907), 1 stack slot (ret 4): s0 = CPacket** out-param (ref). Under the
    // mutex, takes the first item of list +0x168, copies its payload into a new CPacket (*s0) and deletes the item.
    // Returns 1 when a packet was produced, else 0.
    receiveGamePacket(outPacket: any): any {
      let eax: any = this.lock();                          // 0x458909..0x45890b: mov ecx, esi; call sub_458b50 (lock)
      if (eax === 0) {                                    // 0x458910..0x458912: test eax, eax; je 0x45898e
        return 0;                                         // 0x45898e: xor eax, eax; 0x458996: ret 0x4
      }
      const var_4 = this.field_0x168;                      // 0x458916..0x45891c: lea ecx, [esi+0x168]; mov [ebp-0x4], ecx
      const ebx = var_4.navigate(4);                   // 0x458914, 0x45891f..0x458924: push 4; call sub_41f3c2; mov ebx, eax
      if (ebx === 0) {                                    // 0x458926..0x458928: test ebx, ebx; je 0x458999
        this.unlock();                                  // 0x458999..0x45899b: mov ecx, esi; call sub_458b36 (unlock)
        return 0;                                         // 0x4589a0: xor eax, eax; 0x4589a8: ret 0x4
      }
      // 0x45892a..0x458934: push 0x10c; call sub_46a378 (operator new); add esp, 4; mov edi, eax
      let edi: any = crtOperatorNew(0x10c);
      zeroInit(edi, 'CPacket');                           // decision X2: new memory is zero-filled (ctor sub_442b70)
      if (edi !== 0) {                                    // 0x458939..0x45893b: test edi, edi; je 0x458946
        edi = edi.initPacket();                            // 0x45893d..0x458944: mov ecx, edi; call sub_442b70; mov edi, eax
      }
      outPacket.set(edi);                                        // 0x458946..0x458949: mov ecx, [ebp+0x8]; mov [ecx], edi
      const len = ebx.getPayloadLength();                        // 0x45894b..0x45894d: mov ecx, ebx; call sub_405230 (+0x108 length)
      const data = ebx.getPayloadBuffer();                       // 0x458952..0x458955: push eax; mov ecx, ebx; call sub_405250 (&+0x8)
      // 0x45895a..0x458960: push eax; mov ecx, [ebp+0x8]; mov ecx, [ecx]; call sub_443150 (s0 = data, s1 = length)
      outPacket.get().setPayloadBytes(data, len);
      var_4.removeCurrent();                                  // 0x458965..0x458968: mov ecx, [ebp-0x4]; call sub_41f670
      if (ebx !== 0) {                                    // 0x45896d..0x45896f: test ebx, ebx; je 0x458979
        ebx.vt0(1);                          // 0x458971..0x458977: push 1; mov ecx, ebx; call [[ebx]]
      }
      this.unlock();                                    // 0x458979..0x45897b: mov ecx, esi; call sub_458b36 (unlock)
      return 1;                                           // 0x458980: mov eax, 0x1; 0x45898b: ret 0x4
    }

    // Port of sub_4589b0 — PseudoC-result/sub_4589b0.c; ghidra fcn.004589b0.c; disasm 0x4589b0
    // vt+0x20. __thiscall (ecx = this, @0x4589b7), 1 stack slot (ret 4): s0 = CPacket** out-param (ref). Same as
    // sub_458900 for list +0x178.
    receiveMessagePacket(outPacket: any): any {
      let eax: any = this.lock();                          // 0x4589b9..0x4589bb: mov ecx, esi; call sub_458b50 (lock)
      if (eax === 0) {                                    // 0x4589c0..0x4589c2: test eax, eax; je 0x458a3c
        return 0;                                         // 0x458a3c: xor eax, eax; 0x458a44: ret 0x4
      }
      const var_4 = this.field_0x178;                      // 0x4589c6..0x4589cc: lea ecx, [esi+0x178]; mov [ebp-0x4], ecx
      const ebx = var_4.navigate(4);                   // 0x4589c4, 0x4589cf..0x4589d4: push 4; call sub_41f3c2; mov ebx, eax
      if (ebx === 0) {                                    // 0x4589d6..0x4589d8: test ebx, ebx; je 0x458a47
        this.unlock();                                  // 0x458a47..0x458a49: mov ecx, esi; call sub_458b36 (unlock)
        return 0;                                         // 0x458a4e: xor eax, eax; 0x458a56: ret 0x4
      }
      // 0x4589da..0x4589e4: push 0x10c; call sub_46a378 (operator new); add esp, 4; mov edi, eax
      let edi: any = crtOperatorNew(0x10c);
      zeroInit(edi, 'CPacket');                           // decision X2: new memory is zero-filled (ctor sub_442b70)
      if (edi !== 0) {                                    // 0x4589e9..0x4589eb: test edi, edi; je 0x4589f6
        edi = edi.initPacket();                            // 0x4589ed..0x4589f4: mov ecx, edi; call sub_442b70; mov edi, eax
      }
      outPacket.set(edi);                                        // 0x4589f6..0x4589f9: mov ecx, [ebp+0x8]; mov [ecx], edi
      const len = ebx.getPayloadLength();                        // 0x4589fb..0x4589fd: mov ecx, ebx; call sub_405230 (+0x108 length)
      // 0x458a02..0x458a03: push eax; call sub_405250. ecx is not reloaded: sub_405230 never writes ecx
      // (0x405230..0x405243), so ecx is still ebx.
      const data = ebx.getPayloadBuffer();
      // 0x458a08..0x458a0e: push eax; mov edx, [ebp+0x8]; mov ecx, [edx]; call sub_443150 (s0 = data, s1 = length)
      outPacket.get().setPayloadBytes(data, len);
      var_4.removeCurrent();                                  // 0x458a13..0x458a16: mov ecx, [ebp-0x4]; call sub_41f670
      if (ebx !== 0) {                                    // 0x458a1b..0x458a1d: test ebx, ebx; je 0x458a27
        ebx.vt0(1);                          // 0x458a1f..0x458a25: push 1; mov ecx, ebx; call [[ebx]]
      }
      this.unlock();                                    // 0x458a27..0x458a29: mov ecx, esi; call sub_458b36 (unlock)
      return 1;                                           // 0x458a2e: mov eax, 0x1; 0x458a39: ret 0x4
    }

    // Port of sub_458b83 — PseudoC-result/sub_458b83.c; ghidra fcn.00458b83.c; disasm 0x458b83
    // vt+0x3c. __thiscall (ecx = this, @0x458b8c), 1 stack slot (ret 4): s0 read as int16 (movsx word). Spins until
    // the mutex is taken, then for every player slot of list +0x188 whose id (slot vt+0x44, byte) equals s0 calls
    // slot vt+0x54(0); unlocks. Returns the sub_458b36 (ReleaseMutex) result.
    deactivatePlayer(playerId: any): any {
      let eax: any;
      do {
        eax = this.lock();                            // 0x458b8e..0x458b90: mov ecx, esi; call sub_458b50
      } while (eax === 0);                                // 0x458b95..0x458b97: test eax, eax; je 0x458b8e
      const var_4 = this.field_0x188;                      // 0x458b9b..0x458ba1: lea ecx, [esi+0x188]; mov [ebp-0x4], ecx
      let ebx: any = var_4.navigate(4);                     // 0x458b99, 0x458ba4..0x458ba9: push 4; call sub_41f3c2; mov ebx, eax
      if (ebx !== 0) {                                    // 0x458bab..0x458bad: test ebx, ebx; jne 0x458bbf
        const edi = lo16s(playerId);                            // 0x458bbf: movsx edi, word [ebp+0x8]
        const var_8 = var_4;                              // 0x458bc3..0x458bc6: mov ecx, [ebp-0x4]; mov [ebp-0x8], ecx
        do {
          eax = ebx.getPlayerId();                    // 0x458bc9..0x458bcd: mov ecx, ebx; call [vt+0x44]
          eax = eax & 0xff;                               // 0x458bd0: movzx eax, al
          if (eax === edi) {                              // 0x458bd3..0x458bd5: cmp eax, edi; jne 0x458be0
            ebx.setInGame(0);                     // 0x458bd7..0x458bdd: push 0; mov ecx, ebx; call [vt+0x54]
          }
          ebx = var_8.navigate(5);                     // 0x458be0..0x458bea: push 5; mov ecx, [ebp-0x8]; call sub_41f3c2; mov ebx, eax
        } while (ebx !== 0);                              // 0x458bec..0x458bee: test ebx, ebx; jne 0x458bc9
        // 0x458bf0: jmp 0x458baf
      }
      eax = this.unlock();                              // 0x458baf..0x458bb1: mov ecx, esi; call sub_458b36
      return eax;                                         // 0x458bb6..0x458bbc: ret 0x4
    }

    // Port of sub_458bf2 — PseudoC-result/sub_458bf2.c; ghidra fcn.00458bf2.c; disasm 0x458bf2
    // vt+0x4c. __thiscall (ecx = this, spilled to [ebp-0x10] @0x458bfb), 1 stack slot (ret 4): s0 = SOCKADDR_IN*.
    // Returns the player slot of list +0x188 whose address (slot vt+0x3c = &slot+0x78) has the same sin_addr and
    // sin_port as s0, else 0.
    /** Return player slot whose SOCKADDR_IN address/port match, else 0. */
    findSlotByAddress(address: any): any {
      const var_4 = this.field_0x188;                   // 0x458c03..0x458c0c: mov ecx, [ebp-0x10]; add ecx, 0x188; mov [ebp-0x4], ecx
      let ebx: any = var_4.navigate(4);                     // 0x458c01, 0x458c0f..0x458c14: push 4; call sub_41f3c2; mov ebx, eax
      if (ebx === 0) {                                    // 0x458c16..0x458c18: test ebx, ebx; jne 0x458c25
        return 0;                                         // 0x458c1a: xor eax, eax; 0x458c22: ret 0x4
      }
      const var_8 = var_4;                                // 0x458c2b..0x458c2e: mov ecx, [ebp-0x4]; mov [ebp-0x8], ecx
      do {
        const esi = ebx.getAddress();                // 0x458c31..0x458c38: mov ecx, ebx; call [vt+0x3c]; mov esi, eax
        // 0x458c3a..0x458c42: mov ecx, [ebp-0xc]; mov ecx, [ecx]; cmp ecx, [esi+0x4]; jne 0x458c59
        if ((address.field_0x4 >>> 0) === (esi.field_0x4 >>> 0)) {
          // 0x458c44..0x458c4c: mov cx, word [edi+0x2]; cmp cx, word [esi+0x2]; jne 0x458c59
          if ((address.field_0x2 & 0xffff) === (esi.field_0x2 & 0xffff)) {
            return ebx;                                   // 0x458c4e: mov eax, ebx; 0x458c56: ret 0x4
          }
        }
        ebx = var_8.navigate(5);                       // 0x458c59..0x458c63: push 5; mov ecx, [ebp-0x8]; call sub_41f3c2; mov ebx, eax
      } while (ebx !== 0);                                // 0x458c65..0x458c67: test ebx, ebx; jne 0x458c31
      return 0;                                           // 0x458c69: jmp 0x458c1a; 0x458c1a: xor eax, eax; ret 0x4
    }

    // Port of sub_458c70 — PseudoC-result/sub_458c70.c; ghidra fcn.00458c70.c; disasm 0x458c70
    // vt+0x50. __thiscall (ecx = this, spilled to [ebp-0x8] @0x458c78), 1 stack slot (ret 4): s0 read as a byte
    // (`cmp al, byte [ebp+8]`). Returns the player slot of list +0x188 whose id (slot vt+0x44) equals s0, else 0.
    /** Return player slot with the given id byte, else 0. */
    findSlotById(playerId: any): any {
      const var_4 = this.field_0x188;                    // 0x458c7d..0x458c86: mov ecx, [ebp-0x8]; add ecx, 0x188; mov [ebp-0x4], ecx
      let ebx: any = var_4.navigate(4);                     // 0x458c7b, 0x458c89..0x458c8e: push 4; call sub_41f3c2; mov ebx, eax
      if (ebx === 0) {                                    // 0x458c90..0x458c92: test ebx, ebx; jne 0x458c9e
        return 0;                                         // 0x458c94: xor eax, eax; 0x458c9b: ret 0x4
      }
      const esi = var_4;                                  // 0x458c9e: mov esi, [ebp-0x4]
      do {
        const eax = ebx.getPlayerId();                // 0x458ca1..0x458ca5: mov ecx, ebx; call [vt+0x44]
        if ((eax & 0xff) === (playerId & 0xff)) {               // 0x458ca8..0x458cab: cmp al, byte [ebp+0x8]; jne 0x458cb7
          return ebx;                                     // 0x458cad: mov eax, ebx; 0x458cb4: ret 0x4
        }
        ebx = esi.navigate(5);                         // 0x458cb7..0x458cc0: push 5; mov ecx, esi; call sub_41f3c2; mov ebx, eax
      } while (ebx !== 0);                                // 0x458cc2..0x458cc4: test ebx, ebx; jne 0x458ca1
      return 0;                                           // 0x458cc6: jmp 0x458c94; 0x458c94: xor eax, eax; ret 0x4
    }

    // Port of sub_458cc8 — PseudoC-result/sub_458cc8.c; ghidra fcn.00458cc8.c; disasm 0x458cc8
    // vt+0x54. __thiscall (ecx = this), plain ret. Returns &this+0x188 (the player-slot CList).
    /** Return the embedded player-slot CList (+0x188). */
    getSlotList(): any {
      return this.field_0x188;                           // 0x458ccf..0x458cda: mov eax, [ebp-0x4]; add eax, 0x188; ret
    }

    // Port of sub_4595d0 — PseudoC-result/sub_4595d0.c; ghidra fcn.004595d0.c; disasm 0x4595d0
    // vt+0x18. __thiscall (ecx = this, @0x4595d9), plain ret. The receive/ack thread loop (thread proc sub_4584a0 calls
    // it). Sets +0x1a0 = 1 and loops while +0x1a0 != 0: under the mutex (sub_458b50 / sub_458b36) it sends the periodic
    // ping (every 1000 ms when +0x2c0 and more than one slot), dispatches received datagrams (sub_458a60), drains every
    // slot's queued input (vt+0x1c) and output (vt+0x10), resends unacknowledged packets (vt+0x28) and acks
    // (vt+0x8c timeout vs +0x114), runs sub_4593e5, drops timed-out slots (60000 ms, vt+0x48 sub_459bb0) and moves
    // in-sequence slots' packets to +0x178; then Sleep(10).
    // Returns eax = &this->field_0x1a0 (`mov eax, [ebp-0x4]` @0x459b02), an interior pointer (§12b fieldPtr).
    runThreadLoop(): any {
      let eax: any = 1;                                        // 0x4595dc: mov eax, 0x1
      this.field_0x1a0 = eax;                           // 0x4595e1..0x4595e4: mov [ecx+0x1a0], eax
      if (eax === 0) {                                    // 0x4595ea..0x4595ec: test eax, eax; je 0x459b0e (never taken)
        return eax;
      }
      // 0x4595f2..0x45962f: interior pointers kept in locals: [ebp-0x18] = &+0x2c0, [ebp-0x14] = &+0x2c4,
      // [ebp-0x10] = &+0x188, [ebp-0xc] = &+0x2a8, [ebp-0x8] = &+0x128, [ebp-0x4] = &+0x1a0. Every use dereferences them
      // as the scalar field, so the port reads/writes the field directly.
      const var_68 = localRef(0);                         // [ebp-0x68]: out-param of sub_458a60 and packet temp
      let var_64: any = 0;                                     // [ebp-0x64]: ping packet
      const var_60 = zeroInit({}, 'SOCKADDR_IN');         // [ebp-0x60..ebp-0x51]: SOCKADDR_IN local (decision X4)
      const var_50 = zeroInit({}, 'SOCKADDR_IN');         // [ebp-0x50..ebp-0x41]: SOCKADDR_IN local (decision X4)
      let var_40: any = 0;                                     // [ebp-0x40]: int16 count (always set @0x459aa0 before use)
      let var_24: any = 0;                                     // [ebp-0x24]
      let ebx: any = 0;
      let esi: any = 0;
      let edi: any = 0;
      do {
        // 0x459632..0x45963c: mov ecx, [ebp-0x6c]; call sub_458b50 (lock); test eax, eax; je 0x459afa
        if (this.lock() !== 0) {
          // 0x459642..0x459648: mov eax, [ebp-0x18]; cmp dword [eax], 0; je 0x4596dc
          // 0x45964e..0x459660: ecx = this + 0x188; call sub_414d80 (count); cmp ax, 0x1; jle 0x4596dc (signed 16-bit)
          // 0x459662..0x459678: call sub_408b87; edx = [this+0x2c4] + 0x3e8; cmp eax, edx; jle 0x4596dc (signed)
          if (this.field_0x2c0 !== 0 && lo16s(this.field_0x188.getCount()) > 1 &&
              (readTickCount() | 0) > ((this.field_0x2c4 + 0x3e8) | 0)) {
            var_64 = crtOperatorNew(0x134);                   // 0x45967a..0x459689: push 0x134; call operator new; mov [ebp-0x64], eax
            zeroInit(var_64, 'CPacketAck');               // decision X2: new memory is zero-filled
            if (var_64 !== 0) {                           // 0x459687 / 0x45968c: test eax, eax; je 0x459698
              var_64 = var_64.initPacketAck();                // 0x45968e..0x459695: mov ecx, eax; call sub_45a000; mov [ebp-0x64], eax
            }
            if (var_64 !== 0) {                           // 0x459698..0x45969c: cmp dword [ebp-0x64], 0; je 0x4596dc
              this.field_0x2c4 = readTickCount() | 0;      // 0x45969e..0x4596a6: call sub_408b87; mov ecx, [ebp-0x14]; mov [ecx], eax
              ebx = this.field_0x188.navigate(4);    // 0x4596a8..0x4596b2: push 4; ecx = [ebp-0x10]; call sub_41f3c2; mov ebx, eax
              if (ebx !== 0) {                            // 0x4596b4..0x4596b6: test ebx, ebx; jne 0x459b15
                // 0x459b15..0x459b21: esi = this + 0x2c4; edi = this + 0x188
                edi = this.field_0x188;
                do {
                  // 0x459b27..0x459b2d: push dword [esi]; mov ecx, ebx; call [vt+0xa4] (sub_45b2b0)
                  ebx.recordPingSent(this.field_0x2c4);
                  ebx = edi.navigate(5);               // 0x459b33..0x459b3c: push 5; mov ecx, edi; call sub_41f3c2; mov ebx, eax
                } while (ebx !== 0);                      // 0x459b3e..0x459b42: test ebx, ebx; jne 0x459b27; jmp 0x4596bc
              }
              // 0x4596bc..0x4596cc: push dword [this+0x2c4]; xor eax, eax; mov al, byte [this+0x2a8]; push eax;
              // mov ecx, [ebp-0x64]; call sub_442dd3
              var_64.buildPingRequest(u8(this.field_0x2a8), this.field_0x2c4);
              this.broadcastPacket(var_64);                 // 0x4596d1..0x4596d7: push dword [ebp-0x64]; mov ecx, [ebp-0x6c]; call sub_459340
            }
          }
          // 0x4596dc..0x4596ea: lea eax, [ebp-0x68]; push eax; mov ecx, [ebp-0x6c]; call sub_458a60; test eax, eax; je 0x459746
          if (this.receiveDatagram(var_68) !== 0) {
            do {
              // 0x4596ec..0x4596f8: lea eax, [ebp-0x50]; push eax; mov ecx, [ebp-0x68]; call sub_45a932; mov esi, eax
              esi = var_68.get().copyAddressTo(var_50);
              // 0x4596fa..0x459700: lea edi, [ebp-0x60]; movsd x4 (copy the 16-byte SOCKADDR_IN)
              var_60.field_0x0 = esi.field_0x0;
              var_60.field_0x2 = esi.field_0x2;
              var_60.field_0x4 = esi.field_0x4;
              var_60.field_0x8.set(esi.field_0x8);
              // 0x459701..0x45970a: lea eax, [ebp-0x60]; push eax; mov ecx, [ebp-0x6c]; call [vt+0x4c] (sub_458bf2)
              ebx = this.findSlotByAddress(var_60);  // 0x45970d: mov ebx, eax
              if (ebx === 0) {                            // 0x45970f..0x459711: test ebx, ebx; je 0x4599d5
                // 0x4599d5..0x4599df: mov ecx, [ebp-0x68]; call sub_45a110; test eax, eax; je 0x459727
                // 0x4599e5..0x4599f0: mov ecx, [ebp-0x68]; call sub_45a6b5; cmp eax, 0xa; jne 0x459727
                if (var_68.get().isAckControlMessage() !== 0 && var_68.get().parseControlType() === 0xa) {
                  this.dispatchControlPacket(var_68.get());       // 0x4599f6..0x4599fc: push dword [ebp-0x68]; mov ecx, [ebp-0x6c]; call sub_458ce0
                  // 0x459a01: jmp 0x459736
                } else if (var_68.get() !== 0) {          // 0x459727..0x45972b: cmp dword [ebp-0x68], 0; je 0x459736
                  var_68.get().vt0(1); // 0x45972d..0x459734: push 1; mov ecx, [ebp-0x68]; call [vt+0]
                }
              } else if ((ebx.isConnected() & 0xffff) !== 0) {
                // 0x459717..0x459721: mov ecx, ebx; call [vt+0x60] (sub_45b560); test ax, ax; jne 0x459a06
                ebx.receivePacket(var_68.get());       // 0x459a06..0x459a0d: push dword [ebp-0x68]; mov ecx, ebx; call [vt+0xc] (sub_45ae60)
                // 0x459a10: jmp 0x459736
              } else if (var_68.get() !== 0) {            // 0x459727..0x45972b: cmp dword [ebp-0x68], 0; je 0x459736
                var_68.get().vt0(1); // 0x45972d..0x459734: push 1; mov ecx, [ebp-0x68]; call [vt+0]
              }
              // 0x459736..0x459744: lea eax, [ebp-0x68]; push eax; mov ecx, [ebp-0x6c]; call sub_458a60; test eax, eax; jne 0x4596ec
            } while (this.receiveDatagram(var_68) !== 0);
          }
          // 0x459746..0x459751: eax = this + 0x188; mov [ebp-0x3c], eax; mov edi, eax
          edi = this.field_0x188;
          do {
            esi = 0;                                      // 0x459753: xor esi, esi
            ebx = this.field_0x188.navigate(4);      // 0x459755..0x45975f: push 4; ecx = [ebp-0x3c]; call sub_41f3c2; mov ebx, eax
            if (ebx !== 0) {                              // 0x459761..0x459763: test ebx, ebx; jne 0x459b47
              do {
                var_68.set(ebx.vt1c());        // 0x459b47..0x459b4e: mov ecx, ebx; call [vt+0x1c] (sub_45b030); mov [ebp-0x68], eax
                if (var_68.get() !== 0) {                 // 0x459b51..0x459b53: test eax, eax; je 0x459b97
                  esi = 1;                                // 0x459b55: mov esi, 0x1
                  // 0x459b5a..0x459b63: mov ecx, eax; call sub_45a110; test eax, eax; je 0x459b72
                  if (var_68.get().isAckControlMessage() !== 0) {
                    this.dispatchControlPacket(var_68.get());     // 0x459b65..0x459b6b: push dword [ebp-0x68]; mov ecx, [ebp-0x6c]; call sub_458ce0
                  // 0x459b72..0x459b7c: mov ecx, [ebp-0x68]; call sub_443197; test eax, eax; je 0x459b8b
                  } else if (var_68.get().isTextControlMessage() !== 0) {
                    this.routeMessagePacket(var_68.get());     // 0x459b7e..0x459b84: push dword [ebp-0x68]; mov ecx, [ebp-0x6c]; call sub_459154
                  } else {
                    // 0x459b8b..0x459b92: push dword [ebp-0x68]; push ebx; mov ecx, [ebp-0x6c]; call sub_459300
                    this.routeGamePacket(ebx, var_68.get());
                  }
                }
                ebx = edi.navigate(5);                 // 0x459b97..0x459ba0: push 5; mov ecx, edi; call sub_41f3c2; mov ebx, eax
              } while (ebx !== 0);                        // 0x459ba2..0x459baa: test ebx, ebx; je 0x459769; jmp 0x459b47
            }
          } while ((esi & 0xffff) !== 0);                 // 0x459769..0x45976c: test si, si; jne 0x459753
          // 0x45976e..0x459779: eax = this + 0x188; mov [ebp-0x38], eax; mov edi, eax
          edi = this.field_0x188;
          do {
            esi = 0;                                      // 0x45977b: xor esi, esi
            ebx = this.field_0x188.navigate(4);      // 0x45977d..0x459787: push 4; ecx = [ebp-0x38]; call sub_41f3c2; mov ebx, eax
            while (ebx !== 0) {                           // 0x459789..0x45978b: test ebx, ebx; je 0x459a97
              var_68.set(ebx.vt10());          // 0x459791..0x459798: mov ecx, ebx; call [vt+0x10] (sub_45acc6); mov [ebp-0x68], eax
              if (var_68.get() !== 0) {                   // 0x45979b..0x45979d: test eax, eax; je 0x4597bd
                esi = 1;                                  // 0x45979f: mov esi, 0x1
                // 0x4597a4..0x4597b0: push ebx; push eax; mov ecx, [ebp-0x6c]; call sub_459c60; test eax, eax; je 0x459a95
                if (this.transmitPacketToSlot(var_68.get(), ebx) === 0) {
                  esi = 0;                                // 0x459a95: xor esi, esi (falls into 0x459a97)
                  break;
                }
                ebx.vt14();                    // 0x4597b6..0x4597ba: mov ecx, ebx; call [vt+0x14] (sub_45b1e0)
              }
              ebx = edi.navigate(5);                   // 0x4597bd..0x4597c6: push 5; mov ecx, edi; call sub_41f3c2; mov ebx, eax
              // 0x4597c8..0x4597d0: test ebx, ebx; je 0x459a97; jmp 0x459791
            }
          } while ((esi & 0xffff) !== 0);                 // 0x459a97..0x459a9a: test si, si; jne 0x45977b
          var_40 = 0;                                     // 0x459aa0: mov word [ebp-0x40], 0x0
          ebx = this.field_0x188.navigate(4);        // 0x459aa6..0x459ab0: push 4; ecx = [ebp-0x10]; call sub_41f3c2; mov ebx, eax
          if (ebx !== 0) {                                // 0x459ab2..0x459ab4: test ebx, ebx; jne 0x4597d2
            // 0x4597d2..0x4597fb: [ebp-0x34] = &+0x114, [ebp-0x30] = &+0x2a8, [ebp-0x2c] = &+0x154, [ebp-0x28] = &+0x188
            do {
              // 0x4597fe..0x459808: mov ecx, ebx; call [vt+0x60] (sub_45b560); test ax, ax; je 0x45981a
              // 0x45980a..0x459814: mov ecx, ebx; call [vt+0x58] (sub_45b520); test ax, ax; je 0x45981a
              if ((ebx.isConnected() & 0xffff) !== 0 && (ebx.isInGame() & 0xffff) !== 0) {
                var_40 = i16(var_40 + 1);                 // 0x459816: inc word [ebp-0x40]
              }
              // 0x45981a..0x459829: push dword [ebp-0x6c]; mov ecx, ebx; call [vt+0x28] (sub_45ace0); test eax, eax;
              // mov [ebp-0x68], eax; jne 0x459a15
              var_68.set(ebx.findPacketToResend(this));
              if (var_68.get() !== 0) {
                // 0x459a15..0x459a21: esi = this + 0x2a8; edi = this + 0x13c (both only dereferenced below)
                do {
                  eax = ebx.getAckSequence();            // 0x459a27..0x459a2b: mov ecx, ebx; call [vt+0x48] (sub_45b4c0)
                  var_68.get().setAckNumber(eax);          // 0x459a2e..0x459a32: push eax; mov ecx, [ebp-0x68]; call sub_45b3d0
                  var_68.get().incrementResendCount();               // 0x459a37..0x459a3a: mov ecx, [ebp-0x68]; call sub_45b3f0
                  // 0x459a3f..0x459a48: mov ecx, ebx; call [vt+0x44] (sub_45b250); cmp al, byte [esi]; je 0x459a4c
                  if ((ebx.getPlayerId() & 0xff) !== u8(this.field_0x2a8)) {
                    this.field_0x13c = (this.field_0x13c + 1) | 0; // 0x459a4a: inc dword [edi]
                  }
                  // 0x459a4c..0x459a5a: push ebx; push dword [ebp-0x68]; mov ecx, [ebp-0x6c]; call sub_459c60; test eax, eax; je 0x459a63
                  if (this.transmitPacketToSlot(var_68.get(), ebx) !== 0) {
                    ebx.touchSendTime();                // 0x459a5c..0x459a60: mov ecx, ebx; call [vt+0x18] (sub_45b1c7)
                  }
                  // 0x459a63..0x459a72: push dword [ebp-0x6c]; mov ecx, ebx; call [vt+0x28]; test eax, eax;
                  // mov [ebp-0x68], eax; jne 0x459a27
                  var_68.set(ebx.findPacketToResend(this));
                } while (var_68.get() !== 0);             // 0x459a74: jmp 0x45982f
              }
              // 0x45982f..0x459849: call sub_408b87; push eax; mov ecx, ebx; call [vt+0x8c] (sub_45b680); mov ecx, eax;
              // mov eax, [ebp-0x34]; add ecx, [eax]; pop eax; cmp eax, ecx; jle 0x4598ba (signed)
              const tick = readTickCount();
              const ecx_ = (ebx.getLastSendTime() + this.field_0x114) | 0;
              if ((tick | 0) > ecx_) {
                esi = crtOperatorNew(0x134);                  // 0x45984b..0x459858: push 0x134; call operator new; mov esi, eax
                zeroInit(esi, 'CPacketAck');              // decision X2: new memory is zero-filled
                if (esi !== 0) {                          // 0x45985a..0x45985c: test esi, esi; je 0x459867
                  esi = esi.initPacketAck();                  // 0x45985e..0x459865: mov ecx, esi; call sub_45a000; mov esi, eax
                }
                var_68.set(esi);                          // 0x459867: mov [ebp-0x68], esi
                eax = ebx.getAckSequence();              // 0x45986a..0x45986e: mov ecx, ebx; call [vt+0x48] (sub_45b4c0)
                // 0x459871..0x45987c: push eax; mov ecx, [ebp-0x30]; push dword [ecx]; push 0; mov ecx, [ebp-0x68];
                // call sub_45a8e4. The dword push of +0x2a8 is a char argument (callee reads the low byte; decision X1).
                var_68.get().setHeader(0, this.field_0x2a8, eax);
                // 0x459881..0x45988d: mov ecx, ebx; call [vt+0x44] (sub_45b250); mov ecx, [ebp-0x30]; cmp al, byte [ecx]; je 0x459894
                if ((ebx.getPlayerId() & 0xff) !== u8(this.field_0x2a8)) {
                  this.field_0x154 = (this.field_0x154 + 1) | 0; // 0x45988f..0x459892: mov eax, [ebp-0x2c]; inc dword [eax]
                }
                // 0x459894..0x4598a2: push ebx; push dword [ebp-0x68]; mov ecx, [ebp-0x6c]; call sub_459c60; test eax, eax; je 0x4598ab
                if (this.transmitPacketToSlot(var_68.get(), ebx) !== 0) {
                  ebx.touchSendTime();                  // 0x4598a4..0x4598a8: mov ecx, ebx; call [vt+0x18] (sub_45b1c7)
                }
                if (var_68.get() !== 0) {                 // 0x4598ab..0x4598af: cmp dword [ebp-0x68], 0; je 0x4598ba
                  var_68.get().vt0(1); // 0x4598b1..0x4598b8: push 1; mov ecx, [ebp-0x68]; call [vt+0]
                }
              }
              ebx = this.field_0x188.navigate(5);    // 0x4598ba..0x4598c4: push 5; ecx = [ebp-0x28]; call sub_41f3c2; mov ebx, eax
            } while (ebx !== 0);                          // 0x4598c6..0x4598ce: test ebx, ebx; jne 0x4597fe; jmp 0x459aba
          }
          this.advanceTurnIfAllReady();                             // 0x459aba..0x459abd: mov ecx, [ebp-0x6c]; call sub_4593e5
          ebx = this.field_0x188.navigate(4);        // 0x459ac2..0x459acc: push 4; ecx = [ebp-0x10]; call sub_41f3c2; mov ebx, eax
          if (ebx !== 0) {                                // 0x459ace..0x459ad0: test ebx, ebx; jne 0x4598d3
            var_24 = (i16(var_40) - 1) | 0;               // 0x4598d3..0x4598d8: movsx ecx, word [ebp-0x40]; dec ecx; mov [ebp-0x24], ecx
            // 0x4598db..0x4598f9: [ebp-0x20] = &+0x178; edi = this + 0x188; [ebp-0x1c] = &+0x2a9
            edi = this.field_0x188;
            do {
              // 0x4598fc..0x459906: mov ecx, ebx; call [vt+0x60] (sub_45b560); test ax, ax; je 0x459927
              if ((ebx.vt60() & 0xffff) !== 0) {
                // 0x459908..0x459921: call sub_408b87; push eax; mov ecx, ebx; call [vt+0x88] (sub_45b264);
                // lea ecx, [eax+0xea60]; pop eax; cmp eax, ecx; jg 0x459a79 (signed)
                const t = readTickCount();
                const lim = (ebx.vt88() + 0xea60) | 0;
                if ((t | 0) > lim) {
                  // 0x459a79..0x459a82: mov ecx, [ebp-0x1c]; push dword [ecx]; mov ecx, ebx; call [vt+0x68] (sub_45b5a0).
                  // The dword push of +0x2a9 also covers +0x2aa..+0x2ac; the callee reads the low byte (decision X1).
                  ebx.vt68(this.field_0x2a9);
                  // 0x459a85..0x459a8d: push 0; push ebx; mov ecx, [ebp-0x6c]; call [vt+0x48] (sub_459bb0)
                  this.dropPlayer(ebx, 0);
                  // 0x459a90: jmp 0x4599bd
                  ebx = edi.navigate(5);               // 0x4599bd..0x4599c6: push 5; mov ecx, edi; call sub_41f3c2; mov ebx, eax
                  continue;                               // 0x4599c8..0x4599ca: test ebx, ebx; jne 0x4598fc
                }
              }
              // 0x459927..0x459931: mov ecx, ebx; call [vt+0x60]; test ax, ax; jne 0x4599bd
              // 0x459937..0x459942: mov ecx, ebx; call [vt+0x6c] (sub_45b5c0); cwde; cmp eax, [ebp-0x24]; jl 0x4599bd
              // 0x459944..0x459957: mov ecx, ebx; call [vt+0x64] (sub_45b580); movsx ecx, byte [this+0x2a9]; cmp eax, ecx; jne 0x4599bd
              if ((ebx.vt60() & 0xffff) !== 0 || i16(ebx.vt6c()) < var_24 ||
                  (ebx.vt64() | 0) !== i8(this.field_0x2a9)) {
                ebx = edi.navigate(5);                 // 0x4599bd..0x4599c6: push 5; mov ecx, edi; call sub_41f3c2; mov ebx, eax
              } else {
                esi = crtOperatorNew(0x10c);                  // 0x459959..0x459966: push 0x10c; call operator new; mov esi, eax
                zeroInit(esi, 'CPacket');                 // decision X2: new memory is zero-filled
                if (esi !== 0) {                          // 0x459968..0x45996a: test esi, esi; je 0x459975
                  esi = esi.initPacket();                  // 0x45996c..0x459973: mov ecx, esi; call sub_442b70; mov esi, eax
                }
                const a80 = ebx.vt80();        // 0x459975..0x45997f: mov ecx, ebx; call [vt+0x80] (sub_45b640); push eax
                // 0x459980..0x45998a: mov ecx, ebx; call [vt+0x44] (sub_45b250); movzx eax, al; push eax
                const a44 = ebx.vt44() & 0xff;
                esi.writeValuePairMessage(a44, a80);                // 0x45998b..0x45998d: mov ecx, esi; call sub_4430f8
                this.field_0x178.insertItem(8, esi);   // 0x459992..0x459998: push esi; push 8; ecx = [ebp-0x20]; call sub_41f3e0
                edi.removeCurrent();                          // 0x45999d..0x45999f: mov ecx, edi; call sub_41f670 (remove at cursor)
                if (ebx !== 0) {                          // 0x4599a4..0x4599a6: test ebx, ebx; je 0x4599b0
                  ebx.vt0(1);                // 0x4599a8..0x4599ae: push 1; mov ecx, ebx; call [vt+0] (sub_45b440)
                }
                ebx = edi.navigate(4);                 // 0x4599b0..0x4599bb: push 4; mov ecx, edi; call sub_41f3c2; mov ebx, eax; jmp 0x4599c8
              }
            } while (ebx !== 0);                          // 0x4599c8..0x4599d0: test ebx, ebx; jne 0x4598fc; jmp 0x459ad6
          }
          // 0x459ad6..0x459ae8: call sub_408b87; ecx = [this+0x128] + 0x493e0; cmp eax, ecx; jle 0x459af2 (signed)
          if ((readTickCount() | 0) > ((this.field_0x128 + 0x493e0) | 0)) {
            this.resetStats();                  // 0x459aea..0x459aef: mov ecx, [ebp-0x6c]; call [vt+0x60] (sub_459ec0)
          }
          this.unlock();                             // 0x459af2..0x459af5: mov ecx, [ebp-0x6c]; call sub_458b36 (unlock)
        }
        Sleep(0xa);                                       // 0x459afa..0x459afc: push 0xa; call [0x401f14] (Sleep)
        // 0x459b02..0x459b08: mov eax, [ebp-0x4]; cmp dword [eax], 0; jne 0x459632
      } while (this.field_0x1a0 !== 0);
      return fieldPtr(this, 0x1a0);                     // eax = &this->field_0x1a0; 0x459b0e..0x459b14: ret
    }

    // Port of sub_459bb0 — PseudoC-result/sub_459bb0.c; ghidra fcn.00459bb0.c; disasm 0x459bb0
    // vt+0x48. __thiscall (ecx = this, @0x459bb6), 2 stack slots (ret 8): s0 = CNetPlayerSlot, s1 = value for the
    // slot's vt+0x84. Marks the slot (vt+0x5c(0), vt+0x84(s1)); if this player's own slot (vt+0x50 sub_458c70 with id
    // +0x2a8) is ready (vt+0x58), broadcasts a CPacketAck built by sub_45a1d0(slot id, +0x2a9, s1). Then deletes every
    // packet the slot still delivers (vt+0x24). Returns eax = 0 (the last vt+0x24 result).
    /** Disconnect slot, broadcast drop notice, discard its pending turn packets. */
    dropPlayer(slot: any, reason: any): any {
      let ebx: any = this;                                      // 0x459bb6: mov ebx, ecx
      slot.vt5c(0);                           // 0x459bbb..0x459bc1: push 0; mov ecx, esi; call [vt+0x5c] (sub_45b540)
      slot.vt84(reason);                          // 0x459bc4..0x459bcb: push dword [ebp+0xc]; mov ecx, esi; call [vt+0x84] (sub_45b660)
      // 0x459bd1..0x459bdb: push dword [ebx+0x2a8]; mov ecx, ebx; call [vt+0x50] (sub_458c70). The dword push of +0x2a8
      // is a char argument (decision X1).
      let edi: any = ebx.findSlotById(ebx.field_0x2a8);   // 0x459bde: mov edi, eax
      // 0x459be0..0x459be2: test edi, edi; je 0x459c2c
      // 0x459be4..0x459bee: mov ecx, edi; call [vt+0x58] (sub_45b520); test ax, ax; je 0x459c2c
      if (edi !== 0 && (edi.isInGame() & 0xffff) !== 0) {
        edi = crtOperatorNew(0x134);                          // 0x459bf0..0x459bfd: push 0x134; call operator new; mov edi, eax
        zeroInit(edi, 'CPacketAck');                      // decision X2: new memory is zero-filled
        if (edi !== 0) {                                  // 0x459bff..0x459c01: test edi, edi; je 0x459c0c
          edi = edi.initPacketAck();                          // 0x459c03..0x459c0a: mov ecx, edi; call sub_45a000; mov edi, eax
        }
        // 0x459c0c..0x459c0f: push dword [ebp+0xc]; push dword [ebx+0x2a9] — left on the stack across the vt+0x44 call
        // (sub_45b250 takes no stack slot) and consumed by sub_45a1d0 as s1/s2 (§7a stack sharing). The dword push of
        // +0x2a9 also covers +0x2aa..+0x2ac; sub_45a1d0 reads its low byte (movsx byte [ebp+0xc] @0x45a1ec; decision X1).
        const eax = slot.vt44();                // 0x459c15..0x459c19: mov ecx, esi; call [vt+0x44] (sub_45b250)
        edi.buildPlayerDroppedNotice(eax, ebx.field_0x2a9, reason);        // 0x459c1c..0x459c1f: push eax; mov ecx, edi; call sub_45a1d0
        ebx.broadcastPacket(edi);                             // 0x459c24..0x459c27: push edi; mov ecx, ebx; call sub_459340
      }
      let eax: any = slot.vt24();                    // 0x459c2c..0x459c30: mov ecx, esi; call [vt+0x24] (sub_45b0f3)
      ebx = eax;                                          // 0x459c33: mov ebx, eax
      while (ebx !== 0) {                                 // 0x459c35..0x459c37: test ebx, ebx; je 0x459c52
        if (ebx !== 0) {                                  // 0x459c39..0x459c3b: test ebx, ebx; je 0x459c45
          ebx.vt0(1);                        // 0x459c3d..0x459c43: push 1; mov ecx, ebx; call [vt+0]
        }
        eax = slot.vt24();                      // 0x459c45..0x459c49: mov ecx, esi; call [vt+0x24]
        ebx = eax;                                        // 0x459c4c: mov ebx, eax
      }                                                   // 0x459c4e..0x459c50: test ebx, ebx; jne 0x459c39
      return eax;                                         // 0x459c52..0x459c56: ret 0x8
    }

    // Port of sub_459dc0 — PseudoC-result/sub_459dc0.c; ghidra fcn.00459dc0.c; disasm 0x459dc0
    // vt+0x24 (Stop). __thiscall (ecx = this, @0x459dc4), plain ret. If the thread loop runs (+0x1a0), clears the flag
    // and waits 5000 ms for the thread handle +0x110; on WAIT_FAILED logs "CCUDPGameCommunication::Stop wait failed"
    // (0x48de08) with GetLastError via sub_437280.
    stop(): any {
      if (this.field_0x1a0 !== 0) {                        // 0x459dc6..0x459dcd: cmp dword [ebx+0x1a0], 0; je 0x459e03
        this.field_0x1a0 = 0;                              // 0x459dcf: mov dword [ebx+0x1a0], 0x0
        // 0x459dd9..0x459de4: push 0x1388; push dword [ebx+0x110]; call [0x401ed4] (WaitForSingleObject)
        const eax = WaitForSingleObject(this.field_0x110, 0x1388);
        if ((eax | 0) === -1) {                           // 0x459dea..0x459ded: cmp eax, -0x1; jne 0x459e03
          // 0x459def..0x459dfb: call [0x401ed8] (GetLastError); push eax; push 0x48de08; call sub_437280; add esp, 0x8
          appendErrorLog(0x48de08, GetLastError());
        }
      }
      return;                                             // eax not set: original returns caller's stale eax (_abi.json "none")
    }

    // Port of sub_459e06 — PseudoC-result/sub_459e06.c; ghidra fcn.00459e06.c; disasm 0x459e06
    // vt+0x28 (send). __thiscall (ecx = this, @0x459e0b), 1 stack slot (ret 4): s0 = packet. Under the mutex, wraps s0
    // in a new CPacketAck (sub_45a9d0) and broadcasts it (sub_459340). Returns 1, or 0 if the lock failed.
    sendPacket(packet: any): any {
      // 0x459e0d..0x459e16: mov ecx, esi; call sub_458b50 (lock); test eax, eax; je 0x459e58
      if (this.lock() === 0) {
        return 0;                                         // 0x459e58: xor eax, eax; 0x459e5d: ret 0x4
      }
      let ebx: any = crtOperatorNew(0x134);                        // 0x459e18..0x459e25: push 0x134; call operator new; mov ebx, eax
      zeroInit(ebx, 'CPacketAck');                        // decision X2: new memory is zero-filled
      if (ebx !== 0) {                                    // 0x459e27..0x459e29: test ebx, ebx; je 0x459e34
        ebx = ebx.initPacketAck();                            // 0x459e2b..0x459e32: mov ecx, ebx; call sub_45a000; mov ebx, eax
      }
      ebx.assignPayloadFrom(packet);                                // 0x459e34..0x459e39: push dword [ebp+0x8]; mov ecx, ebx; call sub_45a9d0
      this.broadcastPacket(ebx);                               // 0x459e3e..0x459e41: push ebx; mov ecx, esi; call sub_459340
      this.unlock();                                    // 0x459e46..0x459e48: mov ecx, esi; call sub_458b36 (unlock)
      return 1;                                           // 0x459e4d: mov eax, 0x1; 0x459e55: ret 0x4
    }

    // Port of sub_459e60 — PseudoC-result/sub_459e60.c; ghidra fcn.00459e60.c; disasm 0x459e60
    // vt+0x2c. __thiscall (ecx = this, @0x459e64), 2 stack slots (ret 8): s0 = index (low word, signed), s1 = value.
    // Stores s1 into the int32[3] array +0x118 when index < 3 (signed 16-bit compare). _abi.json returns "ax-only".
    setRetryTimeout(index: any, ms: any): any {
      const ax = lo16s(index);                               // 0x459e67: mov ax, word [ebp+0x8]
      if (ax < 0x3) {                                     // 0x459e6b..0x459e6f: cmp ax, 0x3; jge 0x459e81 (signed)
        // 0x459e71..0x459e7a: mov ecx, [ebp+0xc]; movsx edx, ax; mov eax, [ebp-0x4]; mov [eax+4*edx+0x118], ecx
        // UNVERIFIED: a negative index writes before the array (original writes into +0x114/+0x110/...); the typed
        // array ignores it.
        this.field_0x118[ax] = ms | 0;
        // UNVERIFIED: ax here is the low word of the object address (mov eax, [ebp-0x4] @0x459e77), not representable;
        // the port returns the object. No caller reads it (vt+0x2c sites 0x41c36e..0x41ce34 discard eax).
        return this;
      }
      return ax & 0xffff;                                 // ax = low word of s0; 0x459e81..0x459e84: ret 0x8
    }

    // Port of sub_459e87 — PseudoC-result/sub_459e87.c; ghidra fcn.00459e87.c; disasm 0x459e87
    // vt+0x58. __thiscall (ecx = this, @0x459e8b), 1 stack slot (ret 4): s0 = index (low word, signed). Returns
    // element [index] of the int32[3] array +0x118 when index < 2 (signed 16-bit compare), else element [2] (+0x120).
    /** Return resend timeout for retry index, clamped to entry 2. */
    getRetryTimeout(index: any): any {
      const ax = lo16s(index);                               // 0x459e8e: mov ax, word [ebp+0x8]
      if (ax < 0x2) {                                     // 0x459e92..0x459e96: cmp ax, 0x2; jge 0x459eab (signed)
        // 0x459e98..0x459e9e: movsx ecx, ax; mov eax, [ebp-0x4]; mov eax, [eax+4*ecx+0x118]
        // UNVERIFIED: a negative index reads before the array (+0x114/+0x110/... in the original); the typed array
        // yields no element there.
        return this.field_0x118[ax];                     // 0x459ea8: ret 0x4
      }
      return this.field_0x118[2];                        // 0x459eab..0x459eae: mov eax, [eax+0x120]; 0x459eb7: ret 0x4
    }

    // Port of sub_459ec0 — PseudoC-result/sub_459ec0.c; ghidra fcn.00459ec0.c; disasm 0x459ec0
    // vt+0x60. __thiscall (ecx = this, @0x459ec4), plain ret. Resets the statistics: +0x128 = GetTickCount, +0x12c..+0x144,
    // +0x14c, +0x154 = 0; state +0x150 1 → 2. Returns eax = 0.
    /** Reset traffic statistics and start time; state 1 becomes 2. */
    resetStats(): any {
      this.field_0x128 = readTickCount() | 0;                 // 0x459ec6..0x459ecb: call sub_408b87; mov [ebx+0x128], eax
      const eax = 0;                                      // 0x459ed1: xor eax, eax
      this.field_0x12c = eax;                              // 0x459ed3: mov [ebx+0x12c], eax
      this.field_0x130 = eax;                              // 0x459ed9: mov [ebx+0x130], eax
      this.field_0x134 = eax;                              // 0x459edf: mov [ebx+0x134], eax
      this.field_0x138 = eax;                              // 0x459ee5: mov [ebx+0x138], eax
      this.field_0x13c = eax;                              // 0x459eeb: mov [ebx+0x13c], eax
      this.field_0x140 = eax;                              // 0x459ef1: mov [ebx+0x140], eax
      this.field_0x144 = eax;                              // 0x459ef7: mov [ebx+0x144], eax
      this.field_0x14c = eax;                              // 0x459efd: mov [ebx+0x14c], eax
      this.field_0x154 = eax;                              // 0x459f03: mov [ebx+0x154], eax
      if (this.field_0x150 === 1) {                        // 0x459f09..0x459f10: cmp dword [ebx+0x150], 0x1; jne 0x459f1c
        this.field_0x150 = 2;                              // 0x459f12: mov dword [ebx+0x150], 0x2
      }
      return eax;                                         // 0x459f1c..0x459f1e: ret
    }

    // Port of sub_459f20 — PseudoC-result/sub_459f20.c; ghidra fcn.00459f20.c; disasm 0x459f20
    // vt+0x30. __thiscall (ecx = this, @0x459f24), 1 stack slot (ret 4): s0 → +0x114. eax at return = s0.
    setKeepAliveInterval(ms: any): any {
      this.field_0x114 = ms | 0;                         // 0x459f27..0x459f2d: mov eax, [ebp+0x8]; mov ecx, [ebp-0x4]; mov [ecx+0x114], eax
      return ms;                                          // 0x459f33..0x459f36: ret 0x4
    }

    // Port of sub_459f40 — PseudoC-result/sub_459f40.c; ghidra fcn.00459f40.c; disasm 0x459f40
    // vt+0x38. __thiscall (ecx = this, @0x459f44), 1 stack slot (ret 4): s0 → +0x124. eax at return = s0.
    setSendWindow(count: any): any {
      this.field_0x124 = count | 0;                         // 0x459f47..0x459f4d: mov eax, [ebp+0x8]; mov ecx, [ebp-0x4]; mov [ecx+0x124], eax
      return count;                                          // 0x459f53..0x459f56: ret 0x4
    }

    // Port of sub_459f60 — PseudoC-result/sub_459f60.c; ghidra fcn.00459f60.c; disasm 0x459f60
    // vt+0x5c. __thiscall (ecx = this, @0x459f64), plain ret. Returns +0x124.
    /** Return max unacknowledged packets in flight (+0x124). */
    getSendWindow(): any {
      return this.field_0x124;                           // 0x459f67..0x459f6a: mov eax, [ebp-0x4]; mov eax, [eax+0x124]
    }

    // Port of sub_459f74 — PseudoC-result/sub_459f74.c; ghidra fcn.00459f74.c; disasm 0x459f74
    // vt+0x04. __thiscall (ecx = this, @0x459f79), plain ret. Returns the max-player word +0x2bc read under the mutex
    // (zero-extended into esi = 2's upper half), or 2 if the lock failed.
    getMaxPlayers(): any {
      let esi: any = 2;                                        // 0x459f7b: mov esi, 0x2
      // 0x459f80..0x459f89: mov ecx, ebx; call sub_458b50 (lock); test eax, eax; je 0x459f99
      if (this.lock() !== 0) {
        esi = setLo16(esi, this.field_0x2bc);              // 0x459f8b: mov si, word [ebx+0x2bc]
        this.unlock();                                  // 0x459f92..0x459f94: mov ecx, ebx; call sub_458b36 (unlock)
      }
      return esi;                                         // 0x459f99: mov eax, esi; 0x459f9e: ret
    }

    // Port of sub_459fa0 — PseudoC-result/sub_459fa0.c; ghidra fcn.00459fa0.c; disasm 0x459fa0
    // vt+0x34. __thiscall (ecx = this, @0x459fa4), 1 stack slot (ret 4): s0 = max players (low word) → word +0x2bc,
    // stored under the mutex. Returns eax: 0 if the lock failed, else sub_458b36's result.
    setMaxPlayers(count: any): any {
      let eax: any = this.lock();                          // 0x459fa6..0x459fa8: mov ecx, ebx; call sub_458b50 (lock)
      if (eax !== 0) {                                    // 0x459fad..0x459faf: test eax, eax; je 0x459fc3
        this.field_0x2bc = lo16s(count);                      // 0x459fb1..0x459fb5: mov ax, word [ebp+0x8]; mov word [ebx+0x2bc], ax
        eax = this.unlock();                            // 0x459fbc..0x459fbe: mov ecx, ebx; call sub_458b36 (unlock)
      }
      return eax;                                         // 0x459fc3..0x459fc5: ret 0x4
    }

    // Port of sub_459fc8 — PseudoC-result/sub_459fc8.c; ghidra fcn.00459fc8.c; disasm 0x459fc8
    // vt+0x08. __thiscall (ecx = this, @0x459fcd), 1 stack slot (ret 4): s0 = player id. Looks up the slot through
    // vt+0x50 (sub_458c70); returns 0 if none, else the slot's vt+0xac (sub_45b275, average round-trip).
    getPlayerPing(playerId: any): any {
      // 0x459fd0..0x459fd8: push dword [ebp+0x8]; mov ecx, [ebp-0x4]; mov eax, [ecx]; call [eax+0x50] (sub_458c70)
      const ebx = this.findSlotById(playerId);          // 0x459fdb: mov ebx, eax
      if (ebx === 0) {                                    // 0x459fdd..0x459fdf: test ebx, ebx; jne 0x459fea
        return 0;                                         // 0x459fe1: xor eax, eax; 0x459fe7: ret 0x4
      }
      return ebx.getAverageRoundTrip();                       // 0x459fea..0x459fee: mov ecx, ebx; call [eax+0xac]; 0x459ff8: ret 0x4
    }

    // Port of sub_45b3a0 — PseudoC-result/sub_45b3a0.c; ghidra fcn.0045b3a0.c; disasm 0x45b3a0
    // vt+0x00 (deleting dtor). __thiscall (ecx = this, @0x45b3a4), 1 stack slot (ret 4): s0 = flags (bit 0 = free).
    // Runs the dtor sub_458364 and, if (s0 & 1), operator delete. Returns this.
    destroy(flags: any): any {
        this.destructCUDPGameCommunication();                                  // 0x45b3aa..0x45b3ac: mov ecx, ebx; call sub_458364 (dtor)
        if ((flags & 0x1) !== 0) {                           // 0x45b3b1..0x45b3b5: test byte [ebp+0x8], 0x1; je 0x45b3c0
          crtOperatorDelete(this);                                // 0x45b3b7..0x45b3bd: push ebx; call sub_46af0c (operator delete); add esp, 0x4
        }
      return this;                                         // 0x45b3c0: mov eax, ebx; 0x45b3c4: ret 0x4
    }

    // Port of sub_458a60 — PseudoC-result/sub_458a60.c; ghidra fcn.00458a60.c; disasm 0x458a60
    // __thiscall (ecx = this, @0x458a6c), 1 stack slot (ret 4): s0 = CPacketAck** out-param (ref). Callers:
    // sub_4595d0 (2 sites). recvfrom() one datagram (up to 0x10a bytes) into a new CPacketAck (*s0) tagged with the
    // sender address; header = dword [0..3], byte [4], dword [5..8] (sub_45a8e4), payload from byte 9. Datagrams
    // whose byte [4] differs from the own player id (+0x2a8) add (length + 0x14) to +0x12c and count in +0x138.
    // Returns 1 when a packet was produced, else 0.
    /** recvfrom one datagram into a new CPacketAck (*outPacket), updating receive stats; returns 1/0. */
    receiveDatagram(outPacket: any): any {
      const var_8 = localRef(0x10);                       // 0x458a6e: mov dword [ebp-0x8], 0x10 (fromlen)
      const var_18 = zeroInit({}, 'SOCKADDR_IN');         // [ebp-0x18..ebp-0x9]: sender SOCKADDR_IN (decision X4)
      const var_124 = new Uint8Array(0x10a);              // [ebp-0x124..ebp-0x1b]: receive buffer (§12c)
      // 0x458a75..0x458a8e: lea ecx, [ebp-0x8]; push ecx; lea ecx, [ebp-0x18]; push ecx; push 0; push 0x10a;
      // lea ecx, [ebp-0x124]; push ecx; push [ebx+0x4]; call 0x472c3e (recvfrom)
      let eax: any = Ordinal_WSOCK32_17(this.field_0x4, var_124, 0x10a, 0, var_18, var_8);
      const esi = eax | 0;                                // 0x458a93: mov esi, eax
      if (esi <= 0) {                                     // 0x458a95..0x458a99: xor ecx, ecx; cmp esi, ecx; jle 0x458acc (signed)
        return 0;                                         // 0x458acc: xor eax, eax; 0x458ad4: ret 0x4
      }
      // 0x458a9b..0x458aa5: push 0x134; call sub_46a378 (operator new); add esp, 4; mov edi, eax
      let edi: any = crtOperatorNew(0x134);
      zeroInit(edi, 'CPacketAck');                        // decision X2: new memory is zero-filled (ctor sub_45a050)
      if (edi !== 0) {                                    // 0x458aaa..0x458aac: test edi, edi; je 0x458ac3
        // 0x458aae..0x458abc: push [ebp-0xc]; push [ebp-0x10]; push [ebp-0x14]; push [ebp-0x18]; mov ecx, edi;
        // call sub_45a050 (ret 0x10). s0..s3 = the sender SOCKADDR_IN by value (4 dwords).
        edi = edi.initPacketAckFromAddr(pack16(var_18.field_0x0, var_18.field_0x2), var_18.field_0x4 | 0,
          rd32(var_18.field_0x8, 0), rd32(var_18.field_0x8, 4));
        // 0x458ac1: mov edi, eax
      }
      outPacket.set(edi);                                        // 0x458ac3..0x458ac6: mov ecx, [ebp+0x8]; mov [ecx], edi
      if (edi === 0) {                                    // 0x458ac8..0x458aca: test edi, edi; jne 0x458ad7
        return 0;                                         // 0x458acc: xor eax, eax; 0x458ad4: ret 0x4
      }
      const dl = var_124[4];                              // 0x458ad7: mov dl, byte [ebp-0x120]
      const var_4 = dl;                                   // 0x458add: mov byte [ebp-0x4], dl
      // 0x458ae0..0x458aef: push dword [ebp-0x11f]; push edx; push dword [ebp-0x124]; mov ecx, edi; call sub_45a8e4.
      // s1 is edx with dl = byte [4]; its upper bytes are whatever sub_45a050 left in edx, and sub_45a8e4 reads only
      // the low byte (0x45a8f2 `mov al, byte [ebp+0xc]`), so the byte is passed (decision X1).
      edi.setHeader(rd32(var_124, 0), dl, rd32(var_124, 5));
      if (esi > 9) {                                      // 0x458af4..0x458af7: cmp esi, 0x9; jle 0x458b0e (signed)
        // 0x458af9..0x458b09: lea ecx, [esi-0x9]; push ecx; lea ecx, [ebp-0x11b]; push ecx; mov ecx, [ebp+0x8];
        // mov ecx, [ecx]; call sub_443150
        outPacket.get().setPayloadBytes(var_124.subarray(9), (esi - 9) | 0);
      }
      const cl = this.field_0x2a8;                         // 0x458b0e: mov cl, byte [ebx+0x2a8]
      if ((cl & 0xff) !== (var_4 & 0xff)) {               // 0x458b14..0x458b17: cmp cl, byte [ebp-0x4]; je 0x458b28
        this.field_0x12c = (this.field_0x12c + ((esi + 0x14) | 0)) | 0; // 0x458b19..0x458b1c: lea ecx, [esi+0x14]; add [ebx+0x12c], ecx
        this.field_0x138 = (this.field_0x138 + 1) | 0;      // 0x458b22: inc dword [ebx+0x138]
      }
      return 1;                                           // 0x458b28: mov eax, 0x1; 0x458b33: ret 0x4
    }

    // Port of sub_458b36 — PseudoC-result/sub_458b36.c; ghidra fcn.00458b36.c; disasm 0x458b36
    // __thiscall (ecx = this), plain ret. Unlock: ReleaseMutex(+0x10c); returns its result.
    /** Releases the comm mutex (+0x10c); returns ReleaseMutex's result. */
    unlock(): any {
      // 0x458b3d..0x458b46: mov eax, [ebp-0x4]; push [eax+0x10c]; call [0x401ed0] (ReleaseMutex)
      const eax = ReleaseMutex(this.field_0x10c);
      return eax;                                         // 0x458b4c..0x458b4f: ret
    }

    // Port of sub_458b50 — PseudoC-result/sub_458b50.c; ghidra fcn.00458b50.c; disasm 0x458b50
    // __thiscall (ecx = this), plain ret. Lock: returns 1 if the mutex +0x10c exists and WaitForSingleObject(+0x10c,
    // 0x9c4 ms) returned WAIT_OBJECT_0 (0), else 0.
    /** Waits up to 2500 ms for the comm mutex (+0x10c); returns 1 if acquired, else 0. */
    lock(): any {
      let eax: any = this.field_0x10c;                        // 0x458b57..0x458b5a: mov eax, [ebp-0x4]; mov eax, [eax+0x10c]
      if (eax !== 0) {                                    // 0x458b60..0x458b62: test eax, eax; je 0x458b7d
        // 0x458b64..0x458b6a: push 0x9c4; push eax; call [0x401ed4] (WaitForSingleObject)
        eax = WaitForSingleObject(eax, 0x9c4);
        if (eax === 0) {                                  // 0x458b70..0x458b72: test eax, eax; jne 0x458b7d
          return 1;                                       // 0x458b74: mov eax, 0x1; 0x458b7c: ret
        }
      }
      return 0;                                           // 0x458b7d: xor eax, eax; 0x458b82: ret
    }

    // Port of sub_458ce0 — PseudoC-result/sub_458ce0.c; ghidra fcn.00458ce0.c; disasm 0x458ce0
    // __thiscall (ecx = this, @0x458ce9), 1 stack slot (ret 4): s0 = received CPacketAck (deleted at the end).
    // Callers: sub_4595d0 @0x4599fc, @0x459b6b. Dispatches on the message type (sub_45a6b5) - 10 through jump table
    // 0x48ddf0 (6 entries: 0x458d08, 0x458e4f, 0x458ec8, 0x458edc, 0x458f34, 0x45906c):
    //   10 join request: unknown sender → new player slot (or a "full" reply when list +0x188 holds +0x2bc slots);
    //   11 join accepted: own id; 12 player table (sub_45a710); 13 game packet queued in +0x178;
    //   14 / 15 acknowledgement handling between player slots.
    /** Dispatches control types 10-15 (join, accept, player table, acks); deletes the packet. */
    dispatchControlPacket(packet: any): any {
      let eax: any = packet.parseControlType();                           // 0x458ceb..0x458cee: mov ecx, [ebp+0x8]; call sub_45a6b5 (message type)
      let ebx: any = (eax - 0xa) | 0;                          // 0x458cf3..0x458cf5: mov ebx, eax; sub ebx, 0xa
      let edi: any;
      if (!ugt(ebx, 5)) {                                 // 0x458cf8..0x458cfb: cmp ebx, 0x5; ja 0x4590ea (unsigned)
        // 0x458d01: jmp dword [4*ebx + 0x48ddf0]
        switch (ro_u32(0x48ddf0 + ebx * 4)) {
          case 0x458d08: {
            // ---- message 10
            const var_68 = zeroInit({}, 'SOCKADDR_IN');   // [ebp-0x68..ebp-0x59]: SOCKADDR_IN out-param (decision X4)
            // 0x458d08..0x458d0f: lea eax, [ebp-0x68]; push eax; mov ecx, [ebp+0x8]; call sub_45a932 (returns s0)
            eax = packet.copyAddressTo(var_68);
            // 0x458d14..0x458d19: push eax; mov ecx, esi; mov eax, [esi]; call [eax+0x4c] (find slot by address)
            eax = this.findSlotByAddress(eax);
            if (eax !== 0) break;                         // 0x458d1c..0x458d1e: test eax, eax; jne 0x4590ea
            const var_8 = this.field_0x188;                // 0x458d24..0x458d2a: lea ecx, [esi+0x188]; mov [ebp-0x8], ecx
            eax = var_8.getCount();                      // 0x458d2d: call sub_414d80 (item count)
            // 0x458d32..0x458d39: cmp ax, word [esi+0x2bc]; jge 0x459102 (signed word)
            if (lo16s(eax) >= i16(this.field_0x2bc)) {
              // ---- 0x459102: game full
              // 0x459102..0x45910c: push 0x134; call sub_46a378 (operator new); add esp, 4; mov ebx, eax
              ebx = crtOperatorNew(0x134);
              zeroInit(ebx, 'CPacketAck');                // decision X2: new memory is zero-filled (ctor sub_45a000)
              if (ebx !== 0) {                            // 0x459111..0x459113: test ebx, ebx; je 0x45911e
                ebx = ebx.initPacketAck();                    // 0x459115..0x45911c: mov ecx, ebx; call sub_45a000; mov ebx, eax
              }
              ebx.buildGameFullReply();                            // 0x45911e..0x459120: mov ecx, ebx; call sub_45a3a4 (even when NULL)
              // 0x459125..0x45912b: push [ebp+0x8]; push ebx; mov ecx, esi; call sub_459d30
              eax = this.sendUnsequencedReply(ebx, packet);
              if (ebx !== 0) {                            // 0x459130..0x459132: test ebx, ebx; je 0x45913c
                eax = ebx.destroy(1);            // 0x459134..0x45913a: push 1; mov ecx, ebx; call [[ebx]]
              }
              if (packet !== 0) {                             // 0x45913c..0x459140: cmp dword [ebp+0x8], 0x0; je 0x45914b
                eax = packet.vt0(1);              // 0x459142..0x459149: push 1; mov ecx, [ebp+0x8]; call [[ecx]]
              }
              return eax;                                 // 0x45914b..0x459151: ret 0x4
            }
            // 0x458d3f..0x458d49: push 0xe0; call sub_46a378 (operator new); add esp, 4; mov edi, eax
            edi = crtOperatorNew(0xe0);
            zeroInit(edi, 'CNetPlayerSlot');              // decision X2: new memory is zero-filled (ctor sub_45ab40)
            if (edi !== 0) {                              // 0x458d4e..0x458d50: test edi, edi; je 0x458d80
              // 0x458d52: push dword [esi+0x2a8] — s5 of sub_45ab40 below; the callee reads only its low byte
              // (Network.md: `char b`), so the byte is passed (decision X1).
              const s5 = this.field_0x2a8;
              const var_58 = zeroInit({}, 'SOCKADDR_IN'); // [ebp-0x58..ebp-0x49]: SOCKADDR_IN out-param (decision X4)
              // 0x458d58..0x458d64: lea ecx, [ebp-0x58]; push ecx; mov ecx, [ebp+0x8]; call sub_45a932; mov ebx, eax
              ebx = packet.copyAddressTo(var_58);
              // 0x458d66..0x458d79: push [ebx+0xc]; push [ebx+0x8]; push [ebx+0x4]; push [ebx]; push [esi+0x198];
              // mov ecx, edi; call sub_45ab40 (ret 0x18). s1..s4 = the SOCKADDR_IN by value (4 dwords).
              edi = edi.initNetPlayerSlot(this.field_0x198, pack16(ebx.field_0x0, ebx.field_0x2), ebx.field_0x4 | 0,
                rd32(ebx.field_0x8, 0), rd32(ebx.field_0x8, 4), s5);
              // 0x458d7e: mov edi, eax
            }
            var_8.insertItem(8, edi);                    // 0x458d80..0x458d86: push edi; push 8; mov ecx, [ebp-0x8]; call sub_41f3e0
            // 0x458d8b..0x458d95: push 0x134; call sub_46a378 (operator new); add esp, 4
            let var_48: any = crtOperatorNew(0x134);
            zeroInit(var_48, 'CPacketAck');               // decision X2: new memory is zero-filled (ctor sub_45a000)
            if (var_48 !== 0) {                           // 0x458d98..0x458d9d: test eax, eax; mov [ebp-0x48], eax; je 0x458da9
              var_48 = var_48.initPacketAck();                // 0x458d9f..0x458da6: mov ecx, eax; call sub_45a000; mov [ebp-0x48], eax
            }
            // 0x458da9..0x458db1: lea ecx, [esi+0x198]; push dword [ecx]; mov [ebp-0x4], ecx (var_4 = &this->field_0x198)
            // 0x458db4..0x458db7: mov ecx, [ebp-0x48]; call sub_45a180
            var_48.buildJoinAccepted(this.field_0x198);
            // 0x458dbc..0x458dc3: push [ebp-0x48]; mov ecx, edi; mov edx, [edi]; call [edx+0x8]
            edi.sendPacket(var_48);
            // 0x458dc6..0x458dd0: push 0x134; call sub_46a378 (operator new); add esp, 4
            let var_44: any = crtOperatorNew(0x134);
            zeroInit(var_44, 'CPacketAck');               // decision X2: new memory is zero-filled (ctor sub_45a000)
            if (var_44 !== 0) {                           // 0x458dd3..0x458dd8: test eax, eax; mov [ebp-0x44], eax; je 0x458de4
              var_44 = var_44.initPacketAck();                // 0x458dda..0x458de1: mov ecx, eax; call sub_45a000; mov [ebp-0x44], eax
            }
            // 0x458de4..0x458dec: mov ecx, [ebp-0x4]; push dword [ecx]; mov ecx, [ebp-0x44]; call sub_442c91
            var_44.writePlayerIdMessage(this.field_0x198);
            // 0x458df1..0x458df8: push [ebp-0x44]; mov ecx, edi; mov edx, [edi]; call [edx+0x8]
            edi.sendPacket(var_44);
            this.field_0x198 = (this.field_0x198 + 1) | 0;  // 0x458dfb..0x458dfe: mov ecx, [ebp-0x4]; inc dword [ecx]
            // 0x458e00..0x458e0a: push 0x134; call sub_46a378 (operator new); add esp, 4
            let var_40: any = crtOperatorNew(0x134);
            zeroInit(var_40, 'CPacketAck');               // decision X2: new memory is zero-filled (ctor sub_45a000)
            if (var_40 !== 0) {                           // 0x458e0d..0x458e12: test eax, eax; mov [ebp-0x40], eax; je 0x458e1e
              var_40 = var_40.initPacketAck();                // 0x458e14..0x458e1b: mov ecx, eax; call sub_45a000; mov [ebp-0x40], eax
            }
            // 0x458e1e..0x458e2b: mov ecx, [ebp-0x8]; push ecx; push dword [esi+0x19c]; mov ecx, [ebp-0x40];
            // call sub_45a600 (s0 = +0x19c, s1 = &this->field_0x188)
            // UNVERIFIED: +0x19c is never written in the original (uninitialised heap); it is 0 here (zeroInit, X2).
            var_40.buildPlayerTable(this.field_0x19c, var_8);
            this.broadcastPacket(var_40);                      // 0x458e30..0x458e35: push [ebp-0x40]; mov ecx, esi; call sub_459340
            eax = packet.getSequence();                         // 0x458e3a..0x458e3d: mov ecx, [ebp+0x8]; call sub_45a8b5 (+0x10c)
            // 0x458e42..0x458e47: push eax; mov ecx, edi; mov edx, [edi]; call [edx+0x4c]
            eax = edi.setAckSequence(eax);
            break;                                        // 0x458e4a: jmp 0x4590ea
          }
          case 0x458e4f: {
            // ---- message 11
            // [ebp-0x3c]: dword local; sub_45a6e0 writes its low byte, the upper three bytes are uninitialised.
            const var_3c = localRef(0);
            parsePacketPlayerId(packet, var_3c);                       // 0x458e4f..0x458e56: lea ecx, [ebp-0x3c]; push ecx; mov ecx, [ebp+0x8]; call sub_45a6e0
            const var_c = this.field_0x188;                // 0x458e5d..0x458e63: lea ecx, [esi+0x188]; mov [ebp-0xc], ecx
            eax = var_c.navigate(4);                   // 0x458e5b, 0x458e66: push 4; call sub_41f3c2 (first slot)
            // 0x458e6b..0x458e72: push dword [ebp-0x3c]; mov ecx, eax; mov edx, [eax]; call [edx+0x40]. The callee reads
            // only the low byte (sub_45b230 `mov al, byte [ebp+8]`); the byte is passed (decision X1). Called on the
            // first list item even when the list is empty (NULL), as in the original.
            eax.setSenderId(var_3c.get());
            // 0x458e75..0x458e7f: push 0xe0; call sub_46a378 (operator new); add esp, 4; mov edi, eax
            edi = crtOperatorNew(0xe0);
            zeroInit(edi, 'CNetPlayerSlot');              // decision X2: new memory is zero-filled (ctor sub_45ab40)
            if (edi !== 0) {                              // 0x458e82..0x458e86: test edi, edi; je 0x458eaf
              // 0x458e88: push dword [ebp-0x3c] — s5 of sub_45ab40 below (byte read, decision X1)
              const s5 = var_3c.get();
              const var_38 = zeroInit({}, 'SOCKADDR_IN'); // [ebp-0x38..ebp-0x29]: SOCKADDR_IN out-param (decision X4)
              // 0x458e8b..0x458e96: lea ecx, [ebp-0x38]; push ecx; mov ecx, esi; call sub_4593c1; mov ebx, eax
              ebx = this.copyLocalAddress(var_38);
              // 0x458e98..0x458ea8: push [ebx+0xc]; push [ebx+0x8]; push [ebx+0x4]; push [ebx]; push dword [ebp-0x3c];
              // mov ecx, edi; call sub_45ab40 (ret 0x18). s0 = the id byte (decision X1); s1..s4 = SOCKADDR_IN by value.
              edi = edi.initNetPlayerSlot(var_3c.get(), pack16(ebx.field_0x0, ebx.field_0x2), ebx.field_0x4 | 0,
                rd32(ebx.field_0x8, 0), rd32(ebx.field_0x8, 4), s5);
              // 0x458ead: mov edi, eax
            }
            eax = var_c.insertItem(8, edi);              // 0x458eaf..0x458eb5: push edi; push 8; mov ecx, [ebp-0xc]; call sub_41f3e0
            this.field_0x2a8 = i8(var_3c.get());           // 0x458eba..0x458ebd: mov cl, byte [ebp-0x3c]; mov byte [esi+0x2a8], cl
            break;                                        // 0x458ec3: jmp 0x4590ea
          }
          case 0x458ec8:
            // ---- message 12
            // 0x458ec8..0x458ed2: push dword [esi+0x2a8]; push esi; mov ecx, [ebp+0x8]; call sub_45a710
            // (s1 = the byte +0x2a8 pushed as a dword; decision X1)
            eax = syncPlayerSlotsFromTable(packet, this, this.field_0x2a8);
            break;                                        // 0x458ed7: jmp 0x4590ea
          case 0x458edc:
            // ---- message 13
            // 0x458edc..0x458ee6: push 0x10c; call sub_46a378 (operator new); add esp, 4; mov ebx, eax
            ebx = crtOperatorNew(0x10c);
            zeroInit(ebx, 'CPacket');                     // decision X2: new memory is zero-filled (ctor sub_442b70)
            eax = ebx;
            if (ebx !== 0) {                              // 0x458eeb..0x458eed: test ebx, ebx; je 0x458ef8
              ebx = ebx.initPacket();                      // 0x458eef..0x458ef6: mov ecx, ebx; call sub_442b70; mov ebx, eax
              eax = ebx;
            }
            if (ebx === 0) break;                         // 0x458ef8..0x458efa: test ebx, ebx; je 0x4590ea
            ebx.writeControlMessage10();                              // 0x458f00..0x458f02: mov ecx, ebx; call sub_443020
            // 0x458f07..0x458f10: push ebx; push 8; lea ecx, [esi+0x178]; call sub_41f3e0
            eax = this.field_0x178.insertItem(8, ebx);
            if ((eax & 0xffff) === 1) break;              // 0x458f15..0x458f19: cmp ax, 0x1; je 0x4590ea
            if (ebx === 0) break;                         // 0x458f1f..0x458f21: test ebx, ebx; je 0x4590ea
            eax = ebx.destroy(1);                // 0x458f27..0x458f2d: push 1; mov ecx, ebx; mov eax, [ebx]; call [eax]
            break;                                        // 0x458f2f: jmp 0x4590ea
          case 0x458f34: {
            // ---- message 14
            const var_28 = localRef(0);                   // byte [ebp-0x28] (out-param of sub_45a230)
            const var_27 = localRef(0);                   // byte [ebp-0x27]
            const var_26 = localRef(0);                   // word [ebp-0x26]
            // UNVERIFIED: if sub_45a230's sscanf assigns fewer fields the original keeps stack garbage; 0 here.
            // 0x458f34..0x458f43: lea ecx, [ebp-0x26]; push ecx; lea ecx, [ebp-0x27]; push ecx; lea ecx, [ebp-0x28];
            // push ecx; mov ecx, [ebp+0x8]; call sub_45a230
            parseDropNoticePacket(packet, var_28, var_27, var_26);
            // 0x458f48..0x458f52: push dword [ebp-0x28]; mov ecx, esi; call [vt+0x50]; mov edi, eax. The dword is
            // bytes [ebp-0x28..ebp-0x25]; sub_458c70 reads only the low byte (decision X1).
            edi = this.findSlotById(var_28.get());
            // 0x458f54..0x458f61: push dword [esi+0x2a8]; mov ecx, esi; call [vt+0x50]; mov ebx, eax (byte read, X1)
            ebx = this.findSlotById(this.field_0x2a8);
            // 0x458f63..0x458f66: mov ecx, [ebp+0x8]; call sub_45a8a1 (al = byte +0x110 of s0)
            eax = packet.getPlayerId();
            // 0x458f6b..0x458f73: push eax; mov ecx, esi; call [vt+0x50]; mov [ebp-0x24], eax. sub_45a8a1 sets only al
            // (0x45a8ab); sub_458c70 reads only the low byte, so the byte is passed (decision X1).
            const var_24 = this.findSlotById(eax & 0xff);
            eax = packet.getPlayerId();                         // 0x458f76..0x458f79: mov ecx, [ebp+0x8]; call sub_45a8a1
            if ((eax & 0xff) === (this.field_0x2a8 & 0xff)) break; // 0x458f7e..0x458f84: cmp al, byte [esi+0x2a8]; je 0x4590ea
            if (edi === 0) break;                         // 0x458f8a..0x458f8c: test edi, edi; je 0x4590ea
            eax = ebx.isInGame();                  // 0x458f92..0x458f96: mov ecx, ebx; call [vt+0x58]
            if ((eax & 0xffff) === 0) break;              // 0x458f99..0x458f9c: test ax, ax; je 0x4590ea
            edi.incrementDropNoticeCount();                        // 0x458fa2..0x458fa6: mov ecx, edi; call [vt+0x70]
            eax = edi.isConnected();                  // 0x458fa9..0x458fad: mov ecx, edi; call [vt+0x60]
            if ((eax & 0xffff) !== 0) {                   // 0x458fb0..0x458fb3: test ax, ax; je 0x458fcd
              // 0x458fb5..0x458fbd: push dword [ebp-0x26]; push edi; mov ecx, esi; call [vt+0x48]. The dword is the word
              // [ebp-0x26] plus the low word of [ebp-0x24]; sub_459bb0 passes it on to readers of the low word only
              // (sub_45b660 `mov ax, word [ebp+8]`, sub_45a1d0 `movsx eax, word [ebp+0x10]`), so the word is passed (X1).
              eax = this.dropPlayer(edi, var_26.get());
              // 0x458fc0..0x458fca: push dword [esi+0x2a9]; mov ecx, edi; call [vt+0x68] (byte read, decision X1)
              eax = edi.setDropTurn(this.field_0x2a9); // eax reaches 0x4590ea when the 0x458fd6 test exits
            }
            // ---- 0x458fcd
            const cl = i8(this.field_0x2a9);               // 0x458fcd: mov cl, byte [esi+0x2a9]
            const b27 = i8(var_27.get());                 // byte [ebp-0x27] (signed compares below)
            if (cl === b27) break;                        // 0x458fd3..0x458fd6: cmp cl, byte [ebp-0x27]; je 0x4590ea
            let toFf6: any;
            // 0x458fdc..0x458fe5: mov dl, 0x7f; cmp byte [ebp-0x27], dl; jne 0x458fe7; test cl, cl; je 0x458ff6
            if (b27 === 0x7f && cl === 0) {
              toFf6 = true;
            } else if (cl <= b27) {                       // 0x458fe7..0x458fea: cmp cl, byte [ebp-0x27]; jle 0x459060 (signed)
              toFf6 = false;
            } else if (b27 !== 0) {                       // 0x458fec..0x458ff0: cmp byte [ebp-0x27], 0x0; jne 0x458ff6
              toFf6 = true;
            } else if (cl === 0x7f) {                     // 0x458ff2..0x458ff4: cmp cl, dl; je 0x459060
              toFf6 = false;
            } else {
              toFf6 = true;
            }
            if (toFf6) {
              // ---- 0x458ff6
              eax = edi.nextArchivedPacket(1);             // 0x458ff6..0x458ffc: push 1; mov ecx, edi; call [vt+0x7c]
              let var_20: any = eax;                           // 0x459001: mov [ebp-0x20], eax
              if (eax === 0) break;                       // 0x458fff/0x459004: test eax, eax; je 0x4590ea
              for (;;) {
                // ---- 0x459013
                // 0x459013..0x45901d: push 0x134; call sub_46a378 (operator new); add esp, 4; mov ebx, eax
                ebx = crtOperatorNew(0x134);
                zeroInit(ebx, 'CPacketAck');              // decision X2: new memory is zero-filled (ctor sub_45a000)
                if (ebx !== 0) {                          // 0x459022..0x459024: test ebx, ebx; je 0x45902f
                  ebx = ebx.initPacketAck();                  // 0x459026..0x45902d: mov ecx, ebx; call sub_45a000; mov ebx, eax
                }
                // 0x45902f..0x45903c: push [ebp-0x20]; push dword [ebp-0x28]; mov ecx, [ebp-0x14]; push dword [ecx];
                // mov ecx, ebx; call sub_45a280. s0 = dword at +0x2a8, s1 = dword [ebp-0x28]; sub_45a280 reads only their
                // low bytes (0x45a2a4 / 0x45a29e `mov cl, byte [ebp+8 / +0xc]`), so the bytes are passed (decision X1).
                ebx.buildRelayedPacket(this.field_0x2a8, var_28.get(), var_20);
                // 0x459041..0x459047: push ebx; mov ecx, [ebp-0x24]; mov edx, [ecx]; call [edx+0x8]
                var_24.sendPacket(ebx);
                eax = edi.nextArchivedPacket(0);           // 0x45904a..0x459050: push 0; mov ecx, edi; call [vt+0x7c]
                var_20 = eax;                             // 0x459055: mov [ebp-0x20], eax
                if (eax === 0) break;                     // 0x459053/0x459058: test eax, eax; je 0x4590ea
              }                                           // 0x45905e: jmp 0x459013
            } else {
              // ---- 0x459060
              // 0x459060..0x459067: push dword [ebp-0x27]; mov ecx, edi; mov eax, [edi]; call [eax+0x68]. The dword is
              // bytes [ebp-0x27..ebp-0x24]; sub_45b5a0 reads only the low byte (0x45b5a7), so the byte is passed (X1).
              eax = edi.setDropTurn(var_27.get());
            }
            break;                                        // 0x45906a: jmp 0x4590ea
          }
          case 0x45906c: {
            // ---- message 15
            const var_1c = localRef(0);                   // byte [ebp-0x1c] (out-param of sub_45a320)
            const var_1b = localRef(0);                   // byte [ebp-0x1b]
            // 0x45906c..0x45907c: lea ecx, [ebp-0x1b]; push ecx; lea ecx, [ebp-0x1c]; push ecx; mov ecx, [ebp+0x8];
            // call sub_45a320; mov edi, eax (new CPacketAck)
            edi = unwrapRelayedPacket(packet, var_1c, var_1b);
            // 0x45907e..0x459088: push dword [ebp-0x1c]; mov ecx, esi; call [vt+0x50]; mov [ebp-0x18], eax (byte read, X1)
            const var_18 = this.findSlotById(var_1c.get());
            // 0x45908b..0x459095: push dword [ebp-0x1b]; mov ecx, esi; call [vt+0x50]; mov ebx, eax (byte read, X1)
            eax = this.findSlotById(var_1b.get());
            ebx = eax;
            if (ebx === 0) break;                         // 0x459097..0x459099: test ebx, ebx; je 0x4590ea
            if (var_18 === 0) break;                      // 0x45909b..0x45909f: cmp dword [ebp-0x18], 0x0; je 0x4590ea
            eax = ebx.getDropTurn();                  // 0x4590a1..0x4590a5: mov ecx, ebx; call [vt+0x64]
            // 0x4590a8..0x4590b1: movsx ecx, byte [esi+0x2a9]; cmp eax, ecx; je 0x4590ea
            if ((eax | 0) === i8(this.field_0x2a9)) break;
            eax = ebx.getRecoveryPeerId();                  // 0x4590b3..0x4590b7: mov ecx, ebx; call [vt+0x78]
            if ((eax & 0xff) === 0) {                     // 0x4590ba..0x4590bc: test al, al; jne 0x4590c8
              // 0x4590be..0x4590c5: push dword [ebp-0x1c]; mov ecx, ebx; call [vt+0x74] (sub_45b600 reads the byte, X1)
              eax = ebx.setRecoveryPeerId(var_1c.get());
            }
            eax = ebx.getRecoveryPeerId();                  // 0x4590c8..0x4590cc: mov ecx, ebx; call [vt+0x78]
            if ((eax & 0xff) === (var_1c.get() & 0xff)) { // 0x4590cf..0x4590d2: cmp al, byte [ebp-0x1c]; jne 0x4590de
              eax = ebx.queueTurnPacket(edi);           // 0x4590d4..0x4590d9: push edi; mov ecx, ebx; call [vt+0x20]
              break;                                      // 0x4590dc: jmp 0x4590ea
            }
            if (edi === 0) break;                         // 0x4590de..0x4590e0: test edi, edi; je 0x4590ea
            eax = edi.destroy(1);                // 0x4590e2..0x4590e8: push 1; mov ecx, edi; mov eax, [edi]; call [eax]
            break;
          }
        }
      }
      // ---- 0x4590ea
      if (packet !== 0) {                                     // 0x4590ea..0x4590ee: cmp dword [ebp+0x8], 0x0; je 0x4590f9
        eax = packet.vt0(1);                      // 0x4590f0..0x4590f7: push 1; mov ecx, [ebp+0x8]; call [[ecx]]
      }
      return eax;                                         // 0x4590f9..0x4590ff: ret 0x4
    }

    // Port of sub_459154 — PseudoC-result/sub_459154.c; ghidra fcn.00459154.c; disasm 0x459154
    // __thiscall (ecx = this, spilled to [ebp-0x2c] @0x45915d), 1 stack slot (ret 4): s0 = outgoing CPacket.
    // Only caller: sub_4595d0 @0x459b84. Message types (sub_443fd0) 11 and 12 are dropped. Type 0 clears +0x2c0; on
    // the host (+0x2a8 == 1) type 0 instead queues two CPacketAck per player slot (sub_45a3f0 / sub_45a490) and drops
    // s0. Type 7 first acknowledges the slot found by the packet's address. Otherwise s0 is inserted into list +0x178
    // (deleted if the insert fails).
    /** Drops types 11/12, host fans out type 0 acks, else queues the message in +0x178. */
    routeMessagePacket(packet: any): any {
      let eax: any = packet.getControlMessageType();                           // 0x459160..0x459163: mov ecx, [ebp+0x8]; call sub_443fd0 (type)
      let drop: any = false;
      if (eax === 0xb) {                                  // 0x459168..0x45916b: cmp eax, 0xb; je 0x459243
        drop = true;
      } else {
        eax = packet.getControlMessageType();                             // 0x459171..0x459174: mov ecx, [ebp+0x8]; call sub_443fd0
        if (eax === 0xc) drop = true;                     // 0x459179..0x45917c: cmp eax, 0xc; je 0x459243
      }
      if (drop) {
        // ---- 0x459243
        if (packet !== 0) {                                   // 0x459243..0x459247: cmp dword [ebp+0x8], 0x0; je 0x459252
          eax = packet.vt0(1);                    // 0x459249..0x459250: push 1; mov ecx, [ebp+0x8]; call [[ecx]]
        }
        return eax;                                       // 0x459252..0x459258: ret 0x4
      }
      eax = packet.getControlMessageType();                               // 0x459182..0x459185: mov ecx, [ebp+0x8]; call sub_443fd0
      if (eax === 0) {                                    // 0x45918a..0x45918c: test eax, eax; jne 0x45919b
        eax = this;                                     // 0x45918e: mov eax, [ebp-0x2c]
        this.field_0x2c0 = 0;                           // 0x459191: mov dword [eax+0x2c0], 0x0
      }
      eax = packet.getControlMessageType();                               // 0x45919b..0x45919e: mov ecx, [ebp+0x8]; call sub_443fd0
      let ebx: any;
      // 0x4591a3..0x4591b1: test eax, eax; jne 0x4591b7; mov eax, [ebp-0x2c]; cmp byte [eax+0x2a8], 0x1; je 0x45925b
      if (eax === 0 && (this.field_0x2a8 & 0xff) === 1) {
        // ---- 0x45925b: host, message 0
        const var_4 = this.field_0x188;                 // 0x45925d..0x459266: mov ecx, [ebp-0x2c]; add ecx, 0x188; mov [ebp-0x4], ecx
        eax = var_4.navigate(4);                       // 0x45925b, 0x459269: push 4; call sub_41f3c2
        ebx = eax;                                        // 0x45926e: mov ebx, eax
        if (ebx !== 0) {                                  // 0x459270..0x459272: test ebx, ebx; je 0x45922b
          const var_8 = var_4;                            // 0x459274..0x459277: mov eax, [ebp-0x4]; mov [ebp-0x8], eax
          for (;;) {
            // ---- 0x45927a
            // 0x45927a..0x459284: push 0x134; call sub_46a378 (operator new); add esp, 4; mov esi, eax
            let esi: any = crtOperatorNew(0x134);
            zeroInit(esi, 'CPacketAck');                  // decision X2: new memory is zero-filled (ctor sub_45a000)
            if (esi !== 0) {                              // 0x459289..0x45928b: test esi, esi; je 0x459296
              esi = esi.initPacketAck();                      // 0x45928d..0x459294: mov ecx, esi; call sub_45a000; mov esi, eax
            }
            eax = ebx.getPlayerId();                  // 0x459296..0x45929a: mov ecx, ebx; call [vt+0x44]
            eax = eax & 0xff;                             // 0x45929d: movzx eax, al
            esi.buildHostPlayerQuitMessage(eax);                         // 0x4592a0..0x4592a3: push eax; mov ecx, esi; call sub_45a3f0
            ebx.sendPacket(esi);                    // 0x4592a8..0x4592ad: push esi; mov ecx, ebx; call [vt+0x8]
            // 0x4592b0..0x4592ba: push 0x134; call sub_46a378 (operator new); add esp, 4; mov edi, eax
            let edi: any = crtOperatorNew(0x134);
            zeroInit(edi, 'CPacketAck');                  // decision X2: new memory is zero-filled (ctor sub_45a000)
            if (edi !== 0) {                              // 0x4592bf..0x4592c1: test edi, edi; je 0x4592cc
              edi = edi.initPacketAck();                      // 0x4592c3..0x4592ca: mov ecx, edi; call sub_45a000; mov edi, eax
            }
            eax = ebx.getPlayerId();                  // 0x4592cc..0x4592d0: mov ecx, ebx; call [vt+0x44]
            eax = eax & 0xff;                             // 0x4592d3: movzx eax, al
            edi.buildHostType19Message(eax);                         // 0x4592d6..0x4592d9: push eax; mov ecx, edi; call sub_45a490
            ebx.sendPacket(edi);                    // 0x4592de..0x4592e3: push edi; mov ecx, ebx; call [vt+0x8]
            eax = var_8.navigate(5);                   // 0x4592e6..0x4592eb: push 5; mov ecx, [ebp-0x8]; call sub_41f3c2
            ebx = eax;                                    // 0x4592f0: mov ebx, eax
            if (ebx === 0) break;                         // 0x4592f2..0x4592f4: test ebx, ebx; je 0x45922b
          }                                               // 0x4592fa: jmp 0x45927a
        }
      } else {
        // ---- 0x4591b7
        eax = packet.getControlMessageType();                             // 0x4591b7..0x4591ba: mov ecx, [ebp+0x8]; call sub_443fd0
        if (eax === 7) {                                  // 0x4591bf..0x4591c2: cmp eax, 0x7; jne 0x459212
          const var_18 = zeroInit({}, 'SOCKADDR_IN');     // [ebp-0x18..ebp-0x9]: SOCKADDR_IN out-param (decision X4)
          const var_28 = zeroInit({}, 'SOCKADDR_IN');     // [ebp-0x28..ebp-0x19]: copy of it (decision X4)
          // 0x4591c4..0x4591d0: lea eax, [ebp-0x18]; push eax; mov ecx, [ebp+0x8]; call sub_45a932; mov esi, eax
          const esi = packet.copyAddressTo(var_18);
          // 0x4591d2..0x4591d8: lea edi, [ebp-0x28]; movsd ×4 (16-byte copy [esi] → [ebp-0x28])
          var_28.field_0x0 = esi.field_0x0;
          var_28.field_0x2 = esi.field_0x2;
          var_28.field_0x4 = esi.field_0x4;
          var_28.field_0x8.set(esi.field_0x8);
          // 0x4591d9..0x4591e5: lea eax, [ebp-0x28]; push eax; mov ecx, [ebp-0x2c]; call [vt+0x4c]; mov ebx, eax
          eax = this.findSlotByAddress(var_28);
          ebx = eax;
          if (ebx !== 0) {                                // 0x4591e7..0x4591e9: test ebx, ebx; je 0x459212
            eax = ebx.isConnected();                  // 0x4591eb..0x4591ef: mov ecx, ebx; call [vt+0x60]
            if ((eax & 0xffff) !== 0) {                   // 0x4591f2..0x4591f5: test ax, ax; je 0x459212
              // 0x4591f7..0x4591ff: push 1; push ebx; mov ecx, [ebp-0x2c]; call [vt+0x48]
              this.dropPlayer(ebx, 1);
              // 0x459202..0x45920f: push dword [eax+0x2a9]; mov ecx, ebx; call [vt+0x68] (byte read, decision X1)
              eax = ebx.setDropTurn(this.field_0x2a9);
            }
          }
        }
        // ---- 0x459212
        // 0x459212..0x459220: push [ebp+0x8]; push 8; mov ecx, [ebp-0x2c]; add ecx, 0x178; call sub_41f3e0
        eax = this.field_0x178.insertItem(8, packet);
        if ((eax & 0xffff) === 1) {                       // 0x459225..0x459229: cmp ax, 0x1; je 0x45923a
          return eax;                                     // 0x45923a..0x459240: ret 0x4
        }
      }
      // ---- 0x45922b
      if (packet !== 0) {                                     // 0x45922b..0x45922f: cmp dword [ebp+0x8], 0x0; je 0x45923a
        eax = packet.vt0(1);                      // 0x459231..0x459238: push 1; mov ecx, [ebp+0x8]; call [[ecx]]
      }
      return eax;                                         // 0x45923a..0x459240: ret 0x4
    }

    // Port of sub_459300 — PseudoC-result/sub_459300.c; ghidra fcn.00459300.c; disasm 0x459300
    // __thiscall (ecx = this, spilled to [ebp-0x4] @0x459305), 2 stack slots (ret 8): s0 = player slot, s1 = CPacket.
    // Only caller: sub_4595d0 @0x459b92. Packets of the types accepted by sub_45a593 go to list +0x168, the others to
    // the slot (s0 vt+0x20).
    /** Queues accepted-type packets in +0x168, otherwise hands them back to the player slot. */
    routeGamePacket(playerSlot: any, packet: any): any {
      let eax: any = isImmediatePacketType(packet);                          // 0x45930b..0x45930d: mov ecx, ebx; call sub_45a593
      if (eax !== 0) {                                    // 0x459312..0x459314: test eax, eax; je 0x45932e
        // 0x459316..0x459322: push ebx; push 8; mov ecx, [ebp-0x4]; add ecx, 0x168; call sub_41f3e0
        eax = this.field_0x168.insertItem(8, packet);
        return eax;                                       // 0x459327..0x45932b: ret 0x8
      }
      // 0x45932e..0x459334: push ebx; mov ecx, [ebp+0x8]; mov eax, [ecx]; call [eax+0x20]
      eax = playerSlot.vt20(packet);
      return eax;                                         // 0x459337..0x45933b: ret 0x8
    }

    // Port of sub_4593c1 — PseudoC-result/sub_4593c1.c; ghidra fcn.004593c1.c; disasm 0x4593c1
    // __thiscall (ecx = this, @0x4593c7), 1 stack slot (ret 4): s0 = destination SOCKADDR_IN. Copies the embedded
    // address +0x2ac..+0x2bb into *s0 (4 x movsd) and returns s0.
    /** Copies the stored SOCKADDR_IN (+0x2ac) into outAddress and returns it. */
    copyLocalAddress(outAddress: any): any {
      const esi = this.field_0x2ac;                      // 0x4593ca..0x4593cd: mov esi, [ebp-0x4]; add esi, 0x2ac
      outAddress.field_0x0 = esi.field_0x0;                      // 0x4593d6: movsd (dword 0: family word +0x0 ...
      outAddress.field_0x2 = esi.field_0x2;                      //            ... and port word +0x2)
      outAddress.field_0x4 = esi.field_0x4;                      // 0x4593d7: movsd (dword 1: address +0x4)
      outAddress.field_0x8.set(esi.field_0x8);                   // 0x4593d8..0x4593d9: movsd; movsd (dwords 2..3: bytes +0x8..+0xf)
      return outAddress;                                          // 0x4593da: mov eax, [ebp+0x8]; 0x4593e2: ret 0x4
    }

    // Port of sub_4593e5 — PseudoC-result/sub_4593e5.c; ghidra fcn.004593e5.c; disasm 0x4593e5
    // __thiscall (ecx = this, @0x4593ee), plain ret, no stack params. If every player slot reports vt+0x50 != 0
    // (sub_45b4e0), runs vt+0x30 (sub_45b350) on every slot, then drains each ready slot's (vt+0x58 sub_45b520) delivered
    // packets (vt+0x24 sub_45b0f3): non-ack packets go to list +0x168, the first ack packet (sub_45a560) gives the new
    // sequence byte (sub_45a530 → [ebp-0x14]) and is deleted. Then stores that byte at +0x2a9, queues a new CPacketAck
    // built by sub_45a4e0(+0x2a8, (seq+1) % 0x80) into +0x168 and updates the statistics +0x140/+0x144/+0x150.
    // Returns eax: 0 on the early exit (last sub_41f3c2 result), else this ([ebp-0x18] loaded @0x4594e3).
    /** When all slots are ready, drains their packets, bumps the turn sequence and updates stats. */
    advanceTurnIfAllReady(): any {
      let esi: any = 1;                                        // 0x4593f1: mov esi, 0x1
      // [ebp-0x14]: byte written only by sub_45a530 (@0x459580).
      // UNVERIFIED: if no ack packet was found, [ebp-0x14] is uninitialised stack garbage when read @0x459456/0x45947e;
      // the port uses 0.
      const var_14 = localRef(0);
      // 0x4593f6..0x459404: push 4; ecx = this + 0x188; mov [ebp-0xc], ecx; call sub_41f3c2 (op 4 = first)
      const var_c = this.field_0x188;
      let ebx: any = var_c.navigate(4);                     // 0x459409: mov ebx, eax
      if (ebx !== 0) {                                    // 0x45940b..0x45940d: test ebx, ebx; jne 0x459500
        const edi = var_c;                                // 0x459500: mov edi, [ebp-0xc]
        do {
          // 0x459503..0x45950d: mov ecx, ebx; call [vt+0x50] (sub_45b4e0); test ax, ax; jne 0x459511
          if ((ebx.isTurnReady() & 0xffff) === 0) {
            esi = 0;                                      // 0x45950f: xor esi, esi
          }
          ebx = edi.navigate(5);                       // 0x459511..0x45951a: push 5; mov ecx, edi; call sub_41f3c2; mov ebx, eax
        } while (ebx !== 0);                              // 0x45951c..0x459520: test ebx, ebx; jne 0x459503; jmp 0x459413
      }
      // 0x459413..0x459416: test si, si; je 0x4594f9
      if ((esi & 0xffff) === 0) {
        return 0;                                         // eax = 0 (sub_41f3c2 result); 0x4594f9..0x4594ff: ret
      }
      // 0x45941c..0x45942a: push 4; ecx = this + 0x188; mov [ebp-0x8], ecx; call sub_41f3c2
      const var_8 = this.field_0x188;
      ebx = var_8.navigate(4);                         // 0x45942f: mov ebx, eax
      if (ebx !== 0) {                                    // 0x459431..0x459433: test ebx, ebx; jne 0x459525
        esi = var_8;                                      // 0x459525: mov esi, [ebp-0x8]
        do {
          ebx.clearTurnHistory();                          // 0x459528..0x45952c: mov ecx, ebx; call [vt+0x30] (sub_45b350)
          ebx = esi.navigate(5);                       // 0x45952f..0x459538: push 5; mov ecx, esi; call sub_41f3c2; mov ebx, eax
        } while (ebx !== 0);                              // 0x45953a..0x45953e: test ebx, ebx; jne 0x459528; jmp 0x459439
      }
      // 0x459439..0x459447: push 4; ecx = this + 0x188; mov [ebp-0x4], ecx; call sub_41f3c2
      const var_4 = this.field_0x188;
      ebx = var_4.navigate(4);                         // 0x45944c: mov ebx, eax
      if (ebx !== 0) {                                    // 0x45944e..0x459450: test ebx, ebx; jne 0x459543
        const edi = this.field_0x168;                   // 0x459543..0x459546: mov edi, [ebp-0x18]; add edi, 0x168
        const var_10 = var_4;                             // 0x45954c..0x45954f: mov ecx, [ebp-0x4]; mov [ebp-0x10], ecx
        do {
          // 0x459552..0x45955c: mov ecx, ebx; call [vt+0x58] (sub_45b520); test ax, ax; je 0x459591
          if ((ebx.isInGame() & 0xffff) !== 0) {
            esi = ebx.popTurnPacket();                  // 0x45955e..0x459565: mov ecx, ebx; call [vt+0x24] (sub_45b0f3); mov esi, eax
            // 0x459567..0x459570: mov ecx, esi; call sub_45a560; test eax, eax; je 0x4595a6
            while (isTurnEndPacket(esi) === 0) {
              ebx.archiveTurnPacket(esi);                 // 0x4595a6..0x4595ab: push esi; mov ecx, ebx; call [vt+0x34] (sub_45b0b0)
              edi.insertItem(8, esi);                    // 0x4595ae..0x4595b3: push esi; push 8; mov ecx, edi; call sub_41f3e0
              esi = ebx.popTurnPacket();                // 0x4595b8..0x4595bf: mov ecx, ebx; call [vt+0x24]; mov esi, eax
              // 0x4595c1..0x4595ca: mov ecx, esi; call sub_45a560; test eax, eax; je 0x4595a6 (else jmp 0x459572)
            }
            ebx.archiveTurnPacket(esi);                   // 0x459572..0x459577: push esi; mov ecx, ebx; call [vt+0x34]
            parseTurnEndSequence(esi, var_14);                      // 0x45957a..0x459580: lea ecx, [ebp-0x14]; push ecx; mov ecx, esi; call sub_45a530
            if (esi !== 0) {                              // 0x459585..0x459587: test esi, esi; je 0x459591
              esi.vt0(1);                    // 0x459589..0x45958f: push 1; mov ecx, esi; call [vt+0]
            }
          }
          ebx = var_10.navigate(5);                    // 0x459591..0x45959b: push 5; ecx = [ebp-0x10]; call sub_41f3c2; mov ebx, eax
        } while (ebx !== 0);                              // 0x45959d..0x4595a1: test ebx, ebx; jne 0x459552; jmp 0x459456
      }
      // 0x459456..0x45945c: mov al, [ebp-0x14]; mov ecx, [ebp-0x18]; mov byte [ecx+0x2a9], al
      this.field_0x2a9 = i8(var_14.get());
      ebx = crtOperatorNew(0x134);                            // 0x459462..0x45946f: push 0x134; call operator new; mov ebx, eax
      zeroInit(ebx, 'CPacketAck');                        // decision X2: new memory is zero-filled
      if (ebx !== 0) {                                    // 0x459471..0x459473: test ebx, ebx; je 0x45947e
        ebx = ebx.initPacketAck();                            // 0x459475..0x45947c: mov ecx, ebx; call sub_45a000; mov ebx, eax
      }
      // 0x45947e..0x45948b: movsx eax, byte [ebp-0x14]; inc eax; mov ecx, 0x80; cdq; idiv ecx; push edx (signed remainder)
      const edx = ((i8(var_14.get()) + 1) % 0x80) | 0;
      // 0x45948c..0x45949a: xor eax, eax; mov al, byte [this+0x2a8]; push eax; mov ecx, ebx; call sub_45a4e0
      ebx.buildTurnSequenceMessage(u8(this.field_0x2a8), edx);
      this.field_0x168.insertItem(8, ebx);             // 0x45949f..0x4594ab: push ebx; push 8; ecx = this + 0x168; call sub_41f3e0
      this.field_0x140 = (this.field_0x140 + 1) | 0;  // 0x4594b0..0x4594b3: inc dword [this+0x140]
      // 0x4594b9..0x4594cd: call sub_408b87; sub eax, [this+0x148]; cmp eax, [this+0x144]; jle 0x4594e3 (signed)
      if (((readTickCount() - this.field_0x148) | 0) > (this.field_0x144 | 0)) {
        // 0x4594cf..0x4594dd: call sub_408b87; sub eax, [this+0x148]; mov [this+0x144], eax
        this.field_0x144 = (readTickCount() - this.field_0x148) | 0;
      }
      // 0x4594e3..0x4594ed: mov eax, [ebp-0x18]; cmp dword [eax+0x150], 0; jne 0x4594f9
      if (this.field_0x150 === 0) {
        this.field_0x150 = 1;                           // 0x4594ef: mov dword [eax+0x150], 0x1
      }
      return this;                                      // eax = this (@0x4594e3); 0x4594f9..0x4594ff: ret
    }

    // Port of sub_459d30 — PseudoC-result/sub_459d30.c; ghidra fcn.00459d30.c; disasm 0x459d30
    // __thiscall (ecx = this, @0x459d3a), 2 stack slots (ret 8): s0 = packet, s1 = CPacketAck whose address +0x11c is the
    // destination. Sends [dword 1][byte 2][dword 0][payload of s0] with sendto. Returns 1 if sendto returned a positive
    // count, else 0 (`neg eax; sbb eax, 0; shr eax, 0x1f`).
    /** Sends packet's payload with a fixed header to addressSource's address; returns 1 on success. */
    sendUnsequencedReply(packet: any, addressSource: any): any {
      // [ebp-0x11c..ebp-0x11]: 0x10c-byte stack buffer written at mixed widths (raw bytes, §12b/§12c).
      const var_11c = new Uint8Array(0x10c);
      wr32(var_11c, 0x0, 1);                              // 0x459d43: mov dword [ebp-0x11c], 0x1
      var_11c[0x4] = 0x2;                                 // 0x459d4d: mov byte [ebp-0x118], 0x2
      wr32(var_11c, 0x5, 0);                              // 0x459d54: mov dword [ebp-0x117], 0x0
      const len = packet.getPayloadLength();                        // 0x459d5e..0x459d65: mov ecx, ebx; call sub_405230; push eax
      // 0x459d66..0x459d6b: call sub_405250 (ecx still = ebx: sub_405230 does not write ecx); push eax
      const src = packet.getPayloadBuffer();
      // 0x459d6c..0x459d78: lea eax, [ebp-0x113]; push eax; call sub_469380 (memmove); add esp, 0xc
      // UNVERIFIED: original can overflow the 0x103-byte payload area of the stack buffer here when len > 0x103 (X8).
      memmove(var_11c.subarray(0x9), src, len);
      // [ebp-0x10..ebp-0x1]: SOCKADDR_IN local (decision X4)
      const var_10 = zeroInit({}, 'SOCKADDR_IN');
      // 0x459d7b: push 0x10 (tolen of sendto, left on the stack across sub_45a932: §7a stack sharing)
      // 0x459d7d..0x459d84: lea eax, [ebp-0x10]; push eax; mov ecx, [ebp+0xc]; call sub_45a932; push eax
      const to = addressSource.copyAddressTo(var_10);
      // 0x459d8a: push 0 (flags); 0x459d8c..0x459d96: mov ecx, ebx; call sub_405230; add eax, 0x9; push eax
      const n = (packet.getPayloadLength() + 0x9) | 0;
      // 0x459d97..0x459da7: lea eax, [ebp-0x11c]; push eax; mov eax, [ebp-0x120]; push dword [eax+0x4]; call sub_472c44 (sendto)
      const eax = Ordinal_WSOCK32_20(this.field_0x4, var_11c, n, 0, to, 0x10);
      // 0x459dac..0x459db1: neg eax (CF = eax != 0); sbb eax, 0; shr eax, 0x1f
      const cf = (eax | 0) !== 0 ? 1 : 0;
      return ((((-(eax | 0)) | 0) - cf) >>> 31);         // 0x459db8: ret 0x8
    }

    // Port of sub_458200 — PseudoC-result/sub_458200.c; ghidra fcn.00458200.c; disasm 0x458200
    // CCUDPGameCommunication ctor. __thiscall (ecx = this, @0x458204), plain ret; returns this.
    /** Constructor (CCUDPGameCommunication). */
    initCUDPGameCommunication(): any {
      this.initGameCommunication();                                    // 0x458206..0x458208: mov ecx, ebx; call sub_444770 (base ctor)
      this.field_0x158.initList();                        // 0x45820d..0x458213: lea ecx, [ebx+0x158]; call sub_41f2b0 (CList ctor)
      this.field_0x168.initList();                        // 0x458218..0x45821e: lea ecx, [ebx+0x168]; call sub_41f2b0
      this.field_0x178.initList();                        // 0x458223..0x458229: lea ecx, [ebx+0x178]; call sub_41f2b0
      this.field_0x188.initList();                        // 0x45822e..0x458234: lea ecx, [ebx+0x188]; call sub_41f2b0
      setClass(this, CCUDPGameCommunication);                             // 0x458239: mov dword [ebx], 0x48dee4
      this.field_0x4 = -1;                                 // 0x45823f: mov dword [ebx+0x4], 0xffffffff
      this.field_0x8[0] = 0;                               // 0x458246: mov byte [ebx+0x8], 0x0
      let eax: any = 0;                                        // 0x45824a: xor eax, eax
      this.field_0x108 = eax;                              // 0x45824c: mov [ebx+0x108], eax
      this.field_0x10c = eax;                              // 0x458252: mov [ebx+0x10c], eax
      // 0x458258..0x45825b: push eax; push eax; push eax; call [0x401ec8] (CreateMutexA(NULL, FALSE, NULL))
      eax = CreateMutexA(eax, eax, eax);
      this.field_0x10c = eax;                              // 0x458261: mov [ebx+0x10c], eax (HANDLE: host object, §4)
      this.field_0x1a0 = 0;                                // 0x458267: mov dword [ebx+0x1a0], 0x0
      this.field_0x2a8 = 0;                                // 0x458271: mov byte [ebx+0x2a8], 0x0
      this.field_0x198 = 2;                                // 0x458278: mov dword [ebx+0x198], 0x2
      this.field_0x110 = 0;                                // 0x458282: mov dword [ebx+0x110], 0x0
      this.field_0x2a9 = 0x7f;                             // 0x45828c: mov byte [ebx+0x2a9], 0x7f
      this.field_0x114 = 0x5dc;                            // 0x458293: mov dword [ebx+0x114], 0x5dc
      this.field_0x118[0] = 0x63;                          // 0x45829d: mov dword [ebx+0x118], 0x63
      eax = 0x7d0;                                        // 0x4582a7: mov eax, 0x7d0
      this.field_0x118[1] = eax;                           // 0x4582ac: mov [ebx+0x11c], eax (element [1])
      this.field_0x118[2] = eax;                           // 0x4582b2: mov [ebx+0x120], eax (element [2])
      this.field_0x124 = 2;                                // 0x4582b8: mov dword [ebx+0x124], 0x2
      eax = readTickCount();                                 // 0x4582c2: call sub_408b87 (GetTickCount wrapper)
      this.field_0x128 = eax | 0;                          // 0x4582c7: mov [ebx+0x128], eax
      this.field_0x12c = 0;                                // 0x4582cd: mov dword [ebx+0x12c], 0x0
      this.field_0x130 = 0;                                // 0x4582d7: mov dword [ebx+0x130], 0x0
      this.field_0x134 = 0;                                // 0x4582e1: mov dword [ebx+0x134], 0x0
      this.field_0x138 = 0;                                // 0x4582eb: mov dword [ebx+0x138], 0x0
      this.field_0x13c = 0;                                // 0x4582f5: mov dword [ebx+0x13c], 0x0
      this.field_0x140 = 0;                                // 0x4582ff: mov dword [ebx+0x140], 0x0
      this.field_0x144 = 0;                                // 0x458309: mov dword [ebx+0x144], 0x0
      eax = readTickCount();                                 // 0x458313: call sub_408b87
      this.field_0x148 = eax | 0;                          // 0x458318: mov [ebx+0x148], eax
      this.field_0x14c = 0;                                // 0x45831e: mov dword [ebx+0x14c], 0x0
      this.field_0x150 = 0;                                // 0x458328: mov dword [ebx+0x150], 0x0
      this.field_0x154 = 0;                                // 0x458332: mov dword [ebx+0x154], 0x0
      this.field_0x2bc = 2;                                // 0x45833c: mov word [ebx+0x2bc], 0x2
      this.field_0x2c0 = 1;                                // 0x458345: mov dword [ebx+0x2c0], 0x1
      this.field_0x2c4 = -1000;                            // 0x45834f: mov dword [ebx+0x2c4], 0xfffffc18
      G.data_4e3a04 = this;                                // 0x458359: mov [0x4e3a04], ebx
      // UNVERIFIED: +0x19c is never written by any instruction (Network.md: read-only field; operator new does not
      // zero memory, so the original reads heap garbage there); it stays 0 from zeroInit (decision X2).
      return this;                                         // 0x45835f..0x458363: mov eax, ebx; ret
    }

    // Port of sub_458364 — PseudoC-result/sub_458364.c; ghidra fcn.00458364.c; disasm 0x458364
    // CCUDPGameCommunication dtor (non-deleting). __thiscall (ecx = this, @0x45836d), plain ret. Stops the thread
    // (sub_459dc0), drains and deletes the items of lists +0x158, +0x168, +0x178, closes the socket and the mutex,
    // destroys the four CLists and calls the base dtor sub_444840 (its eax is the return value).
    /** Destructor (CCUDPGameCommunication); does not free the object. */
    destructCUDPGameCommunication(): any {
      setClass(this, CCUDPGameCommunication);                             // 0x45836f: mov dword [edi], 0x48dee4
      CCUDPGameCommunication.prototype.stop.call(this);                                    // 0x458375..0x458377: mov ecx, edi; call sub_459dc0 (returns no eax)
      let esi: any;
      // ---- list +0x158
      const var_c = this.field_0x158;                      // 0x45837e..0x458384: lea ecx, [edi+0x158]; mov [ebp-0xc], ecx
      let ebx: any = var_c.navigate(4);                     // 0x45837c, 0x458387..0x45838c: push 4; call sub_41f3c2; mov ebx, eax
      if (ebx !== 0) {                                    // 0x45838e..0x458390: test ebx, ebx; je 0x4583b7
        esi = var_c;                                      // 0x458392: mov esi, [ebp-0xc]
        do {
          esi.removeCurrent();                                // 0x458395..0x458397: mov ecx, esi; call sub_41f670
          if (ebx !== 0) {                                // 0x45839c..0x45839e: test ebx, ebx; je 0x4583a8
            ebx.vt0(1);                      // 0x4583a0..0x4583a6: push 1; mov ecx, ebx; call [[ebx]]
          }
          ebx = esi.navigate(4);                       // 0x4583a8..0x4583b1: push 4; mov ecx, esi; call sub_41f3c2; mov ebx, eax
        } while (ebx !== 0);                              // 0x4583b3..0x4583b5: test ebx, ebx; jne 0x458395
      }
      // ---- list +0x168
      const var_8 = this.field_0x168;                      // 0x4583b9..0x4583bf: lea ecx, [edi+0x168]; mov [ebp-0x8], ecx
      ebx = var_8.navigate(4);                         // 0x4583b7, 0x4583c2..0x4583c7: push 4; call sub_41f3c2; mov ebx, eax
      if (ebx !== 0) {                                    // 0x4583c9..0x4583cb: test ebx, ebx; je 0x4583f2
        esi = var_8;                                      // 0x4583cd: mov esi, [ebp-0x8]
        do {
          esi.removeCurrent();                                // 0x4583d0..0x4583d2: mov ecx, esi; call sub_41f670
          if (ebx !== 0) {                                // 0x4583d7..0x4583d9: test ebx, ebx; je 0x4583e3
            ebx.vt0(1);                      // 0x4583db..0x4583e1: push 1; mov ecx, ebx; call [[ebx]]
          }
          ebx = esi.navigate(4);                       // 0x4583e3..0x4583ec: push 4; mov ecx, esi; call sub_41f3c2; mov ebx, eax
        } while (ebx !== 0);                              // 0x4583ee..0x4583f0: test ebx, ebx; jne 0x4583d0
      }
      // ---- list +0x178
      const var_4 = this.field_0x178;                      // 0x4583f4..0x4583fa: lea ecx, [edi+0x178]; mov [ebp-0x4], ecx
      ebx = var_4.navigate(4);                         // 0x4583f2, 0x4583fd..0x458402: push 4; call sub_41f3c2; mov ebx, eax
      if (ebx !== 0) {                                    // 0x458404..0x458406: test ebx, ebx; jne 0x458476
        esi = var_4;                                      // 0x458476: mov esi, [ebp-0x4]
        do {
          esi.removeCurrent();                                // 0x458479..0x45847b: mov ecx, esi; call sub_41f670
          if (ebx !== 0) {                                // 0x458480..0x458482: test ebx, ebx; je 0x45848c
            ebx.vt0(1);                      // 0x458484..0x45848a: push 1; mov ecx, ebx; call [[ebx]]
          }
          ebx = esi.navigate(4);                       // 0x45848c..0x458495: push 4; mov ecx, esi; call sub_41f3c2; mov ebx, eax
        } while (ebx !== 0);                              // 0x458497..0x458499: test ebx, ebx; jne 0x458479
        // 0x45849b: jmp 0x458408
      }
      // ---- 0x458408
      let eax: any = this.field_0x4;                            // 0x458408: mov eax, [edi+0x4]
      if ((eax | 0) !== -1) {                             // 0x45840b..0x458412: mov ecx, 0xffffffff; cmp eax, ecx; je 0x458421
        Ordinal_WSOCK32_3(eax);                           // 0x458414..0x458415: push eax; call 0x472c80 (closesocket)
        this.field_0x4 = -1;                               // 0x45841a: mov dword [edi+0x4], 0xffffffff
      }
      eax = this.field_0x10c;                              // 0x458421: mov eax, [edi+0x10c]
      if (eax !== 0) {                                    // 0x458427..0x458429: test eax, eax; je 0x45843c
        CloseHandle(eax);                                 // 0x45842b..0x45842c: push eax; call [0x401ecc] (CloseHandle)
        this.field_0x10c = 0;                              // 0x458432: mov dword [edi+0x10c], 0x0
      }
      this.field_0x188.destroyList();                        // 0x45843c..0x458442: lea ecx, [edi+0x188]; call sub_41f2c7 (CList dtor)
      this.field_0x178.destroyList();                        // 0x458447..0x45844d: lea ecx, [edi+0x178]; call sub_41f2c7
      this.field_0x168.destroyList();                        // 0x458452..0x458458: lea ecx, [edi+0x168]; call sub_41f2c7
      this.field_0x158.destroyList();                        // 0x45845d..0x458463: lea ecx, [edi+0x158]; call sub_41f2c7
      eax = this.destructGameCommunication();                              // 0x458468..0x45846a: mov ecx, edi; call sub_444840 (base dtor)
      return eax;                                         // 0x45846f..0x458475: ret (eax = sub_444840 result)
    }

    // Port of sub_459340 — PseudoC-result/sub_459340.c; ghidra fcn.00459340.c; disasm 0x459340
    // __thiscall (ecx = this, @0x459349), 1 stack slot (ret 4): s0 = packet (CPacketAck) to send. For every
    // CNetPlayerSlot in list +0x188 a copy (new 0x134 + sub_45a000, copy-assigned by sub_45a956) is handed to the slot's
    // vt+0x08 (sub_45ac57). Then s0 is deleted (vt[0](1)) if non-NULL.
    // Returns eax: the deleting dtor's result when s0 != 0, else 0 (the last sub_41f3c2 result).
    /** Queues a copy of the packet to every player slot, then deletes the original. */
    broadcastPacket(packet: any): any {
      // 0x45934f..0x45935d: push 4; ecx = this + 0x188; mov [ebp-0x4], ecx; call sub_41f3c2 (op 4 = first)
      const var_4 = this.field_0x188;
      let esi: any = var_4.navigate(4);                     // 0x459362: mov esi, eax
      let eax: any = esi;
      if (esi !== 0) {                                    // 0x459364..0x459366: test esi, esi; jne 0x45937d
        const var_8 = var_4;                              // 0x45937d..0x459380: mov ecx, [ebp-0x4]; mov [ebp-0x8], ecx
        do {
          let ebx: any = crtOperatorNew(0x134);                    // 0x459383..0x459390: push 0x134; call operator new; mov ebx, eax
          zeroInit(ebx, 'CPacketAck');                    // decision X2: new memory is zero-filled
          if (ebx !== 0) {                                // 0x459392..0x459394: test ebx, ebx; je 0x45939f
            ebx = ebx.initPacketAck();                        // 0x459396..0x45939d: mov ecx, ebx; call sub_45a000; mov ebx, eax
          }
          ebx.assignFromPacketAck(packet);                           // 0x45939f..0x4593a2: push edi; mov ecx, ebx; call sub_45a956
          esi.sendPacket(ebx);                      // 0x4593a7..0x4593ac: push ebx; mov ecx, esi; call [vt+0x8] (sub_45ac57)
          esi = var_8.navigate(5);                     // 0x4593af..0x4593b9: push 5; ecx = [ebp-0x8]; call sub_41f3c2; mov esi, eax
          eax = esi;
        } while (esi !== 0);                              // 0x4593bb..0x4593bf: test esi, esi; jne 0x459383; jmp 0x459368
      }
      if (packet !== 0) {                                    // 0x459368..0x45936a: test edi, edi; je 0x459374
        eax = packet.destroy(1);                    // 0x45936c..0x459372: push 1; mov ecx, edi; mov eax, [edi]; call [eax]
      }
      return eax;                                         // 0x459374..0x45937a: ret 0x4
    }

    // Port of sub_459c60 — PseudoC-result/sub_459c60.c; ghidra fcn.00459c60.c; disasm 0x459c60
    // __thiscall (ecx = this, @0x459c6c), 2 stack slots (ret 8): s0 = CPacketAck, s1 = CNetPlayerSlot. Builds the
    // datagram [dword seq +0x10c][byte +0x110][dword ack +0x114][payload] in a stack buffer and sends it with sendto to the
    // slot's address (vt+0x3c sub_45b218). Returns 0 if sendto returned <= 0, else counts the bytes (+0x130 += len + 0x1d,
    // +0x134++) when the slot is not this player's own id (+0x2a8), runs sub_45a0d0 on the packet and returns 1.
    /** Sends the packet as a datagram to the slot's address and updates byte/packet stats. */
    transmitPacketToSlot(packet: any, slot: any): any {
      // [ebp-0x10c..ebp-0x1]: 0x10c-byte stack buffer written at mixed widths (raw bytes, §12b/§12c).
      const var_10c = new Uint8Array(0x10c);
      wr32(var_10c, 0x0, packet.getSequence());                // 0x459c74..0x459c7b: mov ecx, ebx; call sub_45a8b5; mov [ebp-0x10c], eax
      var_10c[0x4] = packet.getPlayerId() & 0xff;              // 0x459c81..0x459c88: mov ecx, ebx; call sub_45a8a1; mov byte [ebp-0x108], al
      wr32(var_10c, 0x5, packet.getAckNumber());                // 0x459c8e..0x459c95: mov ecx, ebx; call sub_45a8d0; mov [ebp-0x107], eax
      // 0x459c9b..0x459ca2: mov ecx, ebx; call sub_405230 (length); push eax
      const len = packet.getPayloadLength();
      // 0x459ca3..0x459ca8: call sub_405250 (ecx still = ebx: sub_405230 does not write ecx); push eax
      const src = packet.getPayloadBuffer();
      // 0x459ca9..0x459cb5: lea edx, [ebp-0x103]; push edx; call sub_469380 (memmove); add esp, 0xc
      // UNVERIFIED: original can overflow the 0x103-byte payload area of the stack buffer here when len > 0x103 (X8).
      memmove(var_10c.subarray(0x9), src, len);
      // 0x459cb8..0x459cbe: push 0x10 (tolen of sendto); mov ecx, edi; call [vt+0x3c] (sub_45b218, no stack slot); push eax
      const to = slot.getAddress();
      // 0x459cc2: push 0 (flags); 0x459cc4..0x459cce: mov ecx, ebx; call sub_405230; add eax, 0x9; push eax
      const n = (packet.getPayloadLength() + 0x9) | 0;
      // 0x459ccf..0x459cd9: lea ecx, [ebp-0x10c]; push ecx; push dword [esi+0x4]; call sub_472c44 (sendto)
      const eax = Ordinal_WSOCK32_20(this.field_0x4, var_10c, n, 0, to, 0x10);
      // 0x459cde..0x459ce2: xor ecx, ecx; cmp eax, ecx; jg 0x459cef (signed)
      if (!((eax | 0) > 0)) {
        return 0;                                         // 0x459ce4: mov eax, ecx; 0x459cec: ret 0x8
      }
      // 0x459cef..0x459cfc: mov ecx, edi; call [vt+0x44] (sub_45b250); cmp al, byte [esi+0x2a8]; je 0x459d14
      if ((slot.vt44() & 0xff) !== u8(this.field_0x2a8)) {
        // 0x459cfe..0x459d08: mov ecx, ebx; call sub_405230; add eax, 0x1d; add dword [esi+0x130], eax
        this.field_0x130 = (this.field_0x130 + ((packet.getPayloadLength() + 0x1d) | 0)) | 0;
        this.field_0x134 = (this.field_0x134 + 1) | 0;      // 0x459d0e: inc dword [esi+0x134]
      }
      packet.stampSendTimes();                                    // 0x459d14..0x459d16: mov ecx, ebx; call sub_45a0d0
      return 1;                                           // 0x459d1b: mov eax, 0x1; 0x459d26: ret 0x8
    }

    vt50(...args: any[]): any { return (this as any).findSlotById(...args); }   // call sites not yet resolved

    vt54(...args: any[]): any { return (this as any).getSlotList(...args); }   // call sites not yet resolved

    vt58(...args: any[]): any { return (this as any).getRetryTimeout(...args); }   // call sites not yet resolved

    vt5c(...args: any[]): any { return (this as any).getSendWindow(...args); }   // call sites not yet resolved

    vt60(...args: any[]): any { return (this as any).resetStats(...args); }   // call sites not yet resolved
}

