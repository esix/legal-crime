// The world's turn timer, created for every game (single player too), not only network games. Its PERIOD event is
// scheduled at the start of a game hour. While the game is not running it only reads one received command and returns
// 0. Otherwise it sends the local turn acknowledgement once, ends the local turn when the sync interval has timed out
// and reads received commands (the turn flow: "The game clock" in the CWorld.ts header). Once the next turn has begun
// (the sync phase changed, and the local turn is done or no episode is loaded and joined) it schedules the next PERIOD,
// checks the victory conditions and returns 1. Until then it deletes the first entry of the world's delete queue
// (WORLD_LIST.DELETE_QUEUE) and returns 0. A 0 makes runSchedulerTick keep the event and end the tick, so the event
// fires again on every frame (WM_TIMER) while the turn waits. Extends CGameObject.
// Original: vtable 0x488cbc, size 0x20.
// <imports>
import { int16, int8 } from "../runtime/mem.ts";
import { queryCommStatus } from "./app.ts";
import { CGameObject, CTurnAckControl, setClass } from "./classes.ts";
import { crtOperatorDelete } from "./crt.ts";
import { readTickCount, roundUpToNextPeriod } from "./gameTime.ts";
import { KIND, LIST_OP, WORLD_LIST } from "./ids.ts";
// </imports>
import type { CWorld } from "./classes.ts";

/** Timer event codes of CTurnSyncTimer. */
export const TURN_SYNC_EVENT = {
    /** Read a received command and return whether the game is still running (CWorld schedules it at start). */
    RECEIVE_COMMAND: 1,
    /** The per-period update. */
    PERIOD: 2,
} as const;

// vtable 0x488cbc
export class CTurnSyncTimer extends CGameObject {
    declare world: CWorld;   // set by the constructor, never cleared
    syncStartTick = 0;     // +0x10
    isLocalTurnDone = 0;   // +0x14 this period's turn was ended (sync interval timed out, or on a server comm)
                           // (a separate flag from CWorld.isLocalTurnDone)
    hasSentTurnAck = 0;    // +0x18 this period's CTurnAckControl was issued
    lastSyncPhase = 0;     // +0x1c int8

    // Original: sub_436f80 at 0x436f80
    /** Constructor (CTurnSyncTimer). */
    initTurnSyncTimer(gameWorld: CWorld): this {
        this.initGameObjectDefault();
        setClass(this, CTurnSyncTimer);
        this.world = gameWorld;
        this.syncStartTick = 0;
        return this;
    }

    // Original: sub_436fa7 at 0x436fa7
    /** Starts the first sync period. */
    onAddedToWorld() {
        const timeRef = this.world.getGameTimeValue();
        const periodTime = roundUpToNextPeriod(timeRef);
        this.syncStartTick = readTickCount() | 0;
        this.isLocalTurnDone = 0;
        this.hasSentTurnAck = 0;
        this.lastSyncPhase = int8(this.world.getSyncPhase());
        this.world.scheduleEvent(this, TURN_SYNC_EVENT.PERIOD, periodTime);
    }

    // Original: sub_437000 at 0x437000
    /**
     * Event handler.
     *
     * PERIOD: per-period update; RECEIVE_COMMAND: read a received command and return the game-over state. Other codes
     * return 0.
     */
    onTimerEvent(eventCode: number) {
        let result = 0;
        const code = int16(eventCode);
        if (code === TURN_SYNC_EVENT.PERIOD) {
            if (!this.world.isGameRunning()) {
                this.world.receiveNetworkCommand();
                return 0;
            }
            this.sendTurnAckOnce();
            if (this.isLocalTurnDone === 0) {
                const now = readTickCount();
                const deadline = (this.world.getSyncIntervalMs() + this.syncStartTick) | 0;
                if ((now | 0) > deadline) {
                    this.world.markLocalTurnDoneAndBroadcastNext();
                    this.isLocalTurnDone = 1;
                }
            }
            // getCommStatus is 0 on the peer-to-peer comm and the send window (2 by default) on a server comm: this
            // means "on a server comm the local turn ends at once".
            if (this.isLocalTurnDone === 0 && queryCommStatus() !== 0) {
                this.world.markLocalTurnDoneAndBroadcastNext();
                this.isLocalTurnDone = 1;
            }
            do {
                if (this.world.getSyncPhase() !== this.lastSyncPhase) {
                    break;
                }
            } while (this.world.receiveNetworkCommand());
            if (this.world.getSyncPhase() !== this.lastSyncPhase &&
                (!this.world.isEpisodeLoadedAndJoined() || this.isLocalTurnDone !== 0)) {
                this.isLocalTurnDone = 0;
                this.hasSentTurnAck = 0;
                this.lastSyncPhase = int8(this.world.getSyncPhase());
                const timeRef = this.world.getGameTimeValue();
                const periodTime = roundUpToNextPeriod(timeRef);
                this.syncStartTick = readTickCount() | 0;
                this.world.scheduleEvent(this, TURN_SYNC_EVENT.PERIOD, periodTime);
                this.sendTurnAckOnce();
                this.world.checkVictoryConditionsAndEndEpisode();
                result = 1;
            } else {
                // Otherwise delete the first entry of the world's delete queue.
                const list = this.world.getCategoryList(WORLD_LIST.DELETE_QUEUE);
                const entry = list.seek(LIST_OP.FIRST, 0);
                if (entry) {
                    list.removeCurrent();
                    if (entry.canBeDeleted()) {
                        crtOperatorDelete(entry);
                    }
                }
            }
        } else if (code === TURN_SYNC_EVENT.RECEIVE_COMMAND) {
            this.world.receiveNetworkCommand();            // result unused
            result = this.world.isGameRunning();
        }
        return result;
    }

    /**
     * Issues this period's CTurnAckControl for the local player, unless it was sent already or there is none.
     *
     * Split from: CTurnSyncTimer.onTimerEvent (sub_437000), which has two copies.
     */
    private sendTurnAckOnce() {
        if (this.hasSentTurnAck === 0 && this.world.getLocalPlayer() !== 0) {
            const ack = new CTurnAckControl();
            const syncPhase = this.world.getSyncPhase();
            const localPlayerNumber = this.world.getLocalPlayerNumber();
            this.world.issueCommand(ack.initTurnAckControl(localPlayerNumber, syncPhase));
            this.hasSentTurnAck = 1;
        }
    }

    // Original: sub_437250 at 0x437250
    getKind() {
        return KIND.TURN_SYNC_TIMER;
    }
}
