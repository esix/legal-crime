// CAddPlayerControl — vtable 0x4760d0, base CControl 0x475ec4, size 0x78, factory id 2 (create player)
// (ControlsCommands.md §2.4). Fields: +0x10 int16 player id, +0x12 int8 player kind,
// +0x13 char[0x65] player name (Int8Array(101), NUL-terminated).
// <imports>
import { localRef, ref } from "../runtime/mem.js";
import { CAIPlayer, CCharacter, CControl, CHotelHQ, CLocalPlayer, CPlayer, setClass } from "./classes.ts";
import { strcpy } from "./crt.js";
import { isNetPlayerStatusNegative } from "./free_407e51.js";
// </imports>

// vtable 0x4760d0
export class CAddPlayerControl extends CControl {
    // Original: sub_404091 at 0x404091
    // vtable slot +0x50 (type id). ecx not read (arg1 per Q1: vtable-slot target, _conventions.md §7a); no stack
    // inputs. Returns al only.
    getFactoryId() {
      return 2;
    }

    // Original: sub_404098 at 0x404098
    // vtable slot +0x2c (Execute); thiscall (this, event), ret 4 (0x404221). s0 is never read.
    // the world pointer is re-read through them at every use.
    onTimerEvent(eventCode: any) {
      // [ebp-0x14]: dword local, written by sub_43bdb7 only on its success path (`mov [edx], ecx` @0x43be73)
      const startPosRef = localRef(0);
      if (!this.world.pickFreeStartPosition(startPosRef)) {
        return 1;
      }
      const localNum = this.world.getLocalPlayerNumber();
      const zf = (localNum & 0xffff) === (this.createdPlayerId & 0xffff);
      // je +2
      const isLocal = zf ? 1 : 0;
      // UNVERIFIED: when the equal branch finds createdPlayerKind (+0x12) neither 0 nor 1, the original leaves esi = the
      // caller's esi (never written in this function before 0x404118) and uses it below. Ported as 0.
      let player: any = 0;
      if (!zf) {
        let obj: any = new CPlayer();
        const playerId = this.createdPlayerId;
        const gameWorld = this.world;
        const money = gameWorld.getStartingMoney();          // plain `ret`: no slot
        obj = obj.initPlayer(money, gameWorld, playerId);
        player = obj;
        this.world.registerObject(player);
      } else {
        if (this.createdPlayerKind === 0) {
          let obj: any = new CLocalPlayer();
          const playerId = this.createdPlayerId;       // int16 widened push, forwarded to sub_4305a0
          const gameWorld = this.world;
          const money = gameWorld.getStartingMoney();
          obj = obj.initLocalPlayer(money, gameWorld, playerId);
          player = obj;
          this.world.registerObject(player);
        } else if (this.createdPlayerKind === 1) {
          let obj: any = new CAIPlayer();
          const playerId = this.createdPlayerId;       // int16 widened push, forwarded to sub_4305a0
          const gameWorld = this.world;
          const money = gameWorld.getStartingMoney();
          obj = obj.initAIPlayer(money, gameWorld, playerId);
          player = obj;
          this.world.registerObject(player);
        }
        if (!this.world.getLocalPlayer()) {
          if (this.createdPlayerKind === 0) {
            this.world.setLocalPlayer(player);
          }
        }
      }
      // push dword [ebx+0x10] (int16 widened push; sub_408ca0 -> sub_41ad91 -> sub_444a21
      //                     reads `word [ebp+8]` @0x444a29); call sub_408ca0 (cdecl); add esp, 4
      const netStatus = isNetPlayerStatusNegative(this.createdPlayerId);
      if ((netStatus & 0xffff) !== 0) {
        this.world.schedulePlayerTimeoutCommand(player);
      }
      if (this.createdPlayerKind === 0) {
        player.setName(this.createdPlayerName);
      } else {
        const randomName = this.world.pickUniqueRandomName(6, 0);
        player.setName(randomName);
      }
      let obj = new CHotelHQ().initHotelHQ(this.world, startPosRef.get(), player);
      this.world.registerObject(obj);
      let firstUnit = new CCharacter();
      const firstCell = this.world.findFreeRoadCellNearObject(obj);
      firstUnit = firstUnit.initCharacter(this.world, firstCell, 0, player);
      this.world.registerObject(firstUnit);
      let secondUnit = new CCharacter();
      const secondCell = this.world.findFreeRoadCellNearObject(obj);
      secondUnit = secondUnit.initCharacter(this.world, secondCell, 1, player);
      this.world.registerObject(secondUnit);
      if (isLocal !== 0) {
        this.world.markEpisodeLoaded();
      }
      return 1;
    }

    // Original: sub_4042c6 at 0x4042c6
    // vtable slot +0x4c (Write); thiscall (this, stream), ret 4 (0x4042f2).
    writeToStream(stream: any) {
      // push dword [esi+0x10] (int16 widened push; stream +0x0c reads `movsx word [ebp+8]`
      //                     @0x405457); ecx = ebx; call [vt+0xc]
      stream.writeInt16(this.createdPlayerId);
      // push dword [esi+0x12] (int8 widened push; stream +0x08 reads `movsx byte [ebp+8]`
      //                     @0x405407); ecx = ebx; call [vt+8]
      stream.writeInt8(this.createdPlayerKind);
      return stream.writeString(this.createdPlayerName);
    }

    // Original: sub_4042f5 at 0x4042f5
    // vtable slot +0x48 (Read); thiscall (this, stream), ret 4 (0x404323).
    readFromStream(stream: any) {
      stream.readInt16(ref(this, 'field_0x10'));
      stream.readInt8(ref(this, 'field_0x12'));
      // string into char[0x65]
      return stream.readString(this.createdPlayerName);
    }

    // Original: sub_404326 at 0x404326
    // factory default ctor (fastcall, ecx = this), plain `ret` (0x404351).
    /** Default constructor (CAddPlayerControl). */
    initAddPlayerControlDefault(): any {
      this.initFactoryObject();                       // CFactoryObject ctor
      setClass(this, CControl);                // CControl, inlined
      setClass(this, CAddPlayerControl);
      this.createdPlayerId = 0;
      const zero = 0;
      this.createdPlayerKind = zero;
      this.createdPlayerName[0] = zero;
      return this;
    }

    // Original: sub_404352 at 0x404352
    // ctor: thiscall (this, id, kind, name), ret 0xc (0x40438c).
    /** Constructor (CAddPlayerControl). */
    initAddPlayerControl(id: number, kind: number, name: any): any {
      this.initFactoryObject();                       // CFactoryObject ctor
      setClass(this, CControl);                // CControl, inlined
      setClass(this, CAddPlayerControl);
      this.createdPlayerId = (id << 16) >> 16;
      this.createdPlayerKind = (kind << 24) >> 24;
      // UNVERIFIED: original can overflow createdPlayerName (+0x13) (char[0x65]) here (X8, strcpy with no length limit).
      strcpy(this.createdPlayerName, name);
      return this;
    }
}

