// Command that recruits a unit at an HQ or a training centre: waits the unit type's recruit time (shortened by the
// player's training centres), then pays and creates the unit.
// Factory id 0x16. Base CCommand. actorIds[0] is the recruit site's id, params[0] the unit type
// (an index into UNIT_TYPES).
// Original: vtable 0x4839d4, size 0x38.
// <imports>
import { int16 } from "../runtime/mem.ts";
import { playGameSound } from "./app.ts";
import {
    CCadillac, CCharacter, CCommand, CGameTimeValue, FACTORY_EVENT, elapsedFraction, setClass
} from "./classes.ts";
import { UNIT_TYPES } from "./gameData.ts";
import { FACTORY_ID, FAVOUR, UNIT_TYPE } from "./ids.ts";
import { SOUND } from "./soundIds.ts";
// </imports>
import type { CBusinessBuilding, CHotelHQ, CPlayer, CWorld } from "./classes.ts";

// Favour action required to recruit each unit type 0..11 (table at 0x483790); FAVOUR.NONE = none.
const RECRUIT_FAVOURS = [
    FAVOUR.NONE,                    // THUG
    FAVOUR.RECRUIT_PISTOL_MAN,      // PISTOL_MAN
    FAVOUR.RECRUIT_THOMPSON_MAN,    // THOMPSON_MAN
    FAVOUR.RECRUIT_TERRORIST,       // TERRORIST
    FAVOUR.RECRUIT_SNIPER,          // SNIPER
    FAVOUR.RECRUIT_CADILLAC,        // CADILLAC
    FAVOUR.NONE,                    // 6
    FAVOUR.NONE,                    // COLLECTOR
    FAVOUR.RECRUIT_SHOTGUN_MAN,     // SHOTGUN_MAN
    FAVOUR.RECRUIT_HITMAN,          // HITMAN
    FAVOUR.NONE,                    // 10
    FAVOUR.RECRUIT_THIEF            // THIEF
];

// Recruit sound per unit type 0..HITMAN (a switch on a jump table in the original).
const RECRUIT_SOUNDS = [
    SOUND.THUG_ARRIVE,              // THUG
    SOUND.PISTOL_ARRIVE,            // PISTOL_MAN
    SOUND.THOMPSON_ARRIVE,          // THOMPSON_MAN
    SOUND.BOMBMAN_ARRIVE,           // TERRORIST
    SOUND.SNIPER_ARRIVE,            // SNIPER
    SOUND.NEW_CAR,                  // CADILLAC
    SOUND.THUG_ARRIVE,              // 6
    SOUND.THUG_ARRIVE,              // COLLECTOR
    SOUND.SHOTGUN_ARRIVE,           // SHOTGUN_MAN
    SOUND.HITMAN_ARRIVE,            // HITMAN
];

/** Timer event codes of CRecruitCommand. */
const RECRUIT_EVENT = {
    /** The recruit time is over: pay and create the unit. */
    READY: 0x3e8,
} as const;

// vtable 0x4839d4
export class CRecruitCommand extends CCommand {
    // The HQ or a training centre, resolved from actorIds[0] at the start
    recruitSite: CHotelHQ | CBusinessBuilding | 0 = 0;   // +0x28
    recruitUnitType = 0;                                 // +0x2c index into UNIT_TYPES
    startTime = new CGameTimeValue();                    // +0x30 CGameTimeValue
    endTime = new CGameTimeValue();                      // +0x34 CGameTimeValue
    // Original: sub_4274b5 at 0x4274b5
    /** Constructor (CRecruitCommand). */
    initRecruitCommand(world: CWorld, site: CHotelHQ | CBusinessBuilding, unitType: number): this {
        this.initCommand(world);
        this.startTime.clearValue();
        this.endTime.clearValue();
        setClass(this, CRecruitCommand);
        this.allocArgLists(1, 0, 1);              // 1 actor id, 0 target ids, 1 param
        const id = site.getObjectId();      // 16-bit id
        this.setActorId(0, id);
        this.setParam(0, unitType);
        return this;
    }

    // Original: sub_430310 at 0x430310
    /**
     * Default constructor (CRecruitCommand).
     *
     * Used by the object factory.
     */
    initRecruitCommandDefault(): this {
        this.initCommand(0);
        this.startTime.clearValue();
        this.endTime.clearValue();
        setClass(this, CRecruitCommand);
        return this;
    }

    // Original: sub_427505 at 0x427505
    /**
     * Execute.
     *
     * The event code is read as a word. FACTORY_EVENT.EXECUTE occupies the idle recruit site for the unit type's
     * recruitTime (UNIT_TYPES) divided by the issuing player's countRecruitSlots() (1 plus its training centres);
     * RECRUIT_EVENT.READY then, if the player can pay the cost and the unit type's favour, pays both and creates the
     * unit near the site; either way READY finishes the command and frees the site. An EXECUTE that finds the site
     * gone or busy, or the player dead, returns without starting anything.
     */
    onTimerEvent(eventCode: number) {
        // getObjectById reads only the low word of the id
        if (!this.world.getObjectById(this.actorId(0))) {
            return 1;
        }
        if (!this.getIssuingPlayer()) {
            return 1;
        }
        const code = eventCode & 0xffff;
        if (code === FACTORY_EVENT.EXECUTE) {
            this.startRecruiting();
            return 1;
        }
        if (code !== RECRUIT_EVENT.READY) {
            return 1;
        }
        this.payAndCreateUnit();
        this.finishCommand();
        (this.recruitSite as CHotelHQ | CBusinessBuilding).setCurrentCommand(0);
        return 1;
    }

    /**
     * EXECUTE: resolves recruitSite from actorIds[0]; if the player is alive and the site exists and is idle, occupies
     * the site and schedules RECRUIT_EVENT.READY after the unit type's recruitTime divided by the player's
     * countRecruitSlots().
     *
     * Split from: CRecruitCommand.onTimerEvent (sub_427505).
     */
    private startRecruiting() {
        this.recruitSite = this.world.getObjectById(this.actorId(0)) as CHotelHQ | CBusinessBuilding | 0;
        const player = this.getIssuingPlayer() as CPlayer;   // tested by onTimerEvent
        if (!player.isAlive()) {
            return;
        }
        if (!this.recruitSite) {
            return;
        }
        if (this.recruitSite.getCurrentCommand() !== 0) {
            return;
        }
        this.recruitUnitType = this.param(0) | 0;
        this.startTime.setValue(this.world.getGameTimeValue());
        const now = this.world.getGameTimeValue();
        const duration = UNIT_TYPES[this.recruitUnitType].recruitTime;
        // (The original asks for the issuing player again.)
        const bases = int16((this.getIssuingPlayer() as CPlayer).countRecruitSlots());
        // signed 32-bit division, truncates toward zero
        const scaledDuration = (duration / bases) | 0;
        const endValue = (now + scaledDuration) | 0;
        this.endTime.setValue(endValue >>> 0);
        this.recruitSite.setCurrentCommand(this);
        const end = this.endTime.getValue();
        this.world.scheduleEvent(this, RECRUIT_EVENT.READY, end);
    }

    /**
     * READY: if the player can pay the unit type's cost and favour (RECRUIT_FAVOURS), pays both and creates the unit
     * on a road cell near the recruit site, with its arrival sound for the local player.
     *
     * Split from: CRecruitCommand.onTimerEvent (sub_427505).
     */
    private payAndCreateUnit() {
        const player = this.getIssuingPlayer() as CPlayer;
        if (player.canAfford(UNIT_TYPES[this.recruitUnitType].cost)) {
            // Favour required per unit type; FAVOUR.NONE = none. (The original copies RECRUIT_FAVOURS to
            // the stack first.)
            // Original bug: no bounds check; a type >= 12 reads past the stack copy (here the lookup yields undefined).
            const favourId = RECRUIT_FAVOURS[this.recruitUnitType];
            let ok = true;
            if (favourId !== FAVOUR.NONE && !player.spendFavoursFor(favourId)) {
                ok = false;
            }
            if (ok) {
                player.spendMoney(UNIT_TYPES[this.recruitUnitType].cost);
                let unit;
                if (this.recruitUnitType !== UNIT_TYPE.CADILLAC) {
                    const newUnit = new CCharacter();
                    const owner = this.getIssuingPlayer() as CPlayer;
                    // type, read before the cell search
                    const type = this.recruitUnitType;
                    const road =
                        this.world.findFreeRoadCellNearObject(this.recruitSite as CHotelHQ | CBusinessBuilding);
                    unit = newUnit.initCharacter(this.world, road, type, owner);
                } else {
                    const newUnit = new CCadillac();
                    const owner = this.getIssuingPlayer() as CPlayer;
                    const road = this.world.findFreeUnrestrictedRoadCellNearObject(this.recruitSite as CHotelHQ | CBusinessBuilding);
                    unit = newUnit.initCadillac(this.world, road, owner);
                }
                this.world.registerObject(unit);
                if (this.world.getLocalPlayer() === player) {
                    const type = this.recruitUnitType;
                    // The thug's sound for the types above HITMAN.
                    playGameSound((type >>> 0) > UNIT_TYPE.HITMAN ? SOUND.THUG_ARRIVE : RECRUIT_SOUNDS[type], 0);
                }
            }
        }
    }

    // Original: sub_427850 at 0x427850
    /** The elapsed fraction of the recruit time (elapsedFraction). */
    getProgress(): number {
        return elapsedFraction(this.world, this.startTime, this.endTime);
    }

    // Original: sub_429830 at 0x429830
    getFactoryId() {
        return FACTORY_ID.RECRUIT;
    }
}

