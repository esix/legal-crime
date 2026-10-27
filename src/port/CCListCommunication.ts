// UDP communication with the list (lobby) server and with peers: owns the socket and a receive thread, an outgoing
// and an incoming message queue guarded by a mutex, the list of server addresses and the peer list, and runs the
// licence handshake. Messages are CDatagram objects. Some methods mirror the original's control flow with a
// block-address dispatcher (pc = original block address).
// Original: size 0x194, no vtable.
// <imports>
import { G } from "../runtime/globals.ts";
import { initLayout } from "../runtime/layouts.ts";
import { cbyte, csbyte, fieldPtr, highInt16, int16, irem32, localRef, rd16u, setLo16, uge, ult } from "../runtime/mem.ts";
import { CloseHandle, CreateMutexA, GetLastError, ReleaseMutex, Sleep, WSACleanup, WSAStartup, WaitForSingleObject, bind, closesocket, gethostbyname, gethostname, htons, inet_addr, ntohs, recvfrom, sendto, socket } from "../runtime/win32.ts";
import { modularExponentiate } from "./bigNumber.ts";
import { CDatagram, CNetAddress, DATAGRAM_TYPE, SockAddrIn } from "./classes.ts";
import { cString, crtBeginThread, memmove, memset } from "./crt.ts";
import { TextFile } from "./gameFiles.ts";
import { readTickCount } from "./gameTime.ts";
import { LIST_INSERT } from "./ids.ts";
import { listCommReceiveThreadMain, setSocketNonBlocking } from "./sockets.ts";
import { appendErrorLog } from "./textLog.ts";
import type { CList } from "./classes.ts";
// </imports>

// CCListCommunication has no vtable; its member functions are methods of this class (create one with new CCListCommunication()).
export class CCListCommunication {
    declare socket: number;   // SOCKET, -1 when closed
    declare serverHostName: string;
    declare serverPort: number;
    declare serverAddress: SockAddrIn;
    declare queueMutex: number;   // mutex HANDLE, 0 when none
    declare outgoingQueue: CList<CDatagram>;
    declare incomingQueue: CList<CDatagram>;
    declare isRunning: number;
    declare peerList: CList<CNetAddress>;
    declare serverAddressList: CList<CNetAddress>;
    declare receiveThread: number;   // thread handle from _beginthread, -1 on failure
    declare clientId: number;
    declare sessionId: number;
    declare licenceId: number;
    declare licenceServerAddress: SockAddrIn;
    declare secondaryServerAddress: SockAddrIn;
    declare challengeWord: number;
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
    initListCommunication(port: number): this {
      this.outgoingQueue.initList();
      this.incomingQueue.initList();
      this.peerList.initList();
      this.serverAddressList.initList();
      const tick = readTickCount();
      const serverCount = G.app.getConfig().getServerAddressCount();
      // signed remainder of the tick count
      const addrIdx = irem32(tick, serverCount, 0x440050);
      this.socket = -1;
      const hostName = G.app.getConfig().getServerAddress(addrIdx);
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
          if ((item as CDatagram | 0) !== 0) {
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
          if ((item as CDatagram | 0) !== 0) {
            item.destroy(1);
          }
          item = inQueue.moveFirst();
        } while (item !== 0);
      }
      const sock = this.socket;
      if (sock !== -1) {
        closesocket(sock);                           // closesocket
        this.socket = -1;
      }
      const mutex = this.queueMutex;
      if (mutex !== 0) {
        CloseHandle(mutex);
        this.queueMutex = 0;
      }
      this.serverAddressList.destroyList();
      this.peerList.destroyList();
      this.incomingQueue.destroyList();
      this.outgoingQueue.destroyList();
      return; // the original returns a stale, unset value
    }

    // Original: sub_4401e1 at 0x4401e1
    // Builds a CNetAddress for the (host, port) in the message and appends it unless an item with the same address
    // (sinAddr) and port (sinPort) is already there. The message is always deleted. Returns the result of the
    // last call (no caller reads it).
    /** Parses a host/port from the message and adds it to the server address list if new; frees message. */
    addServerAddressFromMessage(message: CDatagram) {
      const address = message.readDiscoveryServer();
      let result: any = address !== null ? 1 : 0;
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
            // address is not null here: result was 1
            result = addrItem.resolveAddress(address!.host, address!.port);
            if (result !== 0) { pc = 0x440254; break; }
            if (addrItem !== 0) {
              result = addrItem.destroy(1);
            }
            pc = 0x44023c; break;
          case 0x44023c:
            if ((message as CDatagram | 0) !== 0) {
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
                if ((item.sinAddr | 0) === (addrItem.sinAddr | 0) && (item.sinPort & 0xffff) === (addrItem.sinPort & 0xffff)) {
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
            result = this.serverAddressList.insertItem(LIST_INSERT.BACK, addrItem);
            if ((result & 0xffff) === 1) { pc = 0x44023c; break; }
            pc = 0x440284; break;
          case 0x440284:
            if (addrItem !== 0) {
              result = addrItem.destroy(1);
            }
            if ((message as CDatagram | 0) !== 0) {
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
    addPeerAddressFromMessage(message: CDatagram) {
      const address = message.readDiscoveryPeer();
      let result: any = address !== null ? 1 : 0;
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
            // address is not null here: result was 1
            result = addrItem.resolveAddress(address!.host, address!.port);
            if (result !== 0) { pc = 0x440357; break; }
            if (addrItem !== 0) {
              result = addrItem.destroy(1);
            }
            pc = 0x44033f; break;
          case 0x44033f:
            if ((message as CDatagram | 0) !== 0) {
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
                if ((item.sinAddr | 0) === (addrItem.sinAddr | 0) && (item.sinPort & 0xffff) === (addrItem.sinPort & 0xffff)) {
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
            result = this.peerList.insertItem(LIST_INSERT.BACK, addrItem);
            if ((result & 0xffff) === 1) { pc = 0x44033f; break; }
            pc = 0x440387; break;
          case 0x440387:
            if (addrItem !== 0) {
              result = addrItem.destroy(1);
            }
            if ((message as CDatagram | 0) !== 0) {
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
      let status = 0;                                       // the status word of the last 0x86 / 0x15 reply
      let stage = 0;
      let challenge = 0;                                    // the challenge of the last 0x86 reply
      let response = 0;
      const licenceWords = new Int32Array(6);                   // six dwords written by fscanf
      let msg: any = 0;                         // the current CDatagram
      // Receives the next datagram into msg (left as it was when nothing arrives); returns 1 if one arrived.
      const receive = () => {
        const datagram = this.receiveDatagram();
        if (datagram === 0) {
          return 0;
        }
        msg = datagram;
        return 1;
      };
      let addrItem: CNetAddress | 0 = 0;                    // current server address item
      let retryCount = 0;
      let waitCount = 0;
      let checksum = 0;
      // Set when a 0x86 challenge was answered: ends the current wait loop so the response is sent at once.
      let hasResponse = 0;
      let result: any;
      let inserted: any;
      const licenceFile = TextFile.open("LCData.bin");
      if (licenceFile === null) {
        result = this.serverAddressList.moveFirst();
        addrItem = result;
        if (result !== 0) {
          // The original copies 16 bytes of the CNetAddress item: its family/port/address fields go into
          // sin_family/sin_port/sin_addr, and its 8 never-written trailing bytes land in sin_zero (zeroed here).
          // UNVERIFIED: in the original those heap bytes are whatever operator new left there.
          result = memmove(this.licenceServerAddress, fieldPtr(addrItem, 8), 8);
          this.licenceServerAddress.sinZero.fill(0);              // sin_zero
        }
        G.versionAndUnlicensedFlag = setLo16(G.versionAndUnlicensedFlag, 1);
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
          msg = new CDatagram().initDatagram();
          msg.buildLicenceInvalid();                                // no null check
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
            if (msg !== 0) {
              result = msg.destroy(1);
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
            msg = new CDatagram().initDatagram();
            if (msg === 0) { pc = 0x440b59; break; }
            msg.buildConnectStatus(1);
            result = this.lockQueues();
            if (result !== 0) { pc = 0x440b30; break; }
            if (msg !== 0) {
              result = msg.destroy(1);
            }
            pc = 0x440b59; break;
          case 0x4407d2:
            result = this.serverAddressList.moveNext();
            addrItem = result;
            if (result === 0) { pc = 0x440b91; break; }
            msg = new CDatagram().initDatagram();
            if (msg === 0) { pc = 0x440b91; break; }
            msg.buildConnectStatus(2);
            result = this.lockQueues();
            if (result !== 0) { pc = 0x440b68; break; }
            if (msg !== 0) {
              result = msg.destroy(1);
            }
            pc = 0x440b91; break;
          case 0x44083e:
            msg = new CDatagram().initDatagram();
            msg.buildLicenceUnverified();                              // no null check
            do {
              result = this.lockQueues();
            } while (result === 0);
            pc = 0x44086f; break;
          case 0x44086f:
            this.incomingQueue.insertItem(LIST_INSERT.BACK, msg);
            result = this.unlockQueues();
            return result;
          case 0x44088d:
            result = this.serverAddressList.moveFirst();
            addrItem = result;
            if (result === 0) { pc = 0x44083e; break; }
            pc = 0x4408bc; break;
          case 0x4408bc:
            // Same 16-byte copy as above: address fields field-wise, the trailing 8 bytes zeroed into sin_zero.
            // UNVERIFIED: in the original those heap bytes are whatever operator new left there.
            memmove(this.licenceServerAddress, fieldPtr(addrItem, 8), 8);
            this.licenceServerAddress.sinZero.fill(0);            // sin_zero
            retryCount = 0;
            pc = 0x4408f5; break;
          case 0x4408f5:
            waitCount = 0;
            msg = new CDatagram().initDatagram();
            if (msg === 0) { pc = 0x440764; break; }
            if (stage === 0) {
              msg.buildLicenceRequest(this.licenceId);
              msg.setPeerAddress(this.licenceServerAddress);
            } else if (stage === 1 || stage === 2) {
              msg.buildLicenceResponse(this.licenceId, challenge, response);
              msg.setPeerAddress(this.licenceServerAddress);
            }
            result = this.sendToServer(msg);
            if (msg !== 0) {
              result = msg.destroy(1);
            }
            hasResponse = 0;
            pc = 0x440984; break;
          case 0x440984:
            result = receive();
            if (result === 0) { pc = 0x440747; break; }
            if (hasResponse !== 0) { pc = 0x440747; break; }
            pc = 0x4409ba; break;
          case 0x4409ba:
            result = msg.getMessageType();
            if (result === DATAGRAM_TYPE.LICENCE_CHALLENGE) { pc = 0x4409d3; break; }
            if (result === DATAGRAM_TYPE.LICENCE_REPLY) { pc = 0x440a43; break; }
            pc = 0x440720; break;
          case 0x4409d3:
            const challengeReply = msg.readLicenceChallenge();
            if (challengeReply === null) { pc = 0x440a2a; break; }
            status = challengeReply.status;
            challenge = challengeReply.challenge;
            if ((status & 0xffff) !== 0) { pc = 0x440a11; break; }
            hasResponse = 1;
            stage = 1;
            result = modularExponentiate(challenge, licenceWords, 0x78b9aa25);
            response = result;
            pc = 0x440a9f; break;
          case 0x440a11:
            msg.buildLicenceInvalid();
            do {
              result = this.lockQueues();
            } while (result === 0);
            pc = 0x44086f; break;
          case 0x440a2a:
            msg.buildLicenceInvalid();
            do {
              result = this.lockQueues();
            } while (result === 0);
            pc = 0x44086f; break;
          case 0x440a43:
            const loginReply = msg.readLicenceReply();
            if (loginReply !== null) {
              status = loginReply.status;
              this.clientId = loginReply.clientId;
              this.sessionId = loginReply.sessionId;
              pc = 0x440ba0; break;
            }
            pc = 0x440a5d; break;
          case 0x440a5d:
            msg.buildLicenceInvalid();
            pc = 0x440a65; break;
          case 0x440a65:
            do {
              result = this.lockQueues();
            } while (result === 0);
            pc = 0x44086f; break;
          case 0x440a76:
            inserted = this.incomingQueue.insertItem(LIST_INSERT.BACK, msg);
            result = inserted;
            if ((inserted & 0xffff) !== 1 && msg !== 0) {
              result = msg.destroy(1);
            }
            result = this.unlockQueues();
            pc = 0x440a9f; break;
          case 0x440a9f:
            result = receive();
            if (result === 0) { pc = 0x440747; break; }
            if (hasResponse !== 0) { pc = 0x440747; break; }
            pc = 0x4409ba; break;
          case 0x440abf:
            waitCount = (waitCount + 1) | 0;
            if (((waitCount % 10) | 0) !== 5) { pc = 0x440c27; break; }
            result = new CDatagram();
            msg = result.initDatagram();
            if (msg === 0) { pc = 0x440c27; break; }
            msg.buildConnectStatus(1);
            result = this.lockQueues();
            if (result !== 0) { pc = 0x440bfe; break; }
            if (msg !== 0) {
              result = msg.destroy(1);
            }
            pc = 0x440c27; break;
          case 0x440b30:
            inserted = this.incomingQueue.insertItem(LIST_INSERT.BACK, msg);
            result = inserted;
            if ((inserted & 0xffff) !== 1 && msg !== 0) {
              result = msg.destroy(1);
            }
            result = this.unlockQueues();
            pc = 0x440b59; break;
          case 0x440b59:
            if ((retryCount) >= 0xa) { pc = 0x4407d2; break; }
            pc = 0x4408f5; break;
          case 0x440b68:
            inserted = this.incomingQueue.insertItem(LIST_INSERT.BACK, msg);
            result = inserted;
            if ((inserted & 0xffff) !== 1 && msg !== 0) {
              result = msg.destroy(1);
            }
            result = this.unlockQueues();
            pc = 0x440b91; break;
          case 0x440b91:
            if (addrItem === 0) { pc = 0x44083e; break; }
            pc = 0x4408bc; break;
          case 0x440ba0: {
            const statusWord = int16(status);
            if (statusWord === 0) {
              if (msg !== 0) {
                result = msg.destroy(1);
              }
              return result;
            }
            if (statusWord === 2) {
              msg.buildLicenceInUse();
              pc = 0x440a65; break;
            }
            if (statusWord === 3) {
              stage = 2;
              waitCount = 0;
              retryCount = 0;
              if (msg !== 0) {
                result = msg.destroy(1);
              }
              pc = 0x440a9f; break;
            }
            pc = 0x440a5d; break;
          }
          case 0x440bfe:
            inserted = this.incomingQueue.insertItem(LIST_INSERT.BACK, msg);
            result = inserted;
            if ((inserted & 0xffff) !== 1 && msg !== 0) {
              result = msg.destroy(1);
            }
            result = this.unlockQueues();
            pc = 0x440c27; break;
          case 0x440c27:
            if ((waitCount) >= 0x64) { pc = 0x440764; break; }
            if (hasResponse !== 0) { pc = 0x440764; break; }
            pc = 0x440984; break;
        }
      }
    }

    // Original: sub_440c40 at 0x440c40
    // Returns the SOCKADDR_IN part (fieldPtr(item, 8)) of the first peer whose isActive flag is nonzero, else 0.
    /** Returns the socket address of the first flagged peer in the peer list, else 0. */
    findFirstActivePeerAddress() {
      const list = this.peerList;
      let item = list.moveFirst();
      if (item === 0) {
        return 0;
      }
      do {
        if (item.isActive !== 0) {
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
      // WSADATA as a raw buffer
      const wsaData = new Uint8Array(0x190);
      let hostEnt: any = 0;                                    // HOSTENT (gethostbyname result)
      const localAddr = new SockAddrIn();
      const hostNameBuf = new Uint8Array(0x100);
      if ((this.socket | 0) !== -1) {
        return 0;
      }
      let result: any = WSAStartup(0x101, wsaData);
      if (result !== 0) {
        return 1;
      }
      // wVersion must be 1.1
      if (wsaData[0] !== 1 || ((rd16u(wsaData, 0) >> 8) & 0xff) !== 1) {
        WSACleanup();
        return 2;
      }
      result = socket(2, 2, 0);
      this.socket = result | 0;
      if ((result | 0) === -1) {
        WSACleanup();
        return 3;
      }
      localAddr.sinFamily = 2;
      result = gethostname(hostNameBuf, 0xff);
      let lookupFailed = false;
      if ((result | 0) === -1) {
        lookupFailed = true;
      } else {
        result = gethostbyname(hostNameBuf);
        hostEnt = result;
        if (result === 0) lookupFailed = true;
      }
      if (lookupFailed) {
        closesocket(this.socket);
        WSACleanup();
        return 3;
      }
      localAddr.sinAddr = 0;                                 // INADDR_ANY
      // UNVERIFIED: sin_zero is never written (stack garbage in the original); it stays 0 from zeroInit.
      let port = 0x29fe;
      let isBound = 0;
      do {
        localAddr.sinPort = htons(port) & 0xffff;
        result = bind(this.socket, localAddr, 0x10);
        if (result === 0) {
          isBound = 1;
        }
        port = (port & 0xffff0000) | ((port + 1) & 0xffff);
        if ((isBound & 0xffff) !== 0) break;
      } while ((port & 0xffff) < 0x29ff);
      let secondaryHost: any = 0;                              // the config's local address string
      let pc;
      if ((isBound & 0xffff) === 0) {
        pc = 0x440fa8;
      } else {
        pc = 0x440d80;
      }
      for (;;) {
        switch (pc) {
          case 0x440d80: {
            let firstChar = csbyte(this.serverHostName, 0);
            if (firstChar < 0x30 || firstChar > 0x39) {
              result = gethostbyname(this.serverHostName);
              hostEnt = result;
              if (result === 0) { pc = 0x440e37; break; }
            }
            this.serverAddress.sinFamily = 2;
            firstChar = csbyte(this.serverHostName, 0);
            if (firstChar < 0x30 || firstChar > 0x39) {
              // h_addr_list[0]: h_length bytes into sin_addr (and on into sin_zero when h_length > 4)
              memmove(fieldPtr(this.serverAddress, 4), hostEnt.h_addr_list[0], int16(hostEnt.h_length));
            } else {
              this.serverAddress.sinAddr = inet_addr(this.serverHostName) >>> 0;
            }
            this.serverAddress.sinPort = htons(this.serverPort) & 0xffff;
            secondaryHost = G.app.getConfig().getLocalAddress();
            if (cbyte(secondaryHost, 0) === 0) { pc = 0x440eec; break; }
            let ch = csbyte(secondaryHost, 0);
            if (ch < 0x30 || ch > 0x39) {
              result = gethostbyname(secondaryHost);
              hostEnt = result;
              if (result === 0) { pc = 0x440e37; break; }
            }
            pc = 0x440e55; break;
          }
          case 0x440e37:
            closesocket(this.socket);
            WSACleanup();
            this.socket = -1;
            return 4;
          case 0x440e55: {
            this.secondaryServerAddress.sinFamily = 2;
            const ch = csbyte(secondaryHost, 0);
            if (ch < 0x30 || ch > 0x39) {
              // h_addr_list[0] into sin_addr, as above
              memmove(fieldPtr(this.secondaryServerAddress, 4), hostEnt.h_addr_list[0], int16(hostEnt.h_length));
            } else {
              this.secondaryServerAddress.sinAddr = inet_addr(secondaryHost) >>> 0;
            }
            this.secondaryServerAddress.sinPort = htons(0x31dc) & 0xffff;
            const peerAddr = new CNetAddress().initNetAddress();
            if ((peerAddr as CNetAddress | 0) === 0) { pc = 0x440eec; break; }
            result = peerAddr.resolveAddress(secondaryHost, 0x31dc);
            if (result !== 0) {
              result = this.peerList.insertItem(LIST_INSERT.FRONT, peerAddr);
              if ((result & 0xffff) === 1) { pc = 0x440eec; break; }
            }
            if ((peerAddr as CNetAddress | 0) !== 0) {
              peerAddr.destroy(1);
            }
            pc = 0x440eec; break;
          }
          case 0x440eec:
            result = setSocketNonBlocking(this.socket);
            if ((result | 0) === -1) {
              closesocket(this.socket);
              WSACleanup();
              this.socket = -1;
              return 5;
            }
            // address of the thread procedure
            result = crtBeginThread(listCommReceiveThreadMain, 0, this);
            this.receiveThread = result;
            if ((result | 0) === -1) { pc = 0x440fa8; break; }
            return 0;
          case 0x440fa8:
            closesocket(this.socket);
            WSACleanup();
            this.socket = -1;
            return 6;
        }
      }
    }

    // Original: sub_440fe0 at 0x440fe0
    // (The original stores the message through a pointer, only when it got the mutex, and returns 1.)
    /** Pops the first incoming queued message under the mutex; returns it, or 0. */
    popIncomingMessage(): CDatagram | 0 {
      if (this.lockQueues() === 0) {
        return 0;
      }
      const queue = this.incomingQueue;
      const message = queue.moveFirst();
      if (message !== 0) {
        queue.removeCurrent();
      }
      this.unlockQueues();
      return message;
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
      let msg: any = 0;                         // the current CDatagram
      // Receives the next datagram into msg (left as it was when nothing arrives); returns 1 if one arrived.
      const receive = () => {
        const datagram = this.receiveDatagram();
        if (datagram === 0) {
          return 0;
        }
        msg = datagram;
        return 1;
      };
      let result;
      let peer: CNetAddress | 0 = 0;                           // peer list iterator, from 0x4414ba into 0x44176a
      const tick = readTickCount();
      let serverCount = G.app.getConfig().getServerAddressCount();
      let hostIdx = irem32(tick, serverCount, 0x441329);
      this.isRunning = 1;
      let pc = 0x44156b;
      for (;;) {
        switch (pc) {
          // ---------------------------------------------------------------- phase 2 entry
          case 0x441341:
            if (int16(this.serverAddressList.getCount()) < 1) { pc = 0x441679; break; }
            this.runLicenceHandshake();
            msg = new CDatagram().initDatagram();
            result = msg;
            if (msg === 0) { pc = 0x4413c1; break; }
            do {
              result = this.lockQueues();
            } while (result === 0);
            msg.buildConnectStatus(3);
            result = this.incomingQueue.insertItem(LIST_INSERT.BACK, msg);
            if ((result & 0xffff) !== 1 && msg !== 0) {
              result = msg.destroy(1);
            }
            result = this.unlockQueues();
            pc = 0x4413c1; break;
          case 0x4413c1:
            pollCount = 0;
            if (this.isRunning === 0) { pc = 0x441564; break; }
            pc = 0x441417; break;
          case 0x441417:
            if (this.lockQueues() === 0) { pc = 0x4414ba; break; }
            msg = this.outgoingQueue.moveFirst();
            if (msg === 0) { pc = 0x4414a0; break; }
            pc = 0x441443; break;
          case 0x441443:
            if ((ntohs(this.secondaryServerAddress.sinPort) & 0xffff) === 0) { pc = 0x441a7b; break; }
            if (this.sendToSecondaryServer(msg, 0) !== 0) { pc = 0x441a8f; break; }
            pc = 0x441467; break;
          case 0x441467:
            appendErrorLog("Send Failed", msg.getMessageType());
            this.outgoingQueue.removeCurrent();
            if (msg !== 0) {
              msg.destroy(1);
            }
            msg = 0;
            pc = 0x44149a; break;
          case 0x44149a:
            if (msg !== 0) { pc = 0x441443; break; }
            pc = 0x4414a0; break;
          case 0x4414a0:
            if (receive() !== 0) { pc = 0x4416e3; break; }
            pc = 0x4414b3; break;
          case 0x4414b3:
            this.unlockQueues();
            pc = 0x4414ba; break;
          case 0x4414ba: {
            Sleep(0x64);
            const now = readTickCount();
            if ((now | 0) <= ((lastKeepAlive + 0x1d4c0) | 0)) { pc = 0x441552; break; }
            peer = this.peerList.moveFirst();
            if (peer !== 0) { pc = 0x44176a; break; }
            pc = 0x4414e8; break;
          }
          case 0x4414e8:
            lastKeepAlive = readTickCount() | 0;
            msg = new CDatagram().initDatagram();
            if (msg === 0) { pc = 0x441552; break; }
            msg.buildKeepalive();
            if ((ntohs(this.secondaryServerAddress.sinPort) & 0xffff) !== 0) {
              this.sendToSecondaryServer(msg, 0);
            } else {
              this.sendToPeers(msg, 0);
            }
            if (msg !== 0) {
              msg.destroy(1);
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
            if (receive() !== 0) { pc = 0x44193d; break; }
            if (pollCount > 5 && phase1Ticks < 0x5dc) { pc = 0x4419c1; break; }
            pollCount = (pollCount + 1) | 0;
            pc = 0x4415e5; break;
          case 0x4415e5: {
            this.unlockQueues();
            if (expectedAddrs <= 0) { pc = 0x441646; break; }
            const peerCount = int16(this.peerList.getCount());
            const serverCount = int16(this.serverAddressList.getCount());
            if ((peerCount + serverCount) >= expectedAddrs) { pc = 0x44163f; break; }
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
            msg = new CDatagram().initDatagram();
            if (msg !== 0) {
              msg.buildLicenceUnverified();
              result = this.incomingQueue.insertItem(LIST_INSERT.BACK, msg);
              if ((result & 0xffff) !== 1 && msg !== 0) {
                msg.destroy(1);
              }
            }
            result = this.unlockQueues();
            pc = 0x441564; break;
          // ---------------------------------------------------------------- phase 2: received messages
          case 0x4416e3:
            pc = 0x441701; break;
          case 0x441701:
            if (msg.getMessageType() === DATAGRAM_TYPE.LICENCE_CHECK) { pc = 0x441a27; break; }
            if (msg.getMessageType() !== DATAGRAM_TYPE.LICENCE_REPLY) { pc = 0x44173c; break; }
            this.challengeWord = -1;
            if (msg !== 0) {
              msg.destroy(1);
            }
            pc = 0x441a63; break;
          case 0x44173c:
            result = this.incomingQueue.insertItem(LIST_INSERT.BACK, msg);
            if ((result & 0xffff) === 1) { pc = 0x441a63; break; }
            if (msg === 0) { pc = 0x441a63; break; }
            msg.destroy(1);
            pc = 0x441a63; break;
          case 0x44176a:
            do {
              (peer as CNetAddress).isActive = 0;
              peer = this.peerList.moveNext();
            } while (peer !== 0);
            pc = 0x4414e8; break;
          case 0x441786:
            pollCount = 0;
            if (int16(this.challengeWord) <= -1) { pc = 0x4417ee; break; }
            msg = new CDatagram().initDatagram();
            if (msg === 0) { pc = 0x4417ee; break; }
            // challengeWord is int16; the callee uses 16 bits
            msg.buildLicenceCheckReply(this.challengeWord, this.licenceId);
            msg.setPeerAddress(this.licenceServerAddress);
            this.sendToServer(msg);
            if (msg !== 0) {
              msg.destroy(1);
            }
            pc = 0x4417ee; break;
          case 0x4417ee:
            result = fieldPtr(this, 0x13c);                   // the original's stale return value: &isRunning
            if (this.isRunning === 0) { pc = 0x441564; break; }
            pc = 0x441417; break;
          // ---------------------------------------------------------------- phase 1: server request / host cycling
          case 0x4417ff: {
            hostRetry = (hostRetry + 1) | 0;
            if (expectedAddrs >= 1) { pc = 0x44189d; break; }
            if (hostRetry <= 3) { pc = 0x44189d; break; }
            hostRetry = 0;
            const serverIdx = hostIdx;
            {
              const nextIdx = (hostIdx + 1) | 0;
              serverCount = G.app.getConfig().getServerAddressCount();
              hostIdx = irem32(nextIdx, serverCount, 0x44183b);
            }
            // UNVERIFIED: the original can overflow serverHostName (char[0x100]) here.
            this.serverHostName = G.app.getConfig().getServerAddress(serverIdx);
            if (csbyte(this.serverHostName, 0) < 0x30 || csbyte(this.serverHostName, 0) > 0x39) {
              const hostEnt: any = gethostbyname(this.serverHostName);
              if (hostEnt !== 0) {
                // h_addr_list[0] into sin_addr, as in start()
                memmove(fieldPtr(this.serverAddress, 4), hostEnt.h_addr_list[0], int16(hostEnt.h_length));
              }
            } else {
              this.serverAddress.sinAddr = inet_addr(this.serverHostName) >>> 0;
            }
            pc = 0x44189d; break;
          }
          case 0x44189d:
            msg = new CDatagram().initDatagram();
            if (msg !== 0) {
              resendCounter = 0;
              msg.buildDiscoveryRequest();
              this.sendToServer(msg);
              if (msg !== 0) {
                msg.destroy(1);
              }
            }
            if (!ult(phase1Ticks, 0x5dc)) { pc = 0x4415bc; break; }
            msg = new CDatagram().initDatagram();
            if (msg === 0) { pc = 0x4415bc; break; }
            msg.buildConnectStatus(0);
            result = this.incomingQueue.insertItem(LIST_INSERT.BACK, msg);
            if ((result & 0xffff) === 1) { pc = 0x4415bc; break; }
            pc = 0x4419a9; break;
          case 0x44193d: {
            const msgType = msg.getMessageType();
            if (msgType === DATAGRAM_TYPE.DISCOVERY_COUNTS) {
              const counts = msg.readDiscoveryCounts();
              if (counts === null) { pc = 0x4419a9; break; }
              expectedAddrs = (counts.peerCount + counts.serverCount) | 0;
              pc = 0x4419a9; break;
            }
            if (msgType === DATAGRAM_TYPE.DISCOVERY_PEER) {
              this.addPeerAddressFromMessage(msg);
              pc = 0x4415bc; break;
            }
            if (msgType === DATAGRAM_TYPE.DISCOVERY_SERVER) {
              this.addServerAddressFromMessage(msg);
              pc = 0x4415bc; break;
            }
            result = this.incomingQueue.insertItem(LIST_INSERT.BACK, msg);
            if ((result & 0xffff) === 1) { pc = 0x4415bc; break; }
            pc = 0x4419a9; break;
          }
          case 0x4419a9:
            if (msg === 0) { pc = 0x4415bc; break; }
            msg.destroy(1);
            pc = 0x4415bc; break;
          case 0x4419c1:
            msg = new CDatagram().initDatagram();
            if (msg === 0) { pc = 0x4415e5; break; }
            pollCount = 0;
            msg.buildConnectStatus(0);
            result = this.incomingQueue.insertItem(LIST_INSERT.BACK, msg);
            if ((result & 0xffff) === 1) { pc = 0x4415e5; break; }
            if (msg === 0) { pc = 0x4415e5; break; }
            msg.destroy(1);
            pc = 0x4415e5; break;
          // ---------------------------------------------------------------- phase 2: message 0x16
          case 0x441a27:
            const challengeWord = msg.readLicenceCheck();
            if (challengeWord !== null) {
              this.challengeWord = challengeWord;
            }
            msg.buildLicenceCheckReply(this.challengeWord, this.licenceId);
            msg.setPeerAddress(this.licenceServerAddress);
            this.sendToServer(msg);
            if (msg !== 0) {
              msg.destroy(1);
            }
            pc = 0x441a63; break;
          case 0x441a63:
            if (receive() !== 0) { pc = 0x441701; break; }
            pc = 0x4414b3; break;
          // ---------------------------------------------------------------- phase 2: outgoing queue, no broadcast port
          case 0x441a7b:
            if (this.sendToPeers(msg, 0) === 0) { pc = 0x441467; break; }
            pc = 0x441a8f; break;
          case 0x441a8f:
            this.outgoingQueue.removeCurrent();
            if (msg !== 0) {
              msg.destroy(1);
            }
            msg = this.outgoingQueue.moveFirst();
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
    sendToPeers(message: CDatagram, firstPeerOnly: number) {
      const peerAddr = new SockAddrIn();
      let peer: CNetAddress | 0 = 0;
      let result = message.getMessageType();
      let pc;
      if (result === DATAGRAM_TYPE.JOIN_REQUEST || result === 2 || result === 3 ||
          result === DATAGRAM_TYPE.LOBBY_JOIN || result === DATAGRAM_TYPE.LOBBY_LEAVE ||
          result === DATAGRAM_TYPE.LOBBY_PLAYER || result === DATAGRAM_TYPE.LOBBY_CHAT ||
          result === DATAGRAM_TYPE.LOBBY_ACK) {
        pc = 0x441b20;
      } else if (result === DATAGRAM_TYPE.GAME_STARTED) {
        pc = 0x441b46;
      } else if (result === DATAGRAM_TYPE.SERVER_LOGIN || result === DATAGRAM_TYPE.SERVER_PRESENCE ||
                 result === DATAGRAM_TYPE.LIST_RECORD || result === DATAGRAM_TYPE.LIST_REMOVE ||
                 result === DATAGRAM_TYPE.GAME_REGISTERED || result === DATAGRAM_TYPE.GAME_ANNOUNCE ||
                 result === DATAGRAM_TYPE.SERVER_ACK) {
        pc = 0x441b7a;
      } else {
        pc = 0x441bc4;
      }
      for (;;) {
        switch (pc) {
          case 0x441b20: {
            // the address stored in the message
            message.copyPeerAddressTo(peerAddr);
            result = ntohs(peerAddr.sinPort);
            if ((result & 0xffff) !== 0) { pc = 0x441b92; break; }
            pc = 0x441b38;
            break;
          }
          case 0x441b38:
            return 1;
          case 0x441b46: {
            const len = message.getPayloadLength();
            const buf = message.getPayloadBytes();
            result = sendto(this.socket, buf, len, 0, this.licenceServerAddress, 0x10);
            const messageLength = message.getPayloadLength();
            if ((result | 0) === (messageLength | 0)) { pc = 0x441b38; break; }
            pc = 0x441c10;
            break;
          }
          case 0x441b7a: {
            message.copyPeerAddressTo(peerAddr);
            result = ntohs(peerAddr.sinPort);
            if ((result & 0xffff) === 0) { pc = 0x441b38; break; }
            pc = 0x441b92;
            break;
          }
          case 0x441b92: {
            const len = message.getPayloadLength();
            const buf = message.getPayloadBytes();
            result = sendto(this.socket, buf, len, 0, peerAddr, 0x10);
            const messageLength = message.getPayloadLength();
            if ((result | 0) === (messageLength | 0)) { pc = 0x441b38; break; }
            pc = 0x441c10;
            break;
          }
          case 0x441bc4:
            peer = this.peerList.moveFirst();
            if (peer === 0) { pc = 0x441b38; break; }
            pc = 0x441be4;
            break;
          case 0x441be4: {
            const len = message.getPayloadLength();
            const buf = message.getPayloadBytes();
            // the peer item's SOCKADDR_IN part
            result = sendto(this.socket, buf, len, 0, fieldPtr(peer, 8), 0x10);
            const messageLength = message.getPayloadLength();
            if ((result | 0) === (messageLength | 0)) { pc = 0x441c1b; break; }
            pc = 0x441c10;
            break;
          }
          case 0x441c10:
            return 0;
          case 0x441c1b:
            if (firstPeerOnly !== 0) { pc = 0x441b38; break; }
            peer = this.peerList.moveNext();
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
    sendToSecondaryServer(message: CDatagram, unused1: number) {
      const addr = new SockAddrIn();
      let result = message.getMessageType();
      let pc;
      if (result === 3) {
        pc = 0x441c7c;
      } else if (result === DATAGRAM_TYPE.LOBBY_JOIN || result === DATAGRAM_TYPE.LOBBY_LEAVE ||
                 result === DATAGRAM_TYPE.LOBBY_PLAYER || result === DATAGRAM_TYPE.LOBBY_CHAT ||
                 result === DATAGRAM_TYPE.LOBBY_ACK) {
        pc = 0x441c9d;
      } else if (result === DATAGRAM_TYPE.GAME_STARTED) {
        pc = 0x441cee;
      } else {
        pc = 0x441d23;
      }
      for (;;) {
        switch (pc) {
          case 0x441c7c:
            result = ntohs(this.secondaryServerAddress.sinPort);
            if ((result & 0xffff) !== 0) { pc = 0x441d37; break; }
            pc = 0x441c90;
            break;
          case 0x441c90:
            return 1;
          case 0x441c9d: {
            memmove(addr, this.secondaryServerAddress, 0x10);
            addr.sinPort = htons(0x31df) & 0xffff;
            const len = message.getPayloadLength();
            const buf = message.getPayloadBytes();
            result = sendto(this.socket, buf, len, 0, addr, 0x10);
            const messageLength = message.getPayloadLength();
            if ((result | 0) === (messageLength | 0)) { pc = 0x441c90; break; }
            pc = 0x441d6a;
            break;
          }
          case 0x441cee: {
            const len = message.getPayloadLength();
            const buf = message.getPayloadBytes();
            result = sendto(this.socket, buf, len, 0, this.licenceServerAddress, 0x10);
            const messageLength = message.getPayloadLength();
            if ((result | 0) === (messageLength | 0)) { pc = 0x441c90; break; }
            pc = 0x441d6a;
            break;
          }
          case 0x441d23:
            result = ntohs(this.secondaryServerAddress.sinPort);
            if ((result & 0xffff) === 0) { pc = 0x441c90; break; }
            pc = 0x441d37;
            break;
          case 0x441d37: {
            const len = message.getPayloadLength();
            const buf = message.getPayloadBytes();
            result = sendto(this.socket, buf, len, 0, this.secondaryServerAddress, 0x10);
            const messageLength = message.getPayloadLength();
            if ((result | 0) === (messageLength | 0)) { pc = 0x441c90; break; }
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
    sendToServer(message: CDatagram) {
      const addr = new SockAddrIn();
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
        result = sendto(this.socket, buf, len, 0, addr, 0x10);
        const messageLength = message.getPayloadLength();
        if ((result | 0) !== (messageLength | 0)) {
          return 0;
        }
        return 1;
      }
      const len = message.getPayloadLength();
      const buf = message.getPayloadBytes();
      result = sendto(this.socket, buf, len, 0, this.serverAddress, 0x10);
      const messageLength = message.getPayloadLength();
      if ((result | 0) === (messageLength | 0)) {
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
      let msg: any = 0;                         // the current CDatagram
      // Receives the next datagram into msg (left as it was when nothing arrives); returns 1 if one arrived.
      const receive = () => {
        const datagram = this.receiveDatagram();
        if (datagram === 0) {
          return 0;
        }
        msg = datagram;
        return 1;
      };
      let waiting = 0;
      const packetQueue = G.app.getPacketQueue();
      let result: any = packetQueue;
      if (this.isRunning === 0) {
        return result;
      }
      result = packetQueue.isConnected();
      if (result !== 0) {
        msg = new CDatagram().initDatagram();
        result = msg;
        if (msg !== 0) {
          msg.buildServerPresence(0);
          result = packetQueue.enqueuePacket(msg);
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
        msg = result;
        if (result !== 0) {
          result = ntohs(this.secondaryServerAddress.sinPort);
          if ((result & 0xffff) !== 0) {
            result = this.sendToSecondaryServer(msg, 0);
          } else {
            result = msg.getMessageType();
            if (result === 0 || result === 2 || result === 3) {
              result = this.sendToPeers(msg, 1);
            } else {
              result = this.sendToPeers(msg, 0);
            }
          }
          if (result !== 0) {
            result = outQueue.removeCurrent();
            if (msg !== 0) {
              result = msg.destroy(1);
            }
          }
        }
        if (done === 0) {
          msg = new CDatagram().initDatagram();
          result = msg;
          if (msg !== 0) {
            msg.buildLogout(this.licenceId, this.sessionId);
            result = msg.setPeerAddress(licenceAddr);
            result = this.sendToServer(msg);
            if (msg !== 0) {
              result = msg.destroy(1);
            }
          } else {
            done = 1;
          }
        }
        result = packetQueue.updateQueue();
        let sleepCount = 0;
        if (done === 0) {
          for (;;) {
            waiting = (done === 0) ? 1 : 0;
            if (waiting !== 0) {
              result = receive();
              if (result !== 0) {
                result = msg.getMessageType();
                if (result === DATAGRAM_TYPE.LOGOUT_ACK) {
                  done = 1;
                  if (msg !== 0) {
                    result = msg.destroy(done);
                  }
                  continue;
                }
                result = msg.getMessageType();
                if (result === DATAGRAM_TYPE.SERVER_PRESENCE) {
                  result = packetQueue.handleServerReply(msg);
                  continue;
                }
                if (msg !== 0) {
                  result = msg.destroy(1);
                }
                continue;
              }
            }
            // UNVERIFIED: Sleep returns nothing; in the original the return value after it is whatever the API left.
            // The previous value is kept here (no caller reads the result).
            Sleep(0x64);
            sleepCount = (sleepCount + 1) | 0;
            if (uge(sleepCount, 5)) break;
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
    queueOutgoingMessage(message: CDatagram) {
      let result = this.lockQueues();
      if (result === 0) {
        return 0;
      }
      result = this.outgoingQueue.insertItem(LIST_INSERT.BACK, message);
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
    // isActive flag and re-inserts it in the peer list. (The original stores the datagram through a pointer and
    // returns 1.)
    /** Receives one UDP datagram as a new CDatagram (acking 0x78-0x7f, updating peers on 0x65); it, or 0. */
    receiveDatagram(): CDatagram | 0 {
      const fromLen = localRef(0x10);
      const fromAddr = new SockAddrIn();                   // sender address
      const recvBuf = new Uint8Array(0x100);
      const result = recvfrom(this.socket, recvBuf, 0xff, 0, fromAddr, fromLen);
      const recvLen = result | 0;
      if (recvLen <= 0) {
        return 0;
      }
      const datagram = new CDatagram().initDatagram();
      datagram.loadRawPayload(recvBuf, recvLen);
      datagram.setPeerAddress(fromAddr);
      if (datagram.getMessageType() !== DATAGRAM_TYPE.PEER_STATUS) {
        if ((datagram.getMessageType() | 0) < DATAGRAM_TYPE.SERVER_LOGIN) return datagram;
        if ((datagram.getMessageType() | 0) > DATAGRAM_TYPE.GAME_ANNOUNCE_WITH_HOST) return datagram;
        if ((datagram.getMessageType() | 0) === DATAGRAM_TYPE.SERVER_ACK) return datagram;
        // UNVERIFIED: readServerSequence returns nothing when the payload is shorter than 6 bytes; the original
        // then sends stack garbage, the port sends 0.
        const sequence = datagram.readServerSequence() ?? 0;
        const ack = new CDatagram().initDatagram();
        if (ack === 0) return datagram;
        ack.buildServerAck(sequence);
        const len = ack.getPayloadLength();
        const buf = ack.getPayloadBytes();
        sendto(this.socket, buf, len, 0, fromAddr, 0x10);
        if (ack !== 0) {
          ack.destroy(1);
        }
        return datagram;
      }
      const peers = this.peerList;
      let sender = peers.moveFirst();
      if (sender === 0) return datagram;
      for (;;) {
        if ((sender.sinPort & 0xffff) === (fromAddr.sinPort & 0xffff) && (sender.sinAddr | 0) === (fromAddr.sinAddr | 0)) {
          break;
        }
        sender = peers.moveNext();
        if (sender === 0) return datagram;
      }
      // The flag and level keep 0 and 0x7530 when the message is too short.
      const peerState = datagram.readPeerStatus() ?? { flag: 0, level: 0x7530 };
      if (int16(peerState.level) > highInt16(G.versionAndUnlicensedFlag) || int16(peerState.flag) !== 1) {
        sender.isActive = 0;
        return datagram;
      }
      sender.isActive = 1;
      const peers2 = this.peerList;
      peers2.removeCurrent();
      let peer = peers2.moveFirst();
      if (peer !== 0 && peer.isActive !== 0) {
        do {
          peer = peers2.moveNext();
          if (peer === 0) break;
        } while (peer.isActive !== 0);
      }
      if (peer === 0) {
        this.peerList.insertItem(LIST_INSERT.BACK, sender);
        return datagram;
      }
      this.peerList.insertItem(LIST_INSERT.BEFORE, sender);
      return datagram;
    }
}

