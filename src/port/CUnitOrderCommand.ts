// Player order sending a unit to a target object, in one of several action modes (ORDER_ACTION); extends
// CMovementCommand.
// Factory id 0x17. actorIds[0], targetIds[0] and params[0] hold the actor id, target id and mode; on the first
// Execute the mode is copied into actionMode.
// Original: vtable 0x483a60, size 0x60.
// <imports>
import { int16 } from "../runtime/mem.ts";
import { CMovementCommand, FACTORY_EVENT, ORDER_MODE, SOUND_EVENT, setClass } from "./classes.ts";
import { FACTORY_ID, KIND, WORLD_LIST } from "./ids.ts";
// </imports>
import type { CCharacter, CExtortCommand, CMapObject, CWorld } from "./classes.ts";

/**
 * Action modes of a unit order (params[0], actionMode): what the unit does on the way and at the target.
 *
 * Source of truth: the switch in onTimerEvent (orderTarget and orderMode per action) and steerByCurrentCommand
 * (character/perception.ts), which steers the unit by getActionMode() while the order runs. The order itself only moves
 * the unit: when the unit engages, the scan cancels the order and the unit attacks on its own.
 */
export const ORDER_ACTION = {
    /** Move only: no order target; the scan does not engage (Force Go To, the terrorist's Go To, steal, collect). */
    MOVE: 0,
    /** Attack the order target only (Force Attack, the terrorist's Attack). */
    ATTACK_TARGET: 1,
    /** Move, attacking an enemy unit that comes in range on the way (Go To, extort, board a car). */
    MOVE_ENGAGE: 2,
    /** Attack the order target, or a nearer enemy unit in range; the unit then pursues (Attack, patrol, the AI). */
    ATTACK: 3,
    /** Frenzy: on the way, attack the nearest enemy unit, or else the nearest enemy building. */
    FRENZY: 4,
} as const;

// vtable 0x483a60
export class CUnitOrderCommand extends CMovementCommand {
    declare actor: CCharacter | 0;   // unit orders are given to characters
    actionMode = 0;   // +0x5c ORDER_ACTION, copied from params[0] at the start
    // Original: sub_4284b0 at 0x4284b0
    /** Constructor (CUnitOrderCommand). */
    initUnitOrderCommand(world: CWorld, target: CMapObject, actor: CCharacter, mode: number): this {
        this.initMovementCommand(world);
        setClass(this, CUnitOrderCommand);
        this.allocArgLists(1, 1, 1);               // 1 actor, 1 target, 1 param
        const actorId = actor.getObjectId();
        this.setActorId(0, actorId);
        const targetId = target.getObjectId();
        this.setTargetId(0, targetId);
        this.setParam(0, mode);
        return this;
    }

    // Original: sub_429ae0 at 0x429ae0
    /**
     * Default constructor (CUnitOrderCommand).
     *
     * Used by the command factory.
     */
    initUnitOrderCommandDefault(): this {
        this.initMovementCommandDefault();
        setClass(this, CUnitOrderCommand);
        return this;
    }

    // Original: sub_428500 at 0x428500
    /**
     * Execute.
     *
     * FACTORY_EVENT.EXECUTE resolves the ids, replaces the actor's current command with this one and sets its order
     * target and mode; then the movement runs until the target or actor dies.
     */
    onTimerEvent(eventCode: number) {
        if (int16(eventCode) === FACTORY_EVENT.EXECUTE) {
            this.actor = this.world.getObjectById(this.actorId(0)) as CCharacter | 0;
            this.destination = this.world.getObjectById(this.targetId(0)) as CMapObject | 0;
            this.actionMode = this.param(0) | 0;
            if (!this.actor) {
                return 1;
            }
            if (!this.destination) {
                return 1;
            }
            if (!this.world.isInNetworkGame()) {
                const host = this.actor.getHostObject();
                if (host) {
                    if (host.getKind() === KIND.COP) {
                        return 1;
                    }
                    if (host.getKind() === KIND.CHARACTER) {
                        return 1;
                    }
                }
            }
            if (this.actor.getCurrentCommand() !== 0) {
                const previous = this.actor.getCurrentCommand() as CUnitOrderCommand;
                if (previous.getFactoryId() === FACTORY_ID.EXTORT && this.getFactoryId() === FACTORY_ID.EXTORT &&
                    previous.getTargetObject() === this.destination) {
                    // FACTORY_ID.EXTORT is CExtortCommand
                    const attempts = (previous as CExtortCommand).getAttemptCount();
                    (this as CUnitOrderCommand as CExtortCommand).setAttemptCount(attempts);
                }
                (this.actor.getCurrentCommand() as CUnitOrderCommand).cancelCommand();
                this.resumeStepPending = 1;
            }
            this.actor.setCurrentCommand(this);
            const mode = this.actionMode;
            switch (mode) {
                case ORDER_ACTION.ATTACK_TARGET:
                    this.actor.setOrderTarget(this.destination);
                    this.actor.setOrderMode(ORDER_MODE.DEFAULT);
                    break;
                case ORDER_ACTION.MOVE:
                case ORDER_ACTION.MOVE_ENGAGE:
                    this.actor.setOrderTarget(0);
                    this.actor.setOrderMode(ORDER_MODE.DEFAULT);
                    break;
                case ORDER_ACTION.ATTACK:
                    this.actor.setOrderTarget(this.destination);
                    this.actor.setOrderMode(ORDER_MODE.PURSUE);
                    break;
                case ORDER_ACTION.FRENZY:
                    this.actor.setOrderTarget(this.destination);
                    this.actor.setOrderMode(ORDER_MODE.FRENZY);
                    break;
            }
        }
        const target = this.destination;
        if (target && target.isAlive() && (this.actor as CCharacter).isAlive()) {
            return super.onTimerEvent(eventCode);
        }
        this.finishCommand();
        return 1;
    }

    // Original: sub_4286f0 at 0x4286f0
    /** Queues the command for deletion (WORLD_LIST.DELETE_QUEUE) and clears the actor's current command. */
    finishCommand() {
        this.world.addToCategoryList(this, WORLD_LIST.DELETE_QUEUE);
        (this.actor as CCharacter).setCurrentCommand(0);
    }

    // Original: sub_428711 at 0x428711
    /** Plays the actor's order voice (SOUND_EVENT.ORDER_ACK) when the actor belongs to the local player. */
    onBeforeIssue() {
        const actor = this.world.getObjectById(this.actorId(0)) as CCharacter | 0;
        if (!actor) {
            return;
        }
        const owner = actor.getOwner();
        const localPlayer = this.world.getLocalPlayer();
        if (owner !== localPlayer) {
            return;
        }
        actor.playEventSound(SOUND_EVENT.ORDER_ACK);
    }

    // Original: sub_4298e0 at 0x4298e0
    getFactoryId(): number {
        return FACTORY_ID.UNIT_ORDER;
    }

    // Original: sub_429930 at 0x429930
    /** Returns the action mode copied from the param list at execute. */
    getActionMode() {
        return this.actionMode;
    }

    // Original: sub_4298b0 at 0x4298b0
    /**
     * Returns the command's timestamp (moveStartTime).
     *
     * (The original copies the time into a CGameTimeValue it is given and returns that.)
     */
    getTimestamp(): number {
        return this.moveStartTime.value >>> 0;
    }
}

