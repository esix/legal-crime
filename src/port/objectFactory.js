// Creates control and command objects from their type id (used when reading saved or network streams).
// <imports>
import { ro_u32 } from "../runtime/image.js";
import { ugt } from "../runtime/mem.js";
import { CAddPlayerControl, CAssignPlayerNumberControl, CBoardCarCommand, CBribeAllocationCommand, CBuildHQCommand, CBuyBusinessCommand, CDemoTimeoutCommand, CExtortCommand, CGiveMoneyCommand, CJoinConfirmedControl, CJoinRequestControl, CMapBlockChunkControl, CMapSetupControl, CMapStartPointChunkControl, CNoOpControl, CObjectActionCommand, CPatrolCommand, CPoliceRaidCommand, CRecruitCommand, CRepairCommand, CSetAllianceCommand, CStartGameControl, CStealCommand, CTurnAckControl, CTurnBeginControl, CUnitOrderCommand, CUpgradeBusinessCommand, CVoiceMessageCommand } from "./classes.ts";
import { crtAssert } from "./crt.js";
// </imports>

// Original: sub_42fe20 at 0x42fe20
// cdecl (s0 = object type id, read as byte), plain ret. Object factory (World\OBJCREAT.CPP): allocates and
// constructs the control/command class for the id via the jump table 0x485890 (50 entries, index id-1, read
// from the image). Unknown ids hit __assert("0", "World\\OBJCREAT.CPP", 0x103). The jump-table cases
// (fragments sub_42fe3f, sub_42fe62, sub_42fe82, sub_42fea2, sub_42fec2, sub_42fee2, sub_42ff02, sub_42ff22
// and the further unnamed ones up to 0x43019f) are ported inline below.
/** OBJCREAT.CPP factory: allocates and constructs the control/command class for a type id. */
export function createObjectByTypeId(typeId) {
    let obj = 0;
    const caseIndex = (typeId & 0xff) - 1;
    const target = ugt(caseIndex, 0x31) ? 0x4301bc : ro_u32(0x485890 + (caseIndex * 4));
    let p;
    switch (target) {
        case 0x42fe3f:                                   // ---- 0x42fe3f (fragment sub_42fe3f), id 1 ----
            p = new CMapSetupControl().initMapSetupControlDefault();
            obj = p;
            break;
        case 0x42fe62:                                   // ---- 0x42fe62 (fragment sub_42fe62), id 2 ----
            p = new CAddPlayerControl().initAddPlayerControlDefault();
            obj = p;
            break;
        case 0x42fe82:                                   // ---- 0x42fe82 (fragment sub_42fe82), id 3 ----
            p = new CStartGameControl().initStartGameControl();
            obj = p;
            break;
        case 0x42fea2:                                   // ---- 0x42fea2 (fragment sub_42fea2), id 4 ----
            p = new CTurnAckControl().initTurnAckControlDefault();
            obj = p;
            break;
        case 0x42fec2:                                   // ---- 0x42fec2 (fragment sub_42fec2), id 5 ----
            p = new CTurnBeginControl().initTurnBeginControlDefault();
            obj = p;
            break;
        case 0x42fee2:                                   // ---- 0x42fee2 (fragment sub_42fee2), id 6 ----
            p = new CJoinRequestControl().initJoinRequestControlDefault();
            obj = p;
            break;
        case 0x42ff02:                                   // ---- 0x42ff02 (fragment sub_42ff02), id 7 ----
            p = new CAssignPlayerNumberControl().initAssignPlayerNumberControlDefault();
            obj = p;
            break;
        case 0x42ff22:                                   // ---- 0x42ff22 (fragment sub_42ff22), id 19 ----
            p = new CJoinConfirmedControl().initJoinConfirmedControlDefault();
            obj = p;
            break;
        case 0x42ff42:                                   // ---- 0x42ff42, id 20 ----
            p = new CBuyBusinessCommand().initBuyBusinessCommandDefault();
            obj = p;
            break;
        case 0x42ff62:                                   // ---- 0x42ff62, id 21 ----
            p = new CUpgradeBusinessCommand().initUpgradeBusinessCommandDefault();
            obj = p;
            break;
        case 0x42ff82:                                   // ---- 0x42ff82, id 22 ----
            p = new CRecruitCommand().initRecruitCommandDefault();
            obj = p;
            break;
        case 0x42ffa2:                                   // ---- 0x42ffa2, id 23 ----
            p = new CUnitOrderCommand().initUnitOrderCommandDefault();
            obj = p;
            break;
        case 0x42ffc2:                                   // ---- 0x42ffc2, id 24 ----
            p = new CObjectActionCommand().initObjectActionCommandDefault();
            obj = p;
            break;
        case 0x42ffe2:                                   // ---- 0x42ffe2, id 26 ----
            p = new CBribeAllocationCommand().initBribeAllocationCommandDefault();
            obj = p;
            break;
        case 0x430002:                                   // ---- 0x430002, id 27 ----
            p = new CBuildHQCommand().initBuildHQCommandDefault();
            obj = p;
            break;
        case 0x430022:                                   // ---- 0x430022, id 30 ----
            p = new CRepairCommand().initRepairCommandDefault();
            obj = p;
            break;
        case 0x430042:                                   // ---- 0x430042, id 31 ----
            p = new CMapBlockChunkControl().initMapBlockChunkControlDefault();
            obj = p;
            break;
        case 0x430065:                                   // ---- 0x430065, id 32 ----
            p = new CMapStartPointChunkControl().initMapStartPointChunkControlDefault();
            obj = p;
            break;
        case 0x430088:                                   // ---- 0x430088, id 33 ----
            p = new CPoliceRaidCommand().initPoliceRaidCommandDefault();
            obj = p;
            break;
        case 0x4300a8:                                   // ---- 0x4300a8, id 34 ----
            p = new CExtortCommand().initExtortCommandDefault();
            obj = p;
            break;
        case 0x4300c8:                                   // ---- 0x4300c8, id 36 ----
            p = new CVoiceMessageCommand().initVoiceMessageCommandDefault();
            obj = p;
            break;
        case 0x4300e8:                                   // ---- 0x4300e8, id 37 ----
            p = new CSetAllianceCommand().initSetAllianceCommandDefault();
            obj = p;
            break;
        case 0x430108:                                   // ---- 0x430108, id 38 ----
            p = new CBoardCarCommand().initBoardCarCommandDefault();
            obj = p;
            break;
        case 0x430128:                                   // ---- 0x430128, id 39 ----
            p = new CPatrolCommand().initPatrolCommandDefault();
            obj = p;
            break;
        case 0x430148:                                   // ---- 0x430148, id 40 ----
            p = new CStealCommand().initStealCommandDefault();
            obj = p;
            break;
        case 0x430165:                                   // ---- 0x430165, id 41 ----
            p = new CGiveMoneyCommand().initGiveMoneyCommandDefault();
            obj = p;
            break;
        case 0x430182:                                   // ---- 0x430182, id 42 ----
            p = new CDemoTimeoutCommand().initDemoTimeoutCommandDefault();
            obj = p;
            break;
        case 0x43019f:                                   // ---- 0x43019f, id 50 ----
            p = new CNoOpControl().initNoOpControl();
            obj = p;
            break;
        case 0x4301bc:                                   // ---- 0x4301bc: default (ids 8..18, 25, 28, 29, 35, 43..49, other) ----
            // __assert, noreturn: throws HostExit, §12e
            crtAssert(0x485878, 0x48587a, 0x103);
            break;                                       // falls through to 0x4301d0 (never reached)
        default:
            throw new Error('sub_42fe20: unexpected jump target in table 0x485890');
    }
    return obj;
}
