// The in-game help window with the episode tips. The window object's fields are still named by offset:
// +0x0 HelpWin.bmp surface, +0x4 page mode (0 first, 1 middle, 2 last), +0x8 title,
// +0x108 hovered button, +0x10c current tip index.
// <imports>
import { G } from "../runtime/globals.ts";
// </imports>

// The episode files whose TIPTEXT sections fill G.helpTipLines (one row per file). Table at 0x49198c.
const EPISODE_FILE_NAME_PTRS: string[] = [
  "episode\\ep1.epi", "episode\\ep2.epi", "episode\\ep3.epi", "episode\\ep4.epi", "episode\\ep5.epi", "episode\\ep6.epi", "episode\\ep7.epi", "episode\\ep8.epi", "episode\\ep9.epi", "episode\\ep10.epi", "episode\\ep11.epi",
  "episode\\ep12.epi", "episode\\ep13.epi", "episode\\ep14.epi", "episode\\ep15.epi", "episode\\ep16.epi", "episode\\ep17.epi", "episode\\ep18.epi", "episode\\ep19.epi", "episode\\ep20.epi", "episode\\ep21.epi", "episode\\ep22.epi",
];
