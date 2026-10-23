// CAddEpisodePlayerControl — vtable 0x47613c, base CAddPlayerControl 0x4760d0, size 0x80 (create player, extended)
// (ControlsCommands.md §2.5). Own fields: +0x78 int32 flag, +0x7c int16, +0x7e int16.
// Read/Write/type-id slots are inherited from CAddPlayerControl (sub_4042f5 / sub_4042c6 / sub_404091).
// <imports>
import { localRef } from "../runtime/mem.js";
import { CAIPlayer, CCharacter, CAddPlayerControl, CHotelHQ, CLocalPlayer, CPlayerEliminatedCondition, CPlayer, setClass } from "./classes.ts";
import { isNetPlayerStatusNegative } from "./free_407e51.js";
// </imports>

// vtable 0x47613c
export class CAddEpisodePlayerControl extends CAddPlayerControl {
    // Original: sub_4043d0 at 0x4043d0
    // vtable slot +0x2c (Execute); thiscall (this, event), ret 4 (0x40457d). s0 is never read.
    // the world pointer is re-read through them at every use.
    onTimerEvent(eventCode: number) {
      // [ebp-0x18]: dword local, written by sub_43bdb7 only on its success path (`mov [edx], ecx` @0x43be73)
      const startPosRef = localRef(0);
      if (!this.world.pickFreeStartPosition(startPosRef)) {
        return 1;
      }
      const localNum = this.world.getLocalPlayerNumber();
      // esi is first written at 0x404435 / 0x4045af / 0x4045ed. A byte createdPlayerKind (+0x12) that is neither 0 nor 1 (which would
      // leave the caller's esi) cannot occur: vtable 0x47613c is stored only by this class's ctor sub_404390 (0x4043a6,
      // the image's only reference to it), whose only callers 0x467311 / 0x467350 (sub_4670a5) pass kind 0 (0x46730b)
      // or 1 (0x46734a), stored at 0x404376 by sub_404352. Each instance goes straight to sub_43b297 (0x467364), which
      // runs slot +0x20 (sub_4028c0: +0x8 only), +0x60 (sub_4055e7: empty), +0x64 (sub_403440: returns 1) and then this
      // slot (0x43b2f5), so createdPlayerKind (+0x12) still holds the ctor value here. The 0 below is never observed.
      let player: any = 0;
      if ((localNum & 0xffff) !== (this.createdPlayerId & 0xffff)) {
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
      player.setName(this.createdPlayerName);
      // push dword [ebx+0x7e] (int16 widened push reading 2 bytes past the 0x80-byte object;
      //                     slot +0x94 = sub_432c20 reads only `word [ebp+8]` @0x432c27); ecx = esi; call [vt+0x94]
      player.setEpisodeId(this.episodeFileId);
      const difficulty = this.aiDifficulty;
      if (difficulty > 0) {
        // low word = aiDifficulty (+0x7c), high word = high half of esi from 0x40446b
        //                     ecx = esi; call [vt+0x160]. CAIPlayer sub_4626b5 reads only `word [ebp+8]` (0x4626bb).
        // UNVERIFIED: the CPlayer (0x488858) and CLocalPlayer (0x488f5c) vtables have 72 slots (last +0x11c), so slot
        // +0x160 lies past them: the image dwords there are 0x217 (0x4889b8) and 0xf0f2e0e5 (0x4890bc), not code, so the
        // original faults on this call. JS faults too (vtable[0x160] is undefined). CLocalPlayer never gets here:
        // aiDifficulty (+0x7c) and createdPlayerKind (+0x12) come from the same .epi word ([ebp-0x27e]: 0x4672d3 selects kind 0 iff it is 0), so
        // cx > 0 implies createdPlayerKind (+0x12) == 1. CPlayer gets here only if world +0x18a != createdPlayerId (+0x10) (always 1: push 1 @0x46730d /
        // 0x46734c) for an .epi PLAYER line with a positive second number; whether that occurs depends on +0x18a at
        // load time (0x43a771 / 0x43a77c / 0x43b5c9), i.e. on the network role.
        player.applyDifficulty(difficulty);
      }
      if (this.spawnsStartingHq !== 0) {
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
      } else {
        player.setBribePanelEnabled(0);
        let obj = new CPlayerEliminatedCondition().initPlayerEliminatedCondition(player);
        this.world.addVictoryCondition(obj);
      }
      return 1;
    }

    // Original: sub_404c60 at 0x404c60
    // vtable slot +0x6c; fastcall (ecx = this), plain `ret` (0x404c71). Returns ax only (word [this+0x7e]);
    // the upper 16 bits of eax are the upper half of `this` (0x404c67: eax = this).
    /** Returns the episode-file player id (+0x7e) assigned to the created player. */
    getEpisodePlayerId() {
      return this.episodeFileId;
    }

    // Original: sub_404390 at 0x404390
    // ctor: thiscall (this, id, kind, name, a5, a6, a7), ret 0x18 (0x4043c6).
    /** Constructor (CAddEpisodePlayerControl). */
    initAddEpisodePlayerControl(id: number, kind: number, name: Uint8Array, a5: number, a6: number, a7: number): any {
      this.initAddPlayerControl(id, kind, name);
      setClass(this, CAddEpisodePlayerControl);
      this.spawnsStartingHq = a5 | 0;
      this.aiDifficulty = (a6 << 16) >> 16;
      this.episodeFileId = (a7 << 16) >> 16;
      return this;
    }
}
