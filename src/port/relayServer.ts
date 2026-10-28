// The relay server's pools of game sessions and player nodes. The game never runs the relay server (CRelayGame,
// CRelayPlayer and CTcpClientConnection are dead code); only these two static initializers run, at boot (host
// winmain), and the objects they construct stay reachable from G.
// <imports>
import { G } from "../runtime/globals.ts";
import { crtVecCtor } from "./crt.ts";
// </imports>
import type { CRelayGame, CRelayPlayer } from "./classes.ts";

// Original: sub_442840 at 0x442840
/** Static initializer: constructs the 1000 game session slots. */
export function initGameSessionPool(): CRelayGame[] {
  return crtVecCtor(G.relayGamePool, 0x8c, 0x3e8, (game: CRelayGame) => game.initPoolEntry(), 0);
}

// Original: sub_442b26 at 0x442b26
/** Static initializer: constructs the 1000 player node slots. */
export function initPlayerNodePool(): CRelayPlayer[] {
  return crtVecCtor(G.relayPlayerPool, 0x80, 0x3e8, (player: CRelayPlayer) => player.initPoolEntry(), 0);
}
