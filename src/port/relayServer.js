// The relay server's pools of game sessions and player nodes.
// <imports>
import { G } from "../runtime/globals.js";
import { int16 } from "../runtime/mem.js";
import { crtVecCtor } from "./crt.js";
// </imports>

// Original: sub_4423c0 at 0x4423c0
// Only the low 16 bits of the index are used. Index -1: returns the first element of G.data_4a1978
// (CRelayGame[1000]) whose use state is 0, or 0 if none. Otherwise returns G.data_4a1978[index] for
// 0 <= index < 1000, else 0.
/** Returns the game session at index, or the first free one for index -1, else 0. */
export function getGameSession(index) {
  const idx = int16(index);
  if (idx === -1) {
    let i = 0;
    do {
      const session = G.data_4a1978[i];
      const useState = session.getUseState();
      if (useState === 0) {
        return session;
      }
      i = (i + 1) & 0xffff;
    } while (i < 0x3e8);
    return 0;
  }
  if (idx < 0) {
    return 0;
  }
  if (idx >= 0x3e8) {
    return 0;
  }
  return G.data_4a1978[idx];
}

// Original: sub_442423 at 0x442423
/** Returns the first unused game session, or 0. */
export function findFreeGameSession() {
  return getGameSession(-1);
}

// Original: sub_442840 at 0x442840
/** Static initializer: constructs the 1000 game session slots. */
export function initGameSessionPool() {
  return crtVecCtor(G.data_4a1978, 0x8c, 0x3e8, (game) => game.initPoolEntry(), 0);
}

// Original: sub_4428f0 at 0x4428f0
/** Returns the first free player node in the pool of 1000, or 0. */
export function findFreePlayerNode() {
  let i = 0;
  do {
    const node = G.data_4c3c58[(i << 16) >> 16];
    const state = node.getState();
    if (state === 0) {
      return node;
    }
    i = (i + 1) & 0xffff;
  } while (i < 0x3e8);
  return 0;
}

// Original: sub_442b26 at 0x442b26
/** Static initializer: constructs the 1000 player node slots. */
export function initPlayerNodePool() {
  return crtVecCtor(G.data_4c3c58, 0x80, 0x3e8, (player) => player.initPoolEntry(), 0);
}
