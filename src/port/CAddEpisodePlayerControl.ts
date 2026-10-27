// Control that creates a player from an episode file (extends CAddPlayerControl): makes a remote, local or AI
// player, optionally with a starting hotel HQ and two characters, and applies the AI difficulty.
// Original: vtable 0x47613c, size 0x80.
// <imports>
import { isNetPlayerStatusNegative } from "./app.ts";
import { CAIPlayer, CAddPlayerControl, CCharacter, CHotelHQ, CLocalPlayer, CPlayer, CPlayerEliminatedCondition, setClass } from "./classes.ts";
// </imports>

export class CAddEpisodePlayerControl extends CAddPlayerControl {
    declare spawnsStartingHq: number;
    declare aiDifficulty: number;
    declare episodeFileId: number;

    // Original: sub_4043d0 at 0x4043d0
    // vtable slot +0x2c (Execute); eventCode is never read.
    onTimerEvent(eventCode: number) {
      const startPos = this.world.pickFreeStartPosition();
      if (startPos === null) {
        return 1;
      }
      const localNum = this.world.getLocalPlayerNumber();
      // A createdPlayerKind that is neither 0 nor 1 (which would leave player stale in the original) cannot occur:
      // this class is only constructed by the episode loader, which passes kind 0 or 1, and each instance is
      // executed right away, so createdPlayerKind still holds the ctor value here. The 0 below is never observed.
      let player: CPlayer | 0 = 0;
      if ((localNum & 0xffff) !== (this.createdPlayerId & 0xffff)) {
        const obj = new CPlayer();
        const playerId = this.createdPlayerId;
        const gameWorld = this.world;
        const money = gameWorld.getStartingMoney();
        player = obj.initPlayer(money, gameWorld, playerId);
        this.world.registerObject(player);
      } else {
        if (this.createdPlayerKind === 0) {
          const obj = new CLocalPlayer();
          const playerId = this.createdPlayerId;
          const gameWorld = this.world;
          const money = gameWorld.getStartingMoney();
          player = obj.initLocalPlayer(money, gameWorld, playerId);
          this.world.registerObject(player);
        } else if (this.createdPlayerKind === 1) {
          const obj = new CAIPlayer();
          const playerId = this.createdPlayerId;
          const gameWorld = this.world;
          const money = gameWorld.getStartingMoney();
          player = obj.initAIPlayer(money, gameWorld, playerId);
          this.world.registerObject(player);
        }
        if (!this.world.getLocalPlayer()) {
          if (this.createdPlayerKind === 0) {
            this.world.setLocalPlayer(player as CLocalPlayer);   // kind 0 made a CLocalPlayer above
          }
        }
      }
      const newPlayer = player as CPlayer;   // never 0, see above
      // the id is read as a 16-bit value down the call chain
      const netStatus = isNetPlayerStatusNegative(this.createdPlayerId);
      if ((netStatus & 0xffff) !== 0) {
        this.world.schedulePlayerTimeoutCommand(newPlayer);
      }
      newPlayer.setName(this.createdPlayerName);
      // the original pushes a dword at +0x7e, 2 bytes past the 0x80-byte object; setEpisodeId reads only the low word
      newPlayer.setEpisodeId(this.episodeFileId);
      const difficulty = this.aiDifficulty;
      if (difficulty > 0) {
        // CAIPlayer.applyDifficulty reads only the low word.
        // UNVERIFIED: the CPlayer and CLocalPlayer vtables have 72 slots (last +0x11c), so this slot (+0x160) lies
        // past them and the original faults on this call; JS faults too (the method is undefined). CLocalPlayer never
        // gets here: aiDifficulty and createdPlayerKind come from the same .epi word (kind 0 iff it is 0), so
        // difficulty > 0 implies kind 1. CPlayer gets here only if the local player number != createdPlayerId for an
        // .epi PLAYER line with a positive second number; whether that occurs depends on the local player number at
        // load time, i.e. on the network role.
        (newPlayer as CAIPlayer).applyDifficulty(difficulty);
      }
      if (this.spawnsStartingHq !== 0) {
        const hq = new CHotelHQ().initHotelHQ(this.world, startPos, newPlayer);
        this.world.registerObject(hq);
        let firstUnit = new CCharacter();
        const firstCell = this.world.findFreeRoadCellNearObject(hq);
        firstUnit = firstUnit.initCharacter(this.world, firstCell, 0, newPlayer);
        this.world.registerObject(firstUnit);
        let secondUnit = new CCharacter();
        const secondCell = this.world.findFreeRoadCellNearObject(hq);
        secondUnit = secondUnit.initCharacter(this.world, secondCell, 1, newPlayer);
        this.world.registerObject(secondUnit);
      } else {
        newPlayer.setBribePanelEnabled(0);
        const condition = new CPlayerEliminatedCondition().initPlayerEliminatedCondition(newPlayer);
        this.world.addVictoryCondition(condition);
      }
      return 1;
    }

    // Original: sub_404390 at 0x404390
    /** Constructor (CAddEpisodePlayerControl). */
    initAddEpisodePlayerControl(id: number, kind: number, name: string, startsWithHq: number, aiLevel: number, episodeId: number): this {
      this.initAddPlayerControl(id, kind, name);
      setClass(this, CAddEpisodePlayerControl);
      this.spawnsStartingHq = startsWithHq | 0;
      this.aiDifficulty = (aiLevel << 16) >> 16;
      this.episodeFileId = (episodeId << 16) >> 16;
      return this;
    }
}
