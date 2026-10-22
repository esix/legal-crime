// CCListCommunication — no vtable, size 0x194 (UIObjectsBig.md "CCListCommunication"; _layouts.json
// "CCListCommunication"). Fields: +0x0 SOCKET, +0x4 char[0x100] host, +0x104 port, +0x108 SOCKADDR_IN,
// +0x118 mutex HANDLE, +0x11c/+0x12c/+0x140/+0x150 embedded CLists, +0x13c running flag, +0x160 thread
// HANDLE, +0x164/+0x168/+0x16c int32, +0x170/+0x180 SOCKADDR_IN, +0x190 int16.
// Win32 imports are host shims named after the import (§8): IAT 0x401ec8 CreateMutexA, 0x401ecc CloseHandle,
// 0x401f14 Sleep (crt-library.md import table). The WSOCK32 import thunk sub_472c80 (`jmp [0x401df8]`,
// WSOCK32 #3 closesocket) has no owner and is called by import name (as C4681e0.js does for its thunk).
// Faithful port; see docs/specs/structs/_conventions.md.
//
// CCListCommunication (part 2) — no vtable, size 0x194 (UIObjectsBig.md "CCListCommunication"; _layouts.json
// "CCListCommunication"). Batch B_440c90: sub_440c90, sub_440fe0, sub_441040, sub_441290, sub_4412b0, sub_4412e3.
// Representations (_conventions.md §4, §11 X1/X2/X4, §12):
//  - WSOCK32 imports are called by their import names (crt-library.md import table, thunks 0x472c32..0x472c98):
//    #115 WSAStartup, #116 WSACleanup, #17 recvfrom, #20 sendto, #10 inet_addr, #23 socket, #57 gethostname,
//    #52 gethostbyname, #9 htons, #2 bind, #3 closesocket, #15 ntohs. KERNEL32: 0x401ed0 ReleaseMutex,
//    0x401ed4 WaitForSingleObject, 0x401f14 Sleep.
//  - Embedded / local SOCKADDR_IN are struct objects (decision X4): +0x0 family, +0x2 port, +0x4 addr, +0x8 zero[8].
//  - HOSTENT results: as in free_433b20.js, field_0xa = h_length (int16), field_0xc = h_addr_list (Array of buffers).
//  - Out-params (`int*`, `CBuffer256**`) are refs from mem.js (§4).
// Faithful port; see docs/specs/structs/_conventions.md.
//
// CCListCommunication (part 3) — no vtable, size 0x194 (UIObjectsBig.md "CCListCommunication"; _layouts.json
// "CCListCommunication"). Send helpers (sub_441ab6 / sub_441c40 / sub_441d74), Stop (sub_441e32) and the locked
// outgoing-queue insert (sub_4420a5).
// The message objects passed in are CBuffer256 (Network.md; size 0x11c): +0x8 u8[0x100] data, +0x108 length,
// +0x10c 16-byte SOCKADDR_IN copy. sub_4421d0 returns +0x108 (length), sub_4421f0 returns the +0x8 data pointer.
// WSOCK32 import thunks are called by import name (as CCListCommunication_part1.js / free_433b20.js do):
// sub_472c44 = jmp [IAT] WSOCK32 #20 sendto(s, buf, len, flags, to, tolen); sub_472c98 = WSOCK32 #15 ntohs;
// sub_472c6e = WSOCK32 #9 htons (_abi.json notes on those thunks).
// Win32 imports through the IAT (crt-library.md import table): 0x401ed4 WaitForSingleObject,
// 0x401ed8 GetLastError, 0x401f14 Sleep.
// Faithful port; see docs/specs/structs/_conventions.md.
// <imports>
import { G } from "../runtime/globals.js";
import { zeroInit } from "../runtime/layouts.js";
import { cbyte, csbyte, fieldPtr, hi16s, i16, irem32, localRef, rd16u, ref, setLo16, uge, ult } from "../runtime/mem.js";
import { CloseHandle, CreateMutexA, GetLastError, Ordinal_WSOCK32_10, Ordinal_WSOCK32_115, Ordinal_WSOCK32_116, Ordinal_WSOCK32_15, Ordinal_WSOCK32_17, Ordinal_WSOCK32_2, Ordinal_WSOCK32_20, Ordinal_WSOCK32_23, Ordinal_WSOCK32_3, Ordinal_WSOCK32_52, Ordinal_WSOCK32_57, Ordinal_WSOCK32_9, ReleaseMutex, Sleep, WaitForSingleObject } from "../runtime/win32.js";
import { strcpy, memmove, crtOperatorNew, fscanf, fclose, fopen, memset, crtBeginThread } from "./crt.js";
import { readTickCount } from "./free_407e51.js";
import { copyPacketPeerAddress } from "./free_41bf1c.js";
import { setSocketNonBlocking } from "./free_42ff42.js";
import { appendErrorLog } from "./free_433b20.js";
import { modularExponentiate } from "./free_440430.js";
// </imports>

// CCListCommunication has no vtable; its member functions are methods of this class. zeroInit(obj, 'CCListCommunication') gives an object its prototype.
export class CCListCommunication {
    [key: string]: any;   // fields are not declared yet

    // Port of sub_419180 — PseudoC-result/sub_419180.c; ghidra fcn.00419180.c; disasm 0x419180
    // Getter. __thiscall (ecx = this), plain ret. Returns +0x164.
    /** Returns +0x164, the client id assigned by the server in message 0x15. */
    getClientId(): any {
      // 0x419184..0x41918a: mov [ebp-4], ecx; mov eax, [ebp-4]; mov eax, dword [eax+0x164]
      return this.clientId;
    }

    // Port of sub_41eed0 — PseudoC-result/sub_41eed0.c; ghidra fcn.0041eed0.c; disasm 0x41eed0
    // Getter. __thiscall (ecx = this), plain ret. Returns +0x16c.
    /** Returns +0x16c, the licence id read from LCData.bin. */
    getLicenceId(): any {
      // 0x41eed4..0x41eeda: mov [ebp-4], ecx; mov eax, [ebp-4]; mov eax, dword [eax+0x16c]
      return this.licenceId;
    }

    // Port of sub_440001 — PseudoC-result/sub_440001.c; ghidra fcn.00440001.c; disasm 0x440001
    // ctor. __thiscall (ecx = this, @0x440006), 1 stack slot (ret 4): s0 = port (0x31de at every allocation).
    // Returns this.
    /** Constructor: inits queues, picks a random server host, stores port, creates the mutex. */
    initListCommunication(port: any): any {
      this.outgoingQueue.initList();                        // 0x440008..0x44000e: lea ecx, [ebx+0x11c]; call sub_41f2b0
      this.incomingQueue.initList();                        // 0x440013..0x440019: lea ecx, [ebx+0x12c]; call sub_41f2b0
      this.peerList.initList();                        // 0x44001e..0x440024: lea ecx, [ebx+0x140]; call sub_41f2b0
      this.serverAddressList.initList();                        // 0x440029..0x44002f: lea ecx, [ebx+0x150]; call sub_41f2b0
      const tick = readTickCount();                          // 0x440034..0x440039: call sub_408b87 (GetTickCount); push eax
      // 0x44003a..0x44004c: ecx = [0x477994]; call sub_414b40; mov ecx, eax; call sub_442190; mov ecx, eax
      const cnt = G.data_477994.getConfig().getServerAddressCount();
      // 0x44004e..0x440052: pop eax; cdq; idiv ecx; mov esi, edx (signed remainder of the tick count)
      const esi = irem32(tick, cnt, 0x440050);
      this.socket = -1;                                 // 0x440054: mov dword [ebx], 0xffffffff
      // 0x44005a..0x440068: push esi; ecx = [0x477994]; call sub_414b40; mov ecx, eax; call sub_4421b0
      const eax = G.data_477994.getConfig().getServerAddress(esi);
      // 0x44006d..0x440072: push eax; lea ecx, [ebx+0x4]; push ecx; call sub_469210 (strcpy)
      // UNVERIFIED: original can overflow field_0x4 (char[0x100]) here (decision X8).
      strcpy(this.serverHostName, eax);
      this.serverPort = port | 0;                         // 0x440077..0x44007a: mov ecx, [ebp+8]; mov [ebx+0x104], ecx
      this.queueMutex = 0;                                // 0x440080..0x440082: xor ecx, ecx; mov [ebx+0x118], ecx
      // 0x440088..0x440091: push 0; push 0; push 0; call [0x401ec8] (CreateMutexA); mov [ebx+0x118], eax
      this.queueMutex = CreateMutexA(0, 0, 0);
      this.isRunning = 0;                                // 0x440097: mov dword [ebx+0x13c], 0x0
      this.receiveThread = 0;                                // 0x4400a1: mov dword [ebx+0x160], 0x0
      this.clientId = -1;                               // 0x4400ab..0x4400b0: ecx = 0xffffffff; mov [ebx+0x164], ecx
      this.sessionId = -1;                               // 0x4400b6: mov [ebx+0x168], ecx
      this.licenceId = -1;                               // 0x4400bc: mov [ebx+0x16c], ecx
      memset(this.licenceServerAddress, 0, 0x10);               // 0x4400c2..0x4400cd: push 0x10; push 0; lea ecx, [ebx+0x170]; push ecx; call sub_46b37c (memset)
      memset(this.secondaryServerAddress, 0, 0x10);               // 0x4400d2..0x4400dd: push 0x10; push 0; lea ecx, [ebx+0x180]; push ecx; call sub_46b37c (memset)
      this.challengeWord = -1;                               // 0x4400e2: mov word [ebx+0x190], 0xffff (int16 -1)
      return this;                                         // 0x4400ee: mov eax, ebx; 0x4400f3: ret 4
    }

    // Port of sub_4400f6 — PseudoC-result/sub_4400f6.c; ghidra fcn.004400f6.c; disasm 0x4400f6
    // Cleanup. __thiscall (ecx = this, @0x4400ff), plain ret. Drains the +0x11c and +0x12c queues (deleting
    // each item through vt[0](1)), closes the socket and the mutex, then runs sub_41f2c7 on the four CLists.
    /** Destructor: drains queues, closes socket and mutex, destroys the four lists. */
    destroyListCommunication(): any {
      // 0x440101..0x44010c: push 4; lea ecx, [edi+0x11c]; mov [ebp-8], ecx; call sub_41f3c2 (op 4)
      const var_8 = this.outgoingQueue;
      let ebx: any = var_8.navigate(4);                     // 0x440111: mov ebx, eax
      if (ebx !== 0) {                                    // 0x440113..0x440115: test ebx, ebx; je 0x44013c
        const esi = var_8;                                // 0x440117: mov esi, [ebp-8]
        do {
          esi.removeCurrent();                                // 0x44011a..0x44011c: mov ecx, esi; call sub_41f670
          if (ebx !== 0) {                                // 0x440121..0x440123: test ebx, ebx; je 0x44012d
            ebx.destroy(1);                      // 0x440125..0x44012b: push 1; mov ecx, ebx; call [[ebx]]
          }
          ebx = esi.navigate(4);                       // 0x44012d..0x440136: push 4; mov ecx, esi; call sub_41f3c2; mov ebx, eax
        } while (ebx !== 0);                              // 0x440138..0x44013a: test ebx, ebx; jne 0x44011a
      }
      // 0x44013c..0x440147: push 4; lea ecx, [edi+0x12c]; mov [ebp-4], ecx; call sub_41f3c2 (op 4)
      const var_4 = this.incomingQueue;
      ebx = var_4.navigate(4);                         // 0x44014c: mov ebx, eax
      if (ebx !== 0) {                                    // 0x44014e..0x440150: test ebx, ebx; jne 0x4401b7
        const esi = var_4;                                // 0x4401b7: mov esi, [ebp-4]
        do {
          esi.removeCurrent();                                // 0x4401ba..0x4401bc: mov ecx, esi; call sub_41f670
          if (ebx !== 0) {                                // 0x4401c1..0x4401c3: test ebx, ebx; je 0x4401cd
            ebx.destroy(1);                      // 0x4401c5..0x4401cb: push 1; mov ecx, ebx; call [[ebx]]
          }
          ebx = esi.navigate(4);                       // 0x4401cd..0x4401d6: push 4; mov ecx, esi; call sub_41f3c2; mov ebx, eax
        } while (ebx !== 0);                              // 0x4401d8..0x4401da: test ebx, ebx; jne 0x4401ba
        // 0x4401dc: jmp 0x440152
      }
      const eax = this.socket;                          // 0x440152: mov eax, [edi]
      if (eax !== -1) {                                   // 0x440154..0x44015b: mov ecx, 0xffffffff; cmp eax, ecx; je 0x440169
        Ordinal_WSOCK32_3(eax);                           // 0x44015d..0x44015e: push eax; call sub_472c80 (thunk → WSOCK32 #3 closesocket)
        this.socket = -1;                               // 0x440163: mov dword [edi], 0xffffffff
      }
      const h = this.queueMutex;                          // 0x440169: mov eax, [edi+0x118]
      if (h !== 0) {                                      // 0x44016f..0x440171: test eax, eax; je 0x440184
        CloseHandle(h);                                   // 0x440173..0x440174: push eax; call [0x401ecc] (CloseHandle)
        this.queueMutex = 0;                              // 0x44017a: mov dword [edi+0x118], 0x0
      }
      this.serverAddressList.destroyList();                        // 0x440184..0x44018a: lea ecx, [edi+0x150]; call sub_41f2c7
      this.peerList.destroyList();                        // 0x44018f..0x440195: lea ecx, [edi+0x140]; call sub_41f2c7
      this.incomingQueue.destroyList();                        // 0x44019a..0x4401a0: lea ecx, [edi+0x12c]; call sub_41f2c7
      this.outgoingQueue.destroyList();                        // 0x4401a5..0x4401ab: lea ecx, [edi+0x11c]; call sub_41f2c7
      return;                                             // 0x4401b6: ret
      // eax not set: original returns caller's stale eax (sub_41f2c7 leaves it; _abi.json returns "none")
    }

    // Port of sub_4401e1 — PseudoC-result/sub_4401e1.c; ghidra fcn.004401e1.c; disasm 0x4401e1
    // __thiscall (ecx = this, saved at [ebp-0x28] @0x4401ea), 1 stack slot (ret 4): s0 = CBuffer256 message.
    // Parses a (host, port) pair out of the message (sub_43fb12), builds a CRefItem_48d6b0 address item for it and
    // appends it to list +0x150 unless an item with the same address (+0xc) and port (+0xa) is already there.
    // The message is always deleted (vt[0](1)) on exit. Returns the last eax (tracked below; no caller reads it).
    /** Parses a host/port from the message and adds it to list +0x150 if new; frees message. */
    addServerAddressFromMessage(message: any): any {
      const var_24 = new Int8Array(0x14);                 // [ebp-0x24..ebp-0x11]: char buffer (host string, 0x10 + NUL)
      const var_10 = localRef(0);                         // [ebp-0x10]: int32 port (out-param)
      // 0x4401ed..0x4401f8: lea eax, [ebp-0x10]; push eax; lea eax, [ebp-0x24]; push eax; ecx = [ebp+8]; call sub_43fb12
      let eax: any = message.readMsg2b(var_24, var_10);
      let esi: any;
      let ebx: any;
      let pc: any = 0x4401fd;
      for (;;) {
        switch (pc) {
          case 0x4401fd:
            if (eax === 0) { pc = 0x44023c; break; }      // 0x4401fd..0x4401ff: test eax, eax; je 0x44023c
            // 0x440201..0x44020b: push 0x1c; call sub_46a378 (operator new); add esp, 4; mov esi, eax
            esi = crtOperatorNew(0x1c);
            zeroInit(esi, 'CRefItem_48d6b0');             // decision X2: new memory is zero-filled
            eax = esi;
            if (esi !== 0) {                              // 0x44020d..0x44020f: test esi, esi; je 0x44021a
              eax = esi.initRefItem48d6b0();                      // 0x440211..0x440213: mov ecx, esi; call sub_43e580 (ctor)
              esi = eax;                                  // 0x440218: mov esi, eax
            }
            if (esi === 0) { pc = 0x44023c; break; }      // 0x44021a..0x44021c: test esi, esi; je 0x44023c
            // 0x44021e..0x440227: push [ebp-0x10]; lea eax, [ebp-0x24]; push eax; mov ecx, esi; call sub_43e5a1
            // (sub_43e5a1 reads edi on some path; _abi.json: not a parameter, uninitialised-path read)
            eax = esi.resolveAddress(var_24, var_10.get());
            if (eax !== 0) { pc = 0x440254; break; }      // 0x44022c..0x44022e: test eax, eax; jne 0x440254
            if (esi !== 0) {                              // 0x440230..0x440232: test esi, esi; je 0x44023c
              eax = esi.destroy(1);              // 0x440234..0x44023a: push 1; mov ecx, esi; call [[esi]]
            }
            pc = 0x44023c; break;
          case 0x44023c:
            if (message !== 0) {                             // 0x44023c..0x440240: cmp dword [ebp+8], 0; je 0x44024b
              eax = message.destroy(1);            // 0x440242..0x440249: push 1; ecx = [ebp+8]; call [[ecx]]
            }
            return eax;                                   // 0x44024b..0x440251: ret 4
          case 0x440254: {
            // 0x440254..0x440262: push 4; ecx = [ebp-0x28] + 0x150; mov [ebp-4], ecx; call sub_41f3c2 (op 4)
            const var_4 = this.serverAddressList;
            eax = var_4.navigate(4);
            ebx = eax;                                    // 0x440267: mov ebx, eax
            if (ebx !== 0) {                              // 0x440269..0x44026b: test ebx, ebx; jne 0x4402a8
              // 0x4402a8..0x4402b4: lea edi, [esi+0xc]; lea ecx, [esi+0xa]; mov [ebp-0xc], ecx;
              //                     ecx = [ebp-4]; mov [ebp-8], ecx
              const var_8 = var_4;
              let found: any = false;
              do {
                // 0x4402b7..0x4402bc: mov ecx, [ebx+0xc]; cmp ecx, [edi]; jne 0x4402ca
                // 0x4402be..0x4402c8: mov cx, word [ebx+0xa]; edx = [ebp-0xc]; cmp cx, word [edx]; je 0x440284
                if ((ebx.field_0xc | 0) === (esi.field_0xc | 0) && (ebx.field_0xa & 0xffff) === (esi.field_0xa & 0xffff)) {
                  found = true;
                  break;
                }
                eax = var_8.navigate(5);               // 0x4402ca..0x4402cf: push 5; ecx = [ebp-8]; call sub_41f3c2 (op 5)
                ebx = eax;                                // 0x4402d4: mov ebx, eax
              } while (ebx !== 0);                        // 0x4402d6..0x4402d8: test ebx, ebx; jne 0x4402b7
              if (found) { pc = 0x440284; break; }        // eax = ebx (the matching item) here
              // 0x4402da: jmp 0x44026d
            }
            pc = 0x44026d; break;
          }
          case 0x44026d:
            // 0x44026d..0x440279: push esi; push 8; ecx = [ebp-0x28] + 0x150; call sub_41f3e0 (insert mode 8)
            eax = this.serverAddressList.insertItem(8, esi);
            if ((eax & 0xffff) === 1) { pc = 0x44023c; break; } // 0x44027e..0x440282: cmp ax, 1; je 0x44023c
            pc = 0x440284; break;
          case 0x440284:
            if (esi !== 0) {                              // 0x440284..0x440286: test esi, esi; je 0x440290
              eax = esi.destroy(1);              // 0x440288..0x44028e: push 1; mov ecx, esi; call [[esi]]
            }
            if (message !== 0) {                             // 0x440290..0x440294: cmp dword [ebp+8], 0; je 0x44029f
              eax = message.destroy(1);            // 0x440296..0x44029d: push 1; ecx = [ebp+8]; call [[ecx]]
            }
            return eax;                                   // 0x44029f..0x4402a5: ret 4
        }
      }
    }

    // Port of sub_4402e0 — PseudoC-result/sub_4402e0.c; ghidra fcn.004402e0.c; disasm 0x4402e0
    // __thiscall (ecx = this, saved at [ebp-0x78] @0x4402e9), 1 stack slot (ret 4): s0 = CBuffer256 message.
    // Same as sub_4401e1, but parses with sub_43fb68 (name, host, port) and appends to list +0x140.
    // The message is always deleted (vt[0](1)) on exit. Returns the last eax (tracked below; no caller reads it).
    /** Parses name/host/port from the message and adds it to peer list +0x140 if new. */
    addPeerAddressFromMessage(message: any): any {
      const var_74 = new Int8Array(0x50);                 // [ebp-0x74..ebp-0x25]: char buffer (0x31 chars + NUL)
      const var_24 = new Int8Array(0x14);                 // [ebp-0x24..ebp-0x11]: char buffer (host string, 0x10 + NUL)
      const var_10 = localRef(0);                         // [ebp-0x10]: int32 port (out-param)
      // 0x4402ec..0x4402fb: lea eax, [ebp-0x10]; push eax; lea eax, [ebp-0x24]; push eax; lea ecx, [ebp-0x74];
      //                     push ecx; ecx = [ebp+8]; call sub_43fb68
      let eax: any = message.readMsg2a(var_74, var_24, var_10);
      let esi: any;
      let ebx: any;
      let pc: any = 0x440300;
      for (;;) {
        switch (pc) {
          case 0x440300:
            if (eax === 0) { pc = 0x44033f; break; }      // 0x440300..0x440302: test eax, eax; je 0x44033f
            // 0x440304..0x44030e: push 0x1c; call sub_46a378 (operator new); add esp, 4; mov esi, eax
            esi = crtOperatorNew(0x1c);
            zeroInit(esi, 'CRefItem_48d6b0');             // decision X2: new memory is zero-filled
            eax = esi;
            if (esi !== 0) {                              // 0x440310..0x440312: test esi, esi; je 0x44031d
              eax = esi.initRefItem48d6b0();                      // 0x440314..0x440316: mov ecx, esi; call sub_43e580 (ctor)
              esi = eax;                                  // 0x44031b: mov esi, eax
            }
            if (esi === 0) { pc = 0x44033f; break; }      // 0x44031d..0x44031f: test esi, esi; je 0x44033f
            // 0x440321..0x44032a: push [ebp-0x10]; lea eax, [ebp-0x24]; push eax; mov ecx, esi; call sub_43e5a1
            // (sub_43e5a1 reads edi on some path; _abi.json: not a parameter, uninitialised-path read)
            eax = esi.resolveAddress(var_24, var_10.get());
            if (eax !== 0) { pc = 0x440357; break; }      // 0x44032f..0x440331: test eax, eax; jne 0x440357
            if (esi !== 0) {                              // 0x440333..0x440335: test esi, esi; je 0x44033f
              eax = esi.destroy(1);              // 0x440337..0x44033d: push 1; mov ecx, esi; call [[esi]]
            }
            pc = 0x44033f; break;
          case 0x44033f:
            if (message !== 0) {                             // 0x44033f..0x440343: cmp dword [ebp+8], 0; je 0x44034e
              eax = message.destroy(1);            // 0x440345..0x44034c: push 1; ecx = [ebp+8]; call [[ecx]]
            }
            return eax;                                   // 0x44034e..0x440354: ret 4
          case 0x440357: {
            // 0x440357..0x440365: push 4; ecx = [ebp-0x78] + 0x140; mov [ebp-4], ecx; call sub_41f3c2 (op 4)
            const var_4 = this.peerList;
            eax = var_4.navigate(4);
            ebx = eax;                                    // 0x44036a: mov ebx, eax
            if (ebx !== 0) {                              // 0x44036c..0x44036e: test ebx, ebx; jne 0x4403ab
              // 0x4403ab..0x4403b7: lea edi, [esi+0xc]; lea ecx, [esi+0xa]; mov [ebp-0xc], ecx;
              //                     ecx = [ebp-4]; mov [ebp-8], ecx
              const var_8 = var_4;
              let found: any = false;
              do {
                // 0x4403ba..0x4403bf: mov ecx, [ebx+0xc]; cmp ecx, [edi]; jne 0x4403cd
                // 0x4403c1..0x4403cb: mov cx, word [ebx+0xa]; edx = [ebp-0xc]; cmp cx, word [edx]; je 0x440387
                if ((ebx.field_0xc | 0) === (esi.field_0xc | 0) && (ebx.field_0xa & 0xffff) === (esi.field_0xa & 0xffff)) {
                  found = true;
                  break;
                }
                eax = var_8.navigate(5);               // 0x4403cd..0x4403d2: push 5; ecx = [ebp-8]; call sub_41f3c2 (op 5)
                ebx = eax;                                // 0x4403d7: mov ebx, eax
              } while (ebx !== 0);                        // 0x4403d9..0x4403db: test ebx, ebx; jne 0x4403ba
              if (found) { pc = 0x440387; break; }        // eax = ebx (the matching item) here
              // 0x4403dd: jmp 0x440370
            }
            pc = 0x440370; break;
          }
          case 0x440370:
            // 0x440370..0x44037c: push esi; push 8; ecx = [ebp-0x78] + 0x140; call sub_41f3e0 (insert mode 8)
            eax = this.peerList.insertItem(8, esi);
            if ((eax & 0xffff) === 1) { pc = 0x44033f; break; } // 0x440381..0x440385: cmp ax, 1; je 0x44033f
            pc = 0x440387; break;
          case 0x440387:
            if (esi !== 0) {                              // 0x440387..0x440389: test esi, esi; je 0x440393
              eax = esi.destroy(1);              // 0x44038b..0x440391: push 1; mov ecx, esi; call [[esi]]
            }
            if (message !== 0) {                             // 0x440393..0x440397: cmp dword [ebp+8], 0; je 0x4403a2
              eax = message.destroy(1);            // 0x440399..0x4403a0: push 1; ecx = [ebp+8]; call [[ecx]]
            }
            return eax;                                   // 0x4403a2..0x4403a8: ret 4
        }
      }
    }

    // Port of sub_4405f8 — PseudoC-result/sub_4405f8.c; ghidra fcn.004405f8.c; disasm 0x4405f8
    // __thiscall (ecx = this, @0x440601), plain ret. Called once (0x441358, receive thread sub_4412e3).
    // Reads "LCData.bin" (0x48d649, mode "r" 0x48d654) with fscanf format 0x48d656
    // "%ld \n %lu \n %lu \n %lu \n %lu \n %lu \n %lu" into +0x16c and six local dwords, then runs the licence
    // handshake state machine (edi = state 0/1/2) against the address items of list +0x150, posting CBuffer256
    // messages to the incoming queue +0x12c under the mutex (sub_4412b0 wait / sub_441290 release).
    // Without the file: copies the first +0x150 address to +0x170 and sets word 0x476970 = 1.
    // The control flow is mirrored with a block-address dispatcher (pc = original block address).
    // Returns the last eax (tracked below; the single caller does not read it).
    /** Reads LCData.bin and runs the licence handshake state machine against server addresses. */
    runLicenceHandshake(): any {
      const var_3c = localRef(0);                         // 0x440603: mov word [ebp-0x3c], 0x0 (int16 out-param)
      let edi: any = 0;                                        // 0x440609: xor edi, edi
      const var_38 = localRef(0);                         // 0x44060b: mov [ebp-0x38], edi (int32 out-param)
      let var_34: any = 0;                                     // 0x44060e: mov [ebp-0x34], edi
      const var_58 = new Int32Array(6);                   // [ebp-0x58..ebp-0x41]: six dwords written by fscanf
      const var_5c = localRef(0);                         // [ebp-0x5c]: current CBuffer256 (out-param of sub_441040)
      let var_68: any = 0;                                     // [ebp-0x68]: current +0x150 list item
      let var_64: any = 0;                                     // [ebp-0x64]
      let var_60: any = 0;                                     // [ebp-0x60]
      let var_40: any = 0;                                     // [ebp-0x40]
      let var_30: any = 0;                                     // [ebp-0x30]
      let var_c: any = 0, var_8: any = 0, var_14: any = 0, var_20: any = 0, var_24: any = 0; // [ebp-0xc], [ebp-0x8], [ebp-0x14], [ebp-0x20], [ebp-0x24]: list pointers
      let esi: any;
      let eax: any;
      let r: any;
      // 0x440611..0x440623: push 0x48d654 ("r"); push 0x48d649 ("LCData.bin"); call sub_46af58 (fopen); mov esi, eax
      esi = fopen(0x48d649, 0x48d654);
      if (esi === 0) {                                    // 0x440625..0x440627: test esi, esi; jne 0x440662
        // 0x440629..0x440638: push 4; lea ecx, [ebx+0x150]; call sub_41f3c2 (op 4); mov [ebp-0x68], eax
        eax = this.serverAddressList.navigate(4);
        var_68 = eax;
        if (eax !== 0) {                                  // 0x440636/0x44063b: test eax, eax; je 0x440652
          // 0x44063d..0x44064a: push 0x10; add eax, 8; push eax; lea eax, [ebx+0x170]; push eax; call sub_469380 (memcpy)
          // The 16 source bytes are item +0x8..+0x17 (CRefItem_48d6b0). Item +0x8/+0xa/+0xc are its layout fields and
          // go field-wise into sin_family/sin_port/sin_addr (bytes 0..7). Item +0x10..+0x17 have no layout field: they are
          // never written (Network.md CRefItem_48d6b0 notes) and are zero under X2, so a 16-byte struct copy throws in the
          // shim ("destination field field_0x8 of SOCKADDR_IN has no source field"); those 8 bytes land in sin_zero.
          // UNVERIFIED: in the original these heap bytes are whatever operator new left there (X2 models them as 0).
          eax = memmove(this.licenceServerAddress, fieldPtr(var_68, 0x8), 0x8);
          this.licenceServerAddress.field_0x8.fill(0);              // item +0x10..+0x17 → sin_zero (+0x178..+0x17f)
        }
        G.data_476970 = setLo16(G.data_476970, 1);        // 0x440652: mov word [0x476970], 0x1
        return eax;                                       // 0x440661: ret
      }
      // 0x440662..0x440687: push &[ebp-0x44], &[ebp-0x48], &[ebp-0x4c], &[ebp-0x50], &[ebp-0x54], &[ebp-0x58];
      //                     lea edx, [ebx+0x16c]; push edx; push 0x48d656; push esi; call sub_46a3a4 (fscanf)
      fscanf(esi, 0x48d656, ref(this, 'field_0x16c'), ref(var_58, 0), ref(var_58, 1), ref(var_58, 2),
                 ref(var_58, 3), ref(var_58, 4), ref(var_58, 5));
      fclose(esi);                                    // 0x44068c..0x44068d: push esi; call sub_46ae64 (fclose); 0x440692: add esp, 0x28
      let pc: any;
      if ((this.licenceId | 0) < 0x9c4) {                // 0x440695..0x44069f: cmp dword [ebx+0x16c], 0x9c4; jl 0x44088d
        pc = 0x44088d;
      } else {
        var_40 = edi;                                     // 0x4406a5: mov [ebp-0x40], edi
        // 0x4406a8..0x4406d0: eax = edi; esi = &[ebp-0x58]; loop: if ((al & 1) == 1) var_40 += [esi];
        //                     else var_40 += [esi] * 10 (lea ecx, [ecx+4*ecx]; add ecx, ecx); esi += 4; eax++; cmp eax, 5; jb
        let i: any = edi;                                      // 0x4406a8: mov eax, edi (eax indexes the dword at esi)
        do {
          if ((i & 0x1) === 1) {                          // 0x4406ad..0x4406b6: mov cl, al; and cl, 1; mov dl, 1; cmp cl, dl; jne 0x4406bf
            var_40 = (var_40 + var_58[i]) | 0;            // 0x4406b8..0x4406ba: mov ecx, [esi]; add [ebp-0x40], ecx
          } else {
            var_40 = (var_40 + Math.imul(var_58[i], 10)) | 0; // 0x4406bf..0x4406c6
          }
          i = (i + 1) | 0;                                // 0x4406c9..0x4406cc: add esi, 4; inc eax
        } while (ult(i, 5));                              // 0x4406cd..0x4406d0: cmp eax, 5; jb 0x4406ad
        // 0x4406d2..0x4406de: mov ecx, 0x3039; eax = [ebp-0x40]; xor edx, edx; div ecx; mov [ebp-0x40], edx
        const edx = (var_40 >>> 0) % 0x3039;
        var_40 = edx;
        if (edx === (var_58[5] >>> 0)) {                  // 0x4406e1..0x4406e4: cmp edx, [ebp-0x44]; je 0x44088d
          pc = 0x44088d;
        } else {
          // 0x4406ea..0x4406f7: push 0x11c; call sub_46a378 (operator new); add esp, 4; mov esi, eax
          esi = crtOperatorNew(0x11c);
          zeroInit(esi, 'CBuffer256');                    // decision X2: new memory is zero-filled
          if (esi !== 0) {                                // 0x4406f9..0x4406fb: test esi, esi; je 0x440706
            esi = esi.initBuffer256();                        // 0x4406fd..0x440704: mov ecx, esi; call sub_43e618 (ctor); mov esi, eax
          }
          var_5c.set(esi);                                // 0x440706: mov [ebp-0x5c], esi
          esi.buildMsg102();                                // 0x440709..0x44070b: mov ecx, esi; call sub_43ea68 (no NULL check)
          do {
            eax = this.lockQueues();                        // 0x440710..0x440712: mov ecx, ebx; call sub_4412b0
          } while (eax === 0);                            // 0x440717..0x440719: test eax, eax; je 0x440710
          pc = 0x44086f;                                  // 0x44071b: jmp 0x44086f
        }
      }
      for (;;) {
        switch (pc) {
          case 0x440720:
            eax = this.lockQueues();                        // 0x440720..0x440722: mov ecx, ebx; call sub_4412b0
            if (eax !== 0) { pc = 0x440a76; break; }      // 0x440727..0x440729: test eax, eax; jne 0x440a76
            if (var_5c.get() !== 0) {                     // 0x44072f..0x440733: cmp dword [ebp-0x5c], 0; je 0x440a9f
              eax = var_5c.get().destroy(1); // 0x440739..0x440740: push 1; ecx = [ebp-0x5c]; call [[ecx]]
            }
            pc = 0x440a9f; break;                         // 0x440742: jmp 0x440a9f
          case 0x440747:
            eax = Sleep(0xc8);                            // 0x440747..0x44074c: push 0xc8; call [0x401f14] (Sleep)
            if (edi === 2) { pc = 0x440abf; break; }      // 0x440752..0x440755: cmp edi, 2; je 0x440abf
            var_60 = (var_60 + 0xa) | 0;                  // 0x44075b: add dword [ebp-0x60], 0xa
            pc = 0x440c27; break;                         // 0x44075f: jmp 0x440c27
          case 0x440764:
            var_64 = (var_64 + 1) | 0;                    // 0x440764: inc dword [ebp-0x64]
            // 0x440767..0x440775: eax = [ebp-0x64]; ecx = 4; cdq; idiv ecx; cmp edx, 2; jne 0x440b59
            if (((var_64 % 4) | 0) !== 2) { pc = 0x440b59; break; }
            // 0x44077b..0x440788: push 0x11c; call sub_46a378 (operator new); add esp, 4; mov esi, eax
            esi = crtOperatorNew(0x11c);
            zeroInit(esi, 'CBuffer256');                  // decision X2: new memory is zero-filled
            if (esi !== 0) {                              // 0x44078a..0x44078c: test esi, esi; je 0x440797
              esi = esi.initBuffer256();                      // 0x44078e..0x440795: mov ecx, esi; call sub_43e618 (ctor); mov esi, eax
            }
            var_5c.set(esi);                              // 0x440797: mov [ebp-0x5c], esi
            if (esi === 0) { pc = 0x440b59; break; }      // 0x44079a..0x44079c: test esi, esi; je 0x440b59
            esi.buildMsg100(1);                           // 0x4407a2..0x4407a6: push 1; mov ecx, esi; call sub_43f460
            eax = this.lockQueues();                        // 0x4407ab..0x4407ad: mov ecx, ebx; call sub_4412b0
            if (eax !== 0) { pc = 0x440b30; break; }      // 0x4407b2..0x4407b4: test eax, eax; jne 0x440b30
            if (var_5c.get() !== 0) {                     // 0x4407ba..0x4407be: cmp dword [ebp-0x5c], 0; je 0x440b59
              eax = var_5c.get().destroy(1); // 0x4407c4..0x4407cb: push 1; ecx = [ebp-0x5c]; call [[ecx]]
            }
            pc = 0x440b59; break;                         // 0x4407cd: jmp 0x440b59
          case 0x4407d2:
            // 0x4407d2..0x4407de: push 5; ecx = [ebp-0xc]; call sub_41f3c2 (op 5); mov [ebp-0x68], eax
            eax = var_c.navigate(5);
            var_68 = eax;
            if (eax === 0) { pc = 0x440b91; break; }      // 0x4407dc/0x4407e1: test eax, eax; je 0x440b91
            // 0x4407e7..0x4407f4: push 0x11c; call sub_46a378 (operator new); add esp, 4; mov esi, eax
            esi = crtOperatorNew(0x11c);
            zeroInit(esi, 'CBuffer256');                  // decision X2: new memory is zero-filled
            if (esi !== 0) {                              // 0x4407f6..0x4407f8: test esi, esi; je 0x440803
              esi = esi.initBuffer256();                      // 0x4407fa..0x440801: mov ecx, esi; call sub_43e618 (ctor); mov esi, eax
            }
            var_5c.set(esi);                              // 0x440803: mov [ebp-0x5c], esi
            if (esi === 0) { pc = 0x440b91; break; }      // 0x440806..0x440808: test esi, esi; je 0x440b91
            esi.buildMsg100(2);                           // 0x44080e..0x440812: push 2; mov ecx, esi; call sub_43f460
            eax = this.lockQueues();                        // 0x440817..0x440819: mov ecx, ebx; call sub_4412b0
            if (eax !== 0) { pc = 0x440b68; break; }      // 0x44081e..0x440820: test eax, eax; jne 0x440b68
            if (var_5c.get() !== 0) {                     // 0x440826..0x44082a: cmp dword [ebp-0x5c], 0; je 0x440b91
              eax = var_5c.get().destroy(1); // 0x440830..0x440837: push 1; ecx = [ebp-0x5c]; call [[ecx]]
            }
            pc = 0x440b91; break;                         // 0x440839: jmp 0x440b91
          case 0x44083e:
            // 0x44083e..0x44084b: push 0x11c; call sub_46a378 (operator new); add esp, 4; mov esi, eax
            esi = crtOperatorNew(0x11c);
            zeroInit(esi, 'CBuffer256');                  // decision X2: new memory is zero-filled
            if (esi !== 0) {                              // 0x44084d..0x44084f: test esi, esi; je 0x44085a
              esi = esi.initBuffer256();                      // 0x440851..0x440858: mov ecx, esi; call sub_43e618 (ctor); mov esi, eax
            }
            var_5c.set(esi);                              // 0x44085a: mov [ebp-0x5c], esi
            esi.buildMsg101();                              // 0x44085d..0x44085f: mov ecx, esi; call sub_43f2f4 (no NULL check)
            do {
              eax = this.lockQueues();                      // 0x440864..0x440866: mov ecx, ebx; call sub_4412b0
            } while (eax === 0);                          // 0x44086b..0x44086d: test eax, eax; je 0x440864
            pc = 0x44086f; break;
          case 0x44086f:
            // 0x44086f..0x44087a: push [ebp-0x5c]; push 8; lea ecx, [ebx+0x12c]; call sub_41f3e0 (insert mode 8)
            this.incomingQueue.insertItem(8, var_5c.get());
            eax = this.unlockQueues();                        // 0x44087f..0x440881: mov ecx, ebx; call sub_441290
            return eax;                                   // 0x440886..0x44088c: ret
          case 0x44088d:
            // 0x44088d..0x44089f: push 4; lea ecx, [ebx+0x150]; mov [ebp-4], ecx; call sub_41f3c2 (op 4); mov [ebp-0x68], eax
            eax = this.serverAddressList.navigate(4);
            var_68 = eax;
            if (eax === 0) { pc = 0x44083e; break; }      // 0x44089d/0x4408a2: test eax, eax; je 0x44083e
            // 0x4408a4..0x4408b9: [ebp-0x10] = &ebx+0x170; [ebp-0xc] = [ebp-4] (&ebx+0x150); [ebp-0x8] = &ebx+0x12c
            var_c = this.serverAddressList;
            var_8 = this.incomingQueue;
            pc = 0x4408bc; break;
          case 0x4408bc:
            // 0x4408bc..0x4408c8: push 0x10; ecx = [ebp-0x68] + 8; push ecx; push [ebp-0x10] (&ebx+0x170); call sub_469380 (memcpy)
            // Same split as at 0x44063d: item +0x8..+0xf field-wise, item +0x10..+0x17 (no layout field, 0 under X2) → sin_zero.
            // UNVERIFIED: in the original these heap bytes are whatever operator new left there (X2 models them as 0).
            memmove(this.licenceServerAddress, fieldPtr(var_68, 0x8), 0x8);
            this.licenceServerAddress.field_0x8.fill(0);            // item +0x10..+0x17 → sin_zero (+0x178..+0x17f)
            var_64 = 0;                                  // 0x4408cd: mov dword [ebp-0x64], 0x0
            // 0x4408d4..0x4408ef: [ebp-0x1c] = &ebx+0x16c; [ebp-0x18] = &ebx+0x170; [ebp-0x20] = [ebp-0x14] = &ebx+0x12c
            var_20 = this.incomingQueue;
            var_14 = this.incomingQueue;
            pc = 0x4408f5; break;                         // 0x4408f2: add esp, 0xc
          case 0x4408f5:
            var_60 = 0;                                   // 0x4408f5: mov dword [ebp-0x60], 0x0
            // 0x4408fc..0x440909: push 0x11c; call sub_46a378 (operator new); add esp, 4; mov esi, eax
            esi = crtOperatorNew(0x11c);
            zeroInit(esi, 'CBuffer256');                  // decision X2: new memory is zero-filled
            if (esi !== 0) {                              // 0x44090b..0x44090d: test esi, esi; je 0x440918
              esi = esi.initBuffer256();                      // 0x44090f..0x440916: mov ecx, esi; call sub_43e618 (ctor); mov esi, eax
            }
            var_5c.set(esi);                              // 0x440918: mov [ebp-0x5c], esi
            if (esi === 0) { pc = 0x440764; break; }      // 0x44091b..0x44091d: test esi, esi; je 0x440764
            if (edi === 0) {                              // 0x440923..0x440925: test edi, edi; je 0x440933
              // 0x440933..0x44093a: ecx = [ebp-0x1c]; push [ecx] (+0x16c); mov ecx, esi; call sub_43ec00
              esi.buildMsg85(this.licenceId);
              // 0x44093f..0x440945: push [ebp-0x18] (&ebx+0x170); ecx = [ebp-0x5c]; call sub_4191e0
              var_5c.get().setPeerAddress(this.licenceServerAddress);
            } else if (edi === 1 || edi === 2) {          // 0x440927..0x44092f: cmp edi, 1; je 0x44094c; cmp edi, 2; je 0x44094c
              // 0x44094c..0x440959: push [ebp-0x34]; push [ebp-0x38]; ecx = [ebp-0x1c]; push [ecx] (+0x16c);
              //                     mov ecx, esi; call sub_43e7e0
              esi.buildMsg80(this.licenceId, var_38.get(), var_34);
              // 0x44095e..0x440964: push [ebp-0x18] (&ebx+0x170); ecx = [ebp-0x5c]; call sub_4191e0
              var_5c.get().setPeerAddress(this.licenceServerAddress);
            }                                             // 0x440931: jmp 0x440969
            // 0x440969..0x44096e: push [ebp-0x5c]; mov ecx, ebx; call sub_441d74
            eax = this.sendToServer(var_5c.get());
            if (var_5c.get() !== 0) {                     // 0x440973..0x440977: cmp dword [ebp-0x5c], 0; je 0x440982
              eax = var_5c.get().destroy(1); // 0x440979..0x440980: push 1; ecx = [ebp-0x5c]; call [[ecx]]
            }
            esi = 0;                                      // 0x440982: xor esi, esi
            pc = 0x440984; break;
          case 0x440984:
            eax = this.receiveDatagram(var_5c);                // 0x440984..0x44098a: lea ecx, [ebp-0x5c]; push ecx; mov ecx, ebx; call sub_441040
            if (eax === 0) { pc = 0x440747; break; }      // 0x44098f..0x440991: test eax, eax; je 0x440747
            if (esi !== 0) { pc = 0x440747; break; }      // 0x440997..0x440999: test esi, esi; jne 0x440747
            // 0x44099f..0x4409b7: [ebp-0x2c] = &ebx+0x168; [ebp-0x28] = &ebx+0x164; [ebp-0x24] = &ebx+0x12c
            var_24 = this.incomingQueue;
            pc = 0x4409ba; break;
          case 0x4409ba:
            eax = var_5c.get().getMessageType();               // 0x4409ba..0x4409bd: ecx = [ebp-0x5c]; call sub_41f040
            if (eax === 0x86) { pc = 0x4409d3; break; }   // 0x4409c2..0x4409c7: cmp eax, 0x86; je 0x4409d3
            if (eax === 0x15) { pc = 0x440a43; break; }   // 0x4409c9..0x4409cc: cmp eax, 0x15; je 0x440a43
            pc = 0x440720; break;                         // 0x4409ce: jmp 0x440720
          case 0x4409d3:
            // 0x4409d3..0x4409de: lea eax, [ebp-0x38]; push eax; lea eax, [ebp-0x3c]; push eax; ecx = [ebp-0x5c]; call sub_43f720
            eax = var_5c.get().readMsg86(var_3c, var_38);
            if (eax === 0) { pc = 0x440a2a; break; }      // 0x4409e3..0x4409e5: test eax, eax; je 0x440a2a
            if ((var_3c.get() & 0xffff) !== 0) { pc = 0x440a11; break; } // 0x4409e7..0x4409ec: cmp word [ebp-0x3c], 0; jne 0x440a11
            esi = 1;                                      // 0x4409ee: mov esi, 1
            edi = esi;                                    // 0x4409f3: mov edi, esi
            // 0x4409f5..0x440a01: push 0x78b9aa25; lea ecx, [ebp-0x58]; push ecx; push [ebp-0x38]; call sub_440462
            eax = modularExponentiate(var_38.get(), var_58, 0x78b9aa25);
            var_34 = eax;                                 // 0x440a06: mov [ebp-0x34], eax; 0x440a09: add esp, 0xc
            pc = 0x440a9f; break;                         // 0x440a0c: jmp 0x440a9f
          case 0x440a11:
            var_5c.get().buildMsg102();                     // 0x440a11..0x440a14: ecx = [ebp-0x5c]; call sub_43ea68
            do {
              eax = this.lockQueues();                      // 0x440a19..0x440a1b: mov ecx, ebx; call sub_4412b0
            } while (eax === 0);                          // 0x440a20..0x440a28: test eax, eax; jne 0x44086f; jmp 0x440a19
            pc = 0x44086f; break;
          case 0x440a2a:
            var_5c.get().buildMsg102();                     // 0x440a2a..0x440a2d: ecx = [ebp-0x5c]; call sub_43ea68
            do {
              eax = this.lockQueues();                      // 0x440a32..0x440a34: mov ecx, ebx; call sub_4412b0
            } while (eax === 0);                          // 0x440a39..0x440a41: test eax, eax; jne 0x44086f; jmp 0x440a32
            pc = 0x44086f; break;
          case 0x440a43:
            // 0x440a43..0x440a50: push [ebp-0x2c] (&ebx+0x168); push [ebp-0x28] (&ebx+0x164); lea ecx, [ebp-0x3c];
            //                     push ecx; ecx = [ebp-0x5c]; call sub_43f6c6
            eax = var_5c.get().readMsg15(var_3c, ref(this, 'field_0x164'), ref(this, 'field_0x168'));
            if (eax !== 0) { pc = 0x440ba0; break; }      // 0x440a55..0x440a57: test eax, eax; jne 0x440ba0
            pc = 0x440a5d; break;
          case 0x440a5d:
            var_5c.get().buildMsg102();                     // 0x440a5d..0x440a60: ecx = [ebp-0x5c]; call sub_43ea68
            pc = 0x440a65; break;
          case 0x440a65:
            do {
              eax = this.lockQueues();                      // 0x440a65..0x440a67: mov ecx, ebx; call sub_4412b0
            } while (eax === 0);                          // 0x440a6c..0x440a74: test eax, eax; jne 0x44086f; jmp 0x440a65
            pc = 0x44086f; break;
          case 0x440a76:
            // 0x440a76..0x440a7e: push [ebp-0x5c]; push 8; ecx = [ebp-0x24] (&ebx+0x12c); call sub_41f3e0 (insert mode 8)
            r = var_24.insertItem(8, var_5c.get());
            eax = r;
            // 0x440a83..0x440a8d: cmp ax, 1; je 0x440a98; cmp dword [ebp-0x5c], 0; je 0x440a98
            if ((r & 0xffff) !== 1 && var_5c.get() !== 0) {
              eax = var_5c.get().destroy(1); // 0x440a8f..0x440a96: push 1; ecx = [ebp-0x5c]; call [[ecx]]
            }
            eax = this.unlockQueues();                        // 0x440a98..0x440a9a: mov ecx, ebx; call sub_441290
            pc = 0x440a9f; break;
          case 0x440a9f:
            eax = this.receiveDatagram(var_5c);                // 0x440a9f..0x440aa5: lea ecx, [ebp-0x5c]; push ecx; mov ecx, ebx; call sub_441040
            if (eax === 0) { pc = 0x440747; break; }      // 0x440aaa..0x440aac: test eax, eax; je 0x440747
            if (esi !== 0) { pc = 0x440747; break; }      // 0x440ab2..0x440ab4: test esi, esi; jne 0x440747
            pc = 0x4409ba; break;                         // 0x440aba: jmp 0x4409ba
          case 0x440abf:
            var_60 = (var_60 + 1) | 0;                    // 0x440abf: inc dword [ebp-0x60]
            // 0x440ac2..0x440ad0: eax = [ebp-0x60]; ecx = 0xa; cdq; idiv ecx; cmp edx, 5; jne 0x440c27
            if (((var_60 % 10) | 0) !== 5) { pc = 0x440c27; break; }
            // 0x440ad6..0x440ae5: push 0x11c; call sub_46a378 (operator new); add esp, 4; mov [ebp-0x30], eax
            eax = crtOperatorNew(0x11c);
            zeroInit(eax, 'CBuffer256');                  // decision X2: new memory is zero-filled
            var_30 = eax;
            if (eax !== 0) {                              // 0x440ae3/0x440ae8: test eax, eax; je 0x440af4
              var_30 = eax.initBuffer256();                   // 0x440aea..0x440af1: mov ecx, eax; call sub_43e618 (ctor); mov [ebp-0x30], eax
            }
            var_5c.set(var_30);                           // 0x440af4..0x440af7: ecx = [ebp-0x30]; mov [ebp-0x5c], ecx
            if (var_30 === 0) { pc = 0x440c27; break; }   // 0x440afa..0x440afc: test ecx, ecx; je 0x440c27
            var_30.buildMsg100(1);                        // 0x440b02..0x440b04: push 1; call sub_43f460 (ecx = [ebp-0x30])
            eax = this.lockQueues();                        // 0x440b09..0x440b0b: mov ecx, ebx; call sub_4412b0
            if (eax !== 0) { pc = 0x440bfe; break; }      // 0x440b10..0x440b12: test eax, eax; jne 0x440bfe
            if (var_5c.get() !== 0) {                     // 0x440b18..0x440b1c: cmp dword [ebp-0x5c], 0; je 0x440c27
              eax = var_5c.get().destroy(1); // 0x440b22..0x440b29: push 1; ecx = [ebp-0x5c]; call [[ecx]]
            }
            pc = 0x440c27; break;                         // 0x440b2b: jmp 0x440c27
          case 0x440b30:
            // 0x440b30..0x440b38: push [ebp-0x5c]; push 8; ecx = [ebp-0x14] (&ebx+0x12c); call sub_41f3e0 (insert mode 8)
            r = var_14.insertItem(8, var_5c.get());
            eax = r;
            // 0x440b3d..0x440b47: cmp ax, 1; je 0x440b52; cmp dword [ebp-0x5c], 0; je 0x440b52
            if ((r & 0xffff) !== 1 && var_5c.get() !== 0) {
              eax = var_5c.get().destroy(1); // 0x440b49..0x440b50: push 1; ecx = [ebp-0x5c]; call [[ecx]]
            }
            eax = this.unlockQueues();                        // 0x440b52..0x440b54: mov ecx, ebx; call sub_441290
            pc = 0x440b59; break;
          case 0x440b59:
            if ((var_64 | 0) >= 0xa) { pc = 0x4407d2; break; } // 0x440b59..0x440b5d: cmp dword [ebp-0x64], 0xa; jge 0x4407d2
            pc = 0x4408f5; break;                         // 0x440b63: jmp 0x4408f5
          case 0x440b68:
            // 0x440b68..0x440b70: push [ebp-0x5c]; push 8; ecx = [ebp-0x8] (&ebx+0x12c); call sub_41f3e0 (insert mode 8)
            r = var_8.insertItem(8, var_5c.get());
            eax = r;
            // 0x440b75..0x440b7f: cmp ax, 1; je 0x440b8a; cmp dword [ebp-0x5c], 0; je 0x440b8a
            if ((r & 0xffff) !== 1 && var_5c.get() !== 0) {
              eax = var_5c.get().destroy(1); // 0x440b81..0x440b88: push 1; ecx = [ebp-0x5c]; call [[ecx]]
            }
            eax = this.unlockQueues();                        // 0x440b8a..0x440b8c: mov ecx, ebx; call sub_441290
            pc = 0x440b91; break;
          case 0x440b91:
            if (var_68 === 0) { pc = 0x44083e; break; }   // 0x440b91..0x440b95: cmp dword [ebp-0x68], 0; je 0x44083e
            pc = 0x4408bc; break;                         // 0x440b9b: jmp 0x4408bc
          case 0x440ba0: {
            const ecx = i16(var_3c.get());                // 0x440ba0: movsx ecx, word [ebp-0x3c]
            if (ecx === 0) {                              // 0x440ba4..0x440ba6: test ecx, ecx; je 0x440bb7
              if (var_5c.get() !== 0) {                   // 0x440bb7..0x440bbb: cmp dword [ebp-0x5c], 0; je 0x440bc6
                eax = var_5c.get().destroy(1); // 0x440bbd..0x440bc4: push 1; ecx = [ebp-0x5c]; call [[eax]]
              }
              return eax;                                 // 0x440bc6..0x440bcc: ret
            }
            if (ecx === 2) {                              // 0x440ba8..0x440bab: cmp ecx, 2; je 0x440bcd
              var_5c.get().buildMsg104();                   // 0x440bcd..0x440bd0: ecx = [ebp-0x5c]; call sub_43eb75
              pc = 0x440a65; break;                       // 0x440bd5: jmp 0x440a65
            }
            if (ecx === 3) {                              // 0x440bad..0x440bb0: cmp ecx, 3; je 0x440bda
              edi = 2;                                    // 0x440bda: mov edi, 2
              var_60 = 0;                                 // 0x440bdf..0x440be1: xor ecx, ecx; mov [ebp-0x60], ecx
              var_64 = 0;                                 // 0x440be4: mov [ebp-0x64], ecx
              if (var_5c.get() !== 0) {                   // 0x440be7..0x440bea: cmp [ebp-0x5c], ecx; je 0x440a9f
                eax = var_5c.get().destroy(1); // 0x440bf0..0x440bf7: push 1; ecx = [ebp-0x5c]; call [[ecx]]
              }
              pc = 0x440a9f; break;                       // 0x440bf9: jmp 0x440a9f
            }
            pc = 0x440a5d; break;                         // 0x440bb2: jmp 0x440a5d
          }
          case 0x440bfe:
            // 0x440bfe..0x440c06: push [ebp-0x5c]; push 8; ecx = [ebp-0x20] (&ebx+0x12c); call sub_41f3e0 (insert mode 8)
            r = var_20.insertItem(8, var_5c.get());
            eax = r;
            // 0x440c0b..0x440c15: cmp ax, 1; je 0x440c20; cmp dword [ebp-0x5c], 0; je 0x440c20
            if ((r & 0xffff) !== 1 && var_5c.get() !== 0) {
              eax = var_5c.get().destroy(1); // 0x440c17..0x440c1e: push 1; ecx = [ebp-0x5c]; call [[ecx]]
            }
            eax = this.unlockQueues();                        // 0x440c20..0x440c22: mov ecx, ebx; call sub_441290
            pc = 0x440c27; break;
          case 0x440c27:
            if ((var_60 | 0) >= 0x64) { pc = 0x440764; break; } // 0x440c27..0x440c2b: cmp dword [ebp-0x60], 0x64; jge 0x440764
            if (esi !== 0) { pc = 0x440764; break; }      // 0x440c31..0x440c33: test esi, esi; jne 0x440764
            pc = 0x440984; break;                         // 0x440c39: jmp 0x440984
        }
      }
    }

    // Port of sub_440c40 — PseudoC-result/sub_440c40.c; ghidra fcn.00440c40.c; disasm 0x440c40
    // __thiscall (ecx = this, saved at [ebp-8] @0x440c48), plain ret. Walks list +0x140 and returns the address
    // (item + 8, the item's SOCKADDR_IN part) of the first CRefItem_48d6b0 whose +0x18 is nonzero, else 0.
    /** Returns the socket address of the first flagged peer in list +0x140, else 0. */
    findFirstActivePeerAddress(): any {
      // 0x440c4b..0x440c59: push 4; ecx = [ebp-8] + 0x140; mov [ebp-4], ecx; call sub_41f3c2 (op 4)
      const var_4 = this.peerList;
      let ebx: any = var_4.navigate(4);                     // 0x440c5e: mov ebx, eax
      if (ebx === 0) {                                    // 0x440c60..0x440c62: test ebx, ebx; jne 0x440c6c
        return 0;                                         // 0x440c64: xor eax, eax
      }
      const esi = var_4;                                  // 0x440c6c: mov esi, [ebp-4]
      do {
        if (ebx.field_0x18 !== 0) {                       // 0x440c6f..0x440c73: cmp dword [ebx+0x18], 0; je 0x440c7e
          return fieldPtr(ebx, 0x8);                      // 0x440c75: lea eax, [ebx+0x8]
        }
        ebx = esi.navigate(5);                         // 0x440c7e..0x440c87: push 5; mov ecx, esi; call sub_41f3c2 (op 5); mov ebx, eax
      } while (ebx !== 0);                                // 0x440c89..0x440c8b: test ebx, ebx; jne 0x440c6f
      return 0;                                           // 0x440c8d: jmp 0x440c64 (xor eax, eax)
    }

    // Port of sub_440c90 — PseudoC-result/sub_440c90.c; ghidra fcn.00440c90.c; disasm 0x440c90
    // __thiscall (ecx = this, @0x440c9c), plain ret. Start: WSAStartup(1.1), creates the UDP socket (+0x0), binds it
    // to local port htons(0x29fe), resolves the server address (+0x108 from +0x4 / port +0x104) and the secondary
    // address (+0x180 from sub_436c50(profile) / port 0x31dc, also appended to list +0x140 as a CRefItem_48d6b0),
    // makes the socket non-blocking (sub_433af0) and starts the receive thread sub_4403e0 (sub_46cc10).
    // Returns 0 on success (or when the socket already exists), 1..6 for the failure points.
    /** Starts Winsock, binds the UDP socket, resolves server addresses, starts receive thread. */
    start(): any {
      let edi: any = 0;                                        // 0x440c9e: xor edi, edi
      // [ebp-0x2a4..ebp-0x115]: WSADATA (0x190 bytes). No W32_WSADATA layout exists (spec gap): raw buffer (§12c).
      const var_2a4 = new Uint8Array(0x190);
      let var_114: any = 0;                                    // [ebp-0x114]: HOSTENT* (gethostbyname result)
      const var_110 = zeroInit({}, 'SOCKADDR_IN');        // [ebp-0x110..ebp-0x101]: local SOCKADDR_IN (decision X4)
      const var_100 = new Uint8Array(0x100);              // [ebp-0x100..ebp-0x1]: host name buffer (§12c)
      // 0x440ca0..0x440ca7: mov ecx, 0xffffffff; cmp dword [ebx], ecx; jne 0x440f1e
      if ((this.socket | 0) !== -1) {
        return 0;                                         // 0x440f1e: xor eax, eax; 0x440f26: ret
      }
      // 0x440cad..0x440cb9: lea edx, [ebp-0x2a4]; push edx; push 0x101; call 0x472c32 (WSAStartup)
      let eax: any = Ordinal_WSOCK32_115(0x101, var_2a4);
      if (eax !== 0) {                                    // 0x440cbe..0x440cc0: test eax, eax; jne 0x440f27
        return 1;                                         // 0x440f27: mov eax, 0x1; 0x440f32: ret
      }
      // 0x440cc6..0x440cce: mov cl, 1; cmp byte [ebp-0x2a4], cl; jne 0x440f33 (wVersion low byte)
      // 0x440cd4..0x440ce0: movzx eax, word [ebp-0x2a4]; sar eax, 8; cmp al, cl; jne 0x440f33 (wVersion high byte)
      if (var_2a4[0] !== 1 || ((rd16u(var_2a4, 0) >> 8) & 0xff) !== 1) {
        Ordinal_WSOCK32_116();                            // 0x440f33: call 0x472c38 (WSACleanup)
        return 2;                                         // 0x440f38: mov eax, 0x2; 0x440f43: ret
      }
      // 0x440ce6..0x440ceb: push edi (0); push 2; push 2; call 0x472c5c (socket(AF_INET, SOCK_DGRAM, 0))
      eax = Ordinal_WSOCK32_23(2, 2, edi);
      this.socket = eax | 0;                            // 0x440cf0: mov [ebx], eax
      if ((eax | 0) === -1) {                             // 0x440cf2..0x440cf5: cmp eax, -1; je 0x440f44
        Ordinal_WSOCK32_116();                            // 0x440f44: call 0x472c38 (WSACleanup)
        return 3;                                         // 0x440f49: mov eax, 0x3; 0x440f54: ret
      }
      var_110.field_0x0 = 2;                              // 0x440cfb: mov word [ebp-0x110], 0x2 (sin_family)
      // 0x440d04..0x440d10: push 0xff; lea ecx, [ebp-0x100]; push ecx; call 0x472c62 (gethostname)
      eax = Ordinal_WSOCK32_57(var_100, 0xff);
      let fail3: any = false;
      if ((eax | 0) === -1) {                             // 0x440d15..0x440d18: cmp eax, -1; je 0x440f55
        fail3 = true;
      } else {
        // 0x440d1e..0x440d25: lea ecx, [ebp-0x100]; push ecx; call 0x472c68 (gethostbyname)
        eax = Ordinal_WSOCK32_52(var_100);
        var_114 = eax;                                    // 0x440d2c: mov [ebp-0x114], eax
        if (eax === 0) fail3 = true;                      // 0x440d2a/0x440d32: test eax, eax; je 0x440f55
      }
      if (fail3) {
        Ordinal_WSOCK32_3(this.socket);                 // 0x440f55..0x440f57: push [ebx]; call 0x472c80 (closesocket)
        Ordinal_WSOCK32_116();                            // 0x440f5c: call 0x472c38 (WSACleanup)
        return 3;                                         // 0x440f61: mov eax, 0x3; 0x440f6c: ret
      }
      var_110.field_0x4 = edi >>> 0;                      // 0x440d38: mov [ebp-0x10c], edi (sin_addr = 0)
      // UNVERIFIED: sin_zero [ebp-0x108..ebp-0x101] is never written (stack garbage); it stays 0 from zeroInit (§12d).
      let esi: any = 0x29fe;                                   // 0x440d3e: mov esi, 0x29fe
      do {
        // 0x440d43..0x440d49: push esi; call 0x472c6e (htons); mov word [ebp-0x10e], ax
        var_110.field_0x2 = Ordinal_WSOCK32_9(esi) & 0xffff;
        // 0x440d50..0x440d5b: push 0x10; lea ecx, [ebp-0x110]; push ecx; push [ebx]; call 0x472c74 (bind)
        eax = Ordinal_WSOCK32_2(this.socket, var_110, 0x10);
        if (eax === 0) {                                  // 0x440d60..0x440d62: test eax, eax; jne 0x440d69
          edi = 1;                                        // 0x440d64: mov edi, 0x1
        }
        esi = (esi & 0xffff0000) | ((esi + 1) & 0xffff); // 0x440d69: inc si
        if ((edi & 0xffff) !== 0) break;                  // 0x440d6b..0x440d6e: test di, di; jne 0x440d77
      } while ((esi & 0xffff) < 0x29ff);                  // 0x440d70..0x440d75: cmp si, 0x29ff; jb 0x440d43 (unsigned)
      let pc: any;
      if ((edi & 0xffff) === 0) {                         // 0x440d77..0x440d7a: test di, di; je 0x440fa8
        pc = 0x440fa8;
      } else {
        pc = 0x440d80;
      }
      for (;;) {
        switch (pc) {
          case 0x440d80: {
            // 0x440d80..0x440d89: mov al, byte [ebx+4]; cmp al, 0x30; jl 0x440d8b; cmp al, 0x39; jle 0x440da2 (signed)
            let al: any = this.serverHostName[0];
            if (al < 0x30 || al > 0x39) {
              // 0x440d8b..0x440d8f: lea eax, [ebx+4]; push eax; call 0x472c68 (gethostbyname)
              eax = Ordinal_WSOCK32_52(this.serverHostName);
              var_114 = eax;                              // 0x440d96: mov [ebp-0x114], eax
              if (eax === 0) { pc = 0x440e37; break; }    // 0x440d94/0x440d9c: test eax, eax; je 0x440e37
            }
            this.serverAddress.field_0x0 = 2;                // 0x440da2: mov word [ebx+0x108], 0x2 (sin_family)
            al = this.serverHostName[0];                        // 0x440dab: mov al, byte [ebx+4]
            if (al < 0x30 || al > 0x39) {                 // 0x440dae..0x440db4: cmp al, 0x30; jl; cmp al, 0x39; jle 0x440ddd
              // 0x440db6..0x440dd8: movsx eax, word [hostent+0xa] (h_length); push eax; push dword [[hostent+0xc]]
              // (h_addr_list[0]); lea eax, [ebx+0x10c]; push eax; call 0x469380 (memmove); add esp, 0xc
              // The h_length host bytes are deserialized into sin_addr (and on into sin_zero when h_length > 4) by the
              // sub_469380 struct<->bytes rule (_conventions.md §12b).
              memmove(fieldPtr(this.serverAddress, 0x4), var_114.field_0xc[0], i16(var_114.field_0xa));
            } else {
              // 0x440ddd..0x440de6: lea eax, [ebx+4]; push eax; call 0x472c50 (inet_addr); mov [ebx+0x10c], eax
              this.serverAddress.field_0x4 = Ordinal_WSOCK32_10(this.serverHostName) >>> 0;
            }
            // 0x440dec..0x440df7: push dword [ebx+0x104]; call 0x472c6e (htons); mov word [ebx+0x10a], ax
            this.serverAddress.field_0x2 = Ordinal_WSOCK32_9(this.serverPort) & 0xffff;
            // 0x440dfe..0x440e10: ecx = [0x477994]; call sub_414b40; mov ecx, eax; call sub_436c50; mov edi, eax
            edi = G.data_477994.getConfig().getLocalAddress();
            if (cbyte(edi, 0) === 0) { pc = 0x440eec; break; } // 0x440e12..0x440e15: cmp byte [edi], 0x0; je 0x440eec
            let cl: any = csbyte(edi, 0);                      // 0x440e1b: mov cl, byte [edi]
            if (cl < 0x30 || cl > 0x39) {                 // 0x440e1d..0x440e25: cmp cl, 0x30; jl; cmp cl, 0x39; jle 0x440e55
              eax = Ordinal_WSOCK32_52(edi);              // 0x440e27..0x440e28: push edi; call 0x472c68 (gethostbyname)
              var_114 = eax;                              // 0x440e2f: mov [ebp-0x114], eax
              if (eax === 0) { pc = 0x440e37; break; }    // 0x440e2d/0x440e35: test eax, eax; jne 0x440e55
            }
            pc = 0x440e55; break;
          }
          case 0x440e37:
            Ordinal_WSOCK32_3(this.socket);             // 0x440e37..0x440e39: push [ebx]; call 0x472c80 (closesocket)
            Ordinal_WSOCK32_116();                        // 0x440e3e: call 0x472c38 (WSACleanup)
            this.socket = -1;                           // 0x440e43: mov dword [ebx], 0xffffffff
            return 4;                                     // 0x440e49: mov eax, 0x4; 0x440e54: ret
          case 0x440e55: {
            this.secondaryServerAddress.field_0x0 = 2;                // 0x440e55: mov word [ebx+0x180], 0x2 (sin_family)
            const cl = csbyte(edi, 0);                    // 0x440e5e: mov cl, byte [edi]
            if (cl < 0x30 || cl > 0x39) {                 // 0x440e60..0x440e68: cmp cl, 0x30; jl; cmp cl, 0x39; jle 0x440e91
              // 0x440e6a..0x440e8c: movsx ecx, word [hostent+0xa]; push ecx; push dword [[hostent+0xc]];
              // lea ecx, [ebx+0x184]; push ecx; call 0x469380 (memmove); add esp, 0xc
              // Struct-field destination / host byte buffer source: §12b struct<->bytes rule (see 0x440dd3).
              memmove(fieldPtr(this.secondaryServerAddress, 0x4), var_114.field_0xc[0], i16(var_114.field_0xa));
            } else {
              // 0x440e91..0x440e97: push edi; call 0x472c50 (inet_addr); mov [ebx+0x184], eax
              this.secondaryServerAddress.field_0x4 = Ordinal_WSOCK32_10(edi) >>> 0;
            }
            // 0x440e9d..0x440ea7: push 0x31dc; call 0x472c6e (htons); mov word [ebx+0x182], ax
            this.secondaryServerAddress.field_0x2 = Ordinal_WSOCK32_9(0x31dc) & 0xffff;
            // 0x440eae..0x440eb8: push 0x1c; call sub_46a378 (operator new); add esp, 4; mov esi, eax
            esi = crtOperatorNew(0x1c);
            zeroInit(esi, 'CRefItem_48d6b0');             // decision X2: new memory is zero-filled
            if (esi !== 0) {                              // 0x440eba..0x440ebc: test esi, esi; je 0x440ec7
              esi = esi.initRefItem48d6b0();                      // 0x440ebe..0x440ec5: mov ecx, esi; call sub_43e580 (ctor); mov esi, eax
            }
            if (esi === 0) { pc = 0x440eec; break; }      // 0x440ec7..0x440ec9: test esi, esi; je 0x440eec
            // 0x440ecb..0x440ed3: push 0x31dc; push edi; mov ecx, esi; call sub_43e5a1
            // (sub_43e5a1 reads edi on some path; _abi.json: not a parameter, uninitialised-path read)
            eax = esi.resolveAddress(edi, 0x31dc);
            if (eax !== 0) {                              // 0x440ed8..0x440eda: test eax, eax; jne 0x440f6d
              // 0x440f6d..0x440f76: push esi; push 4; lea ecx, [ebx+0x140]; call sub_41f3e0 (insert mode 4)
              eax = this.peerList.insertItem(4, esi);
              if ((eax & 0xffff) === 1) { pc = 0x440eec; break; } // 0x440f7b..0x440f7f: cmp ax, 1; je 0x440eec
              // 0x440f85: jmp 0x440ee0
            }
            if (esi !== 0) {                              // 0x440ee0..0x440ee2: test esi, esi; je 0x440eec
              esi.destroy(1);                    // 0x440ee4..0x440eea: push 1; mov ecx, esi; call [[esi]]
            }
            pc = 0x440eec; break;
          }
          case 0x440eec:
            // 0x440eec..0x440ef3: push [ebx]; call sub_433af0; add esp, 4
            eax = setSocketNonBlocking(this.socket);
            if ((eax | 0) === -1) {                       // 0x440ef6..0x440ef9: cmp eax, -1; je 0x440f8a
              Ordinal_WSOCK32_3(this.socket);           // 0x440f8a..0x440f8c: push [ebx]; call 0x472c80 (closesocket)
              Ordinal_WSOCK32_116();                      // 0x440f91: call 0x472c38 (WSACleanup)
              this.socket = -1;                         // 0x440f96: mov dword [ebx], 0xffffffff
              return 5;                                   // 0x440f9c: mov eax, 0x5; 0x440fa7: ret
            }
            // 0x440eff..0x440f0c: push ebx; push 0; push 0x4403e0 (thread proc VA); call sub_46cc10; add esp, 0xc
            eax = crtBeginThread(0x4403e0, 0, this);
            this.receiveThread = eax;                        // 0x440f0f: mov [ebx+0x160], eax
            if ((eax | 0) === -1) { pc = 0x440fa8; break; } // 0x440f15..0x440f18: cmp eax, -1; je 0x440fa8
            return 0;                                     // 0x440f1e: xor eax, eax; 0x440f26: ret
          case 0x440fa8:
            Ordinal_WSOCK32_3(this.socket);             // 0x440fa8..0x440faa: push [ebx]; call 0x472c80 (closesocket)
            Ordinal_WSOCK32_116();                        // 0x440faf: call 0x472c38 (WSACleanup)
            this.socket = -1;                           // 0x440fb4: mov dword [ebx], 0xffffffff
            return 6;                                     // 0x440fba: mov eax, 0x6; 0x440fc5: ret
        }
      }
    }

    // Port of sub_440fe0 — PseudoC-result/sub_440fe0.c; ghidra fcn.00440fe0.c; disasm 0x440fe0
    // __thiscall (ecx = this, @0x440fe5), 1 stack slot (ret 4): s0 = CBuffer256** out-param (ref).
    // Pops the first message of the incoming queue +0x12c under the mutex. Returns 1 if one was taken, else 0
    // (*s0 is written only when the mutex was acquired).
    /** Pops the first incoming queued message under the mutex; returns 1 if one was taken. */
    popIncomingMessage(outMessage: any): any {
      let eax: any = this.lockQueues();                          // 0x440fe7..0x440fe9: mov ecx, ebx; call sub_4412b0 (lock)
      if (eax === 0) {                                    // 0x440fee..0x440ff0: test eax, eax; je 0x441026
        return 0;                                         // 0x441026: xor eax, eax; 0x44102c: ret 4
      }
      // 0x440ff2..0x440ffd: push 4; lea ecx, [ebx+0x12c]; mov [ebp-4], ecx; call sub_41f3c2 (op 4)
      const var_4 = this.incomingQueue;
      eax = var_4.navigate(4);
      outMessage.set(eax);                                      // 0x441002..0x441005: mov ecx, [ebp+8]; mov [ecx], eax
      if (eax === 0) {                                    // 0x441007..0x441009: test eax, eax; je 0x44102f
        this.unlockQueues();                                  // 0x44102f..0x441031: mov ecx, ebx; call sub_441290 (unlock)
        return 0;                                         // 0x441036: xor eax, eax; 0x44103c: ret 4
      }
      var_4.removeCurrent();                                  // 0x44100b..0x44100e: mov ecx, [ebp-4]; call sub_41f670
      this.unlockQueues();                                    // 0x441013..0x441015: mov ecx, ebx; call sub_441290 (unlock)
      return 1;                                           // 0x44101a: mov eax, 0x1; 0x441023: ret 4
    }

    // Port of sub_441290 — PseudoC-result/sub_441290.c; ghidra fcn.00441290.c; disasm 0x441290
    // __thiscall (ecx = this), plain ret. Unlock: ReleaseMutex(+0x118); returns its result.
    /** Releases the queue mutex +0x118. */
    unlockQueues(): any {
      // 0x441294..0x4412a0: mov [ebp-4], ecx; eax = [ebp-4]; push dword [eax+0x118]; call [0x401ed0] (ReleaseMutex)
      return ReleaseMutex(this.queueMutex);
    }

    // Port of sub_4412b0 — PseudoC-result/sub_4412b0.c; ghidra fcn.004412b0.c; disasm 0x4412b0
    // __thiscall (ecx = this), plain ret. Lock: WaitForSingleObject(+0x118, 0x9c4); returns 1 when the wait returned
    // WAIT_OBJECT_0 (0), else 0 (also when the mutex handle is 0).
    /** Waits up to 2500 ms for the queue mutex; returns 1 when acquired. */
    lockQueues(): any {
      const eax = this.queueMutex;                       // 0x4412b4..0x4412ba: mov [ebp-4], ecx; eax = [[ebp-4]+0x118]
      if (eax !== 0) {                                    // 0x4412c0..0x4412c2: test eax, eax; je 0x4412dd
        // 0x4412c4..0x4412ca: push 0x9c4; push eax; call [0x401ed4] (WaitForSingleObject)
        if (WaitForSingleObject(eax, 0x9c4) === 0) {      // 0x4412d0..0x4412d2: test eax, eax; jne 0x4412dd
          return 1;                                       // 0x4412d4: mov eax, 0x1; 0x4412dc: ret
        }
      }
      return 0;                                           // 0x4412dd: xor eax, eax; 0x4412e2: ret
    }

    // Port of sub_4412e3 — PseudoC-result/sub_4412e3.c; ghidra fcn.004412e3.c; disasm 0x4412e3
    // __thiscall (ecx = this, @0x4412ec), plain ret. Body of the receive thread (called by sub_4403e0 @0x4403e6).
    // Phase 1 (0x4415a0 loop, up to 0x5dc ticks of Sleep(100)): polls messages (sub_441040), handles types
    // 0x29 (peer counts → [ebp-0x5c]), 0x2a (sub_4402e0), 0x2b (sub_4401e1), forwards the rest to the incoming
    // queue +0x12c, periodically re-sends a server request (sub_43f4f0 / sub_441d74) cycling the server host list.
    // Phase 2 (0x441341): licence check (sub_4405f8), then the main loop (0x441417) while +0x13c != 0: sends the
    // outgoing queue +0x11c, receives messages (types 0x16 / 0x15 handled locally), keep-alives every 120 s.
    // The control flow is mirrored with a block-address dispatcher (pc = original block address).
    // Returns the stale eax at 0x441564 (tracked below; the only caller sub_4403e0 does not read it).
    /** Receive-thread body: server discovery, licence check, then send/receive loop. */
    runReceiveThread(): any {
      let var_68: any = 0;                                     // 0x4412ee..0x4412f0: xor eax, eax; mov [ebp-0x68], eax
      let var_64: any = 0;                                     // 0x4412f3: mov [ebp-0x64], eax
      let var_60: any = 0;                                     // 0x4412f6: mov [ebp-0x60], eax
      let var_5c: any = 0;                                     // 0x4412f9: mov [ebp-0x5c], eax
      let var_58: any = 0x33;                                  // 0x4412fc: mov dword [ebp-0x58], 0x33
      let var_54: any = 0;                                     // 0x441303: mov [ebp-0x54], eax
      let var_48: any = 0xfffe2b40 | 0;                        // 0x441306: mov dword [ebp-0x48], 0xfffe2b40 (-120000)
      const var_6c = localRef(0);                         // [ebp-0x6c]: current CBuffer256 (out-param of sub_441040)
      // [ebp-0x50] / [ebp-0x4c]: int32 out-params of sub_43ffa0 (read only when it returned nonzero).
      const var_50 = localRef(0);
      const var_4c = localRef(0);
      let eax: any;
      let esi: any;
      let edi: any;
      let r: any;
      // 0x44130d..0x441312: call sub_408b87 (GetTickCount); push eax
      const tick = readTickCount();
      // 0x441313..0x441325: ecx = [0x477994]; call sub_414b40; mov ecx, eax; call sub_442190; mov ecx, eax
      let cnt: any = G.data_477994.getConfig().getServerAddressCount();
      // 0x441327..0x44132b: pop eax; cdq; idiv ecx; mov [ebp-0x44], edx (signed remainder)
      let var_44: any = irem32(tick, cnt, 0x441329);
      this.isRunning = 1;                                // 0x44132e..0x441333: mov eax, 0x1; mov [ebx+0x13c], eax
      // 0x441339..0x44133b: test eax, eax; jne 0x44156b (always taken: eax = 1)
      let pc: any = 0x44156b;
      for (;;) {
        switch (pc) {
          // ---------------------------------------------------------------- phase 2 entry
          case 0x441341:
            // 0x441341..0x441350: lea ecx, [ebx+0x150]; call sub_414d80; cmp ax, 0x1; jl 0x441679 (signed 16-bit)
            if (i16(this.serverAddressList.getCount()) < 1) { pc = 0x441679; break; }
            this.runLicenceHandshake();                              // 0x441356..0x441358: mov ecx, ebx; call sub_4405f8
            // 0x44135d..0x44136a: push 0x11c; call sub_46a378 (operator new); add esp, 4; mov esi, eax
            esi = crtOperatorNew(0x11c);
            zeroInit(esi, 'CBuffer256');                  // decision X2: new memory is zero-filled
            eax = esi;
            if (esi !== 0) {                              // 0x44136c..0x44136e: test esi, esi; je 0x441379
              eax = esi.initBuffer256();                      // 0x441370..0x441372: mov ecx, esi; call sub_43e618 (ctor)
              esi = eax;                                  // 0x441377: mov esi, eax
            }
            var_6c.set(esi);                              // 0x441379: mov [ebp-0x6c], esi
            if (esi === 0) { pc = 0x4413c1; break; }      // 0x44137c..0x44137e: test esi, esi; je 0x4413c1
            do {
              eax = this.lockQueues();                      // 0x441380..0x441382: mov ecx, ebx; call sub_4412b0 (lock)
            } while (eax === 0);                          // 0x441387..0x441389: test eax, eax; je 0x441380
            var_6c.get().buildMsg100(3);                  // 0x44138b..0x441390: push 3; mov ecx, [ebp-0x6c]; call sub_43f460
            // 0x441395..0x4413a0: push [ebp-0x6c]; push 8; lea ecx, [ebx+0x12c]; call sub_41f3e0 (insert mode 8)
            eax = this.incomingQueue.insertItem(8, var_6c.get());
            // 0x4413a5..0x4413af: cmp ax, 1; je 0x4413ba; cmp dword [ebp-0x6c], 0; je 0x4413ba
            if ((eax & 0xffff) !== 1 && var_6c.get() !== 0) {
              eax = var_6c.get().destroy(1); // 0x4413b1..0x4413b8: push 1; mov ecx, [ebp-0x6c]; call [[ecx]]
            }
            eax = this.unlockQueues();                        // 0x4413ba..0x4413bc: mov ecx, ebx; call sub_441290 (unlock)
            pc = 0x4413c1; break;
          case 0x4413c1:
            var_64 = 0;                                   // 0x4413c1: mov dword [ebp-0x64], 0x0
            if (this.isRunning === 0) { pc = 0x441564; break; } // 0x4413c8..0x4413cf: cmp dword [ebx+0x13c], 0x0; je 0x441564
            // 0x4413d5..0x441414: [ebp-0x1c] = &+0x11c; [ebp-0x18] = [ebp-0x20] = &+0x140; [ebp-0x14] = &+0x182;
            //                     [ebp-0x10] = &+0x190; [ebp-0xc] = &+0x16c; [ebp-0x8] = &+0x170; [ebp-0x4] = &+0x13c
            //                     (field aliases; the port accesses the fields directly)
            pc = 0x441417; break;
          case 0x441417:
            // 0x441417..0x441420: mov ecx, ebx; call sub_4412b0 (lock); test eax, eax; je 0x4414ba
            if (this.lockQueues() === 0) { pc = 0x4414ba; break; }
            // 0x441426..0x441430: push 4; mov ecx, [ebp-0x1c]; call sub_41f3c2 (op 4); mov [ebp-0x6c], eax
            var_6c.set(this.outgoingQueue.navigate(4));
            if (var_6c.get() === 0) { pc = 0x4414a0; break; } // 0x441433..0x441435: test eax, eax; je 0x4414a0
            // 0x441437..0x44143d: lea edi, [ebx+0x182]; lea esi, [ebx+0x11c]
            pc = 0x441443; break;
          case 0x441443:
            // 0x441443..0x44144d: push dword [edi] (+0x182: X1, ntohs reads the low 16 bits = sin_port of +0x180);
            //                     call 0x472c98 (ntohs); test ax, ax; je 0x441a7b
            if ((Ordinal_WSOCK32_15(this.secondaryServerAddress.field_0x2) & 0xffff) === 0) { pc = 0x441a7b; break; }
            // 0x441453..0x44145a: push 0; push [ebp-0x6c]; mov ecx, ebx; call sub_441c40
            r = this.sendToSecondaryServer(var_6c.get(), 0);
            if (r !== 0) { pc = 0x441a8f; break; }        // 0x44145f..0x441461: test eax, eax; jne 0x441a8f
            pc = 0x441467; break;
          case 0x441467:
            // 0x441467..0x441475: mov ecx, [ebp-0x6c]; call sub_41f040; push eax; push 0x48d67e ("Send Failed");
            //                     call sub_437280 (the add esp, 8 follows at 0x441497)
            appendErrorLog(0x48d67e, var_6c.get().getMessageType());
            this.outgoingQueue.removeCurrent();                  // 0x44147a..0x44147c: mov ecx, esi; call sub_41f670
            if (var_6c.get() !== 0) {                     // 0x441481..0x441485: cmp dword [ebp-0x6c], 0x0; je 0x441490
              var_6c.get().destroy(1);  // 0x441487..0x44148e: push 1; mov ecx, [ebp-0x6c]; call [[ecx]]
            }
            var_6c.set(0);                                // 0x441490: mov dword [ebp-0x6c], 0x0
            pc = 0x44149a; break;
          case 0x44149a:
            if (var_6c.get() !== 0) { pc = 0x441443; break; } // 0x44149a..0x44149e: cmp dword [ebp-0x6c], 0x0; jne 0x441443
            pc = 0x4414a0; break;
          case 0x4414a0:
            // 0x4414a0..0x4414a6: lea eax, [ebp-0x6c]; push eax; mov ecx, ebx; call sub_441040
            r = this.receiveDatagram(var_6c);
            if (r !== 0) { pc = 0x4416e3; break; }        // 0x4414ab..0x4414ad: test eax, eax; jne 0x4416e3
            pc = 0x4414b3; break;
          case 0x4414b3:
            this.unlockQueues();                              // 0x4414b3..0x4414b5: mov ecx, ebx; call sub_441290 (unlock)
            pc = 0x4414ba; break;
          case 0x4414ba: {
            Sleep(0x64);                                  // 0x4414ba..0x4414bc: push 0x64; call [0x401f14] (Sleep)
            const t = readTickCount();                       // 0x4414c2: call sub_408b87 (GetTickCount)
            // 0x4414c7..0x4414d2: mov ecx, [ebp-0x48]; add ecx, 0x1d4c0; cmp eax, ecx; jle 0x441552 (signed)
            if ((t | 0) <= ((var_48 + 0x1d4c0) | 0)) { pc = 0x441552; break; }
            // 0x4414d4..0x4414de: push 4; mov ecx, [ebp-0x18]; call sub_41f3c2 (op 4); mov esi, eax
            esi = this.peerList.navigate(4);
            if (esi !== 0) { pc = 0x44176a; break; }      // 0x4414e0..0x4414e2: test esi, esi; jne 0x44176a
            pc = 0x4414e8; break;
          }
          case 0x4414e8:
            var_48 = readTickCount() | 0;                    // 0x4414e8..0x4414ed: call sub_408b87; mov [ebp-0x48], eax
            // 0x4414f0..0x4414fd: push 0x11c; call sub_46a378 (operator new); add esp, 4; mov esi, eax
            esi = crtOperatorNew(0x11c);
            zeroInit(esi, 'CBuffer256');                  // decision X2: new memory is zero-filled
            if (esi !== 0) {                              // 0x4414ff..0x441501: test esi, esi; je 0x44150c
              esi = esi.initBuffer256();                      // 0x441503..0x44150a: mov ecx, esi; call sub_43e618 (ctor); mov esi, eax
            }
            var_6c.set(esi);                              // 0x44150c: mov [ebp-0x6c], esi
            if (esi === 0) { pc = 0x441552; break; }      // 0x44150f..0x441511: test esi, esi; je 0x441552
            esi.buildMsg64();                              // 0x441513..0x441515: mov ecx, esi; call sub_43f420
            // 0x44151a..0x441527: mov ecx, [ebp-0x14]; push dword [ecx] (+0x182, X1: low 16 bits = sin_port);
            //                     call 0x472c98 (ntohs); test ax, ax; je 0x441537
            if ((Ordinal_WSOCK32_15(this.secondaryServerAddress.field_0x2) & 0xffff) !== 0) {
              this.sendToSecondaryServer(var_6c.get(), 0);           // 0x441529..0x441530: push 0; push [ebp-0x6c]; mov ecx, ebx; call sub_441c40
            } else {
              this.sendToPeers(var_6c.get(), 0);           // 0x441537..0x44153e: push 0; push [ebp-0x6c]; mov ecx, ebx; call sub_441ab6
            }
            if (var_6c.get() !== 0) {                     // 0x441543..0x441547: cmp dword [ebp-0x6c], 0x0; je 0x441552
              var_6c.get().destroy(1);  // 0x441549..0x441550: push 1; mov ecx, [ebp-0x6c]; call [[ecx]]
            }
            pc = 0x441552; break;
          case 0x441552:
            if (var_64 > 5) { pc = 0x441786; break; }     // 0x441552..0x441556: cmp dword [ebp-0x64], 0x5; jg 0x441786 (signed)
            var_64 = (var_64 + 1) | 0;                    // 0x44155c: inc dword [ebp-0x64]
            pc = 0x4417ee; break;                         // 0x44155f: jmp 0x4417ee
          case 0x441564:
            return eax;                                   // 0x441564..0x44156a: pop edi; pop esi; pop ebx; ret
          // ---------------------------------------------------------------- phase 1
          case 0x44156b:
            // 0x44156b..0x44159d: [ebp-0x40] = &+0x4; [ebp-0x3c] = &+0x10c; [ebp-0x38] = esi = &+0x12c;
            //                     [ebp-0x34] = &+0x140; [ebp-0x30] = &+0x150; [ebp-0x2c] = &+0x13c
            //                     (field aliases; the port accesses the fields directly; esi stays &+0x12c in phase 1)
            pc = 0x4415a0; break;
          case 0x4415a0:
            // 0x4415a0..0x4415a9: mov ecx, ebx; call sub_4412b0 (lock); test eax, eax; je 0x441646
            if (this.lockQueues() === 0) { pc = 0x441646; break; }
            if (var_58 > 0x28) { pc = 0x4417ff; break; }  // 0x4415af..0x4415b3: cmp dword [ebp-0x58], 0x28; jg 0x4417ff (signed)
            var_58 = (var_58 + 1) | 0;                    // 0x4415b9: inc dword [ebp-0x58]
            pc = 0x4415bc; break;
          case 0x4415bc:
            // 0x4415bc..0x4415c2: lea ecx, [ebp-0x6c]; push ecx; mov ecx, ebx; call sub_441040
            r = this.receiveDatagram(var_6c);
            if (r !== 0) { pc = 0x44193d; break; }        // 0x4415c7..0x4415c9: test eax, eax; jne 0x44193d
            // 0x4415cf..0x4415dc: cmp dword [ebp-0x64], 0x5; jle 0x4415e2; cmp dword [ebp-0x60], 0x5dc; jl 0x4419c1 (signed)
            if (var_64 > 5 && var_60 < 0x5dc) { pc = 0x4419c1; break; }
            var_64 = (var_64 + 1) | 0;                    // 0x4415e2: inc dword [ebp-0x64]
            pc = 0x4415e5; break;
          case 0x4415e5: {
            this.unlockQueues();                              // 0x4415e5..0x4415e7: mov ecx, ebx; call sub_441290 (unlock)
            if (var_5c <= 0) { pc = 0x441646; break; }    // 0x4415ec..0x4415f1: mov ecx, [ebp-0x5c]; test ecx, ecx; jle 0x441646
            // 0x4415f3..0x4415fc: mov ecx, [ebp-0x34]; call sub_414d80; cwde; push eax
            const a = i16(this.peerList.getCount());
            // 0x4415fd..0x441607: mov ecx, [ebp-0x30]; call sub_414d80; mov ecx, eax; movsx ecx, cx
            const b = i16(this.serverAddressList.getCount());
            // 0x44160a..0x441610: pop eax; add eax, ecx; cmp eax, [ebp-0x5c]; jge 0x44163f (signed)
            if (((a + b) | 0) >= var_5c) { pc = 0x44163f; break; }
            if (var_60 <= 0x96) { pc = 0x441646; break; } // 0x441612..0x441619: cmp dword [ebp-0x60], 0x96; jle 0x441646 (signed)
            // 0x44161b..0x44162b: lea ecx, [ebx+0x140]; call sub_414d80; xor ecx, ecx; cmp ax, cx; jle 0x441646 (signed 16-bit)
            if (i16(this.peerList.getCount()) <= 0) { pc = 0x441646; break; }
            // 0x44162d..0x44163d: lea ecx, [ebx+0x150]; call sub_414d80; xor ecx, ecx; cmp ax, cx; jle 0x441646 (signed 16-bit)
            if (i16(this.serverAddressList.getCount()) <= 0) { pc = 0x441646; break; }
            pc = 0x44163f; break;
          }
          case 0x44163f:
            var_68 = 1;                                   // 0x44163f: mov dword [ebp-0x68], 0x1
            pc = 0x441646; break;
          case 0x441646:
            Sleep(0x64);                                  // 0x441646..0x441648: push 0x64; call [0x401f14] (Sleep)
            var_60 = (var_60 + 1) | 0;                    // 0x44164e: inc dword [ebp-0x60]
            // 0x441651..0x441657: mov ecx, [ebp-0x2c]; cmp dword [ecx], 0x0; je 0x441341
            if (this.isRunning === 0) { pc = 0x441341; break; }
            if (var_68 !== 0) { pc = 0x441341; break; }   // 0x44165d..0x441661: cmp dword [ebp-0x68], 0x0; jne 0x441341
            // 0x441667..0x44166e: cmp dword [ebp-0x60], 0x5dc; jb 0x4415a0 (unsigned)
            if (ult(var_60, 0x5dc)) { pc = 0x4415a0; break; }
            pc = 0x441341; break;                         // 0x441674: jmp 0x441341
          // ---------------------------------------------------------------- phase 2: no +0x150 entries
          case 0x441679:
            // 0x441679..0x441682: mov ecx, ebx; call sub_4412b0 (lock); test eax, eax; je 0x441564
            eax = this.lockQueues();
            if (eax === 0) { pc = 0x441564; break; }
            // 0x441688..0x441695: push 0x11c; call sub_46a378 (operator new); add esp, 4; mov esi, eax
            esi = crtOperatorNew(0x11c);
            zeroInit(esi, 'CBuffer256');                  // decision X2: new memory is zero-filled
            if (esi !== 0) {                              // 0x441697..0x441699: test esi, esi; je 0x4416a4
              esi = esi.initBuffer256();                      // 0x44169b..0x4416a2: mov ecx, esi; call sub_43e618 (ctor); mov esi, eax
            }
            var_6c.set(esi);                              // 0x4416a4: mov [ebp-0x6c], esi
            if (esi !== 0) {                              // 0x4416a7..0x4416a9: test esi, esi; je 0x4416d7
              esi.buildMsg101();                            // 0x4416ab..0x4416ad: mov ecx, esi; call sub_43f2f4
              // 0x4416b2..0x4416bd: push [ebp-0x6c]; push 8; lea ecx, [ebx+0x12c]; call sub_41f3e0 (insert mode 8)
              eax = this.incomingQueue.insertItem(8, var_6c.get());
              // 0x4416c2..0x4416cc: cmp ax, 1; je 0x4416d7; cmp dword [ebp-0x6c], 0x0; je 0x4416d7
              if ((eax & 0xffff) !== 1 && var_6c.get() !== 0) {
                var_6c.get().destroy(1); // 0x4416ce..0x4416d5: push 1; mov ecx, [ebp-0x6c]; call [[ecx]]
              }
            }
            eax = this.unlockQueues();                        // 0x4416d7..0x4416d9: mov ecx, ebx; call sub_441290 (unlock)
            pc = 0x441564; break;                         // 0x4416de: jmp 0x441564
          // ---------------------------------------------------------------- phase 2: received messages
          case 0x4416e3:
            // 0x4416e3..0x4416fe: lea esi, [ebx+0x190]; lea edi, [ebx+0x12c]; [ebp-0x28] = &+0x16c; [ebp-0x24] = &+0x170
            pc = 0x441701; break;
          case 0x441701:
            // 0x441701..0x44170c: mov ecx, [ebp-0x6c]; call sub_41f040; cmp eax, 0x16; je 0x441a27
            if (var_6c.get().getMessageType() === 0x16) { pc = 0x441a27; break; }
            // 0x441712..0x44171d: mov ecx, [ebp-0x6c]; call sub_41f040; cmp eax, 0x15; jne 0x44173c
            if (var_6c.get().getMessageType() !== 0x15) { pc = 0x44173c; break; }
            this.challengeWord = -1;                         // 0x44171f: mov word [esi], 0xffff (+0x190, int16 -1)
            if (var_6c.get() !== 0) {                     // 0x441724..0x441728: cmp dword [ebp-0x6c], 0x0; je 0x441a63
              var_6c.get().destroy(1);  // 0x44172e..0x441735: push 1; mov ecx, [ebp-0x6c]; call [[edx]]
            }
            pc = 0x441a63; break;                         // 0x441737: jmp 0x441a63
          case 0x44173c:
            // 0x44173c..0x441743: push [ebp-0x6c]; push 8; mov ecx, edi (+0x12c); call sub_41f3e0 (insert mode 8)
            eax = this.incomingQueue.insertItem(8, var_6c.get());
            if ((eax & 0xffff) === 1) { pc = 0x441a63; break; } // 0x441748..0x44174c: cmp ax, 1; je 0x441a63
            if (var_6c.get() === 0) { pc = 0x441a63; break; }   // 0x441752..0x441756: cmp dword [ebp-0x6c], 0x0; je 0x441a63
            var_6c.get().destroy(1);    // 0x44175c..0x441763: push 1; mov ecx, [ebp-0x6c]; call [[edx]]
            pc = 0x441a63; break;                         // 0x441765: jmp 0x441a63
          case 0x44176a:
            do {
              esi.field_0x18 = 0;                         // 0x44176a: mov dword [esi+0x18], 0x0
              esi = this.peerList.navigate(5);       // 0x441771..0x44177b: push 5; mov ecx, [ebp-0x20]; call sub_41f3c2 (op 5); mov esi, eax
            } while (esi !== 0);                          // 0x44177d..0x44177f: test esi, esi; jne 0x44176a
            pc = 0x4414e8; break;                         // 0x441781: jmp 0x4414e8
          case 0x441786:
            var_64 = 0;                                   // 0x441786: mov dword [ebp-0x64], 0x0
            // 0x44178d..0x441794: mov eax, [ebp-0x10]; cmp word [eax], -0x1; jle 0x4417ee (signed 16-bit)
            if (i16(this.challengeWord) <= -1) { pc = 0x4417ee; break; }
            // 0x441796..0x4417a3: push 0x11c; call sub_46a378 (operator new); add esp, 4; mov esi, eax
            esi = crtOperatorNew(0x11c);
            zeroInit(esi, 'CBuffer256');                  // decision X2: new memory is zero-filled
            if (esi !== 0) {                              // 0x4417a5..0x4417a7: test esi, esi; je 0x4417b2
              esi = esi.initBuffer256();                      // 0x4417a9..0x4417b0: mov ecx, esi; call sub_43e618 (ctor); mov esi, eax
            }
            var_6c.set(esi);                              // 0x4417b2: mov [ebp-0x6c], esi
            if (esi === 0) { pc = 0x4417ee; break; }      // 0x4417b5..0x4417b7: test esi, esi; je 0x4417ee
            // 0x4417b9..0x4417c5: mov ecx, [ebp-0xc]; push dword [ecx] (+0x16c); mov ecx, [ebp-0x10];
            //                     push dword [ecx] (+0x190, X1: dword push of the int16 field, callee uses 16 bits);
            //                     mov ecx, esi; call sub_43ed00
            esi.buildMsg17(this.challengeWord, this.licenceId);
            var_6c.get().setPeerAddress(this.licenceServerAddress);    // 0x4417ca..0x4417d0: push [ebp-0x8] (&+0x170); mov ecx, [ebp-0x6c]; call sub_4191e0
            this.sendToServer(var_6c.get());                // 0x4417d5..0x4417da: push [ebp-0x6c]; mov ecx, ebx; call sub_441d74
            if (var_6c.get() !== 0) {                     // 0x4417df..0x4417e3: cmp dword [ebp-0x6c], 0x0; je 0x4417ee
              var_6c.get().destroy(1);  // 0x4417e5..0x4417ec: push 1; mov ecx, [ebp-0x6c]; call [[edx]]
            }
            pc = 0x4417ee; break;
          case 0x4417ee:
            // 0x4417ee..0x4417f4: mov eax, [ebp-0x4] (&+0x13c); cmp dword [eax], 0x0; je 0x441564
            eax = fieldPtr(this, 0x13c);                   // eax = &this->field_0x13c (returned as the stale eax)
            if (this.isRunning === 0) { pc = 0x441564; break; }
            pc = 0x441417; break;                         // 0x4417fa: jmp 0x441417
          // ---------------------------------------------------------------- phase 1: server request / host cycling
          case 0x4417ff:
            var_54 = (var_54 + 1) | 0;                    // 0x4417ff: inc dword [ebp-0x54]
            if (var_5c >= 1) { pc = 0x44189d; break; }    // 0x441802..0x441806: cmp dword [ebp-0x5c], 0x1; jge 0x44189d (signed)
            if (var_54 <= 3) { pc = 0x44189d; break; }    // 0x44180c..0x441810: cmp dword [ebp-0x54], 0x3; jle 0x44189d (signed)
            var_54 = 0;                                   // 0x441816: mov dword [ebp-0x54], 0x0
            edi = var_44;                                 // 0x44181d: mov edi, [ebp-0x44]
            {
              const t = (var_44 + 1) | 0;                 // 0x441820..0x441824: mov eax, [ebp-0x44]; inc eax; push eax
              // 0x441825..0x441837: ecx = [0x477994]; call sub_414b40; mov ecx, eax; call sub_442190; mov ecx, eax
              cnt = G.data_477994.getConfig().getServerAddressCount();
              // 0x441839..0x44183d: pop eax; cdq; idiv ecx; mov [ebp-0x44], edx (signed remainder)
              var_44 = irem32(t, cnt, 0x44183b);
            }
            // 0x441840..0x441857: push edi; ecx = [0x477994]; call sub_414b40; mov ecx, eax; call sub_4421b0; push eax;
            //                     push [ebp-0x40] (&+0x4); call sub_469210 (strcpy); add esp, 8
            // UNVERIFIED: original can overflow field_0x4 (char[0x100]) here (decision X8).
            strcpy(this.serverHostName, G.data_477994.getConfig().getServerAddress(edi));
            // 0x44185f..0x44186b: mov ecx, [ebp-0x40]; cmp byte [ecx], 0x30; jl 0x44186d; cmp byte [ebx+4], 0x39; jle 0x441890
            if (this.serverHostName[0] < 0x30 || this.serverHostName[0] > 0x39) {
              // 0x44186d..0x441873: push ecx (&+0x4); call 0x472c68 (gethostbyname); mov edi, eax
              edi = Ordinal_WSOCK32_52(this.serverHostName);
              if (edi !== 0) {                            // 0x441875..0x441877: test edi, edi; je 0x44189d
                // 0x441879..0x44188b: movsx ecx, word [edi+0xa] (h_length); push ecx; mov ecx, [edi+0xc];
                //                     push dword [ecx] (h_addr_list[0]); push [ebp-0x3c] (&+0x10c); call 0x469380; add esp, 0xc
                // Struct-field destination / host byte buffer source: §12b struct<->bytes rule (see sub_440c90 @0x440dd3).
                memmove(fieldPtr(this.serverAddress, 0x4), edi.field_0xc[0], i16(edi.field_0xa));
              }
            } else {
              // 0x441890..0x44189b: push [ebp-0x40]; call 0x472c50 (inet_addr); mov ecx, [ebp-0x3c]; mov [ecx], eax
              this.serverAddress.field_0x4 = Ordinal_WSOCK32_10(this.serverHostName) >>> 0;
            }
            pc = 0x44189d; break;
          case 0x44189d:
            // 0x44189d..0x4418aa: push 0x11c; call sub_46a378 (operator new); add esp, 4; mov edi, eax
            edi = crtOperatorNew(0x11c);
            zeroInit(edi, 'CBuffer256');                  // decision X2: new memory is zero-filled
            if (edi !== 0) {                              // 0x4418ac..0x4418ae: test edi, edi; je 0x4418b9
              edi = edi.initBuffer256();                      // 0x4418b0..0x4418b7: mov ecx, edi; call sub_43e618 (ctor); mov edi, eax
            }
            var_6c.set(edi);                              // 0x4418b9: mov [ebp-0x6c], edi
            if (edi !== 0) {                              // 0x4418bc..0x4418be: test edi, edi; je 0x4418e7
              var_58 = 0;                                 // 0x4418c0: mov dword [ebp-0x58], 0x0
              edi.buildMsg28();                            // 0x4418c7..0x4418c9: mov ecx, edi; call sub_43f4f0
              this.sendToServer(var_6c.get());              // 0x4418ce..0x4418d3: push [ebp-0x6c]; mov ecx, ebx; call sub_441d74
              if (var_6c.get() !== 0) {                   // 0x4418d8..0x4418dc: cmp dword [ebp-0x6c], 0x0; je 0x4418e7
                var_6c.get().destroy(1); // 0x4418de..0x4418e5: push 1; mov ecx, [ebp-0x6c]; call [[edx]]
              }
            }
            // 0x4418e7..0x4418ee: cmp dword [ebp-0x60], 0x5dc; jae 0x4415bc (unsigned)
            if (!ult(var_60, 0x5dc)) { pc = 0x4415bc; break; }
            // 0x4418f4..0x441901: push 0x11c; call sub_46a378 (operator new); add esp, 4; mov edi, eax
            edi = crtOperatorNew(0x11c);
            zeroInit(edi, 'CBuffer256');                  // decision X2: new memory is zero-filled
            if (edi !== 0) {                              // 0x441903..0x441905: test edi, edi; je 0x441910
              edi = edi.initBuffer256();                      // 0x441907..0x44190e: mov ecx, edi; call sub_43e618 (ctor); mov edi, eax
            }
            var_6c.set(edi);                              // 0x441910: mov [ebp-0x6c], edi
            if (edi === 0) { pc = 0x4415bc; break; }      // 0x441913..0x441915: test edi, edi; je 0x4415bc
            edi.buildMsg100(0);                           // 0x44191b..0x44191f: push 0; mov ecx, edi; call sub_43f460
            // 0x441924..0x44192c: push [ebp-0x6c]; push 8; mov ecx, [ebp-0x38] (&+0x12c); call sub_41f3e0 (insert mode 8)
            eax = this.incomingQueue.insertItem(8, var_6c.get());
            if ((eax & 0xffff) === 1) { pc = 0x4415bc; break; } // 0x441931..0x441935: cmp ax, 1; je 0x4415bc
            pc = 0x4419a9; break;                         // 0x44193b: jmp 0x4419a9
          case 0x44193d: {
            // 0x44193d..0x441954: mov ecx, [ebp-0x6c]; call sub_41f040; cmp eax, 0x29/0x2a/0x2b
            const t = var_6c.get().getMessageType();
            if (t === 0x29) {                             // 0x441945..0x441948: cmp eax, 0x29; je 0x441956
              // 0x441956..0x441961: lea ecx, [ebp-0x4c]; push ecx; lea ecx, [ebp-0x50]; push ecx; mov ecx, [ebp-0x6c]; call sub_43ffa0
              r = var_6c.get().readMsg29(var_50, var_4c);
              if (r === 0) { pc = 0x4419a9; break; }      // 0x441966..0x441968: test eax, eax; je 0x4419a9
              var_5c = (var_50.get() + var_4c.get()) | 0; // 0x44196a..0x441970: ecx = [ebp-0x50]; add ecx, [ebp-0x4c]; mov [ebp-0x5c], ecx
              pc = 0x4419a9; break;                       // 0x441973: jmp 0x4419a9
            }
            if (t === 0x2a) {                             // 0x44194a..0x44194d: cmp eax, 0x2a; je 0x441975
              this.addPeerAddressFromMessage(var_6c.get());              // 0x441975..0x44197a: push [ebp-0x6c]; mov ecx, ebx; call sub_4402e0
              pc = 0x4415bc; break;                       // 0x44197f: jmp 0x4415bc
            }
            if (t === 0x2b) {                             // 0x44194f..0x441952: cmp eax, 0x2b; je 0x441984
              this.addServerAddressFromMessage(var_6c.get());              // 0x441984..0x441989: push [ebp-0x6c]; mov ecx, ebx; call sub_4401e1
              pc = 0x4415bc; break;                       // 0x44198e: jmp 0x4415bc
            }
            // 0x441993..0x44199a: push [ebp-0x6c]; push 8; mov ecx, esi (&+0x12c); call sub_41f3e0 (insert mode 8)
            eax = this.incomingQueue.insertItem(8, var_6c.get());
            if ((eax & 0xffff) === 1) { pc = 0x4415bc; break; } // 0x44199f..0x4419a3: cmp ax, 1; je 0x4415bc
            pc = 0x4419a9; break;
          }
          case 0x4419a9:
            if (var_6c.get() === 0) { pc = 0x4415bc; break; } // 0x4419a9..0x4419ad: cmp dword [ebp-0x6c], 0x0; je 0x4415bc
            var_6c.get().destroy(1);    // 0x4419b3..0x4419ba: push 1; mov ecx, [ebp-0x6c]; call [[edx]]
            pc = 0x4415bc; break;                         // 0x4419bc: jmp 0x4415bc
          case 0x4419c1:
            // 0x4419c1..0x4419ce: push 0x11c; call sub_46a378 (operator new); add esp, 4; mov edi, eax
            edi = crtOperatorNew(0x11c);
            zeroInit(edi, 'CBuffer256');                  // decision X2: new memory is zero-filled
            if (edi !== 0) {                              // 0x4419d0..0x4419d2: test edi, edi; je 0x4419dd
              edi = edi.initBuffer256();                      // 0x4419d4..0x4419db: mov ecx, edi; call sub_43e618 (ctor); mov edi, eax
            }
            var_6c.set(edi);                              // 0x4419dd: mov [ebp-0x6c], edi
            if (edi === 0) { pc = 0x4415e5; break; }      // 0x4419e0..0x4419e2: test edi, edi; je 0x4415e5
            var_64 = 0;                                   // 0x4419e8: mov dword [ebp-0x64], 0x0
            edi.buildMsg100(0);                           // 0x4419ef..0x4419f3: push 0; mov ecx, edi; call sub_43f460
            // 0x4419f8..0x441a00: push [ebp-0x6c]; push 8; mov ecx, [ebp-0x38] (&+0x12c); call sub_41f3e0 (insert mode 8)
            eax = this.incomingQueue.insertItem(8, var_6c.get());
            if ((eax & 0xffff) === 1) { pc = 0x4415e5; break; } // 0x441a05..0x441a09: cmp ax, 1; je 0x4415e5
            if (var_6c.get() === 0) { pc = 0x4415e5; break; }   // 0x441a0f..0x441a13: cmp dword [ebp-0x6c], 0x0; je 0x4415e5
            var_6c.get().destroy(1);    // 0x441a19..0x441a20: push 1; mov ecx, [ebp-0x6c]; call [[edx]]
            pc = 0x4415e5; break;                         // 0x441a22: jmp 0x4415e5
          // ---------------------------------------------------------------- phase 2: message 0x16
          case 0x441a27:
            // 0x441a27..0x441a2b: push esi (&+0x190); mov ecx, [ebp-0x6c]; call sub_43fa70 (writes a word through it)
            var_6c.get().readMsg16Word(ref(this, 'field_0x190'));
            // 0x441a30..0x441a3a: mov ecx, [ebp-0x28]; push dword [ecx] (+0x16c); push dword [esi] (+0x190, X1: dword
            //                     push of the int16 field, callee uses 16 bits); mov ecx, [ebp-0x6c]; call sub_43ed00
            var_6c.get().buildMsg17(this.challengeWord, this.licenceId);
            var_6c.get().setPeerAddress(this.licenceServerAddress);    // 0x441a3f..0x441a45: push [ebp-0x24] (&+0x170); mov ecx, [ebp-0x6c]; call sub_4191e0
            this.sendToServer(var_6c.get());                // 0x441a4a..0x441a4f: push [ebp-0x6c]; mov ecx, ebx; call sub_441d74
            if (var_6c.get() !== 0) {                     // 0x441a54..0x441a58: cmp dword [ebp-0x6c], 0x0; je 0x441a63
              var_6c.get().destroy(1);  // 0x441a5a..0x441a61: push 1; mov ecx, [ebp-0x6c]; call [[edx]]
            }
            pc = 0x441a63; break;
          case 0x441a63:
            // 0x441a63..0x441a69: lea ecx, [ebp-0x6c]; push ecx; mov ecx, ebx; call sub_441040
            r = this.receiveDatagram(var_6c);
            if (r !== 0) { pc = 0x441701; break; }        // 0x441a6e..0x441a70: test eax, eax; jne 0x441701
            pc = 0x4414b3; break;                         // 0x441a76: jmp 0x4414b3
          // ---------------------------------------------------------------- phase 2: outgoing queue, no broadcast port
          case 0x441a7b:
            // 0x441a7b..0x441a82: push 0; push [ebp-0x6c]; mov ecx, ebx; call sub_441ab6
            r = this.sendToPeers(var_6c.get(), 0);
            if (r === 0) { pc = 0x441467; break; }        // 0x441a87..0x441a89: test eax, eax; je 0x441467
            pc = 0x441a8f; break;
          case 0x441a8f:
            this.outgoingQueue.removeCurrent();                  // 0x441a8f..0x441a91: mov ecx, esi (&+0x11c); call sub_41f670
            if (var_6c.get() !== 0) {                     // 0x441a96..0x441a9a: cmp dword [ebp-0x6c], 0x0; je 0x441aa5
              var_6c.get().destroy(1);  // 0x441a9c..0x441aa3: push 1; mov ecx, [ebp-0x6c]; call [[edx]]
            }
            // 0x441aa5..0x441aae: push 4; mov ecx, esi (&+0x11c); call sub_41f3c2 (op 4); mov [ebp-0x6c], eax
            var_6c.set(this.outgoingQueue.navigate(4));
            pc = 0x44149a; break;                         // 0x441ab1: jmp 0x44149a
        }
      }
    }

    // Port of sub_441ab6 — PseudoC-result/sub_441ab6.c; ghidra fcn.00441ab6.c; disasm 0x441ab6
    // __thiscall (ecx = this, @0x441abf), 2 stack slots (ret 8): s0 = CBuffer256 message, s1 = "send to first peer only"
    // flag (read at 0x441c1b). Sends the message with sendto on socket +0x0 to an address chosen by the message type
    // (sub_41f040): types 1/2/3/0x3c..0x40 and 0x78..0x7e go to the address stored in the message (+0x10c) when its port
    // is nonzero (both groups: port 0 → nothing sent, return 1), type 0x66 to +0x170 (last sender), anything else to every
    // peer in list +0x140 (only the first one when s1 != 0). Returns 1 when every sendto sent the whole message (or
    // nothing was sent), else 0.
    /** Sends a message to its stored address, last sender, or every (or first) peer by type. */
    sendToPeers(message: any, firstPeerOnly: any): any {
      const var_18 = zeroInit({}, 'SOCKADDR_IN');         // [ebp-0x18..ebp-0x9]: SOCKADDR_IN local (decision X4)
      let var_4: any = 0;                                      // [ebp-0x4]: &this->field_0x140
      let var_8: any = 0;                                      // [ebp-0x8]: copy of [ebp-0x4]
      let esi: any = 0;
      let eax: any = message.getMessageType();                          // 0x441ac4..0x441ac6: mov ecx, ebx; call sub_41f040
      let pc: any;
      // 0x441acb..0x441aec: cmp eax, 1 / 2 / 3 / 0x3c / 0x3d / 0x3e / 0x3f / 0x40; je 0x441b20
      if (eax === 0x1 || eax === 0x2 || eax === 0x3 || eax === 0x3c || eax === 0x3d || eax === 0x3e ||
          eax === 0x3f || eax === 0x40) {
        pc = 0x441b20;
      } else if (eax === 0x66) {                          // 0x441af3..0x441af6: cmp eax, 0x66; je 0x441b46
        pc = 0x441b46;
      // 0x441af8..0x441b19: cmp eax, 0x78 / 0x79 / 0x7a / 0x7b / 0x7c / 0x7d / 0x7e; je 0x441b7a
      } else if (eax === 0x78 || eax === 0x79 || eax === 0x7a || eax === 0x7b || eax === 0x7c || eax === 0x7d ||
                 eax === 0x7e) {
        pc = 0x441b7a;
      } else {
        pc = 0x441bc4;                                    // 0x441b1b: jmp 0x441bc4
      }
      for (;;) {
        switch (pc) {
          case 0x441b20: {
            // 0x441b20..0x441b26: lea ecx, [ebp-0x18]; push ecx; mov ecx, ebx; call sub_41f0b0 (copy msg +0x10c → local)
            copyPacketPeerAddress(message, var_18);
            // 0x441b2b..0x441b2e: push dword [ebp-0x16]; call sub_472c98 (ntohs). The dword push covers sin_port and the
            // low half of sin_addr; ntohs reads only the low 16 bits (sin_port) (decision X1).
            eax = Ordinal_WSOCK32_15(var_18.field_0x2);
            if ((eax & 0xffff) !== 0) { pc = 0x441b92; break; } // 0x441b33..0x441b36: test ax, ax; jne 0x441b92
            pc = 0x441b38;
            break;
          }
          case 0x441b38:
            return 1;                                     // 0x441b38: mov eax, 0x1; 0x441b43: ret 0x8
          case 0x441b46: {
            // 0x441b46..0x441b4f: push 0x10; lea ecx, [edi+0x170]; push ecx; push 0 (tolen, to, flags of sendto)
            const len = message.getPayloadLength();                  // 0x441b51..0x441b53: mov ecx, ebx; call sub_4421d0; 0x441b58: push eax
            // 0x441b59: call sub_4421f0 (ecx still = ebx: sub_4421d0 does not change ecx). The length pushed at 0x441b58 is
            // a leftover slot consumed by sendto (sub_4421f0 has no stack params, §7a stack sharing).
            const buf = message.getPayloadBytes();                  // 0x441b5e: push eax
            // 0x441b5f..0x441b61: push dword [edi]; call sub_472c44 (sendto(s, buf, len, 0, &this->field_0x170, 0x10))
            eax = Ordinal_WSOCK32_20(this.socket, buf, len, 0, this.licenceServerAddress, 0x10);
            // 0x441b66..0x441b6e: push eax; mov ecx, ebx; call sub_4421d0; mov ecx, eax
            const ecx2 = message.getPayloadLength();
            // 0x441b70..0x441b73: pop eax; cmp eax, ecx; je 0x441b38
            if ((eax | 0) === (ecx2 | 0)) { pc = 0x441b38; break; }
            pc = 0x441c10;                                // 0x441b75: jmp 0x441c10
            break;
          }
          case 0x441b7a: {
            // 0x441b7a..0x441b80: lea ecx, [ebp-0x18]; push ecx; mov ecx, ebx; call sub_41f0b0
            copyPacketPeerAddress(message, var_18);
            // 0x441b85..0x441b88: push dword [ebp-0x16]; call sub_472c98 (ntohs; low 16 bits = sin_port, decision X1)
            eax = Ordinal_WSOCK32_15(var_18.field_0x2);
            if ((eax & 0xffff) === 0) { pc = 0x441b38; break; } // 0x441b8d..0x441b90: test ax, ax; je 0x441b38
            pc = 0x441b92;
            break;
          }
          case 0x441b92: {
            // 0x441b92..0x441b98: push 0x10; lea ecx, [ebp-0x18]; push ecx; push 0 (tolen, to, flags of sendto)
            const len = message.getPayloadLength();                  // 0x441b9a..0x441b9c: mov ecx, ebx; call sub_4421d0; 0x441ba1: push eax
            const buf = message.getPayloadBytes();                  // 0x441ba2: call sub_4421f0 (ecx = ebx); 0x441ba7: push eax
            // 0x441ba8..0x441baa: push dword [edi]; call sub_472c44 (sendto(s, buf, len, 0, &local sockaddr, 0x10))
            eax = Ordinal_WSOCK32_20(this.socket, buf, len, 0, var_18, 0x10);
            const ecx2 = message.getPayloadLength();                 // 0x441baf..0x441bb7: push eax; mov ecx, ebx; call sub_4421d0; mov ecx, eax
            // 0x441bb9..0x441bbc: pop eax; cmp eax, ecx; je 0x441b38
            if ((eax | 0) === (ecx2 | 0)) { pc = 0x441b38; break; }
            pc = 0x441c10;                                // 0x441bc2: jmp 0x441c10
            break;
          }
          case 0x441bc4:
            // 0x441bc4..0x441bcf: push 4; lea ecx, [edi+0x140]; mov [ebp-0x4], ecx; call sub_41f3c2 (op 4 = first)
            var_4 = this.peerList;
            esi = var_4.navigate(4);                   // 0x441bd4: mov esi, eax
            if (esi === 0) { pc = 0x441b38; break; }      // 0x441bd6..0x441bd8: test esi, esi; je 0x441b38
            var_8 = var_4;                                // 0x441bde..0x441be1: mov ecx, [ebp-0x4]; mov [ebp-0x8], ecx
            pc = 0x441be4;
            break;
          case 0x441be4: {
            // 0x441be4..0x441bea: push 0x10; lea ecx, [esi+0x8]; push ecx; push 0 (tolen, to = peer item's address, flags)
            const len = message.getPayloadLength();                  // 0x441bec..0x441bee: mov ecx, ebx; call sub_4421d0; 0x441bf3: push eax
            const buf = message.getPayloadBytes();                  // 0x441bf4: call sub_4421f0 (ecx = ebx); 0x441bf9: push eax
            // 0x441bfa..0x441bfc: push dword [edi]; call sub_472c44 (sendto(s, buf, len, 0, item + 8, 0x10))
            eax = Ordinal_WSOCK32_20(this.socket, buf, len, 0, fieldPtr(esi, 0x8), 0x10);
            const ecx2 = message.getPayloadLength();                 // 0x441c01..0x441c09: push eax; mov ecx, ebx; call sub_4421d0; mov ecx, eax
            // 0x441c0b..0x441c0e: pop eax; cmp eax, ecx; je 0x441c1b
            if ((eax | 0) === (ecx2 | 0)) { pc = 0x441c1b; break; }
            pc = 0x441c10;
            break;
          }
          case 0x441c10:
            return 0;                                     // 0x441c10: xor eax, eax; 0x441c18: ret 0x8
          case 0x441c1b:
            if (firstPeerOnly !== 0) { pc = 0x441b38; break; }       // 0x441c1b..0x441c1f: cmp dword [ebp+0xc], 0; jne 0x441b38
            esi = var_8.navigate(5);                   // 0x441c25..0x441c2f: push 5; mov ecx, [ebp-0x8]; call sub_41f3c2 (op 5 = next); mov esi, eax
            if (esi === 0) { pc = 0x441b38; break; }      // 0x441c31..0x441c33: test esi, esi; je 0x441b38
            pc = 0x441be4;                                // 0x441c39: jmp 0x441be4
            break;
        }
      }
    }

    // Port of sub_441c40 — PseudoC-result/sub_441c40.c; ghidra fcn.00441c40.c; disasm 0x441c40
    // __thiscall (ecx = this, @0x441c48), 2 stack slots (ret 8): s0 = CBuffer256 message, s1 = never read (the only
    // caller in this file pushes 0 @0x441f37). Sends the message with sendto on socket +0x0, chosen by type (sub_41f040):
    // type 3 → +0x180 if its port is nonzero; 0x3c..0x40 → a copy of +0x180 with port htons(0x31df); 0x66 → +0x170;
    // anything else → +0x180 if its port is nonzero. Returns 1 when the whole message was sent (or nothing was sent), else 0.
    /** Sends a message to the secondary server address +0x180 (or last sender) by type. */
    sendToSecondaryServer(message: any, unused1: any): any {
      const var_10 = zeroInit({}, 'SOCKADDR_IN');         // [ebp-0x10..ebp-0x1]: SOCKADDR_IN local (decision X4)
      let eax: any = message.getMessageType();                          // 0x441c4d..0x441c4f: mov ecx, ebx; call sub_41f040
      let pc: any;
      if (eax === 0x3) {                                  // 0x441c54..0x441c57: cmp eax, 3; je 0x441c7c
        pc = 0x441c7c;
      // 0x441c59..0x441c70: cmp eax, 0x3c / 0x3d / 0x3e / 0x3f / 0x40; je 0x441c9d
      } else if (eax === 0x3c || eax === 0x3d || eax === 0x3e || eax === 0x3f || eax === 0x40) {
        pc = 0x441c9d;
      } else if (eax === 0x66) {                          // 0x441c72..0x441c75: cmp eax, 0x66; je 0x441cee
        pc = 0x441cee;
      } else {
        pc = 0x441d23;                                    // 0x441c77: jmp 0x441d23
      }
      for (;;) {
        switch (pc) {
          case 0x441c7c:
            // 0x441c7c..0x441c82: push dword [esi+0x182]; call sub_472c98 (ntohs). The dword push covers sin_port of +0x180
            // and the low half of sin_addr; ntohs reads only the low 16 bits (decision X1; _layouts.json 0x182:i32-arg16).
            eax = Ordinal_WSOCK32_15(this.secondaryServerAddress.field_0x2);
            if ((eax & 0xffff) !== 0) { pc = 0x441d37; break; } // 0x441c87..0x441c8a: test ax, ax; jne 0x441d37
            pc = 0x441c90;
            break;
          case 0x441c90:
            return 1;                                     // 0x441c90: mov eax, 0x1; 0x441c9a: ret 0x8
          case 0x441c9d: {
            // 0x441c9d..0x441caa: push 0x10; lea ecx, [esi+0x180]; push ecx; lea ecx, [ebp-0x10]; push ecx;
            // call sub_469380 (memmove(local, &this->field_0x180, 0x10))
            memmove(var_10, this.secondaryServerAddress, 0x10);
            // 0x441caf..0x441cb9: push 0x31df; call sub_472c6e (htons); mov word [ebp-0xe], ax (sin_port)
            var_10.field_0x2 = Ordinal_WSOCK32_9(0x31df) & 0xffff;
            // 0x441cbd: add esp, 0xc (memmove's three arguments; htons is stdcall)
            // 0x441cc0..0x441cc6: push 0x10; lea ecx, [ebp-0x10]; push ecx; push 0 (tolen, to, flags of sendto)
            const len = message.getPayloadLength();                  // 0x441cc8..0x441cca: mov ecx, ebx; call sub_4421d0; 0x441ccf: push eax
            // 0x441cd0: call sub_4421f0 (ecx still = ebx). The length pushed at 0x441ccf is a leftover slot consumed by
            // sendto (§7a stack sharing).
            const buf = message.getPayloadBytes();                  // 0x441cd5: push eax
            // 0x441cd6..0x441cd8: push dword [esi]; call sub_472c44 (sendto(s, buf, len, 0, &local, 0x10))
            eax = Ordinal_WSOCK32_20(this.socket, buf, len, 0, var_10, 0x10);
            const ecx2 = message.getPayloadLength();                 // 0x441cdd..0x441ce5: push eax; mov ecx, ebx; call sub_4421d0; mov ecx, eax
            // 0x441ce7..0x441cea: pop eax; cmp eax, ecx; je 0x441c90
            if ((eax | 0) === (ecx2 | 0)) { pc = 0x441c90; break; }
            pc = 0x441d6a;                                // 0x441cec: jmp 0x441d6a
            break;
          }
          case 0x441cee: {
            // 0x441cee..0x441cf7: push 0x10; lea ecx, [esi+0x170]; push ecx; push 0 (tolen, to, flags of sendto)
            const len = message.getPayloadLength();                  // 0x441cf9..0x441cfb: mov ecx, ebx; call sub_4421d0; 0x441d00: push eax
            const buf = message.getPayloadBytes();                  // 0x441d01: call sub_4421f0 (ecx = ebx); 0x441d06: push eax
            // 0x441d07..0x441d09: push dword [esi]; call sub_472c44 (sendto(s, buf, len, 0, &this->field_0x170, 0x10))
            eax = Ordinal_WSOCK32_20(this.socket, buf, len, 0, this.licenceServerAddress, 0x10);
            const ecx2 = message.getPayloadLength();                 // 0x441d0e..0x441d16: push eax; mov ecx, ebx; call sub_4421d0; mov ecx, eax
            // 0x441d18..0x441d1b: pop eax; cmp eax, ecx; je 0x441c90
            if ((eax | 0) === (ecx2 | 0)) { pc = 0x441c90; break; }
            pc = 0x441d6a;                                // 0x441d21: jmp 0x441d6a
            break;
          }
          case 0x441d23:
            // 0x441d23..0x441d29: push dword [esi+0x182]; call sub_472c98 (ntohs; low 16 bits = sin_port, decision X1)
            eax = Ordinal_WSOCK32_15(this.secondaryServerAddress.field_0x2);
            if ((eax & 0xffff) === 0) { pc = 0x441c90; break; } // 0x441d2e..0x441d31: test ax, ax; je 0x441c90
            pc = 0x441d37;
            break;
          case 0x441d37: {
            // 0x441d37..0x441d40: push 0x10; lea ecx, [esi+0x180]; push ecx; push 0 (tolen, to, flags of sendto)
            const len = message.getPayloadLength();                  // 0x441d42..0x441d44: mov ecx, ebx; call sub_4421d0; 0x441d49: push eax
            const buf = message.getPayloadBytes();                  // 0x441d4a: call sub_4421f0 (ecx = ebx); 0x441d4f: push eax
            // 0x441d50..0x441d52: push dword [esi]; call sub_472c44 (sendto(s, buf, len, 0, &this->field_0x180, 0x10))
            eax = Ordinal_WSOCK32_20(this.socket, buf, len, 0, this.secondaryServerAddress, 0x10);
            const ecx2 = message.getPayloadLength();                 // 0x441d57..0x441d5f: push eax; mov ecx, ebx; call sub_4421d0; mov ecx, eax
            // 0x441d61..0x441d64: pop eax; cmp eax, ecx; je 0x441c90
            if ((eax | 0) === (ecx2 | 0)) { pc = 0x441c90; break; }
            pc = 0x441d6a;
            break;
          }
          case 0x441d6a:
            return 0;                                     // 0x441d6a: xor eax, eax; 0x441d71: ret 0x8
        }
      }
    }

    // Port of sub_441d74 — PseudoC-result/sub_441d74.c; ghidra fcn.00441d74.c; disasm 0x441d74
    // __thiscall (ecx = this, @0x441d7c), 1 stack slot (ret 4): s0 = CBuffer256 message. Message types 0x14..0x19 and
    // 0x80..0x86 (signed compares on sub_41f040's result) are sent to the address stored in the message (+0x10c); every
    // other type is sent to the server address +0x108. Returns 1 when sendto sent the whole message, else 0.
    /** Sends a message to the server address +0x108 or the message's stored address by type. */
    sendToServer(message: any): any {
      const var_10 = zeroInit({}, 'SOCKADDR_IN');         // [ebp-0x10..ebp-0x1]: SOCKADDR_IN local (decision X4)
      let eax: any;
      let pc: any;
      eax = message.getMessageType();                              // 0x441d81..0x441d83: mov ecx, ebx; call sub_41f040
      if ((eax | 0) < 0x14) {                             // 0x441d88..0x441d8b: cmp eax, 0x14; jl 0x441d99
        pc = 0x441d99;
      } else {
        eax = message.getMessageType();                            // 0x441d8d..0x441d8f: mov ecx, ebx; call sub_41f040
        pc = ((eax | 0) <= 0x19) ? 0x441db5 : 0x441d99;   // 0x441d94..0x441d97: cmp eax, 0x19; jle 0x441db5
      }
      if (pc === 0x441d99) {
        eax = message.getMessageType();                            // 0x441d99..0x441d9b: mov ecx, ebx; call sub_41f040
        if ((eax | 0) < 0x80) {                           // 0x441da0..0x441da5: cmp eax, 0x80; jl 0x441df9
          pc = 0x441df9;
        } else {
          eax = message.getMessageType();                          // 0x441da7..0x441da9: mov ecx, ebx; call sub_41f040
          pc = ((eax | 0) > 0x86) ? 0x441df9 : 0x441db5;  // 0x441dae..0x441db3: cmp eax, 0x86; jg 0x441df9
        }
      }
      if (pc === 0x441db5) {
        // 0x441db5..0x441dbb: lea ecx, [ebp-0x10]; push ecx; mov ecx, ebx; call sub_41f0b0 (copy msg +0x10c → local)
        copyPacketPeerAddress(message, var_10);
        // 0x441dc0..0x441dc6: push 0x10; lea ecx, [ebp-0x10]; push ecx; push 0 (tolen, to, flags of sendto)
        const len = message.getPayloadLength();                      // 0x441dc8..0x441dca: mov ecx, ebx; call sub_4421d0; 0x441dcf: push eax
        // 0x441dd0: call sub_4421f0 (ecx still = ebx). The length pushed at 0x441dcf is a leftover slot consumed by
        // sendto (§7a stack sharing).
        const buf = message.getPayloadBytes();                      // 0x441dd5: push eax
        // 0x441dd6..0x441dd8: push dword [esi]; call sub_472c44 (sendto(s, buf, len, 0, &local, 0x10))
        eax = Ordinal_WSOCK32_20(this.socket, buf, len, 0, var_10, 0x10);
        const ecx2 = message.getPayloadLength();                     // 0x441ddd..0x441de5: push eax; mov ecx, ebx; call sub_4421d0; mov ecx, eax
        // 0x441de7..0x441dea: pop eax; cmp eax, ecx; jne 0x441e28
        if ((eax | 0) !== (ecx2 | 0)) {
          return 0;                                       // 0x441e28: xor eax, eax; 0x441e2f: ret 0x4
        }
        return 1;                                         // 0x441dec: mov eax, 0x1; 0x441df6: ret 0x4
      }
      // 0x441df9..0x441e02: push 0x10; lea ecx, [esi+0x108]; push ecx; push 0 (tolen, to, flags of sendto)
      const len = message.getPayloadLength();                        // 0x441e04..0x441e06: mov ecx, ebx; call sub_4421d0; 0x441e0b: push eax
      const buf = message.getPayloadBytes();                        // 0x441e0c: call sub_4421f0 (ecx = ebx); 0x441e11: push eax
      // 0x441e12..0x441e14: push dword [esi]; call sub_472c44 (sendto(s, buf, len, 0, &this->field_0x108, 0x10))
      eax = Ordinal_WSOCK32_20(this.socket, buf, len, 0, this.serverAddress, 0x10);
      const ecx2 = message.getPayloadLength();                       // 0x441e19..0x441e21: push eax; mov ecx, ebx; call sub_4421d0; mov ecx, eax
      // 0x441e23..0x441e26: pop eax; cmp eax, ecx; je 0x441dec
      if ((eax | 0) === (ecx2 | 0)) {
        return 1;                                         // 0x441dec: mov eax, 0x1; 0x441df6: ret 0x4
      }
      return 0;                                           // 0x441e28: xor eax, eax; 0x441e2f: ret 0x4
    }

    // Port of sub_441e32 — PseudoC-result/sub_441e32.c; ghidra fcn.00441e32.c; disasm 0x441e32
    // Stop. __thiscall (ecx = this, @0x441e3b), plain ret. If the receive thread is running (+0x13c): optionally posts a
    // CBuffer256 to the sub_426a50 object (when sub_41ee70 says so), clears +0x13c, waits up to 5000 ms for the thread
    // (+0x160) and logs "CCListCommunication::Stop wait failed" on WAIT_FAILED. Then, if +0x168 > -1, runs up to 6 rounds:
    // flush one queued message from +0x11c, send a fresh CBuffer256 (sub_43ebb0(+0x16c, +0x168)) via sub_441d74, and poll
    // sub_441040 up to 5 times (Sleep 100) for a type 0x19 reply. Returns the last eax (tracked; the 3 callers ignore it).
    /** Stops the receive thread and sends logout messages awaiting a type 0x19 reply. */
    stop(): any {
      let var_20: any = 0;                                     // 0x441e3d..0x441e3f: xor ecx, ecx; mov [ebp-0x20], ecx
      let ebx: any = 0;                                        // 0x441e42: mov ebx, ecx
      const var_24 = localRef(0);                         // [ebp-0x24]: current CBuffer256 (out-param of sub_441040 @0x442029)
      let var_4: any = 0;                                      // [ebp-0x4]
      let esi: any = 0;
      // 0x441e44..0x441e4a: mov ecx, [0x477994]; call sub_426a50
      let eax: any = G.data_477994.getPacketQueue();
      const var_1c = eax;                                 // 0x441e4f: mov [ebp-0x1c], eax
      if (this.isRunning === 0) {                        // 0x441e52..0x441e59: cmp dword [edi+0x13c], 0; je 0x441fcd
        return eax;                                       // 0x441fcd..0x441fd3: ret
      }
      eax = eax.isConnected();                              // 0x441e5f..0x441e61: mov ecx, eax; call sub_41ee70
      if (eax !== 0) {                                    // 0x441e66..0x441e68: test eax, eax; je 0x441ea9
        // 0x441e6a..0x441e77: push 0x11c; call sub_46a378 (operator new); add esp, 4; mov esi, eax
        esi = crtOperatorNew(0x11c);
        zeroInit(esi, 'CBuffer256');                      // decision X2: new memory is zero-filled
        eax = esi;
        if (esi !== 0) {                                  // 0x441e79..0x441e7b: test esi, esi; je 0x441e86
          eax = esi.initBuffer256();                          // 0x441e7d..0x441e7f: mov ecx, esi; call sub_43e618 (ctor)
          esi = eax;                                      // 0x441e84: mov esi, eax
        }
        var_24.set(esi);                                  // 0x441e86: mov [ebp-0x24], esi
        if (esi !== 0) {                                  // 0x441e89..0x441e8b: test esi, esi; je 0x441ea9
          esi.buildMsg79(0);                             // 0x441e8d..0x441e91: push 0; mov ecx, esi; call sub_43efd4
          // sub_43efd4 returns "none" (_abi.json): eax is not tracked across it; it is overwritten below.
          eax = var_1c.enqueuePacket(var_24.get());         // 0x441e96..0x441e9c: push [ebp-0x24]; mov ecx, [ebp-0x1c]; call sub_4611f3
          eax = var_1c.updateQueue();                       // 0x441ea1..0x441ea4: mov ecx, [ebp-0x1c]; call sub_461350
        }
      }
      this.isRunning = 0;                                // 0x441ea9: mov dword [edi+0x13c], 0x0
      // 0x441eb3..0x441ebe: push 0x1388; push dword [edi+0x160]; call [0x401ed4] (WaitForSingleObject(thread, 5000))
      eax = WaitForSingleObject(this.receiveThread, 0x1388);
      if ((eax | 0) === -1) {                             // 0x441ec4..0x441ec7: cmp eax, -1; jne 0x441edd (WAIT_FAILED)
        eax = GetLastError();                             // 0x441ec9: call [0x401ed8] (GetLastError)
        // 0x441ecf..0x441eda: push eax; push 0x48d68a ("CCListCommunication::Stop wait failed"); call sub_437280; add esp, 8
        eax = appendErrorLog(0x48d68a, eax);
      }
      if ((this.sessionId | 0) <= -1) {                  // 0x441edd..0x441ee4: cmp dword [edi+0x168], -1; jle 0x441fcd
        return eax;                                       // 0x441fcd..0x441fd3: ret
      }
      // 0x441eea..0x441f14: [ebp-0x18] = &this->field_0x11c; [ebp-0x14] = &this->field_0x182; [ebp-0x10] = &this->field_0x168;
      // [ebp-0xc] = &this->field_0x16c; [ebp-0x8] = &this->field_0x170. The scalar aliases [ebp-0x14]/[ebp-0x10]/[ebp-0xc]
      // are dereferenced at each use below (reads of the live fields).
      const var_18 = this.outgoingQueue;
      const var_8 = this.licenceServerAddress;
      do {
        // 0x441f17..0x441f21: push 4; mov ecx, [ebp-0x18]; call sub_41f3c2 (op 4 = first); mov [ebp-0x24], eax
        eax = var_18.navigate(4);
        var_24.set(eax);
        if (eax !== 0) {                                  // 0x441f24..0x441f26: test eax, eax; je 0x441f86
          // 0x441f28..0x441f2d: mov ecx, [ebp-0x14]; push dword [ecx]; call sub_472c98 (ntohs). The dword at +0x182 covers
          // sin_port of +0x180 and the low half of sin_addr; ntohs reads only the low 16 bits (decision X1).
          eax = Ordinal_WSOCK32_15(this.secondaryServerAddress.field_0x2);
          if ((eax & 0xffff) !== 0) {                     // 0x441f32..0x441f35: test ax, ax; je 0x441f49
            eax = this.sendToSecondaryServer(var_24.get(), 0);       // 0x441f37..0x441f3e: push 0; push [ebp-0x24]; mov ecx, edi; call sub_441c40
            // 0x441f43..0x441f47: test eax, eax; je 0x441f86; jmp 0x441f6f
          } else {
            eax = var_24.get().getMessageType();               // 0x441f49..0x441f4c: mov ecx, [ebp-0x24]; call sub_41f040
            // 0x441f51..0x441f5d: test eax, eax; je 0x441fd4; cmp eax, 2; je 0x441fd4; cmp eax, 3; je 0x441fd4
            if (eax === 0 || eax === 0x2 || eax === 0x3) {
              eax = this.sendToPeers(var_24.get(), 1);     // 0x441fd4..0x441fdb: push 1; push [ebp-0x24]; mov ecx, edi; call sub_441ab6
              // 0x441fe0..0x441fe4: test eax, eax; je 0x441f86; jmp 0x441f6f
            } else {
              eax = this.sendToPeers(var_24.get(), 0);     // 0x441f5f..0x441f66: push 0; push [ebp-0x24]; mov ecx, edi; call sub_441ab6
              // 0x441f6b..0x441f6d: test eax, eax; je 0x441f86
            }
          }
          if (eax !== 0) {
            eax = var_18.removeCurrent();                     // 0x441f6f..0x441f72: mov ecx, [ebp-0x18]; call sub_41f670
            if (var_24.get() !== 0) {                     // 0x441f77..0x441f7b: cmp dword [ebp-0x24], 0; je 0x441f86
              // 0x441f7d..0x441f84: push 1; mov ecx, [ebp-0x24]; mov edx, [ecx]; call [edx] (vt[0](1), delete)
              eax = var_24.get().destroy(1);
            }
          }
        }
        // 0x441f86
        if (ebx === 0) {                                  // 0x441f86..0x441f88: test ebx, ebx; jne 0x441fb2
          // 0x441f8a..0x441f97: push 0x11c; call sub_46a378 (operator new); add esp, 4; mov esi, eax
          esi = crtOperatorNew(0x11c);
          zeroInit(esi, 'CBuffer256');                    // decision X2: new memory is zero-filled
          eax = esi;
          if (esi !== 0) {                                // 0x441f99..0x441f9b: test esi, esi; je 0x441fa6
            eax = esi.initBuffer256();                        // 0x441f9d..0x441f9f: mov ecx, esi; call sub_43e618 (ctor)
            esi = eax;                                    // 0x441fa4: mov esi, eax
          }
          var_24.set(esi);                                // 0x441fa6: mov [ebp-0x24], esi
          if (esi !== 0) {                                // 0x441fa9..0x441fab: test esi, esi; jne 0x441fe6
            // 0x441fe6..0x441ff2: mov ecx, [ebp-0x10]; push dword [ecx] (+0x168); mov ecx, [ebp-0xc]; push dword [ecx]
            // (+0x16c); mov ecx, esi; call sub_43ebb0 → s0 = +0x16c, s1 = +0x168
            esi.buildMsg18(this.licenceId, this.sessionId);
            // sub_43ebb0 returns "none" (_abi.json): eax is not tracked across it; it is overwritten below.
            eax = var_24.get().setPeerAddress(var_8);        // 0x441ff7..0x441ffd: push [ebp-0x8]; mov ecx, [ebp-0x24]; call sub_4191e0
            eax = this.sendToServer(var_24.get());          // 0x442002..0x442007: push [ebp-0x24]; mov ecx, edi; call sub_441d74
            if (var_24.get() !== 0) {                     // 0x44200c..0x442010: cmp dword [ebp-0x24], 0; je 0x441fb2
              // 0x442012..0x442019: push 1; mov ecx, [ebp-0x24]; mov edx, [ecx]; call [edx] (vt[0](1), delete)
              eax = var_24.get().destroy(1);
            }
            // 0x44201b: jmp 0x441fb2
          } else {
            ebx = 1;                                      // 0x441fad: mov ebx, 0x1
          }
        }
        // 0x441fb2
        eax = var_1c.updateQueue();                         // 0x441fb2..0x441fb5: mov ecx, [ebp-0x1c]; call sub_461350
        esi = 0;                                          // 0x441fba: xor esi, esi
        if (ebx === 0) {                                  // 0x441fbc..0x441fbe: test ebx, ebx; je 0x44201d
          for (;;) {
            // 0x44201d..0x442024: cmp ebx, 1; sbb ecx, ecx; neg ecx; mov [ebp-0x4], ecx → [ebp-0x4] = (ebx == 0) ? 1 : 0
            var_4 = (ebx === 0) ? 1 : 0;
            if (var_4 !== 0) {                            // 0x442027: je 0x442038 (ZF of neg: taken when ebx != 0)
              // 0x442029..0x44202f: lea edx, [ebp-0x24]; push edx; mov ecx, edi; call sub_441040
              eax = this.receiveDatagram(var_24);
              if (eax !== 0) {                            // 0x442034..0x442036: test eax, eax; jne 0x442055
                eax = var_24.get().getMessageType();           // 0x442055..0x442058: mov ecx, [ebp-0x24]; call sub_41f040
                if (eax === 0x19) {                       // 0x44205d..0x442060: cmp eax, 0x19; je 0x442080
                  ebx = 1;                                // 0x442080: mov ebx, 0x1
                  if (var_24.get() !== 0) {               // 0x442085..0x442089: cmp dword [ebp-0x24], 0; je 0x44201d
                    // 0x44208b..0x442091: push ebx (1); mov ecx, [ebp-0x24]; mov edx, [ecx]; call [edx] (vt[0](1))
                    eax = var_24.get().destroy(ebx);
                  }
                  continue;                               // 0x442093: jmp 0x44201d
                }
                eax = var_24.get().getMessageType();           // 0x442062..0x442065: mov ecx, [ebp-0x24]; call sub_41f040
                if (eax === 0x79) {                       // 0x44206a..0x44206d: cmp eax, 0x79; je 0x442095
                  eax = var_1c.handleServerReply(var_24.get()); // 0x442095..0x44209b: push [ebp-0x24]; mov ecx, [ebp-0x1c]; call sub_461288
                  continue;                               // 0x4420a0: jmp 0x44201d
                }
                if (var_24.get() !== 0) {                 // 0x44206f..0x442073: cmp dword [ebp-0x24], 0; je 0x44201d
                  // 0x442075..0x44207c: push 1; mov ecx, [ebp-0x24]; mov edx, [ecx]; call [edx] (vt[0](1), delete)
                  eax = var_24.get().destroy(1);
                }
                continue;                                 // 0x44207e: jmp 0x44201d
              }
            }
            // 0x442038..0x44203a: push 0x64; call [0x401f14] (Sleep(100))
            // UNVERIFIED: Sleep returns VOID; eax after the call is whatever the API left. The previous eax is kept here
            // (no caller reads sub_441e32's result, _abi.json "0 used").
            Sleep(0x64);
            esi = (esi + 1) | 0;                          // 0x442040: inc esi
            if (uge(esi, 5)) break;                       // 0x442041..0x442044: cmp esi, 5; jae 0x441fc0
            if (var_4 === 0) break;                       // 0x44204a..0x442050: cmp [ebp-0x4], 0; jne 0x44201d; jmp 0x441fc0
          }
        }
        // 0x441fc0
        var_20 = (var_20 + 1) | 0;                        // 0x441fc0: inc dword [ebp-0x20]
      } while (ult(var_20, 6));                           // 0x441fc3..0x441fc7: cmp dword [ebp-0x20], 6; jb 0x441f17
      return eax;                                         // 0x441fcd..0x441fd3: ret
    }

    // Port of sub_4420a5 — PseudoC-result/sub_4420a5.c; ghidra fcn.004420a5.c; disasm 0x4420a5
    // __thiscall (ecx = this, @0x4420a9), 1 stack slot (ret 4): s0 = item to queue. Takes the list lock (sub_4412b0),
    // inserts s0 into the outgoing queue +0x11c with sub_41f3e0 mode 8, releases the lock (sub_441290). Returns 1 when
    // the insert returned 1 (16-bit compare), else 0; 0 without inserting if the lock could not be taken.
    /** Inserts a message into the outgoing queue +0x11c under the mutex; returns 1 on success. */
    queueOutgoingMessage(message: any): any {
      let eax: any = this.lockQueues();                          // 0x4420ab..0x4420ad: mov ecx, ebx; call sub_4412b0
      if (eax === 0) {                                    // 0x4420b2..0x4420b4: test eax, eax; je 0x4420dd
        return 0;                                         // 0x4420dd: xor eax, eax; 0x4420e1: ret 0x4
      }
      // 0x4420b6..0x4420c1: push dword [ebp+0x8]; push 8; lea ecx, [ebx+0x11c]; call sub_41f3e0
      eax = this.outgoingQueue.insertItem(8, message);
      if ((eax & 0xffff) !== 1) {                         // 0x4420c6..0x4420ca: cmp ax, 0x1; jne 0x4420e4
        this.unlockQueues();                                  // 0x4420e4..0x4420e6: mov ecx, ebx; call sub_441290
        return 0;                                         // 0x4420eb: xor eax, eax; 0x4420ef: ret 0x4
      }
      this.unlockQueues();                                    // 0x4420cc..0x4420ce: mov ecx, ebx; call sub_441290
      return 1;                                           // 0x4420d3: mov eax, 0x1; 0x4420da: ret 0x4
    }

    // Port of sub_441040 — PseudoC-result/sub_441040.c; ghidra fcn.00441040.c; disasm 0x441040
    // __thiscall (ecx = this, saved at [ebp-0x130] @0x44104c), 1 stack slot (ret 4): s0 = CBuffer256** out-param (ref).
    // recvfrom() one datagram (up to 0xff bytes) into a new CBuffer256 (*s0), tagged with the sender address.
    // Message types 0x78..0x7f except 0x7e are acknowledged with a CBuffer256 built by sub_43e7a0 and sent back
    // (sendto). Type 0x65 updates the matching +0x140 peer entry (+0x18 flag, re-insert mode 6/8).
    // Returns 0 when nothing was received or the allocation failed, else 1.
    /** Receives one UDP datagram into a new buffer, acking 0x78-0x7f and updating peers on 0x65. */
    receiveDatagram(outBuffer: any): any {
      const var_11c = localRef(0x10);                     // 0x441055..0x44105a: mov eax, 0x10; mov [ebp-0x11c], eax (fromlen)
      const var_14 = localRef(0);                         // 0x441060: mov word [ebp-0x14], 0x0 (int16 out-param)
      const var_12 = localRef(0x7530);                    // 0x441066: mov word [ebp-0x12], 0x7530 (int16 out-param)
      const var_12c = zeroInit({}, 'SOCKADDR_IN');        // [ebp-0x12c..ebp-0x11d]: sender SOCKADDR_IN (decision X4)
      const var_114 = new Uint8Array(0x100);              // [ebp-0x114..ebp-0x15]: receive buffer (§12c)
      // [ebp-0x10]: int32 out-param of sub_43fe40.
      // UNVERIFIED: sub_43fe40 returns without writing it when its +0x108 length is < 6 (0x43fe46..0x43fe4d); the
      // original then pushes stack garbage at 0x44114f, the port pushes 0.
      const var_10 = localRef(0);
      // 0x44106c..0x441090: lea ecx, [ebp-0x11c]; push ecx; lea ecx, [ebp-0x12c]; push ecx; push 0; push 0xff;
      //                     lea edx, [ebp-0x114]; push edx; ebx = [ebp-0x130]; push [ebx]; call 0x472c3e (recvfrom)
      let ebx: any = this;
      let eax: any = Ordinal_WSOCK32_17(ebx.field_0x0, var_114, 0xff, 0, var_12c, var_11c);
      const var_118 = eax | 0;                            // 0x441095: mov [ebp-0x118], eax
      if (var_118 <= 0) {                                 // 0x44109b..0x44109f: xor ecx, ecx; cmp eax, ecx; jle 0x4410c3 (signed)
        return 0;                                         // 0x4410c3: xor eax, eax; 0x4410cb: ret 4
      }
      // 0x4410a1..0x4410ae: push 0x11c; call sub_46a378 (operator new); add esp, 4; mov esi, eax
      let esi: any = crtOperatorNew(0x11c);
      zeroInit(esi, 'CBuffer256');                        // decision X2: new memory is zero-filled
      if (esi !== 0) {                                    // 0x4410b0..0x4410b2: test esi, esi; je 0x4410bd
        esi = esi.initBuffer256();                            // 0x4410b4..0x4410bb: mov ecx, esi; call sub_43e618 (ctor); mov esi, eax
      }
      outBuffer.set(esi);                                       // 0x4410bd: mov [edi], esi
      if (esi === 0) {                                    // 0x4410bf..0x4410c1: test esi, esi; jne 0x4410ce
        return 0;                                         // 0x4410c3: xor eax, eax; 0x4410cb: ret 4
      }
      // 0x4410ce..0x4410dd: push [ebp-0x118]; lea eax, [ebp-0x114]; push eax; mov ecx, esi; call sub_43f5a5
      esi.loadRawPayload(var_114, var_118);
      outBuffer.get().setPeerAddress(var_12c);                     // 0x4410e2..0x4410eb: lea eax, [ebp-0x12c]; push eax; mov ecx, [edi]; call sub_4191e0
      if (outBuffer.get().getMessageType() !== 0x65) {               // 0x4410f0..0x4410fa: mov ecx, [edi]; call sub_41f040; cmp eax, 0x65; je 0x441195
        // 0x441100..0x44110a: mov ecx, [edi]; call sub_41f040; cmp eax, 0x78; jl 0x441187 (signed)
        if ((outBuffer.get().getMessageType() | 0) < 0x78) return 1;
        // 0x44110c..0x441116: mov ecx, [edi]; call sub_41f040; cmp eax, 0x7f; jg 0x441187 (signed)
        if ((outBuffer.get().getMessageType() | 0) > 0x7f) return 1;
        // 0x441118..0x441122: mov ecx, [edi]; call sub_41f040; cmp eax, 0x7e; je 0x441187
        if ((outBuffer.get().getMessageType() | 0) === 0x7e) return 1;
        outBuffer.get().readMsg78to7fDword(var_10);                    // 0x441124..0x44112a: lea ecx, [ebp-0x10]; push ecx; mov ecx, [edi]; call sub_43fe40
        // 0x44112f..0x44113c: push 0x11c; call sub_46a378 (operator new); add esp, 4; mov esi, eax
        esi = crtOperatorNew(0x11c);
        zeroInit(esi, 'CBuffer256');                      // decision X2: new memory is zero-filled
        if (esi !== 0) {                                  // 0x44113e..0x441140: test esi, esi; je 0x44114b
          esi = esi.initBuffer256();                          // 0x441142..0x441149: mov ecx, esi; call sub_43e618 (ctor); mov esi, eax
        }
        if (esi === 0) return 1;                          // 0x44114b..0x44114d: test esi, esi; je 0x441187
        esi.buildMsg7e(var_10.get());                    // 0x44114f..0x441154: push [ebp-0x10]; mov ecx, esi; call sub_43e7a0
        // 0x441159..0x441162: push 0x10 (tolen); lea eax, [ebp-0x12c]; push eax (to); push 0 (flags) — sendto's
        // trailing arguments, pushed before the two getter calls (sub_4421d0 / sub_4421f0 take no stack slots).
        const len = esi.getPayloadLength();                      // 0x441164..0x441166: mov ecx, esi; call sub_4421d0; push eax (len)
        const buf = esi.getPayloadBytes();                      // 0x44116b..0x44116e: mov ecx, esi; call sub_4421f0; push eax (buf)
        // 0x441173..0x441176: push [ebx]; call 0x472c44 (sendto(s, buf, len, 0, &from, 0x10))
        Ordinal_WSOCK32_20(ebx.field_0x0, buf, len, 0, var_12c, 0x10);
        if (esi !== 0) {                                  // 0x44117b..0x44117d: test esi, esi; je 0x441187
          esi.destroy(1);                        // 0x44117f..0x441185: push 1; mov ecx, esi; call [[esi]]
        }
        return 1;                                         // 0x441187: mov eax, 0x1; 0x441192: ret 4
      }
      // 0x441195..0x4411a6: push 4; ecx = [ebp-0x130] + 0x140; mov [ebp-8], ecx; call sub_41f3c2 (op 4)
      const var_8 = this.peerList;
      ebx = var_8.navigate(4);                         // 0x4411ab: mov ebx, eax
      if (ebx === 0) return 1;                            // 0x4411ad..0x4411af: test ebx, ebx; je 0x441187
      esi = var_8;                                        // 0x4411b1: mov esi, [ebp-8]
      for (;;) {
        // 0x4411b4..0x4411bf: mov cx, word [ebx+0xa]; cmp cx, word [ebp-0x12a]; jne 0x4411cc
        // 0x4411c1..0x4411ca: mov ecx, [ebx+0xc]; cmp ecx, [ebp-0x128]; je 0x4411dd
        if ((ebx.field_0xa & 0xffff) === (var_12c.field_0x2 & 0xffff) && (ebx.field_0xc | 0) === (var_12c.field_0x4 | 0)) {
          break;
        }
        ebx = esi.navigate(5);                         // 0x4411cc..0x4411d5: push 5; mov ecx, esi; call sub_41f3c2 (op 5); mov ebx, eax
        if (ebx === 0) return 1;                          // 0x4411d7..0x4411d9: test ebx, ebx; je 0x441187
        // 0x4411db: jmp 0x4411b4
      }
      // 0x4411dd..0x4411e7: lea ecx, [ebp-0x12]; push ecx; lea ecx, [ebp-0x14]; push ecx; mov ecx, [edi]; call sub_43fed0
      outBuffer.get().readMsg65Words(var_14, var_12);
      // 0x4411ec..0x4411f7: mov cx, word [ebp-0x12]; cmp cx, word [0x476972]; jg 0x441283 (signed 16-bit)
      // 0x4411fd..0x441202: cmp word [ebp-0x14], 0x1; jne 0x441283
      if (i16(var_12.get()) > hi16s(G.data_476970) || i16(var_14.get()) !== 1) {
        ebx.field_0x18 = 0;                               // 0x441283: mov dword [ebx+0x18], 0x0
        return 1;                                         // 0x44128a: jmp 0x441187
      }
      ebx.field_0x18 = 1;                                 // 0x441204: mov dword [ebx+0x18], 0x1
      // 0x44120b..0x44121a: ecx = [ebp-0x130] + 0x140; mov [ebp-4], ecx; call sub_41f670
      const var_4 = this.peerList;
      var_4.removeCurrent();
      esi = var_4.navigate(4);                         // 0x44121f..0x441229: push 4; mov ecx, [ebp-4]; call sub_41f3c2; mov esi, eax
      // 0x44122b..0x441233: test esi, esi; je 0x44124d; cmp dword [esi+0x18], 0x0; je 0x44124d
      if (esi !== 0 && esi.field_0x18 !== 0) {
        const edi_list = var_4;                           // 0x441235: mov edi, [ebp-4]
        do {
          esi = edi_list.navigate(5);                  // 0x441238..0x441241: push 5; mov ecx, edi; call sub_41f3c2; mov esi, eax
          if (esi === 0) break;                           // 0x441243..0x441245: test esi, esi; je 0x44124d
        } while (esi.field_0x18 !== 0);                   // 0x441247..0x44124b: cmp dword [esi+0x18], 0x0; jne 0x441238
      }
      if (esi === 0) {                                    // 0x44124d..0x44124f: test esi, esi; jne 0x44126a
        // 0x441251..0x441260: push ebx; push 8; ecx = [ebp-0x130] + 0x140; call sub_41f3e0 (insert mode 8)
        this.peerList.insertItem(8, ebx);
        return 1;                                         // 0x441265: jmp 0x441187
      }
      // 0x44126a..0x441279: push ebx; push 6; ecx = [ebp-0x130] + 0x140; call sub_41f3e0 (insert mode 6)
      this.peerList.insertItem(6, ebx);
      return 1;                                           // 0x44127e: jmp 0x441187
    }
}

