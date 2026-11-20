// One slot per player of a peer-to-peer network game (owned by CCUDPGameCommunication; the comm keeps a slot for this
// player too), a CRefItem with tag 0. Keeps the reliable-delivery state for that peer: outgoing / unacknowledged /
// received / turn / archived packet lists, send and acknowledge sequence numbers, ping round-trip samples and
// drop/recovery bookkeeping.
// Divergence: the narrow getters (getPlayerId, isTurnReady, isInGame, isConnected, getDropNoticeCount,
// getRecoveryPeerId, getDropReason, isListed) set only the low 8 or 16 bits of the return value in the original, and
// the upper bits hold part of the object pointer; the port returns the narrow value only, so a caller that used the
// upper bits would differ.
// Original: vtable 0x48df50, size 0xe0.
// <imports>
import { G } from "../runtime/globals.ts";
import { highUint16, int16, int8, uint16, ule, ult, wr32 } from "../runtime/mem.ts";
import { htons, inet_addr } from "../runtime/win32.ts";
import { CList, CONTROL_MSG, CPacketAck, CRefItem, SockAddrIn, setClass } from "./classes.ts";
import { crtOperatorDelete, format } from "./crt.ts";
import { readTickCount } from "./gameTime.ts";
import { LIST_INSERT } from "./ids.ts";
import { AF_INET, clearSockAddr } from "./sockets.ts";
import type { CCUDPGameCommunication } from "./classes.ts";
// </imports>

// The ping ring of a slot (and of CCUDPGameServerComm, which keeps the same ring for its server): the send ticks of
// the last PING_RING_SIZE pings and the round-trip time measured for each. A sample starts at
// INITIAL_ROUND_TRIP_MS; a send tick is NO_PING_STAMP while no ping is outstanding in it.
export const PING_RING_SIZE = 10;
export const INITIAL_ROUND_TRIP_MS = 1000;
export const NO_PING_STAMP = -1000;

// vtable 0x48df50
export class CNetPlayerSlot extends CRefItem {
    outgoingQueue: CList<CPacketAck> = new CList();      // +0x08 CList
    unackedList: CList<CPacketAck> = new CList();        // +0x18 CList
    receivedList: CList<CPacketAck> = new CList();       // +0x28 CList
    turnPacketList: CList<CPacketAck> = new CList();     // +0x38 CList
    archivedTurnList: CList<CPacketAck> = new CList();   // +0x48 CList
    nextSendSeq = 0;                                     // +0x58
    lastInOrderSeq = 0;                                  // +0x5c
    lastReceiveTick = 0;                                 // +0x60
    lastSendTick = 0;                                    // +0x64
    turnAckCount = 0;                                    // +0x68 int16
    inGameFlag = 0;                                      // +0x6a int16
    connectedFlag = 0;                                   // +0x6c int16
    dropNoticeCount = 0;                                 // +0x6e int16
    dropTurn = 0;                                        // +0x70 int8
    recoveryPeerId = 0;                                  // +0x71 int8
    dropReason = 0;                                      // +0x72 int16
    listedMark = 0;                                      // +0x74 int16
    peerAddress = new SockAddrIn();                      // +0x78 SOCKADDR_IN
    playerId = 0;                                        // +0x88 int8
    // This player's own id, stamped into the packets sent to the slot
    senderId = 0;                                        // +0x89 int8
    roundTripSamples = new Int32Array(10);               // +0x8c int32[10]
    pingSentTicks = new Int32Array(10);                  // +0xb4 int32[10]
    pingRingIndex = 0;                                   // +0xdc
    // Original: sub_45aa34 at 0x45aa34
    /**
     * Constructor (CNetPlayerSlot).
     *
     * From a player id byte, a host string (passed to inet_addr), a port (htons reads the low word) and the local
     * player id byte stamped into outgoing packets.
     */
    initNetPlayerSlotFromHost(id: number, host: string, port: number, senderId: number): this {
        this.initSlotBegin(id, senderId);
        clearSockAddr(this.peerAddress);
        this.peerAddress.sinFamily = AF_INET;
        this.peerAddress.sinPort = htons(port) & 0xffff;
        this.peerAddress.sinAddr = inet_addr(host) >>> 0;
        this.initSlotEnd();
        return this;
    }

    // Original: sub_45ab40 at 0x45ab40
    /**
     * Constructor (CNetPlayerSlot).
     *
     * From a player id byte, a SOCKADDR_IN passed by value as 4 dwords (sin_family | sin_port << 16, sin_addr,
     * sin_zero[0..3], sin_zero[4..7]) and the local player id byte stamped into outgoing packets.
     */
    initNetPlayerSlot(id: number, familyPort: number, addr: number, zero0: number, zero1: number, senderId: number): this {
        this.initSlotBegin(id, senderId);
        // 16-byte copy into the embedded SOCKADDR_IN
        const sockAddr = this.peerAddress;
        sockAddr.sinFamily = uint16(familyPort);                        // sin_family (low word)
        sockAddr.sinPort = highUint16(familyPort);                        // sin_port (high word)
        sockAddr.sinAddr = addr >>> 0;                         // sin_addr
        wr32(sockAddr.sinZero, 0, zero0);                       // sin_zero[0..3]
        wr32(sockAddr.sinZero, 4, zero1);                       // sin_zero[4..7]
        this.initSlotEnd();
        return this;
    }

    // Original: sub_45b440 at 0x45b440
    /**
     * Deleting destructor (CNetPlayerSlot).
     *
     * Destroys the five embedded CLists, then the CRefItem base; frees the object if (flags & 1).
     */
    destroy(flags: number) {
        setClass(this, CNetPlayerSlot);
        this.archivedTurnList.destroyList();                     // CList dtor
        this.turnPacketList.destroyList();
        this.receivedList.destroyList();
        this.unackedList.destroyList();
        this.outgoingQueue.destroyList();
        this.destructRefItem();                                // CRefItem dtor
        if ((flags & 1) !== 0) {
            crtOperatorDelete(this);
        }
        return this;
    }

    // Original: sub_45ac41 at 0x45ac41
    /** Sets last in-order received sequence. */
    setAckSequence(seq: number) {
        this.lastInOrderSeq = seq | 0;
    }

    // Original: sub_45ac57 at 0x45ac57
    /**
     * Stamps seq/sender/ack, queues in the outgoing list; sends PING / PING_REPLY immediately.
     *
     * The stamp is (next send seq, local player id, last in-order seq); the send sequence then advances modulo
     * 0xffffffff. A CONTROL_MSG.PING or PING_REPLY also goes straight to the communication object G.udpGameComm.
     */
    sendPacket(packet: CPacketAck) {
        // setHeader reads only the low byte of the player id.
        packet.setHeader(this.nextSendSeq, this.senderId, this.lastInOrderSeq);
        this.outgoingQueue.insertItem(LIST_INSERT.BACK, packet);
        const t = (this.nextSendSeq + 1) >>> 0;
        this.nextSendSeq = (t % 0xffffffff) | 0;
        let msgType = packet.getControlMessageType();
        if (msgType !== CONTROL_MSG.PING) {
            msgType = packet.getControlMessageType();
            if (msgType !== CONTROL_MSG.PING_REPLY) {
                return msgType;
            }
        }
        return (G.udpGameComm as CCUDPGameCommunication).transmitPacketToSlot(packet, this);
    }

    // Original: sub_45acc6 at 0x45acc6
    /** Returns first packet of the outgoing queue. */
    peekOutgoingPacket() {
        return this.outgoingQueue.moveFirst();
    }

    // Original: sub_45ace0 at 0x45ace0
    /**
     * Returns an awaiting-ack packet whose retry timeout expired within the send window.
     *
     * Walks the unacknowledged list while now <= item.lastSendTick + comm.getRetryTimeout(item.resendCount); returns
     * the last item reached if comm.getSendWindow() is larger than the number of items walked, else 0.
     */
    findPacketToResend(comm: CCUDPGameCommunication) {
        let walked = 0;
        const list = this.unackedList;
        let packet = list.moveFirst();
        while (packet !== 0) {
            // stop at the first packet whose resend timeout has run out ...
            const tick = readTickCount();
            const lastSend = packet.getLastSendTick();
            const resends = packet.getResendCount() & 0xff;
            const timeout = comm.getRetryTimeout(resends);
            const deadline = (lastSend + timeout) | 0;
            if ((tick | 0) > deadline) break;                  // signed; GetTickCount is u32
            // ... or once the send window is walked
            const window = comm.getSendWindow();
            const prevWalked = walked;
            walked = (walked + 1) | 0;
            if ((window | 0) <= prevWalked) break;
            packet = list.moveNext();
        }
        const window = comm.getSendWindow();
        if ((window | 0) <= walked) {
            return 0;
        }
        return packet;
    }

    // Original: sub_45ada7 at 0x45ada7
    /**
     * Deletes awaiting-ack packets with sequence <= ackSeq.
     *
     * Pops and deletes every item at the head of the unacknowledged list whose sequence is <= ackSeq (unsigned),
     * formatting the debug text "Msg %ld (player %d) acknowledged." into a local buffer for each (never shown).
     */
    acknowledgeUpTo(ackSeq: number) {
        const unacked = this.unackedList;
        let packet = unacked.moveFirst();
        if (packet === 0) {
            return;
        }
        let value = this.isSeqAtOrBefore(packet.getSequence(), ackSeq);
        if (!value) {
            return;
        }
        for (;;) {
            // the id byte is zero-extended
            const playerByte = this.playerId & 0xff;
            // a debug line the original formats into a local buffer and never shows
            format("Msg %ld (player %d) acknowledged.", packet.getSequence(), playerByte);
            unacked.removeCurrent();
            packet.destroy(1);
            packet = unacked.moveFirst();
            if (packet === 0) {
                return;
            }
            value = this.isSeqAtOrBefore(packet.getSequence(), ackSeq);
            if (!value) {
                return;
            }
        }
    }

    // Original: sub_45ae60 at 0x45ae60
    /**
     * Records the receive, processes the ack, inserts in order, answers pings.
     *
     * The receive tick is recorded and the packet's ack field acknowledged. A packet not yet delivered is inserted in
     * order into the received list and the last in-order seq advanced over the in-order run; one already delivered (seq
     * <= last in-order seq) is deleted. A CONTROL_MSG.PING is answered with a PING_REPLY CPacketAck sent through
     * sendPacket; a PING_REPLY goes to recordPingReply.
     */
    receivePacket(packet: CPacketAck): void {
        this.lastReceiveTick = readTickCount() | 0;
        const { sequence, ackSequence } = packet.readHeader();
        this.acknowledgeUpTo(ackSequence);
        let isDuplicate = this.isSeqAtOrBefore(sequence, this.lastInOrderSeq) !== 0;   // already delivered
        if (!isDuplicate) {
            // insert it before the first queued packet that does not come before it
            const scanList = this.receivedList;
            let item = scanList.moveFirst();
            while (item !== 0 && this.isSeqBefore(item.getSequence(), sequence)) {
                item = scanList.moveNext();
            }
            if (item === 0) {
                this.receivedList.insertItem(LIST_INSERT.BACK, packet);
            } else {
                isDuplicate = item.getSequence() === sequence;
                if (!isDuplicate) {
                    this.receivedList.insertItem(LIST_INSERT.BEFORE, packet);
                }
            }
        }
        if (!isDuplicate) {
            // advance the last in-order sequence over the run of queued packets
            const runList = this.receivedList;
            for (let item = runList.moveFirst(); item !== 0; item = runList.moveNext()) {
                const seqCmp = this.isNextSeq(item.getSequence(), this.lastInOrderSeq);
                if (seqCmp) {
                    const t = (this.lastInOrderSeq + 1) >>> 0;
                    this.lastInOrderSeq = (t % 0xffffffff) | 0;
                }
            }
            if (packet.getControlMessageType() === CONTROL_MSG.PING) {
                // Original bug: when readPingMessage fails to parse the stamp, the original uses stack garbage; 0 here.
                const sendTick = packet.readPingMessage().sendTick ?? 0;
                let reply = new CPacketAck().initPacketAck();
                reply.buildPingReply(this.senderId & 0xff, sendTick);
                this.sendPacket(reply);
                return;
            }
            if (packet.getControlMessageType() !== CONTROL_MSG.PING_REPLY) {
                return;
            }
            // Original bug: when readPingReplyMessage fails to parse the stamp, the original uses stack
            // garbage; 0 here.
            this.recordPingReply(packet.readPingReplyMessage().echoedTick ?? 0);
            return;
        }
        packet.destroy(1);
    }

    // Original: sub_45b030 at 0x45b030
    /**
     * Pops head of received list if in sequence, else 0.
     *
     * In sequence means head seq <= last in-order seq (unsigned).
     */
    popReceivedPacket() {
        const list = this.receivedList;
        const packet = list.moveFirst();
        if (packet === 0) {
            return 0;
        }
        const inSeq = this.isSeqAtOrBefore(packet.getSequence(), this.lastInOrderSeq);
        if (!inSeq) {
            return 0;
        }
        list.removeCurrent();
        return packet;
    }

    // Original: sub_45b080 at 0x45b080
    /** Appends to turn packet list, counting TURN_ACK packets. */
    queueTurnPacket(packet: CPacketAck) {
        this.turnPacketList.insertItem(LIST_INSERT.BACK, packet);
        const turnAck = packet.isTurnAck();
        if (!turnAck) {
            return;
        }
        this.turnAckCount = int16(this.turnAckCount + 1);
    }

    // Original: sub_45b0b0 at 0x45b0b0
    /** Stores a copy of the packet in the archived turn list. */
    archiveTurnPacket(packet: CPacketAck) {
        const copy = new CPacketAck().initPacketAck();
        copy.assignFromPacketAck(packet);
        this.archivedTurnList.insertItem(LIST_INSERT.BACK, copy);
    }

    // Original: sub_45b0f3 at 0x45b0f3
    /**
     * Pops head of turn packet list, uncounting TURN_ACK packets.
     *
     * Returns 0 if the list is empty.
     */
    popTurnPacket(): CPacketAck | 0 {
        const packet = this.turnPacketList.moveFirst();
        if (packet === 0) {
            return 0;
        }
        const turnAck = packet.isTurnAck();
        if (turnAck) {
            this.turnAckCount = int16(this.turnAckCount - 1);
        }
        this.turnPacketList.removeCurrent();
        return packet;
    }

    // Original: sub_45b130 at 0x45b130
    /**
     * Iterates the archived turn list: first if restart nonzero, else next.
     *
     * Returns 0 if there is no item.
     */
    nextArchivedPacket(restart: number) {
        let packet;
        if (restart !== 0) {
            packet = this.archivedTurnList.moveFirst();
        } else {
            packet = this.archivedTurnList.moveNext();
        }
        if (packet === 0) {
            return 0;
        }
        return packet;
    }

    // Original: sub_45b170 at 0x45b170
    /**
     * Returns 1 if seq <= ref (unsigned).
     *
     * This and the two below are the slot's own copies of packets.ts isSequenceAtOrBefore / isSequenceBefore /
     * isSequenceSuccessor (the server comm uses those).
     * Unsigned on purpose: sequence numbers are int32 counters that run to 0xfffffffe (negative past 0x7fffffff).
     */
    isSeqAtOrBefore(seq: number, ref: number): 0 | 1 {
        if (ule(seq, ref)) {
            return 1;
        }
        return 0;
    }

    // Original: sub_45b186 at 0x45b186
    /**
     * Returns 1 if seq < ref (unsigned).
     *
     * Unsigned on purpose, as isSeqAtOrBefore.
     */
    isSeqBefore(seq: number, ref: number): 0 | 1 {
        return ult(seq, ref) ? 1 : 0;
    }

    // Original: sub_45b1a0 at 0x45b1a0
    /**
     * Returns 1 if seq is the successor of ref (with wrap).
     *
     * seq == ref + 1, or the wrap case seq == 0 && ref == -2.
     */
    isNextSeq(seq: number, ref: number): 0 | 1 {
        if ((seq | 0) === 0 && (ref | 0) === -2) {
            return 1;
        }
        const refNext = (ref + 1) | 0;
        if (refNext === (seq | 0)) {
            return 1;
        }
        return 0;
    }

    // Original: sub_45b1c7 at 0x45b1c7
    /** Stores current tick as last send time. */
    touchSendTime() {
        const tick = readTickCount();
        this.lastSendTick = tick | 0;
    }

    // Original: sub_45b1e0 at 0x45b1e0
    /**
     * Moves head of outgoing queue to awaiting-ack list and stamps send time.
     *
     * No NULL check on the popped item, as in the original.
     */
    markHeadSent() {
        const queue = this.outgoingQueue;
        const packet = queue.moveFirst();
        queue.removeCurrent();
        this.unackedList.insertItem(LIST_INSERT.BACK, (packet as CPacketAck));
        const tick = readTickCount();
        this.lastSendTick = tick | 0;
    }

    // Original: sub_45b218 at 0x45b218
    /**
     * Returns pointer to the slot's SOCKADDR_IN.
     *
     * The embedded object itself.
     */
    getAddress() {
        return this.peerAddress;
    }

    // Original: sub_45b230 at 0x45b230
    /** Sets own player id byte stamped into packets sent to this slot. */
    setSenderId(id: number) {
        const idByte = id & 0xff;
        this.senderId = int8(idByte);
    }

    // Original: sub_45b250 at 0x45b250
    /**
     * Returns the remote player's id byte.
     *
     * A narrow getter (8 bits; see the header's Divergence note).
     */
    getPlayerId() {
        return this.playerId & 0xff;
    }

    // Original: sub_45b264 at 0x45b264
    /** Returns tick of the last received packet. */
    getLastReceiveTime() {
        return this.lastReceiveTick;
    }

    // Original: sub_45b275 at 0x45b275
    /**
     * Average of the 10 round-trip time samples.
     *
     * Sums the PING_RING_SIZE samples and returns their average (signed division).
     */
    getAverageRoundTrip() {
        let sum = 0;
        let i = 0;
        const end = PING_RING_SIZE;
        do {
            sum = (sum + this.roundTripSamples[i]) | 0;
            i = i + 1;
        } while (end > i);
        // signed, truncates toward zero
        return (sum / PING_RING_SIZE) | 0;
    }

    // Original: sub_45b2b0 at 0x45b2b0
    /**
     * Stores ping timestamp into the 10-entry ring and advances index.
     *
     * Stores timestamp into pingSentTicks at pingRingIndex, then pingRingIndex = (pingRingIndex + 1) % PING_RING_SIZE.
     */
    recordPingSent(timestamp: number) {
        const idx = this.pingRingIndex;
        // No bounds check in the original.
        this.pingSentTicks[idx] = timestamp | 0;
        this.pingRingIndex = (this.pingRingIndex + 1) | 0;
        const ringSize = PING_RING_SIZE;
        const next = this.pingRingIndex;
        const rem = (next % ringSize) | 0;
        this.pingRingIndex = rem;
    }

    // Original: sub_45b2e0 at 0x45b2e0
    /**
     * Matches the echoed ping timestamp, stores a round-trip time sample.
     *
     * Finds the first pingSentTicks entry equal to timestamp; stores (now - entry) into the same index of
     * roundTripSamples and resets the entry to NO_PING_STAMP.
     */
    recordPingReply(timestamp: number) {
        const stamp = timestamp | 0;                               // 32-bit equality
        let i = 0;                                      // index into pingSentTicks
        const end = PING_RING_SIZE;
        let value: number;
        do {
            value = this.pingSentTicks[i];
            if ((value | 0) === stamp) {
                const t = readTickCount();
                const idx = i;
                value = (t - this.pingSentTicks[idx]) | 0;
                this.roundTripSamples[idx] = value;
                this.pingSentTicks[idx] = NO_PING_STAMP;
                return;
            }
            i = i + 1;
        } while (end > i);
    }

    // Original: sub_45b350 at 0x45b350
    /**
     * Deletes every packet in the archived turn list.
     *
     * Returns 0 (the final list-call result).
     */
    clearTurnHistory() {
        return this.archivedTurnList.deleteAllItems();    // the original's inline loop makes the same calls
    }

    // Original: sub_45b4a0 at 0x45b4a0
    /** Returns number of packets awaiting acknowledgement. */
    getUnackedCount() {
        return this.unackedList.getCount();
    }

    // Original: sub_45b4c0 at 0x45b4c0
    /** Returns last in-order received sequence, sent as ack. */
    getAckSequence() {
        return this.lastInOrderSeq;
    }

    // Original: sub_45b4e0 at 0x45b4e0
    /** If in game, return count of queued TURN_ACK packets; else 1. */
    isTurnReady() {
        if (this.inGameFlag !== 0) {
            // a narrow (16-bit) value on this path; see the header's Divergence note
            return this.turnAckCount;
        }
        return 1;
    }

    // Original: sub_45b500 at 0x45b500
    /** Sets the in-game flag word. */
    setInGame(value: number) {
        const flag = int16(value);
        this.inGameFlag = flag;
    }

    // Original: sub_45b520 at 0x45b520
    /**
     * Returns the in-game flag word.
     *
     * A narrow getter (16 bits; see the header's Divergence note).
     */
    isInGame() {
        return this.inGameFlag;
    }

    // Original: sub_45b540 at 0x45b540
    /** Sets the connected flag word; cleared on drop. */
    setConnected(value: number) {
        const flag = int16(value);
        this.connectedFlag = flag;
    }

    // Original: sub_45b560 at 0x45b560
    /**
     * Returns the connected flag word.
     *
     * A narrow getter (16 bits; see the header's Divergence note).
     */
    isConnected() {
        return this.connectedFlag;
    }

    // Original: sub_45b580 at 0x45b580
    /**
     * Returns turn sequence byte recorded when the player dropped.
     *
     * Zero-extended.
     */
    getDropTurn() {
        return this.dropTurn & 0xff;
    }

    // Original: sub_45b5a0 at 0x45b5a0
    /** Records the turn sequence byte at which the player dropped. */
    setDropTurn(turn: number) {
        const turnByte = turn & 0xff;
        this.dropTurn = int8(turnByte);
    }

    // Original: sub_45b5c0 at 0x45b5c0
    /** Returns number of drop notices received for this player. */
    getDropNoticeCount() {
        // a narrow (16-bit) getter; see the header's Divergence note
        return this.dropNoticeCount;
    }

    // Original: sub_45b5e0 at 0x45b5e0
    /** Increments drop notice counter word. */
    incrementDropNoticeCount() {
        this.dropNoticeCount = int16(this.dropNoticeCount + 1);
    }

    // Original: sub_45b600 at 0x45b600
    /**
     * Sets id of peer chosen to resupply this dropped player's turns.
     *
     * Stores the low byte of id.
     */
    setRecoveryPeerId(id: number) {
        const idByte = int8(id);
        this.recoveryPeerId = idByte;
    }

    // Original: sub_45b620 at 0x45b620
    /** Returns id of peer resupplying this dropped player's turns. */
    getRecoveryPeerId() {
        // a narrow (8-bit) getter; see the header's Divergence note
        return this.recoveryPeerId;
    }

    // Original: sub_45b640 at 0x45b640
    /** Returns drop reason word. */
    getDropReason() {
        // a narrow (16-bit) getter; see the header's Divergence note
        return this.dropReason;
    }

    // Original: sub_45b660 at 0x45b660
    /**
     * Stores the low word of reason (the drop reason).
     */
    setDropReason(reason: number) {
        const reasonWord = int16(reason);
        this.dropReason = reasonWord;
    }

    // Original: sub_45b680 at 0x45b680
    /** Returns tick of the last send. */
    getLastSendTime() {
        return this.lastSendTick | 0;
    }

    // Original: sub_45b6a0 at 0x45b6a0
    /** Returns mark word set while rebuilding from the player table. */
    isListed() {
        // a narrow (16-bit) getter; see the header's Divergence note
        return this.listedMark;
    }

    // Original: sub_45b6c0 at 0x45b6c0
    /**
     * Sets player-table mark word; unmarked slots get deleted.
     *
     * Stores the low word of value.
     */
    setListed(value: number) {
        const flag = int16(value);
        this.listedMark = flag;
    }

    // The two constructors differ only in how they fill peerAddress; these are their common first and last steps.

    /**
     * Starts the construction of a slot: the CRefItem and CList constructors, the ids (bytes), the sequence numbers and
     * the receive tick.
     *
     * Split from: CNetPlayerSlot.initNetPlayerSlotFromHost (sub_45aa34) and initNetPlayerSlot (sub_45ab40), which each
     * have a copy.
     */
    private initSlotBegin(id: number, senderId: number) {
        this.initRefItem(0);                               // CRefItem ctor
        this.outgoingQueue.initList();                        // CList ctor
        this.unackedList.initList();
        this.receivedList.initList();
        this.turnPacketList.initList();
        this.archivedTurnList.initList();
        setClass(this, CNetPlayerSlot);
        this.playerId = int8(id);
        this.senderId = int8(senderId);
        this.nextSendSeq = 1;
        this.lastInOrderSeq = 0;
        this.lastReceiveTick = readTickCount() | 0;
        this.turnAckCount = 0;
    }

    /**
     * Ends the construction of a slot: in game and connected, no drop yet, and the ping ring reset.
     *
     * Split from: CNetPlayerSlot.initNetPlayerSlotFromHost (sub_45aa34) and initNetPlayerSlot (sub_45ab40), which each
     * have a copy.
     */
    private initSlotEnd() {
        this.inGameFlag = 1;
        this.connectedFlag = 1;
        this.dropNoticeCount = 0;
        this.dropTurn = 0;                                  // (the original stores the byte above the flag word's 1)
        this.recoveryPeerId = 0;
        for (let k = 0; k < PING_RING_SIZE; k++) {
            this.roundTripSamples[k] = INITIAL_ROUND_TRIP_MS;
            this.pingSentTicks[k] = NO_PING_STAMP;
        }
        this.pingRingIndex = 0;
    }
}
