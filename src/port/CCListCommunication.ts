// CCListCommunication — no vtable, size 0x194 (UIObjectsBig.md "CCListCommunication"; _layouts.json
// "CCListCommunication"). Fields: +0x0 SOCKET, +0x4 char[0x100] host, +0x104 port, +0x108 SOCKADDR_IN,
// +0x118 mutex HANDLE, +0x11c/+0x12c/+0x140/+0x150 embedded CLists, +0x13c running flag, +0x160 thread
// HANDLE, +0x164/+0x168/+0x16c int32, +0x170/+0x180 SOCKADDR_IN, +0x190 int16.
// Win32 imports are host shims named after the import: IAT 0x401ec8 CreateMutexA, 0x401ecc CloseHandle,
// 0x401f14 Sleep (crt-library.md import table). The WSOCK32 import thunk sub_472c80 (`jmp [0x401df8]`,
// WSOCK32 #3 closesocket) has no owner and is called by import name (as C4681e0.js does for its thunk).
//
// CCListCommunication (part 2) — no vtable, size 0x194 (UIObjectsBig.md "CCListCommunication"; _layouts.json
// "CCListCommunication"). Batch B_440c90: sub_440c90, sub_440fe0, sub_441040, sub_441290, sub_4412b0, sub_4412e3.
// Representations (_conventions.md §4, §11 X1/X2/X4, §12):
//  - WSOCK32 imports are called by their import names (crt-library.md import table, thunks 0x472c32..0x472c98):
//    #115 WSAStartup, #116 WSACleanup, #17 recvfrom, #20 sendto, #10 inet_addr, #23 socket, #57 gethostname,
//    #52 gethostbyname, #9 htons, #2 bind, #3 closesocket, #15 ntohs. KERNEL32: 0x401ed0 ReleaseMutex,
//    0x401ed4 WaitForSingleObject, 0x401f14 Sleep.
//  - Embedded / local SOCKADDR_IN are struct objects: +0x0 family, +0x2 port, +0x4 addr, +0x8 zero[8].
//  - HOSTENT results: as in free_433b20.js, field_0xa = h_length (int16), field_0xc = h_addr_list (Array of buffers).
//  - Out-params (`int*`, `CBuffer256**`) are refs from mem.js.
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
// <imports>
import { G } from "../runtime/globals.js";
import { initLayout, zeroInit } from "../runtime/layouts.js";
import { cbyte, csbyte, fieldPtr, hi16s, i16, irem32, localRef, rd16u, ref, setLo16, uge, ult } from "../runtime/mem.js";
import { CloseHandle, CreateMutexA, GetLastError, Ordinal_WSOCK32_10, Ordinal_WSOCK32_115, Ordinal_WSOCK32_116, Ordinal_WSOCK32_15, Ordinal_WSOCK32_17, Ordinal_WSOCK32_2, Ordinal_WSOCK32_20, Ordinal_WSOCK32_23, Ordinal_WSOCK32_3, Ordinal_WSOCK32_52, Ordinal_WSOCK32_57, Ordinal_WSOCK32_9, ReleaseMutex, Sleep, WaitForSingleObject } from "../runtime/win32.js";
import { CBuffer256, CRefItem_48d6b0 } from "./classes.ts";
import { crtBeginThread, fclose, fopen, fscanf, memmove, memset, strcpy } from "./crt.js";
import { readTickCount } from "./free_407e51.js";
import { copyPacketPeerAddress } from "./free_41bf1c.js";
import { setSocketNonBlocking } from "./free_42ff42.js";
import { appendErrorLog } from "./free_433b20.js";
import { modularExponentiate } from "./free_440430.js";
// </imports>

// CCListCommunication has no vtable; its member functions are methods of this class (create one with new CCListCommunication()).
export class CCListCommunication {
    [key: string]: any;   // fields are not declared yet
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }


    // Original: sub_419180 at 0x419180
    // Getter. __thiscall (ecx = this), plain ret. Returns +0x164.
    /** Returns +0x164, the client id assigned by the server in message 0x15. */
    getClientId(): any {
      return this.clientId;
    }

    // Original: sub_41eed0 at 0x41eed0
    // Getter. __thiscall (ecx = this), plain ret. Returns +0x16c.
    /** Returns +0x16c, the licence id read from LCData.bin. */
    getLicenceId(): any {
      return this.licenceId;
    }

    // Original: sub_440001 at 0x440001
    // ctor. __thiscall (ecx = this, @0x440006), 1 stack slot (ret 4): s0 = port (0x31de at every allocation).
    // Returns this.
    /** Constructor: inits queues, picks a random server host, stores port, creates the mutex. */
    initListCommunication(port: any): any {
      this.outgoingQueue.initList();
      this.incomingQueue.initList();
      this.peerList.initList();
      this.serverAddressList.initList();
      const tick = readTickCount();
      const cnt = G.data_477994.getConfig().getServerAddressCount();
      // signed remainder of the tick count
      const addrIdx = irem32(tick, cnt, 0x440050);
      this.socket = -1;
      const hostName = G.data_477994.getConfig().getServerAddress(addrIdx);
      // UNVERIFIED: original can overflow serverHostName (+0x4) (char[0x100]) here.
      strcpy(this.serverHostName, hostName);
      this.serverPort = port | 0;
      this.queueMutex = 0;
      this.queueMutex = CreateMutexA(0, 0, 0);
      this.isRunning = 0;
      this.receiveThread = 0;
      this.clientId = -1;
      this.sessionId = -1;
      this.licenceId = -1;
      memset(this.licenceServerAddress, 0, 0x10);
      memset(this.secondaryServerAddress, 0, 0x10);
      this.challengeWord = -1;
      return this;
    }

    // Original: sub_4400f6 at 0x4400f6
    // Cleanup. __thiscall (ecx = this, @0x4400ff), plain ret. Drains the +0x11c and +0x12c queues (deleting
    // each item through vt[0](1)), closes the socket and the mutex, then runs sub_41f2c7 on the four CLists.
    /** Destructor: drains queues, closes socket and mutex, destroys the four lists. */
    destroyListCommunication(): any {
      const outQueue = this.outgoingQueue;
      let item: any = outQueue.navigate(4);
      if (item !== 0) {
        do {
          outQueue.removeCurrent();
          if (item !== 0) {
            item.destroy(1);
          }
          item = outQueue.navigate(4);
        } while (item !== 0);
      }
      const inQueue = this.incomingQueue;
      item = inQueue.navigate(4);
      if (item !== 0) {
        do {
          inQueue.removeCurrent();
          if (item !== 0) {
            item.destroy(1);
          }
          item = inQueue.navigate(4);
        } while (item !== 0);
      }
      const sock = this.socket;
      if (sock !== -1) {
        Ordinal_WSOCK32_3(sock);                           // thunk → WSOCK32 #3 closesocket
        this.socket = -1;
      }
      const h = this.queueMutex;
      if (h !== 0) {
        CloseHandle(h);
        this.queueMutex = 0;
      }
      this.serverAddressList.destroyList();
      this.peerList.destroyList();
      this.incomingQueue.destroyList();
      this.outgoingQueue.destroyList();
      return;
      // eax not set: original returns caller's stale eax (sub_41f2c7 leaves it; _abi.json returns "none")
    }

    // Original: sub_4401e1 at 0x4401e1
    // __thiscall (ecx = this, saved at [ebp-0x28] @0x4401ea), 1 stack slot (ret 4): s0 = CBuffer256 message.
    // Parses a (host, port) pair out of the message (sub_43fb12), builds a CRefItem_48d6b0 address item for it and
    // appends it to list +0x150 unless an item with the same address (+0xc) and port (+0xa) is already there.
    // The message is always deleted (vt[0](1)) on exit. Returns the last eax (tracked below; no caller reads it).
    /** Parses a host/port from the message and adds it to list +0x150 if new; frees message. */
    addServerAddressFromMessage(message: any): any {
      const hostBuf = new Int8Array(0x14);                 // [ebp-0x24..ebp-0x11]: char buffer (host string, 0x10 + NUL)
      const portRef = localRef(0);                         // [ebp-0x10]: int32 port (out-param)
      let result: any = message.readMsg2b(hostBuf, portRef);
      let addrItem: any;
      let item: any;
      let pc: any = 0x4401fd;
      for (;;) {
        switch (pc) {
          case 0x4401fd:
            if (result === 0) { pc = 0x44023c; break; }
            addrItem = new CRefItem_48d6b0();
            result = addrItem;
            result = addrItem.initRefItem48d6b0();
            addrItem = result;
            if (addrItem === 0) { pc = 0x44023c; break; }
            // (sub_43e5a1 reads edi on some path; _abi.json: not a parameter, uninitialised-path read)
            result = addrItem.resolveAddress(hostBuf, portRef.get());
            if (result !== 0) { pc = 0x440254; break; }
            if (addrItem !== 0) {
              result = addrItem.destroy(1);
            }
            pc = 0x44023c; break;
          case 0x44023c:
            if (message !== 0) {
              result = message.destroy(1);
            }
            return result;
          case 0x440254: {
            const list = this.serverAddressList;
            result = list.navigate(4);
            item = result;
            if (item !== 0) {
              let found: any = false;
              do {
                if ((item.field_0xc | 0) === (addrItem.field_0xc | 0) && (item.field_0xa & 0xffff) === (addrItem.field_0xa & 0xffff)) {
                  found = true;
                  break;
                }
                result = list.navigate(5);
                item = result;
              } while (item !== 0);
              if (found) { pc = 0x440284; break; }
            }
            pc = 0x44026d; break;
          }
          case 0x44026d:
            result = this.serverAddressList.insertItem(8, addrItem);
            if ((result & 0xffff) === 1) { pc = 0x44023c; break; }
            pc = 0x440284; break;
          case 0x440284:
            if (addrItem !== 0) {
              result = addrItem.destroy(1);
            }
            if (message !== 0) {
              result = message.destroy(1);
            }
            return result;
        }
      }
    }

    // Original: sub_4402e0 at 0x4402e0
    // __thiscall (ecx = this, saved at [ebp-0x78] @0x4402e9), 1 stack slot (ret 4): s0 = CBuffer256 message.
    // Same as sub_4401e1, but parses with sub_43fb68 (name, host, port) and appends to list +0x140.
    // The message is always deleted (vt[0](1)) on exit. Returns the last eax (tracked below; no caller reads it).
    /** Parses name/host/port from the message and adds it to peer list +0x140 if new. */
    addPeerAddressFromMessage(message: any): any {
      const nameBuf = new Int8Array(0x50);                 // [ebp-0x74..ebp-0x25]: char buffer (0x31 chars + NUL)
      const hostBuf = new Int8Array(0x14);                 // [ebp-0x24..ebp-0x11]: char buffer (host string, 0x10 + NUL)
      const portRef = localRef(0);                         // [ebp-0x10]: int32 port (out-param)
      let result: any = message.readMsg2a(nameBuf, hostBuf, portRef);
      let addrItem: any;
      let item: any;
      let pc: any = 0x440300;
      for (;;) {
        switch (pc) {
          case 0x440300:
            if (result === 0) { pc = 0x44033f; break; }
            addrItem = new CRefItem_48d6b0();
            result = addrItem;
            result = addrItem.initRefItem48d6b0();
            addrItem = result;
            if (addrItem === 0) { pc = 0x44033f; break; }
            // (sub_43e5a1 reads edi on some path; _abi.json: not a parameter, uninitialised-path read)
            result = addrItem.resolveAddress(hostBuf, portRef.get());
            if (result !== 0) { pc = 0x440357; break; }
            if (addrItem !== 0) {
              result = addrItem.destroy(1);
            }
            pc = 0x44033f; break;
          case 0x44033f:
            if (message !== 0) {
              result = message.destroy(1);
            }
            return result;
          case 0x440357: {
            const list = this.peerList;
            result = list.navigate(4);
            item = result;
            if (item !== 0) {
              let found: any = false;
              do {
                if ((item.field_0xc | 0) === (addrItem.field_0xc | 0) && (item.field_0xa & 0xffff) === (addrItem.field_0xa & 0xffff)) {
                  found = true;
                  break;
                }
                result = list.navigate(5);
                item = result;
              } while (item !== 0);
              if (found) { pc = 0x440387; break; }
            }
            pc = 0x440370; break;
          }
          case 0x440370:
            result = this.peerList.insertItem(8, addrItem);
            if ((result & 0xffff) === 1) { pc = 0x44033f; break; }
            pc = 0x440387; break;
          case 0x440387:
            if (addrItem !== 0) {
              result = addrItem.destroy(1);
            }
            if (message !== 0) {
              result = message.destroy(1);
            }
            return result;
        }
      }
    }

    // Original: sub_4405f8 at 0x4405f8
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
      const statusRef = localRef(0);
      let stage: any = 0;
      const challengeRef = localRef(0);
      let response: any = 0;
      const licenceWords = new Int32Array(6);                   // [ebp-0x58..ebp-0x41]: six dwords written by fscanf
      const msgRef = localRef(0);                         // [ebp-0x5c]: current CBuffer256 (out-param of sub_441040)
      let addrItem: any = 0;                                     // [ebp-0x68]: current +0x150 list item
      let retryCount: any = 0;                                     // [ebp-0x64]
      let waitCount: any = 0;                                     // [ebp-0x60]
      let checksum: any = 0;                                     // [ebp-0x40]
      let newMsg: any = 0;                                     // [ebp-0x30]
      let addrList: any = 0, inQueue1: any = 0, inQueue2: any = 0, inQueue3: any = 0, inQueue4: any = 0; // [ebp-0xc], [ebp-0x8], [ebp-0x14], [ebp-0x20], [ebp-0x24]: list pointers
      let esi: any;
      let result: any;
      let r: any;
      esi = fopen(0x48d649, 0x48d654);
      if (esi === 0) {
        result = this.serverAddressList.navigate(4);
        addrItem = result;
        if (result !== 0) {
          // The 16 source bytes are item +0x8..+0x17 (CRefItem_48d6b0). Item +0x8/+0xa/+0xc are its layout fields and
          // go field-wise into sin_family/sin_port/sin_addr (bytes 0..7). Item +0x10..+0x17 have no layout field: they are
          // never written (Network.md CRefItem_48d6b0 notes) and are zero under X2, so a 16-byte struct copy throws in the
          // shim ("destination field field_0x8 of SOCKADDR_IN has no source field"); those 8 bytes land in sin_zero.
          // UNVERIFIED: in the original these heap bytes are whatever operator new left there (X2 models them as 0).
          result = memmove(this.licenceServerAddress, fieldPtr(addrItem, 0x8), 0x8);
          this.licenceServerAddress.field_0x8.fill(0);              // item +0x10..+0x17 → sin_zero (+0x178..+0x17f)
        }
        G.data_476970 = setLo16(G.data_476970, 1);
        return result;
      }
      fscanf(esi, 0x48d656, ref(this, 'field_0x16c'), ref(licenceWords, 0), ref(licenceWords, 1), ref(licenceWords, 2),
                 ref(licenceWords, 3), ref(licenceWords, 4), ref(licenceWords, 5));
      fclose(esi);
      let pc: any;
      if ((this.licenceId | 0) < 0x9c4) {
        pc = 0x44088d;
      } else {
        checksum = stage;
        // loop: if ((al & 1) == 1) var_40 += [esi]
        //                     else var_40 += [esi] * 10 (lea ecx, [ecx+4*ecx]; add ecx, ecx); esi += 4; eax++; cmp eax, 5; jb
        let i: any = stage;                                      // eax indexes the dword at esi
        do {
          if ((i & 0x1) === 1) {
            checksum = (checksum + licenceWords[i]) | 0;
          } else {
            checksum = (checksum + Math.imul(licenceWords[i], 10)) | 0;
          }
          i = (i + 1) | 0;
        } while (ult(i, 5));
        const sumMod = (checksum >>> 0) % 0x3039;
        checksum = sumMod;
        if (sumMod === (licenceWords[5] >>> 0)) {
          pc = 0x44088d;
        } else {
          esi = new CBuffer256().initBuffer256();
          msgRef.set(esi);
          esi.buildMsg102();                                // no NULL check
          do {
            result = this.lockQueues();
          } while (result === 0);
          pc = 0x44086f;
        }
      }
      for (;;) {
        switch (pc) {
          case 0x440720:
            result = this.lockQueues();
            if (result !== 0) { pc = 0x440a76; break; }
            if (msgRef.get() !== 0) {
              result = msgRef.get().destroy(1);
            }
            pc = 0x440a9f; break;
          case 0x440747:
            result = Sleep(0xc8);
            if (stage === 2) { pc = 0x440abf; break; }
            waitCount = (waitCount + 0xa) | 0;
            pc = 0x440c27; break;
          case 0x440764:
            retryCount = (retryCount + 1) | 0;
            if (((retryCount % 4) | 0) !== 2) { pc = 0x440b59; break; }
            esi = new CBuffer256().initBuffer256();
            msgRef.set(esi);
            if (esi === 0) { pc = 0x440b59; break; }
            esi.buildMsg100(1);
            result = this.lockQueues();
            if (result !== 0) { pc = 0x440b30; break; }
            if (msgRef.get() !== 0) {
              result = msgRef.get().destroy(1);
            }
            pc = 0x440b59; break;
          case 0x4407d2:
            result = addrList.navigate(5);
            addrItem = result;
            if (result === 0) { pc = 0x440b91; break; }
            esi = new CBuffer256().initBuffer256();
            msgRef.set(esi);
            if (esi === 0) { pc = 0x440b91; break; }
            esi.buildMsg100(2);
            result = this.lockQueues();
            if (result !== 0) { pc = 0x440b68; break; }
            if (msgRef.get() !== 0) {
              result = msgRef.get().destroy(1);
            }
            pc = 0x440b91; break;
          case 0x44083e:
            esi = new CBuffer256().initBuffer256();
            msgRef.set(esi);
            esi.buildMsg101();                              // no NULL check
            do {
              result = this.lockQueues();
            } while (result === 0);
            pc = 0x44086f; break;
          case 0x44086f:
            this.incomingQueue.insertItem(8, msgRef.get());
            result = this.unlockQueues();
            return result;
          case 0x44088d:
            result = this.serverAddressList.navigate(4);
            addrItem = result;
            if (result === 0) { pc = 0x44083e; break; }
            addrList = this.serverAddressList;
            inQueue1 = this.incomingQueue;
            pc = 0x4408bc; break;
          case 0x4408bc:
            // Same split as at 0x44063d: item +0x8..+0xf field-wise, item +0x10..+0x17 (no layout field, 0 under X2) → sin_zero.
            // UNVERIFIED: in the original these heap bytes are whatever operator new left there (X2 models them as 0).
            memmove(this.licenceServerAddress, fieldPtr(addrItem, 0x8), 0x8);
            this.licenceServerAddress.field_0x8.fill(0);            // item +0x10..+0x17 → sin_zero (+0x178..+0x17f)
            retryCount = 0;
            inQueue3 = this.incomingQueue;
            inQueue2 = this.incomingQueue;
            pc = 0x4408f5; break;
          case 0x4408f5:
            waitCount = 0;
            esi = new CBuffer256().initBuffer256();
            msgRef.set(esi);
            if (esi === 0) { pc = 0x440764; break; }
            if (stage === 0) {
              esi.buildMsg85(this.licenceId);
              msgRef.get().setPeerAddress(this.licenceServerAddress);
            } else if (stage === 1 || stage === 2) {
              esi.buildMsg80(this.licenceId, challengeRef.get(), response);
              msgRef.get().setPeerAddress(this.licenceServerAddress);
            }
            result = this.sendToServer(msgRef.get());
            if (msgRef.get() !== 0) {
              result = msgRef.get().destroy(1);
            }
            esi = 0;
            pc = 0x440984; break;
          case 0x440984:
            result = this.receiveDatagram(msgRef);
            if (result === 0) { pc = 0x440747; break; }
            if (esi !== 0) { pc = 0x440747; break; }
            inQueue4 = this.incomingQueue;
            pc = 0x4409ba; break;
          case 0x4409ba:
            result = msgRef.get().getMessageType();
            if (result === 0x86) { pc = 0x4409d3; break; }
            if (result === 0x15) { pc = 0x440a43; break; }
            pc = 0x440720; break;
          case 0x4409d3:
            result = msgRef.get().readMsg86(statusRef, challengeRef);
            if (result === 0) { pc = 0x440a2a; break; }
            if ((statusRef.get() & 0xffff) !== 0) { pc = 0x440a11; break; }
            esi = 1;
            stage = esi;
            result = modularExponentiate(challengeRef.get(), licenceWords, 0x78b9aa25);
            response = result;
            pc = 0x440a9f; break;
          case 0x440a11:
            msgRef.get().buildMsg102();
            do {
              result = this.lockQueues();
            } while (result === 0);
            pc = 0x44086f; break;
          case 0x440a2a:
            msgRef.get().buildMsg102();
            do {
              result = this.lockQueues();
            } while (result === 0);
            pc = 0x44086f; break;
          case 0x440a43:
            result = msgRef.get().readMsg15(statusRef, ref(this, 'field_0x164'), ref(this, 'field_0x168'));
            if (result !== 0) { pc = 0x440ba0; break; }
            pc = 0x440a5d; break;
          case 0x440a5d:
            msgRef.get().buildMsg102();
            pc = 0x440a65; break;
          case 0x440a65:
            do {
              result = this.lockQueues();
            } while (result === 0);
            pc = 0x44086f; break;
          case 0x440a76:
            r = inQueue4.insertItem(8, msgRef.get());
            result = r;
            if ((r & 0xffff) !== 1 && msgRef.get() !== 0) {
              result = msgRef.get().destroy(1);
            }
            result = this.unlockQueues();
            pc = 0x440a9f; break;
          case 0x440a9f:
            result = this.receiveDatagram(msgRef);
            if (result === 0) { pc = 0x440747; break; }
            if (esi !== 0) { pc = 0x440747; break; }
            pc = 0x4409ba; break;
          case 0x440abf:
            waitCount = (waitCount + 1) | 0;
            if (((waitCount % 10) | 0) !== 5) { pc = 0x440c27; break; }
            result = new CBuffer256();
            newMsg = result;
            newMsg = result.initBuffer256();
            msgRef.set(newMsg);
            if (newMsg === 0) { pc = 0x440c27; break; }
            newMsg.buildMsg100(1);
            result = this.lockQueues();
            if (result !== 0) { pc = 0x440bfe; break; }
            if (msgRef.get() !== 0) {
              result = msgRef.get().destroy(1);
            }
            pc = 0x440c27; break;
          case 0x440b30:
            r = inQueue2.insertItem(8, msgRef.get());
            result = r;
            if ((r & 0xffff) !== 1 && msgRef.get() !== 0) {
              result = msgRef.get().destroy(1);
            }
            result = this.unlockQueues();
            pc = 0x440b59; break;
          case 0x440b59:
            if ((retryCount | 0) >= 0xa) { pc = 0x4407d2; break; }
            pc = 0x4408f5; break;
          case 0x440b68:
            r = inQueue1.insertItem(8, msgRef.get());
            result = r;
            if ((r & 0xffff) !== 1 && msgRef.get() !== 0) {
              result = msgRef.get().destroy(1);
            }
            result = this.unlockQueues();
            pc = 0x440b91; break;
          case 0x440b91:
            if (addrItem === 0) { pc = 0x44083e; break; }
            pc = 0x4408bc; break;
          case 0x440ba0: {
            const status = i16(statusRef.get());
            if (status === 0) {
              if (msgRef.get() !== 0) {
                result = msgRef.get().destroy(1);
              }
              return result;
            }
            if (status === 2) {
              msgRef.get().buildMsg104();
              pc = 0x440a65; break;
            }
            if (status === 3) {
              stage = 2;
              waitCount = 0;
              retryCount = 0;
              if (msgRef.get() !== 0) {
                result = msgRef.get().destroy(1);
              }
              pc = 0x440a9f; break;
            }
            pc = 0x440a5d; break;
          }
          case 0x440bfe:
            r = inQueue3.insertItem(8, msgRef.get());
            result = r;
            if ((r & 0xffff) !== 1 && msgRef.get() !== 0) {
              result = msgRef.get().destroy(1);
            }
            result = this.unlockQueues();
            pc = 0x440c27; break;
          case 0x440c27:
            if ((waitCount | 0) >= 0x64) { pc = 0x440764; break; }
            if (esi !== 0) { pc = 0x440764; break; }
            pc = 0x440984; break;
        }
      }
    }

    // Original: sub_440c40 at 0x440c40
    // __thiscall (ecx = this, saved at [ebp-8] @0x440c48), plain ret. Walks list +0x140 and returns the address
    // (item + 8, the item's SOCKADDR_IN part) of the first CRefItem_48d6b0 whose +0x18 is nonzero, else 0.
    /** Returns the socket address of the first flagged peer in list +0x140, else 0. */
    findFirstActivePeerAddress(): any {
      const list = this.peerList;
      let item: any = list.navigate(4);
      if (item === 0) {
        return 0;
      }
      do {
        if (item.field_0x18 !== 0) {
          return fieldPtr(item, 0x8);
        }
        item = list.navigate(5);
      } while (item !== 0);
      return 0;
    }

    // Original: sub_440c90 at 0x440c90
    // __thiscall (ecx = this, @0x440c9c), plain ret. Start: WSAStartup(1.1), creates the UDP socket (+0x0), binds it
    // to local port htons(0x29fe), resolves the server address (+0x108 from +0x4 / port +0x104) and the secondary
    // address (+0x180 from sub_436c50(profile) / port 0x31dc, also appended to list +0x140 as a CRefItem_48d6b0),
    // makes the socket non-blocking (sub_433af0) and starts the receive thread sub_4403e0 (sub_46cc10).
    // Returns 0 on success (or when the socket already exists), 1..6 for the failure points.
    /** Starts Winsock, binds the UDP socket, resolves server addresses, starts receive thread. */
    start(): any {
      let edi: any = 0;
      // [ebp-0x2a4..ebp-0x115]: WSADATA (0x190 bytes). No W32_WSADATA layout exists (spec gap): raw buffer.
      const wsaData = new Uint8Array(0x190);
      let hostEnt: any = 0;                                    // [ebp-0x114]: HOSTENT* (gethostbyname result)
      const localAddr = zeroInit({}, 'SOCKADDR_IN');        // [ebp-0x110..ebp-0x101]: local SOCKADDR_IN
      const hostNameBuf = new Uint8Array(0x100);              // [ebp-0x100..ebp-0x1]: host name buffer
      if ((this.socket | 0) !== -1) {
        return 0;
      }
      let result: any = Ordinal_WSOCK32_115(0x101, wsaData);
      if (result !== 0) {
        return 1;
      }
      // wVersion low byte
      // wVersion high byte
      if (wsaData[0] !== 1 || ((rd16u(wsaData, 0) >> 8) & 0xff) !== 1) {
        Ordinal_WSOCK32_116();
        return 2;
      }
      result = Ordinal_WSOCK32_23(2, 2, edi);
      this.socket = result | 0;
      if ((result | 0) === -1) {
        Ordinal_WSOCK32_116();
        return 3;
      }
      localAddr.field_0x0 = 2;
      result = Ordinal_WSOCK32_57(hostNameBuf, 0xff);
      let fail3: any = false;
      if ((result | 0) === -1) {
        fail3 = true;
      } else {
        result = Ordinal_WSOCK32_52(hostNameBuf);
        hostEnt = result;
        if (result === 0) fail3 = true;
      }
      if (fail3) {
        Ordinal_WSOCK32_3(this.socket);
        Ordinal_WSOCK32_116();
        return 3;
      }
      localAddr.field_0x4 = edi >>> 0;
      // UNVERIFIED: sin_zero [ebp-0x108..ebp-0x101] is never written (stack garbage); it stays 0 from zeroInit.
      let esi: any = 0x29fe;
      do {
        localAddr.field_0x2 = Ordinal_WSOCK32_9(esi) & 0xffff;
        result = Ordinal_WSOCK32_2(this.socket, localAddr, 0x10);
        if (result === 0) {
          edi = 1;
        }
        esi = (esi & 0xffff0000) | ((esi + 1) & 0xffff);
        if ((edi & 0xffff) !== 0) break;
      } while ((esi & 0xffff) < 0x29ff);
      let pc: any;
      if ((edi & 0xffff) === 0) {
        pc = 0x440fa8;
      } else {
        pc = 0x440d80;
      }
      for (;;) {
        switch (pc) {
          case 0x440d80: {
            let firstChar: any = this.serverHostName[0];
            if (firstChar < 0x30 || firstChar > 0x39) {
              result = Ordinal_WSOCK32_52(this.serverHostName);
              hostEnt = result;
              if (result === 0) { pc = 0x440e37; break; }
            }
            this.serverAddress.field_0x0 = 2;
            firstChar = this.serverHostName[0];
            if (firstChar < 0x30 || firstChar > 0x39) {
              // (h_addr_list[0]); lea eax, [ebx+0x10c]; push eax; call 0x469380 (memmove); add esp, 0xc
              // The h_length host bytes are deserialized into sin_addr (and on into sin_zero when h_length > 4) by the
              // sub_469380 struct<->bytes rule.
              memmove(fieldPtr(this.serverAddress, 0x4), hostEnt.field_0xc[0], i16(hostEnt.field_0xa));
            } else {
              this.serverAddress.field_0x4 = Ordinal_WSOCK32_10(this.serverHostName) >>> 0;
            }
            this.serverAddress.field_0x2 = Ordinal_WSOCK32_9(this.serverPort) & 0xffff;
            edi = G.data_477994.getConfig().getLocalAddress();
            if (cbyte(edi, 0) === 0) { pc = 0x440eec; break; }
            let ch: any = csbyte(edi, 0);
            if (ch < 0x30 || ch > 0x39) {
              result = Ordinal_WSOCK32_52(edi);
              hostEnt = result;
              if (result === 0) { pc = 0x440e37; break; }
            }
            pc = 0x440e55; break;
          }
          case 0x440e37:
            Ordinal_WSOCK32_3(this.socket);
            Ordinal_WSOCK32_116();
            this.socket = -1;
            return 4;
          case 0x440e55: {
            this.secondaryServerAddress.field_0x0 = 2;
            const ch = csbyte(edi, 0);
            if (ch < 0x30 || ch > 0x39) {
              // Struct-field destination / host byte buffer source: §12b struct<->bytes rule (see 0x440dd3).
              memmove(fieldPtr(this.secondaryServerAddress, 0x4), hostEnt.field_0xc[0], i16(hostEnt.field_0xa));
            } else {
              this.secondaryServerAddress.field_0x4 = Ordinal_WSOCK32_10(edi) >>> 0;
            }
            this.secondaryServerAddress.field_0x2 = Ordinal_WSOCK32_9(0x31dc) & 0xffff;
            esi = new CRefItem_48d6b0().initRefItem48d6b0();
            if (esi === 0) { pc = 0x440eec; break; }
            // (sub_43e5a1 reads edi on some path; _abi.json: not a parameter, uninitialised-path read)
            result = esi.resolveAddress(edi, 0x31dc);
            if (result !== 0) {
              result = this.peerList.insertItem(4, esi);
              if ((result & 0xffff) === 1) { pc = 0x440eec; break; }
            }
            if (esi !== 0) {
              esi.destroy(1);
            }
            pc = 0x440eec; break;
          }
          case 0x440eec:
            result = setSocketNonBlocking(this.socket);
            if ((result | 0) === -1) {
              Ordinal_WSOCK32_3(this.socket);
              Ordinal_WSOCK32_116();
              this.socket = -1;
              return 5;
            }
            // thread proc VA
            result = crtBeginThread(0x4403e0, 0, this);
            this.receiveThread = result;
            if ((result | 0) === -1) { pc = 0x440fa8; break; }
            return 0;
          case 0x440fa8:
            Ordinal_WSOCK32_3(this.socket);
            Ordinal_WSOCK32_116();
            this.socket = -1;
            return 6;
        }
      }
    }

    // Original: sub_440fe0 at 0x440fe0
    // __thiscall (ecx = this, @0x440fe5), 1 stack slot (ret 4): s0 = CBuffer256** out-param (ref).
    // Pops the first message of the incoming queue +0x12c under the mutex. Returns 1 if one was taken, else 0
    // (*s0 is written only when the mutex was acquired).
    /** Pops the first incoming queued message under the mutex; returns 1 if one was taken. */
    popIncomingMessage(outMessage: any): any {
      let result: any = this.lockQueues();
      if (result === 0) {
        return 0;
      }
      const queue = this.incomingQueue;
      result = queue.navigate(4);
      outMessage.set(result);
      if (result === 0) {
        this.unlockQueues();
        return 0;
      }
      queue.removeCurrent();
      this.unlockQueues();
      return 1;
    }

    // Original: sub_441290 at 0x441290
    // __thiscall (ecx = this), plain ret. Unlock: ReleaseMutex(+0x118); returns its result.
    /** Releases the queue mutex +0x118. */
    unlockQueues(): any {
      return ReleaseMutex(this.queueMutex);
    }

    // Original: sub_4412b0 at 0x4412b0
    // __thiscall (ecx = this), plain ret. Lock: WaitForSingleObject(+0x118, 0x9c4); returns 1 when the wait returned
    // WAIT_OBJECT_0 (0), else 0 (also when the mutex handle is 0).
    /** Waits up to 2500 ms for the queue mutex; returns 1 when acquired. */
    lockQueues(): any {
      const mutex = this.queueMutex;
      if (mutex !== 0) {
        if (WaitForSingleObject(mutex, 0x9c4) === 0) {
          return 1;
        }
      }
      return 0;
    }

    // Original: sub_4412e3 at 0x4412e3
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
      let discoveryDone: any = 0;
      let pollCount: any = 0;
      let phase1Ticks: any = 0;
      let expectedAddrs: any = 0;
      let resendCounter: any = 0x33;
      let hostRetry: any = 0;
      let lastKeepAlive: any = 0xfffe2b40 | 0;
      const msgRef = localRef(0);                         // [ebp-0x6c]: current CBuffer256 (out-param of sub_441040)
      // [ebp-0x50] / [ebp-0x4c]: int32 out-params of sub_43ffa0 (read only when it returned nonzero).
      const peerCountRef = localRef(0);
      const serverCountRef = localRef(0);
      let result: any;
      let esi: any;
      let edi: any;
      let r: any;
      const tick = readTickCount();
      let cnt: any = G.data_477994.getConfig().getServerAddressCount();
      let hostIdx: any = irem32(tick, cnt, 0x441329);
      this.isRunning = 1;
      // always taken: eax = 1
      let pc: any = 0x44156b;
      for (;;) {
        switch (pc) {
          // ---------------------------------------------------------------- phase 2 entry
          case 0x441341:
            if (i16(this.serverAddressList.getCount()) < 1) { pc = 0x441679; break; }
            this.runLicenceHandshake();
            esi = new CBuffer256();
            result = esi;
            result = esi.initBuffer256();
            esi = result;
            msgRef.set(esi);
            if (esi === 0) { pc = 0x4413c1; break; }
            do {
              result = this.lockQueues();
            } while (result === 0);
            msgRef.get().buildMsg100(3);
            result = this.incomingQueue.insertItem(8, msgRef.get());
            if ((result & 0xffff) !== 1 && msgRef.get() !== 0) {
              result = msgRef.get().destroy(1);
            }
            result = this.unlockQueues();
            pc = 0x4413c1; break;
          case 0x4413c1:
            pollCount = 0;
            if (this.isRunning === 0) { pc = 0x441564; break; }
            //                     (field aliases; the port accesses the fields directly)
            pc = 0x441417; break;
          case 0x441417:
            if (this.lockQueues() === 0) { pc = 0x4414ba; break; }
            msgRef.set(this.outgoingQueue.navigate(4));
            if (msgRef.get() === 0) { pc = 0x4414a0; break; }
            pc = 0x441443; break;
          case 0x441443:
            // +0x182: X1, ntohs reads the low 16 bits = sin_port of +0x180
            if ((Ordinal_WSOCK32_15(this.secondaryServerAddress.field_0x2) & 0xffff) === 0) { pc = 0x441a7b; break; }
            r = this.sendToSecondaryServer(msgRef.get(), 0);
            if (r !== 0) { pc = 0x441a8f; break; }
            pc = 0x441467; break;
          case 0x441467:
            // the add esp, 8 follows at 0x441497
            appendErrorLog(0x48d67e, msgRef.get().getMessageType());
            this.outgoingQueue.removeCurrent();
            if (msgRef.get() !== 0) {
              msgRef.get().destroy(1);
            }
            msgRef.set(0);
            pc = 0x44149a; break;
          case 0x44149a:
            if (msgRef.get() !== 0) { pc = 0x441443; break; }
            pc = 0x4414a0; break;
          case 0x4414a0:
            r = this.receiveDatagram(msgRef);
            if (r !== 0) { pc = 0x4416e3; break; }
            pc = 0x4414b3; break;
          case 0x4414b3:
            this.unlockQueues();
            pc = 0x4414ba; break;
          case 0x4414ba: {
            Sleep(0x64);
            const t = readTickCount();
            if ((t | 0) <= ((lastKeepAlive + 0x1d4c0) | 0)) { pc = 0x441552; break; }
            esi = this.peerList.navigate(4);
            if (esi !== 0) { pc = 0x44176a; break; }
            pc = 0x4414e8; break;
          }
          case 0x4414e8:
            lastKeepAlive = readTickCount() | 0;
            esi = new CBuffer256().initBuffer256();
            msgRef.set(esi);
            if (esi === 0) { pc = 0x441552; break; }
            esi.buildMsg64();
            // +0x182, X1: low 16 bits = sin_port
            if ((Ordinal_WSOCK32_15(this.secondaryServerAddress.field_0x2) & 0xffff) !== 0) {
              this.sendToSecondaryServer(msgRef.get(), 0);
            } else {
              this.sendToPeers(msgRef.get(), 0);
            }
            if (msgRef.get() !== 0) {
              msgRef.get().destroy(1);
            }
            pc = 0x441552; break;
          case 0x441552:
            if (pollCount > 5) { pc = 0x441786; break; }
            pollCount = (pollCount + 1) | 0;
            pc = 0x4417ee; break;
          case 0x441564:
            return result;
          // ---------------------------------------------------------------- phase 1
          case 0x44156b:
            //                     (field aliases; the port accesses the fields directly; esi stays &+0x12c in phase 1)
            pc = 0x4415a0; break;
          case 0x4415a0:
            if (this.lockQueues() === 0) { pc = 0x441646; break; }
            if (resendCounter > 0x28) { pc = 0x4417ff; break; }
            resendCounter = (resendCounter + 1) | 0;
            pc = 0x4415bc; break;
          case 0x4415bc:
            r = this.receiveDatagram(msgRef);
            if (r !== 0) { pc = 0x44193d; break; }
            if (pollCount > 5 && phase1Ticks < 0x5dc) { pc = 0x4419c1; break; }
            pollCount = (pollCount + 1) | 0;
            pc = 0x4415e5; break;
          case 0x4415e5: {
            this.unlockQueues();
            if (expectedAddrs <= 0) { pc = 0x441646; break; }
            const a = i16(this.peerList.getCount());
            const b = i16(this.serverAddressList.getCount());
            if (((a + b) | 0) >= expectedAddrs) { pc = 0x44163f; break; }
            if (phase1Ticks <= 0x96) { pc = 0x441646; break; }
            if (i16(this.peerList.getCount()) <= 0) { pc = 0x441646; break; }
            if (i16(this.serverAddressList.getCount()) <= 0) { pc = 0x441646; break; }
            pc = 0x44163f; break;
          }
          case 0x44163f:
            discoveryDone = 1;
            pc = 0x441646; break;
          case 0x441646:
            Sleep(0x64);
            phase1Ticks = (phase1Ticks + 1) | 0;
            if (this.isRunning === 0) { pc = 0x441341; break; }
            if (discoveryDone !== 0) { pc = 0x441341; break; }
            if (ult(phase1Ticks, 0x5dc)) { pc = 0x4415a0; break; }
            pc = 0x441341; break;
          // ---------------------------------------------------------------- phase 2: no +0x150 entries
          case 0x441679:
            result = this.lockQueues();
            if (result === 0) { pc = 0x441564; break; }
            esi = new CBuffer256().initBuffer256();
            msgRef.set(esi);
            if (esi !== 0) {
              esi.buildMsg101();
              result = this.incomingQueue.insertItem(8, msgRef.get());
              if ((result & 0xffff) !== 1 && msgRef.get() !== 0) {
                msgRef.get().destroy(1);
              }
            }
            result = this.unlockQueues();
            pc = 0x441564; break;
          // ---------------------------------------------------------------- phase 2: received messages
          case 0x4416e3:
            pc = 0x441701; break;
          case 0x441701:
            if (msgRef.get().getMessageType() === 0x16) { pc = 0x441a27; break; }
            if (msgRef.get().getMessageType() !== 0x15) { pc = 0x44173c; break; }
            this.challengeWord = -1;
            if (msgRef.get() !== 0) {
              msgRef.get().destroy(1);
            }
            pc = 0x441a63; break;
          case 0x44173c:
            result = this.incomingQueue.insertItem(8, msgRef.get());
            if ((result & 0xffff) === 1) { pc = 0x441a63; break; }
            if (msgRef.get() === 0) { pc = 0x441a63; break; }
            msgRef.get().destroy(1);
            pc = 0x441a63; break;
          case 0x44176a:
            do {
              esi.field_0x18 = 0;
              esi = this.peerList.navigate(5);
            } while (esi !== 0);
            pc = 0x4414e8; break;
          case 0x441786:
            pollCount = 0;
            if (i16(this.challengeWord) <= -1) { pc = 0x4417ee; break; }
            esi = new CBuffer256().initBuffer256();
            msgRef.set(esi);
            if (esi === 0) { pc = 0x4417ee; break; }
            // +0x190, X1: dword push of the int16 field, callee uses 16 bits
            esi.buildMsg17(this.challengeWord, this.licenceId);
            msgRef.get().setPeerAddress(this.licenceServerAddress);
            this.sendToServer(msgRef.get());
            if (msgRef.get() !== 0) {
              msgRef.get().destroy(1);
            }
            pc = 0x4417ee; break;
          case 0x4417ee:
            result = fieldPtr(this, 0x13c);                   // returned as the stale eax
            if (this.isRunning === 0) { pc = 0x441564; break; }
            pc = 0x441417; break;
          // ---------------------------------------------------------------- phase 1: server request / host cycling
          case 0x4417ff:
            hostRetry = (hostRetry + 1) | 0;
            if (expectedAddrs >= 1) { pc = 0x44189d; break; }
            if (hostRetry <= 3) { pc = 0x44189d; break; }
            hostRetry = 0;
            edi = hostIdx;
            {
              const t = (hostIdx + 1) | 0;
              cnt = G.data_477994.getConfig().getServerAddressCount();
              hostIdx = irem32(t, cnt, 0x44183b);
            }
            // UNVERIFIED: original can overflow serverHostName (+0x4) (char[0x100]) here.
            strcpy(this.serverHostName, G.data_477994.getConfig().getServerAddress(edi));
            if (this.serverHostName[0] < 0x30 || this.serverHostName[0] > 0x39) {
              edi = Ordinal_WSOCK32_52(this.serverHostName);
              if (edi !== 0) {
                // Struct-field destination / host byte buffer source: §12b struct<->bytes rule (see sub_440c90 @0x440dd3).
                memmove(fieldPtr(this.serverAddress, 0x4), edi.field_0xc[0], i16(edi.field_0xa));
              }
            } else {
              this.serverAddress.field_0x4 = Ordinal_WSOCK32_10(this.serverHostName) >>> 0;
            }
            pc = 0x44189d; break;
          case 0x44189d:
            edi = new CBuffer256().initBuffer256();
            msgRef.set(edi);
            if (edi !== 0) {
              resendCounter = 0;
              edi.buildMsg28();
              this.sendToServer(msgRef.get());
              if (msgRef.get() !== 0) {
                msgRef.get().destroy(1);
              }
            }
            if (!ult(phase1Ticks, 0x5dc)) { pc = 0x4415bc; break; }
            edi = new CBuffer256().initBuffer256();
            msgRef.set(edi);
            if (edi === 0) { pc = 0x4415bc; break; }
            edi.buildMsg100(0);
            result = this.incomingQueue.insertItem(8, msgRef.get());
            if ((result & 0xffff) === 1) { pc = 0x4415bc; break; }
            pc = 0x4419a9; break;
          case 0x44193d: {
            // cmp eax, 0x29/0x2a/0x2b
            const t = msgRef.get().getMessageType();
            if (t === 0x29) {
              r = msgRef.get().readMsg29(peerCountRef, serverCountRef);
              if (r === 0) { pc = 0x4419a9; break; }
              expectedAddrs = (peerCountRef.get() + serverCountRef.get()) | 0;
              pc = 0x4419a9; break;
            }
            if (t === 0x2a) {
              this.addPeerAddressFromMessage(msgRef.get());
              pc = 0x4415bc; break;
            }
            if (t === 0x2b) {
              this.addServerAddressFromMessage(msgRef.get());
              pc = 0x4415bc; break;
            }
            result = this.incomingQueue.insertItem(8, msgRef.get());
            if ((result & 0xffff) === 1) { pc = 0x4415bc; break; }
            pc = 0x4419a9; break;
          }
          case 0x4419a9:
            if (msgRef.get() === 0) { pc = 0x4415bc; break; }
            msgRef.get().destroy(1);
            pc = 0x4415bc; break;
          case 0x4419c1:
            edi = new CBuffer256().initBuffer256();
            msgRef.set(edi);
            if (edi === 0) { pc = 0x4415e5; break; }
            pollCount = 0;
            edi.buildMsg100(0);
            result = this.incomingQueue.insertItem(8, msgRef.get());
            if ((result & 0xffff) === 1) { pc = 0x4415e5; break; }
            if (msgRef.get() === 0) { pc = 0x4415e5; break; }
            msgRef.get().destroy(1);
            pc = 0x4415e5; break;
          // ---------------------------------------------------------------- phase 2: message 0x16
          case 0x441a27:
            // writes a word through it
            msgRef.get().readMsg16Word(ref(this, 'field_0x190'));
            // push dword [esi] (+0x190, X1: dword
            //                     push of the int16 field, callee uses 16 bits); mov ecx, [ebp-0x6c]; call sub_43ed00
            msgRef.get().buildMsg17(this.challengeWord, this.licenceId);
            msgRef.get().setPeerAddress(this.licenceServerAddress);
            this.sendToServer(msgRef.get());
            if (msgRef.get() !== 0) {
              msgRef.get().destroy(1);
            }
            pc = 0x441a63; break;
          case 0x441a63:
            r = this.receiveDatagram(msgRef);
            if (r !== 0) { pc = 0x441701; break; }
            pc = 0x4414b3; break;
          // ---------------------------------------------------------------- phase 2: outgoing queue, no broadcast port
          case 0x441a7b:
            r = this.sendToPeers(msgRef.get(), 0);
            if (r === 0) { pc = 0x441467; break; }
            pc = 0x441a8f; break;
          case 0x441a8f:
            this.outgoingQueue.removeCurrent();
            if (msgRef.get() !== 0) {
              msgRef.get().destroy(1);
            }
            msgRef.set(this.outgoingQueue.navigate(4));
            pc = 0x44149a; break;
        }
      }
    }

    // Original: sub_441ab6 at 0x441ab6
    // __thiscall (ecx = this, @0x441abf), 2 stack slots (ret 8): s0 = CBuffer256 message, s1 = "send to first peer only"
    // flag (read at 0x441c1b). Sends the message with sendto on socket +0x0 to an address chosen by the message type
    // (sub_41f040): types 1/2/3/0x3c..0x40 and 0x78..0x7e go to the address stored in the message (+0x10c) when its port
    // is nonzero (both groups: port 0 → nothing sent, return 1), type 0x66 to +0x170 (last sender), anything else to every
    // peer in list +0x140 (only the first one when s1 != 0). Returns 1 when every sendto sent the whole message (or
    // nothing was sent), else 0.
    /** Sends a message to its stored address, last sender, or every (or first) peer by type. */
    sendToPeers(message: any, firstPeerOnly: any): any {
      const peerAddr = zeroInit({}, 'SOCKADDR_IN');         // [ebp-0x18..ebp-0x9]: SOCKADDR_IN local
      let list: any = 0;                                      // [ebp-0x4]: &this->peerList (+0x140)
      let cursor: any = 0;                                      // [ebp-0x8]: copy of [ebp-0x4]
      let peer: any = 0;
      let result: any = message.getMessageType();
      let pc: any;
      // cmp eax, 1 / 2 / 3 / 0x3c / 0x3d / 0x3e / 0x3f / 0x40
      if (result === 0x1 || result === 0x2 || result === 0x3 || result === 0x3c || result === 0x3d || result === 0x3e ||
          result === 0x3f || result === 0x40) {
        pc = 0x441b20;
      } else if (result === 0x66) {
        pc = 0x441b46;
      // cmp eax, 0x78 / 0x79 / 0x7a / 0x7b / 0x7c / 0x7d / 0x7e
      } else if (result === 0x78 || result === 0x79 || result === 0x7a || result === 0x7b || result === 0x7c || result === 0x7d ||
                 result === 0x7e) {
        pc = 0x441b7a;
      } else {
        pc = 0x441bc4;
      }
      for (;;) {
        switch (pc) {
          case 0x441b20: {
            // copy msg +0x10c → local
            copyPacketPeerAddress(message, peerAddr);
            // call sub_472c98 (ntohs). The dword push covers sin_port and the
            // low half of sin_addr; ntohs reads only the low 16 bits (sin_port).
            result = Ordinal_WSOCK32_15(peerAddr.field_0x2);
            if ((result & 0xffff) !== 0) { pc = 0x441b92; break; }
            pc = 0x441b38;
            break;
          }
          case 0x441b38:
            return 1;
          case 0x441b46: {
            // tolen, to, flags of sendto
            const len = message.getPayloadLength();
            // call sub_4421f0 (ecx still = ebx: sub_4421d0 does not change ecx). The length pushed at 0x441b58 is
            // a leftover slot consumed by sendto (sub_4421f0 has no stack params, §7a stack sharing).
            const buf = message.getPayloadBytes();
            // call sub_472c44 (sendto(s, buf, len, 0, &this->licenceServerAddress (+0x170), 0x10))
            result = Ordinal_WSOCK32_20(this.socket, buf, len, 0, this.licenceServerAddress, 0x10);
            const ecx2 = message.getPayloadLength();
            if ((result | 0) === (ecx2 | 0)) { pc = 0x441b38; break; }
            pc = 0x441c10;
            break;
          }
          case 0x441b7a: {
            copyPacketPeerAddress(message, peerAddr);
            // ntohs; low 16 bits = sin_port, decision X1
            result = Ordinal_WSOCK32_15(peerAddr.field_0x2);
            if ((result & 0xffff) === 0) { pc = 0x441b38; break; }
            pc = 0x441b92;
            break;
          }
          case 0x441b92: {
            // tolen, to, flags of sendto
            const len = message.getPayloadLength();
            const buf = message.getPayloadBytes();
            // sendto(s, buf, len, 0, &local sockaddr, 0x10)
            result = Ordinal_WSOCK32_20(this.socket, buf, len, 0, peerAddr, 0x10);
            const ecx2 = message.getPayloadLength();
            if ((result | 0) === (ecx2 | 0)) { pc = 0x441b38; break; }
            pc = 0x441c10;
            break;
          }
          case 0x441bc4:
            list = this.peerList;
            peer = list.navigate(4);
            if (peer === 0) { pc = 0x441b38; break; }
            cursor = list;
            pc = 0x441be4;
            break;
          case 0x441be4: {
            // tolen, to = peer item's address, flags
            const len = message.getPayloadLength();
            const buf = message.getPayloadBytes();
            // sendto(s, buf, len, 0, item + 8, 0x10)
            result = Ordinal_WSOCK32_20(this.socket, buf, len, 0, fieldPtr(peer, 0x8), 0x10);
            const ecx2 = message.getPayloadLength();
            if ((result | 0) === (ecx2 | 0)) { pc = 0x441c1b; break; }
            pc = 0x441c10;
            break;
          }
          case 0x441c10:
            return 0;
          case 0x441c1b:
            if (firstPeerOnly !== 0) { pc = 0x441b38; break; }
            peer = cursor.navigate(5);
            if (peer === 0) { pc = 0x441b38; break; }
            pc = 0x441be4;
            break;
        }
      }
    }

    // Original: sub_441c40 at 0x441c40
    // __thiscall (ecx = this, @0x441c48), 2 stack slots (ret 8): s0 = CBuffer256 message, s1 = never read (the only
    // caller in this file pushes 0 @0x441f37). Sends the message with sendto on socket +0x0, chosen by type (sub_41f040):
    // type 3 → +0x180 if its port is nonzero; 0x3c..0x40 → a copy of +0x180 with port htons(0x31df); 0x66 → +0x170;
    // anything else → +0x180 if its port is nonzero. Returns 1 when the whole message was sent (or nothing was sent), else 0.
    /** Sends a message to the secondary server address +0x180 (or last sender) by type. */
    sendToSecondaryServer(message: any, unused1: any): any {
      const addr = zeroInit({}, 'SOCKADDR_IN');         // [ebp-0x10..ebp-0x1]: SOCKADDR_IN local
      let result: any = message.getMessageType();
      let pc: any;
      if (result === 0x3) {
        pc = 0x441c7c;
      // cmp eax, 0x3c / 0x3d / 0x3e / 0x3f / 0x40
      } else if (result === 0x3c || result === 0x3d || result === 0x3e || result === 0x3f || result === 0x40) {
        pc = 0x441c9d;
      } else if (result === 0x66) {
        pc = 0x441cee;
      } else {
        pc = 0x441d23;
      }
      for (;;) {
        switch (pc) {
          case 0x441c7c:
            // call sub_472c98 (ntohs). The dword push covers sin_port of +0x180
            // and the low half of sin_addr; ntohs reads only the low 16 bits (decision X1; _layouts.json 0x182:i32-arg16).
            result = Ordinal_WSOCK32_15(this.secondaryServerAddress.field_0x2);
            if ((result & 0xffff) !== 0) { pc = 0x441d37; break; }
            pc = 0x441c90;
            break;
          case 0x441c90:
            return 1;
          case 0x441c9d: {
            // call sub_469380 (memmove(local, &this->secondaryServerAddress (+0x180), 0x10))
            memmove(addr, this.secondaryServerAddress, 0x10);
            addr.field_0x2 = Ordinal_WSOCK32_9(0x31df) & 0xffff;
            // memmove's three arguments; htons is stdcall
            // tolen, to, flags of sendto
            const len = message.getPayloadLength();
            // call sub_4421f0 (ecx still = ebx). The length pushed at 0x441ccf is a leftover slot consumed by
            // sendto (§7a stack sharing).
            const buf = message.getPayloadBytes();
            // sendto(s, buf, len, 0, &local, 0x10)
            result = Ordinal_WSOCK32_20(this.socket, buf, len, 0, addr, 0x10);
            const ecx2 = message.getPayloadLength();
            if ((result | 0) === (ecx2 | 0)) { pc = 0x441c90; break; }
            pc = 0x441d6a;
            break;
          }
          case 0x441cee: {
            // tolen, to, flags of sendto
            const len = message.getPayloadLength();
            const buf = message.getPayloadBytes();
            // call sub_472c44 (sendto(s, buf, len, 0, &this->licenceServerAddress (+0x170), 0x10))
            result = Ordinal_WSOCK32_20(this.socket, buf, len, 0, this.licenceServerAddress, 0x10);
            const ecx2 = message.getPayloadLength();
            if ((result | 0) === (ecx2 | 0)) { pc = 0x441c90; break; }
            pc = 0x441d6a;
            break;
          }
          case 0x441d23:
            // ntohs; low 16 bits = sin_port, decision X1
            result = Ordinal_WSOCK32_15(this.secondaryServerAddress.field_0x2);
            if ((result & 0xffff) === 0) { pc = 0x441c90; break; }
            pc = 0x441d37;
            break;
          case 0x441d37: {
            // tolen, to, flags of sendto
            const len = message.getPayloadLength();
            const buf = message.getPayloadBytes();
            // call sub_472c44 (sendto(s, buf, len, 0, &this->secondaryServerAddress (+0x180), 0x10))
            result = Ordinal_WSOCK32_20(this.socket, buf, len, 0, this.secondaryServerAddress, 0x10);
            const ecx2 = message.getPayloadLength();
            if ((result | 0) === (ecx2 | 0)) { pc = 0x441c90; break; }
            pc = 0x441d6a;
            break;
          }
          case 0x441d6a:
            return 0;
        }
      }
    }

    // Original: sub_441d74 at 0x441d74
    // __thiscall (ecx = this, @0x441d7c), 1 stack slot (ret 4): s0 = CBuffer256 message. Message types 0x14..0x19 and
    // 0x80..0x86 (signed compares on sub_41f040's result) are sent to the address stored in the message (+0x10c); every
    // other type is sent to the server address +0x108. Returns 1 when sendto sent the whole message, else 0.
    /** Sends a message to the server address +0x108 or the message's stored address by type. */
    sendToServer(message: any): any {
      const addr = zeroInit({}, 'SOCKADDR_IN');         // [ebp-0x10..ebp-0x1]: SOCKADDR_IN local
      let result: any;
      let pc: any;
      result = message.getMessageType();
      if ((result | 0) < 0x14) {
        pc = 0x441d99;
      } else {
        result = message.getMessageType();
        pc = ((result | 0) <= 0x19) ? 0x441db5 : 0x441d99;
      }
      if (pc === 0x441d99) {
        result = message.getMessageType();
        if ((result | 0) < 0x80) {
          pc = 0x441df9;
        } else {
          result = message.getMessageType();
          pc = ((result | 0) > 0x86) ? 0x441df9 : 0x441db5;
        }
      }
      if (pc === 0x441db5) {
        // copy msg +0x10c → local
        copyPacketPeerAddress(message, addr);
        // tolen, to, flags of sendto
        const len = message.getPayloadLength();
        // call sub_4421f0 (ecx still = ebx). The length pushed at 0x441dcf is a leftover slot consumed by
        // sendto (§7a stack sharing).
        const buf = message.getPayloadBytes();
        // sendto(s, buf, len, 0, &local, 0x10)
        result = Ordinal_WSOCK32_20(this.socket, buf, len, 0, addr, 0x10);
        const ecx2 = message.getPayloadLength();
        if ((result | 0) !== (ecx2 | 0)) {
          return 0;
        }
        return 1;
      }
      // tolen, to, flags of sendto
      const len = message.getPayloadLength();
      const buf = message.getPayloadBytes();
      // call sub_472c44 (sendto(s, buf, len, 0, &this->serverAddress (+0x108), 0x10))
      result = Ordinal_WSOCK32_20(this.socket, buf, len, 0, this.serverAddress, 0x10);
      const ecx2 = message.getPayloadLength();
      if ((result | 0) === (ecx2 | 0)) {
        return 1;
      }
      return 0;
    }

    // Original: sub_441e32 at 0x441e32
    // Stop. __thiscall (ecx = this, @0x441e3b), plain ret. If the receive thread is running (+0x13c): optionally posts a
    // CBuffer256 to the sub_426a50 object (when sub_41ee70 says so), clears +0x13c, waits up to 5000 ms for the thread
    // (+0x160) and logs "CCListCommunication::Stop wait failed" on WAIT_FAILED. Then, if +0x168 > -1, runs up to 6 rounds:
    // flush one queued message from +0x11c, send a fresh CBuffer256 (sub_43ebb0(+0x16c, +0x168)) via sub_441d74, and poll
    // sub_441040 up to 5 times (Sleep 100) for a type 0x19 reply. Returns the last eax (tracked; the 3 callers ignore it).
    /** Stops the receive thread and sends logout messages awaiting a type 0x19 reply. */
    stop(): any {
      let attempt: any = 0;
      let done: any = 0;
      const msgRef = localRef(0);                         // [ebp-0x24]: current CBuffer256 (out-param of sub_441040 @0x442029)
      let waiting: any = 0;                                      // [ebp-0x4]
      let esi: any = 0;
      let result: any = G.data_477994.getPacketQueue();
      const packetQueue = result;
      if (this.isRunning === 0) {
        return result;
      }
      result = result.isConnected();
      if (result !== 0) {
        esi = new CBuffer256();
        result = esi;
        result = esi.initBuffer256();
        esi = result;
        msgRef.set(esi);
        if (esi !== 0) {
          esi.buildMsg79(0);
          // sub_43efd4 returns "none": eax is not tracked across it; it is overwritten below.
          result = packetQueue.enqueuePacket(msgRef.get());
          result = packetQueue.updateQueue();
        }
      }
      this.isRunning = 0;
      result = WaitForSingleObject(this.receiveThread, 0x1388);
      if ((result | 0) === -1) {
        result = GetLastError();
        // "CCListCommunication::Stop wait failed"
        result = appendErrorLog(0x48d68a, result);
      }
      if ((this.sessionId | 0) <= -1) {
        return result;
      }
      // are dereferenced at each use below (reads of the live fields).
      const outQueue = this.outgoingQueue;
      const licenceAddr = this.licenceServerAddress;
      do {
        result = outQueue.navigate(4);
        msgRef.set(result);
        if (result !== 0) {
          // call sub_472c98 (ntohs). The dword at +0x182 covers
          // sin_port of +0x180 and the low half of sin_addr; ntohs reads only the low 16 bits.
          result = Ordinal_WSOCK32_15(this.secondaryServerAddress.field_0x2);
          if ((result & 0xffff) !== 0) {
            result = this.sendToSecondaryServer(msgRef.get(), 0);
          } else {
            result = msgRef.get().getMessageType();
            if (result === 0 || result === 0x2 || result === 0x3) {
              result = this.sendToPeers(msgRef.get(), 1);
            } else {
              result = this.sendToPeers(msgRef.get(), 0);
            }
          }
          if (result !== 0) {
            result = outQueue.removeCurrent();
            if (msgRef.get() !== 0) {
              result = msgRef.get().destroy(1);
            }
          }
        }
        if (done === 0) {
          esi = new CBuffer256();
          result = esi;
          result = esi.initBuffer256();
          esi = result;
          msgRef.set(esi);
          if (esi !== 0) {
            // (+0x16c); mov ecx, esi; call sub_43ebb0 → s0 = +0x16c, s1 = +0x168
            esi.buildMsg18(this.licenceId, this.sessionId);
            // sub_43ebb0 returns "none": eax is not tracked across it; it is overwritten below.
            result = msgRef.get().setPeerAddress(licenceAddr);
            result = this.sendToServer(msgRef.get());
            if (msgRef.get() !== 0) {
              result = msgRef.get().destroy(1);
            }
          } else {
            done = 1;
          }
        }
        result = packetQueue.updateQueue();
        esi = 0;
        if (done === 0) {
          for (;;) {
            // mov [ebp-0x4], ecx → [ebp-0x4] = (ebx == 0) ? 1 : 0
            waiting = (done === 0) ? 1 : 0;
            if (waiting !== 0) {                            // ZF of neg: taken when ebx != 0
              result = this.receiveDatagram(msgRef);
              if (result !== 0) {
                result = msgRef.get().getMessageType();
                if (result === 0x19) {
                  done = 1;
                  if (msgRef.get() !== 0) {
                    result = msgRef.get().destroy(done);
                  }
                  continue;
                }
                result = msgRef.get().getMessageType();
                if (result === 0x79) {
                  result = packetQueue.handleServerReply(msgRef.get());
                  continue;
                }
                if (msgRef.get() !== 0) {
                  result = msgRef.get().destroy(1);
                }
                continue;
              }
            }
            // UNVERIFIED: Sleep returns VOID; eax after the call is whatever the API left. The previous eax is kept here
            // (no caller reads sub_441e32's result, _abi.json "0 used").
            Sleep(0x64);
            esi = (esi + 1) | 0;
            if (uge(esi, 5)) break;
            if (waiting === 0) break;
          }
        }
        attempt = (attempt + 1) | 0;
      } while (ult(attempt, 6));
      return result;
    }

    // Original: sub_4420a5 at 0x4420a5
    // __thiscall (ecx = this, @0x4420a9), 1 stack slot (ret 4): s0 = item to queue. Takes the list lock (sub_4412b0),
    // inserts s0 into the outgoing queue +0x11c with sub_41f3e0 mode 8, releases the lock (sub_441290). Returns 1 when
    // the insert returned 1 (16-bit compare), else 0; 0 without inserting if the lock could not be taken.
    /** Inserts a message into the outgoing queue +0x11c under the mutex; returns 1 on success. */
    queueOutgoingMessage(message: any): any {
      let result: any = this.lockQueues();
      if (result === 0) {
        return 0;
      }
      result = this.outgoingQueue.insertItem(8, message);
      if ((result & 0xffff) !== 1) {
        this.unlockQueues();
        return 0;
      }
      this.unlockQueues();
      return 1;
    }

    // Original: sub_441040 at 0x441040
    // __thiscall (ecx = this, saved at [ebp-0x130] @0x44104c), 1 stack slot (ret 4): s0 = CBuffer256** out-param (ref).
    // recvfrom() one datagram (up to 0xff bytes) into a new CBuffer256 (*s0), tagged with the sender address.
    // Message types 0x78..0x7f except 0x7e are acknowledged with a CBuffer256 built by sub_43e7a0 and sent back
    // (sendto). Type 0x65 updates the matching +0x140 peer entry (+0x18 flag, re-insert mode 6/8).
    // Returns 0 when nothing was received or the allocation failed, else 1.
    /** Receives one UDP datagram into a new buffer, acking 0x78-0x7f and updating peers on 0x65. */
    receiveDatagram(outBuffer: any): any {
      const fromLen = localRef(0x10);
      const flagRef = localRef(0);
      const levelRef = localRef(0x7530);
      const fromAddr = zeroInit({}, 'SOCKADDR_IN');        // [ebp-0x12c..ebp-0x11d]: sender SOCKADDR_IN
      const recvBuf = new Uint8Array(0x100);              // [ebp-0x114..ebp-0x15]: receive buffer
      // [ebp-0x10]: int32 out-param of sub_43fe40.
      // UNVERIFIED: sub_43fe40 returns without writing it when its +0x108 length is < 6 (0x43fe46..0x43fe4d); the
      // original then pushes stack garbage at 0x44114f, the port pushes 0.
      const seqRef = localRef(0);
      let ebx: any = this;
      let result: any = Ordinal_WSOCK32_17(ebx.field_0x0, recvBuf, 0xff, 0, fromAddr, fromLen);
      const recvLen = result | 0;
      if (recvLen <= 0) {
        return 0;
      }
      let esi: any = new CBuffer256().initBuffer256();
      outBuffer.set(esi);
      if (esi === 0) {
        return 0;
      }
      esi.loadRawPayload(recvBuf, recvLen);
      outBuffer.get().setPeerAddress(fromAddr);
      if (outBuffer.get().getMessageType() !== 0x65) {
        if ((outBuffer.get().getMessageType() | 0) < 0x78) return 1;
        if ((outBuffer.get().getMessageType() | 0) > 0x7f) return 1;
        if ((outBuffer.get().getMessageType() | 0) === 0x7e) return 1;
        outBuffer.get().readMsg78to7fDword(seqRef);
        esi = new CBuffer256().initBuffer256();
        if (esi === 0) return 1;
        esi.buildMsg7e(seqRef.get());
        // sendto's
        // trailing arguments, pushed before the two getter calls (sub_4421d0 / sub_4421f0 take no stack slots).
        const len = esi.getPayloadLength();
        const buf = esi.getPayloadBytes();
        // sendto(s, buf, len, 0, &from, 0x10)
        Ordinal_WSOCK32_20(ebx.field_0x0, buf, len, 0, fromAddr, 0x10);
        if (esi !== 0) {
          esi.destroy(1);
        }
        return 1;
      }
      const peers = this.peerList;
      ebx = peers.navigate(4);
      if (ebx === 0) return 1;
      esi = peers;
      for (;;) {
        if ((ebx.field_0xa & 0xffff) === (fromAddr.field_0x2 & 0xffff) && (ebx.field_0xc | 0) === (fromAddr.field_0x4 | 0)) {
          break;
        }
        ebx = esi.navigate(5);
        if (ebx === 0) return 1;
      }
      outBuffer.get().readMsg65Words(flagRef, levelRef);
      if (i16(levelRef.get()) > hi16s(G.data_476970) || i16(flagRef.get()) !== 1) {
        ebx.field_0x18 = 0;
        return 1;
      }
      ebx.field_0x18 = 1;
      const peers2 = this.peerList;
      peers2.removeCurrent();
      esi = peers2.navigate(4);
      if (esi !== 0 && esi.field_0x18 !== 0) {
        do {
          esi = peers2.navigate(5);
          if (esi === 0) break;
        } while (esi.field_0x18 !== 0);
      }
      if (esi === 0) {
        this.peerList.insertItem(8, ebx);
        return 1;
      }
      this.peerList.insertItem(6, ebx);
      return 1;
    }
}

