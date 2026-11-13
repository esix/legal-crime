// Creates control and command objects from their type id, for CGameInput_Packet when it reads the commands of a
// received network packet (the original's saved-game input, CGameInput_File, is dead code).
// <imports>
import {
    CAddPlayerControl, CAssignPlayerNumberControl, CBoardCarCommand, CBribeAllocationCommand, CBuildHQCommand,
    CBuyBusinessCommand, CDemoTimeoutCommand, CExtortCommand, CGiveMoneyCommand, CJoinConfirmedControl,
    CJoinRequestControl, CMapBlockChunkControl, CMapSetupControl, CMapStartPointChunkControl, CNoOpControl,
    CObjectActionCommand, CPatrolCommand, CPoliceRaidCommand, CRecruitCommand, CRepairCommand, CSetAllianceCommand,
    CStartGameControl, CStealCommand, CTurnAckControl, CTurnBeginControl, CUnitOrderCommand, CUpgradeBusinessCommand,
    CVoiceMessageCommand
} from "./classes.ts";
import { crtAssert } from "./crt.ts";
import { FACTORY_ID } from "./ids.ts";
// </imports>
import type { CFactoryObject } from "./classes.ts";

// Original: sub_42fe20 at 0x42fe20
/**
 * OBJCREAT.CPP factory: allocates and constructs the control/command class for a type id.
 *
 * typeId is a FACTORY_ID (ids.ts); only its low byte is used. Unknown ids (COP_MOVE among them: it has no factory)
 * hit assert("0", "World\\OBJCREAT.CPP", 259).
 */
export function createObjectByTypeId(typeId: number): CFactoryObject | 0 {
    let obj: CFactoryObject | 0 = 0;
    switch (typeId & 0xff) {
        case FACTORY_ID.MAP_SETUP:
            obj = new CMapSetupControl().initMapSetupControlDefault();
            break;
        case FACTORY_ID.ADD_PLAYER:
            obj = new CAddPlayerControl().initAddPlayerControlDefault();
            break;
        case FACTORY_ID.START_GAME:
            obj = new CStartGameControl().initStartGameControl();
            break;
        case FACTORY_ID.TURN_ACK:
            obj = new CTurnAckControl().initTurnAckControlDefault();
            break;
        case FACTORY_ID.TURN_BEGIN:
            obj = new CTurnBeginControl().initTurnBeginControlDefault();
            break;
        case FACTORY_ID.JOIN_REQUEST:
            obj = new CJoinRequestControl().initJoinRequestControlDefault();
            break;
        case FACTORY_ID.ASSIGN_PLAYER_NUMBER:
            obj = new CAssignPlayerNumberControl().initAssignPlayerNumberControlDefault();
            break;
        case FACTORY_ID.JOIN_CONFIRMED:
            obj = new CJoinConfirmedControl().initJoinConfirmedControlDefault();
            break;
        case FACTORY_ID.BUY_BUSINESS:
            obj = new CBuyBusinessCommand().initBuyBusinessCommandDefault();
            break;
        case FACTORY_ID.UPGRADE_BUSINESS:
            obj = new CUpgradeBusinessCommand().initUpgradeBusinessCommandDefault();
            break;
        case FACTORY_ID.RECRUIT:
            obj = new CRecruitCommand().initRecruitCommandDefault();
            break;
        case FACTORY_ID.UNIT_ORDER:
            obj = new CUnitOrderCommand().initUnitOrderCommandDefault();
            break;
        case FACTORY_ID.OBJECT_ACTION:
            obj = new CObjectActionCommand().initObjectActionCommandDefault();
            break;
        case FACTORY_ID.BRIBE_ALLOCATION:
            obj = new CBribeAllocationCommand().initBribeAllocationCommandDefault();
            break;
        case FACTORY_ID.BUILD_HQ:
            obj = new CBuildHQCommand().initBuildHQCommandDefault();
            break;
        case FACTORY_ID.REPAIR:
            obj = new CRepairCommand().initRepairCommandDefault();
            break;
        case FACTORY_ID.MAP_BLOCK_CHUNK:
            obj = new CMapBlockChunkControl().initMapBlockChunkControlDefault();
            break;
        case FACTORY_ID.MAP_START_POINT_CHUNK:
            obj = new CMapStartPointChunkControl().initMapStartPointChunkControlDefault();
            break;
        case FACTORY_ID.POLICE_RAID:
            obj = new CPoliceRaidCommand().initPoliceRaidCommandDefault();
            break;
        case FACTORY_ID.EXTORT:
            obj = new CExtortCommand().initExtortCommandDefault();
            break;
        case FACTORY_ID.VOICE_MESSAGE:
            obj = new CVoiceMessageCommand().initVoiceMessageCommandDefault();
            break;
        case FACTORY_ID.SET_ALLIANCE:
            obj = new CSetAllianceCommand().initSetAllianceCommandDefault();
            break;
        case FACTORY_ID.BOARD_CAR:
            obj = new CBoardCarCommand().initBoardCarCommandDefault();
            break;
        case FACTORY_ID.PATROL:
            obj = new CPatrolCommand().initPatrolCommandDefault();
            break;
        case FACTORY_ID.STEAL:
            obj = new CStealCommand().initStealCommandDefault();
            break;
        case FACTORY_ID.GIVE_MONEY:
            obj = new CGiveMoneyCommand().initGiveMoneyCommandDefault();
            break;
        case FACTORY_ID.DEMO_TIMEOUT:
            obj = new CDemoTimeoutCommand().initDemoTimeoutCommandDefault();
            break;
        case FACTORY_ID.NO_OP:
            obj = new CNoOpControl().initNoOpControl();
            break;
        default:
            // assert never returns (throws HostExit)
            crtAssert("0", "World\\OBJCREAT.CPP", 259);
            break;                                       // never reached
    }
    return obj;
}
