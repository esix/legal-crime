// Creates control and command objects from their type id (used when reading saved or network streams).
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
// Only the low byte of typeId is used. The switch dispatches on the targets of the original's 50-entry jump
// table (TYPE_ID_JUMP_TABLE, index id-1). Unknown ids hit assert("0", "World\\OBJCREAT.CPP", 0x103).
/** OBJCREAT.CPP factory: allocates and constructs the control/command class for a type id. */
export function createObjectByTypeId(typeId: number): CFactoryObject | 0 {
    let obj: CFactoryObject | 0 = 0;
    const caseIndex = (typeId & 0xff) - 1;
    const target = ugt(caseIndex, 0x31) ? 0x4301bc : TYPE_ID_JUMP_TABLE[caseIndex];
    switch (target) {
        case 0x42fe3f:                                   // id 1
            obj = new CMapSetupControl().initMapSetupControlDefault();
            break;
        case 0x42fe62:                                   // id 2
            obj = new CAddPlayerControl().initAddPlayerControlDefault();
            break;
        case 0x42fe82:                                   // id 3
            obj = new CStartGameControl().initStartGameControl();
            break;
        case 0x42fea2:                                   // id 4
            obj = new CTurnAckControl().initTurnAckControlDefault();
            break;
        case 0x42fec2:                                   // id 5
            obj = new CTurnBeginControl().initTurnBeginControlDefault();
            break;
        case 0x42fee2:                                   // id 6
            obj = new CJoinRequestControl().initJoinRequestControlDefault();
            break;
        case 0x42ff02:                                   // id 7
            obj = new CAssignPlayerNumberControl().initAssignPlayerNumberControlDefault();
            break;
        case 0x42ff22:                                   // id 19
            obj = new CJoinConfirmedControl().initJoinConfirmedControlDefault();
            break;
        case 0x42ff42:                                   // id 20
            obj = new CBuyBusinessCommand().initBuyBusinessCommandDefault();
            break;
        case 0x42ff62:                                   // id 21
            obj = new CUpgradeBusinessCommand().initUpgradeBusinessCommandDefault();
            break;
        case 0x42ff82:                                   // id 22
            obj = new CRecruitCommand().initRecruitCommandDefault();
            break;
        case 0x42ffa2:                                   // id 23
            obj = new CUnitOrderCommand().initUnitOrderCommandDefault();
            break;
        case 0x42ffc2:                                   // id 24
            obj = new CObjectActionCommand().initObjectActionCommandDefault();
            break;
        case 0x42ffe2:                                   // id 26
            obj = new CBribeAllocationCommand().initBribeAllocationCommandDefault();
            break;
        case 0x430002:                                   // id 27
            obj = new CBuildHQCommand().initBuildHQCommandDefault();
            break;
        case 0x430022:                                   // id 30
            obj = new CRepairCommand().initRepairCommandDefault();
            break;
        case 0x430042:                                   // id 31
            obj = new CMapBlockChunkControl().initMapBlockChunkControlDefault();
            break;
        case 0x430065:                                   // id 32
            obj = new CMapStartPointChunkControl().initMapStartPointChunkControlDefault();
            break;
        case 0x430088:                                   // id 33
            obj = new CPoliceRaidCommand().initPoliceRaidCommandDefault();
            break;
        case 0x4300a8:                                   // id 34
            obj = new CExtortCommand().initExtortCommandDefault();
            break;
        case 0x4300c8:                                   // id 36
            obj = new CVoiceMessageCommand().initVoiceMessageCommandDefault();
            break;
        case 0x4300e8:                                   // id 37
            obj = new CSetAllianceCommand().initSetAllianceCommandDefault();
            break;
        case 0x430108:                                   // id 38
            obj = new CBoardCarCommand().initBoardCarCommandDefault();
            break;
        case 0x430128:                                   // id 39
            obj = new CPatrolCommand().initPatrolCommandDefault();
            break;
        case 0x430148:                                   // id 40
            obj = new CStealCommand().initStealCommandDefault();
            break;
        case 0x430165:                                   // id 41
            obj = new CGiveMoneyCommand().initGiveMoneyCommandDefault();
            break;
        case 0x430182:                                   // id 42
            obj = new CDemoTimeoutCommand().initDemoTimeoutCommandDefault();
            break;
        case 0x43019f:                                   // id 50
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
