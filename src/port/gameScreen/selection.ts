// Game screen selection: selecting and deselecting objects, cycling through the selectable objects, and dropping
// changed objects from the selection and the unit groups.
// <imports>
import { G } from "../../runtime/globals.ts";
import { byteN, int16, ult } from "../../runtime/mem.ts";
import { CURSOR } from "../classes.ts";
import { LIST_INSERT, LIST_OP, NOTIFY, UNIT_TYPE, WORLD_LIST } from "../ids.ts";
import { appendErrorLog } from "../textLog.ts";
import { centerViewOnCell } from "./mapView.ts";
// </imports>
import type { CCharacter, CGameScreen, CMapObject } from "../classes.ts";

// Original: sub_4146e0 at 0x4146e0
// Also resets selectedGroupNumber to -1.
/** Empties the selection list (deselecting each object), then selects the object alone if non-null. */
export function selectOnly(screen: CGameScreen, object: CMapObject | 0) {
  const selection = screen.selectionList;
  let retVal = selection.seek(LIST_OP.FIRST, 0);
  let selected = retVal;
  if (selected !== 0) {
    do {
      selected.setSelected(0);
      selection.removeCurrent();
      retVal = selection.seek(LIST_OP.FIRST, 0);
      selected = retVal;
    } while (selected !== 0);
  }
  if (object !== 0) {
    object.setSelected(1);
    retVal = screen.selectionList.insert(LIST_INSERT.BACK, object);
  }
  screen.selectedGroupNumber = -1;
  return retVal;
}

// Original: sub_409b84 at 0x409b84
// Toggles the object's membership in the selection list.
/** Adds the object to the selection list or removes it if already selected. */
export function toggleObjectSelection(screen: CGameScreen, object: CCharacter) {
  const selection = screen.selectionList;
  let selected = selection.seek(LIST_OP.FIRST, 0);
  if (selected !== 0 && object !== selected) {
    do {
      selected = selection.seek(LIST_OP.NEXT, 0);
    } while (selected !== 0 && object !== selected);
  }
  if (selected === 0) {
    object.setSelected(1);
    screen.selectionList.insert(LIST_INSERT.BACK, object);
  } else {
    object.setSelected(0);
    screen.selectionList.removeCurrent();
  }
  screen.selectedGroupNumber = -1;
  return screen;
}

// Original: sub_4144e2 at 0x4144e2
/** Removes the object from the selection list if present, resetting state when it becomes empty. */
export function deselectObject(screen: CGameScreen, object: CCharacter) {
  const selList = screen.selectionList;
  let item = selList.seek(LIST_OP.FIRST, 0);
  if (item !== 0 && object !== item) {
    do {
      item = selList.seek(LIST_OP.NEXT, 0);
    } while (item !== 0 && object !== item);
  }
  if (item === 0) {
    return 0;                                         // the last list call's result
  }
  object.setSelected(0);
  screen.selectionList.removeCurrent();
  // selection count
  const count = screen.selectionList.items.getCount();
  if (int16(count) >= 1) {
    return count;
  }
  screen.armedCommand = -1;
  return G.app.setCursor(CURSOR.ARROW);
}

// Original: sub_4143e8 at 0x4143e8
// flags is tested in its low byte and in its second byte.
/** On object-change message: drops it from selection/groups by flags and may notify the network. */
export function handleObjectNotification(screen: CGameScreen, flags: number, object: any) {
  let retVal: any = flags;
  if ((retVal & 0x48) !== 0) {                          // NOTIFY.UNIT_REMOVED | NOTIFY.BUILDING_DESTROYED
    deselectObject(screen, object);
    retVal = flags;
    if ((retVal & NOTIFY.UNIT_REMOVED) !== 0) {
      let groupOffset = 0;                                  // byte offset into unitGroups
      do {
        const group = screen.unitGroups[(groupOffset / 0x14) | 0];
        let member = group.seek(LIST_OP.FIRST, 0);
        retVal = member;
        if (member !== 0) {
          do {
            if (member === object) {
              const groupIdx = (groupOffset / 0x14) | 0;
              const hitGroup = screen.unitGroups[groupIdx];
              return hitGroup.removeCurrent();
            }
            member = group.seek(LIST_OP.NEXT, 0);
            retVal = member;
          } while (member !== 0);
        }
        groupOffset = groupOffset + 0x14;
      } while (ult(groupOffset, 0xc8));
    }
  }
  if ((byteN(flags, 1) & 0x10) !== 0) {                // NOTIFY.PLAYER_ELIMINATED (0x1000)
    screen.notifyFlag910 = 1;
    retVal = G.app.getCommObject();
    const comm = retVal;
    if (comm !== 0) {
      const playerNumber = object.getPlayerNumber();
      retVal = comm.deactivatePlayer(playerNumber);
    }
  }
  return retVal;
}

// Original: sub_414855 at 0x414855
// Selects the next eligible object of WORLD_LIST.LOCAL_CHARACTERS after the current selection (wrapping around
// once), and centres the view on it.
/** Selects the next eligible object after the current selection (wrapping) and centres on it. */
export function selectNextObject(screen: CGameScreen) {
  let passedCurrent = 0;
  let wrapped = 0;
  let found = 0;
  if (screen.isSyncWindowShown !== 0) {
    return screen;
  }
  if (screen.isBannerShown !== 0) {
    return screen;
  }
  let current = screen.selectionList.seek(LIST_OP.FIRST, 0);
  if (current !== 0) {
    let keep = false;
    if (current.isMobileObject() !== 0) {
      const owner = current.getOwner();
      const localPlayer = screen.world.getLocalPlayer();
      if (owner === localPlayer) {
        if (current.isAlive() !== 0) {
          keep = true;
        }
      }
    }
    if (!keep) {
      current = 0;
      passedCurrent = 1;
    }
  } else {
    passedCurrent = 1;
  }
  const list = screen.world.getCategoryList(WORLD_LIST.LOCAL_CHARACTERS);
  let candidate = list.seek(LIST_OP.FIRST, 0);
  if (candidate !== 0 && passedCurrent === 0) {
    for (;;) {
      if (current !== 0 && candidate === current) {
        passedCurrent = 1;
      }
      candidate = list.seek(LIST_OP.NEXT, 0);
      if (candidate === 0 && wrapped === 0) {
        wrapped = 1;
        candidate = list.seek(LIST_OP.FIRST, 0);
      }
      if (candidate === 0) break;
      if (passedCurrent !== 0) break;
    }
  }
  wrapped = 0;
  if (candidate !== 0) {
    for (;;) {
      if (candidate.getUnitType() === UNIT_TYPE.COLLECTOR) {
        candidate = list.seek(LIST_OP.NEXT, 0);
        if (candidate === 0 && wrapped === 0) {
          // 0x477220 = "Next search Courier! Roll over"
          appendErrorLog("Next search Courier! Roll over", 0x13f3);
          wrapped = 1;
          candidate = list.seek(LIST_OP.FIRST, 0);
        }
      } else {
        if (candidate.isAlive() !== 0 && candidate.getOwner() !== 0) {
          found = 1;
        } else {
          candidate = list.seek(LIST_OP.NEXT, 0);
          if (candidate === 0 && wrapped === 0) {
            wrapped = 1;
            candidate = list.seek(LIST_OP.FIRST, 0);
          }
        }
      }
      if (candidate === 0) break;
      if (found !== 0) break;
    }
  }
  if (candidate === 0) {
    return 0;
  }
  selectOnly(screen, candidate);
  const position = candidate.getPosition();
  return centerViewOnCell(screen, position);
}
