// Game classes and their inheritance, one per original vtable. Each vtable slot is a method named after its
// byte offset (vt1f8 = slot +0x1f8); it forwards to the ported function that implements it.
// An object's class is set by its constructor with setClass, as C++ constructors and destructors set the vtable.
/* eslint-disable */
import { sub_461690, sub_461781, sub_4618d0, sub_461b05, sub_461b80, sub_461bd7, sub_461c40, sub_461ca8, sub_461d40, sub_461e10, sub_461f24, sub_461f88, sub_462028 } from './CAIPlayer_part1.js';
import { sub_4620d7, sub_4623e4, sub_462460, sub_462480, sub_462590, sub_4626b5, sub_462940 } from './CAIPlayer_part2.js';
import { sub_41fba0, sub_41fc15, sub_41fd70, sub_41fda0, sub_41fe20, sub_41fe80, sub_41ff60, sub_420112, sub_420150, sub_420960, sub_420970, sub_420980, sub_420990, sub_4209a0, sub_4209c0, sub_4209d0, sub_4209f0, sub_420a00 } from './CBlockBase.js';
import { sub_442140 } from './CBuffer256_part4.js';
import { sub_420d80, sub_420e50, sub_420e70, sub_420ec7, sub_420ed5, sub_4211f0, sub_421370, sub_421c53, sub_421c60, sub_421c80, sub_421ca0, sub_421cc0, sub_421cf5, sub_421e40, sub_422056 } from './CBusinessBuilding_part1.js';
import { sub_422070, sub_422158, sub_422224, sub_422244, sub_422276, sub_422af4, sub_422bc5, sub_422c60, sub_422c80, sub_422d82, sub_422de0, sub_422e10, sub_422e50, sub_422e57, sub_422e60, sub_422f13, sub_422f50, sub_422fb4, sub_4232c1, sub_423330 } from './CBusinessBuilding_part2.js';
import { sub_4234a3, sub_4234c0, sub_4234d0, sub_423500, sub_4237b0, sub_423800, sub_423840, sub_423861, sub_423880, sub_4238b0, sub_4238d8, sub_423900, sub_423930, sub_423960, sub_423980, sub_423990, sub_4239a0, sub_4239c0, sub_4239e0, sub_423a00, sub_423a10, sub_423a20, sub_423a40, sub_423a60, sub_423a80 } from './CBusinessBuilding_part3.js';
import { sub_460990, sub_460a91, sub_460ae4 } from './CCDAudio.js';
import { sub_4584b2, sub_458690, sub_4586a8, sub_458900, sub_4589b0, sub_458b83, sub_458bf2, sub_458c70, sub_458cc8 } from './CCUDPGameCommunication_part1.js';
import { sub_4595d0, sub_459bb0, sub_459dc0, sub_459e06, sub_459e60, sub_459e87, sub_459ec0, sub_459f20, sub_459f40, sub_459f60, sub_459f74, sub_459fa0, sub_459fc8 } from './CCUDPGameCommunication_part2.js';
import { sub_45b3a0 } from './CCUDPGameCommunication_part3.js';
import { sub_4654b3, sub_465657, sub_465670, sub_4657d0, sub_465897, sub_465b81, sub_465e00, sub_465e43 } from './CCUDPGameServerComm_part1.js';
import { sub_465ed7, sub_465f00, sub_465f33, sub_465f50, sub_465f70, sub_465f84, sub_465fb0, sub_465fd8, sub_466306, sub_466334, sub_466368, sub_466395 } from './CCUDPGameServerComm_part2.js';
import { sub_466400, sub_466430, sub_466440 } from './CCUDPGameServerComm_part3.js';
import { sub_42ee30, sub_42ee90, sub_42ef07, sub_42f003, sub_42f0e0, sub_42f138, sub_42f1b0, sub_42f1d3, sub_42f220, sub_42f270, sub_42f370, sub_42f3c2, sub_42f475, sub_42f494, sub_42f4e0, sub_42f540, sub_42fd30 } from './CCadillac.js';
import { sub_42a438, sub_42a460, sub_42a477, sub_42a535, sub_42a884, sub_42a890, sub_42a8c0, sub_42a8e1, sub_42a9d0, sub_42aa68, sub_42aa86 } from './CCharacter_part1.js';
import { sub_42b3c0, sub_42b490, sub_42b500, sub_42b6f0, sub_42b750, sub_42b880, sub_42b8a3, sub_42bbb0, sub_42bc00, sub_42bcf7, sub_42bd15, sub_42c0a0, sub_42c0c0, sub_42c172, sub_42c1f6 } from './CCharacter_part2.js';
import { sub_42c503, sub_42c6c6, sub_42c760, sub_42c868, sub_42c890, sub_42c960, sub_42ca30, sub_42ca90, sub_42cab0, sub_42cad0, sub_42caf0, sub_42cce5, sub_42ced7, sub_42cef8, sub_42d250, sub_42d2c1, sub_42d5e8, sub_42d890 } from './CCharacter_part3.js';
import { sub_42d8d0, sub_42e385, sub_42e420, sub_42e454, sub_42e4c1, sub_42e4f3, sub_42e511, sub_42e600, sub_42e610, sub_42e660, sub_42e8d0, sub_42eb70, sub_42ec08, sub_42ec88, sub_42ecc2, sub_42ece0, sub_42f9c0, sub_42f9f0, sub_42fa00, sub_42fa20, sub_42fa30, sub_42fa50, sub_42fa60, sub_42fa80 } from './CCharacter_part4.js';
import { sub_42faa0, sub_42fac0, sub_42fae0, sub_42fb00, sub_42fb20, sub_42fb40, sub_42fb60, sub_42fb80, sub_42fba0, sub_42fbc0, sub_42fbe0, sub_42fc00 } from './CCharacter_part5.js';
import { sub_420790, sub_4208d0, sub_420bf0 } from './CCityBlock.js';
import { sub_424280, sub_4242d0, sub_4242f0, sub_426b11, sub_426b50, sub_426c60, sub_426da4, sub_426ea0, sub_426f10, sub_426f24, sub_426f40, sub_429780 } from './CCommand.js';
import { sub_424310, sub_424330, sub_4279e7, sub_428470, sub_428490 } from './CCommandEx.js';
import { sub_423ee0, sub_423f50, sub_424270, sub_424290 } from './CCommandEx_480b1c.js';
import { sub_446123, sub_4461a4, sub_4462b4, sub_4466d0, sub_4466e0 } from './CCommandEx_48da88.js';
import { sub_428d62, sub_429b00, sub_429b10 } from './CCommand_483dc0.js';
import { sub_426f98, sub_4297b0, sub_4297c0 } from './CCommand_Id20.js';
import { sub_427050, sub_427450, sub_4297f0, sub_429800 } from './CCommand_Id21.js';
import { sub_427505, sub_427850, sub_429830, sub_429840 } from './CCommand_Id22.js';
import { sub_428500, sub_4286f0, sub_428711, sub_4298e0, sub_4298f0, sub_429930 } from './CCommand_Id23.js';
import { sub_428793, sub_4287e4, sub_429950, sub_429960 } from './CCommand_Id24.js';
import { sub_428851, sub_429990, sub_4299a0 } from './CCommand_Id26.js';
import { sub_428901, sub_4299d0, sub_4299e0 } from './CCommand_Id27.js';
import { sub_4289e8, sub_428b63, sub_429a10, sub_429a20 } from './CCommand_Id30.js';
import { sub_4304d0, sub_4304e0, sub_445cf1, sub_445d72, sub_446060 } from './CCommand_Id33.js';
import { sub_428c11, sub_428cd5, sub_429a50, sub_429a60, sub_429aa0, sub_429ac0 } from './CCommand_Id34.js';
import { sub_430520, sub_430530, sub_447962 } from './CCommand_Id36.js';
import { sub_430560, sub_430570, sub_432ae0 } from './CCommand_Id37.js';
import { sub_42ed10, sub_42fc90, sub_42fca0 } from './CCommand_Id38.js';
import { sub_429375, sub_4293c7, sub_429450, sub_429b70, sub_429b80 } from './CCommand_Id39.js';
import { sub_42f6e0, sub_42fce0, sub_42fcf0 } from './CCommand_Id40.js';
import { sub_4294b0, sub_429bc0, sub_429bd0 } from './CCommand_Id41.js';
import { sub_429658, sub_429c00, sub_429c10 } from './CCommand_Id42.js';
import { sub_403440, sub_404ad0 } from './CControl.js';
import { sub_403450, sub_403457, sub_403480, sub_403607, sub_403640, sub_403690, sub_4037b6, sub_403c20, sub_403c80, sub_404af0, sub_404b10, sub_404b30 } from './CControl_Id01.js';
import { sub_404091, sub_404098, sub_4042c6, sub_4042f5 } from './CControl_Id02.js';
import { sub_4043d0, sub_404c60 } from './CControl_Id02Ex.js';
import { sub_404622, sub_404630, sub_404650, sub_404657 } from './CControl_Id03.js';
import { sub_404680, sub_404687, sub_4046a5, sub_4046d1 } from './CControl_Id04.js';
import { sub_404756, sub_404760, sub_404788, sub_4047a3 } from './CControl_Id05.js';
import { sub_404808, sub_404810, sub_404830, sub_404860 } from './CControl_Id06.js';
import { sub_404927, sub_404930, sub_404950, sub_404980 } from './CControl_Id07.js';
import { sub_404a10, sub_404a17 } from './CControl_Id19.js';
import { sub_403e10, sub_403e86, sub_403f00, sub_404be0 } from './CControl_Id31.js';
import { sub_403fa0, sub_404004, sub_404067, sub_404bf0 } from './CControl_Id32.js';
import { sub_404a56, sub_404a60, sub_404a70, sub_404a77 } from './CControl_Id50.js';
import { sub_423af1, sub_423b04, sub_423b22, sub_423b40, sub_423c50, sub_423c70, sub_423e20, sub_423e61, sub_423e74, sub_423e80, sub_423e90, sub_423fc0, sub_423fe0, sub_424000, sub_424020, sub_424030, sub_4240c0, sub_424160 } from './CCop.js';
import { sub_445a10, sub_445bb4, sub_445bf6, sub_445c80, sub_446650, sub_446660, sub_446680, sub_446690, sub_4466b0 } from './CCop2.js';
import { sub_423ea0 } from './CCop_x.js';
import { sub_407ed0, sub_4081b1, sub_408240, sub_408358, sub_408382, sub_4083d0, sub_4084b0, sub_4084d0 } from './CDib.js';
import { sub_409430, sub_409440, sub_409450, sub_409460, sub_420a70, sub_420a80 } from './CEmptyLot.js';
import { sub_420c70 } from './CEmptyLot_G.js';
import { sub_420c80 } from './CEmptyLot_I.js';
import { sub_404aa0, sub_4055e0, sub_4055e7, sub_4055f0, sub_405600 } from './CFactoryObject.js';
import { sub_4447c0, sub_4447d0, sub_4447e0, sub_4447f0, sub_444800, sub_444810 } from './CGameCommunication.js';
import { sub_404cb7, sub_404cc0, sub_404cc7, sub_404cd0, sub_404cd7, sub_404ce0, sub_404ce7, sub_404cf0, sub_405220 } from './CGameInput.js';
import { sub_404f58, sub_404fd3, sub_405012, sub_405061, sub_4050b2, sub_405101, sub_4051a7 } from './CGameInput_Packet.js';
import { sub_402830, sub_402850, sub_4028a0, sub_4028c0, sub_4028e0, sub_402c70, sub_404ab0, sub_404ac0, sub_404ae0, sub_414f14, sub_414f20, sub_414f27, sub_414f33, sub_414f40, sub_414f50, sub_414f55, sub_414f80, sub_414fa0, sub_414fb6, sub_414fc0, sub_414fc7 } from './CGameObject.js';
import { sub_436fa7, sub_437000, sub_437250 } from './CGameObject_Kind8.js';
import { sub_402900 } from './CGameObject_x.js';
import { sub_405270, sub_405275, sub_405280, sub_405287, sub_405290, sub_4052b0 } from './CGameOutput.js';
import { sub_405400, sub_405450, sub_405498, sub_4054e0, sub_405536, sub_4055c6 } from './CGameOutput_Text.js';
import { sub_4150d2, sub_415150, sub_415160, sub_4151c5, sub_415258, sub_4152b8, sub_4152f0, sub_415d24, sub_415de0, sub_415e07, sub_415ed7, sub_415f20, sub_415fd0 } from './CHotelHQ_part1.js';
import { sub_415ff0, sub_416660, sub_4166b0, sub_4166c0, sub_4166e0, sub_4166f0, sub_416710, sub_416730, sub_416750, sub_416770, sub_416780 } from './CHotelHQ_part2.js';
import { sub_416760 } from './CHotelHQ_x.js';
import { sub_41f7c0 } from './CListNode.js';
import { sub_438410, sub_438437, sub_438490 } from './CLocalPlayer.js';
import { sub_402930, sub_402950, sub_4029d0, sub_4029e0, sub_4029f0, sub_402a00, sub_402a10, sub_402a20, sub_402a30, sub_402a40, sub_402a50, sub_402a60, sub_402a70, sub_402a80, sub_402a90, sub_402aa0, sub_402ac0, sub_402ad0, sub_402ae0, sub_402af0, sub_402b10, sub_402b20, sub_402b30, sub_402b40, sub_424050 } from './CMapObject_part1.js';
import { sub_424060, sub_424070, sub_4240a0, sub_4240e0, sub_4240f0, sub_424220, sub_4385d5, sub_438605, sub_438623, sub_438630, sub_438661, sub_438690, sub_4386d0, sub_4386f5, sub_438710, sub_438780, sub_4387a2, sub_4387c0, sub_4387d2, sub_4387e0, sub_4387f6, sub_438873, sub_438af7 } from './CMapObject_part2.js';
import { sub_438b00, sub_438b50, sub_438b80, sub_439810, sub_439820 } from './CMapObject_part3.js';
import { sub_402970, sub_402b00 } from './CMapObject_x.js';
import { sub_423fd0, sub_424040, sub_424080, sub_4240b0, sub_424100, sub_424120, sub_424140, sub_424180, sub_4241a0, sub_4241c0, sub_4241d0, sub_4241f0, sub_424210, sub_424230, sub_424250, sub_4395c0, sub_439620, sub_439690, sub_439710, sub_439764, sub_4397b4 } from './CMobileObject.js';
import { sub_4635c4, sub_4635d0, sub_4635e0 } from './CNetMsgBase.js';
import { sub_463610, sub_463650 } from './CNetMsg_49137c.js';
import { sub_463774, sub_4637e0 } from './CNetMsg_491394.js';
import { sub_4638d0, sub_463960 } from './CNetMsg_4913ac.js';
import { sub_4639b0, sub_463a07 } from './CNetMsg_4913b8.js';
import { sub_463a40, sub_463ac0 } from './CNetMsg_4913c4.js';
import { sub_463b04, sub_463b74 } from './CNetMsg_4913d0.js';
import { sub_463bc3, sub_463c80 } from './CNetMsg_4913dc.js';
import { sub_463cd8, sub_463db8 } from './CNetMsg_4913e8.js';
import { sub_463f00, sub_463f62 } from './CNetMsg_491400.js';
import { sub_463f97, sub_464010 } from './CNetMsg_49140c.js';
import { sub_464051, sub_4640d0 } from './CNetMsg_491418.js';
import { sub_464106, sub_464140 } from './CNetMsg_491424.js';
import { sub_45ac41, sub_45ac57, sub_45acc6, sub_45ace0, sub_45ada7, sub_45ae60, sub_45b030, sub_45b080, sub_45b0b0, sub_45b0f3, sub_45b130, sub_45b170, sub_45b186, sub_45b1a0, sub_45b1c7, sub_45b1e0 } from './CNetPlayerSlot_part1.js';
import { sub_45b218, sub_45b230, sub_45b250, sub_45b264, sub_45b275, sub_45b2b0, sub_45b2e0, sub_45b350, sub_45b440, sub_45b4a0, sub_45b4c0, sub_45b4e0, sub_45b500, sub_45b520, sub_45b540, sub_45b560, sub_45b580, sub_45b5a0 } from './CNetPlayerSlot_part2.js';
import { sub_45b5c0, sub_45b5e0, sub_45b600, sub_45b620, sub_45b640, sub_45b660, sub_45b680, sub_45b6a0, sub_45b6c0 } from './CNetPlayerSlot_part3.js';
import { sub_4169b0, sub_4169e4, sub_416a20, sub_416a62 } from './CObList.js';
import { sub_41f8b0, sub_41f8d0, sub_41f8f0, sub_41f906 } from './CObList_Block.js';
import { sub_416825, sub_416860, sub_4168a0, sub_4168d4, sub_4168f0, sub_416940, sub_416984 } from './CObList_Sched.js';
import { sub_4173b8, sub_4173f0, sub_417430, sub_417464, sub_417480, sub_4174c0, sub_417504 } from './CObList_Sched10.js';
import { sub_45b410 } from './CPacketAck_part2.js';
import { sub_444740 } from './CPacket_part2.js';
import { sub_430790, sub_430860, sub_4308f0, sub_430951, sub_430980, sub_430a40, sub_430a58, sub_430bd0, sub_430bd7, sub_430c30, sub_430fc6, sub_4310a0, sub_4310f6, sub_431142, sub_4311c3 } from './CPlayer_part1.js';
import { sub_431244, sub_4313c6, sub_431542, sub_431df3, sub_431e63, sub_431fb4, sub_431fd3, sub_432384, sub_4323f0, sub_4325c7, sub_432608, sub_432650, sub_432691, sub_432723 } from './CPlayer_part2.js';
import { sub_432793, sub_432800, sub_4328e7, sub_432a35, sub_432a61, sub_432b50, sub_432b60, sub_432b80, sub_432ba0, sub_432bc0, sub_432bf0, sub_432c00, sub_432c20, sub_432c40, sub_432c60, sub_432c80, sub_432ca0, sub_432cc0, sub_432ce0, sub_432d00, sub_432d20, sub_432d40, sub_432d60, sub_432d80, sub_432da0 } from './CPlayer_part3.js';
import { sub_420a10, sub_420a20, sub_420a40, sub_420a60, sub_429c40, sub_429c60, sub_429d13, sub_429d30, sub_429d40, sub_429d53, sub_429d94, sub_429da0, sub_429dd2, sub_429e02, sub_42a143 } from './CPoliceStation.js';
import { sub_420a50 } from './CPoliceStation_x.js';
import { sub_417590, sub_417730 } from './CRefItem.js';
import { sub_417680 } from './CRefItem_4777f0.js';
import { sub_4176e0 } from './CRefItem_4777f8.js';
import { sub_420ae0 } from './CRefItem_47cf20.js';
import { sub_43c740 } from './CRefItem_48d48c.js';
import { sub_43e510 } from './CRefItem_48d620.js';
import { sub_442110 } from './CRefItem_48d6b0.js';
import { sub_444d20 } from './CRefItem_48d8c4.js';
import { sub_445900 } from './CRefItem_48d8d0.js';
import { sub_448610 } from './CRefItem_48dda8.js';
import { sub_45c210 } from './CRefItem_48e228.js';
import { sub_45c590 } from './CRefItem_48e234.js';
import { sub_45dca0 } from './CRefItem_48e390.js';
import { sub_45f290 } from './CRefItem_48e48c.js';
import { sub_45f570 } from './CRefItem_48e4a4.js';
import { sub_45f980 } from './CRefItem_48e4bc.js';
import { sub_45fce0 } from './CRefItem_48e4c4.js';
import { sub_4614c0 } from './CRefItem_48e7f4.js';
import { sub_463520 } from './CRefItem_491358.js';
import { sub_464370 } from './CRefItem_491440.js';
import { sub_402430, sub_402490, sub_4024f4, sub_4025b8, sub_4025f0, sub_402640, sub_402680, sub_4026c1, sub_4026d0, sub_402707, sub_402880, sub_402b80, sub_402c40, sub_402c50 } from './CResidentialBuilding.js';
import { sub_402740, sub_402782, sub_402795, sub_4027d6 } from './CResidentialBuilding2.js';
import { sub_402776, sub_402d70 } from './CResidentialBuilding2_x.js';
import { sub_4025d0, sub_4025e0, sub_402673 } from './CResidentialBuilding_x.js';
import { sub_420c10, sub_420c30, sub_420c40, sub_420c50, sub_432de0, sub_432df0, sub_432e00, sub_432e13 } from './CRoad.js';
import { sub_420c60, sub_432e80 } from './CRoad_S.js';
import { sub_416b30, sub_416b60, sub_416be4, sub_416c16, sub_416d62, sub_416da0, sub_416e35, sub_416ef8 } from './CScheduler.js';
import { sub_416fc8, sub_416ff3, sub_417080, sub_4170b2, sub_417202, sub_417242, sub_4172d7, sub_4173a6 } from './CScheduler10.js';
import { sub_402910, sub_402980, sub_4029a0, sub_402b60, sub_402b90, sub_402bb0, sub_402bc0, sub_402bd0, sub_402be0, sub_402bf0, sub_402c00, sub_402c10, sub_402c20, sub_402c30, sub_402c80, sub_402c90, sub_438bb1, sub_438c20, sub_4392f0, sub_439320, sub_439350, sub_439370, sub_439380 } from './CStaticObject_part1.js';
import { sub_4393c6, sub_439550, sub_4395a0 } from './CStaticObject_part2.js';
import { sub_402870, sub_4029c0 } from './CStaticObject_x.js';
import { sub_406133, sub_406470 } from './CTextWidget.js';
import { sub_406a95 } from './CTextWidget2.js';
import { sub_4072a0, sub_4072b0 } from './CTextWidgetBase.js';
import { sub_43ab22 } from './CWorld_part1.js';
import { sub_43c2b1 } from './CWorld_part4.js';
import { sub_402ef3, sub_402f61, sub_403067, sub_4030f0, sub_403130, sub_403290, sub_403340, sub_403350, sub_403360, sub_403370, sub_403380, sub_4033a0, sub_4033d0, sub_4033f0, sub_403410, sub_404d01, sub_404da7, sub_404df5, sub_404e23, sub_404e53, sub_404e81, sub_404ef3, sub_404f40, sub_417560, sub_4175a0, sub_43c490, sub_4441a8, sub_444240, sub_444258, sub_4443c7, sub_444426, sub_444563, sub_4446a5, sub_4446f0, sub_444790, sub_446887, sub_4468c0, sub_446e54, sub_446ea0, sub_460510, sub_460780, sub_4607c5, sub_460af0, sub_463684, sub_463740, sub_463814, sub_463887, sub_463e07, sub_463ec0, sub_468670, sub_468716, sub_4688e0, sub_468d90 } from './_stubs.js';

// The object now has the vtable of `cls` (constructor / destructor step).
export function setClass(obj: object, cls: { prototype: object }): void {
    Object.setPrototypeOf(obj, cls.prototype);
}

// vtable 0x475f9c
export class CGameObject {
    vt4(a0: any): any { return sub_402830(this, a0); }
    vt8(): any { return sub_402850(this); }
    vtc(): any { return sub_404ab0(this); }
    vt10(a0: any, a1: any): any { return sub_404ac0(this, a0, a1); }
    vt14(): any { return sub_414f14(this); }
    vt18(): any { return sub_402c70(this); }
    vt1c(): any { return sub_4028a0(this); }
    vt20(a0: any): any { return sub_4028c0(this, a0); }
    vt24(): any { return sub_414f50(this); }
    vt28(): any { return sub_414f55(this); }
    vt2c(a0: any): any { return sub_414f40(this, a0); }
    vt30(a0: any): any { return sub_414f80(this, a0); }
    vt34(a0: any): any { return sub_414fa0(this, a0); }
    vt38(): any { return sub_4028e0(this); }
    vt3c(a0: any): any { return sub_414f27(this, a0); }
    vt40(a0: any): any { return sub_414f33(this, a0); }
    vt44(): any { return sub_414f20(this); }
    vt48(a0: any): any { return sub_414fc0(this, a0); }
    vt4c(a0: any): any { return sub_414fb6(this, a0); }
    vt50(): any { return sub_414fc7(this); }
    vt54(): any { return sub_404ae0(this); }
    vt58(): any { return sub_402900(this); }
}

// vtable 0x48b768
export class CMapObject extends CGameObject {
    vt10(a0: any, a1: any): any { return sub_438b00(this, a0, a1); }
    vt24(): any { return sub_438630(this); }
    vt28(): any { return sub_438661(this); }
    vt30(a0: any): any { return sub_4386f5(this, a0); }
    vt54(): any { return sub_4387a2(this); }
    vt5c(): any { return sub_424220(this); }
    vt68(): any { return sub_438623(this); }
    vt6c(): any { return sub_402930(this); }
    vt70(a0: any): any { return sub_4385d5(this, a0); }
    vt74(a0: any): any { return sub_438690(this, a0); }
    vt78(): any { return sub_402950(this); }
    vt7c(a0: any): any { return sub_402970(this, a0); }
    vt80(a0: any): any { return sub_424050(this, a0); }
    vt84(a0: any): any { return sub_424060(this, a0); }
    vt88(): any { return sub_424070(this); }
    vt8c(): any { return sub_439810(this); }
    vt90(): any { return sub_4240a0(this); }
    vt94(): any { return sub_4029d0(this); }
    vt98(a0: any, a1: any): any { return sub_4029e0(this, a0, a1); }
    vt9c(a0: any): any { return sub_4029f0(this, a0); }
    vta0(): any { return sub_402a00(this); }
    vta4(a0: any, a1: any, a2: any, a3: any, a4: any): any { return sub_4240e0(this, a0, a1, a2, a3, a4); }
    vta8(a0: any, a1: any, a2: any): any { return sub_4240f0(this, a0, a1, a2); }
    vtac(a0: any): any { return sub_402a10(this, a0); }
    vtb0(a0: any, a1: any): any { return sub_402a20(this, a0, a1); }
    vtb4(a0: any, a1: any, a2: any, a3: any): any { return sub_439820(this, a0, a1, a2, a3); }
    vtb8(): any { return sub_402a30(this); }
    vtbc(a0: any): any { return sub_402a40(this, a0); }
    vtc0(a0: any, a1: any): any { return sub_402a50(this, a0, a1); }
    vtc4(a0: any, a1: any, a2: any, a3: any): any { return sub_402a60(this, a0, a1, a2, a3); }
    vtc8(a0: any, a1: any): any { return sub_402a70(this, a0, a1); }
    vtcc(): any { return sub_402a80(this); }
    vtd0(a0: any): any { return sub_438605(this, a0); }
    vtd4(): any { return sub_402a90(this); }
    vtd8(): any { return sub_438b50(this); }
    vtdc(): any { return sub_438b80(this); }
    vte0(): any { return sub_4386d0(this); }
    vte4(): any { return sub_402aa0(this); }
    vte8(): any { return sub_402ac0(this); }
    vtec(a0: any, a1: any): any { return sub_438710(this, a0, a1); }
    vtf0(): any { return sub_438780(this); }
    vtf4(): any { return sub_4387c0(this); }
    vtf8(): any { return sub_4387d2(this); }
    vtfc(a0: any): any { return sub_4387e0(this, a0); }
    vt100(a0: any, a1: any): any { return sub_4387f6(this, a0, a1); }
    vt104(a0: any): any { return sub_438873(this, a0); }
    vt108(): any { return sub_402ad0(this); }
    vt10c(a0: any): any { return sub_402ae0(this, a0); }
    vt110(a0: any): any { return sub_402af0(this, a0); }
    vt114(a0: any): any { return sub_402b00(this, a0); }
    vt118(a0: any): any { return sub_438af7(this, a0); }
    vt11c(): any { return sub_402b10(this); }
    vt120(): any { return sub_402b20(this); }
    vt124(): any { return sub_402b30(this); }
    vt128(): any { return sub_402b40(this); }
}

// vtable 0x475920
export class CStaticObject extends CMapObject {
    vtc(): any { return sub_402870(this); }
    vt5c(): any { return sub_4393c6(this); }
    vt60(): any { return sub_402910(this); }
    vt80(a0: any): any { return sub_4392f0(this, a0); }
    vt84(a0: any): any { return sub_439350(this, a0); }
    vt88(): any { return sub_402980(this); }
    vt8c(): any { return sub_4029a0(this); }
    vt90(): any { return sub_4029c0(this); }
    vta4(a0: any, a1: any, a2: any, a3: any, a4: any): any { return sub_438c20(this, a0, a1, a2, a3, a4); }
    vta8(a0: any, a1: any, a2: any): any { return sub_438bb1(this, a0, a1, a2); }
    vtb4(a0: any, a1: any, a2: any, a3: any): any { return sub_439380(this, a0, a1, a2, a3); }
    vt12c(a0: any): any { return sub_439320(this, a0); }
    vt130(): any { return sub_402b60(this); }
    vt134(): any { return sub_439550(this); }
    vt138(): any { return sub_402c80(this); }
    vt13c(a0: any): any { return sub_402b90(this, a0); }
    vt140(): any { return sub_402bb0(this); }
    vt144(): any { return sub_402bc0(this); }
    vt148(a0: any): any { return sub_402bd0(this, a0); }
    vt14c(a0: any): any { return sub_402be0(this, a0); }
    vt150(): any { return sub_402bf0(this); }
    vt154(a0: any): any { return sub_439370(this, a0); }
    vt158(): any { return sub_402c00(this); }
    vt15c(a0: any): any { return sub_402c10(this, a0); }
    vt160(): any { return sub_402c20(this); }
    vt164(a0: any, a1: any): any { return sub_402c30(this, a0, a1); }
    vt168(): any { return sub_402c90(this); }
    vt16c(): any { return sub_4395a0(this); }
}

// vtable 0x475790
export class CResidentialBuilding extends CStaticObject {
    vt0(): any { return sub_4025e0(this); }
    vt10(a0: any, a1: any): any { return sub_402680(this, a0, a1); }
    vt14(): any { return sub_402640(this); }
    vt18(): any { return sub_402880(this); }
    vt24(): any { return sub_402430(this); }
    vt2c(a0: any): any { return sub_402490(this, a0); }
    vt3c(a0: any): any { return sub_4026d0(this, a0); }
    vt40(a0: any): any { return sub_402707(this, a0); }
    vt44(): any { return sub_4026c1(this); }
    vt64(): any { return sub_402673(this); }
    vt68(): any { return sub_4025f0(this); }
    vt138(): any { return sub_402b80(this); }
    vt168(): any { return sub_402c40(this); }
    vt170(): any { return sub_4024f4(this); }
    vt174(a0: any, a1: any): any { return sub_4025b8(this, a0, a1); }
    vt178(a0: any): any { return sub_4025d0(this, a0); }
    vt17c(): any { return sub_402c50(this); }
}

// vtable 0x475910
export class CObList {
    vt0(a0: any, a1: any): any { return sub_4169b0(this, a0, a1); }
    vt4(a0: any, a1: any): any { return sub_4169e4(this, a0, a1); }
    vt8(a0: any): any { return sub_416a20(this, a0); }
    vtc(): any { return sub_416a62(this); }
}

// vtable 0x475f30
export class CFactoryObject extends CGameObject {
    vt0(): any { return sub_404aa0(this); }
    vt5c(): any { return sub_4055f0(this); }
    vt60(): any { return sub_4055e7(this); }
    vt64(): any { return sub_4055e0(this); }
    vt68(): any { return sub_405600(this); }
}

// vtable 0x475ec4
export class CControl extends CFactoryObject {
    vt18(): any { return sub_404ad0(this); }
    vt64(): any { return sub_403440(this); }
}

// vtable 0x476064
export class CControl_Id32 extends CControl {
    vt2c(a0: any): any { return sub_404067(this, a0); }
    vt48(a0: any): any { return sub_403fa0(this, a0); }
    vt4c(a0: any): any { return sub_404004(this, a0); }
    vt50(): any { return sub_404bf0(this); }
}

// vtable 0x476218
export class CControl_Id04 extends CControl {
    vt2c(a0: any): any { return sub_404687(this, a0); }
    vt48(a0: any): any { return sub_4046d1(this, a0); }
    vt4c(a0: any): any { return sub_4046a5(this, a0); }
    vt50(): any { return sub_404680(this); }
}

// vtable 0x476284
export class CControl_Id05 extends CControl {
    vt2c(a0: any): any { return sub_404760(this, a0); }
    vt48(a0: any): any { return sub_4047a3(this, a0); }
    vt4c(a0: any): any { return sub_404788(this, a0); }
    vt50(): any { return sub_404756(this); }
}

// vtable 0x4764a0
export class CGameInput {
    vt0(): any { return sub_404cf0(this); }
    vt4(): any { return sub_404ce7(this); }
    vt8(): any { return sub_404ce0(this); }
    vtc(a0: any): any { return sub_404cd0(this, a0); }
    vt10(a0: any): any { return sub_404cb7(this, a0); }
    vt14(a0: any): any { return sub_404cc0(this, a0); }
    vt18(a0: any): any { return sub_404cc7(this, a0); }
    vt1c(a0: any): any { return sub_404cd7(this, a0); }
    vt20(): any { return sub_405220(this); }
}

// vtable 0x476514
export class CGameInput_Packet extends CGameInput {
    vt4(): any { return sub_404fd3(this); }
    vt8(): any { return sub_404f58(this); }
    vtc(a0: any): any { return sub_405101(this, a0); }
    vt10(a0: any): any { return sub_405061(this, a0); }
    vt14(a0: any): any { return sub_4050b2(this, a0); }
    vt18(a0: any): any { return sub_405012(this, a0); }
    vt20(): any { return sub_4051a7(this); }
}

// vtable 0x47654c
export class CGameOutput {
    vt0(): any { return sub_4052b0(this); }
    vt4(a0: any): any { return sub_405290(this, a0); }
    vt8(a0: any): any { return sub_405275(this, a0); }
    vtc(a0: any): any { return sub_405280(this, a0); }
    vt10(a0: any): any { return sub_405287(this, a0); }
    vt14(): any { return sub_405270(this); }
}

// vtable 0x476564
export class CGameOutput_Text extends CGameOutput {
    vt0(): any { return sub_4055c6(this); }
    vt4(a0: any): any { return sub_4054e0(this, a0); }
    vt8(a0: any): any { return sub_405400(this, a0); }
    vtc(a0: any): any { return sub_405450(this, a0); }
    vt10(a0: any): any { return sub_405498(this, a0); }
    vt14(): any { return sub_405536(this); }
}

// vtable 0x476648
export class CTextWidgetBase {
    vt0(): any { return sub_4072a0(this); }
    vt4(a0: any, a1: any): any { return sub_4072b0(this, a0, a1); }
}

// vtable 0x476650
export class CTextWidget extends CTextWidgetBase {
    vt0(): any { return sub_406133(this); }
    vt4(a0: any, a1: any): any { return sub_406470(this, a0, a1); }
}

// vtable 0x476658
export class CTextWidget2 extends CTextWidgetBase {
    vt0(): any { return sub_406a95(this); }
}

// vtable 0x477644
export class CHotelHQ extends CStaticObject {
    vt0(): any { return sub_4166b0(this); }
    vt10(a0: any, a1: any): any { return sub_4152f0(this, a0, a1); }
    vt14(): any { return sub_4166c0(this); }
    vt18(): any { return sub_4152b8(this); }
    vt24(): any { return sub_4150d2(this); }
    vt2c(a0: any): any { return sub_415160(this, a0); }
    vt64(): any { return sub_4166e0(this); }
    vt68(): any { return sub_415258(this); }
    vt70(a0: any): any { return sub_416660(this, a0); }
    vt74(a0: any): any { return sub_4151c5(this, a0); }
    vt7c(a0: any): any { return sub_415ed7(this, a0); }
    vt98(a0: any, a1: any): any { return sub_415ff0(this, a0, a1); }
    vt9c(a0: any): any { return sub_4166f0(this, a0); }
    vta0(): any { return sub_416710(this); }
    vta4(a0: any, a1: any, a2: any, a3: any, a4: any): any { return sub_415e07(this, a0, a1, a2, a3, a4); }
    vta8(a0: any, a1: any, a2: any): any { return sub_415de0(this, a0, a1, a2); }
    vtb8(): any { return sub_415fd0(this); }
    vtbc(a0: any): any { return sub_415d24(this, a0); }
    vte0(): any { return sub_416730(this); }
    vte8(): any { return sub_415150(this); }
    vtf8(): any { return sub_416750(this); }
    vtfc(a0: any): any { return sub_415f20(this, a0); }
    vt138(): any { return sub_416760(this); }
    vt158(): any { return sub_416770(this); }
    vt168(): any { return sub_416780(this); }
}

// vtable 0x477800
export class CRefItem {
    vt0(a0: any): any { return sub_417730(this, a0); }
    vt4(): any { return sub_417590(this); }
}

// vtable 0x477808
export class CScheduler {
    vt0(): any { return sub_416c16(this); }
    vt4(): any { return sub_416ef8(this); }
    vt8(): any { return sub_416b30(this); }
    vtc(): any { return sub_416b60(this); }
    vt10(): any { return sub_416be4(this); }
    vt14(): any { return sub_416d62(this); }
    vt18(a0: any): any { return sub_416da0(this, a0); }
    vt1c(a0: any, a1: any, a2: any): any { return sub_416e35(this, a0, a1, a2); }
}

// vtable 0x477828
export class CObList_Sched {
    vt0(a0: any, a1: any, a2: any): any { return sub_416860(this, a0, a1, a2); }
    vt4(a0: any, a1: any): any { return sub_4168a0(this, a0, a1); }
    vt8(a0: any, a1: any): any { return sub_416825(this, a0, a1); }
    vtc(a0: any, a1: any): any { return sub_4168d4(this, a0, a1); }
    vt10(a0: any, a1: any, a2: any): any { return sub_4168f0(this, a0, a1, a2); }
    vt14(a0: any): any { return sub_416940(this, a0); }
    vt18(): any { return sub_416984(this); }
}

// vtable 0x477844
export class CScheduler10 extends CScheduler {
    vt0(): any { return sub_4170b2(this); }
    vt4(): any { return sub_4173a6(this); }
    vt8(): any { return sub_416fc8(this); }
    vtc(): any { return sub_416ff3(this); }
    vt10(): any { return sub_417080(this); }
    vt14(): any { return sub_417202(this); }
    vt18(a0: any): any { return sub_417242(this, a0); }
    vt1c(a0: any, a1: any, a2: any): any { return sub_4172d7(this, a0, a1, a2); }
}

// vtable 0x477864
export class CObList_Sched10 {
    vt0(a0: any, a1: any, a2: any): any { return sub_4173f0(this, a0, a1, a2); }
    vt4(a0: any, a1: any): any { return sub_417430(this, a0, a1); }
    vt8(a0: any, a1: any): any { return sub_4173b8(this, a0, a1); }
    vtc(a0: any, a1: any): any { return sub_417464(this, a0, a1); }
    vt10(a0: any, a1: any, a2: any): any { return sub_417480(this, a0, a1, a2); }
    vt14(a0: any): any { return sub_4174c0(this, a0); }
    vt18(): any { return sub_417504(this); }
}

// vtable 0x4809c0
export class CMobileObject extends CMapObject {
    vtc(): any { return sub_423fd0(this); }
    vt24(): any { return sub_4395c0(this); }
    vt2c(a0: any): any { return sub_439620(this, a0); }
    vt60(): any { return sub_424230(this); }
    vt7c(a0: any): any { return sub_424040(this, a0); }
    vt8c(): any { return sub_424080(this); }
    vt94(): any { return sub_4240b0(this); }
    vtb4(a0: any, a1: any, a2: any, a3: any): any { return sub_439710(this, a0, a1, a2, a3); }
    vtd4(): any { return sub_424100(this); }
    vt12c(): any { return sub_424120(this); }
    vt130(a0: any): any { return sub_424140(this, a0); }
    vt134(a0: any): any { return sub_424250(this, a0); }
    vt138(a0: any): any { return sub_424180(this, a0); }
    vt13c(): any { return sub_4241a0(this); }
    vt140(a0: any, a1: any): any { return sub_439690(this, a0, a1); }
    vt144(a0: any, a1: any): any { return sub_4241c0(this, a0, a1); }
    vt148(a0: any, a1: any, a2: any, a3: any): any { return sub_4397b4(this, a0, a1, a2, a3); }
    vt14c(): any { return sub_4241d0(this); }
    vt150(a0: any, a1: any): any { return sub_439764(this, a0, a1); }
    vt154(a0: any, a1: any, a2: any): any { return sub_4241f0(this, a0, a1, a2); }
    vt158(): any { return sub_424210(this); }
}

// vtable 0x480858
export class CCop extends CMobileObject {
    vt0(): any { return sub_423fc0(this); }
    vt10(a0: any, a1: any): any { return sub_423e20(this, a0, a1); }
    vt18(): any { return sub_423fe0(this); }
    vt24(): any { return sub_423af1(this); }
    vt28(): any { return sub_423c50(this); }
    vt5c(): any { return sub_423c70(this); }
    vt60(): any { return sub_424000(this); }
    vt64(): any { return sub_424020(this); }
    vt68(): any { return sub_424030(this); }
    vt9c(a0: any): any { return sub_423b40(this, a0); }
    vta0(): any { return sub_4240c0(this); }
    vtf8(): any { return sub_423ea0(this); }
    vtfc(a0: any): any { return sub_423e61(this, a0); }
    vt108(): any { return sub_423e74(this); }
    vt114(a0: any): any { return sub_423e90(this, a0); }
    vt134(a0: any): any { return sub_424160(this, a0); }
    vt15c(a0: any): any { return sub_423b04(this, a0); }
    vt160(a0: any): any { return sub_423b22(this, a0); }
    vt164(): any { return sub_423e80(this); }
}

// vtable 0x483830
export class CCommand extends CFactoryObject {
    vt48(a0: any): any { return sub_426c60(this, a0); }
    vt4c(a0: any): any { return sub_426b50(this, a0); }
    vt5c(): any { return sub_426da4(this); }
    vt64(): any { return sub_424280(this); }
    vt6c(a0: any, a1: any, a2: any): any { return sub_426ea0(this, a0, a1, a2); }
    vt70(): any { return sub_426b11(this); }
    vt74(a0: any): any { return sub_429780(this, a0); }
    vt78(): any { return sub_426f10(this); }
    vt7c(): any { return sub_426f24(this); }
    vt80(a0: any): any { return sub_4242d0(this, a0); }
    vt84(a0: any): any { return sub_4242f0(this, a0); }
    vt88(): any { return sub_426f40(this); }
}

// vtable 0x483948
export class CCommand_Id21 extends CCommand {
    vt2c(a0: any): any { return sub_427050(this, a0); }
    vt50(): any { return sub_4297f0(this); }
    vt74(a0: any): any { return sub_429800(this, a0); }
    vt80(a0: any): any { return sub_427450(this, a0); }
}

// vtable 0x485320
export class CCharacter extends CMobileObject {
    vt0(): any { return sub_42f9f0(this); }
    vt10(a0: any, a1: any): any { return sub_42d2c1(this, a0, a1); }
    vt18(): any { return sub_42fa00(this); }
    vt24(): any { return sub_42a477(this); }
    vt28(): any { return sub_42a8c0(this); }
    vt2c(a0: any): any { return sub_42a535(this, a0); }
    vt58(): any { return sub_42ece0(this); }
    vt5c(): any { return sub_42aa86(this); }
    vt64(): any { return sub_42fa20(this); }
    vt68(): any { return sub_42d8d0(this); }
    vt98(a0: any, a1: any): any { return sub_42c503(this, a0, a1); }
    vt9c(a0: any): any { return sub_42a890(this, a0); }
    vta0(): any { return sub_42fa30(this); }
    vtac(a0: any): any { return sub_42d890(this, a0); }
    vtb0(a0: any, a1: any): any { return sub_42d5e8(this, a0, a1); }
    vtb8(): any { return sub_42e600(this); }
    vtbc(a0: any): any { return sub_42c0c0(this, a0); }
    vtc0(a0: any, a1: any): any { return sub_42c1f6(this, a0, a1); }
    vtc4(a0: any, a1: any, a2: any, a3: any): any { return sub_42c6c6(this, a0, a1, a2, a3); }
    vtc8(a0: any, a1: any): any { return sub_42c760(this, a0, a1); }
    vtcc(): any { return sub_42fa50(this); }
    vtd0(a0: any): any { return sub_42cef8(this, a0); }
    vte8(): any { return sub_42e385(this); }
    vtec(a0: any, a1: any): any { return sub_42bc00(this, a0, a1); }
    vtf8(): any { return sub_42ca90(this); }
    vtfc(a0: any): any { return sub_42b8a3(this, a0); }
    vt104(a0: any): any { return sub_42bd15(this, a0); }
    vt108(): any { return sub_42c868(this); }
    vt10c(a0: any): any { return sub_42c890(this, a0); }
    vt110(a0: any): any { return sub_42c960(this, a0); }
    vt114(a0: any): any { return sub_42ca30(this, a0); }
    vt118(a0: any): any { return sub_42b750(this, a0); }
    vt11c(): any { return sub_42e454(this); }
    vt120(): any { return sub_42cab0(this); }
    vt124(): any { return sub_42cad0(this); }
    vt128(): any { return sub_42eb70(this); }
    vt140(a0: any, a1: any): any { return sub_42a9d0(this, a0, a1); }
    vt144(a0: any, a1: any): any { return sub_42d250(this, a0, a1); }
    vt148(a0: any, a1: any, a2: any, a3: any): any { return sub_42e8d0(this, a0, a1, a2, a3); }
    vt150(a0: any, a1: any): any { return sub_42e660(this, a0, a1); }
    vt154(a0: any, a1: any, a2: any): any { return sub_42e511(this, a0, a1, a2); }
    vt158(): any { return sub_42e610(this); }
    vt15c(): any { return sub_42b500(this); }
    vt160(a0: any): any { return sub_42b490(this, a0); }
    vt164(a0: any): any { return sub_42a8e1(this, a0); }
    vt168(a0: any): any { return sub_42b6f0(this, a0); }
    vt16c(): any { return sub_42fa60(this); }
    vt170(): any { return sub_42fa80(this); }
    vt174(a0: any): any { return sub_42faa0(this, a0); }
    vt178(a0: any): any { return sub_42f9c0(this, a0); }
    vt17c(): any { return sub_42a460(this); }
    vt180(a0: any, a1: any): any { return sub_42b880(this, a0, a1); }
    vt184(a0: any): any { return sub_42a884(this, a0); }
    vt188(): any { return sub_42c0a0(this); }
    vt18c(): any { return sub_42fac0(this); }
    vt190(a0: any): any { return sub_42c172(this, a0); }
    vt194(a0: any): any { return sub_42fae0(this, a0); }
    vt198(): any { return sub_42aa68(this); }
    vt19c(a0: any): any { return sub_42b3c0(this, a0); }
    vt1a0(): any { return sub_42e4c1(this); }
    vt1a4(a0: any): any { return sub_42fb00(this, a0); }
    vt1a8(a0: any): any { return sub_42fb20(this, a0); }
    vt1ac(): any { return sub_42e420(this); }
    vt1b0(): any { return sub_42a438(this); }
    vt1b4(): any { return sub_42bbb0(this); }
    vt1b8(): any { return sub_42bcf7(this); }
    vt1bc(): any { return sub_42e4f3(this); }
    vt1c0(a0: any): any { return sub_42caf0(this, a0); }
    vt1c4(a0: any): any { return sub_42cce5(this, a0); }
    vt1c8(): any { return sub_42fb40(this); }
    vt1cc(): any { return sub_42fb60(this); }
    vt1d0(a0: any): any { return sub_42fb80(this, a0); }
    vt1d4(): any { return sub_42fba0(this); }
    vt1d8(): any { return sub_42ec08(this); }
    vt1dc(): any { return sub_42ec88(this); }
    vt1e0(a0: any): any { return sub_42ecc2(this, a0); }
    vt1e4(): any { return sub_42ced7(this); }
    vt1e8(): any { return sub_42fbc0(this); }
    vt1ec(a0: any): any { return sub_42fbe0(this, a0); }
    vt1f0(): any { return sub_42fc00(this); }
}

// vtable 0x480bac
export class CCommandEx extends CCommand {
    vt2c(a0: any): any { return sub_4279e7(this, a0); }
    vt74(a0: any): any { return sub_424330(this, a0); }
    vt7c(): any { return sub_428470(this); }
    vt88(): any { return sub_428490(this); }
    vt8c(): any { return sub_424310(this); }
}

// vtable 0x483a60
export class CCommand_Id23 extends CCommandEx {
    vt2c(a0: any): any { return sub_428500(this, a0); }
    vt50(): any { return sub_4298e0(this); }
    vt60(): any { return sub_428711(this); }
    vt74(a0: any): any { return sub_4298f0(this, a0); }
    vt88(): any { return sub_4286f0(this); }
    vt90(): any { return sub_429930(this); }
}

// vtable 0x485514
export class CCommand_Id38 extends CCommand_Id23 {
    vt50(): any { return sub_42fc90(this); }
    vt74(a0: any): any { return sub_42fca0(this, a0); }
    vt88(): any { return sub_42ed10(this); }
}

// vtable 0x47635c
export class CControl_Id07 extends CControl {
    vt2c(a0: any): any { return sub_404930(this, a0); }
    vt48(a0: any): any { return sub_404980(this, a0); }
    vt4c(a0: any): any { return sub_404950(this, a0); }
    vt50(): any { return sub_404927(this); }
}

// vtable 0x485964
export class CControl_Id19 extends CControl_Id07 {
    vt2c(a0: any): any { return sub_404a17(this, a0); }
    vt50(): any { return sub_404a10(this); }
}

// vtable 0x488858
export class CPlayer extends CGameObject {
    vt0(): any { return sub_432b50(this); }
    vt24(): any { return sub_430980(this); }
    vt28(): any { return sub_430a40(this); }
    vt2c(a0: any): any { return sub_430a58(this, a0); }
    vt54(): any { return sub_432b60(this); }
    vt5c(): any { return sub_430c30(this); }
    vt60(): any { return sub_432b80(this); }
    vt64(): any { return sub_430bd7(this); }
    vt68(a0: any): any { return sub_430790(this, a0); }
    vt6c(a0: any): any { return sub_430860(this, a0); }
    vt70(a0: any): any { return sub_430951(this, a0); }
    vt74(): any { return sub_432ba0(this); }
    vt78(a0: any): any { return sub_432bc0(this, a0); }
    vt7c(): any { return sub_432bf0(this); }
    vt80(a0: any, a1: any, a2: any): any { return sub_430bd0(this, a0, a1, a2); }
    vt84(): any { return sub_431df3(this); }
    vt88(): any { return sub_432c00(this); }
    vt8c(): any { return sub_431e63(this); }
    vt90(a0: any): any { return sub_431fb4(this, a0); }
    vt94(a0: any): any { return sub_432c20(this, a0); }
    vt98(): any { return sub_432c40(this); }
    vt9c(a0: any): any { return sub_432c60(this, a0); }
    vta0(): any { return sub_432c80(this); }
    vta4(a0: any, a1: any): any { return sub_432ca0(this, a0, a1); }
    vta8(a0: any): any { return sub_432cc0(this, a0); }
    vtac(a0: any, a1: any): any { return sub_432ce0(this, a0, a1); }
    vtb0(a0: any, a1: any): any { return sub_430fc6(this, a0, a1); }
    vtb4(a0: any, a1: any): any { return sub_432d00(this, a0, a1); }
    vtb8(a0: any): any { return sub_4310a0(this, a0); }
    vtbc(a0: any): any { return sub_4310f6(this, a0); }
    vtc0(a0: any, a1: any): any { return sub_432d20(this, a0, a1); }
    vtc4(a0: any, a1: any): any { return sub_432d40(this, a0, a1); }
    vtc8(a0: any, a1: any): any { return sub_432d60(this, a0, a1); }
    vtcc(a0: any): any { return sub_431244(this, a0); }
    vtd0(a0: any): any { return sub_4313c6(this, a0); }
    vtd4(): any { return sub_431542(this); }
    vtd8(): any { return sub_4308f0(this); }
    vtdc(a0: any, a1: any): any { return sub_431142(this, a0, a1); }
    vte0(a0: any): any { return sub_4311c3(this, a0); }
    vte4(): any { return sub_432d80(this); }
    vte8(a0: any): any { return sub_432da0(this, a0); }
    vtec(a0: any, a1: any): any { return sub_431fd3(this, a0, a1); }
    vtf0(a0: any): any { return sub_432384(this, a0); }
    vtf4(a0: any): any { return sub_4323f0(this, a0); }
    vtf8(a0: any): any { return sub_432691(this, a0); }
    vtfc(): any { return sub_4325c7(this); }
    vt100(): any { return sub_432608(this); }
    vt104(): any { return sub_432650(this); }
    vt108(): any { return sub_432723(this); }
    vt10c(): any { return sub_432793(this); }
    vt110(): any { return sub_432800(this); }
    vt114(): any { return sub_4328e7(this); }
    vt118(): any { return sub_432a35(this); }
    vt11c(): any { return sub_432a61(this); }
}

// vtable 0x491358
export class CRefItem_491358 extends CRefItem {
    vt0(a0: any): any { return sub_463520(this, a0); }
}

// vtable 0x491370
export class CNetMsgBase {
    vt0(a0: any): any { return sub_4635c4(this, a0); }
    vt4(a0: any): any { return sub_4635d0(this, a0); }
    vt8(): any { return sub_4635e0(this); }
}

// vtable 0x491388
export class CNetMsg_491388 extends CNetMsgBase {
    vt0(..._args: any[]): any { return sub_463684(); }   // not ported (dead code)
    vt4(..._args: any[]): any { return sub_463740(); }   // not ported (dead code)
}

// vtable 0x491394
export class CNetMsg_491394 extends CNetMsgBase {
    vt0(a0: any): any { return sub_463774(this, a0); }
    vt4(a0: any): any { return sub_4637e0(this, a0); }
}

// vtable 0x491400
export class CNetMsg_491400 extends CNetMsgBase {
    vt0(a0: any): any { return sub_463f00(this, a0); }
    vt4(a0: any): any { return sub_463f62(this, a0); }
}

// vtable 0x491418
export class CNetMsg_491418 extends CNetMsgBase {
    vt0(a0: any): any { return sub_464051(this, a0); }
    vt4(a0: any): any { return sub_4640d0(this, a0); }
}

// vtable 0x491424
export class CNetMsg_491424 extends CNetMsgBase {
    vt0(a0: any): any { return sub_464106(this, a0); }
    vt4(a0: any): any { return sub_464140(this, a0); }
}

// vtable 0x491440
export class CRefItem_491440 extends CRefItem {
    vt0(a0: any): any { return sub_464370(this, a0); }
}

// vtable 0x491780
export class CCUDPGameServerComm {
    vt0(a0: any): any { return sub_466400(this, a0); }
    vt4(): any { return sub_465f84(this); }
    vt8(a0: any): any { return sub_465fd8(this, a0); }
    vtc(): any { return sub_4654b3(this); }
    vt10(): any { return sub_465657(this); }
    vt14(a0: any, a1: any): any { return sub_465670(this, a0, a1); }
    vt18(): any { return sub_465b81(this); }
    vt1c(a0: any): any { return sub_4657d0(this, a0); }
    vt20(a0: any): any { return sub_465897(this, a0); }
    vt24(): any { return sub_465e00(this); }
    vt28(a0: any): any { return sub_465e43(this, a0); }
    vt2c(a0: any, a1: any): any { return sub_465ed7(this, a0, a1); }
    vt30(a0: any): any { return sub_465f00(this, a0); }
    vt34(a0: any): any { return sub_465f33(this, a0); }
    vt38(a0: any): any { return sub_465fb0(this, a0); }
    vt3c(a0: any): any { return sub_465f50(this, a0); }
    vt40(): any { return sub_465f70(this); }
    vt44(a0: any): any { return sub_466430(this, a0); }
    vt48(): any { return sub_466306(this); }
    vt4c(): any { return sub_466440(this); }
    vt50(a0: any): any { return sub_466368(this, a0); }
    vt54(a0: any): any { return sub_466395(this, a0); }
    vt58(): any { return sub_466334(this); }
}

// vtable 0x475a90
export class CResidentialBuilding2 extends CResidentialBuilding {
    vt10(a0: any, a1: any): any { return sub_402795(this, a0, a1); }
    vt24(): any { return sub_402740(this); }
    vt2c(a0: any): any { return sub_402776(this, a0); }
    vtbc(a0: any): any { return sub_4027d6(this, a0); }
    vt154(a0: any): any { return sub_402782(this, a0); }
    vt158(): any { return sub_402d70(this); }
}

// vtable 0x475c48
export class CFootprintObject extends CStaticObject {
    vt0(..._args: any[]): any { return sub_403340(); }   // not ported (dead code)
    vtc(..._args: any[]): any { return sub_403350(); }   // not ported (dead code)
    vt24(..._args: any[]): any { return sub_402ef3(); }   // not ported (dead code)
    vt2c(..._args: any[]): any { return sub_402f61(); }   // not ported (dead code)
    vt64(..._args: any[]): any { return sub_403360(); }   // not ported (dead code)
    vt68(..._args: any[]): any { return sub_403370(); }   // not ported (dead code)
    vt74(..._args: any[]): any { return sub_403380(); }   // not ported (dead code)
    vt170(..._args: any[]): any { return sub_403067(); }   // not ported (dead code)
    vt174(..._args: any[]): any { return sub_403290(); }   // not ported (dead code)
    vt178(..._args: any[]): any { return sub_4033a0(); }   // not ported (dead code)
    vt17c(..._args: any[]): any { return sub_4033d0(); }   // not ported (dead code)
    vt180(..._args: any[]): any { return sub_4033f0(); }   // not ported (dead code)
    vt184(..._args: any[]): any { return sub_403130(); }   // not ported (dead code)
    vt188(..._args: any[]): any { return sub_4030f0(); }   // not ported (dead code)
    vt18c(..._args: any[]): any { return sub_403410(); }   // not ported (dead code)
}

// vtable 0x475e3c
export class CControl_Id01 extends CControl {
    vt2c(a0: any): any { return sub_403457(this, a0); }
    vt48(a0: any): any { return sub_403c80(this, a0); }
    vt4c(a0: any): any { return sub_403c20(this, a0); }
    vt50(): any { return sub_403450(this); }
    vt68(): any { return sub_403480(this); }
    vt6c(): any { return sub_403690(this); }
    vt70(a0: any): any { return sub_4037b6(this, a0); }
    vt74(a0: any, a1: any): any { return sub_403607(this, a0, a1); }
    vt78(a0: any, a1: any): any { return sub_403640(this, a0, a1); }
    vt7c(): any { return sub_404af0(this); }
    vt80(): any { return sub_404b10(this); }
    vt84(): any { return sub_404b30(this); }
}

// vtable 0x475ff8
export class CControl_Id31 extends CControl {
    vt2c(a0: any): any { return sub_403f00(this, a0); }
    vt48(a0: any): any { return sub_403e10(this, a0); }
    vt4c(a0: any): any { return sub_403e86(this, a0); }
    vt50(): any { return sub_404be0(this); }
}

// vtable 0x4760d0
export class CControl_Id02 extends CControl {
    vt2c(a0: any): any { return sub_404098(this, a0); }
    vt48(a0: any): any { return sub_4042f5(this, a0); }
    vt4c(a0: any): any { return sub_4042c6(this, a0); }
    vt50(): any { return sub_404091(this); }
}

// vtable 0x47613c
export class CControl_Id02Ex extends CControl_Id02 {
    vt2c(a0: any): any { return sub_4043d0(this, a0); }
    vt6c(): any { return sub_404c60(this); }
}

// vtable 0x4761ac
export class CControl_Id03 extends CControl {
    vt2c(a0: any): any { return sub_404630(this, a0); }
    vt48(a0: any): any { return sub_404657(this, a0); }
    vt4c(a0: any): any { return sub_404650(this, a0); }
    vt50(): any { return sub_404622(this); }
}

// vtable 0x4762f0
export class CControl_Id06 extends CControl {
    vt2c(a0: any): any { return sub_404810(this, a0); }
    vt48(a0: any): any { return sub_404860(this, a0); }
    vt4c(a0: any): any { return sub_404830(this, a0); }
    vt50(): any { return sub_404808(this); }
}

// vtable 0x4763c8
export class CControl_Id50 extends CControl {
    vt2c(a0: any): any { return sub_404a60(this, a0); }
    vt48(a0: any): any { return sub_404a77(this, a0); }
    vt4c(a0: any): any { return sub_404a70(this, a0); }
    vt50(): any { return sub_404a56(this); }
}

// vtable 0x4764c4
export class CGameInput_File extends CGameInput {
    vt4(..._args: any[]): any { return sub_404da7(); }   // not ported (dead code)
    vt8(..._args: any[]): any { return sub_404d01(); }   // not ported (dead code)
    vt10(..._args: any[]): any { return sub_404e23(); }   // not ported (dead code)
    vt14(..._args: any[]): any { return sub_404e53(); }   // not ported (dead code)
    vt18(..._args: any[]): any { return sub_404df5(); }   // not ported (dead code)
    vt24(..._args: any[]): any { return sub_404e81(); }   // not ported (dead code)
}

// vtable 0x4764ec
export class CGameInput_Text extends CGameInput_File {
    vtc(..._args: any[]): any { return sub_404ef3(); }   // not ported (dead code)
    vt1c(..._args: any[]): any { return sub_404f40(); }   // not ported (dead code)
}

// vtable 0x4768d8
export class CDib {
    vt0(): any { return sub_4084b0(this); }
    vt4(): any { return sub_4084d0(this); }
    vt8(a0: any, a1: any): any { return sub_4081b1(this, a0, a1); }
    vtc(a0: any): any { return sub_408358(this, a0); }
    vt10(a0: any, a1: any): any { return sub_408240(this, a0, a1); }
    vt14(a0: any): any { return sub_407ed0(this, a0); }
    vt18(a0: any, a1: any, a2: any, a3: any, a4: any): any { return sub_408382(this, a0, a1, a2, a3, a4); }
    vt1c(a0: any, a1: any, a2: any, a3: any, a4: any, a5: any, a6: any, a7: any): any { return sub_4083d0(this, a0, a1, a2, a3, a4, a5, a6, a7); }
}

// vtable 0x478f70
export class CListNode extends CRefItem {
    vt0(a0: any): any { return sub_41f7c0(this, a0); }
}

// vtable 0x4777e4
export class CListNode_4777e4 extends CListNode {
    vt0(..._args: any[]): any { return sub_417560(); }   // not ported (dead code)
    vt8(..._args: any[]): any { return sub_4175a0(); }   // not ported (dead code)
}

// vtable 0x4777f8
export class CRefItem_4777f8 extends CRefItem {
    vt0(a0: any): any { return sub_4176e0(this, a0); }
}

// vtable 0x4777f0
export class CRefItem_4777f0 extends CRefItem_4777f8 {
    vt0(a0: any): any { return sub_417680(this, a0); }
}

// vtable 0x47ca98
export class CObList_Block {
    vt0(a0: any, a1: any): any { return sub_41f8b0(this, a0, a1); }
    vt4(a0: any, a1: any): any { return sub_41f8d0(this, a0, a1); }
    vt8(): any { return sub_41f8f0(this); }
    vtc(a0: any): any { return sub_41f906(this, a0); }
}

// vtable 0x47caa8
export class CBlockBase extends CStaticObject {
    vt0(): any { return sub_420960(this); }
    vtc(): any { return sub_420970(this); }
    vt24(): any { return sub_41fba0(this); }
    vt2c(a0: any): any { return sub_41ff60(this, a0); }
    vt64(): any { return sub_420980(this); }
    vt68(): any { return sub_420990(this); }
    vt74(a0: any): any { return sub_4209a0(this, a0); }
    vt98(a0: any, a1: any): any { return sub_420150(this, a0, a1); }
    vt16c(): any { return sub_4209c0(this); }
    vt170(): any { return sub_4209d0(this); }
    vt174(a0: any): any { return sub_4209f0(this, a0); }
    vt178(a0: any): any { return sub_41fc15(this, a0); }
    vt17c(a0: any): any { return sub_41fd70(this, a0); }
    vt180(a0: any): any { return sub_41fda0(this, a0); }
    vt184(a0: any): any { return sub_41fe20(this, a0); }
    vt188(a0: any): any { return sub_41fe80(this, a0); }
    vt18c(): any { return sub_420112(this); }
    vt190(): any { return sub_420a00(this); }
}

// vtable 0x47cc3c
export class CPoliceStation extends CStaticObject {
    vt0(): any { return sub_420a10(this); }
    vt10(a0: any, a1: any): any { return sub_429d53(this, a0, a1); }
    vt14(): any { return sub_420a20(this); }
    vt18(): any { return sub_429d40(this); }
    vt24(): any { return sub_429c40(this); }
    vt2c(a0: any): any { return sub_429c60(this, a0); }
    vt64(): any { return sub_420a40(this); }
    vt68(): any { return sub_429d30(this); }
    vt74(a0: any): any { return sub_429d13(this, a0); }
    vta4(a0: any, a1: any, a2: any, a3: any, a4: any): any { return sub_429dd2(this, a0, a1, a2, a3, a4); }
    vta8(a0: any, a1: any, a2: any): any { return sub_429da0(this, a0, a1, a2); }
    vtbc(a0: any): any { return sub_429d94(this, a0); }
    vt158(): any { return sub_420a50(this); }
    vt15c(a0: any): any { return sub_42a143(this, a0); }
    vt168(): any { return sub_420a60(this); }
    vt170(a0: any, a1: any, a2: any): any { return sub_429e02(this, a0, a1, a2); }
}

// vtable 0x47cdb0
export class CEmptyLot extends CStaticObject {
    vt0(): any { return sub_409430(this); }
    vt10(a0: any, a1: any): any { return sub_409460(this, a0, a1); }
    vt14(): any { return sub_409440(this); }
    vt44(): any { return sub_409450(this); }
    vt64(): any { return sub_420a70(this); }
    vt68(): any { return sub_420a80(this); }
}

// vtable 0x47cf20
export class CRefItem_47cf20 extends CRefItem {
    vt0(a0: any): any { return sub_420ae0(this, a0); }
}

// vtable 0x47cf28
export class CCityBlock extends CBlockBase {
    vt16c(): any { return sub_4208d0(this); }
    vt174(a0: any): any { return sub_420790(this, a0); }
    vt190(): any { return sub_420bf0(this); }
}

// vtable 0x47d0bc
export class CRoad extends CStaticObject {
    vt0(): any { return sub_432de0(this); }
    vt14(): any { return sub_432e00(this); }
    vt18(): any { return sub_420c10(this); }
    vt64(): any { return sub_420c30(this); }
    vt68(): any { return sub_432df0(this); }
    vt158(): any { return sub_420c40(this); }
    vt15c(a0: any): any { return sub_432e13(this, a0); }
    vt170(): any { return sub_420c50(this); }
}

// vtable 0x47d230
export class CRoad_S extends CRoad {
    vt15c(a0: any): any { return sub_432e80(this, a0); }
    vt170(): any { return sub_420c60(this); }
}

// vtable 0x47d3a4
export class CEmptyLot_G extends CEmptyLot {
    vt168(): any { return sub_420c70(this); }
}

// vtable 0x47d514
export class CEmptyLot_I extends CEmptyLot {
    vt15c(a0: any): any { return sub_420c80(this, a0); }
}

// vtable 0x4803cc
export class CBusinessBuilding extends CStaticObject {
    vt0(): any { return sub_421c53(this); }
    vt10(a0: any, a1: any): any { return sub_421370(this, a0, a1); }
    vt18(): any { return sub_421cc0(this); }
    vt1c(): any { return sub_423960(this); }
    vt24(): any { return sub_420d80(this); }
    vt2c(a0: any): any { return sub_420ed5(this, a0); }
    vt5c(): any { return sub_423500(this); }
    vt64(): any { return sub_423980(this); }
    vt68(): any { return sub_422158(this); }
    vt70(a0: any): any { return sub_422c80(this, a0); }
    vt74(a0: any): any { return sub_4211f0(this, a0); }
    vt7c(a0: any): any { return sub_423990(this, a0); }
    vt98(a0: any, a1: any): any { return sub_421e40(this, a0, a1); }
    vt9c(a0: any): any { return sub_4239a0(this, a0); }
    vta0(): any { return sub_4239c0(this); }
    vta4(a0: any, a1: any, a2: any, a3: any, a4: any): any { return sub_422276(this, a0, a1, a2, a3, a4); }
    vta8(a0: any, a1: any, a2: any): any { return sub_422244(this, a0, a1, a2); }
    vtb8(): any { return sub_4234d0(this); }
    vtbc(a0: any): any { return sub_421cf5(this, a0); }
    vtd4(): any { return sub_4239e0(this); }
    vte0(): any { return sub_420e50(this); }
    vte8(): any { return sub_4234c0(this); }
    vtec(a0: any, a1: any): any { return sub_423800(this, a0, a1); }
    vtf8(): any { return sub_4234a3(this); }
    vtfc(a0: any): any { return sub_422de0(this, a0); }
    vt108(): any { return sub_423880(this); }
    vt10c(a0: any): any { return sub_4238b0(this, a0); }
    vt110(a0: any): any { return sub_4238d8(this, a0); }
    vt114(a0: any): any { return sub_423900(this, a0); }
    vt11c(): any { return sub_4237b0(this); }
    vt154(a0: any): any { return sub_422af4(this, a0); }
    vt158(): any { return sub_423a00(this); }
    vt15c(a0: any): any { return sub_422e57(this, a0); }
    vt160(): any { return sub_422f13(this); }
    vt164(a0: any, a1: any): any { return sub_422fb4(this, a0, a1); }
    vt168(): any { return sub_423a10(this); }
    vt170(a0: any): any { return sub_423930(this, a0); }
    vt174(): any { return sub_421c80(this); }
    vt178(): any { return sub_421ca0(this); }
    vt17c(a0: any): any { return sub_422070(this, a0); }
    vt180(a0: any): any { return sub_422056(this, a0); }
    vt184(): any { return sub_422224(this); }
    vt188(): any { return sub_423a20(this); }
    vt18c(): any { return sub_422bc5(this); }
    vt190(): any { return sub_422c60(this); }
    vt194(): any { return sub_423a40(this); }
    vt198(a0: any): any { return sub_422e60(this, a0); }
    vt19c(): any { return sub_421c60(this); }
    vt1a0(a0: any): any { return sub_420e70(this, a0); }
    vt1a4(a0: any): any { return sub_420ec7(this, a0); }
    vt1a8(): any { return sub_423861(this); }
    vt1ac(): any { return sub_423a60(this); }
    vt1b0(): any { return sub_422d82(this); }
    vt1b4(): any { return sub_422e10(this); }
    vt1b8(): any { return sub_422e50(this); }
    vt1bc(a0: any): any { return sub_423330(this, a0); }
    vt1c0(a0: any): any { return sub_422f50(this, a0); }
    vt1c4(a0: any): any { return sub_4232c1(this, a0); }
    vt1c8(): any { return sub_423a80(this); }
    vt1cc(): any { return sub_423840(this); }
}

// vtable 0x480b1c
export class CCommandEx_480b1c extends CCommandEx {
    vt2c(a0: any): any { return sub_423ee0(this, a0); }
    vt50(): any { return sub_424270(this); }
    vt74(a0: any): any { return sub_424290(this, a0); }
    vt88(): any { return sub_423f50(this); }
}

// vtable 0x4838bc
export class CCommand_Id20 extends CCommand {
    vt2c(a0: any): any { return sub_426f98(this, a0); }
    vt50(): any { return sub_4297b0(this); }
    vt74(a0: any): any { return sub_4297c0(this, a0); }
}

// vtable 0x4839d4
export class CCommand_Id22 extends CCommand {
    vt2c(a0: any): any { return sub_427505(this, a0); }
    vt50(): any { return sub_429830(this); }
    vt74(a0: any): any { return sub_429840(this, a0); }
    vt80(a0: any): any { return sub_427850(this, a0); }
}

// vtable 0x483af4
export class CCommand_Id24 extends CCommand {
    vt2c(a0: any): any { return sub_428793(this, a0); }
    vt50(): any { return sub_429950(this); }
    vt60(): any { return sub_4287e4(this); }
    vt74(a0: any): any { return sub_429960(this, a0); }
}

// vtable 0x483b80
export class CCommand_Id26 extends CCommand {
    vt2c(a0: any): any { return sub_428851(this, a0); }
    vt50(): any { return sub_429990(this); }
    vt74(a0: any): any { return sub_4299a0(this, a0); }
}

// vtable 0x483c0c
export class CCommand_Id27 extends CCommand {
    vt2c(a0: any): any { return sub_428901(this, a0); }
    vt50(): any { return sub_4299d0(this); }
    vt74(a0: any): any { return sub_4299e0(this, a0); }
}

// vtable 0x483c98
export class CCommand_Id30 extends CCommand {
    vt2c(a0: any): any { return sub_4289e8(this, a0); }
    vt50(): any { return sub_429a10(this); }
    vt74(a0: any): any { return sub_429a20(this, a0); }
    vt80(a0: any): any { return sub_428b63(this, a0); }
}

// vtable 0x483d24
export class CCommand_Id34 extends CCommand_Id23 {
    vt50(): any { return sub_429a50(this); }
    vt74(a0: any): any { return sub_429a60(this, a0); }
    vt7c(): any { return sub_428cd5(this); }
    vt88(): any { return sub_428c11(this); }
    vt94(): any { return sub_429aa0(this); }
    vt98(a0: any): any { return sub_429ac0(this, a0); }
}

// vtable 0x483dc0
export class CCommand_483dc0 extends CCommand_Id23 {
    vt50(): any { return sub_429b00(this); }
    vt74(a0: any): any { return sub_429b10(this, a0); }
    vt88(): any { return sub_428d62(this); }
}

// vtable 0x483e54
export class CCommand_Id39 extends CCommand_Id23 {
    vt2c(a0: any): any { return sub_429375(this, a0); }
    vt50(): any { return sub_429b70(this); }
    vt74(a0: any): any { return sub_429b80(this, a0); }
    vt7c(): any { return sub_429450(this); }
    vt88(): any { return sub_4293c7(this); }
}

// vtable 0x483ee8
export class CCommand_Id41 extends CCommand {
    vt2c(a0: any): any { return sub_4294b0(this, a0); }
    vt50(): any { return sub_429bc0(this); }
    vt74(a0: any): any { return sub_429bd0(this, a0); }
}

// vtable 0x483f74
export class CCommand_Id42 extends CCommand {
    vt2c(a0: any): any { return sub_429658(this, a0); }
    vt50(): any { return sub_429c00(this); }
    vt74(a0: any): any { return sub_429c10(this, a0); }
}

// vtable 0x4855a8
export class CCommand_Id40 extends CCommand_Id23 {
    vt50(): any { return sub_42fce0(this); }
    vt74(a0: any): any { return sub_42fcf0(this, a0); }
    vt88(): any { return sub_42f6e0(this); }
}

// vtable 0x48563c
export class CCadillac extends CCharacter {
    vt10(a0: any, a1: any): any { return sub_42ef07(this, a0, a1); }
    vt18(): any { return sub_42fd30(this); }
    vt98(a0: any, a1: any): any { return sub_42f475(this, a0, a1); }
    vtb0(a0: any, a1: any): any { return sub_42f003(this, a0, a1); }
    vtbc(a0: any): any { return sub_42f0e0(this, a0); }
    vtc0(a0: any, a1: any): any { return sub_42f138(this, a0, a1); }
    vtfc(a0: any): any { return sub_42f270(this, a0); }
    vt11c(): any { return sub_42f4e0(this); }
    vt150(a0: any, a1: any): any { return sub_42f494(this, a0, a1); }
    vt154(a0: any, a1: any, a2: any): any { return sub_42f540(this, a0, a1, a2); }
    vt1c0(a0: any): any { return sub_42f1d3(this, a0); }
    vt1c4(a0: any): any { return sub_42f220(this, a0); }
    vt1f4(a0: any): any { return sub_42f370(this, a0); }
    vt1f8(a0: any): any { return sub_42ee30(this, a0); }
    vt1fc(a0: any): any { return sub_42ee90(this, a0); }
    vt200(): any { return sub_42f3c2(this); }
    vt204(): any { return sub_42f1b0(this); }
}

// vtable 0x4859d0
export class CCommand_Id33 extends CCommandEx {
    vt2c(a0: any): any { return sub_445d72(this, a0); }
    vt50(): any { return sub_4304d0(this); }
    vt74(a0: any): any { return sub_4304e0(this, a0); }
    vt88(): any { return sub_446060(this); }
    vt90(): any { return sub_445cf1(this); }
}

// vtable 0x485a64
export class CCommand_Id36 extends CCommand {
    vt2c(a0: any): any { return sub_447962(this, a0); }
    vt50(): any { return sub_430520(this); }
    vt74(a0: any): any { return sub_430530(this, a0); }
}

// vtable 0x485af0
export class CCommand_Id37 extends CCommand {
    vt2c(a0: any): any { return sub_432ae0(this, a0); }
    vt50(): any { return sub_430560(this); }
    vt74(a0: any): any { return sub_430570(this, a0); }
}

// vtable 0x488cbc
export class CGameObject_Kind8 extends CGameObject {
    vt0(): any { return sub_437250(this); }
    vt24(): any { return sub_436fa7(this); }
    vt2c(a0: any): any { return sub_437000(this, a0); }
}

// vtable 0x488f5c
export class CLocalPlayer extends CPlayer {
    vt24(): any { return sub_438437(this); }
    vt2c(a0: any): any { return sub_438490(this, a0); }
    vt80(a0: any, a1: any, a2: any): any { return sub_438410(this, a0, a1, a2); }
}

// vtable 0x48d2f0
export class CWorld {
    vt0(a0: any, a1: any): any { return sub_43c2b1(this, a0, a1); }
    vt4(a0: any): any { return sub_43ab22(this, a0); }
}

// vtable 0x48d30c
export class CEmptyLot_48d30c extends CEmptyLot {
    vt68(..._args: any[]): any { return sub_43c490(); }   // not ported (dead code)
}

// vtable 0x48d48c
export class CRefItem_48d48c extends CRefItem {
    vt0(a0: any): any { return sub_43c740(this, a0); }
}

// vtable 0x48d620
export class CRefItem_48d620 extends CRefItem {
    vt0(a0: any): any { return sub_43e510(this, a0); }
}

// vtable 0x48d6b0
export class CRefItem_48d6b0 extends CRefItem {
    vt0(a0: any): any { return sub_442110(this, a0); }
}

// vtable 0x48d6b8
export class CBuffer256 extends CRefItem {
    vt0(a0: any): any { return sub_442140(this, a0); }
}

// vtable 0x48d81c
export class CPacket extends CRefItem {
    vt0(a0: any): any { return sub_444740(this, a0); }
}

// vtable 0x48d86c
export class CGameCommunication {
    vt0(a0: any): any { return sub_444810(this, a0); }
    vt4(): any { return sub_4447c0(this); }
    vt8(a0: any): any { return sub_4447d0(this, a0); }
    vt34(a0: any): any { return sub_4447e0(this, a0); }
    vt40(): any { return sub_4447f0(this); }
    vt44(): any { return sub_444800(this); }
}

// vtable 0x48d824
export class CCTCPGameCommunication extends CGameCommunication {
    vt0(..._args: any[]): any { return sub_444790(); }   // not ported (dead code)
    vtc(..._args: any[]): any { return sub_4441a8(); }   // not ported (dead code)
    vt10(..._args: any[]): any { return sub_444240(); }   // not ported (dead code)
    vt14(..._args: any[]): any { return sub_444258(); }   // not ported (dead code)
    vt18(..._args: any[]): any { return sub_444563(); }   // not ported (dead code)
    vt1c(..._args: any[]): any { return sub_4443c7(); }   // not ported (dead code)
    vt20(..._args: any[]): any { return sub_444426(); }   // not ported (dead code)
    vt24(..._args: any[]): any { return sub_4446a5(); }   // not ported (dead code)
    vt28(..._args: any[]): any { return sub_4446f0(); }   // not ported (dead code)
}

// vtable 0x48d8c4
export class CRefItem_48d8c4 extends CRefItem {
    vt0(a0: any): any { return sub_444d20(this, a0); }
}

// vtable 0x48d8d0
export class CRefItem_48d8d0 extends CRefItem {
    vt0(a0: any): any { return sub_445900(this, a0); }
}

// vtable 0x48d928
export class CCop2 extends CMobileObject {
    vt0(): any { return sub_446650(this); }
    vt18(): any { return sub_446660(this); }
    vt64(): any { return sub_446680(this); }
    vt68(): any { return sub_445bb4(this); }
    vtd4(): any { return sub_446690(this); }
    vt140(a0: any, a1: any): any { return sub_445bf6(this, a0, a1); }
    vt150(a0: any, a1: any): any { return sub_445c80(this, a0, a1); }
    vt154(a0: any, a1: any, a2: any): any { return sub_445a10(this, a0, a1, a2); }
    vt15c(a0: any): any { return sub_4466b0(this, a0); }
}

// vtable 0x48da88
export class CCommandEx_48da88 extends CCommandEx {
    vt2c(a0: any): any { return sub_4461a4(this, a0); }
    vt50(): any { return sub_4466d0(this); }
    vt74(a0: any): any { return sub_4466e0(this, a0); }
    vt88(): any { return sub_4462b4(this); }
    vt90(): any { return sub_446123(this); }
}

// vtable 0x48db1c
export class CMidiStream {
    vt0(..._args: any[]): any { return sub_446ea0(); }   // not ported (dead code)
    vt4(..._args: any[]): any { return sub_446887(); }   // not ported (dead code)
    vt8(..._args: any[]): any { return sub_4468c0(); }   // not ported (dead code)
    vtc(..._args: any[]): any { return sub_446e54(); }   // not ported (dead code)
}

// vtable 0x48dda8
export class CRefItem_48dda8 extends CRefItem {
    vt0(a0: any): any { return sub_448610(this, a0); }
}

// vtable 0x48dee4
export class CCUDPGameCommunication extends CGameCommunication {
    vt0(a0: any): any { return sub_45b3a0(this, a0); }
    vt4(): any { return sub_459f74(this); }
    vt8(a0: any): any { return sub_459fc8(this, a0); }
    vtc(): any { return sub_4584b2(this); }
    vt10(): any { return sub_458690(this); }
    vt14(a0: any, a1: any): any { return sub_4586a8(this, a0, a1); }
    vt18(): any { return sub_4595d0(this); }
    vt1c(a0: any): any { return sub_458900(this, a0); }
    vt20(a0: any): any { return sub_4589b0(this, a0); }
    vt24(): any { return sub_459dc0(this); }
    vt28(a0: any): any { return sub_459e06(this, a0); }
    vt2c(a0: any, a1: any): any { return sub_459e60(this, a0, a1); }
    vt30(a0: any): any { return sub_459f20(this, a0); }
    vt34(a0: any): any { return sub_459fa0(this, a0); }
    vt38(a0: any): any { return sub_459f40(this, a0); }
    vt3c(a0: any): any { return sub_458b83(this, a0); }
    vt48(a0: any, a1: any): any { return sub_459bb0(this, a0, a1); }
    vt4c(a0: any): any { return sub_458bf2(this, a0); }
    vt50(a0: any): any { return sub_458c70(this, a0); }
    vt54(): any { return sub_458cc8(this); }
    vt58(a0: any): any { return sub_459e87(this, a0); }
    vt5c(): any { return sub_459f60(this); }
    vt60(): any { return sub_459ec0(this); }
}

// vtable 0x48df48
export class CPacketAck extends CPacket {
    vt0(a0: any): any { return sub_45b410(this, a0); }
}

// vtable 0x48df50
export class CNetPlayerSlot extends CRefItem {
    vt0(a0: any): any { return sub_45b440(this, a0); }
    vt8(a0: any): any { return sub_45ac57(this, a0); }
    vtc(a0: any): any { return sub_45ae60(this, a0); }
    vt10(): any { return sub_45acc6(this); }
    vt14(): any { return sub_45b1e0(this); }
    vt18(): any { return sub_45b1c7(this); }
    vt1c(): any { return sub_45b030(this); }
    vt20(a0: any): any { return sub_45b080(this, a0); }
    vt24(): any { return sub_45b0f3(this); }
    vt28(a0: any): any { return sub_45ace0(this, a0); }
    vt2c(a0: any): any { return sub_45ada7(this, a0); }
    vt30(): any { return sub_45b350(this); }
    vt34(a0: any): any { return sub_45b0b0(this, a0); }
    vt38(): any { return sub_45b4a0(this); }
    vt3c(): any { return sub_45b218(this); }
    vt40(a0: any): any { return sub_45b230(this, a0); }
    vt44(): any { return sub_45b250(this); }
    vt48(): any { return sub_45b4c0(this); }
    vt4c(a0: any): any { return sub_45ac41(this, a0); }
    vt50(): any { return sub_45b4e0(this); }
    vt54(a0: any): any { return sub_45b500(this, a0); }
    vt58(): any { return sub_45b520(this); }
    vt5c(a0: any): any { return sub_45b540(this, a0); }
    vt60(): any { return sub_45b560(this); }
    vt64(): any { return sub_45b580(this); }
    vt68(a0: any): any { return sub_45b5a0(this, a0); }
    vt6c(): any { return sub_45b5c0(this); }
    vt70(): any { return sub_45b5e0(this); }
    vt74(a0: any): any { return sub_45b600(this, a0); }
    vt78(): any { return sub_45b620(this); }
    vt7c(a0: any): any { return sub_45b130(this, a0); }
    vt80(): any { return sub_45b640(this); }
    vt84(a0: any): any { return sub_45b660(this, a0); }
    vt88(): any { return sub_45b264(this); }
    vt8c(): any { return sub_45b680(this); }
    vt90(a0: any, a1: any): any { return sub_45b170(this, a0, a1); }
    vt94(a0: any, a1: any): any { return sub_45b186(this, a0, a1); }
    vt98(a0: any, a1: any): any { return sub_45b1a0(this, a0, a1); }
    vt9c(): any { return sub_45b6a0(this); }
    vta0(a0: any): any { return sub_45b6c0(this, a0); }
    vta4(a0: any): any { return sub_45b2b0(this, a0); }
    vta8(a0: any): any { return sub_45b2e0(this, a0); }
    vtac(): any { return sub_45b275(this); }
}

// vtable 0x48e228
export class CRefItem_48e228 extends CRefItem {
    vt0(a0: any): any { return sub_45c210(this, a0); }
}

// vtable 0x48e234
export class CRefItem_48e234 extends CRefItem {
    vt0(a0: any): any { return sub_45c590(this, a0); }
}

// vtable 0x48e390
export class CRefItem_48e390 extends CRefItem {
    vt0(a0: any): any { return sub_45dca0(this, a0); }
}

// vtable 0x48e48c
export class CRefItem_48e48c extends CRefItem {
    vt0(a0: any): any { return sub_45f290(this, a0); }
}

// vtable 0x48e4a4
export class CRefItem_48e4a4 extends CRefItem {
    vt0(a0: any): any { return sub_45f570(this, a0); }
}

// vtable 0x48e4bc
export class CRefItem_48e4bc extends CRefItem {
    vt0(a0: any): any { return sub_45f980(this, a0); }
}

// vtable 0x48e4c4
export class CRefItem_48e4c4 extends CRefItem {
    vt0(a0: any): any { return sub_45fce0(this, a0); }
}

// vtable 0x48e7b8
export class CMidiMusic extends CMidiStream {
    vt0(..._args: any[]): any { return sub_460af0(); }   // not ported (dead code)
    vt4(..._args: any[]): any { return sub_460780(); }   // not ported (dead code)
    vt8(..._args: any[]): any { return sub_460510(); }   // not ported (dead code)
    vtc(..._args: any[]): any { return sub_4607c5(); }   // not ported (dead code)
}

// vtable 0x48e7c8
export class CCDAudio {
    vt0(a0: any): any { return sub_460990(this, a0); }
    vt4(): any { return sub_460a91(this); }
    vt8(a0: any, a1: any, a2: any, a3: any): any { return sub_460ae4(this, a0, a1, a2, a3); }
}

// vtable 0x48e7f4
export class CRefItem_48e7f4 extends CRefItem {
    vt0(a0: any): any { return sub_4614c0(this, a0); }
}

// vtable 0x4911bc
export class CAIPlayer extends CPlayer {
    vt24(): any { return sub_462480(this); }
    vt2c(a0: any): any { return sub_462590(this, a0); }
    vt88(): any { return sub_462940(this); }
    vt120(a0: any): any { return sub_461781(this, a0); }
    vt124(): any { return sub_461b05(this); }
    vt128(): any { return sub_461b80(this); }
    vt12c(): any { return sub_461c40(this); }
    vt130(): any { return sub_461ca8(this); }
    vt134(): any { return sub_461f24(this); }
    vt138(): any { return sub_4620d7(this); }
    vt13c(): any { return sub_461e10(this); }
    vt140(a0: any): any { return sub_4618d0(this, a0); }
    vt144(a0: any): any { return sub_461d40(this, a0); }
    vt148(): any { return sub_4623e4(this); }
    vt14c(a0: any, a1: any, a2: any): any { return sub_461f88(this, a0, a1, a2); }
    vt150(a0: any, a1: any): any { return sub_461690(this, a0, a1); }
    vt154(): any { return sub_462028(this); }
    vt158(): any { return sub_461bd7(this); }
    vt15c(a0: any, a1: any): any { return sub_462460(this, a0, a1); }
    vt160(a0: any): any { return sub_4626b5(this, a0); }
}

// vtable 0x49137c
export class CNetMsg_49137c extends CNetMsgBase {
    vt0(a0: any): any { return sub_463610(this, a0); }
    vt4(a0: any): any { return sub_463650(this, a0); }
}

// vtable 0x4913a0
export class CNetMsg_4913a0 extends CNetMsgBase {
    vt0(..._args: any[]): any { return sub_463814(); }   // not ported (dead code)
    vt4(..._args: any[]): any { return sub_463887(); }   // not ported (dead code)
}

// vtable 0x4913ac
export class CNetMsg_4913ac extends CNetMsgBase {
    vt0(a0: any): any { return sub_4638d0(this, a0); }
    vt4(a0: any): any { return sub_463960(this, a0); }
}

// vtable 0x4913b8
export class CNetMsg_4913b8 extends CNetMsgBase {
    vt0(a0: any): any { return sub_4639b0(this, a0); }
    vt4(a0: any): any { return sub_463a07(this, a0); }
}

// vtable 0x4913c4
export class CNetMsg_4913c4 extends CNetMsgBase {
    vt0(a0: any): any { return sub_463a40(this, a0); }
    vt4(a0: any): any { return sub_463ac0(this, a0); }
}

// vtable 0x4913d0
export class CNetMsg_4913d0 extends CNetMsgBase {
    vt0(a0: any): any { return sub_463b04(this, a0); }
    vt4(a0: any): any { return sub_463b74(this, a0); }
}

// vtable 0x4913dc
export class CNetMsg_4913dc extends CNetMsgBase {
    vt0(a0: any): any { return sub_463bc3(this, a0); }
    vt4(a0: any): any { return sub_463c80(this, a0); }
}

// vtable 0x4913e8
export class CNetMsg_4913e8 extends CNetMsgBase {
    vt0(a0: any): any { return sub_463cd8(this, a0); }
    vt4(a0: any): any { return sub_463db8(this, a0); }
}

// vtable 0x4913f4
export class CNetMsg_4913f4 extends CNetMsgBase {
    vt0(..._args: any[]): any { return sub_463e07(); }   // not ported (dead code)
    vt4(..._args: any[]): any { return sub_463ec0(); }   // not ported (dead code)
}

// vtable 0x49140c
export class CNetMsg_49140c extends CNetMsgBase {
    vt0(a0: any): any { return sub_463f97(this, a0); }
    vt4(a0: any): any { return sub_464010(this, a0); }
}

// vtable 0x49f26c
export class CDSoundStream {
    vt0(..._args: any[]): any { return sub_4688e0(); }   // not ported (dead code)
    vt4(..._args: any[]): any { return sub_468d90(); }   // not ported (dead code)
    vt8(..._args: any[]): any { return sub_468670(); }   // not ported (dead code)
    vtc(..._args: any[]): any { return sub_468716(); }   // not ported (dead code)
}
