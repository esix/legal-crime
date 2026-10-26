// Control that creates a player from an episode file (extends CAddPlayerControl): makes a remote, local or AI
// player, optionally with a starting hotel HQ and two characters, and applies the AI difficulty.
// Original: vtable 0x47613c, size 0x80.
// <imports>
import { localRef } from "../runtime/mem.js";
import { isNetPlayerStatusNegative } from "./app.js";
import { CAIPlayer, CAddPlayerControl, CCharacter, CHotelHQ, CLocalPlayer, CPlayer, CPlayerEliminatedCondition, setClass } from "./classes.ts";
// </imports>

export class CAddEpisodePlayerControl extends CAddPlayerControl {
    // Original: sub_4043d0 at 0x4043d0
    // vtable slot +0x2c (Execute); eventCode is never read.
    onTimerEvent(eventCode: number) {
      // written by pickFreeStartPosition only on its success path
      const startPosRef = localRef(0);
      if (!this.world.pickFreeStartPosition(startPosRef)) {
        return 1;
      }
      const localNum = this.world.getLocalPlayerNumber();
      // A createdPlayerKind that is neither 0 nor 1 (which would leave player stale in the original) cannot occur:
      // this class is only constructed by the episode loader, which passes kind 0 or 1, and each instance is
      // executed right away, so createdPlayerKind still holds the ctor value here. The 0 below is never observed.
      let player: any = 0;
      if ((localNum & 0xffff) !== (this.createdPlayerId & 0xffff)) {
        let obj: any = new CPlayer();
        const playerId = this.createdPlayerId;
        const gameWorld = this.world;
        const money = gameWorld.getStartingMoney();
        obj = obj.initPlayer(money, gameWorld, playerId);
        player = obj;
        this.world.registerObject(player);
      } else {
        if (this.createdPlayerKind === 0) {
          let obj: any = new CLocalPlayer();
          const playerId = this.createdPlayerId;
          const gameWorld = this.world;
          const money = gameWorld.getStartingMoney();
          obj = obj.initLocalPlayer(money, gameWorld, playerId);
          player = obj;
          this.world.registerObject(player);
        } else if (this.createdPlayerKind === 1) {
          let obj: any = new CAIPlayer();
          const playerId = this.createdPlayerId;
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
      // the id is read as a 16-bit value down the call chain
      const netStatus = isNetPlayerStatusNegative(this.createdPlayerId);
      if ((netStatus & 0xffff) !== 0) {
        this.world.schedulePlayerTimeoutCommand(player);
      }
      player.setName(this.createdPlayerName);
      // the original pushes a dword at +0x7e, 2 bytes past the 0x80-byte object; setEpisodeId reads only the low word
      player.setEpisodeId(this.episodeFileId);
      const difficulty = this.aiDifficulty;
      if (difficulty > 0) {
        // CAIPlayer.applyDifficulty reads only the low word.
        // UNVERIFIED: the CPlayer and CLocalPlayer vtables have 72 slots (last +0x11c), so this slot (+0x160) lies
        // past them and the original faults on this call; JS faults too (the method is undefined). CLocalPlayer never
        // gets here: aiDifficulty and createdPlayerKind come from the same .epi word (kind 0 iff it is 0), so
        // difficulty > 0 implies kind 1. CPlayer gets here only if the local player number != createdPlayerId for an
        // .epi PLAYER line with a positive second number; whether that occurs depends on the local player number at
        // load time, i.e. on the network role.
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
    // vtable slot +0x6c. The original returns only a 16-bit value (the upper half of the register is garbage).
    /** Returns the episode-file player id assigned to the created player. */
    getEpisodePlayerId() {
      return this.episodeFileId;
    }

    // Original: sub_404390 at 0x404390
    /** Constructor (CAddEpisodePlayerControl). */
    initAddEpisodePlayerControl(id: number, kind: number, name: string, startsWithHq: number, aiLevel: number, episodeId: number): any {
      this.initAddPlayerControl(id, kind, name);
      setClass(this, CAddEpisodePlayerControl);
      this.spawnsStartingHq = startsWithHq | 0;
      this.aiDifficulty = (aiLevel << 16) >> 16;
      this.episodeFileId = (episodeId << 16) >> 16;
      return this;
    }
}
