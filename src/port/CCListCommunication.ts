// UDP communication with the discovery, licence and list servers ("Who is who" in CGameCommunication.ts): owns the
// socket and a network thread, an outgoing and an incoming message queue guarded by a mutex and the lists of licence
// and list servers, and runs the licence handshake. Messages are CDatagram objects.
// See also: CListServerLink (reliable sends), application/listServer.ts (dispatch), the network map in
// CGameCommunication.ts.
// Original: size 0x194, no vtable.
// <imports>
import { G } from "../runtime/globals.ts";
import { cbyte, highInt16, int16, localRef, setLo16 } from "../runtime/mem.ts";
import {
    CloseHandle, CreateMutexA, GetLastError, ReleaseMutex, Sleep, WSACleanup, WaitForSingleObject, bind, closesocket,
    gethostbyname, htons, inet_addr, ntohs, recvfrom, sendto
} from "../runtime/win32.ts";
import { modularExponentiate } from "./bigNumber.ts";
import { CDatagram, CList, CNetAddress, CONNECT_STATUS, DATAGRAM_TYPE, LICENCE_STATUS, SockAddrIn } from "./classes.ts";
import { cString, crtBeginThread } from "./crt.ts";
import { TextFile } from "./gameFiles.ts";
import { readTickCount } from "./gameTime.ts";
import { LIST_INSERT } from "./ids.ts";
import {
    AF_INET, clearSockAddr, copySockAddr, isDottedQuad, listCommNetworkThreadMain, lookupLocalHost, NET_PORT,
    resolveHostInto, setSinAddr, setSocketNonBlocking, startUdpSocket
} from "./sockets.ts";
import { appendErrorLog } from "./textLog.ts";
// </imports>

// Timings, in ms (Sleep, the mutex wait, the keep-alive period).
const MUTEX_WAIT_MS = 2500;
const STOP_WAIT_MS = 5000;
const POLL_SLEEP_MS = 100;                // one poll of the network thread and of stop()
const HANDSHAKE_SLEEP_MS = 200;           // one wait step of the licence handshake
const KEEPALIVE_PERIOD_MS = 120000;       // the KEEPALIVE to the list servers or the local list server
// Discovery (the network thread's phase 1) gives up after this many polls of POLL_SLEEP_MS (150 s).
const DISCOVERY_POLLS = 1500;

// The licence check. Licence ids below LICENCE_ID_FIRST_CHECKED skip the LCData.bin checksum; the checksum of the
// first five licence words is taken modulo LICENCE_CHECKSUM_MODULUS and compared with the sixth; a challenge is
// answered with modularExponentiate(challenge, licence words, LICENCE_MODULUS). CLicenceScreen applies the same two
// first constants to the licence the player types in.
export const LICENCE_ID_FIRST_CHECKED = 2500;
export const LICENCE_CHECKSUM_MODULUS = 12345;
const LICENCE_MODULUS = 0x78b9aa25;

// sendToDiscoveryOrLicenceServer sends these two type ranges (the licence server's replies and handshake) to the
// message's own address.
const LICENCE_REPLY_TYPES_FIRST = 0x14;
const LICENCE_REPLY_TYPES_LAST = DATAGRAM_TYPE.LOGOUT_ACK;
const LICENCE_HANDSHAKE_TYPES_FIRST = DATAGRAM_TYPE.LICENCE_RESPONSE;
const LICENCE_HANDSHAKE_TYPES_LAST = DATAGRAM_TYPE.LICENCE_CHALLENGE;

// CCListCommunication has no vtable; its member functions are methods of this class (create one with new
// CCListCommunication()).
export class CCListCommunication {
    socket = 0;                                            // +0x00 SOCKET, -1 when closed
    discoveryServerHostName = "";                          // +0x04 int8[256]
    discoveryServerPort = 0;                               // +0x104
    discoveryServerAddress = new SockAddrIn();             // +0x108 SOCKADDR_IN
    queueMutex = 0;                                        // +0x118 mutex HANDLE, 0 when none
    outgoingQueue: CList<CDatagram> = new CList();         // +0x11c CList
    incomingQueue: CList<CDatagram> = new CList();         // +0x12c CList
    isRunning = 0;                                         // +0x13c
    listServerList: CList<CNetAddress> = new CList();      // +0x140 CList
    licenceServerList: CList<CNetAddress> = new CList();   // +0x150 CList
    networkThread = 0;                                     // +0x160 thread handle from _beginthread, -1 on failure
    clientId = 0;                                          // +0x164
    sessionId = 0;                                         // +0x168
    licenceId = 0;                                         // +0x16c
    licenceServerAddress = new SockAddrIn();               // +0x170 SOCKADDR_IN
    localListServerAddress = new SockAddrIn();             // +0x180 SOCKADDR_IN
    challengeWord = 0;                                     // +0x190 int16

    // Original: sub_440001 at 0x440001
    /**
     * Constructor (CCListCommunication): inits queues, picks a random discovery server, stores port, creates the mutex.
     *
     * The port is NET_PORT.DISCOVERY_SERVER at every allocation.
     */
    initListCommunication(port: number): this {
        this.outgoingQueue.initList();
        this.incomingQueue.initList();
        this.listServerList.initList();
        this.licenceServerList.initList();
        const tick = readTickCount();
        const serverCount = G.app.getConfig().getServerAddressCount();
        // signed remainder of the tick count
        const addrIdx = (tick | 0) % serverCount;
        this.socket = -1;
        const hostName = G.app.getConfig().getServerAddress(addrIdx);
        this.discoveryServerHostName = cString(hostName);
        this.discoveryServerPort = port | 0;
        this.queueMutex = 0;
        this.queueMutex = CreateMutexA(0, 0, 0);
        this.isRunning = 0;
        this.networkThread = 0;
        this.clientId = -1;
        this.sessionId = -1;
        this.licenceId = -1;
        clearSockAddr(this.licenceServerAddress);
        clearSockAddr(this.localListServerAddress);
        this.challengeWord = -1;
        return this;
    }

    // Original: sub_4400f6 at 0x4400f6
    /** Destructor (CCListCommunication): drains queues, closes socket and mutex, destroys the four lists. */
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
        this.licenceServerList.destroyList();
        this.listServerList.destroyList();
        this.incomingQueue.destroyList();
        this.outgoingQueue.destroyList();
        return;
    }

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

    // Original: sub_4401e1 at 0x4401e1
    /**
     * Adds the licence server in the message to licenceServerList if new; frees the message.
     *
     * The message carries (host, port).
     */
    addLicenceServerFromMessage(message: CDatagram): void {
        addAddressIfNew(this.licenceServerList, message, message.readDiscoveryLicenceServer());
    }

    // Original: sub_4402e0 at 0x4402e0
    /**
     * Adds the list server in the message to listServerList if new; frees the message.
     *
     * The same as addLicenceServerFromMessage, but the message carries (name, host, port) and the item goes to
     * listServerList.
     */
    addListServerFromMessage(message: CDatagram): void {
        addAddressIfNew(this.listServerList, message, message.readDiscoveryListServer());
    }

    // Original: sub_4405f8 at 0x4405f8
    /**
     * Reads LCData.bin and runs the licence handshake against the licence servers.
     *
     * Called once, from the network thread. The file's format is "%ld \n %lu \n %lu \n %lu \n %lu \n %lu \n %lu"
     * (licenceId and six local dwords). The handshake posts its progress and outcome to the incoming queue under the
     * mutex:
     * - for each licence server (CONNECT_STATUS TRYING_ANOTHER_SERVER when moving on), up to 10 tries: send the
     *   LICENCE_REQUEST (stage 0) or LICENCE_RESPONSE (stages 1 and 2), then wait for replies in steps of
     *   HANDSHAKE_SLEEP_MS (CONNECT_STATUS AUTHENTICATING now and then);
     * - a LICENCE_CHALLENGE is answered at once (stage 1); a LICENCE_REPLY ends the handshake (OK; IN_USE posts
     *   LICENCE_IN_USE) or makes it wait for the final reply (PENDING: stage 2); any other message is forwarded;
     * - a bad checksum, a failed challenge or reply posts LICENCE_INVALID; no address left posts LICENCE_UNVERIFIED.
     * Without the file: copies the first licence server's address to licenceServerAddress and sets the low word of
     * G.versionAndUnlicensedFlag (the unlicensed flag) to 1.
     * (The original returns the result of its last call; the caller does not read it.)
     */
    runLicenceHandshake(): void {
        let status = 0;                                       // the status word of the last LICENCE_CHALLENGE / LICENCE_REPLY
        let stage = 0;
        let challenge = 0;                                    // the challenge of the last LICENCE_CHALLENGE
        let response = 0;
        const licenceWords = new Int32Array(6);                   // six dwords written by fscanf
        let addrItem: CNetAddress | 0 = 0;                    // current licence server item
        let retryCount = 0;
        let waitCount = 0;
        // Set when a LICENCE_CHALLENGE was answered: ends the current wait loop so the response is sent at once.
        let hasResponse = false;
        const licenceFile = TextFile.open("LCData.bin");
        if (licenceFile === null) {
            this.continueWithoutLicence();
            return;
        }
        this.readLicenceFile(licenceFile, licenceWords);
        if ((this.licenceId | 0) >= LICENCE_ID_FIRST_CHECKED) {
            const sumMod = licenceChecksum(licenceWords);
            if (sumMod !== (licenceWords[5] >>> 0)) {
                const msg = new CDatagram().initDatagram();
                msg.buildLicenceInvalid();
                this.postAndFinish(msg);
                return;
            }
        }
        addrItem = this.licenceServerList.moveFirst();
        if (addrItem === 0) {
            this.postUnverifiedAndFinish();
            return;
        }
        // ---- each licence server
        for (;;) {
            // Same 16-byte copy as in continueWithoutLicence: address fields field-wise, the trailing 8 bytes
            // zeroed into sin_zero.
            // Divergence: in the original those heap bytes are whatever operator new left there.
            addrItem.copyAddressTo(this.licenceServerAddress);
            this.licenceServerAddress.sinZero.fill(0);            // sin_zero
            retryCount = 0;
            // ---- each try at this address
            for (;;) {
                waitCount = 0;
                const msg = new CDatagram().initDatagram();
                if (stage === 0) {
                    msg.buildLicenceRequest(this.licenceId);
                    msg.setPeerAddress(this.licenceServerAddress);
                } else if (stage === 1 || stage === 2) {
                    msg.buildLicenceResponse(this.licenceId, challenge, response);
                    msg.setPeerAddress(this.licenceServerAddress);
                }
                this.sendToDiscoveryOrLicenceServer(msg);
                msg.destroy(1);
                hasResponse = false;
                // ---- wait for the replies
                for (;;) {
                    let received: CDatagram | 0;
                    // handle every message received (until a challenge was answered)
                    // Original bug: the receive runs before the hasResponse test, so after an answered challenge the
                    // next datagram is received and then dropped (never handled nor deleted).
                    while ((received = this.receiveDatagram()) !== 0 && !hasResponse) {
                        const type = received.getMessageType();
                        if (type === DATAGRAM_TYPE.LICENCE_CHALLENGE) {
                            const challengeReply = received.readLicenceChallenge();
                            if (challengeReply === null) {
                                received.buildLicenceInvalid();
                                this.postAndFinish(received);
                                return;
                            }
                            status = challengeReply.status;
                            challenge = challengeReply.challenge;
                            if (status !== 0) {
                                received.buildLicenceInvalid();
                                this.postAndFinish(received);
                                return;
                            }
                            hasResponse = true;
                            stage = 1;
                            response = modularExponentiate(challenge, licenceWords, LICENCE_MODULUS);
                        } else if (type === DATAGRAM_TYPE.LICENCE_REPLY) {
                            const loginReply = received.readLicenceReply();
                            let statusWord = -1;                      // a reply that does not parse is invalid
                            if (loginReply !== null) {
                                status = loginReply.status;
                                this.clientId = loginReply.clientId;
                                this.sessionId = loginReply.sessionId;
                                statusWord = int16(status);
                                if (statusWord === LICENCE_STATUS.OK) {
                                    received.destroy(1);
                                    return;
                                }
                                if (statusWord === LICENCE_STATUS.IN_USE) {
                                    received.buildLicenceInUse();
                                    this.postAndFinish(received);
                                    return;
                                }
                            }
                            if (statusWord !== LICENCE_STATUS.PENDING) {
                                received.buildLicenceInvalid();
                                this.postAndFinish(received);
                                return;
                            }
                            stage = 2;
                            waitCount = 0;
                            retryCount = 0;
                            received.destroy(1);
                        } else {
                            this.postIfLocked(received);
                        }
                    }
                    Sleep(HANDSHAKE_SLEEP_MS);
                    if (stage === 2) {
                        waitCount = (waitCount + 1) | 0;
                        if (((waitCount % 10) | 0) === 5) {
                            this.postConnectStatus(CONNECT_STATUS.AUTHENTICATING);
                        }
                    } else {
                        waitCount = (waitCount + 10) | 0;
                    }
                    if ((waitCount) >= 100) break;
                    if (hasResponse) break;
                }
                // ---- the next try
                retryCount = (retryCount + 1) | 0;
                if (((retryCount % 4) | 0) === 2) {
                    this.postConnectStatus(CONNECT_STATUS.AUTHENTICATING);
                }
                if ((retryCount) >= 10) break;
            }
            // ---- the next licence server
            addrItem = this.licenceServerList.moveNext();
            if (addrItem !== 0) {
                this.postConnectStatus(CONNECT_STATUS.TRYING_ANOTHER_SERVER);
            }
            if (addrItem === 0) {
                this.postUnverifiedAndFinish();
                return;
            }
        }
    }

    /**
     * Continues without LCData.bin: copies the first licence server's address to licenceServerAddress and sets the low
     * word of G.versionAndUnlicensedFlag (the unlicensed flag) to 1.
     *
     * Split from: CCListCommunication.runLicenceHandshake (sub_4405f8).
     */
    private continueWithoutLicence(): void {
        const addrItem = this.licenceServerList.moveFirst();
        if (addrItem !== 0) {
            // The original copies 16 bytes of the CNetAddress item: its family/port/address fields go into
            // sin_family/sin_port/sin_addr, and its 8 never-written trailing bytes land in sin_zero (zeroed here).
            // Divergence: in the original those heap bytes are whatever operator new left there.
            addrItem.copyAddressTo(this.licenceServerAddress);
            this.licenceServerAddress.sinZero.fill(0);              // sin_zero
        }
        G.versionAndUnlicensedFlag = setLo16(G.versionAndUnlicensedFlag, 1);
    }

    /**
     * Reads the licence id and the six licence words from LCData.bin, and closes it.
     *
     * Split from: CCListCommunication.runLicenceHandshake (sub_4405f8).
     */
    private readLicenceFile(licenceFile: TextFile, licenceWords: Int32Array): void {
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
    }

    /**
     * Queues a CONNECT_STATUS message for the screens, when the mutex can be taken.
     *
     * Split from: CCListCommunication.runLicenceHandshake (sub_4405f8).
     */
    private postConnectStatus(connectStatus: number): void {
        const msg = new CDatagram().initDatagram();
        msg.buildConnectStatus(connectStatus);
        this.postIfLocked(msg);
    }

    /**
     * The handshake's end with a message for the screens: waits for the mutex as long as it takes, then queues msg on
     * the incoming queue and releases the mutex.
     */
    private postAndFinish(msg: CDatagram) {
        let locked;
        do {
            locked = this.lockQueues();
        } while (!locked);
        this.incomingQueue.insertItem(LIST_INSERT.BACK, msg);
        this.unlockQueues();
    }

    /** The same with a new LICENCE_UNVERIFIED message (no licence server answered). */
    private postUnverifiedAndFinish() {
        const msg = new CDatagram().initDatagram();
        msg.buildLicenceUnverified();
        this.postAndFinish(msg);
    }

    /** Queues msg on the incoming queue when the mutex can be taken; else deletes it. */
    private postIfLocked(msg: CDatagram) {
        if (this.lockQueues()) {
            this.incomingQueue.insertItem(LIST_INSERT.BACK, msg);
            this.unlockQueues();
        } else {
            msg.destroy(1);
        }
    }

    // Original: sub_440c40 at 0x440c40
    /**
     * Returns the socket address of the first active list server, else 0.
     *
     * Active means a nonzero isActive flag. (The original returns a pointer to the item's SOCKADDR_IN part; the only
     * caller copies it at once.)
     */
    findFirstActiveListServerAddress() {
        const list = this.listServerList;
        let item = list.moveFirst();
        if (item === 0) {
            return 0;
        }
        while (item !== 0) {
            if (item.isActive !== 0) {
                return item.getSockAddr();
            }
            item = list.moveNext();
        }
        return 0;
    }

    // Original: sub_440c90 at 0x440c90
    /**
     * Starts Winsock, binds the UDP socket, resolves the addresses, starts network thread.
     *
     * WSAStartup asks for version 1.1 and the socket is bound to local port NET_PORT.LIST_CLIENT. The addresses
     * resolved are the discovery server's (from discoveryServerHostName / discoveryServerPort) and the local list
     * server's (the config's local address, port NET_PORT.LOCAL_LIST_SERVER; also added to listServerList). The socket
     * is made non-blocking before the thread starts. Returns 0 on success (or when the socket already exists), 1..6 for
     * the failure points.
     */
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
        // Divergence: sin_zero is never written (stack garbage in the original); it stays at its initial 0.
        let port: number = NET_PORT.LIST_CLIENT;
        let isBound = false;
        do {
            localAddr.sinPort = htons(port) & 0xffff;
            result = bind(this.socket, localAddr, 0x10);
            if (result === 0) {
                isBound = true;
            }
            port = setLo16(port, port + 1);
            if (isBound) break;
        } while ((port & 0xffff) < NET_PORT.LIST_CLIENT + 1);
        // The failure exits after the socket exists: close it, clean up Winsock and return the failure code.
        const closeAndFail = (code: number) => {
            closesocket(this.socket);
            WSACleanup();
            this.socket = -1;
            return code;
        };
        if (!isBound) {
            return closeAndFail(6);
        }
        if (!resolveHostInto(this.discoveryServerAddress, this.discoveryServerHostName)) {
            return closeAndFail(4);
        }
        this.discoveryServerAddress.sinPort = htons(this.discoveryServerPort) & 0xffff;
        const localHost = G.app.getConfig().getLocalAddress();   // the config's local address string
        if (cbyte(localHost, 0) !== 0) {
            if (!resolveHostInto(this.localListServerAddress, localHost)) {
                return closeAndFail(4);
            }
            this.localListServerAddress.sinPort = htons(NET_PORT.LOCAL_LIST_SERVER) & 0xffff;
            const listServerAddr = new CNetAddress().initNetAddress();
            if (listServerAddr.resolveAddress(localHost, NET_PORT.LOCAL_LIST_SERVER)) {
                this.listServerList.insertItem(LIST_INSERT.FRONT, listServerAddr);
            } else {
                listServerAddr.destroy(1);
            }
        }
        result = setSocketNonBlocking(this.socket);
        if ((result | 0) === -1) {
            return closeAndFail(5);
        }
        // address of the thread procedure
        result = crtBeginThread(listCommNetworkThreadMain, 0, this);
        this.networkThread = result;
        if ((result | 0) === -1) {
            return closeAndFail(6);
        }
        return 0;
    }

    // Original: sub_440fe0 at 0x440fe0
    /**
     * Pops the first incoming queued message under the mutex; returns it, or 0.
     *
     * (The original stores the message through a pointer, only when it got the mutex, and returns 1.)
     */
    popIncomingMessage(): CDatagram | 0 {
        if (!this.lockQueues()) {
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
    /** Releases the queue mutex. */
    unlockQueues() {
        ReleaseMutex(this.queueMutex);
    }

    // Original: sub_4412b0 at 0x4412b0
    /**
     * Waits up to 2500 ms for the queue mutex; returns 1 when acquired.
     *
     * Returns 0 also when there is no mutex.
     */
    lockQueues(): 0 | 1 {
        const mutex = this.queueMutex;
        if (mutex !== 0 && WaitForSingleObject(mutex, MUTEX_WAIT_MS) === 0) {
            return 1;
        }
        return 0;
    }

    // Original: sub_4412e3 at 0x4412e3
    /**
     * Network-thread body: discovery, licence check, then send/receive loop.
     *
     * Phase 1 (up to DISCOVERY_POLLS polls with Sleep(POLL_SLEEP_MS)): receives messages, handles DISCOVERY_COUNTS
     * (list/licence server counts), DISCOVERY_LIST_SERVER (addListServerFromMessage) and DISCOVERY_LICENCE_SERVER
     * (addLicenceServerFromMessage), forwards the rest to the incoming queue, and periodically re-sends a
     * DISCOVERY_REQUEST, cycling through the discovery servers. It ends early once the expected addresses (or, after
     * 150 polls, at least one list server and one licence server) are known.
     * Phase 2: licence handshake, then the main loop while isRunning: sends the outgoing queue, receives messages
     * (LICENCE_REPLY / LICENCE_CHECK handled locally), keep-alive every KEEPALIVE_PERIOD_MS.
     * (The original returns the last value computed; the caller does not read it.)
     */
    runNetworkThread(): void {
        this.runDiscoveryPhase();
        // ---------------------------------------------------------------- phase 2: no licence servers
        if (int16(this.licenceServerList.getCount()) < 1) {
            if (!this.lockQueues()) {
                return;
            }
            const msg = new CDatagram().initDatagram();
            msg.buildLicenceUnverified();
            this.incomingQueue.insertItem(LIST_INSERT.BACK, msg);
            this.unlockQueues();
            return;
        }
        // ---------------------------------------------------------------- phase 2: the licence check
        this.runLicenceHandshake();
        const msg = new CDatagram().initDatagram();
        let locked;
        do {
            locked = this.lockQueues();
        } while (!locked);
        msg.buildConnectStatus(CONNECT_STATUS.REGISTERING);
        this.incomingQueue.insertItem(LIST_INSERT.BACK, msg);
        this.unlockQueues();
        this.runMainLoop();
    }

    /**
     * Runs phase 1 of the network thread: the discovery of the list and licence servers (step 1 of the session order in
     * CGameCommunication.ts).
     *
     * Sets isRunning.
     *
     * Split from: CCListCommunication.runNetworkThread (sub_4412e3).
     */
    private runDiscoveryPhase(): void {
        let discoveryDone = false;
        let pollCount = 0;
        let phase1Ticks = 0;
        let expectedAddrs = 0;
        let resendCounter = 51;                                // above 40: the first poll sends the request
        let hostRetry = 0;
        let msg: CDatagram | 0 = 0;               // the current CDatagram, or 0
        const tick = readTickCount();
        let serverCount = G.app.getConfig().getServerAddressCount();
        let hostIdx = (tick | 0) % serverCount;
        this.isRunning = 1;
        // ---------------------------------------------------------------- phase 1: discovery
        for (;;) {
            if (this.lockQueues()) {
                if (resendCounter > 40) {
                    // re-send the discovery request; while no counts have arrived, every fourth time to the
                    // next discovery server
                    hostRetry = (hostRetry + 1) | 0;
                    if (expectedAddrs < 1 && hostRetry > 3) {
                        hostRetry = 0;
                        const serverIdx = hostIdx;
                        {
                            const nextIdx = (hostIdx + 1) | 0;
                            serverCount = G.app.getConfig().getServerAddressCount();
                            hostIdx = nextIdx % serverCount;
                        }
                        this.resolveDiscoveryServer(serverIdx);
                    }
                    msg = new CDatagram().initDatagram();
                    resendCounter = 0;
                    msg.buildDiscoveryRequest();
                    this.sendToDiscoveryOrLicenceServer(msg);
                    msg.destroy(1);
                    if (phase1Ticks < DISCOVERY_POLLS) {                 // always true: the loop ends when it fails
                        msg = new CDatagram().initDatagram();
                        msg.buildConnectStatus(CONNECT_STATUS.SEARCHING);
                        this.incomingQueue.insertItem(LIST_INSERT.BACK, msg);
                    }
                } else {
                    resendCounter = (resendCounter + 1) | 0;
                }
                // handle every message received
                while ((msg = this.receiveDatagram()) !== 0) {
                    const msgType = msg.getMessageType();
                    if (msgType === DATAGRAM_TYPE.DISCOVERY_COUNTS) {
                        const counts = msg.readDiscoveryCounts();
                        if (counts !== null) {
                            expectedAddrs = (counts.listServerCount + counts.licenceServerCount) | 0;
                        }
                        msg.destroy(1);
                    } else if (msgType === DATAGRAM_TYPE.DISCOVERY_LIST_SERVER) {
                        this.addListServerFromMessage(msg);
                    } else if (msgType === DATAGRAM_TYPE.DISCOVERY_LICENCE_SERVER) {
                        this.addLicenceServerFromMessage(msg);
                    } else {
                        this.incomingQueue.insertItem(LIST_INSERT.BACK, msg);
                    }
                }
                if (pollCount > 5 && phase1Ticks < DISCOVERY_POLLS) {   // (the second test is always true, as above)
                    msg = new CDatagram().initDatagram();
                    pollCount = 0;
                    msg.buildConnectStatus(CONNECT_STATUS.SEARCHING);
                    this.incomingQueue.insertItem(LIST_INSERT.BACK, msg);
                } else {
                    pollCount = (pollCount + 1) | 0;
                }
                this.unlockQueues();
                if (expectedAddrs > 0) {
                    const listServerCount = int16(this.listServerList.getCount());
                    const licenceServerCount = int16(this.licenceServerList.getCount());
                    if ((listServerCount + licenceServerCount) >= expectedAddrs) {
                        discoveryDone = true;
                    } else if (phase1Ticks > 150 && int16(this.listServerList.getCount()) > 0 && int16(this.licenceServerList.getCount()) > 0) {
                        discoveryDone = true;
                    }
                }
            }
            Sleep(POLL_SLEEP_MS);
            phase1Ticks = (phase1Ticks + 1) | 0;
            if (this.isRunning === 0) break;
            if (discoveryDone) break;
            if (phase1Ticks >= DISCOVERY_POLLS) break;
        }
    }

    /**
     * Points discoveryServerAddress at the config's server serverIdx, by name or dotted quad.
     *
     * Split from: CCListCommunication.runNetworkThread (sub_4412e3), by way of runDiscoveryPhase.
     */
    private resolveDiscoveryServer(serverIdx: number): void {
        // Original bug: the original can overflow discoveryServerHostName (char[0x100]) here.
        this.discoveryServerHostName = G.app.getConfig().getServerAddress(serverIdx);
        if (!isDottedQuad(this.discoveryServerHostName)) {
            const hostEnt = gethostbyname(this.discoveryServerHostName);
            if (hostEnt !== 0) {
                // h_addr_list[0] into sin_addr, as in start()
                setSinAddr(this.discoveryServerAddress, hostEnt.h_addr_list[0], int16(hostEnt.h_length));
            }
        } else {
            this.discoveryServerAddress.sinAddr = inet_addr(this.discoveryServerHostName) >>> 0;
        }
    }

    /**
     * Runs the main loop of the network thread, while isRunning: the queues under the mutex, then the keep-alive and
     * the repeated licence check reply.
     *
     * Split from: CCListCommunication.runNetworkThread (sub_4412e3).
     */
    private runMainLoop(): void {
        let lastKeepAlive = -KEEPALIVE_PERIOD_MS;                // so the first keep-alive is due at once
        let pollCount = 0;
        if (this.isRunning === 0) {
            return;
        }
        for (;;) {
            if (this.lockQueues()) {
                this.sendOutgoingQueue();
                this.handleReceivedMessages();
                this.unlockQueues();
            }
            Sleep(POLL_SLEEP_MS);
            const now = readTickCount();
            if ((now | 0) > ((lastKeepAlive + KEEPALIVE_PERIOD_MS) | 0)) {
                this.markListServersInactive();
                lastKeepAlive = readTickCount() | 0;
                this.sendKeepAliveToListServers();
            }
            if (pollCount > 5) {
                // every seventh round: answer the last licence check again
                pollCount = 0;
                if (int16(this.challengeWord) > -1) {
                    const msg = new CDatagram().initDatagram();
                    // challengeWord is int16; the callee uses 16 bits
                    msg.buildLicenceCheckReply(this.challengeWord, this.licenceId);
                    msg.setPeerAddress(this.licenceServerAddress);
                    this.sendToDiscoveryOrLicenceServer(msg);
                    msg.destroy(1);
                }
            } else {
                pollCount = (pollCount + 1) | 0;
            }
            if (this.isRunning === 0) {
                return;
            }
        }
    }

    /**
     * Sends the outgoing queue (to the local list server when it has a port, else to the list servers); a message that
     * cannot be sent is logged and dropped, and ends the sending for this round.
     *
     * Split from: CCListCommunication.runNetworkThread (sub_4412e3), by way of runMainLoop.
     */
    private sendOutgoingQueue(): void {
        let msg: CDatagram | 0 = this.outgoingQueue.moveFirst();
        while (msg !== 0) {
            let sent;
            if (ntohs(this.localListServerAddress.sinPort) === 0) {
                sent = this.sendToListServers(msg, 0) !== 0;
            } else {
                sent = this.sendToLocalListServer(msg, 0) !== 0;
            }
            if (sent) {
                this.outgoingQueue.removeCurrent();
                msg.destroy(1);
                msg = this.outgoingQueue.moveFirst();
            } else {
                appendErrorLog("Send Failed", msg.getMessageType());
                this.outgoingQueue.removeCurrent();
                msg.destroy(1);
                msg = 0;
            }
        }
    }

    /**
     * Handles every message received: a LICENCE_CHECK is answered, a LICENCE_REPLY clears challengeWord, and the others
     * go to the incoming queue.
     *
     * Split from: CCListCommunication.runNetworkThread (sub_4412e3), by way of runMainLoop.
     */
    private handleReceivedMessages(): void {
        let msg: CDatagram | 0;
        while ((msg = this.receiveDatagram()) !== 0) {
            if (msg.getMessageType() === DATAGRAM_TYPE.LICENCE_CHECK) {
                const challengeWord = msg.readLicenceCheck();
                if (challengeWord !== null) {
                    this.challengeWord = challengeWord;
                }
                msg.buildLicenceCheckReply(this.challengeWord, this.licenceId);
                msg.setPeerAddress(this.licenceServerAddress);
                this.sendToDiscoveryOrLicenceServer(msg);
                msg.destroy(1);
            } else if (msg.getMessageType() !== DATAGRAM_TYPE.LICENCE_REPLY) {
                this.incomingQueue.insertItem(LIST_INSERT.BACK, msg);
            } else {
                this.challengeWord = -1;
                msg.destroy(1);
            }
        }
    }

    /**
     * Marks every list server inactive until its next LIST_SERVER_STATUS.
     *
     * Split from: CCListCommunication.runNetworkThread (sub_4412e3), by way of runMainLoop.
     */
    private markListServersInactive(): void {
        let listServer = this.listServerList.moveFirst();
        while (listServer !== 0) {
            listServer.isActive = 0;
            listServer = this.listServerList.moveNext();
        }
    }

    /**
     * Sends the KEEPALIVE, to the local list server when it has a port, else to the list servers.
     *
     * Split from: CCListCommunication.runNetworkThread (sub_4412e3), by way of runMainLoop.
     */
    private sendKeepAliveToListServers(): void {
        const msg = new CDatagram().initDatagram();
        msg.buildKeepalive();
        if (ntohs(this.localListServerAddress.sinPort) !== 0) {
            this.sendToLocalListServer(msg, 0);
        } else {
            this.sendToListServers(msg, 0);
        }
        msg.destroy(1);
    }

    /**
     * Sends the whole message to address `to` with sendto: 1 when sendto reports the message's length, else 0.
     *
     * Split from: CCListCommunication.sendToListServers (sub_441ab6), sendToLocalListServer (sub_441c40) and
     * sendToDiscoveryOrLicenceServer (sub_441d74), the step they repeat for every destination.
     */
    private sendWhole(message: CDatagram, to: SockAddrIn): 0 | 1 {
        const len = message.getPayloadLength();
        const buf = message.getPayloadBytes();
        const sent = sendto(this.socket, buf, len, 0, to, 0x10);
        const messageLength = message.getPayloadLength();
        return (sent | 0) === (messageLength | 0) ? 1 : 0;
    }

    // Original: sub_441ab6 at 0x441ab6
    /**
     * Sends a message to its stored address, the licence server, or every (or first) list server by type.
     *
     * Picks the destination by message type: types 1/2/3, the lobby messages (LOBBY_JOIN..LOBBY_ACK) and the server
     * messages SERVER_LOGIN..SERVER_ACK go to the address stored in the message when its port is nonzero (port 0:
     * nothing sent, returns 1), GAME_STARTED to licenceServerAddress, anything else to every list server
     * (only the first one when firstOnly != 0). Returns 1 when every sendto sent the whole message (or nothing was
     * sent), else 0.
     */
    sendToListServers(message: CDatagram, firstOnly: number): 0 | 1 {
        const storedAddr = new SockAddrIn();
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
            message.copyPeerAddressTo(storedAddr);
            if (ntohs(storedAddr.sinPort) === 0) {
                return 1;
            }
            return this.sendWhole(message, storedAddr);
        }
        if (type === DATAGRAM_TYPE.GAME_STARTED) {
            return this.sendWhole(message, this.licenceServerAddress);
        }
        let listServer = this.listServerList.moveFirst();
        while (listServer !== 0) {
            if (!this.sendWhole(message, listServer.getSockAddr())) {
                return 0;
            }
            if (firstOnly !== 0) {
                return 1;
            }
            listServer = this.listServerList.moveNext();
        }
        return 1;
    }

    // Original: sub_441c40 at 0x441c40
    /**
     * Sends a message to the local list server (or the licence server) by type.
     *
     * The second argument is never read. Picks the destination by message type: the lobby messages
     * (LOBBY_JOIN..LOBBY_ACK) go to a copy of the local list server's address with port NET_PORT.LOBBY, GAME_STARTED to
     * licenceServerAddress, anything else to the local list server's address if its port is nonzero. Returns 1 when the
     * whole message was sent (or nothing was sent), else 0.
     */
    sendToLocalListServer(message: CDatagram, unused1: number): 0 | 1 {
        const addr = new SockAddrIn();
        const type = message.getMessageType();
        if (type === DATAGRAM_TYPE.LOBBY_JOIN || type === DATAGRAM_TYPE.LOBBY_LEAVE ||
            type === DATAGRAM_TYPE.LOBBY_PLAYER || type === DATAGRAM_TYPE.LOBBY_CHAT ||
            type === DATAGRAM_TYPE.LOBBY_ACK) {
            copySockAddr(addr, this.localListServerAddress);
            addr.sinPort = htons(NET_PORT.LOBBY) & 0xffff;
            return this.sendWhole(message, addr);
        }
        if (type === DATAGRAM_TYPE.GAME_STARTED) {
            return this.sendWhole(message, this.licenceServerAddress);
        }
        // any other type (UNUSED_3 too, which the original tests first, to the same effect)
        if (ntohs(this.localListServerAddress.sinPort) === 0) {
            return 1;
        }
        return this.sendWhole(message, this.localListServerAddress);
    }

    // Original: sub_441d74 at 0x441d74
    /**
     * Sends a message to the discovery server or the message's stored address by type.
     *
     * Message types LICENCE_REPLY_TYPES_FIRST..LAST and LICENCE_HANDSHAKE_TYPES_FIRST..LAST (signed compares) are
     * sent to the address stored in the message; every other type goes to discoveryServerAddress.
     */
    sendToDiscoveryOrLicenceServer(message: CDatagram) {
        const addr = new SockAddrIn();
        // (the original reads the type again for each compare)
        let toStoredAddress = false;
        if ((message.getMessageType() | 0) >= LICENCE_REPLY_TYPES_FIRST) {
            toStoredAddress = (message.getMessageType() | 0) <= LICENCE_REPLY_TYPES_LAST;
        }
        if (!toStoredAddress && (message.getMessageType() | 0) >= LICENCE_HANDSHAKE_TYPES_FIRST) {
            toStoredAddress = (message.getMessageType() | 0) <= LICENCE_HANDSHAKE_TYPES_LAST;
        }
        if (toStoredAddress) {
            message.copyPeerAddressTo(addr);
            this.sendWhole(message, addr);
            return;
        }
        this.sendWhole(message, this.discoveryServerAddress);
    }

    // Original: sub_441e32 at 0x441e32
    /**
     * Stops the network thread and sends LOGOUT messages until a LOGOUT_ACK.
     *
     * Nothing happens unless the network thread is running. Then: when the list-server link is connected, it queues a
     * SERVER_PRESENCE (leaving) there; clears isRunning, waits up to STOP_WAIT_MS for the thread and logs
     * "CCListCommunication::Stop wait failed" on WAIT_FAILED; after that, if sessionId > -1, up to 6 rounds: flush one
     * queued outgoing message, send a fresh LOGOUT (licenceId, sessionId) with sendToDiscoveryOrLicenceServer, and poll
     * up to 5 times (Sleep POLL_SLEEP_MS) for the LOGOUT_ACK. The wait polls recvfrom between busy-waiting Sleeps on
     * the calling thread, so a transport that delivers by event cannot show it the LOGOUT_ACK.
     */
    stop(): void {
        let attempt = 0;
        let logoutAcked = false;
        let msg: CDatagram | 0 = 0;               // the current CDatagram, or 0
        let waiting = false;
        const listServerLink = G.app.getListServerLink();
        if (this.isRunning === 0) {
            return;
        }
        if (listServerLink.isConnected()) {
            msg = new CDatagram().initDatagram();
            msg.buildServerPresence(0);                       // status 0: leaving
            listServerLink.enqueuePacket(msg);
            listServerLink.updateQueue();
        }
        this.isRunning = 0;
        if ((WaitForSingleObject(this.networkThread, STOP_WAIT_MS) | 0) === -1) {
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
                if (ntohs(this.localListServerAddress.sinPort) !== 0) {
                    sent = this.sendToLocalListServer(msg, 0);
                } else {
                    const type = msg.getMessageType();
                    if (type === DATAGRAM_TYPE.UNUSED_0 || type === DATAGRAM_TYPE.UNUSED_2 ||
                        type === DATAGRAM_TYPE.UNUSED_3) {
                        sent = this.sendToListServers(msg, 1);
                    } else {
                        sent = this.sendToListServers(msg, 0);
                    }
                }
                if (sent) {
                    outQueue.removeCurrent();
                    msg.destroy(1);
                }
            }
            if (!logoutAcked) {
                msg = new CDatagram().initDatagram();
                msg.buildLogout(this.licenceId, this.sessionId);
                msg.setPeerAddress(licenceAddr);
                this.sendToDiscoveryOrLicenceServer(msg);
                msg.destroy(1);
            }
            listServerLink.updateQueue();
            let sleepCount = 0;
            if (!logoutAcked) {
                for (;;) {
                    waiting = !logoutAcked;
                    if (waiting && (msg = this.receiveDatagram()) !== 0) {
                        if (msg.getMessageType() === DATAGRAM_TYPE.LOGOUT_ACK) {
                            logoutAcked = true;
                            msg.destroy(1);
                            continue;
                        }
                        if (msg.getMessageType() === DATAGRAM_TYPE.SERVER_PRESENCE) {
                            listServerLink.handleServerReply(msg);
                            continue;
                        }
                        msg.destroy(1);
                        continue;
                    }
                    Sleep(POLL_SLEEP_MS);
                    sleepCount = (sleepCount + 1) | 0;
                    if (sleepCount >= 5) break;
                    if (!waiting) break;
                }
            }
            attempt = (attempt + 1) | 0;
        } while (attempt < 6);
    }

    // Original: sub_4420a5 at 0x4420a5
    /**
     * Inserts a message into the outgoing queue under the mutex; returns 1 on success.
     *
     * Returns 0 without inserting if the lock could not be taken.
     */
    queueOutgoingMessage(message: CDatagram): 0 | 1 {
        if (!this.lockQueues()) {
            return 0;
        }
        this.outgoingQueue.insertItem(LIST_INSERT.BACK, message);
        this.unlockQueues();
        return 1;
    }

    // Original: sub_441040 at 0x441040
    /**
     * Receives one UDP datagram and returns it as a new CDatagram (acking server messages, updating list servers on
     * LIST_SERVER_STATUS), or 0 when nothing was received.
     *
     * At most 0xff bytes are read; the datagram is tagged with the sender address. The server messages
     * SERVER_LOGIN..GAME_ANNOUNCE_WITH_HOST except SERVER_ACK are acknowledged with a SERVER_ACK. A LIST_SERVER_STATUS
     * updates the matching list server's isActive flag and re-inserts it in listServerList. (The original stores the
     * datagram through a pointer and returns 1.)
     */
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
        if (datagram.getMessageType() !== DATAGRAM_TYPE.LIST_SERVER_STATUS) {
            if ((datagram.getMessageType() | 0) < DATAGRAM_TYPE.SERVER_LOGIN) return datagram;
            if ((datagram.getMessageType() | 0) > DATAGRAM_TYPE.GAME_ANNOUNCE_WITH_HOST) return datagram;
            if ((datagram.getMessageType() | 0) === DATAGRAM_TYPE.SERVER_ACK) return datagram;
            // Original bug: readServerSequence returns nothing when the payload is shorter than 6 bytes; the original
            // then sends stack garbage, the port sends 0.
            const sequence = datagram.readServerSequence() ?? 0;
            const ack = new CDatagram().initDatagram();
            ack.buildServerAck(sequence);
            const len = ack.getPayloadLength();
            const buf = ack.getPayloadBytes();
            sendto(this.socket, buf, len, 0, fromAddr, 0x10);
            ack.destroy(1);
            return datagram;
        }
        const listServers = this.listServerList;
        let sender = listServers.moveFirst();
        if (sender === 0) return datagram;
        for (;;) {
            // (a CNetAddress holds the port as int16, a SOCKADDR_IN as uint16)
            if ((sender.sinPort & 0xffff) === fromAddr.sinPort && (sender.sinAddr | 0) === (fromAddr.sinAddr | 0)) {
                break;
            }
            sender = listServers.moveNext();
            if (sender === 0) return datagram;
        }
        // The flag and version keep 0 and 0x7530 when the message is too short.
        const serverState = datagram.readListServerStatus() ?? { flag: 0, version: 0x7530 };
        if (int16(serverState.version) > highInt16(G.versionAndUnlicensedFlag) || int16(serverState.flag) !== 1) {
            sender.isActive = 0;
            return datagram;
        }
        sender.isActive = 1;
        listServers.removeCurrent();
        let listServer = listServers.moveFirst();
        if (listServer !== 0 && listServer.isActive !== 0) {
            do {
                listServer = listServers.moveNext();
                if (listServer === 0) break;
            } while (listServer.isActive !== 0);
        }
        if (listServer === 0) {
            this.listServerList.insertItem(LIST_INSERT.BACK, sender);
            return datagram;
        }
        this.listServerList.insertItem(LIST_INSERT.BEFORE, sender);
        return datagram;
    }
}

/**
 * Returns the checksum of the licence file: the first five licence words, modulo LICENCE_CHECKSUM_MODULUS.
 *
 * Split from: CCListCommunication.runLicenceHandshake (sub_4405f8).
 */
function licenceChecksum(licenceWords: Int32Array): number {
    let checksum = 0;
    // checksum of the first five licence words: odd indices count once, even indices ten times
    let i = 0;
    do {
        if ((i & 1) === 1) {
            checksum = (checksum + licenceWords[i]) | 0;
        } else {
            checksum = (checksum + Math.imul(licenceWords[i], 10)) | 0;
        }
        i = (i + 1) | 0;
    } while (i < 5);
    return (checksum >>> 0) % LICENCE_CHECKSUM_MODULUS;
}

/**
 * Builds a CNetAddress for the address read from the message and appends it to the list unless an item with the same
 * address (sinAddr) and port (sinPort) is already there; otherwise deletes it.
 *
 * The message is always deleted.
 *
 * Split from: CCListCommunication.addLicenceServerFromMessage (sub_4401e1) and addListServerFromMessage (sub_4402e0),
 * which each have an identical copy.
 */
function addAddressIfNew(list: CList<CNetAddress>, message: CDatagram, address: { host: string; port: number } | null): void {
    if (address !== null) {
        const addrItem = new CNetAddress().initNetAddress();
        if (addrItem.resolveAddress(address.host, address.port)) {
            let found = false;
            let item: CNetAddress | 0 = list.moveFirst();
            while (item !== 0) {
                if ((item.sinAddr | 0) === (addrItem.sinAddr | 0) && item.sinPort === addrItem.sinPort) {
                    found = true;
                    break;
                }
                item = list.moveNext();
            }
            if (!found) {
                list.insertItem(LIST_INSERT.BACK, addrItem);
            } else {
                addrItem.destroy(1);
            }
        } else {
            addrItem.destroy(1);
        }
    }
    message.destroy(1);
}
