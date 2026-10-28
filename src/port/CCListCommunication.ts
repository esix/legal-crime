// UDP communication with the list server and with peers: owns the socket and a receive thread, an outgoing
// and an incoming message queue guarded by a mutex, the list of server addresses and the peer list, and runs the
// licence handshake. Messages are CDatagram objects.
// See also: CListServerLink (reliable sends), application/listServer.ts (dispatch), the network map in
// CGameCommunication.ts.
// Original: size 0x194, no vtable.
// <imports>
import { G } from "../runtime/globals.ts";
import { initLayout } from "../runtime/layouts.ts";
import { cbyte, fieldPtr, highInt16, int16, irem32, localRef, setLo16, uge, ult } from "../runtime/mem.ts";
import { CloseHandle, CreateMutexA, GetLastError, ReleaseMutex, Sleep, WSACleanup, WaitForSingleObject, bind, closesocket, gethostbyname, htons, inet_addr, ntohs, recvfrom, sendto } from "../runtime/win32.ts";
import { modularExponentiate } from "./bigNumber.ts";
import { CDatagram, CNetAddress, CONNECT_STATUS, DATAGRAM_TYPE, LICENCE_STATUS, SockAddrIn } from "./classes.ts";
import { cString, crtBeginThread, memmove, memset } from "./crt.ts";
import { TextFile } from "./gameFiles.ts";
import { readTickCount } from "./gameTime.ts";
import { LIST_INSERT } from "./ids.ts";
import { AF_INET, isDottedQuad, listCommReceiveThreadMain, lookupLocalHost, NET_PORT, resolveHostInto, setSocketNonBlocking, startUdpSocket } from "./sockets.ts";
import type { HostEnt } from "./sockets.ts";
import { appendErrorLog } from "./textLog.ts";
import type { CList } from "./classes.ts";
// </imports>

// Timings, in ms (Sleep, the mutex wait, the keep-alive period).
const MUTEX_WAIT_MS = 2500;
const STOP_WAIT_MS = 5000;
const POLL_SLEEP_MS = 100;                // one poll of the receive thread and of stop()
const HANDSHAKE_SLEEP_MS = 200;           // one wait step of the licence handshake
const KEEPALIVE_PERIOD_MS = 120000;       // the KEEPALIVE to the peers or the secondary server
// Server discovery (the receive thread's phase 1) gives up after this many polls of POLL_SLEEP_MS (150 s).
const DISCOVERY_POLLS = 1500;

// The licence check. Licence ids below LICENCE_ID_FIRST_CHECKED skip the LCData.bin checksum; the checksum of the
// first five licence words is taken modulo LICENCE_CHECKSUM_MODULUS and compared with the sixth; a challenge is
// answered with modularExponentiate(challenge, licence words, LICENCE_MODULUS). CLicenceScreen applies the same two
// first constants to the licence the player types in.
export const LICENCE_ID_FIRST_CHECKED = 2500;
export const LICENCE_CHECKSUM_MODULUS = 12345;
const LICENCE_MODULUS = 0x78b9aa25;

// sendToServer sends these two type ranges (the licence server's replies and handshake) to the message's own address.
const LICENCE_REPLY_TYPES_FIRST = 0x14;
const LICENCE_REPLY_TYPES_LAST = DATAGRAM_TYPE.LOGOUT_ACK;
const LICENCE_HANDSHAKE_TYPES_FIRST = DATAGRAM_TYPE.LICENCE_RESPONSE;
const LICENCE_HANDSHAKE_TYPES_LAST = DATAGRAM_TYPE.LICENCE_CHALLENGE;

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
    // The port is NET_PORT.LIST_SERVER at every allocation.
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
      // (the original drains the list with an inline loop: the calls of CList.deleteAllItems)
      this.outgoingQueue.deleteAllItems();
      this.incomingQueue.deleteAllItems();
      const sock = this.socket;
      if (sock !== -1) {
        closesocket(sock);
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
    // The message carries (host, port). Returns the result of the last call (no caller reads it).
    /** Adds the server address in the message to the server address list if new; frees the message. */
    addServerAddressFromMessage(message: CDatagram) {
      return addAddressIfNew(this.serverAddressList, message, message.readDiscoveryServer());
    }

    // Original: sub_4402e0 at 0x4402e0
    // The same as addServerAddressFromMessage, but the message carries (name, host, port) and the item goes to the
    // peer list. Returns the result of the last call (no caller reads it).
    /** Adds the peer address in the message to the peer list if new; frees the message. */
    addPeerAddressFromMessage(message: CDatagram) {
      return addAddressIfNew(this.peerList, message, message.readDiscoveryPeer());
    }

    // Original: sub_4405f8 at 0x4405f8
    // Called once, from the receive thread. Reads "LCData.bin" ("%ld \n %lu \n %lu \n %lu \n %lu \n %lu \n %lu")
    // into licenceId and six local dwords, then runs the licence handshake against the server addresses, posting
    // its progress and outcome to the incoming queue under the mutex:
    // - for each server address (CONNECT_STATUS TRYING_ANOTHER_SERVER when moving on), up to 10 tries: send the
    //   LICENCE_REQUEST (stage 0) or LICENCE_RESPONSE (stages 1 and 2), then wait for replies in steps of
    //   HANDSHAKE_SLEEP_MS (CONNECT_STATUS AUTHENTICATING now and then);
    // - a LICENCE_CHALLENGE is answered at once (stage 1); a LICENCE_REPLY ends the handshake (OK; IN_USE posts
    //   LICENCE_IN_USE) or makes it wait for the final reply (PENDING: stage 2); any other message is forwarded;
    // - a bad checksum, a failed challenge or reply posts LICENCE_INVALID; no address left posts LICENCE_UNVERIFIED.
    // Without the file: copies the first server address to licenceServerAddress and sets the low word of
    // G.versionAndUnlicensedFlag (the unlicensed flag) to 1.
    // (The original returns the result of its last call; the caller does not read it.)
    /** Reads LCData.bin and runs the licence handshake against the server addresses. */
    runLicenceHandshake(): void {
      let status = 0;                                       // the status word of the last LICENCE_CHALLENGE / LICENCE_REPLY
      let stage = 0;
      let challenge = 0;                                    // the challenge of the last LICENCE_CHALLENGE
      let response = 0;
      const licenceWords = new Int32Array(6);                   // six dwords written by fscanf
      let msg: any = 0;                         // the current CDatagram, or 0 (any: receive() below assigns it, out of TS's narrowing)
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
      // Set when a LICENCE_CHALLENGE was answered: ends the current wait loop so the response is sent at once.
      let hasResponse = 0;
      const licenceFile = TextFile.open("LCData.bin");
      if (licenceFile === null) {
        addrItem = this.serverAddressList.moveFirst();
        if (addrItem !== 0) {
          // The original copies 16 bytes of the CNetAddress item: its family/port/address fields go into
          // sin_family/sin_port/sin_addr, and its 8 never-written trailing bytes land in sin_zero (zeroed here).
          // Divergence: in the original those heap bytes are whatever operator new left there.
          memmove(this.licenceServerAddress, fieldPtr(addrItem, 8), 8);
          this.licenceServerAddress.sinZero.fill(0);              // sin_zero
        }
        G.versionAndUnlicensedFlag = setLo16(G.versionAndUnlicensedFlag, 1);
        return;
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
      if ((this.licenceId | 0) >= LICENCE_ID_FIRST_CHECKED) {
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
        const sumMod = (checksum >>> 0) % LICENCE_CHECKSUM_MODULUS;
        checksum = sumMod;
        if (sumMod !== (licenceWords[5] >>> 0)) {
          msg = new CDatagram().initDatagram();
          msg.buildLicenceInvalid();                                // no null check
          this.postAndFinish(msg);
          return;
        }
      }
      addrItem = this.serverAddressList.moveFirst();
      if (addrItem === 0) {
        this.postUnverifiedAndFinish();
        return;
      }
      // ---- each server address
      for (;;) {
        // Same 16-byte copy as above: address fields field-wise, the trailing 8 bytes zeroed into sin_zero.
        // Divergence: in the original those heap bytes are whatever operator new left there.
        memmove(this.licenceServerAddress, fieldPtr(addrItem, 8), 8);
        this.licenceServerAddress.sinZero.fill(0);            // sin_zero
        retryCount = 0;
        // ---- each try at this address
        for (;;) {
          waitCount = 0;
          msg = new CDatagram().initDatagram();
          if (msg !== 0) {
            if (stage === 0) {
              msg.buildLicenceRequest(this.licenceId);
              msg.setPeerAddress(this.licenceServerAddress);
            } else if (stage === 1 || stage === 2) {
              msg.buildLicenceResponse(this.licenceId, challenge, response);
              msg.setPeerAddress(this.licenceServerAddress);
            }
            this.sendToServer(msg);
            if (msg !== 0) {
              msg.destroy(1);
            }
            hasResponse = 0;
            // ---- wait for the replies
            for (;;) {
              // handle every message received (until a challenge was answered)
              // Original bug: receive() runs before the hasResponse test, so after an answered challenge the next
              // datagram is received and then dropped (never handled nor deleted).
              while (receive() !== 0 && hasResponse === 0) {
                const type = msg.getMessageType();
                if (type === DATAGRAM_TYPE.LICENCE_CHALLENGE) {
                  const challengeReply = msg.readLicenceChallenge();
                  if (challengeReply === null) {
                    msg.buildLicenceInvalid();
                    this.postAndFinish(msg);
                    return;
                  }
                  status = challengeReply.status;
                  challenge = challengeReply.challenge;
                  if ((status & 0xffff) !== 0) {
                    msg.buildLicenceInvalid();
                    this.postAndFinish(msg);
                    return;
                  }
                  hasResponse = 1;
                  stage = 1;
                  response = modularExponentiate(challenge, licenceWords, LICENCE_MODULUS);
                } else if (type === DATAGRAM_TYPE.LICENCE_REPLY) {
                  const loginReply = msg.readLicenceReply();
                  let statusWord = -1;                      // a reply that does not parse is invalid
                  if (loginReply !== null) {
                    status = loginReply.status;
                    this.clientId = loginReply.clientId;
                    this.sessionId = loginReply.sessionId;
                    statusWord = int16(status);
                    if (statusWord === LICENCE_STATUS.OK) {
                      if (msg !== 0) {
                        msg.destroy(1);
                      }
                      return;
                    }
                    if (statusWord === LICENCE_STATUS.IN_USE) {
                      msg.buildLicenceInUse();
                      this.postAndFinish(msg);
                      return;
                    }
                  }
                  if (statusWord !== LICENCE_STATUS.PENDING) {
                    msg.buildLicenceInvalid();
                    this.postAndFinish(msg);
                    return;
                  }
                  stage = 2;
                  waitCount = 0;
                  retryCount = 0;
                  if (msg !== 0) {
                    msg.destroy(1);
                  }
                } else {
                  this.postIfLocked(msg);
                }
              }
              Sleep(HANDSHAKE_SLEEP_MS);
              if (stage === 2) {
                waitCount = (waitCount + 1) | 0;
                if (((waitCount % 10) | 0) === 5) {
                  msg = new CDatagram().initDatagram();
                  if (msg !== 0) {
                    msg.buildConnectStatus(CONNECT_STATUS.AUTHENTICATING);
                    this.postIfLocked(msg);
                  }
                }
              } else {
                waitCount = (waitCount + 0xa) | 0;
              }
              if ((waitCount) >= 0x64) break;
              if (hasResponse !== 0) break;
            }
          }
          // ---- the next try
          retryCount = (retryCount + 1) | 0;
          if (((retryCount % 4) | 0) === 2) {
            msg = new CDatagram().initDatagram();
            if (msg !== 0) {
              msg.buildConnectStatus(CONNECT_STATUS.AUTHENTICATING);
              this.postIfLocked(msg);
            }
          }
          if ((retryCount) >= 0xa) break;
        }
        // ---- the next server address
        addrItem = this.serverAddressList.moveNext();
        if (addrItem !== 0) {
          msg = new CDatagram().initDatagram();
          if (msg !== 0) {
            msg.buildConnectStatus(CONNECT_STATUS.TRYING_ANOTHER_SERVER);
            this.postIfLocked(msg);
          }
        }
        if (addrItem === 0) {
          this.postUnverifiedAndFinish();
          return;
        }
      }
    }

    // The handshake's end with a message for the screens: waits for the mutex as long as it takes, then queues msg on
    // the incoming queue (an insert failure is not checked) and releases the mutex.
    postAndFinish(msg: CDatagram) {
      let locked;
      do {
        locked = this.lockQueues();
      } while (locked === 0);
      this.incomingQueue.insertItem(LIST_INSERT.BACK, msg);
      this.unlockQueues();
    }

    // The same with a new LICENCE_UNVERIFIED message (no server address answered); the message is not NULL-tested.
    postUnverifiedAndFinish() {
      const msg = new CDatagram().initDatagram();
      msg.buildLicenceUnverified();                              // no null check
      this.postAndFinish(msg);
    }

    // Queues msg on the incoming queue when the mutex can be taken (deleting it if the insert fails); else deletes it.
    postIfLocked(msg: CDatagram) {
      if (this.lockQueues() !== 0) {
        const inserted = this.incomingQueue.insertItem(LIST_INSERT.BACK, msg);
        if ((inserted & 0xffff) !== 1 && (msg as CDatagram | 0) !== 0) {
          msg.destroy(1);
        }
        this.unlockQueues();
      } else if ((msg as CDatagram | 0) !== 0) {
        msg.destroy(1);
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
    // WSAStartup(1.1), creates the UDP socket, binds it to local port NET_PORT.LIST_CLIENT, resolves the server address
    // (from serverHostName / serverPort) and the secondary address (the config's local address, port
    // NET_PORT.LOCAL_LIST_SERVER, also added
    // to the peer list), makes the socket non-blocking and starts the receive thread.
    // Returns 0 on success (or when the socket already exists), 1..6 for the failure points.
    /** Starts Winsock, binds the UDP socket, resolves server addresses, starts receive thread. */
    start() {
      // WSADATA as a raw buffer
      const wsaData = new Uint8Array(0x190);
      const localAddr = new SockAddrIn();
      if ((this.socket | 0) !== -1) {
        return 0;
      }
      const status = startUdpSocket(this, wsaData);
      if (status !== 0) {
        return status;
      }
      localAddr.sinFamily = AF_INET;
      // (the local host is looked up only to fail early; its address is not used)
      if (lookupLocalHost() === 0) {
        closesocket(this.socket);
        WSACleanup();
        return 3;
      }
      let result: number;
      localAddr.sinAddr = 0;                                 // INADDR_ANY
      // Divergence: sin_zero is never written (stack garbage in the original); it stays 0 from zeroInit.
      let port: number = NET_PORT.LIST_CLIENT;
      let isBound = 0;
      do {
        localAddr.sinPort = htons(port) & 0xffff;
        result = bind(this.socket, localAddr, 0x10);
        if (result === 0) {
          isBound = 1;
        }
        port = setLo16(port, port + 1);
        if ((isBound & 0xffff) !== 0) break;
      } while ((port & 0xffff) < NET_PORT.LIST_CLIENT + 1);
      // The failure exits after the socket exists: close it, clean up Winsock and return the failure code.
      const closeAndFail = (code: number) => {
        closesocket(this.socket);
        WSACleanup();
        this.socket = -1;
        return code;
      };
      if ((isBound & 0xffff) === 0) {
        return closeAndFail(6);
      }
      if (resolveHostInto(this.serverAddress, this.serverHostName) === 0) {
        return closeAndFail(4);
      }
      this.serverAddress.sinPort = htons(this.serverPort) & 0xffff;
      const secondaryHost = G.app.getConfig().getLocalAddress();   // the config's local address string
      if (cbyte(secondaryHost, 0) !== 0) {
        if (resolveHostInto(this.secondaryServerAddress, secondaryHost) === 0) {
          return closeAndFail(4);
        }
        this.secondaryServerAddress.sinPort = htons(NET_PORT.LOCAL_LIST_SERVER) & 0xffff;
        const peerAddr = new CNetAddress().initNetAddress();
        if ((peerAddr as CNetAddress | 0) !== 0) {
          result = peerAddr.resolveAddress(secondaryHost, NET_PORT.LOCAL_LIST_SERVER);
          let inserted = false;
          if (result !== 0) {
            result = this.peerList.insertItem(LIST_INSERT.FRONT, peerAddr);
            inserted = (result & 0xffff) === 1;
          }
          if (!inserted) {
            peerAddr.destroy(1);
          }
        }
      }
      result = setSocketNonBlocking(this.socket);
      if ((result | 0) === -1) {
        return closeAndFail(5);
      }
      // address of the thread procedure
      result = crtBeginThread(listCommReceiveThreadMain, 0, this);
      this.receiveThread = result;
      if ((result | 0) === -1) {
        return closeAndFail(6);
      }
      return 0;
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
        if (WaitForSingleObject(mutex, MUTEX_WAIT_MS) === 0) {
          return 1;
        }
      }
      return 0;
    }

    // Original: sub_4412e3 at 0x4412e3
    // Phase 1 (up to DISCOVERY_POLLS polls with Sleep(POLL_SLEEP_MS)): receives messages, handles DISCOVERY_COUNTS
    // (peer/server counts), DISCOVERY_PEER (addPeerAddressFromMessage) and DISCOVERY_SERVER
    // (addServerAddressFromMessage), forwards the rest to the incoming queue, and periodically re-sends a
    // DISCOVERY_REQUEST, cycling through the server host list. It ends early once the expected addresses (or, after
    // 150 polls, at least one peer and one server) are known.
    // Phase 2: licence handshake, then the main loop while isRunning: sends the outgoing queue, receives messages
    // (LICENCE_REPLY / LICENCE_CHECK handled locally), keep-alive every KEEPALIVE_PERIOD_MS.
    // (The original returns the last value computed; the caller does not read it.)
    /** Receive-thread body: server discovery, licence check, then send/receive loop. */
    runReceiveThread(): void {
      let discoveryDone = 0;
      let pollCount = 0;
      let phase1Ticks = 0;
      let expectedAddrs = 0;
      let resendCounter = 0x33;                                // above 0x28: the first poll sends the request
      let hostRetry = 0;
      let lastKeepAlive = -KEEPALIVE_PERIOD_MS;                // so the first keep-alive is due at once
      let msg: any = 0;                         // the current CDatagram, or 0 (any: receive() below assigns it, out of TS's narrowing)
      // Receives the next datagram into msg (left as it was when nothing arrives); returns 1 if one arrived.
      const receive = () => {
        const datagram = this.receiveDatagram();
        if (datagram === 0) {
          return 0;
        }
        msg = datagram;
        return 1;
      };
      const tick = readTickCount();
      let serverCount = G.app.getConfig().getServerAddressCount();
      let hostIdx = irem32(tick, serverCount, 0x441329);
      this.isRunning = 1;
      // ---------------------------------------------------------------- phase 1: server discovery
      for (;;) {
        if (this.lockQueues() !== 0) {
          if (resendCounter > 0x28) {
            // re-send the discovery request; while no counts have arrived, every fourth time to the next server host
            hostRetry = (hostRetry + 1) | 0;
            if (expectedAddrs < 1 && hostRetry > 3) {
              hostRetry = 0;
              const serverIdx = hostIdx;
              {
                const nextIdx = (hostIdx + 1) | 0;
                serverCount = G.app.getConfig().getServerAddressCount();
                hostIdx = irem32(nextIdx, serverCount, 0x44183b);
              }
              // Original bug: the original can overflow serverHostName (char[0x100]) here.
              this.serverHostName = G.app.getConfig().getServerAddress(serverIdx);
              if (!isDottedQuad(this.serverHostName)) {
                const hostEnt = gethostbyname(this.serverHostName) as HostEnt | 0;
                if (hostEnt !== 0) {
                  // h_addr_list[0] into sin_addr, as in start()
                  memmove(fieldPtr(this.serverAddress, 4), hostEnt.h_addr_list[0], int16(hostEnt.h_length));
                }
              } else {
                this.serverAddress.sinAddr = inet_addr(this.serverHostName) >>> 0;
              }
            }
            msg = new CDatagram().initDatagram();
            if (msg !== 0) {
              resendCounter = 0;
              msg.buildDiscoveryRequest();
              this.sendToServer(msg);
              if (msg !== 0) {
                msg.destroy(1);
              }
            }
            if (ult(phase1Ticks, DISCOVERY_POLLS)) {             // always true: the loop ends when it fails
              msg = new CDatagram().initDatagram();
              if (msg !== 0) {
                msg.buildConnectStatus(CONNECT_STATUS.SEARCHING);
                const inserted = this.incomingQueue.insertItem(LIST_INSERT.BACK, msg);
                if ((inserted & 0xffff) !== 1 && msg !== 0) {
                  msg.destroy(1);
                }
              }
            }
          } else {
            resendCounter = (resendCounter + 1) | 0;
          }
          // handle every message received
          while (receive() !== 0) {
            const msgType = msg.getMessageType();
            if (msgType === DATAGRAM_TYPE.DISCOVERY_COUNTS) {
              const counts = msg.readDiscoveryCounts();
              if (counts !== null) {
                expectedAddrs = (counts.peerCount + counts.serverCount) | 0;
              }
              if (msg !== 0) {
                msg.destroy(1);
              }
            } else if (msgType === DATAGRAM_TYPE.DISCOVERY_PEER) {
              this.addPeerAddressFromMessage(msg);
            } else if (msgType === DATAGRAM_TYPE.DISCOVERY_SERVER) {
              this.addServerAddressFromMessage(msg);
            } else {
              const inserted = this.incomingQueue.insertItem(LIST_INSERT.BACK, msg);
              if ((inserted & 0xffff) !== 1 && msg !== 0) {
                msg.destroy(1);
              }
            }
          }
          if (pollCount > 5 && phase1Ticks < DISCOVERY_POLLS) {   // (the second test is always true, as above)
            msg = new CDatagram().initDatagram();
            if (msg !== 0) {
              pollCount = 0;
              msg.buildConnectStatus(CONNECT_STATUS.SEARCHING);
              const inserted = this.incomingQueue.insertItem(LIST_INSERT.BACK, msg);
              if ((inserted & 0xffff) !== 1 && msg !== 0) {
                msg.destroy(1);
              }
            }
          } else {
            pollCount = (pollCount + 1) | 0;
          }
          this.unlockQueues();
          if (expectedAddrs > 0) {
            const peerCount = int16(this.peerList.getCount());
            const serverAddrCount = int16(this.serverAddressList.getCount());
            if ((peerCount + serverAddrCount) >= expectedAddrs) {
              discoveryDone = 1;
            } else if (phase1Ticks > 0x96 && int16(this.peerList.getCount()) > 0 && int16(this.serverAddressList.getCount()) > 0) {
              discoveryDone = 1;
            }
          }
        }
        Sleep(POLL_SLEEP_MS);
        phase1Ticks = (phase1Ticks + 1) | 0;
        if (this.isRunning === 0) break;
        if (discoveryDone !== 0) break;
        if (!ult(phase1Ticks, DISCOVERY_POLLS)) break;
      }
      // ---------------------------------------------------------------- phase 2: no server addresses
      if (int16(this.serverAddressList.getCount()) < 1) {
        if (this.lockQueues() === 0) {
          return;
        }
        msg = new CDatagram().initDatagram();
        if (msg !== 0) {
          msg.buildLicenceUnverified();
          const inserted = this.incomingQueue.insertItem(LIST_INSERT.BACK, msg);
          if ((inserted & 0xffff) !== 1 && msg !== 0) {
            msg.destroy(1);
          }
        }
        this.unlockQueues();
        return;
      }
      // ---------------------------------------------------------------- phase 2: the licence check
      this.runLicenceHandshake();
      msg = new CDatagram().initDatagram();
      if (msg !== 0) {
        let locked;
        do {
          locked = this.lockQueues();
        } while (locked === 0);
        msg.buildConnectStatus(CONNECT_STATUS.REGISTERING);
        const inserted = this.incomingQueue.insertItem(LIST_INSERT.BACK, msg);
        if ((inserted & 0xffff) !== 1 && msg !== 0) {
          msg.destroy(1);
        }
        this.unlockQueues();
      }
      // ---------------------------------------------------------------- phase 2: the main loop
      pollCount = 0;
      if (this.isRunning === 0) {
        return;
      }
      for (;;) {
        if (this.lockQueues() !== 0) {
          // send the outgoing queue (to the secondary server when it has a port, else to the peers); a message that
          // cannot be sent is logged and dropped, and ends the sending for this round
          msg = this.outgoingQueue.moveFirst();
          while (msg !== 0) {
            let sent;
            if ((ntohs(this.secondaryServerAddress.sinPort) & 0xffff) === 0) {
              sent = this.sendToPeers(msg, 0) !== 0;
            } else {
              sent = this.sendToSecondaryServer(msg, 0) !== 0;
            }
            if (sent) {
              this.outgoingQueue.removeCurrent();
              if (msg !== 0) {
                msg.destroy(1);
              }
              msg = this.outgoingQueue.moveFirst();
            } else {
              appendErrorLog("Send Failed", msg.getMessageType());
              this.outgoingQueue.removeCurrent();
              if (msg !== 0) {
                msg.destroy(1);
              }
              msg = 0;
            }
          }
          // handle every message received
          while (receive() !== 0) {
            if (msg.getMessageType() === DATAGRAM_TYPE.LICENCE_CHECK) {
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
            } else if (msg.getMessageType() !== DATAGRAM_TYPE.LICENCE_REPLY) {
              const inserted = this.incomingQueue.insertItem(LIST_INSERT.BACK, msg);
              if ((inserted & 0xffff) !== 1 && msg !== 0) {
                msg.destroy(1);
              }
            } else {
              this.challengeWord = -1;
              if (msg !== 0) {
                msg.destroy(1);
              }
            }
          }
          this.unlockQueues();
        }
        Sleep(POLL_SLEEP_MS);
        const now = readTickCount();
        if ((now | 0) > ((lastKeepAlive + KEEPALIVE_PERIOD_MS) | 0)) {
          // the keep-alive: every peer is marked inactive until its next PEER_STATUS
          let peer = this.peerList.moveFirst();
          while (peer !== 0) {
            peer.isActive = 0;
            peer = this.peerList.moveNext();
          }
          lastKeepAlive = readTickCount() | 0;
          msg = new CDatagram().initDatagram();
          if (msg !== 0) {
            msg.buildKeepalive();
            if ((ntohs(this.secondaryServerAddress.sinPort) & 0xffff) !== 0) {
              this.sendToSecondaryServer(msg, 0);
            } else {
              this.sendToPeers(msg, 0);
            }
            if (msg !== 0) {
              msg.destroy(1);
            }
          }
        }
        if (pollCount > 5) {
          // every sixth round: answer the last licence check again
          pollCount = 0;
          if (int16(this.challengeWord) > -1) {
            msg = new CDatagram().initDatagram();
            if (msg !== 0) {
              // challengeWord is int16; the callee uses 16 bits
              msg.buildLicenceCheckReply(this.challengeWord, this.licenceId);
              msg.setPeerAddress(this.licenceServerAddress);
              this.sendToServer(msg);
              if (msg !== 0) {
                msg.destroy(1);
              }
            }
          }
        } else {
          pollCount = (pollCount + 1) | 0;
        }
        if (this.isRunning === 0) {
          return;
        }
      }
    }

    // Sends the whole message to address `to` with sendto: 1 when sendto reports the message's length, else 0. (Not
    // an original function: the step every destination of the three send methods below repeats.)
    sendWhole(message: CDatagram, to: SockAddrIn | Uint8Array | Int8Array | ReturnType<typeof fieldPtr>) {
      const len = message.getPayloadLength();
      const buf = message.getPayloadBytes();
      const sent = sendto(this.socket, buf, len, 0, to, 0x10);
      const messageLength = message.getPayloadLength();
      return (sent | 0) === (messageLength | 0) ? 1 : 0;
    }

    // Original: sub_441ab6 at 0x441ab6
    // Picks the destination by message type: types 1/2/3, the lobby messages (LOBBY_JOIN..LOBBY_ACK) and the server
    // messages SERVER_LOGIN..SERVER_ACK go to the address stored in the message when its port is nonzero (port 0:
    // nothing sent, returns 1), GAME_STARTED to licenceServerAddress, anything else to every peer in the peer list
    // (only the first one when firstPeerOnly != 0). Returns 1 when every sendto sent the whole message (or nothing was
    // sent), else 0.
    /** Sends a message to its stored address, last sender, or every (or first) peer by type. */
    sendToPeers(message: CDatagram, firstPeerOnly: number) {
      const peerAddr = new SockAddrIn();
      const type = message.getMessageType();
      if (type === DATAGRAM_TYPE.JOIN_REQUEST || type === DATAGRAM_TYPE.UNUSED_2 || type === DATAGRAM_TYPE.UNUSED_3 ||
          type === DATAGRAM_TYPE.LOBBY_JOIN || type === DATAGRAM_TYPE.LOBBY_LEAVE ||
          type === DATAGRAM_TYPE.LOBBY_PLAYER || type === DATAGRAM_TYPE.LOBBY_CHAT ||
          type === DATAGRAM_TYPE.LOBBY_ACK ||
          type === DATAGRAM_TYPE.SERVER_LOGIN || type === DATAGRAM_TYPE.SERVER_PRESENCE ||
          type === DATAGRAM_TYPE.LIST_RECORD || type === DATAGRAM_TYPE.LIST_REMOVE ||
          type === DATAGRAM_TYPE.GAME_REGISTERED || type === DATAGRAM_TYPE.GAME_ANNOUNCE ||
          type === DATAGRAM_TYPE.SERVER_ACK) {
        // the address stored in the message (the original has this branch twice, for the two groups of types)
        message.copyPeerAddressTo(peerAddr);
        if ((ntohs(peerAddr.sinPort) & 0xffff) === 0) {
          return 1;
        }
        return this.sendWhole(message, peerAddr);
      }
      if (type === DATAGRAM_TYPE.GAME_STARTED) {
        return this.sendWhole(message, this.licenceServerAddress);
      }
      let peer = this.peerList.moveFirst();
      while (peer !== 0) {
        // the peer item's SOCKADDR_IN part
        if (this.sendWhole(message, fieldPtr(peer, 8)) === 0) {
          return 0;
        }
        if (firstPeerOnly !== 0) {
          return 1;
        }
        peer = this.peerList.moveNext();
      }
      return 1;
    }

    // Original: sub_441c40 at 0x441c40
    // The second argument is never read. Picks the destination by message type: the lobby messages
    // (LOBBY_JOIN..LOBBY_ACK) go to a copy of the secondary server address with port NET_PORT.LOBBY, GAME_STARTED to
    // licenceServerAddress, anything else to the secondary server address if its port is nonzero. Returns 1 when the
    // whole message was sent (or nothing was sent), else 0.
    /** Sends a message to the secondary server address (or the licence server) by type. */
    sendToSecondaryServer(message: CDatagram, unused1: number) {
      const addr = new SockAddrIn();
      const type = message.getMessageType();
      if (type === DATAGRAM_TYPE.LOBBY_JOIN || type === DATAGRAM_TYPE.LOBBY_LEAVE ||
          type === DATAGRAM_TYPE.LOBBY_PLAYER || type === DATAGRAM_TYPE.LOBBY_CHAT ||
          type === DATAGRAM_TYPE.LOBBY_ACK) {
        memmove(addr, this.secondaryServerAddress, 0x10);
        addr.sinPort = htons(NET_PORT.LOBBY) & 0xffff;
        return this.sendWhole(message, addr);
      }
      if (type === DATAGRAM_TYPE.GAME_STARTED) {
        return this.sendWhole(message, this.licenceServerAddress);
      }
      // any other type (UNUSED_3 too, which the original tests first, to the same effect)
      if ((ntohs(this.secondaryServerAddress.sinPort) & 0xffff) === 0) {
        return 1;
      }
      return this.sendWhole(message, this.secondaryServerAddress);
    }

    // Original: sub_441d74 at 0x441d74
    // Message types LICENCE_REPLY_TYPES_FIRST..LAST and LICENCE_HANDSHAKE_TYPES_FIRST..LAST (signed compares) are
    // sent to the address stored in the message; every other type goes to serverAddress. Returns 1 when sendto sent
    // the whole message, else 0.
    /** Sends a message to the server address or the message's stored address by type. */
    sendToServer(message: CDatagram) {
      const addr = new SockAddrIn();
      // (the original reads the type again for each compare)
      let toStoredAddress = false;
      if ((message.getMessageType() | 0) >= LICENCE_REPLY_TYPES_FIRST) {
        toStoredAddress = (message.getMessageType() | 0) <= LICENCE_REPLY_TYPES_LAST;
      }
      if (!toStoredAddress) {
        if ((message.getMessageType() | 0) >= LICENCE_HANDSHAKE_TYPES_FIRST) {
          toStoredAddress = (message.getMessageType() | 0) <= LICENCE_HANDSHAKE_TYPES_LAST;
        }
      }
      if (toStoredAddress) {
        message.copyPeerAddressTo(addr);
        return this.sendWhole(message, addr);
      }
      return this.sendWhole(message, this.serverAddress);
    }

    // Original: sub_441e32 at 0x441e32
    // If the receive thread is running: when the list-server link is connected, queues a SERVER_PRESENCE (leaving)
    // there; clears isRunning, waits up to STOP_WAIT_MS for the thread and logs "CCListCommunication::Stop wait failed"
    // on WAIT_FAILED. Then, if sessionId > -1, runs up to 6 rounds: flush one queued outgoing message, send a fresh
    // LOGOUT (licenceId, sessionId) with sendToServer, and poll up to 5 times (Sleep POLL_SLEEP_MS) for a LOGOUT_ACK.
    // Divergence: the original returns the result of its last call (after a final Sleep, whatever the API left); the
    // port returns nothing. The 3 callers ignore it.
    /** Stops the receive thread and sends LOGOUT messages until a LOGOUT_ACK. */
    stop(): void {
      let attempt = 0;
      let done = 0;
      let msg: any = 0;                         // the current CDatagram, or 0 (any: receive() below assigns it, out of TS's narrowing)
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
      const listServerLink = G.app.getListServerLink();
      if (this.isRunning === 0) {
        return;
      }
      if (listServerLink.isConnected() !== 0) {
        msg = new CDatagram().initDatagram();
        if (msg !== 0) {
          msg.buildServerPresence(0);                       // status 0: leaving
          listServerLink.enqueuePacket(msg);
          listServerLink.updateQueue();
        }
      }
      this.isRunning = 0;
      if ((WaitForSingleObject(this.receiveThread, STOP_WAIT_MS) | 0) === -1) {
        // "CCListCommunication::Stop wait failed"
        appendErrorLog("CCListCommunication::Stop wait failed", GetLastError());
      }
      if ((this.sessionId | 0) <= -1) {
        return;
      }
      const outQueue = this.outgoingQueue;
      const licenceAddr = this.licenceServerAddress;
      do {
        msg = outQueue.moveFirst();
        if (msg !== 0) {
          let sent;
          if ((ntohs(this.secondaryServerAddress.sinPort) & 0xffff) !== 0) {
            sent = this.sendToSecondaryServer(msg, 0);
          } else {
            const type = msg.getMessageType();
            if (type === DATAGRAM_TYPE.UNUSED_0 || type === DATAGRAM_TYPE.UNUSED_2 || type === DATAGRAM_TYPE.UNUSED_3) {
              sent = this.sendToPeers(msg, 1);
            } else {
              sent = this.sendToPeers(msg, 0);
            }
          }
          if (sent !== 0) {
            outQueue.removeCurrent();
            if (msg !== 0) {
              msg.destroy(1);
            }
          }
        }
        if (done === 0) {
          msg = new CDatagram().initDatagram();
          if (msg !== 0) {
            msg.buildLogout(this.licenceId, this.sessionId);
            msg.setPeerAddress(licenceAddr);
            this.sendToServer(msg);
            if (msg !== 0) {
              msg.destroy(1);
            }
          } else {
            done = 1;
          }
        }
        listServerLink.updateQueue();
        let sleepCount = 0;
        if (done === 0) {
          for (;;) {
            waiting = (done === 0) ? 1 : 0;
            if (waiting !== 0) {
              if (receive() !== 0) {
                if (msg.getMessageType() === DATAGRAM_TYPE.LOGOUT_ACK) {
                  done = 1;
                  if (msg !== 0) {
                    msg.destroy(done);
                  }
                  continue;
                }
                if (msg.getMessageType() === DATAGRAM_TYPE.SERVER_PRESENCE) {
                  listServerLink.handleServerReply(msg);
                  continue;
                }
                if (msg !== 0) {
                  msg.destroy(1);
                }
                continue;
              }
            }
            Sleep(POLL_SLEEP_MS);
            sleepCount = (sleepCount + 1) | 0;
            if (uge(sleepCount, 5)) break;
            if (waiting === 0) break;
          }
        }
        attempt = (attempt + 1) | 0;
      } while (ult(attempt, 6));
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
    // Receives up to 0xff bytes into a new CDatagram (stored in outBuffer), tagged with the sender address. The server
    // messages SERVER_LOGIN..GAME_ANNOUNCE_WITH_HOST except SERVER_ACK are acknowledged with a SERVER_ACK. A
    // PEER_STATUS updates the matching peer's isActive flag and re-inserts it in the peer list. (The original stores the datagram through a pointer and
    // returns 1.)
    /** Receives one UDP datagram as a new CDatagram (acking server messages, updating peers on PEER_STATUS); it, or 0. */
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
        // Original bug: readServerSequence returns nothing when the payload is shorter than 6 bytes; the original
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
      // The flag and version keep 0 and 0x7530 when the message is too short.
      const peerState = datagram.readPeerStatus() ?? { flag: 0, version: 0x7530 };
      if (int16(peerState.version) > highInt16(G.versionAndUnlicensedFlag) || int16(peerState.flag) !== 1) {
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

// The body of addServerAddressFromMessage and addPeerAddressFromMessage (the original has two identical copies):
// builds a CNetAddress for the address read from the message and appends it to the list unless an item with the
// same address (sinAddr) and port (sinPort) is already there; otherwise deletes it. The message is always deleted.
// Returns the result of the last call.
function addAddressIfNew(list: CList<CNetAddress>, message: CDatagram, address: { host: string; port: number } | null) {
  let result: any = address !== null ? 1 : 0;   // any: a flag, the new item, then call results
  if (address !== null) {
    const addrItem = new CNetAddress().initNetAddress();
    result = addrItem;
    if ((addrItem as CNetAddress | 0) !== 0) {
      result = addrItem.resolveAddress(address.host, address.port);
      if (result !== 0) {
        let found = false;
        result = list.moveFirst();
        let item: CNetAddress | 0 = result;
        while (item !== 0) {
          if ((item.sinAddr | 0) === (addrItem.sinAddr | 0) && (item.sinPort & 0xffff) === (addrItem.sinPort & 0xffff)) {
            found = true;
            break;
          }
          result = list.moveNext();
          item = result;
        }
        let inserted = false;
        if (!found) {
          result = list.insertItem(LIST_INSERT.BACK, addrItem);
          inserted = (result & 0xffff) === 1;
        }
        if (!inserted) {
          result = addrItem.destroy(1);
        }
      } else {
        result = addrItem.destroy(1);
      }
    }
  }
  if ((message as CDatagram | 0) !== 0) {
    result = message.destroy(1);
  }
  return result;
}
