// Creates control and command objects from their type id, for CGameInput_Packet when it reads the commands of a
// received network packet (the original's saved-game input, CGameInput_File, is dead code).
// <imports>
import { ugt } from "../runtime/mem.ts";
import { CAddPlayerControl, CAssignPlayerNumberControl, CBoardCarCommand, CBribeAllocationCommand, CBuildHQCommand, CBuyBusinessCommand, CDemoTimeoutCommand, CExtortCommand, CGiveMoneyCommand, CJoinConfirmedControl, CJoinRequestControl, CMapBlockChunkControl, CMapSetupControl, CMapStartPointChunkControl, CNoOpControl, CObjectActionCommand, CPatrolCommand, CPoliceRaidCommand, CRecruitCommand, CRepairCommand, CSetAllianceCommand, CStartGameControl, CStealCommand, CTurnAckControl, CTurnBeginControl, CUnitOrderCommand, CUpgradeBusinessCommand, CVoiceMessageCommand } from "./classes.ts";
import { crtAssert } from "./crt.ts";
// </imports>
import type { CFactoryObject } from "./classes.ts";

// Jump table of createObjectByTypeId's switch (code addresses of the case blocks), indexed by type id - 1 (0..49).
const TYPE_ID_JUMP_TABLE = [
    0x42fe3f, 0x42fe62, 0x42fe82, 0x42fea2, 0x42fec2, 0x42fee2, 0x42ff02, 0x4301bc, 0x4301bc, 0x4301bc,
    0x4301bc, 0x4301bc, 0x4301bc, 0x4301bc, 0x4301bc, 0x4301bc, 0x4301bc, 0x4301bc, 0x42ff22, 0x42ff42,
    0x42ff62, 0x42ff82, 0x42ffa2, 0x42ffc2, 0x4301bc, 0x42ffe2, 0x430002, 0x4301bc, 0x4301bc, 0x430022,
    0x430042, 0x430065, 0x430088, 0x4300a8, 0x4301bc, 0x4300c8, 0x4300e8, 0x430108, 0x430128, 0x430148,
    0x430165, 0x430182, 0x4301bc, 0x4301bc, 0x4301bc, 0x4301bc, 0x4301bc, 0x4301bc, 0x4301bc, 0x43019f,
];

// Original: sub_42fe20 at 0x42fe20
// typeId is a FACTORY_ID (ids.ts); only its low byte is used. The switch dispatches on the targets of the original's 50-entry jump
// table (TYPE_ID_JUMP_TABLE, index id-1). Unknown ids hit assert("0", "World\\OBJCREAT.CPP", 0x103).
/** OBJCREAT.CPP factory: allocates and constructs the control/command class for a type id. */
export function createObjectByTypeId(typeId: number): CFactoryObject | 0 {
    let obj: CFactoryObject | 0 = 0;
    const caseIndex = (typeId & 0xff) - 1;
    const target = ugt(caseIndex, 0x31) ? 0x4301bc : TYPE_ID_JUMP_TABLE[caseIndex];
    switch (target) {
        case 0x42fe3f:                                   // id 1 = FACTORY_ID.MAP_SETUP
            obj = new CMapSetupControl().initMapSetupControlDefault();
            break;
        case 0x42fe62:                                   // id 2 = FACTORY_ID.ADD_PLAYER
            obj = new CAddPlayerControl().initAddPlayerControlDefault();
            break;
        case 0x42fe82:                                   // id 3 = FACTORY_ID.START_GAME
            obj = new CStartGameControl().initStartGameControl();
            break;
        case 0x42fea2:                                   // id 4 = FACTORY_ID.TURN_ACK
            obj = new CTurnAckControl().initTurnAckControlDefault();
            break;
        case 0x42fec2:                                   // id 5 = FACTORY_ID.TURN_BEGIN
            obj = new CTurnBeginControl().initTurnBeginControlDefault();
            break;
        case 0x42fee2:                                   // id 6 = FACTORY_ID.JOIN_REQUEST
            obj = new CJoinRequestControl().initJoinRequestControlDefault();
            break;
        case 0x42ff02:                                   // id 7 = FACTORY_ID.ASSIGN_PLAYER_NUMBER
            obj = new CAssignPlayerNumberControl().initAssignPlayerNumberControlDefault();
            break;
        case 0x42ff22:                                   // id 19 = FACTORY_ID.JOIN_CONFIRMED
            obj = new CJoinConfirmedControl().initJoinConfirmedControlDefault();
            break;
        case 0x42ff42:                                   // id 20 = FACTORY_ID.BUY_BUSINESS
            obj = new CBuyBusinessCommand().initBuyBusinessCommandDefault();
            break;
        case 0x42ff62:                                   // id 21 = FACTORY_ID.UPGRADE_BUSINESS
            obj = new CUpgradeBusinessCommand().initUpgradeBusinessCommandDefault();
            break;
        case 0x42ff82:                                   // id 22 = FACTORY_ID.RECRUIT
            obj = new CRecruitCommand().initRecruitCommandDefault();
            break;
        case 0x42ffa2:                                   // id 23 = FACTORY_ID.UNIT_ORDER
            obj = new CUnitOrderCommand().initUnitOrderCommandDefault();
            break;
        case 0x42ffc2:                                   // id 24 = FACTORY_ID.OBJECT_ACTION
            obj = new CObjectActionCommand().initObjectActionCommandDefault();
            break;
        case 0x42ffe2:                                   // id 26 = FACTORY_ID.BRIBE_ALLOCATION
            obj = new CBribeAllocationCommand().initBribeAllocationCommandDefault();
            break;
        case 0x430002:                                   // id 27 = FACTORY_ID.BUILD_HQ
            obj = new CBuildHQCommand().initBuildHQCommandDefault();
            break;
        case 0x430022:                                   // id 30 = FACTORY_ID.REPAIR
            obj = new CRepairCommand().initRepairCommandDefault();
            break;
        case 0x430042:                                   // id 31 = FACTORY_ID.MAP_BLOCK_CHUNK
            obj = new CMapBlockChunkControl().initMapBlockChunkControlDefault();
            break;
        case 0x430065:                                   // id 32 = FACTORY_ID.MAP_START_POINT_CHUNK
            obj = new CMapStartPointChunkControl().initMapStartPointChunkControlDefault();
            break;
        case 0x430088:                                   // id 33 = FACTORY_ID.POLICE_RAID
            obj = new CPoliceRaidCommand().initPoliceRaidCommandDefault();
            break;
        case 0x4300a8:                                   // id 34 = FACTORY_ID.EXTORT
            obj = new CExtortCommand().initExtortCommandDefault();
            break;
        case 0x4300c8:                                   // id 36 = FACTORY_ID.VOICE_MESSAGE
            obj = new CVoiceMessageCommand().initVoiceMessageCommandDefault();
            break;
        case 0x4300e8:                                   // id 37 = FACTORY_ID.SET_ALLIANCE
            obj = new CSetAllianceCommand().initSetAllianceCommandDefault();
            break;
        case 0x430108:                                   // id 38 = FACTORY_ID.BOARD_CAR
            obj = new CBoardCarCommand().initBoardCarCommandDefault();
            break;
        case 0x430128:                                   // id 39 = FACTORY_ID.PATROL
            obj = new CPatrolCommand().initPatrolCommandDefault();
            break;
        case 0x430148:                                   // id 40 = FACTORY_ID.STEAL
            obj = new CStealCommand().initStealCommandDefault();
            break;
        case 0x430165:                                   // id 41 = FACTORY_ID.GIVE_MONEY
            obj = new CGiveMoneyCommand().initGiveMoneyCommandDefault();
            break;
        case 0x430182:                                   // id 42 = FACTORY_ID.DEMO_TIMEOUT
            obj = new CDemoTimeoutCommand().initDemoTimeoutCommandDefault();
            break;
        case 0x43019f:                                   // id 50 = FACTORY_ID.NO_OP
            obj = new CNoOpControl().initNoOpControl();
            break;
        case 0x4301bc:                                   // default (ids 8..18, 25, 28, 29, 35, 43..49, other)
            // assert never returns (throws HostExit)
            crtAssert("0", "World\\OBJCREAT.CPP", 0x103);
            break;                                       // never reached
        default:
            throw new Error('sub_42fe20: unexpected jump target in table 0x485890');
    }
    return obj;
}
