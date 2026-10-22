// Game classes and their inheritance, one per original vtable. Each vtable slot is a method named after its
// purpose; it forwards to the ported function that implements it. vtNN aliases (NN = slot byte offset) remain
// for call sites whose receiver class is not known yet.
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
    /** Stores the int16 world object-table index (+0x04). */
    setObjectId(objectId: any): any { return sub_402830(this, objectId); }
    /** Returns the int16 world object-table index (+0x04). */
    getObjectId(): any { return sub_402850(this); }
    /** Map placement category: 0 none, 1 static (occupies cells), 2 mobile. */
    getPlacementKind(): any { return sub_404ab0(this); }
    /** Draws the single-selection HUD panel: clears buttons, draws portrait/info and commands. */
    drawInfoPanel(surface: any, shiftHeld: any): any { return sub_404ac0(this, surface, shiftHeld); }
    /** Returns the multi-line description text for the object. */
    getDescription(): any { return sub_414f14(this); }
    /** Returns the object's type name string. */
    getTypeName(): any { return sub_402c70(this); }
    /** Returns the display name; defaults to getName, businesses return their own name. */
    getDisplayName(): any { return sub_4028a0(this); }
    /** Stores the CWorld context pointer (+0x08). */
    setWorld(world: any): any { return sub_4028c0(this, world); }
    /** Called after insertion into the world; schedules initial timer events. */
    onAddedToWorld(): any { return sub_414f50(this); }
    /** Called on removal; unregisters from world lists 0..14 and releases references. */
    onRemovedFromWorld(): any { return sub_414f55(this); }
    /** Handles a scheduled world event (commands: execute); nonzero result removes the event. */
    onTimerEvent(eventCode: any): any { return sub_414f40(this, eventCode); }
    /** Forwards a change notification with flags to the world's UI callback. */
    notifyChange(changeFlags: any): any { return sub_414f80(this, changeFlags); }
    /** Sets the int32 flag at +0x0c (set to 1 for local-player-related objects). */
    setAuxFlag(value: any): any { return sub_414fa0(this, value); }
    /** Returns the int32 flag at +0x0c. */
    getAuxFlag(): any { return sub_4028e0(this); }
    /** Serialises object state into a save buffer; returns bytes written. */
    saveToBuffer(buffer: any): any { return sub_414f27(this, buffer); }
    /** Restores object state from a save buffer; returns bytes read. */
    loadFromBuffer(buffer: any): any { return sub_414f33(this, buffer); }
    /** Returns the four-character save-file class tag (e.g. 'BUIL', 'FRPL'). */
    getSaveTag(): any { return sub_414f20(this); }
    /** Reads network/command payload fields from an input stream. */
    readFromStream(stream: any): any { return sub_414fc0(this, stream); }
    /** Writes network/command payload fields to an output stream. */
    writeToStream(stream: any): any { return sub_414fb6(this, stream); }
    /** Returns the object-factory type id used to recreate it from a stream. */
    getFactoryId(): any { return sub_414fc7(this); }
    /** Returns nonzero while the object is alive/active (map objects: HP > 0). */
    isAlive(): any { return sub_404ae0(this); }
    /** Asked before freeing a purged object; nonzero allows deletion. */
    canBeDeleted(): any { return sub_402900(this); }
    vt0(...args: any[]): any { return (this as any).getKind(...args); }   // call sites not yet resolved
    vt4(...args: any[]): any { return (this as any).setObjectId(...args); }   // call sites not yet resolved
    vt8(...args: any[]): any { return (this as any).getObjectId(...args); }   // call sites not yet resolved
    vtc(...args: any[]): any { return (this as any).getPlacementKind(...args); }   // call sites not yet resolved
    vt10(...args: any[]): any { return (this as any).drawInfoPanel(...args); }   // call sites not yet resolved
    vt14(...args: any[]): any { return (this as any).getDescription(...args); }   // call sites not yet resolved
    vt18(...args: any[]): any { return (this as any).getTypeName(...args); }   // call sites not yet resolved
    vt1c(...args: any[]): any { return (this as any).getDisplayName(...args); }   // call sites not yet resolved
    vt20(...args: any[]): any { return (this as any).setWorld(...args); }   // call sites not yet resolved
    vt24(...args: any[]): any { return (this as any).onAddedToWorld(...args); }   // call sites not yet resolved
    vt28(...args: any[]): any { return (this as any).onRemovedFromWorld(...args); }   // call sites not yet resolved
    vt2c(...args: any[]): any { return (this as any).onTimerEvent(...args); }   // call sites not yet resolved
    vt30(...args: any[]): any { return (this as any).notifyChange(...args); }   // call sites not yet resolved
    vt34(...args: any[]): any { return (this as any).setAuxFlag(...args); }   // call sites not yet resolved
    vt38(...args: any[]): any { return (this as any).getAuxFlag(...args); }   // call sites not yet resolved
    vt3c(...args: any[]): any { return (this as any).saveToBuffer(...args); }   // call sites not yet resolved
    vt40(...args: any[]): any { return (this as any).loadFromBuffer(...args); }   // call sites not yet resolved
    vt44(...args: any[]): any { return (this as any).getSaveTag(...args); }   // call sites not yet resolved
    vt48(...args: any[]): any { return (this as any).readFromStream(...args); }   // call sites not yet resolved
    vt4c(...args: any[]): any { return (this as any).writeToStream(...args); }   // call sites not yet resolved
    vt50(...args: any[]): any { return (this as any).getFactoryId(...args); }   // call sites not yet resolved
    vt54(...args: any[]): any { return (this as any).isAlive(...args); }   // call sites not yet resolved
    vt58(...args: any[]): any { return (this as any).canBeDeleted(...args); }   // call sites not yet resolved
}

// vtable 0x48b768
export class CMapObject extends CGameObject {
    drawInfoPanel(surface: any, shiftHeld: any): any { return sub_438b00(this, surface, shiftHeld); }
    onAddedToWorld(): any { return sub_438630(this); }
    onRemovedFromWorld(): any { return sub_438661(this); }
    notifyChange(changeFlags: any): any { return sub_4386f5(this, changeFlags); }
    isAlive(): any { return sub_4387a2(this); }
    /** Periodic scan of nearby cells: reveals/marks seen objects and finds targets. */
    scanSurroundings(): any { return sub_424220(this); }
    /** Returns the Chicago.tile sprite index for the current state. */
    getSpriteId(): any { return sub_438623(this); }
    /** Returns the selection flag (+0x10). */
    isSelected(): any { return sub_402930(this); }
    /** Sets the selection flag, playing the select sound and resetting the marker frame. */
    setSelected(selected: any): any { return sub_4385d5(this, selected); }
    /** Changes the owning player and refreshes relation/notifications. */
    setOwner(owner: any): any { return sub_438690(this, owner); }
    /** Returns the owning player (+0x14). */
    getOwner(): any { return sub_402950(this); }
    /** Tests whether the object at a cell is far enough away (HQ: distance >= 2.1). */
    isDistantFromCell(cellPos: any): any { return sub_402970(this, cellPos); }
    /** Adds a unit to this static object's occupant list. */
    addOccupant(occupant: any): any { return sub_424050(this, occupant); }
    /** Removes a unit from this static object's occupant list. */
    removeOccupant(occupant: any): any { return sub_424060(this, occupant); }
    /** Returns the embedded list of occupants (static objects), else null. */
    getOccupantList(): any { return sub_424070(this); }
    /** Returns the city block containing this object (mobiles ask their host). */
    getParentBlock(): any { return sub_439810(this); }
    /** Returns 1 for static map objects (buildings, lots), 0 otherwise. */
    isStaticObject(): any { return sub_4240a0(this); }
    /** Returns 1 for mobile map objects (units, vehicles), 0 otherwise. */
    isMobileObject(): any { return sub_4029d0(this); }
    /** Reacts to a notification event code sent by another object or player. */
    handleNotification(eventCode: any, sender: any): any { return sub_4029e0(this, eventCode, sender); }
    /** Stores the command currently assigned to or targeting this object. */
    setCurrentCommand(command: any): any { return sub_4029f0(this, command); }
    /** Returns the command currently assigned to or targeting this object. */
    getCurrentCommand(): any { return sub_402a00(this); }
    /** Draws the object on the map view at screen x, y. */
    draw(tileDrawer: any, x: any, y: any, blockSpriteArg: any, animate: any): any { return sub_4240e0(this, tileDrawer, x, y, blockSpriteArg, animate); }
    /** Draws just the current sprite (and first occupant) if visible. */
    drawSprite(tileDrawer: any, x: any, y: any): any { return sub_4240f0(this, tileDrawer, x, y); }
    /** Returns whether the given command button is available. */
    isCommandEnabled(commandId: any): any { return sub_402a10(this, commandId); }
    /** Draws the command panel for a multi-object selection (no portrait). */
    drawGroupPanel(surface: any, shiftHeld: any): any { return sub_402a20(this, surface, shiftHeld); }
    /** Draws and animates the selection marker sprite 0xad2 when selected. */
    drawSelectionMarker(tileDrawer: any, x: any, y: any, unused: any): any { return sub_439820(this, tileDrawer, x, y, unused); }
    /** Returns the screen-space height used for mouse hit-testing. */
    getPickHeight(): any { return sub_402a30(this); }
    /** Executes a command-button request, creating and issuing a command object. */
    issueCommand(commandId: any): any { return sub_402a40(this, commandId); }
    /** Executes a command targeting a map cell. */
    issueCommandAtCell(commandId: any, cellPos: any): any { return sub_402a50(this, commandId, cellPos); }
    /** Maps a keyboard hotkey to a command request; returns 1 if handled. */
    handleHotkey(keyChar: any, unused1: any, unused2: any, unused3: any): any { return sub_402a60(this, keyChar, unused1, unused2, unused3); }
    /** Issues the default right-click order against a target object. */
    issueOrderOnTarget(target: any, modifier: any): any { return sub_402a70(this, target, modifier); }
    /** Returns 1 if the object responds to hotkeys/orders (characters). */
    handlesHotkeys(): any { return sub_402a80(this); }
    /** Plays the selection/acknowledgement sound for an event. */
    playEventSound(eventId: any): any { return sub_438605(this, eventId); }
    /** Returns nonzero when the minimap marker should flash (e.g. under attack). */
    shouldFlashOnMinimap(): any { return sub_402a90(this); }
    /** Records the current world tick as last-seen time (+0x1c). */
    markSeen(): any { return sub_438b50(this); }
    /** True if seen within the last 0x3d ticks or owned by the local player. */
    isVisible(): any { return sub_438b80(this); }
    /** Recomputes the local player's relation to the owner (+0x18). */
    updateRelation(): any { return sub_4386d0(this); }
    /** Returns the cached relation of the local player to the owner (+0x18). */
    getRelation(): any { return sub_402aa0(this); }
    /** Returns the sight radius in cells used for revealing. */
    getVisionRadius(): any { return sub_402ac0(this); }
    /** Adds a signed HP delta clamped to [0, max]; calls onDestroyed at 0. */
    adjustHitPoints(delta: any, source: any): any { return sub_438710(this, delta, source); }
    /** Returns whether current HP is below maximum HP. */
    isDamaged(): any { return sub_438780(this); }
    /** Returns current hit points (+0x20). */
    getHitPoints(): any { return sub_4387c0(this); }
    /** Returns maximum hit points. */
    getMaxHitPoints(): any { return sub_4387d2(this); }
    /** Handles death/destruction when HP reaches zero. */
    onDestroyed(killer: any): any { return sub_4387e0(this, killer); }
    /** Writes the float cell distance to another object; returns the out pointer. */
    getDistanceTo(outDistance: any, other: any): any { return sub_4387f6(this, outDistance, other); }
    /** Performs an attack volley against the target and its area. */
    attack(target: any): any { return sub_438873(this, target); }
    /** Returns how many damage rolls one attack performs. */
    getShotsPerAttack(): any { return sub_402ad0(this); }
    /** Returns the minimum damage dealt to the given target. */
    getMinDamage(target: any): any { return sub_402ae0(this, target); }
    /** Returns the maximum damage dealt to the given target. */
    getMaxDamage(target: any): any { return sub_402af0(this, target); }
    /** Returns hit chance percent at the given distance. */
    getHitChance(distance: any): any { return sub_402b00(this, distance); }
    /** Returns 1 if the target is visible, alive and within attack range. */
    isTargetInRange(target: any): any { return sub_438af7(this, target); }
    /** Returns 1 if recently hit or currently fighting. */
    isUnderAttack(): any { return sub_402b10(this); }
    /** Returns the area-of-effect radius in cells for attacks. */
    getAttackRadius(): any { return sub_402b20(this); }
    /** Returns percent chance a shot lands on a random nearby cell. */
    getScatterChance(): any { return sub_402b30(this); }
    /** Returns the portrait/icon sprite index; defaults to getSpriteId. */
    getPortraitSprite(): any { return sub_402b40(this); }
    vt5c(...args: any[]): any { return (this as any).scanSurroundings(...args); }   // call sites not yet resolved
    vt60(...args: any[]): any { return (this as any).getPosition(...args); }   // call sites not yet resolved
    vt64(...args: any[]): any { return (this as any).getFootprintSize(...args); }   // call sites not yet resolved
    vt68(...args: any[]): any { return (this as any).getSpriteId(...args); }   // call sites not yet resolved
    vt6c(...args: any[]): any { return (this as any).isSelected(...args); }   // call sites not yet resolved
    vt70(...args: any[]): any { return (this as any).setSelected(...args); }   // call sites not yet resolved
    vt74(...args: any[]): any { return (this as any).setOwner(...args); }   // call sites not yet resolved
    vt78(...args: any[]): any { return (this as any).getOwner(...args); }   // call sites not yet resolved
    vt7c(...args: any[]): any { return (this as any).isDistantFromCell(...args); }   // call sites not yet resolved
    vt80(...args: any[]): any { return (this as any).addOccupant(...args); }   // call sites not yet resolved
    vt84(...args: any[]): any { return (this as any).removeOccupant(...args); }   // call sites not yet resolved
    vt88(...args: any[]): any { return (this as any).getOccupantList(...args); }   // call sites not yet resolved
    vt8c(...args: any[]): any { return (this as any).getParentBlock(...args); }   // call sites not yet resolved
    vt90(...args: any[]): any { return (this as any).isStaticObject(...args); }   // call sites not yet resolved
    vt94(...args: any[]): any { return (this as any).isMobileObject(...args); }   // call sites not yet resolved
    vt98(...args: any[]): any { return (this as any).handleNotification(...args); }   // call sites not yet resolved
    vt9c(...args: any[]): any { return (this as any).setCurrentCommand(...args); }   // call sites not yet resolved
    vta0(...args: any[]): any { return (this as any).getCurrentCommand(...args); }   // call sites not yet resolved
    vta4(...args: any[]): any { return (this as any).draw(...args); }   // call sites not yet resolved
    vtb8(...args: any[]): any { return (this as any).getPickHeight(...args); }   // call sites not yet resolved
    vtbc(...args: any[]): any { return (this as any).issueCommand(...args); }   // call sites not yet resolved
    vtc0(...args: any[]): any { return (this as any).issueCommandAtCell(...args); }   // call sites not yet resolved
    vtc8(...args: any[]): any { return (this as any).issueOrderOnTarget(...args); }   // call sites not yet resolved
    vtcc(...args: any[]): any { return (this as any).handlesHotkeys(...args); }   // call sites not yet resolved
    vtd0(...args: any[]): any { return (this as any).playEventSound(...args); }   // call sites not yet resolved
    vtd4(...args: any[]): any { return (this as any).shouldFlashOnMinimap(...args); }   // call sites not yet resolved
    vtd8(...args: any[]): any { return (this as any).markSeen(...args); }   // call sites not yet resolved
    vtdc(...args: any[]): any { return (this as any).isVisible(...args); }   // call sites not yet resolved
    vte0(...args: any[]): any { return (this as any).updateRelation(...args); }   // call sites not yet resolved
    vte4(...args: any[]): any { return (this as any).getRelation(...args); }   // call sites not yet resolved
    vte8(...args: any[]): any { return (this as any).getVisionRadius(...args); }   // call sites not yet resolved
    vtec(...args: any[]): any { return (this as any).adjustHitPoints(...args); }   // call sites not yet resolved
    vtf4(...args: any[]): any { return (this as any).getHitPoints(...args); }   // call sites not yet resolved
    vtf8(...args: any[]): any { return (this as any).getMaxHitPoints(...args); }   // call sites not yet resolved
    vt100(...args: any[]): any { return (this as any).getDistanceTo(...args); }   // call sites not yet resolved
    vt108(...args: any[]): any { return (this as any).getShotsPerAttack(...args); }   // call sites not yet resolved
    vt11c(...args: any[]): any { return (this as any).isUnderAttack(...args); }   // call sites not yet resolved
}

// vtable 0x475920
export class CStaticObject extends CMapObject {
    getPlacementKind(): any { return sub_402870(this); }
    scanSurroundings(): any { return sub_4393c6(this); }
    getPosition(): any { return sub_402910(this); }
    addOccupant(occupant: any): any { return sub_4392f0(this, occupant); }
    removeOccupant(occupant: any): any { return sub_439350(this, occupant); }
    getOccupantList(): any { return sub_402980(this); }
    getParentBlock(): any { return sub_4029a0(this); }
    isStaticObject(): any { return sub_4029c0(this); }
    draw(tileDrawer: any, x: any, y: any, blockSpriteArg: any, animate: any): any { return sub_438c20(this, tileDrawer, x, y, blockSpriteArg, animate); }
    drawSprite(tileDrawer: any, x: any, y: any): any { return sub_438bb1(this, tileDrawer, x, y); }
    drawSelectionMarker(tileDrawer: any, x: any, y: any, unused: any): any { return sub_439380(this, tileDrawer, x, y, unused); }
    /** Removes occupant from the child list and re-inserts it at the back (mode 8). */
    moveOccupantToBack(occupant: any): any { return sub_439320(this, occupant); }
    /** Returns the first object in the child/occupant list, or 0. */
    getFirstOccupant(): any { return sub_402b60(this); }
    /** Counts occupants in the child list whose isAlive slot (vt54) is true. */
    countLiveOccupants(): any { return sub_439550(this); }
    /** Constant per-class code: 0 default, 4 residential, 2 hotel/HQ; no known callers. */
    getStructureClass(): any { return sub_402c80(this); }
    /** Stores the containing city block pointer (+0x40). */
    setParentBlock(block: any): any { return sub_402b90(this, block); }
    /** Stub returning 0; never overridden or called. */
    unusedQuery140(): any { return sub_402bb0(this); }
    /** Stub returning 0; never overridden or called. */
    unusedQuery144(): any { return sub_402bc0(this); }
    /** Empty stub taking one argument; never overridden or called. */
    unusedNotify148(value: any): any { return sub_402bd0(this, value); }
    /** Empty stub taking one argument; never overridden or called. */
    unusedNotify14c(value: any): any { return sub_402be0(this, value); }
    /** Stub returning 0; never overridden or called. */
    unusedQuery150(): any { return sub_402bf0(this); }
    /** Income of a business-table entry, scaled by condition, district and owner bonuses (0 default). */
    computeIncomeForType(businessType: any): any { return sub_439370(this, businessType); }
    /** Structure kind: 0 generic, 1 road, 2 residential, 3 hotel/HQ, 4 business, 5 police. */
    getStructureKind(): any { return sub_402c00(this); }
    /** Whether a mobile may be placed/enter this cell (roads: no blocking live occupant). */
    canBeEnteredBy(mobile: any): any { return sub_402c10(this, mobile); }
    /** Repair cost unit: business price / max HP * 0.5 (0 for others). */
    getRepairCost(): any { return sub_402c20(this); }
    /** One capture attempt by a unit; returns 1 when done (captured or not capturable). */
    attemptCapture(attacker: any, attemptCount: any): any { return sub_402c30(this, attacker, attemptCount); }
    /** Whether the cell does not block line of sight (1 default, 0 for buildings). */
    isSeeThrough(): any { return sub_402c90(this); }
    /** District class of the containing block (block table +8); statics forward to parent. */
    getDistrictClass(): any { return sub_4395a0(this); }
    vt130(...args: any[]): any { return (this as any).getFirstOccupant(...args); }   // call sites not yet resolved
    vt134(...args: any[]): any { return (this as any).countLiveOccupants(...args); }   // call sites not yet resolved
    vt154(...args: any[]): any { return (this as any).computeIncomeForType(...args); }   // call sites not yet resolved
    vt158(...args: any[]): any { return (this as any).getStructureKind(...args); }   // call sites not yet resolved
    vt15c(...args: any[]): any { return (this as any).canBeEnteredBy(...args); }   // call sites not yet resolved
    vt16c(...args: any[]): any { return (this as any).getDistrictClass(...args); }   // call sites not yet resolved
}

// vtable 0x475790
export class CResidentialBuilding extends CStaticObject {
    getKind(): any { return sub_4025e0(this); }
    drawInfoPanel(surface: any, shiftHeld: any): any { return sub_402680(this, surface, shiftHeld); }
    getDescription(): any { return sub_402640(this); }
    getTypeName(): any { return sub_402880(this); }
    onAddedToWorld(): any { return sub_402430(this); }
    onTimerEvent(eventCode: any): any { return sub_402490(this, eventCode); }
    saveToBuffer(buffer: any): any { return sub_4026d0(this, buffer); }
    loadFromBuffer(buffer: any): any { return sub_402707(this, buffer); }
    getSaveTag(): any { return sub_4026c1(this); }
    getFootprintSize(): any { return sub_402673(this); }
    getSpriteId(): any { return sub_4025f0(this); }
    getStructureClass(): any { return sub_402b80(this); }
    isSeeThrough(): any { return sub_402c40(this); }
    /** Finds the cheapest eligible business in world list 0 and transfers resident spending. */
    spendAtCheapestBusiness(): any { return sub_4024f4(this); }
    /** Returns inhabitants * 50 (resident spending); arguments are ignored. */
    getResidentSpending(income: any, unused: any): any { return sub_4025b8(this, income, unused); }
    /** Whether residents may spend at the given business (always 1). */
    canShopAt(business: any): any { return sub_4025d0(this, business); }
    /** Returns the number of inhabitants (+0x44). */
    getInhabitants(): any { return sub_402c50(this); }
    vt170(...args: any[]): any { return (this as any).spendAtCheapestBusiness(...args); }   // call sites not yet resolved
    vt17c(...args: any[]): any { return (this as any).getInhabitants(...args); }   // call sites not yet resolved
}

// vtable 0x475910
export class CObList {
    /** Move cursor by CList op (3 current, 4 first, 5 next); return wrapped pointer or 0 */
    seek(op: any, unused: any): any { return sub_4169b0(this, op, unused); }
    /** Wrap pointer in a new list element and insert it with the given mode */
    insert(mode: any, item: any): any { return sub_4169e4(this, mode, item); }
    /** Remove every element equal to item; return removed count */
    removeAll(item: any): any { return sub_416a20(this, item); }
    /** Unlink the cursor element and delete its wrapper */
    removeCurrent(): any { return sub_416a62(this); }
    vt0(...args: any[]): any { return (this as any).seek(...args); }   // call sites not yet resolved
    vt4(...args: any[]): any { return (this as any).insert(...args); }   // call sites not yet resolved
    vt8(...args: any[]): any { return (this as any).removeAll(...args); }   // call sites not yet resolved
    vtc(...args: any[]): any { return (this as any).removeCurrent(...args); }   // call sites not yet resolved
}

// vtable 0x475f30
export class CFactoryObject extends CGameObject {
    getKind(): any { return sub_404aa0(this); }
    /** Checks the issuing player and referenced units still exist and are alive. */
    validateCommand(): any { return sub_4055f0(this); }
    /** Hook run when the world issues the command, before sending/executing it. */
    onBeforeIssue(): any { return sub_4055e7(this); }
    /** 1 if executed at once when issued (controls), 0 if scheduled to next hour. */
    executesImmediately(): any { return sub_4055e0(this); }
    /** Hook run after the command is issued (e.g. map-setup control issues sub-chunks). */
    onAfterIssue(): any { return sub_405600(this); }
    vt5c(...args: any[]): any { return (this as any).validateCommand(...args); }   // call sites not yet resolved
    vt60(...args: any[]): any { return (this as any).onBeforeIssue(...args); }   // call sites not yet resolved
    vt64(...args: any[]): any { return (this as any).executesImmediately(...args); }   // call sites not yet resolved
    vt68(...args: any[]): any { return (this as any).onAfterIssue(...args); }   // call sites not yet resolved
}

// vtable 0x475ec4
export class CControl extends CFactoryObject {
    getTypeName(): any { return sub_404ad0(this); }
    executesImmediately(): any { return sub_403440(this); }
}

// vtable 0x476064
export class CControl_Id32 extends CControl {
    onTimerEvent(eventCode: any): any { return sub_404067(this, eventCode); }
    readFromStream(stream: any): any { return sub_403fa0(this, stream); }
    writeToStream(stream: any): any { return sub_404004(this, stream); }
    getFactoryId(): any { return sub_404bf0(this); }
}

// vtable 0x476218
export class CControl_Id04 extends CControl {
    onTimerEvent(eventCode: any): any { return sub_404687(this, eventCode); }
    readFromStream(stream: any): any { return sub_4046d1(this, stream); }
    writeToStream(stream: any): any { return sub_4046a5(this, stream); }
    getFactoryId(): any { return sub_404680(this); }
}

// vtable 0x476284
export class CControl_Id05 extends CControl {
    onTimerEvent(eventCode: any): any { return sub_404760(this, eventCode); }
    readFromStream(stream: any): any { return sub_4047a3(this, stream); }
    writeToStream(stream: any): any { return sub_404788(this, stream); }
    getFactoryId(): any { return sub_404756(this); }
}

// vtable 0x4764a0
export class CGameInput {
    /** Returns the world pointer (+0x4). */
    getWorld(): any { return sub_404cf0(this); }
    /** Ends a read pass (file: consume newline, save position, close). */
    endRead(): any { return sub_404ce7(this); }
    /** Starts a read pass (packet: receive into buffer; file: open and seek); 1 if data. */
    beginRead(): any { return sub_404ce0(this); }
    /** Reads a length-prefixed (or line) string into the destination buffer. */
    readString(dest: any): any { return sub_404cd0(this, dest); }
    /** Parses the next integer token and stores it as int16. */
    readInt16(out: any): any { return sub_404cb7(this, out); }
    /** Parses the next long integer token and stores it as int32. */
    readInt32(out: any): any { return sub_404cc0(this, out); }
    /** Parses the next integer token and stores it as int8. */
    readInt8(out: any): any { return sub_404cc7(this, out); }
    /** Sets maximum string width used by readString (text input). */
    setMaxStringLength(maxLength: any): any { return sub_404cd7(this, maxLength); }
    /** Logs the packet length and data for debugging. */
    dumpDebug(): any { return sub_405220(this); }
    vt0(...args: any[]): any { return (this as any).getWorld(...args); }   // call sites not yet resolved
    vt4(...args: any[]): any { return (this as any).endRead(...args); }   // call sites not yet resolved
    vt8(...args: any[]): any { return (this as any).beginRead(...args); }   // call sites not yet resolved
    vtc(...args: any[]): any { return (this as any).readString(...args); }   // call sites not yet resolved
    vt10(...args: any[]): any { return (this as any).readInt16(...args); }   // call sites not yet resolved
    vt14(...args: any[]): any { return (this as any).readInt32(...args); }   // call sites not yet resolved
    vt18(...args: any[]): any { return (this as any).readInt8(...args); }   // call sites not yet resolved
    vt1c(...args: any[]): any { return (this as any).setMaxStringLength(...args); }   // call sites not yet resolved
    vt20(...args: any[]): any { return (this as any).dumpDebug(...args); }   // call sites not yet resolved
}

// vtable 0x476514
export class CGameInput_Packet extends CGameInput {
    endRead(): any { return sub_404fd3(this); }
    beginRead(): any { return sub_404f58(this); }
    readString(dest: any): any { return sub_405101(this, dest); }
    readInt16(out: any): any { return sub_405061(this, out); }
    readInt32(out: any): any { return sub_4050b2(this, out); }
    readInt8(out: any): any { return sub_405012(this, out); }
    dumpDebug(): any { return sub_4051a7(this); }
}

// vtable 0x47654c
export class CGameOutput {
    /** Resets the output buffer write cursor for a new message. */
    beginWrite(): any { return sub_4052b0(this); }
    /** Writes a length-prefixed string at the cursor. */
    writeString(text: any): any { return sub_405290(this, text); }
    /** Writes an int8 value as a decimal text token. */
    writeInt8(value: any): any { return sub_405275(this, value); }
    /** Writes an int16 value as a decimal text token. */
    writeInt16(value: any): any { return sub_405280(this, value); }
    /** Writes an int32 value as a decimal text token. */
    writeInt32(value: any): any { return sub_405287(this, value); }
    /** Terminates the message, wraps it in a packet and sends it. */
    endWrite(): any { return sub_405270(this); }
    vt0(...args: any[]): any { return (this as any).beginWrite(...args); }   // call sites not yet resolved
    vt4(...args: any[]): any { return (this as any).writeString(...args); }   // call sites not yet resolved
    vt8(...args: any[]): any { return (this as any).writeInt8(...args); }   // call sites not yet resolved
    vtc(...args: any[]): any { return (this as any).writeInt16(...args); }   // call sites not yet resolved
    vt10(...args: any[]): any { return (this as any).writeInt32(...args); }   // call sites not yet resolved
    vt14(...args: any[]): any { return (this as any).endWrite(...args); }   // call sites not yet resolved
}

// vtable 0x476564
export class CGameOutput_Text extends CGameOutput {
    beginWrite(): any { return sub_4055c6(this); }
    writeString(text: any): any { return sub_4054e0(this, text); }
    writeInt8(value: any): any { return sub_405400(this, value); }
    writeInt16(value: any): any { return sub_405450(this, value); }
    writeInt32(value: any): any { return sub_405498(this, value); }
    endWrite(): any { return sub_405536(this); }
}

// vtable 0x476648
export class CTextWidgetBase {
    /** Draws the widget (text box with caret, or scroll bar). */
    draw(): any { return sub_4072a0(this); }
    /** Handles a keyboard key (edit/caret movement); returns 1 after an extended key. */
    handleKey(keyCode: any, keyFlags: any): any { return sub_4072b0(this, keyCode, keyFlags); }
    vt0(...args: any[]): any { return (this as any).draw(...args); }   // call sites not yet resolved
    vt4(...args: any[]): any { return (this as any).handleKey(...args); }   // call sites not yet resolved
}

// vtable 0x476650
export class CTextWidget extends CTextWidgetBase {
    draw(): any { return sub_406133(this); }
    handleKey(keyCode: any, keyFlags: any): any { return sub_406470(this, keyCode, keyFlags); }
}

// vtable 0x476658
export class CTextWidget2 extends CTextWidgetBase {
    draw(): any { return sub_406a95(this); }
}

// vtable 0x477644
export class CHotelHQ extends CStaticObject {
    getKind(): any { return sub_4166b0(this); }
    drawInfoPanel(surface: any, shiftHeld: any): any { return sub_4152f0(this, surface, shiftHeld); }
    getDescription(): any { return sub_4166c0(this); }
    getTypeName(): any { return sub_4152b8(this); }
    onAddedToWorld(): any { return sub_4150d2(this); }
    onTimerEvent(eventCode: any): any { return sub_415160(this, eventCode); }
    getFootprintSize(): any { return sub_4166e0(this); }
    getSpriteId(): any { return sub_415258(this); }
    setSelected(selected: any): any { return sub_416660(this, selected); }
    setOwner(owner: any): any { return sub_4151c5(this, owner); }
    isDistantFromCell(cellPos: any): any { return sub_415ed7(this, cellPos); }
    handleNotification(eventCode: any, sender: any): any { return sub_415ff0(this, eventCode, sender); }
    setCurrentCommand(command: any): any { return sub_4166f0(this, command); }
    getCurrentCommand(): any { return sub_416710(this); }
    draw(tileDrawer: any, x: any, y: any, blockSpriteArg: any, animate: any): any { return sub_415e07(this, tileDrawer, x, y, blockSpriteArg, animate); }
    drawSprite(tileDrawer: any, x: any, y: any): any { return sub_415de0(this, tileDrawer, x, y); }
    getPickHeight(): any { return sub_415fd0(this); }
    issueCommand(commandId: any): any { return sub_415d24(this, commandId); }
    updateRelation(): any { return sub_416730(this); }
    getVisionRadius(): any { return sub_415150(this); }
    getMaxHitPoints(): any { return sub_416750(this); }
    onDestroyed(killer: any): any { return sub_415f20(this, killer); }
    getStructureClass(): any { return sub_416760(this); }
    getStructureKind(): any { return sub_416770(this); }
    isSeeThrough(): any { return sub_416780(this); }
}

// vtable 0x477800
export class CRefItem {
    /** Scalar deleting destructor; frees memory when flags bit 0 set */
    destroy(flags: any): any { return sub_417730(this, flags); }
    /** Return the key used for ordered list insertion (always 0) */
    getSortKey(): any { return sub_417590(this); }
    vt0(...args: any[]): any { return (this as any).destroy(...args); }   // call sites not yet resolved
    vt4(...args: any[]): any { return (this as any).getSortKey(...args); }   // call sites not yet resolved
}

// vtable 0x477808
export class CScheduler {
    /** Advance day/hour/minute to the next non-empty bucket, freeing finished days */
    advanceToNextEvent(): any { return sub_416c16(this); }
    /** Wrapper calling advanceToNextEvent; used at world init and reset */
    seekFirstEvent(): any { return sub_416ef8(this); }
    /** Return the first event record of the current bucket */
    getCurrentEvent(): any { return sub_416b30(this); }
    /** Count queued events from the cursor to the end of the cursor hour */
    countPendingEventsInHour(): any { return sub_416b60(this); }
    /** Step the counting cursor one hour forward, wrapping day/page; reset minute */
    advanceCursorHour(): any { return sub_416be4(this); }
    /** Delete the current bucket's first event, then advance to the next event */
    removeCurrentEvent(): any { return sub_416d62(this); }
    /** Remove all events of target from every bucket, then advance to next event */
    removeEventsFor(target: any): any { return sub_416da0(this, target); }
    /** Queue an event (target, code) at the given minute time, creating day storage */
    scheduleEvent(target: any, code: any, time: any): any { return sub_416e35(this, target, code, time); }
    vt0(...args: any[]): any { return (this as any).advanceToNextEvent(...args); }   // call sites not yet resolved
    vt4(...args: any[]): any { return (this as any).seekFirstEvent(...args); }   // call sites not yet resolved
    vt8(...args: any[]): any { return (this as any).getCurrentEvent(...args); }   // call sites not yet resolved
    vtc(...args: any[]): any { return (this as any).countPendingEventsInHour(...args); }   // call sites not yet resolved
    vt10(...args: any[]): any { return (this as any).advanceCursorHour(...args); }   // call sites not yet resolved
    vt14(...args: any[]): any { return (this as any).removeCurrentEvent(...args); }   // call sites not yet resolved
    vt18(...args: any[]): any { return (this as any).removeEventsFor(...args); }   // call sites not yet resolved
    vt1c(...args: any[]): any { return (this as any).scheduleEvent(...args); }   // call sites not yet resolved
}

// vtable 0x477828
export class CObList_Sched {
    /** Move cursor by CList op; write event time (or 0) to out param */
    seekEventTime(outTime: any, op: any, unused: any): any { return sub_416860(this, outTime, op, unused); }
    /** Move cursor by CList op; return the event's code or 0 */
    seekEventCode(op: any, unused: any): any { return sub_4168a0(this, op, unused); }
    /** Move cursor by CList op; return the event's target object or 0 */
    seek(op: any, unused: any): any { return sub_416825(this, op, unused); }
    /** Move cursor by CList op; return the raw event record */
    seekRecord(op: any, unused: any): any { return sub_4168d4(this, op, unused); }
    /** Append a new scheduled event record (target, code, time) to this bucket */
    addEvent(target: any, code: any, time: any): any { return sub_4168f0(this, target, code, time); }
    /** Remove every event whose target is item; return removed count */
    removeAll(item: any): any { return sub_416940(this, item); }
    /** Unlink the cursor event and delete its record */
    removeCurrent(): any { return sub_416984(this); }
    vt4(...args: any[]): any { return (this as any).seekEventCode(...args); }   // call sites not yet resolved
    vt8(...args: any[]): any { return (this as any).seek(...args); }   // call sites not yet resolved
    vtc(...args: any[]): any { return (this as any).seekRecord(...args); }   // call sites not yet resolved
    vt10(...args: any[]): any { return (this as any).addEvent(...args); }   // call sites not yet resolved
    vt14(...args: any[]): any { return (this as any).removeAll(...args); }   // call sites not yet resolved
    vt18(...args: any[]): any { return (this as any).removeCurrent(...args); }   // call sites not yet resolved
}

// vtable 0x477844
export class CScheduler10 extends CScheduler {
    advanceToNextEvent(): any { return sub_4170b2(this); }
    seekFirstEvent(): any { return sub_4173a6(this); }
    getCurrentEvent(): any { return sub_416fc8(this); }
    countPendingEventsInHour(): any { return sub_416ff3(this); }
    advanceCursorHour(): any { return sub_417080(this); }
    removeCurrentEvent(): any { return sub_417202(this); }
    removeEventsFor(target: any): any { return sub_417242(this, target); }
    scheduleEvent(target: any, code: any, time: any): any { return sub_4172d7(this, target, code, time); }
}

// vtable 0x477864
export class CObList_Sched10 {
    /** Move cursor by CList op; write event time (or 0) to out param */
    seekEventTime(outTime: any, op: any, unused: any): any { return sub_4173f0(this, outTime, op, unused); }
    /** Move cursor by CList op; return the event's code or 0 */
    seekEventCode(op: any, unused: any): any { return sub_417430(this, op, unused); }
    /** Move cursor by CList op; return the event's target object or 0 */
    seek(op: any, unused: any): any { return sub_4173b8(this, op, unused); }
    /** Move cursor by CList op; return the raw event record */
    seekRecord(op: any, unused: any): any { return sub_417464(this, op, unused); }
    /** Append a new scheduled event record (target, code, time) to this bucket */
    addEvent(target: any, code: any, time: any): any { return sub_417480(this, target, code, time); }
    /** Remove every event whose target is item; return removed count */
    removeAll(item: any): any { return sub_4174c0(this, item); }
    /** Unlink the cursor event and delete its record */
    removeCurrent(): any { return sub_417504(this); }
    vt4(...args: any[]): any { return (this as any).seekEventCode(...args); }   // call sites not yet resolved
    vt8(...args: any[]): any { return (this as any).seek(...args); }   // call sites not yet resolved
    vtc(...args: any[]): any { return (this as any).seekRecord(...args); }   // call sites not yet resolved
    vt10(...args: any[]): any { return (this as any).addEvent(...args); }   // call sites not yet resolved
    vt14(...args: any[]): any { return (this as any).removeAll(...args); }   // call sites not yet resolved
    vt18(...args: any[]): any { return (this as any).removeCurrent(...args); }   // call sites not yet resolved
}

// vtable 0x4809c0
export class CMobileObject extends CMapObject {
    getPlacementKind(): any { return sub_423fd0(this); }
    onAddedToWorld(): any { return sub_4395c0(this); }
    onTimerEvent(eventCode: any): any { return sub_439620(this, eventCode); }
    getPosition(): any { return sub_424230(this); }
    isDistantFromCell(cellPos: any): any { return sub_424040(this, cellPos); }
    getParentBlock(): any { return sub_424080(this); }
    isMobileObject(): any { return sub_4240b0(this); }
    drawSelectionMarker(tileDrawer: any, x: any, y: any, unused: any): any { return sub_439710(this, tileDrawer, x, y, unused); }
    shouldFlashOnMinimap(): any { return sub_424100(this); }
    /** Returns the map object the mobile currently stands in or rides in (+0x28). */
    getHostObject(): any { return sub_424120(this); }
    /** Sets the map object the mobile stands in or rides in (+0x28). */
    setHostObject(host: any): any { return sub_424140(this, host); }
    /** Stores the packed {x,y} map cell position (+0x2c). */
    setCellPosition(packedPos: any): any { return sub_424250(this, packedPos); }
    /** Setter for the unknown dword field +0x30; no known callers. */
    setAuxValue30(value: any): any { return sub_424180(this, value); }
    /** Getter for the unknown dword field +0x30; no known callers. */
    getAuxValue30(): any { return sub_4241a0(this); }
    /** Moves one cell in direction 0..3, re-attaching to the new host; sets step timer. */
    stepInDirection(direction: any, unused: any): any { return sub_439690(this, direction, unused); }
    /** Classifies a cell for movement: 1 target reachable, 2 road, 0 blocked (base returns 2). */
    classifyMoveTarget(cell: any, checkEnterable: any): any { return sub_4241c0(this, cell, checkEnterable); }
    /** Draws the mobile's sprite at screen x,y with its movement offset. */
    drawMobile(tileSet: any, x: any, y: any, animate: any): any { return sub_4397b4(this, tileSet, x, y, animate); }
    /** Returns the movement step countdown (+0x34). */
    getStepCountdown(): any { return sub_4241d0(this); }
    /** Per-tick update: decrements step countdown and advances the animation frame. */
    advanceAnimation(tileSet: any, force: any): any { return sub_439764(this, tileSet, force); }
    /** Writes the pixel offset of the in-progress step into outDx/outDy. */
    getDrawOffset(outDx: any, outDy: any, flag: any): any { return sub_4241f0(this, outDx, outDy, flag); }
    /** Animation class of the current state (e.g. 1 walking, 3 dying); base returns 0. */
    getAnimationKind(): any { return sub_424210(this); }
    vt12c(...args: any[]): any { return (this as any).getHostObject(...args); }   // call sites not yet resolved
    vt130(...args: any[]): any { return (this as any).setHostObject(...args); }   // call sites not yet resolved
    vt134(...args: any[]): any { return (this as any).setCellPosition(...args); }   // call sites not yet resolved
    vt154(...args: any[]): any { return (this as any).getDrawOffset(...args); }   // call sites not yet resolved
    vt158(...args: any[]): any { return (this as any).getAnimationKind(...args); }   // call sites not yet resolved
}

// vtable 0x480858
export class CCop extends CMobileObject {
    getKind(): any { return sub_423fc0(this); }
    drawInfoPanel(surface: any, shiftHeld: any): any { return sub_423e20(this, surface, shiftHeld); }
    getTypeName(): any { return sub_423fe0(this); }
    onAddedToWorld(): any { return sub_423af1(this); }
    onRemovedFromWorld(): any { return sub_423c50(this); }
    scanSurroundings(): any { return sub_423c70(this); }
    getPosition(): any { return sub_424000(this); }
    getFootprintSize(): any { return sub_424020(this); }
    getSpriteId(): any { return sub_424030(this); }
    setCurrentCommand(command: any): any { return sub_423b40(this, command); }
    getCurrentCommand(): any { return sub_4240c0(this); }
    getMaxHitPoints(): any { return sub_423ea0(this); }
    onDestroyed(killer: any): any { return sub_423e61(this, killer); }
    getShotsPerAttack(): any { return sub_423e74(this); }
    getHitChance(distance: any): any { return sub_423e90(this, distance); }
    setCellPosition(packedPos: any): any { return sub_424160(this, packedPos); }
    /** Plays police sound 0x1a and triggers the building's raid handler (vt1b0). */
    raidBuilding(building: any): any { return sub_423b04(this, building); }
    /** Plays police sound 0x1b and calls the target's arrest slot (vt1a0). */
    arrestTarget(target: any): any { return sub_423b22(this, target); }
    /** Constant stub returning 5. */
    getCopTypeCode(): any { return sub_423e80(this); }
    vt15c(...args: any[]): any { return (this as any).raidBuilding(...args); }   // call sites not yet resolved
}

// vtable 0x483830
export class CCommand extends CFactoryObject {
    readFromStream(stream: any): any { return sub_426c60(this, stream); }
    writeToStream(stream: any): any { return sub_426b50(this, stream); }
    validateCommand(): any { return sub_426da4(this); }
    executesImmediately(): any { return sub_424280(this); }
    /** Sets list counts and allocates actor-id, target-id (int16) and param (int32) buffers. */
    allocArgLists(actorCount: any, targetCount: any, paramCount: any): any { return sub_426ea0(this, actorCount, targetCount, paramCount); }
    /** Frees the actor-id, target-id and param heap buffers (pointers left dangling). */
    freeArgLists(): any { return sub_426b11(this); }
    /** Deleting destructor: runs command dtor, frees memory when flags bit 0 set. */
    destroyCommand(flags: any): any { return sub_429780(this, flags); }
    /** Looks up the issuing player object in the world by stored player id. */
    getIssuingPlayer(): any { return sub_426f10(this); }
    /** Removes the command from world table/scheduler, then finishes it. */
    cancelCommand(): any { return sub_426f24(this); }
    /** Writes elapsed fraction (now-start)/(end-start) to out float; base writes -1.0. */
    getProgress(outProgress: any): any { return sub_4242d0(this, outProgress); }
    /** Stores the issuing player's id (word at +0x10). */
    setIssuingPlayerId(playerId: any): any { return sub_4242f0(this, playerId); }
    /** Completes the command: queues it on world delete list, clears actor's current command. */
    finishCommand(): any { return sub_426f40(this); }
    vt70(...args: any[]): any { return (this as any).freeArgLists(...args); }   // call sites not yet resolved
    vt74(...args: any[]): any { return (this as any).destroyCommand(...args); }   // call sites not yet resolved
    vt78(...args: any[]): any { return (this as any).getIssuingPlayer(...args); }   // call sites not yet resolved
    vt7c(...args: any[]): any { return (this as any).cancelCommand(...args); }   // call sites not yet resolved
    vt80(...args: any[]): any { return (this as any).getProgress(...args); }   // call sites not yet resolved
    vt84(...args: any[]): any { return (this as any).setIssuingPlayerId(...args); }   // call sites not yet resolved
    vt88(...args: any[]): any { return (this as any).finishCommand(...args); }   // call sites not yet resolved
}

// vtable 0x483948
export class CCommand_Id21 extends CCommand {
    onTimerEvent(eventCode: any): any { return sub_427050(this, eventCode); }
    getFactoryId(): any { return sub_4297f0(this); }
    destroyCommand(flags: any): any { return sub_429800(this, flags); }
    getProgress(outProgress: any): any { return sub_427450(this, outProgress); }
}

// vtable 0x485320
export class CCharacter extends CMobileObject {
    getKind(): any { return sub_42f9f0(this); }
    drawInfoPanel(surface: any, shiftHeld: any): any { return sub_42d2c1(this, surface, shiftHeld); }
    getTypeName(): any { return sub_42fa00(this); }
    onAddedToWorld(): any { return sub_42a477(this); }
    onRemovedFromWorld(): any { return sub_42a8c0(this); }
    onTimerEvent(eventCode: any): any { return sub_42a535(this, eventCode); }
    canBeDeleted(): any { return sub_42ece0(this); }
    scanSurroundings(): any { return sub_42aa86(this); }
    getFootprintSize(): any { return sub_42fa20(this); }
    getSpriteId(): any { return sub_42d8d0(this); }
    handleNotification(eventCode: any, sender: any): any { return sub_42c503(this, eventCode, sender); }
    setCurrentCommand(command: any): any { return sub_42a890(this, command); }
    getCurrentCommand(): any { return sub_42fa30(this); }
    isCommandEnabled(commandId: any): any { return sub_42d890(this, commandId); }
    drawGroupPanel(surface: any, shiftHeld: any): any { return sub_42d5e8(this, surface, shiftHeld); }
    getPickHeight(): any { return sub_42e600(this); }
    issueCommand(commandId: any): any { return sub_42c0c0(this, commandId); }
    issueCommandAtCell(commandId: any, cellPos: any): any { return sub_42c1f6(this, commandId, cellPos); }
    handleHotkey(keyChar: any, unused1: any, unused2: any, unused3: any): any { return sub_42c6c6(this, keyChar, unused1, unused2, unused3); }
    issueOrderOnTarget(target: any, modifier: any): any { return sub_42c760(this, target, modifier); }
    handlesHotkeys(): any { return sub_42fa50(this); }
    playEventSound(eventId: any): any { return sub_42cef8(this, eventId); }
    getVisionRadius(): any { return sub_42e385(this); }
    adjustHitPoints(delta: any, source: any): any { return sub_42bc00(this, delta, source); }
    getMaxHitPoints(): any { return sub_42ca90(this); }
    onDestroyed(killer: any): any { return sub_42b8a3(this, killer); }
    attack(target: any): any { return sub_42bd15(this, target); }
    getShotsPerAttack(): any { return sub_42c868(this); }
    getMinDamage(target: any): any { return sub_42c890(this, target); }
    getMaxDamage(target: any): any { return sub_42c960(this, target); }
    getHitChance(distance: any): any { return sub_42ca30(this, distance); }
    isTargetInRange(target: any): any { return sub_42b750(this, target); }
    isUnderAttack(): any { return sub_42e454(this); }
    getAttackRadius(): any { return sub_42cab0(this); }
    getScatterChance(): any { return sub_42cad0(this); }
    getPortraitSprite(): any { return sub_42eb70(this); }
    stepInDirection(direction: any, unused: any): any { return sub_42a9d0(this, direction, unused); }
    classifyMoveTarget(cell: any, checkEnterable: any): any { return sub_42d250(this, cell, checkEnterable); }
    drawMobile(tileSet: any, x: any, y: any, animate: any): any { return sub_42e8d0(this, tileSet, x, y, animate); }
    advanceAnimation(tileSet: any, force: any): any { return sub_42e660(this, tileSet, force); }
    getDrawOffset(outDx: any, outDy: any, flag: any): any { return sub_42e511(this, outDx, outDy, flag); }
    getAnimationKind(): any { return sub_42e610(this); }
    /** If idle in a cell shared with idle units, step to a free adjacent cell. */
    moveOffCrowdedCell(): any { return sub_42b500(this); }
    /** Returns 1 unless another live idle unit (no current command) stands in the cell. */
    isCellFreeOfIdleUnits(cell: any): any { return sub_42b490(this, cell); }
    /** If target in range, schedules a CCommand_Id23 attack (mode 3) order on it. */
    issueAttackOrder(target: any): any { return sub_42a8e1(this, target); }
    /** Returns 1 if another object in the cell is in combat (vt11c). */
    isCombatInCell(cell: any): any { return sub_42b6f0(this, cell); }
    /** Returns word +0xac, incremented every four game weeks by the timer handler. */
    getMonthsServed(): any { return sub_42fa60(this); }
    /** Returns the unit's salary (+0xa0). */
    getSalary(): any { return sub_42fa80(this); }
    /** Sets the unit's salary (+0xa0). */
    setSalary(salary: any): any { return sub_42faa0(this, salary); }
    /** Copies up to 100 chars into the display-name buffer (+0x3c). */
    setUnitName(name: any): any { return sub_42f9c0(this, name); }
    /** Returns current HP (+0x20, unsigned) multiplied by six. */
    getHealthScore(): any { return sub_42a460(this); }
    /** Forwards (this, a, b) to the owning player's slot +0x80 if owned. */
    notifyOwner(eventId: any, eventArg: any): any { return sub_42b880(this, eventId, eventArg); }
    /** Empty stub; ignores its argument. */
    handleUnusedEvent(arg: any): any { return sub_42a884(this, arg); }
    /** Removes this unit from the world object table and scheduler. */
    removeFromWorld(): any { return sub_42c0a0(this); }
    /** Returns the unit type index (+0xb0) into the unit stats table. */
    getUnitType(): any { return sub_42fac0(this); }
    /** 1 if the cell holds a hostile-owned building (class 3/4) or enemy car. */
    isEnemyAt(pos: any): any { return sub_42c172(this, pos); }
    /** Sets the behaviour/order mode (+0xc0) used by the vision/target scan. */
    setOrderMode(mode: any): any { return sub_42fae0(this, mode); }
    /** Returns per-type movement step delay (word 0x484048 + type*0x34). */
    getStepDuration(): any { return sub_42aa68(this); }
    /** 1 unless disguised (killer: unless fired recently); observer is unused. */
    isVisibleTo(observer: any): any { return sub_42b3c0(this, observer); }
    /** Zeroes HP, notifies current command, posts event 8, removes unit from world. */
    arrest(): any { return sub_42e4c1(this); }
    /** Sets the order/attack target object (+0xb8). */
    setOrderTarget(target: any): any { return sub_42fb00(this, target); }
    /** Sets current hit points (word +0x20). */
    setCurrentHp(hp: any): any { return sub_42fb20(this, hp); }
    /** Returns the larger of the two per-type vision radii (0x48405a/0x48405c). */
    getMaxVisionRadius(): any { return sub_42e420(this); }
    /** Returns default order mode: 3 for unit type 3, else 1. */
    getDefaultOrderMode(): any { return sub_42a438(this); }
    /** Ticks between shots: 1 if fire rate >= 1, else 1/fireRate. */
    getFireInterval(): any { return sub_42bbb0(this); }
    /** Returns per-type game-time delay between shots (word 0x48405e). */
    getReloadTime(): any { return sub_42bcf7(this); }
    /** Per-type flag (word 0x484060); gates attacking while riding in a car. */
    canFireFromCar(): any { return sub_42e4f3(this); }
    /** Returns 1 if the given command id may be executed by this unit now. */
    canExecuteCommand(commandId: any): any { return sub_42caf0(this, commandId); }
    /** Returns 1 if the command panel shows the button for this command id. */
    hasCommandButton(commandId: any): any { return sub_42cce5(this, commandId); }
    /** Returns the action/animation state (+0xbc): walk dirs, fire dirs, dying. */
    getActionState(): any { return sub_42fb40(this); }
    /** Returns money the unit is carrying (+0xa4). */
    getCarriedMoney(): any { return sub_42fb60(this); }
    /** Adds amount to the carried money (+0xa4). */
    addCarriedMoney(amount: any): any { return sub_42fb80(this, amount); }
    /** Resets carried money (+0xa4) to zero. */
    clearCarriedMoney(): any { return sub_42fba0(this); }
    /** 1 if disguised within the last 60 hours and not fired in last 30. */
    isDisguised(): any { return sub_42ec08(this); }
    /** 1 while now < exposure time (+0xd8) + 61, i.e. location revealed. */
    isExposed(): any { return sub_42ec88(this); }
    /** Sets the exposure timestamp (+0xd8); 2000000 marks a permanent informant. */
    setExposedTime(time: any): any { return sub_42ecc2(this, time); }
    /** Returns 1 if the exposure time is the 2000000 informant sentinel. */
    isInformant(): any { return sub_42ced7(this); }
    /** Clears the alive/valid flag (+0xf0) so the unit gets removed. */
    markForRemoval(): any { return sub_42fbc0(this); }
    /** Sets word +0xf8 (scenario flag; nonzero makes AI skip ordering this unit). */
    setAiControlDisabled(flag: any): any { return sub_42fbe0(this, flag); }
    /** Returns word +0xf8; AI gives no orders to units with it set. */
    isAiControlDisabled(): any { return sub_42fc00(this); }
    vt15c(...args: any[]): any { return (this as any).moveOffCrowdedCell(...args); }   // call sites not yet resolved
    vt16c(...args: any[]): any { return (this as any).getMonthsServed(...args); }   // call sites not yet resolved
    vt170(...args: any[]): any { return (this as any).getSalary(...args); }   // call sites not yet resolved
    vt174(...args: any[]): any { return (this as any).setSalary(...args); }   // call sites not yet resolved
    vt17c(...args: any[]): any { return (this as any).getHealthScore(...args); }   // call sites not yet resolved
    vt184(...args: any[]): any { return (this as any).handleUnusedEvent(...args); }   // call sites not yet resolved
    vt188(...args: any[]): any { return (this as any).removeFromWorld(...args); }   // call sites not yet resolved
    vt18c(...args: any[]): any { return (this as any).getUnitType(...args); }   // call sites not yet resolved
    vt19c(...args: any[]): any { return (this as any).isVisibleTo(...args); }   // call sites not yet resolved
    vt1a0(...args: any[]): any { return (this as any).arrest(...args); }   // call sites not yet resolved
    vt1b0(...args: any[]): any { return (this as any).getDefaultOrderMode(...args); }   // call sites not yet resolved
    vt1b8(...args: any[]): any { return (this as any).getReloadTime(...args); }   // call sites not yet resolved
    vt1c8(...args: any[]): any { return (this as any).getActionState(...args); }   // call sites not yet resolved
    vt1cc(...args: any[]): any { return (this as any).getCarriedMoney(...args); }   // call sites not yet resolved
}

// vtable 0x480bac
export class CCommandEx extends CCommand {
    onTimerEvent(eventCode: any): any { return sub_4279e7(this, eventCode); }
    destroyCommand(flags: any): any { return sub_424330(this, flags); }
    cancelCommand(): any { return sub_428470(this); }
    finishCommand(): any { return sub_428490(this); }
    /** Returns the destination/target object pointer (+0x2c). */
    getTargetObject(): any { return sub_424310(this); }
    vt8c(...args: any[]): any { return (this as any).getTargetObject(...args); }   // call sites not yet resolved
}

// vtable 0x483a60
export class CCommand_Id23 extends CCommandEx {
    onTimerEvent(eventCode: any): any { return sub_428500(this, eventCode); }
    getFactoryId(): any { return sub_4298e0(this); }
    onBeforeIssue(): any { return sub_428711(this); }
    destroyCommand(flags: any): any { return sub_4298f0(this, flags); }
    finishCommand(): any { return sub_4286f0(this); }
    /** Returns the action mode (+0x5c) copied from the param list at execute. */
    getActionMode(): any { return sub_429930(this); }
    vt90(...args: any[]): any { return (this as any).getActionMode(...args); }   // call sites not yet resolved
}

// vtable 0x485514
export class CCommand_Id38 extends CCommand_Id23 {
    getFactoryId(): any { return sub_42fc90(this); }
    destroyCommand(flags: any): any { return sub_42fca0(this, flags); }
    finishCommand(): any { return sub_42ed10(this); }
}

// vtable 0x47635c
export class CControl_Id07 extends CControl {
    onTimerEvent(eventCode: any): any { return sub_404930(this, eventCode); }
    readFromStream(stream: any): any { return sub_404980(this, stream); }
    writeToStream(stream: any): any { return sub_404950(this, stream); }
    getFactoryId(): any { return sub_404927(this); }
}

// vtable 0x485964
export class CControl_Id19 extends CControl_Id07 {
    onTimerEvent(eventCode: any): any { return sub_404a17(this, eventCode); }
    getFactoryId(): any { return sub_404a10(this); }
}

// vtable 0x488858
export class CPlayer extends CGameObject {
    getKind(): any { return sub_432b50(this); }
    onAddedToWorld(): any { return sub_430980(this); }
    onRemovedFromWorld(): any { return sub_430a40(this); }
    onTimerEvent(eventCode: any): any { return sub_430a58(this, eventCode); }
    isAlive(): any { return sub_432b60(this); }
    /** Recompute income, salaries, net cash flow, per-category income, market share and multipliers. */
    recomputeEconomy(): any { return sub_430c30(this); }
    /** Return the player's cash (+0x10). */
    getCash(): any { return sub_432b80(this); }
    /** Return net income computed by the last economy recompute (+0x14). */
    getNetIncome(): any { return sub_430bd7(this); }
    /** Add income to cash after diverting bribe shares into per-body bribe totals and favour points. */
    addIncome(amount: any): any { return sub_430790(this, amount); }
    /** Deduct money from cash; triggers bankruptcy elimination when unaffordable; returns amount spent. */
    spendMoney(amount: any): any { return sub_430860(this, amount); }
    /** True if cash minus amount stays at or above -200000. */
    canAfford(amount: any): any { return sub_430951(this, amount); }
    /** Return pointer to the player's name string. */
    getName(): any { return sub_432ba0(this); }
    /** Copy up to 100 chars into the player's name. */
    setName(name: any): any { return sub_432bc0(this, name); }
    /** Always returns 1. */
    isPlayer(): any { return sub_432bf0(this); }
    /** Owner hook from a unit; local player refreshes target's relation cache for codes 1/2. */
    onUnitNotify(unit: any, code: any, target: any): any { return sub_430bd0(this, unit, code, target); }
    /** Return 1 plus number of owned buildings of business kind 4 (HQ-capable). */
    countBases(): any { return sub_431df3(this); }
    /** Return the player's setup index (AI returns index + 1). */
    getPlayerNumber(): any { return sub_432c00(this); }
    /** Return the player's HQ building, using and refreshing the cached HQ id. */
    findHeadquarters(): any { return sub_431e63(this); }
    /** Cache the given building's id as the player's HQ. */
    setHeadquarters(building: any): any { return sub_431fb4(this, building); }
    /** Store the episode-file player id (+0x12c) used to look players up. */
    setEpisodeId(id: any): any { return sub_432c20(this, id); }
    /** Return the episode-file player id (+0x12c). */
    getEpisodeId(): any { return sub_432c40(this); }
    /** Set flag (+0x1d2) that enables the bribery allocation panel; cleared when episode gives no HQ. */
    setBribePanelEnabled(enabled: any): any { return sub_432c60(this, enabled); }
    /** Return flag (+0x1d2) deciding whether the bribery allocation panel is drawn. */
    isBribePanelEnabled(): any { return sub_432c80(this); }
    /** Write the player's market share for a business category to out; return out. */
    getMarketShare(out: any, category: any): any { return sub_432ca0(this, out, category); }
    /** Return the player's income for a business category. */
    getCategoryIncome(category: any): any { return sub_432cc0(this, category); }
    /** Write the income multiplier for a business category to out; return out. */
    getCategoryMultiplier(out: any, category: any): any { return sub_432ce0(this, out, category); }
    /** Piecewise-linear lookups: heat from gross income and relief from police bribes total. */
    getHeatFactors(incomeHeatOut: any, policeReliefOut: any): any { return sub_430fc6(this, incomeHeatOut, policeReliefOut); }
    /** Set the percentage of income allocated to bribing a body (army/FBI/senate/police). */
    setBribeShare(body: any, percent: any): any { return sub_432d00(this, body, percent); }
    /** True if bribe total and favour points for the action's body meet table 0x488268. */
    hasFavoursFor(actionId: any): any { return sub_4310a0(this, actionId); }
    /** If requirements met, subtract the action's favour-point cost and return 1; else 0. */
    spendFavoursFor(actionId: any): any { return sub_4310f6(this, actionId); }
    /** Write the favour points accumulated with a body to out; return out. */
    getFavourPoints(out: any, body: any): any { return sub_432d20(this, out, body); }
    /** Set the favour points accumulated with a body. */
    setFavourPoints(body: any, points: any): any { return sub_432d40(this, body, points); }
    /** Set the cumulative money bribed to a body. */
    setBribeTotal(body: any, amount: any): any { return sub_432d60(this, body, amount); }
    /** True if the player's favours allow opening this business type at its wealth level. */
    canOpenBusiness(businessType: any): any { return sub_431244(this, businessType); }
    /** Return the favour-point constant required for a business type and level. */
    getBusinessPolicePoints(businessType: any): any { return sub_4313c6(this, businessType); }
    /** Fire periodic favour-unlocked effects (intel reports, conversions) whose intervals have elapsed. */
    runTimedSkillEffects(): any { return sub_431542(this); }
    /** True if the player owns any unit that is not a Cadillac (type 7). */
    hasGangsters(): any { return sub_4308f0(this); }
    /** Store the relation value toward another player in the 16-entry table. */
    setRelation(otherPlayer: any, relation: any): any { return sub_431142(this, otherPlayer, relation); }
    /** Return relation toward another player: 3 for none, 0 for self, stored or 1. */
    getRelation(otherPlayer: any): any { return sub_4311c3(this, otherPlayer); }
    /** Return the MessSend dialog drop-zone index (0..3) assigned to this player. */
    getMessageGroup(): any { return sub_432d80(this); }
    /** Set the MessSend dialog drop-zone index (0..3) for this player. */
    setMessageGroup(group: any): any { return sub_432da0(this, group); }
    /** Populate HQ recruit buttons with affordable unit types and price labels. */
    fillRecruitMenu(menu: any, reserved: any): any { return sub_431fd3(this, menu, reserved); }
    /** Write HQ's current recruit command progress to out, or -1 if none; return out. */
    getRecruitProgress(out: any): any { return sub_432384(this, out); }
    /** Post a recruit command on the HQ for the unit type of recruit-menu slot 0..8. */
    orderRecruit(slot: any): any { return sub_4323f0(this, slot); }
    /** Write fraction (0..1) of the FBI raid period elapsed to out; return out. */
    getFbiRaidProgress(out: any): any { return sub_432691(this, out); }
    /** True while the blackmail rumour (income x0.7) is within its duration. */
    isRumourActive(): any { return sub_4325c7(this); }
    /** True while the mayor's investigation (income x0.85) is within its duration. */
    isInvestigationActive(): any { return sub_432608(this); }
    /** True while the FBI raid period (1800 ticks) has not expired. */
    isFbiRaidActive(): any { return sub_432650(this); }
    /** Announce blackmail rumour about this player and timestamp its start. */
    startBlackmailRumour(): any { return sub_432723(this); }
    /** Announce mayor's investigation of this player and timestamp its start. */
    startInvestigation(): any { return sub_432793(this); }
    /** Announce player was a snitch; each owned gangster defects with 30% chance. */
    exposeAsSnitch(): any { return sub_432800(this); }
    /** Announce player's death; gangsters defect 50%, businesses lost 25% each. */
    announceDeath(): any { return sub_4328e7(this); }
    /** Timestamp the start of an FBI raid on this player. */
    startFbiRaid(): any { return sub_432a35(this); }
    /** Reduce cumulative bribe totals by 25% for every body except the senate. */
    cutBribeTotals(): any { return sub_432a61(this); }
    vt5c(...args: any[]): any { return (this as any).recomputeEconomy(...args); }   // call sites not yet resolved
    vt60(...args: any[]): any { return (this as any).getCash(...args); }   // call sites not yet resolved
    vt64(...args: any[]): any { return (this as any).getNetIncome(...args); }   // call sites not yet resolved
    vt68(...args: any[]): any { return (this as any).addIncome(...args); }   // call sites not yet resolved
    vt6c(...args: any[]): any { return (this as any).spendMoney(...args); }   // call sites not yet resolved
    vt70(...args: any[]): any { return (this as any).canAfford(...args); }   // call sites not yet resolved
    vt74(...args: any[]): any { return (this as any).getName(...args); }   // call sites not yet resolved
    vt78(...args: any[]): any { return (this as any).setName(...args); }   // call sites not yet resolved
    vt7c(...args: any[]): any { return (this as any).isPlayer(...args); }   // call sites not yet resolved
    vt80(...args: any[]): any { return (this as any).onUnitNotify(...args); }   // call sites not yet resolved
    vt84(...args: any[]): any { return (this as any).countBases(...args); }   // call sites not yet resolved
    vt88(...args: any[]): any { return (this as any).getPlayerNumber(...args); }   // call sites not yet resolved
    vt8c(...args: any[]): any { return (this as any).findHeadquarters(...args); }   // call sites not yet resolved
    vt90(...args: any[]): any { return (this as any).setHeadquarters(...args); }   // call sites not yet resolved
    vt98(...args: any[]): any { return (this as any).getEpisodeId(...args); }   // call sites not yet resolved
    vt9c(...args: any[]): any { return (this as any).setBribePanelEnabled(...args); }   // call sites not yet resolved
    vta0(...args: any[]): any { return (this as any).isBribePanelEnabled(...args); }   // call sites not yet resolved
    vta4(...args: any[]): any { return (this as any).getMarketShare(...args); }   // call sites not yet resolved
    vtb8(...args: any[]): any { return (this as any).hasFavoursFor(...args); }   // call sites not yet resolved
    vtbc(...args: any[]): any { return (this as any).spendFavoursFor(...args); }   // call sites not yet resolved
    vtc0(...args: any[]): any { return (this as any).getFavourPoints(...args); }   // call sites not yet resolved
    vtc8(...args: any[]): any { return (this as any).setBribeTotal(...args); }   // call sites not yet resolved
    vtcc(...args: any[]): any { return (this as any).canOpenBusiness(...args); }   // call sites not yet resolved
    vtd0(...args: any[]): any { return (this as any).getBusinessPolicePoints(...args); }   // call sites not yet resolved
    vtd4(...args: any[]): any { return (this as any).runTimedSkillEffects(...args); }   // call sites not yet resolved
    vtd8(...args: any[]): any { return (this as any).hasGangsters(...args); }   // call sites not yet resolved
    vtdc(...args: any[]): any { return (this as any).setRelation(...args); }   // call sites not yet resolved
    vte0(...args: any[]): any { return (this as any).getRelation(...args); }   // call sites not yet resolved
    vte4(...args: any[]): any { return (this as any).getMessageGroup(...args); }   // call sites not yet resolved
    vte8(...args: any[]): any { return (this as any).setMessageGroup(...args); }   // call sites not yet resolved
    vtec(...args: any[]): any { return (this as any).fillRecruitMenu(...args); }   // call sites not yet resolved
    vtf4(...args: any[]): any { return (this as any).orderRecruit(...args); }   // call sites not yet resolved
    vtf8(...args: any[]): any { return (this as any).getFbiRaidProgress(...args); }   // call sites not yet resolved
    vt100(...args: any[]): any { return (this as any).isInvestigationActive(...args); }   // call sites not yet resolved
    vt108(...args: any[]): any { return (this as any).startBlackmailRumour(...args); }   // call sites not yet resolved
    vt11c(...args: any[]): any { return (this as any).cutBribeTotals(...args); }   // call sites not yet resolved
}

// vtable 0x491358
export class CRefItem_491358 extends CRefItem {
    destroy(flags: any): any { return sub_463520(this, flags); }
}

// vtable 0x491370
export class CNetMsgBase {
    /** Episode end condition: returns 1 when this goal/condition is satisfied in the world. */
    isEpisodeEndMet(world: any): any { return sub_4635c4(this, world); }
    /** Given the local player, nonzero selects SUCCESSTEXT, zero selects FAILURETEXT. */
    isVictoryFor(player: any): any { return sub_4635d0(this, player); }
    /** Unused condition query; every implementation returns 0. */
    getConditionFlag(): any { return sub_4635e0(this); }
    vt0(...args: any[]): any { return (this as any).isEpisodeEndMet(...args); }   // call sites not yet resolved
    vt4(...args: any[]): any { return (this as any).isVictoryFor(...args); }   // call sites not yet resolved
    vt8(...args: any[]): any { return (this as any).getConditionFlag(...args); }   // call sites not yet resolved
}

// vtable 0x491388
export class CNetMsg_491388 extends CNetMsgBase {
    isEpisodeEndMet(..._args: any[]): any { return sub_463684(); }   // not ported (dead code)
    isVictoryFor(..._args: any[]): any { return sub_463740(); }   // not ported (dead code)
}

// vtable 0x491394
export class CNetMsg_491394 extends CNetMsgBase {
    isEpisodeEndMet(world: any): any { return sub_463774(this, world); }
    isVictoryFor(player: any): any { return sub_4637e0(this, player); }
}

// vtable 0x491400
export class CNetMsg_491400 extends CNetMsgBase {
    isEpisodeEndMet(world: any): any { return sub_463f00(this, world); }
    isVictoryFor(player: any): any { return sub_463f62(this, player); }
}

// vtable 0x491418
export class CNetMsg_491418 extends CNetMsgBase {
    isEpisodeEndMet(world: any): any { return sub_464051(this, world); }
    isVictoryFor(player: any): any { return sub_4640d0(this, player); }
}

// vtable 0x491424
export class CNetMsg_491424 extends CNetMsgBase {
    isEpisodeEndMet(world: any): any { return sub_464106(this, world); }
    isVictoryFor(player: any): any { return sub_464140(this, player); }
}

// vtable 0x491440
export class CRefItem_491440 extends CRefItem {
    destroy(flags: any): any { return sub_464370(this, flags); }
}

// vtable 0x491780
export class CCUDPGameServerComm {
    /** Deleting destructor; frees memory when flags bit 0 set. */
    destroy(flags: any): any { return sub_466400(this, flags); }
    /** Returns max-player word +0x1a6 read under the mutex, 2 if lock fails. */
    getMaxPlayers(): any { return sub_465f84(this); }
    /** Returns average server round-trip time; player id ignored. */
    getPlayerPing(playerId: any): any { return sub_465fd8(this, playerId); }
    /** WSAStartup, create and bind the UDP socket; returns 0 or an error code. */
    openSocket(): any { return sub_4654b3(this); }
    /** Returns 1 if the mutex handle exists (comm initialised). */
    isOpen(): any { return sub_465657(this); }
    /** Resolve server address, queue hello packet, start the network thread. */
    start(hostName: any, port: any): any { return sub_465670(this, hostName, port); }
    /** Network thread loop: keep-alives, receive, dispatch, send and resend packets. */
    runThreadLoop(): any { return sub_465b81(this); }
    /** Pop next queued game ("5 ") packet as a new CPacket; returns 1 if taken. */
    receiveGamePacket(outPacket: any): any { return sub_4657d0(this, outPacket); }
    /** Pop next queued control/message packet as a new CPacket; returns 1 if taken. */
    receiveMessagePacket(outPacket: any): any { return sub_465897(this, outPacket); }
    /** Clear run flag and wait up to 5 s for the network thread. */
    stop(): any { return sub_465e00(this); }
    /** Wrap packet in a sequenced CPacketAck and queue it for sending. */
    sendPacket(packet: any): any { return sub_465e43(this, packet); }
    /** Store resend timeout for retry index (0..2). */
    setRetryTimeout(index: any, ms: any): any { return sub_465ed7(this, index, ms); }
    /** Return resend timeout for retry index, clamped to entry 2. */
    getRetryTimeout(index: any): any { return sub_465f00(this, index); }
    /** Set keep-alive interval field +0x140 (default 1500 ms). */
    setKeepAliveInterval(ms: any): any { return sub_465f33(this, ms); }
    /** Store max-player word +0x1a6 under the mutex. */
    setMaxPlayers(count: any): any { return sub_465fb0(this, count); }
    /** Set in-flight packet window +0x150 (default 2). */
    setSendWindow(count: any): any { return sub_465f50(this, count); }
    /** Return in-flight packet window +0x150. */
    getSendWindow(): any { return sub_465f70(this); }
    /** Empty stub; argument ignored. */
    setServerOption(value: any): any { return sub_466430(this, value); }
    /** Returns 1 under the mutex when queued "5 " game packet count is nonzero. */
    hasQueuedGamePackets(): any { return sub_466306(this); }
    /** Stub that always returns 1. */
    isServerConnected(): any { return sub_466440(this); }
    /** Store ping timestamp into the 10-entry ring and advance index. */
    recordPingSent(timestamp: any): any { return sub_466368(this, timestamp); }
    /** Match echoed ping timestamp, store round-trip time sample. */
    recordPingReply(timestamp: any): any { return sub_466395(this, timestamp); }
    /** Average of the 10 round-trip time samples. */
    getAverageRoundTrip(): any { return sub_466334(this); }
    vt0(...args: any[]): any { return (this as any).destroy(...args); }   // call sites not yet resolved
    vt4(...args: any[]): any { return (this as any).getMaxPlayers(...args); }   // call sites not yet resolved
    vt8(...args: any[]): any { return (this as any).getPlayerPing(...args); }   // call sites not yet resolved
    vtc(...args: any[]): any { return (this as any).openSocket(...args); }   // call sites not yet resolved
    vt10(...args: any[]): any { return (this as any).isOpen(...args); }   // call sites not yet resolved
    vt14(...args: any[]): any { return (this as any).start(...args); }   // call sites not yet resolved
    vt18(...args: any[]): any { return (this as any).runThreadLoop(...args); }   // call sites not yet resolved
    vt1c(...args: any[]): any { return (this as any).receiveGamePacket(...args); }   // call sites not yet resolved
    vt20(...args: any[]): any { return (this as any).receiveMessagePacket(...args); }   // call sites not yet resolved
    vt24(...args: any[]): any { return (this as any).stop(...args); }   // call sites not yet resolved
    vt28(...args: any[]): any { return (this as any).sendPacket(...args); }   // call sites not yet resolved
    vt2c(...args: any[]): any { return (this as any).setRetryTimeout(...args); }   // call sites not yet resolved
    vt30(...args: any[]): any { return (this as any).getRetryTimeout(...args); }   // call sites not yet resolved
    vt34(...args: any[]): any { return (this as any).setKeepAliveInterval(...args); }   // call sites not yet resolved
    vt38(...args: any[]): any { return (this as any).setMaxPlayers(...args); }   // call sites not yet resolved
    vt3c(...args: any[]): any { return (this as any).setSendWindow(...args); }   // call sites not yet resolved
    vt40(...args: any[]): any { return (this as any).getSendWindow(...args); }   // call sites not yet resolved
    vt44(...args: any[]): any { return (this as any).setServerOption(...args); }   // call sites not yet resolved
    vt48(...args: any[]): any { return (this as any).hasQueuedGamePackets(...args); }   // call sites not yet resolved
    vt4c(...args: any[]): any { return (this as any).isServerConnected(...args); }   // call sites not yet resolved
    vt50(...args: any[]): any { return (this as any).recordPingSent(...args); }   // call sites not yet resolved
    vt54(...args: any[]): any { return (this as any).recordPingReply(...args); }   // call sites not yet resolved
    vt58(...args: any[]): any { return (this as any).getAverageRoundTrip(...args); }   // call sites not yet resolved
}

// vtable 0x475a90
export class CResidentialBuilding2 extends CResidentialBuilding {
    drawInfoPanel(surface: any, shiftHeld: any): any { return sub_402795(this, surface, shiftHeld); }
    onAddedToWorld(): any { return sub_402740(this); }
    onTimerEvent(eventCode: any): any { return sub_402776(this, eventCode); }
    issueCommand(commandId: any): any { return sub_4027d6(this, commandId); }
    computeIncomeForType(businessType: any): any { return sub_402782(this, businessType); }
    getStructureKind(): any { return sub_402d70(this); }
}

// vtable 0x475c48
export class CFootprintObject extends CStaticObject {
    getKind(..._args: any[]): any { return sub_403340(); }   // not ported (dead code)
    getPlacementKind(..._args: any[]): any { return sub_403350(); }   // not ported (dead code)
    onAddedToWorld(..._args: any[]): any { return sub_402ef3(); }   // not ported (dead code)
    onTimerEvent(..._args: any[]): any { return sub_402f61(); }   // not ported (dead code)
    getFootprintSize(..._args: any[]): any { return sub_403360(); }   // not ported (dead code)
    getSpriteId(..._args: any[]): any { return sub_403370(); }   // not ported (dead code)
    setOwner(..._args: any[]): any { return sub_403380(); }   // not ported (dead code)
    recomputeResourceStock(..._args: any[]): any { return sub_403067(); }   // not ported (dead code)
    takeResourceFromNearby(..._args: any[]): any { return sub_403290(); }   // not ported (dead code)
    addLinkedObject(..._args: any[]): any { return sub_4033a0(); }   // not ported (dead code)
    removeLinkedObject(..._args: any[]): any { return sub_4033d0(); }   // not ported (dead code)
    getFirstLinkedObject(..._args: any[]): any { return sub_4033f0(); }   // not ported (dead code)
    takeResource(..._args: any[]): any { return sub_403130(); }   // not ported (dead code)
    consumeResource(..._args: any[]): any { return sub_4030f0(); }   // not ported (dead code)
    getFootprintRect(..._args: any[]): any { return sub_403410(); }   // not ported (dead code)
    vt170(...args: any[]): any { return (this as any).recomputeResourceStock(...args); }   // call sites not yet resolved
    vt174(...args: any[]): any { return (this as any).takeResourceFromNearby(...args); }   // call sites not yet resolved
    vt17c(...args: any[]): any { return (this as any).removeLinkedObject(...args); }   // call sites not yet resolved
    vt180(...args: any[]): any { return (this as any).getFirstLinkedObject(...args); }   // call sites not yet resolved
    vt184(...args: any[]): any { return (this as any).takeResource(...args); }   // call sites not yet resolved
    vt188(...args: any[]): any { return (this as any).consumeResource(...args); }   // call sites not yet resolved
    vt18c(...args: any[]): any { return (this as any).getFootprintRect(...args); }   // call sites not yet resolved
}

// vtable 0x475e3c
export class CControl_Id01 extends CControl {
    onTimerEvent(eventCode: any): any { return sub_403457(this, eventCode); }
    readFromStream(stream: any): any { return sub_403c80(this, stream); }
    writeToStream(stream: any): any { return sub_403c20(this, stream); }
    getFactoryId(): any { return sub_403450(this); }
    onAfterIssue(): any { return sub_403480(this); }
    /** Allocates the map grid, places start points and creates all city blocks. */
    buildCity(): any { return sub_403690(this); }
    /** Parses the map text file (XDIM/YDIM, blocks, start points); returns 1 on success. */
    loadMapFile(fileName: any): any { return sub_4037b6(this, fileName); }
    /** Appends 6-byte block records to the block array and advances the cursor. */
    appendBlockRecords(records: any, count: any): any { return sub_403607(this, records, count); }
    /** Appends start points; when all received, builds city and queues itself for deletion. */
    appendStartPoints(points: any, count: any): any { return sub_403640(this, points, count); }
    /** Returns the map YDIM (+0x10). */
    getMapHeight(): any { return sub_404af0(this); }
    /** Returns the map XDIM (+0x12). */
    getMapWidth(): any { return sub_404b10(this); }
    /** Returns the number of start points (+0x1a). */
    getStartPointCount(): any { return sub_404b30(this); }
    vt6c(...args: any[]): any { return (this as any).buildCity(...args); }   // call sites not yet resolved
    vt70(...args: any[]): any { return (this as any).loadMapFile(...args); }   // call sites not yet resolved
    vt74(...args: any[]): any { return (this as any).appendBlockRecords(...args); }   // call sites not yet resolved
    vt7c(...args: any[]): any { return (this as any).getMapHeight(...args); }   // call sites not yet resolved
    vt80(...args: any[]): any { return (this as any).getMapWidth(...args); }   // call sites not yet resolved
    vt84(...args: any[]): any { return (this as any).getStartPointCount(...args); }   // call sites not yet resolved
}

// vtable 0x475ff8
export class CControl_Id31 extends CControl {
    onTimerEvent(eventCode: any): any { return sub_403f00(this, eventCode); }
    readFromStream(stream: any): any { return sub_403e10(this, stream); }
    writeToStream(stream: any): any { return sub_403e86(this, stream); }
    getFactoryId(): any { return sub_404be0(this); }
}

// vtable 0x4760d0
export class CControl_Id02 extends CControl {
    onTimerEvent(eventCode: any): any { return sub_404098(this, eventCode); }
    readFromStream(stream: any): any { return sub_4042f5(this, stream); }
    writeToStream(stream: any): any { return sub_4042c6(this, stream); }
    getFactoryId(): any { return sub_404091(this); }
}

// vtable 0x47613c
export class CControl_Id02Ex extends CControl_Id02 {
    onTimerEvent(eventCode: any): any { return sub_4043d0(this, eventCode); }
    /** Returns the episode-file player id (+0x7e) assigned to the created player. */
    getEpisodePlayerId(): any { return sub_404c60(this); }
    vt6c(...args: any[]): any { return (this as any).getEpisodePlayerId(...args); }   // call sites not yet resolved
}

// vtable 0x4761ac
export class CControl_Id03 extends CControl {
    onTimerEvent(eventCode: any): any { return sub_404630(this, eventCode); }
    readFromStream(stream: any): any { return sub_404657(this, stream); }
    writeToStream(stream: any): any { return sub_404650(this, stream); }
    getFactoryId(): any { return sub_404622(this); }
}

// vtable 0x4762f0
export class CControl_Id06 extends CControl {
    onTimerEvent(eventCode: any): any { return sub_404810(this, eventCode); }
    readFromStream(stream: any): any { return sub_404860(this, stream); }
    writeToStream(stream: any): any { return sub_404830(this, stream); }
    getFactoryId(): any { return sub_404808(this); }
}

// vtable 0x4763c8
export class CControl_Id50 extends CControl {
    onTimerEvent(eventCode: any): any { return sub_404a60(this, eventCode); }
    readFromStream(stream: any): any { return sub_404a77(this, stream); }
    writeToStream(stream: any): any { return sub_404a70(this, stream); }
    getFactoryId(): any { return sub_404a56(this); }
}

// vtable 0x4764c4
export class CGameInput_File extends CGameInput {
    endRead(..._args: any[]): any { return sub_404da7(); }   // not ported (dead code)
    beginRead(..._args: any[]): any { return sub_404d01(); }   // not ported (dead code)
    readInt16(..._args: any[]): any { return sub_404e23(); }   // not ported (dead code)
    readInt32(..._args: any[]): any { return sub_404e53(); }   // not ported (dead code)
    readInt8(..._args: any[]): any { return sub_404df5(); }   // not ported (dead code)
    setFileName(..._args: any[]): any { return sub_404e81(); }   // not ported (dead code)
    vt24(...args: any[]): any { return (this as any).setFileName(...args); }   // call sites not yet resolved
}

// vtable 0x4764ec
export class CGameInput_Text extends CGameInput_File {
    readString(..._args: any[]): any { return sub_404ef3(); }   // not ported (dead code)
    setMaxStringLength(..._args: any[]): any { return sub_404f40(); }   // not ported (dead code)
}

// vtable 0x4768d8
export class CDib {
    /** Return the DIB width */
    getWidth(): any { return sub_4084b0(this); }
    /** Return the DIB height */
    getHeight(): any { return sub_4084d0(this); }
    /** Return the palette colour (COLORREF) of the pixel at x,y */
    getPixelColor(x: any, y: any): any { return sub_4081b1(this, x, y); }
    /** Fill rect with {0, 0, width, height} */
    getBounds(rect: any): any { return sub_408358(this, rect); }
    /** Allocate an 8-bit DIB with grey palette and vertical gradient fill */
    createBlank(width: any, height: any): any { return sub_408240(this, width, height); }
    /** Load an 8-bit uncompressed .bmp file; return 1 on success */
    loadBmp(fileName: any): any { return sub_407ed0(this, fileName); }
    /** StretchDIBits the whole image onto a device context */
    stretchToDc(hdc: any, destX: any, destY: any, destWidth: any, destHeight: any): any { return sub_408382(this, hdc, destX, destY, destWidth, destHeight); }
    /** Copy a pixel rectangle into another DIB, optionally skipping a transparent key */
    copyRectTo(dest: any, destX: any, destY: any, widthBytes: any, rows: any, srcX: any, srcY: any, colorKey: any): any { return sub_4083d0(this, dest, destX, destY, widthBytes, rows, srcX, srcY, colorKey); }
    vt0(...args: any[]): any { return (this as any).getWidth(...args); }   // call sites not yet resolved
    vt4(...args: any[]): any { return (this as any).getHeight(...args); }   // call sites not yet resolved
    vt8(...args: any[]): any { return (this as any).getPixelColor(...args); }   // call sites not yet resolved
    vtc(...args: any[]): any { return (this as any).getBounds(...args); }   // call sites not yet resolved
    vt10(...args: any[]): any { return (this as any).createBlank(...args); }   // call sites not yet resolved
    vt14(...args: any[]): any { return (this as any).loadBmp(...args); }   // call sites not yet resolved
}

// vtable 0x478f70
export class CListNode extends CRefItem {
    destroy(flags: any): any { return sub_41f7c0(this, flags); }
}

// vtable 0x4777e4
export class CListNode_4777e4 extends CListNode {
    destroy(..._args: any[]): any { return sub_417560(); }   // not ported (dead code)
    getExtra(..._args: any[]): any { return sub_4175a0(); }   // not ported (dead code)
    vt8(...args: any[]): any { return (this as any).getExtra(...args); }   // call sites not yet resolved
}

// vtable 0x4777f8
export class CRefItem_4777f8 extends CRefItem {
    destroy(flags: any): any { return sub_4176e0(this, flags); }
}

// vtable 0x4777f0
export class CRefItem_4777f0 extends CRefItem_4777f8 {
    destroy(flags: any): any { return sub_417680(this, flags); }
}

// vtable 0x47ca98
export class CObList_Block {
    /** Move cursor by CList op (3 current, 4 first, 5 next); return item or 0 */
    seek(op: any, unused: any): any { return sub_41f8b0(this, op, unused); }
    /** Insert item into the embedded list with the given mode */
    insert(mode: any, item: any): any { return sub_41f8d0(this, mode, item); }
    /** Unlink and delete the list node at the cursor */
    removeCurrent(): any { return sub_41f8f0(this); }
    /** Return 1 if any element's 16-bit object id equals objectId, else 0 */
    containsObjectId(objectId: any): any { return sub_41f906(this, objectId); }
    vt0(...args: any[]): any { return (this as any).seek(...args); }   // call sites not yet resolved
    vt4(...args: any[]): any { return (this as any).insert(...args); }   // call sites not yet resolved
    vt8(...args: any[]): any { return (this as any).removeCurrent(...args); }   // call sites not yet resolved
    vtc(...args: any[]): any { return (this as any).containsObjectId(...args); }   // call sites not yet resolved
}

// vtable 0x47caa8
export class CBlockBase extends CStaticObject {
    getKind(): any { return sub_420960(this); }
    getPlacementKind(): any { return sub_420970(this); }
    onAddedToWorld(): any { return sub_41fba0(this); }
    onTimerEvent(eventCode: any): any { return sub_41ff60(this, eventCode); }
    getFootprintSize(): any { return sub_420980(this); }
    getSpriteId(): any { return sub_420990(this); }
    setOwner(owner: any): any { return sub_4209a0(this, owner); }
    handleNotification(eventCode: any, sender: any): any { return sub_420150(this, eventCode, sender); }
    getDistrictClass(): any { return sub_4209c0(this); }
    /** Returns the block's cell rectangle {x0,x1,y0,y1} as two packed dwords. */
    getBlockRect(): any { return sub_4209d0(this); }
    /** Ground sprite index for a cell of this block from the block-type table. */
    getCellSpriteIndex(packedCell: any): any { return sub_4209f0(this, packedCell); }
    /** Registers the building owner's money collector, spawning a type-7 unit from HQ if absent. */
    ensureCollectorFor(building: any): any { return sub_41fc15(this, building); }
    /** Removes the player's collector record from the block's list. */
    removeCollectorEntry(player: any): any { return sub_41fd70(this, player); }
    /** Marks the collector record inactive and stamps the time, starting its respawn delay. */
    onCollectorLost(collector: any): any { return sub_41fda0(this, collector); }
    /** Marks the record of this collector unit active (flag = 1). */
    onCollectorStarted(collector: any): any { return sub_41fe20(this, collector); }
    /** Collector-active flag for the building owner's record (1 when none). */
    getCollectorStatusFor(building: any): any { return sub_41fe80(this, building); }
    /** True when the block's game-time deadline (+0x60) has passed. */
    isBlockTimerExpired(): any { return sub_420112(this); }
    /** Returns the city block type index 0..37 (0 for the base class). */
    getBlockType(): any { return sub_420a00(this); }
    vt170(...args: any[]): any { return (this as any).getBlockRect(...args); }   // call sites not yet resolved
    vt174(...args: any[]): any { return (this as any).getCellSpriteIndex(...args); }   // call sites not yet resolved
    vt17c(...args: any[]): any { return (this as any).removeCollectorEntry(...args); }   // call sites not yet resolved
    vt180(...args: any[]): any { return (this as any).onCollectorLost(...args); }   // call sites not yet resolved
    vt184(...args: any[]): any { return (this as any).onCollectorStarted(...args); }   // call sites not yet resolved
    vt18c(...args: any[]): any { return (this as any).isBlockTimerExpired(...args); }   // call sites not yet resolved
    vt190(...args: any[]): any { return (this as any).getBlockType(...args); }   // call sites not yet resolved
}

// vtable 0x47cc3c
export class CPoliceStation extends CStaticObject {
    getKind(): any { return sub_420a10(this); }
    drawInfoPanel(surface: any, shiftHeld: any): any { return sub_429d53(this, surface, shiftHeld); }
    getDescription(): any { return sub_420a20(this); }
    getTypeName(): any { return sub_429d40(this); }
    onAddedToWorld(): any { return sub_429c40(this); }
    onTimerEvent(eventCode: any): any { return sub_429c60(this, eventCode); }
    getFootprintSize(): any { return sub_420a40(this); }
    getSpriteId(): any { return sub_429d30(this); }
    setOwner(owner: any): any { return sub_429d13(this, owner); }
    draw(tileDrawer: any, x: any, y: any, blockSpriteArg: any, animate: any): any { return sub_429dd2(this, tileDrawer, x, y, blockSpriteArg, animate); }
    drawSprite(tileDrawer: any, x: any, y: any): any { return sub_429da0(this, tileDrawer, x, y); }
    issueCommand(commandId: any): any { return sub_429d94(this, commandId); }
    getStructureKind(): any { return sub_420a50(this); }
    canBeEnteredBy(mobile: any): any { return sub_42a143(this, mobile); }
    isSeeThrough(): any { return sub_420a60(this); }
    /** Handles a cop's report event and schedules a new patrol/pursuit order for it. */
    issueCopOrders(cop: any, eventCode: any, target: any): any { return sub_429e02(this, cop, eventCode, target); }
    vt170(...args: any[]): any { return (this as any).issueCopOrders(...args); }   // call sites not yet resolved
}

// vtable 0x47cdb0
export class CEmptyLot extends CStaticObject {
    getKind(): any { return sub_409430(this); }
    drawInfoPanel(surface: any, shiftHeld: any): any { return sub_409460(this, surface, shiftHeld); }
    getDescription(): any { return sub_409440(this); }
    getSaveTag(): any { return sub_409450(this); }
    getFootprintSize(): any { return sub_420a70(this); }
    getSpriteId(): any { return sub_420a80(this); }
}

// vtable 0x47cf20
export class CRefItem_47cf20 extends CRefItem {
    destroy(flags: any): any { return sub_420ae0(this, flags); }
}

// vtable 0x47cf28
export class CCityBlock extends CBlockBase {
    getDistrictClass(): any { return sub_4208d0(this); }
    getCellSpriteIndex(packedCell: any): any { return sub_420790(this, packedCell); }
    getBlockType(): any { return sub_420bf0(this); }
}

// vtable 0x47d0bc
export class CRoad extends CStaticObject {
    getKind(): any { return sub_432de0(this); }
    getDescription(): any { return sub_432e00(this); }
    getTypeName(): any { return sub_420c10(this); }
    getFootprintSize(): any { return sub_420c30(this); }
    getSpriteId(): any { return sub_432df0(this); }
    getStructureKind(): any { return sub_420c40(this); }
    canBeEnteredBy(mobile: any): any { return sub_432e13(this, mobile); }
    /** 1 for S-type road cells (excluded from unit spawning, no cars), 0 for normal roads. */
    isRestrictedRoad(): any { return sub_420c50(this); }
    vt170(...args: any[]): any { return (this as any).isRestrictedRoad(...args); }   // call sites not yet resolved
}

// vtable 0x47d230
export class CRoad_S extends CRoad {
    canBeEnteredBy(mobile: any): any { return sub_432e80(this, mobile); }
    isRestrictedRoad(): any { return sub_420c60(this); }
}

// vtable 0x47d3a4
export class CEmptyLot_G extends CEmptyLot {
    isSeeThrough(): any { return sub_420c70(this); }
}

// vtable 0x47d514
export class CEmptyLot_I extends CEmptyLot {
    canBeEnteredBy(mobile: any): any { return sub_420c80(this, mobile); }
}

// vtable 0x4803cc
export class CBusinessBuilding extends CStaticObject {
    getKind(): any { return sub_421c53(this); }
    drawInfoPanel(surface: any, shiftHeld: any): any { return sub_421370(this, surface, shiftHeld); }
    getTypeName(): any { return sub_421cc0(this); }
    getDisplayName(): any { return sub_423960(this); }
    onAddedToWorld(): any { return sub_420d80(this); }
    onTimerEvent(eventCode: any): any { return sub_420ed5(this, eventCode); }
    scanSurroundings(): any { return sub_423500(this); }
    getFootprintSize(): any { return sub_423980(this); }
    getSpriteId(): any { return sub_422158(this); }
    setSelected(selected: any): any { return sub_422c80(this, selected); }
    setOwner(owner: any): any { return sub_4211f0(this, owner); }
    isDistantFromCell(cellPos: any): any { return sub_423990(this, cellPos); }
    handleNotification(eventCode: any, sender: any): any { return sub_421e40(this, eventCode, sender); }
    setCurrentCommand(command: any): any { return sub_4239a0(this, command); }
    getCurrentCommand(): any { return sub_4239c0(this); }
    draw(tileDrawer: any, x: any, y: any, blockSpriteArg: any, animate: any): any { return sub_422276(this, tileDrawer, x, y, blockSpriteArg, animate); }
    drawSprite(tileDrawer: any, x: any, y: any): any { return sub_422244(this, tileDrawer, x, y); }
    getPickHeight(): any { return sub_4234d0(this); }
    issueCommand(commandId: any): any { return sub_421cf5(this, commandId); }
    shouldFlashOnMinimap(): any { return sub_4239e0(this); }
    updateRelation(): any { return sub_420e50(this); }
    getVisionRadius(): any { return sub_4234c0(this); }
    adjustHitPoints(delta: any, source: any): any { return sub_423800(this, delta, source); }
    getMaxHitPoints(): any { return sub_4234a3(this); }
    onDestroyed(killer: any): any { return sub_422de0(this, killer); }
    getShotsPerAttack(): any { return sub_423880(this); }
    getMinDamage(target: any): any { return sub_4238b0(this, target); }
    getMaxDamage(target: any): any { return sub_4238d8(this, target); }
    getHitChance(distance: any): any { return sub_423900(this, distance); }
    isUnderAttack(): any { return sub_4237b0(this); }
    computeIncomeForType(businessType: any): any { return sub_422af4(this, businessType); }
    getStructureKind(): any { return sub_423a00(this); }
    canBeEnteredBy(mobile: any): any { return sub_422e57(this, mobile); }
    getRepairCost(): any { return sub_422f13(this); }
    attemptCapture(attacker: any, attemptCount: any): any { return sub_422fb4(this, attacker, attemptCount); }
    isSeeThrough(): any { return sub_423a10(this); }
    /** Copies up to 100 chars of name into the business name buffer. */
    setBusinessName(name: any): any { return sub_423930(this, name); }
    /** Price (table +0x04) of the current business type. */
    getBusinessPrice(): any { return sub_421c80(this); }
    /** Price (table +0x04) of the current business type; used for asset totals. */
    getPropertyValue(): any { return sub_421ca0(this); }
    /** Converts to a new business type, adjusts HP and notifies; returns its price. */
    setBusinessType(businessType: any): any { return sub_422070(this, businessType); }
    /** Price (table +0x04) of an arbitrary business type. */
    getPriceOfType(businessType: any): any { return sub_422056(this, businessType); }
    /** Returns the accumulated income and resets it to 0. */
    collectIncome(): any { return sub_422224(this); }
    /** Income of the current business type including all bonuses. */
    computeIncome(): any { return sub_423a20(this); }
    /** Current income scaled by condition and district but without owner multiplier. */
    computeIncomeWithoutOwnerBonus(): any { return sub_422bc5(this); }
    /** Illegal-activity kind of the business type (table +0x10; 0 = legal). */
    getIllegalKind(): any { return sub_422c60(this); }
    /** Returns the business type index (+0xb4). */
    getBusinessType(): any { return sub_423a40(this); }
    /** Writes the HP-ratio income multiplier into outFactor and returns it. */
    getConditionIncomeFactor(outFactor: any): any { return sub_422e60(this, outFactor); }
    /** Tier/class value (table +0x0c, 1..4) of the business type. */
    getBusinessTier(): any { return sub_421c60(this); }
    /** Writes the district multiplier (1.0, 1.25, ...) into outFactor and returns it. */
    getDistrictIncomeFactor(outFactor: any): any { return sub_420e70(this, outFactor); }
    /** Writes constant 1.0 into outFactor; multiplier applied to table +0x18. */
    getRiskFactor(outFactor: any): any { return sub_420ec7(this, outFactor); }
    /** Category code (table +0x28: 0 legal, 2 illegal, 3/4/7 special). */
    getBusinessCategory(): any { return sub_423861(this); }
    /** Returns the cached collector-active flag (+0xcc) taken from the block. */
    getCollectorStatus(): any { return sub_423a60(this); }
    /** Picks a new random business type from the block, resets income and owner. */
    rerollBusinessType(): any { return sub_422d82(this); }
    /** Table +0x18 value of the business type times getRiskFactor, as uint16. */
    getRiskLevel(): any { return sub_422e10(this); }
    /** Stub returning 0; no known callers. */
    unusedQuery1b8(): any { return sub_422e50(this); }
    /** Capture percentage from income bracket, adjusted by nearby friendly/enemy units. */
    computeCaptureChance(attacker: any): any { return sub_423330(this, attacker); }
    /** Attempt count (by district and unit type) at which a capture raises an alarm. */
    getAttemptsBeforeAlarm(unitType: any): any { return sub_422f50(this, unitType); }
    /** Capture-chance weight of a character by its unit type (0 if not a character). */
    getUnitCaptureInfluence(unit: any): any { return sub_4232c1(this, unit); }
    /** Returns the accumulated, not yet collected income (+0xa8). */
    getAccumulatedIncome(): any { return sub_423a80(this); }
    /** True when the business type's illegal kind (table +0x10) is nonzero. */
    isIllegal(): any { return sub_423840(this); }
    vt170(...args: any[]): any { return (this as any).setBusinessName(...args); }   // call sites not yet resolved
    vt174(...args: any[]): any { return (this as any).getBusinessPrice(...args); }   // call sites not yet resolved
    vt17c(...args: any[]): any { return (this as any).setBusinessType(...args); }   // call sites not yet resolved
    vt180(...args: any[]): any { return (this as any).getPriceOfType(...args); }   // call sites not yet resolved
    vt184(...args: any[]): any { return (this as any).collectIncome(...args); }   // call sites not yet resolved
    vt188(...args: any[]): any { return (this as any).computeIncome(...args); }   // call sites not yet resolved
    vt18c(...args: any[]): any { return (this as any).computeIncomeWithoutOwnerBonus(...args); }   // call sites not yet resolved
    vt190(...args: any[]): any { return (this as any).getIllegalKind(...args); }   // call sites not yet resolved
    vt19c(...args: any[]): any { return (this as any).getBusinessTier(...args); }   // call sites not yet resolved
    vt1a0(...args: any[]): any { return (this as any).getDistrictIncomeFactor(...args); }   // call sites not yet resolved
    vt1b0(...args: any[]): any { return (this as any).rerollBusinessType(...args); }   // call sites not yet resolved
    vt1b8(...args: any[]): any { return (this as any).unusedQuery1b8(...args); }   // call sites not yet resolved
    vt1c8(...args: any[]): any { return (this as any).getAccumulatedIncome(...args); }   // call sites not yet resolved
    vt1cc(...args: any[]): any { return (this as any).isIllegal(...args); }   // call sites not yet resolved
}

// vtable 0x480b1c
export class CCommandEx_480b1c extends CCommandEx {
    onTimerEvent(eventCode: any): any { return sub_423ee0(this, eventCode); }
    getFactoryId(): any { return sub_424270(this); }
    destroyCommand(flags: any): any { return sub_424290(this, flags); }
    finishCommand(): any { return sub_423f50(this); }
}

// vtable 0x4838bc
export class CCommand_Id20 extends CCommand {
    onTimerEvent(eventCode: any): any { return sub_426f98(this, eventCode); }
    getFactoryId(): any { return sub_4297b0(this); }
    destroyCommand(flags: any): any { return sub_4297c0(this, flags); }
}

// vtable 0x4839d4
export class CCommand_Id22 extends CCommand {
    onTimerEvent(eventCode: any): any { return sub_427505(this, eventCode); }
    getFactoryId(): any { return sub_429830(this); }
    destroyCommand(flags: any): any { return sub_429840(this, flags); }
    getProgress(outProgress: any): any { return sub_427850(this, outProgress); }
}

// vtable 0x483af4
export class CCommand_Id24 extends CCommand {
    onTimerEvent(eventCode: any): any { return sub_428793(this, eventCode); }
    getFactoryId(): any { return sub_429950(this); }
    onBeforeIssue(): any { return sub_4287e4(this); }
    destroyCommand(flags: any): any { return sub_429960(this, flags); }
}

// vtable 0x483b80
export class CCommand_Id26 extends CCommand {
    onTimerEvent(eventCode: any): any { return sub_428851(this, eventCode); }
    getFactoryId(): any { return sub_429990(this); }
    destroyCommand(flags: any): any { return sub_4299a0(this, flags); }
}

// vtable 0x483c0c
export class CCommand_Id27 extends CCommand {
    onTimerEvent(eventCode: any): any { return sub_428901(this, eventCode); }
    getFactoryId(): any { return sub_4299d0(this); }
    destroyCommand(flags: any): any { return sub_4299e0(this, flags); }
}

// vtable 0x483c98
export class CCommand_Id30 extends CCommand {
    onTimerEvent(eventCode: any): any { return sub_4289e8(this, eventCode); }
    getFactoryId(): any { return sub_429a10(this); }
    destroyCommand(flags: any): any { return sub_429a20(this, flags); }
    getProgress(outProgress: any): any { return sub_428b63(this, outProgress); }
}

// vtable 0x483d24
export class CCommand_Id34 extends CCommand_Id23 {
    getFactoryId(): any { return sub_429a50(this); }
    destroyCommand(flags: any): any { return sub_429a60(this, flags); }
    cancelCommand(): any { return sub_428cd5(this); }
    finishCommand(): any { return sub_428c11(this); }
    /** Returns the failed-attempt counter (+0x60). */
    getAttemptCount(): any { return sub_429aa0(this); }
    /** Sets the failed-attempt counter (+0x60). */
    setAttemptCount(count: any): any { return sub_429ac0(this, count); }
    vt94(...args: any[]): any { return (this as any).getAttemptCount(...args); }   // call sites not yet resolved
    vt98(...args: any[]): any { return (this as any).setAttemptCount(...args); }   // call sites not yet resolved
}

// vtable 0x483dc0
export class CCommand_483dc0 extends CCommand_Id23 {
    getFactoryId(): any { return sub_429b00(this); }
    destroyCommand(flags: any): any { return sub_429b10(this, flags); }
    finishCommand(): any { return sub_428d62(this); }
}

// vtable 0x483e54
export class CCommand_Id39 extends CCommand_Id23 {
    onTimerEvent(eventCode: any): any { return sub_429375(this, eventCode); }
    getFactoryId(): any { return sub_429b70(this); }
    destroyCommand(flags: any): any { return sub_429b80(this, flags); }
    cancelCommand(): any { return sub_429450(this); }
    finishCommand(): any { return sub_4293c7(this); }
}

// vtable 0x483ee8
export class CCommand_Id41 extends CCommand {
    onTimerEvent(eventCode: any): any { return sub_4294b0(this, eventCode); }
    getFactoryId(): any { return sub_429bc0(this); }
    destroyCommand(flags: any): any { return sub_429bd0(this, flags); }
}

// vtable 0x483f74
export class CCommand_Id42 extends CCommand {
    onTimerEvent(eventCode: any): any { return sub_429658(this, eventCode); }
    getFactoryId(): any { return sub_429c00(this); }
    destroyCommand(flags: any): any { return sub_429c10(this, flags); }
}

// vtable 0x4855a8
export class CCommand_Id40 extends CCommand_Id23 {
    getFactoryId(): any { return sub_42fce0(this); }
    destroyCommand(flags: any): any { return sub_42fcf0(this, flags); }
    finishCommand(): any { return sub_42f6e0(this); }
}

// vtable 0x48563c
export class CCadillac extends CCharacter {
    drawInfoPanel(surface: any, shiftHeld: any): any { return sub_42ef07(this, surface, shiftHeld); }
    getTypeName(): any { return sub_42fd30(this); }
    handleNotification(eventCode: any, sender: any): any { return sub_42f475(this, eventCode, sender); }
    drawGroupPanel(surface: any, shiftHeld: any): any { return sub_42f003(this, surface, shiftHeld); }
    issueCommand(commandId: any): any { return sub_42f0e0(this, commandId); }
    issueCommandAtCell(commandId: any, cellPos: any): any { return sub_42f138(this, commandId, cellPos); }
    onDestroyed(killer: any): any { return sub_42f270(this, killer); }
    isUnderAttack(): any { return sub_42f4e0(this); }
    advanceAnimation(tileSet: any, force: any): any { return sub_42f494(this, tileSet, force); }
    getDrawOffset(outDx: any, outDy: any, flag: any): any { return sub_42f540(this, outDx, outDy, flag); }
    canExecuteCommand(commandId: any): any { return sub_42f1d3(this, commandId); }
    hasCommandButton(commandId: any): any { return sub_42f220(this, commandId); }
    /** Applies damage (vtec with -amount) to every passenger aboard. */
    damagePassengers(amount: any): any { return sub_42f370(this, amount); }
    /** 1 if candidate has same owner, is not a car, and a seat is free. */
    canBoard(passenger: any): any { return sub_42ee30(this, passenger); }
    /** Detaches passenger from its host and seats it in the car. */
    boardPassenger(passenger: any): any { return sub_42ee90(this, passenger); }
    /** Drops every live passenger at the car's host cell and clears seats. */
    unloadPassengers(): any { return sub_42f3c2(this); }
    /** Returns the number of occupied passenger seats (0..4). */
    getPassengerCount(): any { return sub_42f1b0(this); }
}

// vtable 0x4859d0
export class CCommand_Id33 extends CCommandEx {
    onTimerEvent(eventCode: any): any { return sub_445d72(this, eventCode); }
    getFactoryId(): any { return sub_4304d0(this); }
    destroyCommand(flags: any): any { return sub_4304e0(this, flags); }
    finishCommand(): any { return sub_446060(this); }
    /** Returns the police station (world list 0xd) nearest the actor, within 10000. */
    findNearestPoliceStation(): any { return sub_445cf1(this); }
    vt90(...args: any[]): any { return (this as any).findNearestPoliceStation(...args); }   // call sites not yet resolved
}

// vtable 0x485a64
export class CCommand_Id36 extends CCommand {
    onTimerEvent(eventCode: any): any { return sub_447962(this, eventCode); }
    getFactoryId(): any { return sub_430520(this); }
    destroyCommand(flags: any): any { return sub_430530(this, flags); }
}

// vtable 0x485af0
export class CCommand_Id37 extends CCommand {
    onTimerEvent(eventCode: any): any { return sub_432ae0(this, eventCode); }
    getFactoryId(): any { return sub_430560(this); }
    destroyCommand(flags: any): any { return sub_430570(this, flags); }
}

// vtable 0x488cbc
export class CGameObject_Kind8 extends CGameObject {
    getKind(): any { return sub_437250(this); }
    onAddedToWorld(): any { return sub_436fa7(this); }
    onTimerEvent(eventCode: any): any { return sub_437000(this, eventCode); }
}

// vtable 0x488f5c
export class CLocalPlayer extends CPlayer {
    onAddedToWorld(): any { return sub_438437(this); }
    onTimerEvent(eventCode: any): any { return sub_438490(this, eventCode); }
    onUnitNotify(unit: any, code: any, target: any): any { return sub_438410(this, unit, code, target); }
}

// vtable 0x48d2f0
export class CWorld {
    /** Store episode index and load its episode\epN.epi file */
    loadEpisode(episode: any, unused: any): any { return sub_43c2b1(this, episode, unused); }
    /** Return world object for id from the object table, or 0 if out of range */
    getObjectById(id: any): any { return sub_43ab22(this, id); }
    vt0(...args: any[]): any { return (this as any).loadEpisode(...args); }   // call sites not yet resolved
    vt4(...args: any[]): any { return (this as any).getObjectById(...args); }   // call sites not yet resolved
}

// vtable 0x48d30c
export class CEmptyLot_48d30c extends CEmptyLot {
    getSpriteId(..._args: any[]): any { return sub_43c490(); }   // not ported (dead code)
}

// vtable 0x48d48c
export class CRefItem_48d48c extends CRefItem {
    destroy(flags: any): any { return sub_43c740(this, flags); }
}

// vtable 0x48d620
export class CRefItem_48d620 extends CRefItem {
    destroy(flags: any): any { return sub_43e510(this, flags); }
}

// vtable 0x48d6b0
export class CRefItem_48d6b0 extends CRefItem {
    destroy(flags: any): any { return sub_442110(this, flags); }
}

// vtable 0x48d6b8
export class CBuffer256 extends CRefItem {
    destroy(flags: any): any { return sub_442140(this, flags); }
}

// vtable 0x48d81c
export class CPacket extends CRefItem {
    destroy(flags: any): any { return sub_444740(this, flags); }
}

// vtable 0x48d86c
export class CGameCommunication {
    /** Deleting destructor; frees memory when flags bit 0 set. */
    destroy(flags: any): any { return sub_444810(this, flags); }
    /** Return max players (base 0x100; UDP reads word +0x2bc under mutex). */
    getMaxPlayers(): any { return sub_4447c0(this); }
    /** Return average round-trip time of the given player's slot, or 0. */
    getPlayerPing(playerId: any): any { return sub_4447d0(this, playerId); }
    /** Store max-player word +0x2bc under the mutex (base: no-op). */
    setMaxPlayers(count: any): any { return sub_4447e0(this, count); }
    /** Stub that always returns 0. */
    getCommStatus(): any { return sub_4447f0(this); }
    /** Stub that always returns 0. */
    getCommError(): any { return sub_444800(this); }
    vt0(...args: any[]): any { return (this as any).destroy(...args); }   // call sites not yet resolved
    vt4(...args: any[]): any { return (this as any).getMaxPlayers(...args); }   // call sites not yet resolved
    vt8(...args: any[]): any { return (this as any).getPlayerPing(...args); }   // call sites not yet resolved
    vtc(...args: any[]): any { return (this as any).openSocket(...args); }   // call sites not yet resolved
    vt10(...args: any[]): any { return (this as any).isOpen(...args); }   // call sites not yet resolved
    vt14(...args: any[]): any { return (this as any).start(...args); }   // call sites not yet resolved
    vt18(...args: any[]): any { return (this as any).runThreadLoop(...args); }   // call sites not yet resolved
    vt1c(...args: any[]): any { return (this as any).receiveGamePacket(...args); }   // call sites not yet resolved
    vt20(...args: any[]): any { return (this as any).receiveMessagePacket(...args); }   // call sites not yet resolved
    vt24(...args: any[]): any { return (this as any).stop(...args); }   // call sites not yet resolved
    vt28(...args: any[]): any { return (this as any).sendPacket(...args); }   // call sites not yet resolved
    vt2c(...args: any[]): any { return (this as any).setRetryTimeout(...args); }   // call sites not yet resolved
    vt30(...args: any[]): any { return (this as any).setKeepAliveInterval(...args); }   // call sites not yet resolved
    vt34(...args: any[]): any { return (this as any).setMaxPlayers(...args); }   // call sites not yet resolved
    vt38(...args: any[]): any { return (this as any).setSendWindow(...args); }   // call sites not yet resolved
    vt3c(...args: any[]): any { return (this as any).deactivatePlayer(...args); }   // call sites not yet resolved
    vt40(...args: any[]): any { return (this as any).getCommStatus(...args); }   // call sites not yet resolved
    vt44(...args: any[]): any { return (this as any).getCommError(...args); }   // call sites not yet resolved
}

// vtable 0x48d824
export class CCTCPGameCommunication extends CGameCommunication {
    destroy(..._args: any[]): any { return sub_444790(); }   // not ported (dead code)
    openSocket(..._args: any[]): any { return sub_4441a8(); }   // not ported (dead code)
    isOpen(..._args: any[]): any { return sub_444240(); }   // not ported (dead code)
    start(..._args: any[]): any { return sub_444258(); }   // not ported (dead code)
    runThreadLoop(..._args: any[]): any { return sub_444563(); }   // not ported (dead code)
    receiveGamePacket(..._args: any[]): any { return sub_4443c7(); }   // not ported (dead code)
    receiveMessagePacket(..._args: any[]): any { return sub_444426(); }   // not ported (dead code)
    stop(..._args: any[]): any { return sub_4446a5(); }   // not ported (dead code)
    sendPacket(..._args: any[]): any { return sub_4446f0(); }   // not ported (dead code)
}

// vtable 0x48d8c4
export class CRefItem_48d8c4 extends CRefItem {
    destroy(flags: any): any { return sub_444d20(this, flags); }
}

// vtable 0x48d8d0
export class CRefItem_48d8d0 extends CRefItem {
    destroy(flags: any): any { return sub_445900(this, flags); }
}

// vtable 0x48d928
export class CCop2 extends CMobileObject {
    getKind(): any { return sub_446650(this); }
    getTypeName(): any { return sub_446660(this); }
    getFootprintSize(): any { return sub_446680(this); }
    getSpriteId(): any { return sub_445bb4(this); }
    shouldFlashOnMinimap(): any { return sub_446690(this); }
    stepInDirection(direction: any, unused: any): any { return sub_445bf6(this, direction, unused); }
    advanceAnimation(tileSet: any, force: any): any { return sub_445c80(this, tileSet, force); }
    getDrawOffset(outDx: any, outDy: any, flag: any): any { return sub_445a10(this, outDx, outDy, flag); }
    /** Sets +0x3c; when nonzero the minimap draws this vehicle blinking. */
    setMinimapFlash(flag: any): any { return sub_4466b0(this, flag); }
    vt15c(...args: any[]): any { return (this as any).setMinimapFlash(...args); }   // call sites not yet resolved
}

// vtable 0x48da88
export class CCommandEx_48da88 extends CCommandEx {
    onTimerEvent(eventCode: any): any { return sub_4461a4(this, eventCode); }
    getFactoryId(): any { return sub_4466d0(this); }
    destroyCommand(flags: any): any { return sub_4466e0(this, flags); }
    finishCommand(): any { return sub_4462b4(this); }
    /** Returns the police station (world list 0xd) nearest the target, within 10000. */
    findNearestPoliceStation(): any { return sub_446123(this); }
    vt90(...args: any[]): any { return (this as any).findNearestPoliceStation(...args); }   // call sites not yet resolved
}

// vtable 0x48db1c
export class CMidiStream {
    destroy(..._args: any[]): any { return sub_446ea0(); }   // not ported (dead code)
    stop(..._args: any[]): any { return sub_446887(); }   // not ported (dead code)
    play(..._args: any[]): any { return sub_4468c0(); }   // not ported (dead code)
    onDeviceCallback(..._args: any[]): any { return sub_446e54(); }   // not ported (dead code)
    vt0(...args: any[]): any { return (this as any).destroy(...args); }   // call sites not yet resolved
    vt4(...args: any[]): any { return (this as any).stop(...args); }   // call sites not yet resolved
    vt8(...args: any[]): any { return (this as any).play(...args); }   // call sites not yet resolved
    vtc(...args: any[]): any { return (this as any).onDeviceCallback(...args); }   // call sites not yet resolved
}

// vtable 0x48dda8
export class CRefItem_48dda8 extends CRefItem {
    destroy(flags: any): any { return sub_448610(this, flags); }
}

// vtable 0x48dee4
export class CCUDPGameCommunication extends CGameCommunication {
    destroy(flags: any): any { return sub_45b3a0(this, flags); }
    getMaxPlayers(): any { return sub_459f74(this); }
    getPlayerPing(playerId: any): any { return sub_459fc8(this, playerId); }
    openSocket(): any { return sub_4584b2(this); }
    isOpen(): any { return sub_458690(this); }
    start(hostName: any, port: any): any { return sub_4586a8(this, hostName, port); }
    runThreadLoop(): any { return sub_4595d0(this); }
    receiveGamePacket(outPacket: any): any { return sub_458900(this, outPacket); }
    receiveMessagePacket(outPacket: any): any { return sub_4589b0(this, outPacket); }
    stop(): any { return sub_459dc0(this); }
    sendPacket(packet: any): any { return sub_459e06(this, packet); }
    setRetryTimeout(index: any, ms: any): any { return sub_459e60(this, index, ms); }
    setKeepAliveInterval(ms: any): any { return sub_459f20(this, ms); }
    setMaxPlayers(count: any): any { return sub_459fa0(this, count); }
    setSendWindow(count: any): any { return sub_459f40(this, count); }
    deactivatePlayer(playerId: any): any { return sub_458b83(this, playerId); }
    /** Disconnect slot, broadcast drop notice, discard its pending turn packets. */
    dropPlayer(slot: any, reason: any): any { return sub_459bb0(this, slot, reason); }
    /** Return player slot whose SOCKADDR_IN address/port match, else 0. */
    findSlotByAddress(address: any): any { return sub_458bf2(this, address); }
    /** Return player slot with the given id byte, else 0. */
    findSlotById(playerId: any): any { return sub_458c70(this, playerId); }
    /** Return the embedded player-slot CList (+0x188). */
    getSlotList(): any { return sub_458cc8(this); }
    /** Return resend timeout for retry index, clamped to entry 2. */
    getRetryTimeout(index: any): any { return sub_459e87(this, index); }
    /** Return max unacknowledged packets in flight (+0x124). */
    getSendWindow(): any { return sub_459f60(this); }
    /** Reset traffic statistics and start time; state 1 becomes 2. */
    resetStats(): any { return sub_459ec0(this); }
    vt4c(...args: any[]): any { return (this as any).findSlotByAddress(...args); }   // call sites not yet resolved
    vt50(...args: any[]): any { return (this as any).findSlotById(...args); }   // call sites not yet resolved
    vt54(...args: any[]): any { return (this as any).getSlotList(...args); }   // call sites not yet resolved
    vt58(...args: any[]): any { return (this as any).getRetryTimeout(...args); }   // call sites not yet resolved
    vt5c(...args: any[]): any { return (this as any).getSendWindow(...args); }   // call sites not yet resolved
    vt60(...args: any[]): any { return (this as any).resetStats(...args); }   // call sites not yet resolved
}

// vtable 0x48df48
export class CPacketAck extends CPacket {
    destroy(flags: any): any { return sub_45b410(this, flags); }
}

// vtable 0x48df50
export class CNetPlayerSlot extends CRefItem {
    destroy(flags: any): any { return sub_45b440(this, flags); }
    /** Stamp seq/sender/ack, queue in outgoing list; send types 0xb/0xc immediately. */
    sendPacket(packet: any): any { return sub_45ac57(this, packet); }
    /** Record receive, process ack, insert in order, answer pings. */
    receivePacket(packet: any): any { return sub_45ae60(this, packet); }
    /** Return first packet of the outgoing queue (+0x8). */
    peekOutgoingPacket(): any { return sub_45acc6(this); }
    /** Move head of outgoing queue to awaiting-ack list and stamp send time. */
    markHeadSent(): any { return sub_45b1e0(this); }
    /** Store current tick as last send time (+0x64). */
    touchSendTime(): any { return sub_45b1c7(this); }
    /** Pop head of received list if in sequence, else 0. */
    popReceivedPacket(): any { return sub_45b030(this); }
    /** Append to turn packet list, counting end-of-turn packets. */
    queueTurnPacket(packet: any): any { return sub_45b080(this, packet); }
    /** Pop head of turn packet list, uncounting end-of-turn packets. */
    popTurnPacket(): any { return sub_45b0f3(this); }
    /** Return an awaiting-ack packet whose retry timeout expired within the send window. */
    findPacketToResend(comm: any): any { return sub_45ace0(this, comm); }
    /** Delete awaiting-ack packets with sequence <= ackSeq. */
    acknowledgeUpTo(ackSeq: any): any { return sub_45ada7(this, ackSeq); }
    /** Delete every packet in the archived turn list (+0x48). */
    clearTurnHistory(): any { return sub_45b350(this); }
    /** Store a copy of the packet in the archived turn list (+0x48). */
    archiveTurnPacket(packet: any): any { return sub_45b0b0(this, packet); }
    /** Return number of packets awaiting acknowledgement. */
    getUnackedCount(): any { return sub_45b4a0(this); }
    /** Return pointer to the slot's SOCKADDR_IN (+0x78). */
    getAddress(): any { return sub_45b218(this); }
    /** Set own player id byte stamped into packets sent to this slot. */
    setSenderId(id: any): any { return sub_45b230(this, id); }
    /** Return the remote player's id byte (+0x88). */
    getPlayerId(): any { return sub_45b250(this); }
    /** Return last in-order received sequence (+0x5c), sent as ack. */
    getAckSequence(): any { return sub_45b4c0(this); }
    /** Set last in-order received sequence (+0x5c). */
    setAckSequence(seq: any): any { return sub_45ac41(this, seq); }
    /** If in game, return count of queued end-of-turn packets; else 1. */
    isTurnReady(): any { return sub_45b4e0(this); }
    /** Set the in-game flag word (+0x6a). */
    setInGame(value: any): any { return sub_45b500(this, value); }
    /** Return the in-game flag word (+0x6a). */
    isInGame(): any { return sub_45b520(this); }
    /** Set the connected flag word (+0x6c); cleared on drop. */
    setConnected(value: any): any { return sub_45b540(this, value); }
    /** Return the connected flag word (+0x6c). */
    isConnected(): any { return sub_45b560(this); }
    /** Return turn sequence byte recorded when the player dropped (+0x70). */
    getDropTurn(): any { return sub_45b580(this); }
    /** Record turn sequence byte at which the player dropped (+0x70). */
    setDropTurn(turn: any): any { return sub_45b5a0(this, turn); }
    /** Return number of drop notices received for this player (+0x6e). */
    getDropNoticeCount(): any { return sub_45b5c0(this); }
    /** Increment drop notice counter word (+0x6e). */
    incrementDropNoticeCount(): any { return sub_45b5e0(this); }
    /** Set id of peer chosen to resupply this dropped player's turns (+0x71). */
    setRecoveryPeerId(id: any): any { return sub_45b600(this, id); }
    /** Return id of peer resupplying this dropped player's turns (+0x71). */
    getRecoveryPeerId(): any { return sub_45b620(this); }
    /** Iterate archived turn list: first if restart nonzero, else next. */
    nextArchivedPacket(restart: any): any { return sub_45b130(this, restart); }
    /** Return drop reason word (+0x72). */
    getDropReason(): any { return sub_45b640(this); }
    /** Store drop reason word (+0x72). */
    setDropReason(reason: any): any { return sub_45b660(this, reason); }
    /** Return tick of the last received packet (+0x60). */
    getLastReceiveTime(): any { return sub_45b264(this); }
    /** Return tick of the last send (+0x64). */
    getLastSendTime(): any { return sub_45b680(this); }
    /** Returns 1 if seq <= ref (unsigned). */
    isSeqAtOrBefore(seq: any, ref: any): any { return sub_45b170(this, seq, ref); }
    /** Returns 1 if seq < ref (unsigned). */
    isSeqBefore(seq: any, ref: any): any { return sub_45b186(this, seq, ref); }
    /** Returns 1 if seq is the successor of ref (with wrap). */
    isNextSeq(seq: any, ref: any): any { return sub_45b1a0(this, seq, ref); }
    /** Return mark word set while rebuilding from the player table (+0x74). */
    isListed(): any { return sub_45b6a0(this); }
    /** Set player-table mark word (+0x74); unmarked slots get deleted. */
    setListed(value: any): any { return sub_45b6c0(this, value); }
    /** Store ping timestamp into the 10-entry ring and advance index. */
    recordPingSent(timestamp: any): any { return sub_45b2b0(this, timestamp); }
    /** Match echoed ping timestamp, store round-trip time sample. */
    recordPingReply(timestamp: any): any { return sub_45b2e0(this, timestamp); }
    /** Average of the 10 round-trip time samples. */
    getAverageRoundTrip(): any { return sub_45b275(this); }
    vt8(...args: any[]): any { return (this as any).sendPacket(...args); }   // call sites not yet resolved
    vtc(...args: any[]): any { return (this as any).receivePacket(...args); }   // call sites not yet resolved
    vt10(...args: any[]): any { return (this as any).peekOutgoingPacket(...args); }   // call sites not yet resolved
    vt14(...args: any[]): any { return (this as any).markHeadSent(...args); }   // call sites not yet resolved
    vt18(...args: any[]): any { return (this as any).touchSendTime(...args); }   // call sites not yet resolved
    vt1c(...args: any[]): any { return (this as any).popReceivedPacket(...args); }   // call sites not yet resolved
    vt20(...args: any[]): any { return (this as any).queueTurnPacket(...args); }   // call sites not yet resolved
    vt24(...args: any[]): any { return (this as any).popTurnPacket(...args); }   // call sites not yet resolved
    vt28(...args: any[]): any { return (this as any).findPacketToResend(...args); }   // call sites not yet resolved
    vt2c(...args: any[]): any { return (this as any).acknowledgeUpTo(...args); }   // call sites not yet resolved
    vt30(...args: any[]): any { return (this as any).clearTurnHistory(...args); }   // call sites not yet resolved
    vt34(...args: any[]): any { return (this as any).archiveTurnPacket(...args); }   // call sites not yet resolved
    vt38(...args: any[]): any { return (this as any).getUnackedCount(...args); }   // call sites not yet resolved
    vt3c(...args: any[]): any { return (this as any).getAddress(...args); }   // call sites not yet resolved
    vt40(...args: any[]): any { return (this as any).setSenderId(...args); }   // call sites not yet resolved
    vt44(...args: any[]): any { return (this as any).getPlayerId(...args); }   // call sites not yet resolved
    vt48(...args: any[]): any { return (this as any).getAckSequence(...args); }   // call sites not yet resolved
    vt4c(...args: any[]): any { return (this as any).setAckSequence(...args); }   // call sites not yet resolved
    vt50(...args: any[]): any { return (this as any).isTurnReady(...args); }   // call sites not yet resolved
    vt54(...args: any[]): any { return (this as any).setInGame(...args); }   // call sites not yet resolved
    vt58(...args: any[]): any { return (this as any).isInGame(...args); }   // call sites not yet resolved
    vt5c(...args: any[]): any { return (this as any).setConnected(...args); }   // call sites not yet resolved
    vt60(...args: any[]): any { return (this as any).isConnected(...args); }   // call sites not yet resolved
    vt64(...args: any[]): any { return (this as any).getDropTurn(...args); }   // call sites not yet resolved
    vt68(...args: any[]): any { return (this as any).setDropTurn(...args); }   // call sites not yet resolved
    vt6c(...args: any[]): any { return (this as any).getDropNoticeCount(...args); }   // call sites not yet resolved
    vt70(...args: any[]): any { return (this as any).incrementDropNoticeCount(...args); }   // call sites not yet resolved
    vt74(...args: any[]): any { return (this as any).setRecoveryPeerId(...args); }   // call sites not yet resolved
    vt78(...args: any[]): any { return (this as any).getRecoveryPeerId(...args); }   // call sites not yet resolved
    vt7c(...args: any[]): any { return (this as any).nextArchivedPacket(...args); }   // call sites not yet resolved
    vt80(...args: any[]): any { return (this as any).getDropReason(...args); }   // call sites not yet resolved
    vt84(...args: any[]): any { return (this as any).setDropReason(...args); }   // call sites not yet resolved
    vt88(...args: any[]): any { return (this as any).getLastReceiveTime(...args); }   // call sites not yet resolved
    vt8c(...args: any[]): any { return (this as any).getLastSendTime(...args); }   // call sites not yet resolved
    vt98(...args: any[]): any { return (this as any).isNextSeq(...args); }   // call sites not yet resolved
    vt9c(...args: any[]): any { return (this as any).isListed(...args); }   // call sites not yet resolved
    vta0(...args: any[]): any { return (this as any).setListed(...args); }   // call sites not yet resolved
    vta4(...args: any[]): any { return (this as any).recordPingSent(...args); }   // call sites not yet resolved
}

// vtable 0x48e228
export class CRefItem_48e228 extends CRefItem {
    destroy(flags: any): any { return sub_45c210(this, flags); }
}

// vtable 0x48e234
export class CRefItem_48e234 extends CRefItem {
    destroy(flags: any): any { return sub_45c590(this, flags); }
}

// vtable 0x48e390
export class CRefItem_48e390 extends CRefItem {
    destroy(flags: any): any { return sub_45dca0(this, flags); }
}

// vtable 0x48e48c
export class CRefItem_48e48c extends CRefItem {
    destroy(flags: any): any { return sub_45f290(this, flags); }
}

// vtable 0x48e4a4
export class CRefItem_48e4a4 extends CRefItem {
    destroy(flags: any): any { return sub_45f570(this, flags); }
}

// vtable 0x48e4bc
export class CRefItem_48e4bc extends CRefItem {
    destroy(flags: any): any { return sub_45f980(this, flags); }
}

// vtable 0x48e4c4
export class CRefItem_48e4c4 extends CRefItem {
    destroy(flags: any): any { return sub_45fce0(this, flags); }
}

// vtable 0x48e7b8
export class CMidiMusic extends CMidiStream {
    destroy(..._args: any[]): any { return sub_460af0(); }   // not ported (dead code)
    stop(..._args: any[]): any { return sub_460780(); }   // not ported (dead code)
    play(..._args: any[]): any { return sub_460510(); }   // not ported (dead code)
    onDeviceCallback(..._args: any[]): any { return sub_4607c5(); }   // not ported (dead code)
}

// vtable 0x48e7c8
export class CCDAudio {
    /** MCI-play the current CD track; close device on failure */
    play(unused: any): any { return sub_460990(this, unused); }
    /** MCI-stop CD playback; close device on failure */
    stop(): any { return sub_460a91(this); }
    /** Empty 4-argument handler, no callers found (likely device notify callback) */
    onDeviceCallback(handle: any, msg: any, param1: any, param2: any): any { return sub_460ae4(this, handle, msg, param1, param2); }
    vt0(...args: any[]): any { return (this as any).play(...args); }   // call sites not yet resolved
    vt4(...args: any[]): any { return (this as any).stop(...args); }   // call sites not yet resolved
}

// vtable 0x48e7f4
export class CRefItem_48e7f4 extends CRefItem {
    destroy(flags: any): any { return sub_4614c0(this, flags); }
}

// vtable 0x4911bc
export class CAIPlayer extends CPlayer {
    onAddedToWorld(): any { return sub_462480(this); }
    onTimerEvent(eventCode: any): any { return sub_462590(this, eventCode); }
    getPlayerNumber(): any { return sub_462940(this); }
    /** Scan growing square rings around the unit for a rival business to target. */
    searchBusinessTargetNear(unit: any): any { return sub_461781(this, unit); }
    /** Return first owned active non-Cadillac unit with no current command. */
    findIdleUnit(): any { return sub_461b05(this); }
    /** Post a recruit command for unit type 0 (thug) on the HQ. */
    recruitThug(): any { return sub_461b80(this); }
    /** Post a recruit command on the HQ for the type chosen by chooseRecruitType. */
    recruitBestUnit(): any { return sub_461c40(this); }
    /** Give orders to every idle owned unit via assignUnitOrder. */
    orderIdleUnits(): any { return sub_461ca8(this); }
    /** Carry out plan flags: recruit best/thug if HQ idle, then open a business. */
    executePlan(): any { return sub_461f24(this); }
    /** Recompute AI plan flags and target unit/player from strength, cash and income. */
    updatePlan(): any { return sub_4620d7(this); }
    /** Open the best affordable business in the empty owned building nearest the HQ. */
    openBusinessNearHq(): any { return sub_461e10(this); }
    /** Order a unit to attack targets, hunt businesses, or return to the HQ. */
    assignUnitOrder(unit: any): any { return sub_4618d0(this, unit); }
    /** Pick the most expensive affordable business type fitting building and AI personality. */
    chooseBusinessType(building: any): any { return sub_461d40(this, building); }
    /** Post a command setting bribe shares from AI parameters 5..9. */
    applyBribeAllocation(): any { return sub_4623e4(this); }
    /** Sum unit strength weights for a player's units; output thug count and salaries. */
    measureArmyStrength(player: any, thugCountOut: any, salaryTotalOut: any): any { return sub_461f88(this, player, thugCountOut, salaryTotalOut); }
    /** If cell holds a non-allied rival business, 50% chance to send unit against it. */
    tryTargetBusinessAt(cell: any, unit: any): any { return sub_461690(this, cell, unit); }
    /** Return a rival non-Cadillac unit within 30 cells of the HQ, or null. */
    findIntruderNearHq(): any { return sub_462028(this); }
    /** Choose the best recruitable unit type available from current favours. */
    chooseRecruitType(): any { return sub_461bd7(this); }
    /** Set an AI tuning parameter (+0x210[index]). */
    setAiParam(index: any, value: any): any { return sub_462460(this, index, value); }
    /** Overwrite AI tuning parameters according to the difficulty level. */
    applyDifficulty(level: any): any { return sub_4626b5(this, level); }
    vt12c(...args: any[]): any { return (this as any).recruitBestUnit(...args); }   // call sites not yet resolved
    vt130(...args: any[]): any { return (this as any).orderIdleUnits(...args); }   // call sites not yet resolved
    vt134(...args: any[]): any { return (this as any).executePlan(...args); }   // call sites not yet resolved
    vt154(...args: any[]): any { return (this as any).findIntruderNearHq(...args); }   // call sites not yet resolved
    vt158(...args: any[]): any { return (this as any).chooseRecruitType(...args); }   // call sites not yet resolved
}

// vtable 0x49137c
export class CNetMsg_49137c extends CNetMsgBase {
    isEpisodeEndMet(world: any): any { return sub_463610(this, world); }
    isVictoryFor(player: any): any { return sub_463650(this, player); }
}

// vtable 0x4913a0
export class CNetMsg_4913a0 extends CNetMsgBase {
    isEpisodeEndMet(..._args: any[]): any { return sub_463814(); }   // not ported (dead code)
    isVictoryFor(..._args: any[]): any { return sub_463887(); }   // not ported (dead code)
}

// vtable 0x4913ac
export class CNetMsg_4913ac extends CNetMsgBase {
    isEpisodeEndMet(world: any): any { return sub_4638d0(this, world); }
    isVictoryFor(player: any): any { return sub_463960(this, player); }
}

// vtable 0x4913b8
export class CNetMsg_4913b8 extends CNetMsgBase {
    isEpisodeEndMet(world: any): any { return sub_4639b0(this, world); }
    isVictoryFor(player: any): any { return sub_463a07(this, player); }
}

// vtable 0x4913c4
export class CNetMsg_4913c4 extends CNetMsgBase {
    isEpisodeEndMet(world: any): any { return sub_463a40(this, world); }
    isVictoryFor(player: any): any { return sub_463ac0(this, player); }
}

// vtable 0x4913d0
export class CNetMsg_4913d0 extends CNetMsgBase {
    isEpisodeEndMet(world: any): any { return sub_463b04(this, world); }
    isVictoryFor(player: any): any { return sub_463b74(this, player); }
}

// vtable 0x4913dc
export class CNetMsg_4913dc extends CNetMsgBase {
    isEpisodeEndMet(world: any): any { return sub_463bc3(this, world); }
    isVictoryFor(player: any): any { return sub_463c80(this, player); }
}

// vtable 0x4913e8
export class CNetMsg_4913e8 extends CNetMsgBase {
    isEpisodeEndMet(world: any): any { return sub_463cd8(this, world); }
    isVictoryFor(player: any): any { return sub_463db8(this, player); }
}

// vtable 0x4913f4
export class CNetMsg_4913f4 extends CNetMsgBase {
    isEpisodeEndMet(..._args: any[]): any { return sub_463e07(); }   // not ported (dead code)
    isVictoryFor(..._args: any[]): any { return sub_463ec0(); }   // not ported (dead code)
}

// vtable 0x49140c
export class CNetMsg_49140c extends CNetMsgBase {
    isEpisodeEndMet(world: any): any { return sub_463f97(this, world); }
    isVictoryFor(player: any): any { return sub_464010(this, player); }
}

// vtable 0x49f26c
export class CDSoundStream {
    onTimerTick(..._args: any[]): any { return sub_4688e0(); }   // not ported (dead code)
    destroy(..._args: any[]): any { return sub_468d90(); }   // not ported (dead code)
    stop(..._args: any[]): any { return sub_468670(); }   // not ported (dead code)
    play(..._args: any[]): any { return sub_468716(); }   // not ported (dead code)
    vt0(...args: any[]): any { return (this as any).onTimerTick(...args); }   // call sites not yet resolved
    vt4(...args: any[]): any { return (this as any).destroy(...args); }   // call sites not yet resolved
    vt8(...args: any[]): any { return (this as any).stop(...args); }   // call sites not yet resolved
    vtc(...args: any[]): any { return (this as any).play(...args); }   // call sites not yet resolved
}
