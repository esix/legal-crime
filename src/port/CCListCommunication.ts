// UDP communication with the list (lobby) server and with peers: owns the socket and a receive thread, an outgoing
// and an incoming message queue guarded by a mutex, the list of server addresses and the peer list, and runs the
// licence handshake. Messages are CDatagram objects. Some methods mirror the original's control flow with a
// block-address dispatcher (pc = original block address).
// Original: size 0x194, no vtable.
// <imports>
import { G } from "../runtime/globals.js";
import { initLayout, zeroInit } from "../runtime/layouts.js";
import { cbyte, csbyte, fieldPtr, highInt16, int16, irem32, localRef, rd16u, ref, setLo16, uge, ult } from "../runtime/mem.js";
import { CloseHandle, CreateMutexA, GetLastError, Ordinal_WSOCK32_10, Ordinal_WSOCK32_115, Ordinal_WSOCK32_116, Ordinal_WSOCK32_15, Ordinal_WSOCK32_17, Ordinal_WSOCK32_2, Ordinal_WSOCK32_20, Ordinal_WSOCK32_23, Ordinal_WSOCK32_3, Ordinal_WSOCK32_52, Ordinal_WSOCK32_57, Ordinal_WSOCK32_9, ReleaseMutex, Sleep, WaitForSingleObject } from "../runtime/win32.js";
import { modularExponentiate } from "./bigNumber.js";
import { CDatagram, CNetAddress } from "./classes.ts";
import { cString, crtBeginThread, memmove, memset } from "./crt.js";
import { TextFile } from "./gameFiles.ts";
import { readTickCount } from "./gameTime.js";
import { setSocketNonBlocking } from "./sockets.js";
import { appendErrorLog } from "./textLog.js";
// </imports>

// CCListCommunication has no vtable; its member functions are methods of this class (create one with new CCListCommunication()).
export class CCListCommunication {
    [key: string]: any;   // fields are not declared yet
    declare serverHostName: string;
    // new X() for any class of this hierarchy: zero-initialized fields of X's layout (as zeroInit)
    constructor() { initLayout(this, new.target); }

    // Original: sub_419180 at 0x419180
    /** Returns the client id assigned by the server in message 0x15. */
    getClientId() {
      return this.clientId;
    }

    // Original: sub_41eed0 at 0x41eed0
    /** Returns the licence id read from LCData.bin. */
    getLicenceId() {
      return this.licenceId;
    }

    // Original: sub_440001 at 0x440001
    // The port is 0x31de at every allocation.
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
      this.serverHostName = cString(hostName);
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
    /** Destructor: drains queues, closes socket and mutex, destroys the four lists. */
    destroyListCommunication() {
      const outQueue = this.outgoingQueue;
      let item = outQueue.moveFirst();
      if (item !== 0) {
        do {
          outQueue.removeCurrent();
          if (item !== 0) {
            item.destroy(1);
          }
          item = outQueue.moveFirst();
        } while (item !== 0);
      }
      const inQueue = this.incomingQueue;
      item = inQueue.moveFirst();
      if (item !== 0) {
        do {
          inQueue.removeCurrent();
          if (item !== 0) {
            item.destroy(1);
          }
          item = inQueue.moveFirst();
        } while (item !== 0);
      }
      const sock = this.socket;
      if (sock !== -1) {
        Ordinal_WSOCK32_3(sock);                           // closesocket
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
      // the original returns a stale, unset value
    }

    // Original: sub_4401e1 at 0x4401e1
    // Builds a CNetAddress for the (host, port) in the message and appends it unless an item with the same address
    // (field_0xc) and port (field_0xa) is already there. The message is always deleted. Returns the result of the
    // last call (no caller reads it).
    /** Parses a host/port from the message and adds it to the server address list if new; frees message. */
    addServerAddressFromMessage(message: any) {
      const host = localRef("");                           // char[0x14] in the original
      const portRef = localRef(0);                         // int32 port (out-param)
      let result = message.readMsg2b(host, portRef);
      let addrItem;
      let item;
      let pc = 0x4401fd;
      for (;;) {
        switch (pc) {
          case 0x4401fd:
            if (result === 0) { pc = 0x44023c; break; }
            addrItem = new CNetAddress();
            result = addrItem;
            result = addrItem.initNetAddress();
            addrItem = result;
            if (addrItem === 0) { pc = 0x44023c; break; }
            result = addrItem.resolveAddress(host.get(), portRef.get());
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
            result = list.moveFirst();
            item = result;
            if (item !== 0) {
              let found = false;
              do {
                if ((item.field_0xc | 0) === (addrItem.field_0xc | 0) && (item.field_0xa & 0xffff) === (addrItem.field_0xa & 0xffff)) {
                  found = true;
                  break;
                }
                result = list.moveNext();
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
    // Same as addServerAddressFromMessage, but the message carries (name, host, port) and the item goes to the peer
    // list. The message is always deleted. Returns the result of the last call (no caller reads it).
    /** Parses name/host/port from the message and adds it to the peer list if new. */
    addPeerAddressFromMessage(message: any) {
      const name = localRef("");                           // char[0x50] in the original
      const host = localRef("");                           // char[0x14] in the original
      const portRef = localRef(0);                         // int32 port (out-param)
      let result = message.readMsg2a(name, host, portRef);
      let addrItem;
      let item;
      let pc = 0x440300;
      for (;;) {
        switch (pc) {
          case 0x440300:
            if (result === 0) { pc = 0x44033f; break; }
            addrItem = new CNetAddress();
            result = addrItem;
            result = addrItem.initNetAddress();
            addrItem = result;
            if (addrItem === 0) { pc = 0x44033f; break; }
            result = addrItem.resolveAddress(host.get(), portRef.get());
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
            result = list.moveFirst();
            item = result;
            if (item !== 0) {
              let found = false;
              do {
                if ((item.field_0xc | 0) === (addrItem.field_0xc | 0) && (item.field_0xa & 0xffff) === (addrItem.field_0xa & 0xffff)) {
                  found = true;
                  break;
                }
                result = list.moveNext();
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
    // Called once, from the receive thread. Reads "LCData.bin" ("%ld \n %lu \n %lu \n %lu \n %lu \n %lu \n %lu")
    // into licenceId and six local dwords, then runs the licence handshake state machine (state 0/1/2) against the
    // server addresses, posting messages to the incoming queue under the mutex.
    // Without the file: copies the first server address to licenceServerAddress and sets the word at 0x476970 to 1.
    // Returns the result of the last call (the caller does not read it).
    /** Reads LCData.bin and runs the licence handshake state machine against server addresses. */
    runLicenceHandshake() {
      const statusRef = localRef(0);
      let stage = 0;
      const challengeRef = localRef(0);
      let response = 0;
      const licenceWords = new Int32Array(6);                   // six dwords written by fscanf
      const msgRef = localRef(0);                         // current CDatagram (out-param of receiveDatagram)
      let addrItem = 0;                                     // current server address item
      let retryCount = 0;
      let waitCount = 0;
      let checksum = 0;
      let newMsg: any = 0;
      let addrList: any = 0, inQueue1: any = 0, inQueue2: any = 0, inQueue3: any = 0, inQueue4: any = 0; // list pointers
      let esi;
      let result: any;
      let r: any;
      const licenceFile = TextFile.open("LCData.bin");
      if (licenceFile === null) {
        result = this.serverAddressList.moveFirst();
        addrItem = result;
        if (result !== 0) {
          // The original copies 16 bytes of the CNetAddress item: its family/port/address fields go into
          // sin_family/sin_port/sin_addr, and its 8 never-written trailing bytes land in sin_zero (zeroed here).
          // UNVERIFIED: in the original those heap bytes are whatever operator new left there.
          result = memmove(this.licenceServerAddress, fieldPtr(addrItem, 8), 8);
          this.licenceServerAddress.field_0x8.fill(0);              // sin_zero
        }
        G.data_476970 = setLo16(G.data_476970, 1);
        return result;
      }
      const [licenceId, ...words] = licenceFile.scanValues("%ld \n %lu \n %lu \n %lu \n %lu \n %lu \n %lu").values;
      if (licenceId !== undefined) {
        this.licenceId = licenceId;
      }
      words.forEach((word, i) => {
        if (word !== undefined) {
          licenceWords[i] = word;
        }
      });
      licenceFile.close();
      let pc;
      if ((this.licenceId | 0) < 0x9c4) {
        pc = 0x44088d;
      } else {
        checksum = stage;
        // checksum of the first five licence words: odd indices count once, even indices ten times
        let i = stage;
        do {
          if ((i & 1) === 1) {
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
          esi = new CDatagram().initDatagram();
          msgRef.set(esi);
          esi.buildMsg102();                                // no null check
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
            esi = new CDatagram().initDatagram();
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
            result = addrList.moveNext();
            addrItem = result;
            if (result === 0) { pc = 0x440b91; break; }
            esi = new CDatagram().initDatagram();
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
            esi = new CDatagram().initDatagram();
            msgRef.set(esi);
            esi.buildMsg101();                              // no null check
            do {
              result = this.lockQueues();
            } while (result === 0);
            pc = 0x44086f; break;
          case 0x44086f:
            this.incomingQueue.insertItem(8, msgRef.get());
            result = this.unlockQueues();
            return result;
          case 0x44088d:
            result = this.serverAddressList.moveFirst();
            addrItem = result;
            if (result === 0) { pc = 0x44083e; break; }
            addrList = this.serverAddressList;
            inQueue1 = this.incomingQueue;
            pc = 0x4408bc; break;
          case 0x4408bc:
            // Same 16-byte copy as above: address fields field-wise, the trailing 8 bytes zeroed into sin_zero.
            // UNVERIFIED: in the original those heap bytes are whatever operator new left there.
            memmove(this.licenceServerAddress, fieldPtr(addrItem, 8), 8);
            this.licenceServerAddress.field_0x8.fill(0);            // sin_zero
            retryCount = 0;
            inQueue3 = this.incomingQueue;
            inQueue2 = this.incomingQueue;
            pc = 0x4408f5; break;
          case 0x4408f5:
            waitCount = 0;
            esi = new CDatagram().initDatagram();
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
            result = new CDatagram();
            newMsg = result;
            newMsg = result.initDatagram();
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
            if ((retryCount) >= 0xa) { pc = 0x4407d2; break; }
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
            const status = int16(statusRef.get());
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
            if ((waitCount) >= 0x64) { pc = 0x440764; break; }
            if (esi !== 0) { pc = 0x440764; break; }
            pc = 0x440984; break;
        }
      }
    }

    // Original: sub_440c40 at 0x440c40
    // Returns the SOCKADDR_IN part (fieldPtr(item, 8)) of the first peer whose field_0x18 is nonzero, else 0.
    /** Returns the socket address of the first flagged peer in the peer list, else 0. */
    findFirstActivePeerAddress() {
      const list = this.peerList;
      let item = list.moveFirst();
      if (item === 0) {
        return 0;
      }
      do {
        if (item.field_0x18 !== 0) {
          return fieldPtr(item, 8);
        }
        item = list.moveNext();
      } while (item !== 0);
      return 0;
    }

    // Original: sub_440c90 at 0x440c90
    // WSAStartup(1.1), creates the UDP socket, binds it to local port 0x29fe, resolves the server address (from
    // serverHostName / serverPort) and the secondary address (the config's local address, port 0x31dc, also added
    // to the peer list), makes the socket non-blocking and starts the receive thread.
    // Returns 0 on success (or when the socket already exists), 1..6 for the failure points.
    /** Starts Winsock, binds the UDP socket, resolves server addresses, starts receive thread. */
    start() {
      let edi: any = 0;
      // WSADATA as a raw buffer
      const wsaData = new Uint8Array(0x190);
      let hostEnt: any = 0;                                    // HOSTENT (gethostbyname result)
      const localAddr = zeroInit({}, 'SOCKADDR_IN');
      const hostNameBuf = new Uint8Array(0x100);
      if ((this.socket | 0) !== -1) {
        return 0;
      }
      let result: any = Ordinal_WSOCK32_115(0x101, wsaData);
      if (result !== 0) {
        return 1;
      }
      // wVersion must be 1.1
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
      let fail3 = false;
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
      // UNVERIFIED: sin_zero is never written (stack garbage in the original); it stays 0 from zeroInit.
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
      let pc;
      if ((edi & 0xffff) === 0) {
        pc = 0x440fa8;
      } else {
        pc = 0x440d80;
      }
      for (;;) {
        switch (pc) {
          case 0x440d80: {
            let firstChar = csbyte(this.serverHostName, 0);
            if (firstChar < 0x30 || firstChar > 0x39) {
              result = Ordinal_WSOCK32_52(this.serverHostName);
              hostEnt = result;
              if (result === 0) { pc = 0x440e37; break; }
            }
            this.serverAddress.field_0x0 = 2;
            firstChar = csbyte(this.serverHostName, 0);
            if (firstChar < 0x30 || firstChar > 0x39) {
              // h_addr_list[0]: h_length bytes into sin_addr (and on into sin_zero when h_length > 4)
              memmove(fieldPtr(this.serverAddress, 4), hostEnt.field_0xc[0], int16(hostEnt.field_0xa));
            } else {
              this.serverAddress.field_0x4 = Ordinal_WSOCK32_10(this.serverHostName) >>> 0;
            }
            this.serverAddress.field_0x2 = Ordinal_WSOCK32_9(this.serverPort) & 0xffff;
            edi = G.data_477994.getConfig().getLocalAddress();
            if (cbyte(edi, 0) === 0) { pc = 0x440eec; break; }
            let ch = csbyte(edi, 0);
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
              // h_addr_list[0] into sin_addr, as above
              memmove(fieldPtr(this.secondaryServerAddress, 4), hostEnt.field_0xc[0], int16(hostEnt.field_0xa));
            } else {
              this.secondaryServerAddress.field_0x4 = Ordinal_WSOCK32_10(edi) >>> 0;
            }
            this.secondaryServerAddress.field_0x2 = Ordinal_WSOCK32_9(0x31dc) & 0xffff;
            esi = new CNetAddress().initNetAddress();
            if (esi === 0) { pc = 0x440eec; break; }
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
            // address of the thread procedure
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
    // outMessage is written only when the mutex was acquired.
    /** Pops the first incoming queued message under the mutex; returns 1 if one was taken. */
    popIncomingMessage(outMessage: any) {
      let result = this.lockQueues();
      if (result === 0) {
        return 0;
      }
      const queue = this.incomingQueue;
      result = queue.moveFirst();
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
    // Returns ReleaseMutex's result.
    /** Releases the queue mutex. */
    unlockQueues() {
      return ReleaseMutex(this.queueMutex);
    }

    // Original: sub_4412b0 at 0x4412b0
    // Returns 0 also when there is no mutex.
    /** Waits up to 2500 ms for the queue mutex; returns 1 when acquired. */
    lockQueues() {
      const mutex = this.queueMutex;
      if (mutex !== 0) {
        if (WaitForSingleObject(mutex, 0x9c4) === 0) {
          return 1;
        }
      }
      return 0;
    }

    // Original: sub_4412e3 at 0x4412e3
    // Phase 1 (up to 0x5dc polls with Sleep(100)): receives messages, handles types 0x29 (peer/server counts),
    // 0x2a (addPeerAddressFromMessage) and 0x2b (addServerAddressFromMessage), forwards the rest to the incoming
    // queue, and periodically re-sends a server request, cycling through the server host list.
    // Phase 2: licence handshake, then the main loop while isRunning: sends the outgoing queue, receives messages
    // (types 0x15 / 0x16 handled locally), keep-alive every 120 s.
    // Returns the last value computed (the caller does not read it).
    /** Receive-thread body: server discovery, licence check, then send/receive loop. */
    runReceiveThread() {
      let discoveryDone = 0;
      let pollCount = 0;
      let phase1Ticks = 0;
      let expectedAddrs = 0;
      let resendCounter = 0x33;
      let hostRetry = 0;
      let lastKeepAlive = 0xfffe2b40 | 0;
      const msgRef = localRef(0);                         // current CDatagram (out-param of receiveDatagram)
      // int32 out-params of the message 0x29 reader (read only when it returned nonzero)
      const peerCountRef = localRef(0);
      const serverCountRef = localRef(0);
      let result;
      let esi;
      let edi: any;
      let r;
      const tick = readTickCount();
      let cnt = G.data_477994.getConfig().getServerAddressCount();
      let hostIdx = irem32(tick, cnt, 0x441329);
      this.isRunning = 1;
      let pc = 0x44156b;
      for (;;) {
        switch (pc) {
          // ---------------------------------------------------------------- phase 2 entry
          case 0x441341:
            if (int16(this.serverAddressList.getCount()) < 1) { pc = 0x441679; break; }
            this.runLicenceHandshake();
            esi = new CDatagram();
            result = esi;
            result = esi.initDatagram();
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
            pc = 0x441417; break;
          case 0x441417:
            if (this.lockQueues() === 0) { pc = 0x4414ba; break; }
            msgRef.set(this.outgoingQueue.moveFirst());
            if (msgRef.get() === 0) { pc = 0x4414a0; break; }
            pc = 0x441443; break;
          case 0x441443:
            if ((Ordinal_WSOCK32_15(this.secondaryServerAddress.field_0x2) & 0xffff) === 0) { pc = 0x441a7b; break; }
            r = this.sendToSecondaryServer(msgRef.get(), 0);
            if (r !== 0) { pc = 0x441a8f; break; }
            pc = 0x441467; break;
          case 0x441467:
            appendErrorLog("Send Failed", msgRef.get().getMessageType());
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
            esi = this.peerList.moveFirst();
            if (esi !== 0) { pc = 0x44176a; break; }
            pc = 0x4414e8; break;
          }
          case 0x4414e8:
            lastKeepAlive = readTickCount() | 0;
            esi = new CDatagram().initDatagram();
            msgRef.set(esi);
            if (esi === 0) { pc = 0x441552; break; }
            esi.buildMsg64();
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
            const a = int16(this.peerList.getCount());
            const b = int16(this.serverAddressList.getCount());
            if ((a + b) >= expectedAddrs) { pc = 0x44163f; break; }
            if (phase1Ticks <= 0x96) { pc = 0x441646; break; }
            if (int16(this.peerList.getCount()) <= 0) { pc = 0x441646; break; }
            if (int16(this.serverAddressList.getCount()) <= 0) { pc = 0x441646; break; }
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
          // ---------------------------------------------------------------- phase 2: no server addresses
          case 0x441679:
            result = this.lockQueues();
            if (result === 0) { pc = 0x441564; break; }
            esi = new CDatagram().initDatagram();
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
              esi = this.peerList.moveNext();
            } while (esi !== 0);
            pc = 0x4414e8; break;
          case 0x441786:
            pollCount = 0;
            if (int16(this.challengeWord) <= -1) { pc = 0x4417ee; break; }
            esi = new CDatagram().initDatagram();
            msgRef.set(esi);
            if (esi === 0) { pc = 0x4417ee; break; }
            // challengeWord is int16; the callee uses 16 bits
            esi.buildMsg17(this.challengeWord, this.licenceId);
            msgRef.get().setPeerAddress(this.licenceServerAddress);
            this.sendToServer(msgRef.get());
            if (msgRef.get() !== 0) {
              msgRef.get().destroy(1);
            }
            pc = 0x4417ee; break;
          case 0x4417ee:
            result = fieldPtr(this, 0x13c);                   // the original's stale return value: &isRunning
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
            // UNVERIFIED: the original can overflow serverHostName (char[0x100]) here.
            this.serverHostName = G.data_477994.getConfig().getServerAddress(edi);
            if (csbyte(this.serverHostName, 0) < 0x30 || csbyte(this.serverHostName, 0) > 0x39) {
              edi = Ordinal_WSOCK32_52(this.serverHostName);
              if (edi !== 0) {
                // h_addr_list[0] into sin_addr, as in start()
                memmove(fieldPtr(this.serverAddress, 4), edi.field_0xc[0], int16(edi.field_0xa));
              }
            } else {
              this.serverAddress.field_0x4 = Ordinal_WSOCK32_10(this.serverHostName) >>> 0;
            }
            pc = 0x44189d; break;
          case 0x44189d:
            edi = new CDatagram().initDatagram();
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
            edi = new CDatagram().initDatagram();
            msgRef.set(edi);
            if (edi === 0) { pc = 0x4415bc; break; }
            edi.buildMsg100(0);
            result = this.incomingQueue.insertItem(8, msgRef.get());
            if ((result & 0xffff) === 1) { pc = 0x4415bc; break; }
            pc = 0x4419a9; break;
          case 0x44193d: {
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
            edi = new CDatagram().initDatagram();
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
            // writes a word to challengeWord
            msgRef.get().readMsg16Word(ref(this, 'field_0x190'));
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
            msgRef.set(this.outgoingQueue.moveFirst());
            pc = 0x44149a; break;
        }
      }
    }

    // Original: sub_441ab6 at 0x441ab6
    // Picks the destination by message type: types 1/2/3/0x3c..0x40 and 0x78..0x7e go to the address stored in the
    // message when its port is nonzero (port 0: nothing sent, returns 1), type 0x66 to licenceServerAddress, anything
    // else to every peer in the peer list (only the first one when firstPeerOnly != 0). Returns 1 when every sendto
    // sent the whole message (or nothing was sent), else 0.
    /** Sends a message to its stored address, last sender, or every (or first) peer by type. */
    sendToPeers(message: any, firstPeerOnly: any) {
      const peerAddr = zeroInit({}, 'SOCKADDR_IN');
      let list: any = 0;                                      // the peer list
      let cursor: any = 0;                                      // copy of list
      let peer: any = 0;
      let result = message.getMessageType();
      let pc;
      if (result === 1 || result === 2 || result === 3 || result === 0x3c || result === 0x3d || result === 0x3e ||
          result === 0x3f || result === 0x40) {
        pc = 0x441b20;
      } else if (result === 0x66) {
        pc = 0x441b46;
      } else if (result === 0x78 || result === 0x79 || result === 0x7a || result === 0x7b || result === 0x7c || result === 0x7d ||
                 result === 0x7e) {
        pc = 0x441b7a;
      } else {
        pc = 0x441bc4;
      }
      for (;;) {
        switch (pc) {
          case 0x441b20: {
            // the address stored in the message
            message.copyPeerAddressTo(peerAddr);
            result = Ordinal_WSOCK32_15(peerAddr.field_0x2);
            if ((result & 0xffff) !== 0) { pc = 0x441b92; break; }
            pc = 0x441b38;
            break;
          }
          case 0x441b38:
            return 1;
          case 0x441b46: {
            const len = message.getPayloadLength();
            const buf = message.getPayloadBytes();
            result = Ordinal_WSOCK32_20(this.socket, buf, len, 0, this.licenceServerAddress, 0x10);
            const ecx2 = message.getPayloadLength();
            if ((result | 0) === (ecx2 | 0)) { pc = 0x441b38; break; }
            pc = 0x441c10;
            break;
          }
          case 0x441b7a: {
            message.copyPeerAddressTo(peerAddr);
            result = Ordinal_WSOCK32_15(peerAddr.field_0x2);
            if ((result & 0xffff) === 0) { pc = 0x441b38; break; }
            pc = 0x441b92;
            break;
          }
          case 0x441b92: {
            const len = message.getPayloadLength();
            const buf = message.getPayloadBytes();
            result = Ordinal_WSOCK32_20(this.socket, buf, len, 0, peerAddr, 0x10);
            const ecx2 = message.getPayloadLength();
            if ((result | 0) === (ecx2 | 0)) { pc = 0x441b38; break; }
            pc = 0x441c10;
            break;
          }
          case 0x441bc4:
            list = this.peerList;
            peer = list.moveFirst();
            if (peer === 0) { pc = 0x441b38; break; }
            cursor = list;
            pc = 0x441be4;
            break;
          case 0x441be4: {
            const len = message.getPayloadLength();
            const buf = message.getPayloadBytes();
            // the peer item's SOCKADDR_IN part
            result = Ordinal_WSOCK32_20(this.socket, buf, len, 0, fieldPtr(peer, 8), 0x10);
            const ecx2 = message.getPayloadLength();
            if ((result | 0) === (ecx2 | 0)) { pc = 0x441c1b; break; }
            pc = 0x441c10;
            break;
          }
          case 0x441c10:
            return 0;
          case 0x441c1b:
            if (firstPeerOnly !== 0) { pc = 0x441b38; break; }
            peer = cursor.moveNext();
            if (peer === 0) { pc = 0x441b38; break; }
            pc = 0x441be4;
            break;
        }
      }
    }

    // Original: sub_441c40 at 0x441c40
    // The second argument is never read. Picks the destination by message type: 0x3c..0x40 go to a copy of the
    // secondary server address with port 0x31df, 0x66 to licenceServerAddress, anything else (type 3 included) to the
    // secondary server address if its port is nonzero. Returns 1 when the whole message was sent (or nothing was
    // sent), else 0.
    /** Sends a message to the secondary server address (or the licence server) by type. */
    sendToSecondaryServer(message: any, unused1: any) {
      const addr = zeroInit({}, 'SOCKADDR_IN');
      let result = message.getMessageType();
      let pc;
      if (result === 3) {
        pc = 0x441c7c;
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
            result = Ordinal_WSOCK32_15(this.secondaryServerAddress.field_0x2);
            if ((result & 0xffff) !== 0) { pc = 0x441d37; break; }
            pc = 0x441c90;
            break;
          case 0x441c90:
            return 1;
          case 0x441c9d: {
            memmove(addr, this.secondaryServerAddress, 0x10);
            addr.field_0x2 = Ordinal_WSOCK32_9(0x31df) & 0xffff;
            const len = message.getPayloadLength();
            const buf = message.getPayloadBytes();
            result = Ordinal_WSOCK32_20(this.socket, buf, len, 0, addr, 0x10);
            const ecx2 = message.getPayloadLength();
            if ((result | 0) === (ecx2 | 0)) { pc = 0x441c90; break; }
            pc = 0x441d6a;
            break;
          }
          case 0x441cee: {
            const len = message.getPayloadLength();
            const buf = message.getPayloadBytes();
            result = Ordinal_WSOCK32_20(this.socket, buf, len, 0, this.licenceServerAddress, 0x10);
            const ecx2 = message.getPayloadLength();
            if ((result | 0) === (ecx2 | 0)) { pc = 0x441c90; break; }
            pc = 0x441d6a;
            break;
          }
          case 0x441d23:
            result = Ordinal_WSOCK32_15(this.secondaryServerAddress.field_0x2);
            if ((result & 0xffff) === 0) { pc = 0x441c90; break; }
            pc = 0x441d37;
            break;
          case 0x441d37: {
            const len = message.getPayloadLength();
            const buf = message.getPayloadBytes();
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
    // Message types 0x14..0x19 and 0x80..0x86 (signed compares) are sent to the address stored in the message; every
    // other type goes to serverAddress. Returns 1 when sendto sent the whole message, else 0.
    /** Sends a message to the server address or the message's stored address by type. */
    sendToServer(message: any) {
      const addr = zeroInit({}, 'SOCKADDR_IN');
      let result;
      let pc;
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
        // the address stored in the message
        message.copyPeerAddressTo(addr);
        const len = message.getPayloadLength();
        const buf = message.getPayloadBytes();
        result = Ordinal_WSOCK32_20(this.socket, buf, len, 0, addr, 0x10);
        const ecx2 = message.getPayloadLength();
        if ((result | 0) !== (ecx2 | 0)) {
          return 0;
        }
        return 1;
      }
      const len = message.getPayloadLength();
      const buf = message.getPayloadBytes();
      result = Ordinal_WSOCK32_20(this.socket, buf, len, 0, this.serverAddress, 0x10);
      const ecx2 = message.getPayloadLength();
      if ((result | 0) === (ecx2 | 0)) {
        return 1;
      }
      return 0;
    }

    // Original: sub_441e32 at 0x441e32
    // If the receive thread is running: when the packet queue is connected, queues a message 0x79 there; clears
    // isRunning, waits up to 5000 ms for the thread and logs "CCListCommunication::Stop wait failed" on WAIT_FAILED.
    // Then, if sessionId > -1, runs up to 6 rounds: flush one queued outgoing message, send a fresh logout message
    // (licenceId, sessionId) with sendToServer, and poll up to 5 times (Sleep 100) for a type 0x19 reply.
    // Returns the result of the last call (the 3 callers ignore it).
    /** Stops the receive thread and sends logout messages awaiting a type 0x19 reply. */
    stop() {
      let attempt = 0;
      let done = 0;
      const msgRef = localRef(0);                         // current CDatagram (out-param of receiveDatagram)
      let waiting = 0;
      let esi: any = 0;
      let result: any = G.data_477994.getPacketQueue();
      const packetQueue = result;
      if (this.isRunning === 0) {
        return result;
      }
      result = result.isConnected();
      if (result !== 0) {
        esi = new CDatagram();
        result = esi;
        result = esi.initDatagram();
        esi = result;
        msgRef.set(esi);
        if (esi !== 0) {
          esi.buildMsg79(0);
          result = packetQueue.enqueuePacket(msgRef.get());
          result = packetQueue.updateQueue();
        }
      }
      this.isRunning = 0;
      result = WaitForSingleObject(this.receiveThread, 0x1388);
      if ((result | 0) === -1) {
        result = GetLastError();
        // "CCListCommunication::Stop wait failed"
        result = appendErrorLog("CCListCommunication::Stop wait failed", result);
      }
      if ((this.sessionId | 0) <= -1) {
        return result;
      }
      const outQueue = this.outgoingQueue;
      const licenceAddr = this.licenceServerAddress;
      do {
        result = outQueue.moveFirst();
        msgRef.set(result);
        if (result !== 0) {
          result = Ordinal_WSOCK32_15(this.secondaryServerAddress.field_0x2);
          if ((result & 0xffff) !== 0) {
            result = this.sendToSecondaryServer(msgRef.get(), 0);
          } else {
            result = msgRef.get().getMessageType();
            if (result === 0 || result === 2 || result === 3) {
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
          esi = new CDatagram();
          result = esi;
          result = esi.initDatagram();
          esi = result;
          msgRef.set(esi);
          if (esi !== 0) {
            esi.buildMsg18(this.licenceId, this.sessionId);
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
            waiting = (done === 0) ? 1 : 0;
            if (waiting !== 0) {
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
            // UNVERIFIED: Sleep returns nothing; in the original the return value after it is whatever the API left.
            // The previous value is kept here (no caller reads the result).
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
    // Returns 0 without inserting if the lock could not be taken.
    /** Inserts a message into the outgoing queue under the mutex; returns 1 on success. */
    queueOutgoingMessage(message: any) {
      let result = this.lockQueues();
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
    // Receives up to 0xff bytes into a new CDatagram (stored in outBuffer), tagged with the sender address. Message
    // types 0x78..0x7f except 0x7e are acknowledged with a message 0x7e. Type 0x65 updates the matching peer's
    // field_0x18 flag and re-inserts it in the peer list. Returns 0 when nothing was received or the allocation
    // failed, else 1.
    /** Receives one UDP datagram into a new buffer, acking 0x78-0x7f and updating peers on 0x65. */
    receiveDatagram(outBuffer: any) {
      const fromLen = localRef(0x10);
      const flagRef = localRef(0);
      const levelRef = localRef(0x7530);
      const fromAddr = zeroInit({}, 'SOCKADDR_IN');        // sender address
      const recvBuf = new Uint8Array(0x100);
      // UNVERIFIED: readMsg78to7fDword does not write seqRef when the payload is shorter than 6 bytes; the original
      // then sends stack garbage, the port sends 0.
      const seqRef = localRef(0);
      let ebx: any = this;
      let result = Ordinal_WSOCK32_17(ebx.field_0x0, recvBuf, 0xff, 0, fromAddr, fromLen);
      const recvLen = result | 0;
      if (recvLen <= 0) {
        return 0;
      }
      let esi = new CDatagram().initDatagram();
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
        esi = new CDatagram().initDatagram();
        if (esi === 0) return 1;
        esi.buildMsg7e(seqRef.get());
        const len = esi.getPayloadLength();
        const buf = esi.getPayloadBytes();
        Ordinal_WSOCK32_20(ebx.field_0x0, buf, len, 0, fromAddr, 0x10);
        if (esi !== 0) {
          esi.destroy(1);
        }
        return 1;
      }
      const peers = this.peerList;
      ebx = peers.moveFirst();
      if (ebx === 0) return 1;
      esi = peers;
      for (;;) {
        if ((ebx.field_0xa & 0xffff) === (fromAddr.field_0x2 & 0xffff) && (ebx.field_0xc | 0) === (fromAddr.field_0x4 | 0)) {
          break;
        }
        ebx = esi.moveNext();
        if (ebx === 0) return 1;
      }
      outBuffer.get().readMsg65Words(flagRef, levelRef);
      if (int16(levelRef.get()) > highInt16(G.data_476970) || int16(flagRef.get()) !== 1) {
        ebx.field_0x18 = 0;
        return 1;
      }
      ebx.field_0x18 = 1;
      const peers2 = this.peerList;
      peers2.removeCurrent();
      esi = peers2.moveFirst();
      if (esi !== 0 && esi.field_0x18 !== 0) {
        do {
          esi = peers2.moveNext();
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

