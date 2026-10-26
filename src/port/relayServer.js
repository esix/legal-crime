// The relay server's pools of game sessions and player nodes.
// <imports>
import { G } from "../runtime/globals.js";
import { crtVecCtor } from "./crt.js";
// </imports>

// Original: sub_442840 at 0x442840
/** Static initializer: constructs the 1000 game session slots. */
export function initGameSessionPool() {
  return crtVecCtor(G.data_4a1978, 0x8c, 0x3e8, (game) => game.initPoolEntry(), 0);
}

// Original: sub_442b26 at 0x442b26
/** Static initializer: constructs the 1000 player node slots. */
export function initPlayerNodePool() {
  return crtVecCtor(G.data_4c3c58, 0x80, 0x3e8, (player) => player.initPoolEntry(), 0);
}
