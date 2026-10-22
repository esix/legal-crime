// cheat.js — DEVELOPER CHEAT CONSOLE (user-requested dev tool; NOT part of the faithful port).
//
// README
// ======
// Attached as `window.cheat` by src/port_main.js. Open the browser console during a mission and type e.g.
//     cheat.help()
//     cheat.addMoney(1000000)          // alias: cheat.money(1000000)
//     cheat.troopTypes()               // unit type index -> name
//     cheat.addTroop(9, 5)             // 5 hit men next to the selected own object, else next to the HQ
//     cheat.win()                      // eliminate every rival through the game's own HQ-destroyed path
//     cheat.influence()                // favour with army / FBI / politician (Mayor) / police
//     cheat.addInfluence('police', 50) // +50 favour points (and the matching bribe level); cheat.maxInfluence()
//
// Rules this module follows:
//   * It never edits src/port or src/host. It only calls ORIGINAL game functions (sub_XXXXXX from src/port) in
//     the same order the original code calls them, or writes a field exactly the way an original instruction does.
//     Every step cites the original address it mirrors.
//   * Console input runs between host pump tasks (src/host/winmain.js), never inside a game message handler, so
//     calling game functions directly is safe. Nothing here draws or flips: the HUD/map refresh on the game's next
//     WM_TIMER as usual. The two "keep on" cheats (revealMap, instantBuild) re-apply from a setInterval, which
//     also runs between pump tasks.
//   * Arguments are validated; on bad input or a wrong game state a console error is printed and nothing changes.
//   * Single-player testing only: the cheats act locally and bypass the command stream (CWorld +0x4ce), so a
//     network game would desync. The module is DOM-free at top level (only `console` is used).
// <imports>
import { CCommand_Id21, CCommand_Id22, CCommand_Id30, CHotelHQ, CMapObject, CNetMsg_49137c, CNetMsg_491394, CNetMsg_4913ac, CNetMsg_4913b8, CNetMsg_4913c4, CNetMsg_4913d0, CNetMsg_4913dc, CNetMsg_4913e8, CNetMsg_491400, CNetMsg_49140c, CNetMsg_491418, CNetMsg_491424 } from '../port/classes.ts';
import { crtOperatorNew } from '../port/crt.js';
import { postGameMessage, playGameSound } from '../port/free_407e51.js';
import { readEpisodeSection } from '../port/free_4670a5.js';
import { G } from '../runtime/globals.js';
import { ro_cstr, ro_f32, ro_i32, ro_u32 } from '../runtime/image.js';
import { zeroInit } from '../runtime/layouts.js';
import { i16, pack16 } from '../runtime/mem.js';
// </imports>

const TAG = '[cheat]';
const log = (...a) => console.log(TAG, ...a);
const err = (...a) => { console.error(TAG, ...a); return false; };

// ---------------------------------------------------------------------------------------------------------------
// State access (globals and fields named by docs/specs/structs/*.md)
// ---------------------------------------------------------------------------------------------------------------

// G.data_477994 = CApp (_globals.md 0x477994); CApp +0xd878 = CWorld* (CApp.md row 0xd878); CWorld +0x162 = local
// player (sub_43c184, WorldScheduler.md row 0x162). Returns null (after printing why) when no mission is running.
function game(needAliveLocal = true) {
    const app = G.data_477994;
    if (!app || typeof app !== 'object') { err('the game is not initialised yet'); return null; }
    const world = app.field_0xd878;
    if (!world || typeof world !== 'object') { err('no mission is running (CApp +0xd878 world is NULL)'); return null; }
    const local = world.getLocalPlayer();
    if (!local) { err('no local player in this world (CWorld +0x162 is NULL)'); return null; }
    // Player slot +0x54 = sub_432b60 (alive flag +0x88, Players.md slot table).
    if (needAliveLocal && !local.isAlive()) { err('the local player has been eliminated'); return null; }
    return { app, world, local };
}

// Iterates CWorld list k exactly as the game does: sub_43aef0(world, k) then CObList slot +0 with (4,0) = first and
// (5,0) = next (e.g. sub_463f00 @0x463f0a..0x463f58). Returns a JS array snapshot so callers may change the world.
function worldList(world, k) {
    const list = world.getCategoryList(k);
    const out = [];
    for (let o = list.seek(4, 0); o; o = list.seek(5, 0)) out.push(o);
    return out;
}

function isInt(v) { return typeof v === 'number' && Number.isInteger(v); }

// ---------------------------------------------------------------------------------------------------------------
// Unit types
// ---------------------------------------------------------------------------------------------------------------

// Unit stats rows: 0x34-byte table, salary at 0x484050 + type*0x34 (sub_42a150 @0x42a2ac), HP at
// 0x48403e + type*0x34 (@0x42a2ef). Mobiles.md §5: rows exist for unit types 0..12 (row 13 is not a unit).
const UNIT_TYPE_MAX = 12;
// Recruit cost: dword 0x480e38 + type*0x34 (sub_427505 @0x427566).
const unitCost = (t) => ro_i32(0x480e38 + t * 0x34);

// Type -> display name: the unit info panel (CGameScreen, disasm 0x40b11c..0x40b2c8) switches on unit vt+0x18c
// (the type) through jump table 0x476dc4 (types 0..0xc, > 0xc -> 0x40b2ad) and prints string group 5, index:
const NAME_CASE_TO_INDEX = {
    0x40b138: 0x1, 0x40b15b: 0x2, 0x40b17e: 0x3, 0x40b1a1: 0x4, 0x40b1c4: 0x5, 0x40b1e7: 0x6, 0x40b20a: 0x7,
    0x40b22d: 0x8, 0x40b24d: 0x9, 0x40b26d: 0xa, 0x40b28d: 0x57, 0x40b2ad: 0xb,
};  // case bodies 0x40b138..0x40b2b6: push idx; push 5; call sub_467000
function unitTypeName(t) {
    const target = t > 0xc ? 0x40b2ad : ro_u32(0x476dc4 + 4 * t);   // 0x40b128..0x40b131
    const idx = NAME_CASE_TO_INDEX[target];
    return ro_cstr(G.data_4a0cc0.getString(0x5, idx));             // string VA in the current language column
}

function parseType(type) {
    if (typeof type === 'string') {
        const want = type.trim().toLowerCase();
        for (let t = 0; t <= UNIT_TYPE_MAX; t++) if (unitTypeName(t).toLowerCase() === want) return t;
        return -1;
    }
    return isInt(type) && type >= 0 && type <= UNIT_TYPE_MAX ? type : -1;
}

// Recruit voice: sub_427505 @0x42765c..0x427844 (local player only): jump table 0x4837c0 for type <= 9, else 0x42767d.
const RECRUIT_SOUND = {
    0x42767d: 0xc1, 0x4277c9: 0x38, 0x4277da: 0x7c, 0x4277eb: 0x91, 0x4277ff: 0x70, 0x427810: 0x9d, 0x427824: 0xb5,
    0x427838: 0x5c,
};

// ---------------------------------------------------------------------------------------------------------------
// Cheats
// ---------------------------------------------------------------------------------------------------------------

function addMoney(amount) {
    if (!isInt(amount)) return err('addMoney(amount): amount must be an integer, e.g. cheat.addMoney(1000000)');
    const g = game(); if (!g) return false;
    const p = g.local;
    const next = p.field_0x10 + amount;   // CPlayer +0x10 = cash (int32, Players.md field table)
    if (next > 0x7fffffff || next < -0x80000000) return err('addMoney: result would overflow the int32 cash field');
    // Same store as the cash update at the end of CPlayer slot +0x68 sub_430790 (0x430850: add [ebx+0x10], eax).
    // The +0x68 path itself is not used because it diverts part of the sum into the category budgets (0x4307a0..).
    // The HUD reads cash through slot +0x60 (sub_432b80 returns +0x10) on its next redraw.
    p.field_0x10 = next | 0;
    log('cash is now $' + p.field_0x10);
    return p.field_0x10;
}

function troopTypes() {
    if (!G.data_4a0cc0) return err('the string table is not loaded yet');
    const rows = [];
    for (let t = 0; t <= UNIT_TYPE_MAX; t++) {
        rows.push({ type: t, name: unitTypeName(t), cost: unitCost(t), hp: ro_i32(0x48403e + t * 0x34) & 0xffff });
    }
    console.table(rows);
    log('recruitable at the HQ: 0,1,2,3,4,8,9,5,11 (sub_4323f0 table 0x48881c); 7 = courier; 6/10 have no name in the game');
    return rows;
}

// Anchor for new troops: the first selected object owned by the local player (CGameScreen = CApp +0x4c, selection
// CObList at +0x8b8, UIObjectsBig.md), else the player's HQ (CPlayer slot +0x8c = sub_431e63, as sub_4323f0 @0x432419).
function troopAnchor(g) {
    const scr = g.app.field_0x4c;
    if (scr && scr.field_0x8b8) {
        const sel = scr.field_0x8b8;
        for (let o = sel.seek(4, 0); o; o = sel.seek(5, 0)) {
            if (o.getOwner() === g.local) return { obj: o, what: 'selected object' };   // vt+0x78 = owner
        }
    }
    const hq = g.local.findHeadquarters();
    return hq ? { obj: hq, what: 'HQ' } : null;
}

function addTroop(type, count = 1) {
    if (!isInt(count) || count < 1 || count > 100) return err('addTroop: count must be an integer 1..100');
    const g = game(); if (!g) return false;   // also guarantees the string table is loaded (for names)
    const t = parseType(type);
    if (t < 0) return err('addTroop(type, count): type must be 0..' + UNIT_TYPE_MAX + ' or a name from cheat.troopTypes()');
    const anchor = troopAnchor(g);
    if (!anchor) return err('addTroop: no own selected object and no HQ to place the troops next to');
    const { world, local } = g;
    // Creation = the completion branch of the HQ recruit command CCommand_Id22 Execute(0x3e8), sub_427505
    // 0x4275c8..0x427657, without its cost / requirement checks (0x427566..0x4275c5).
    for (let i = 0; i < count; i++) {
        let unit;
        if (t !== 5) {                                       // 0x4275c8: cmp type, 5
            unit = zeroInit(crtOperatorNew(0xfc), 'CCharacter'); // 0x4275d0: operator new(0xfc); decision X2
            const host = world.findFreeRoadCellNearObject(anchor.obj);      // 0x4275f1..0x4275fc: free road cell near the anchor
            unit = unit.initCharacter(world, host, t, local);  // 0x427601..0x427609: CCharacter ctor
        } else {
            unit = zeroInit(crtOperatorNew(0x10c), 'CCadillac'); // 0x427614: operator new(0x10c); decision X2
            const host = world.findFreeUnrestrictedRoadCellNearObject(anchor.obj);      // 0x427630..0x427639: free road cell (car variant)
            unit = unit.initCadillac(world, host, local);     // 0x42763e..0x427647: CCadillac ctor
        }
        world.registerObject(unit);                             // 0x427650..0x427657: insert into the world
    }
    // 0x42765c..0x427844: recruit voice for the local player (played once per call here).
    const target = t > 9 ? 0x42767d : ro_u32(0x4837c0 + 4 * t);
    playGameSound(RECRUIT_SOUND[target], 0);
    log('added ' + count + ' x ' + unitTypeName(t) + ' (type ' + t + ') next to the ' + anchor.what);
    return true;
}

// Win: destroy every rival's HQ through the game's own damage path, which eliminates the owner; the last
// elimination makes the game post its own victory message.
function win() {
    const g = game(); if (!g) return false;
    const { app, world, local } = g;
    if (app.field_0xd884) return err('win: a game dialog is already open (CApp +0xd884); close it first');
    const rivals = worldList(world, 2).filter((p) => p !== local && p.isAlive());   // list 2 = players
    for (const p of rivals) {
        const hq = p.findHeadquarters();                    // CPlayer slot +0x8c sub_431e63: find the player's HQ
        if (hq && Object.getPrototypeOf(hq) === CHotelHQ.prototype && hq.isAlive()) {
            // CHotelHQ slot +0xec = sub_438710 (HP += int16 delta, clamped); at 0 HP it calls slot +0xfc =
            // sub_415f20 (HQ destroyed: messages, then sub_43b677(world, owner) @0x415fae).
            let guard = 4;
            while (hq.isAlive() && guard--) {
                const hp = hq.getHitPoints();              // slot +0xf4 sub_4387c0: current HP (uint16)
                hq.adjustHitPoints(-Math.min(hp, 0x7fff), 0);   // s0 is read as a word (0x438717)
            }
        }
        if (p.isAlive()) {
            // No CHotelHQ (or it did not eliminate the owner): the elimination the game applies on bankruptcy,
            // CPlayer slot +0x6c sub_430860 @0x4308d6: sub_43b677(world, player).
            world.eliminatePlayerWithMessage(p);
        }
    }
    // sub_43b711 (reached through sub_43b677) posts the victory text 0x13/3 as message type 3 once fewer than two
    // players remain alive; sub_41d3e0 then opens the game-over window (+0xd884, victory flag +0xe890 = 1).
    if (!app.field_0xd884) {
        // Fallback (no rivals in this episode, or that path printed nothing): the SUCCESS branch of the episode
        // result check sub_43c1b2 (0x43c201..0x43c2a0).
        const buf = new Uint8Array(0x1000);                                  // [ebp-0x2008] char[0x1000]
        const fileName = ro_u32((0x48d1f4 + i16(world.field_0x50a) * 4) | 0);   // 0x43c22a..0x43c231
        readEpisodeSection(0x48d2d8, fileName, buf, 0x1000);                        // "SUCCESSTEXT" from the .epi file
        postGameMessage(3, ro_i32(0x48d2d4), buf, 0x48d2d8, fileName, buf, 0x1000);   // 0x43c242..0x43c251
        world.field_0x16e = 0;                                              // 0x43c296
        world.field_0x17a = 0;                                              // 0x43c2a0
        log('win: no rival elimination produced a victory; posted the episode SUCCESSTEXT (sub_43c1b2 branch)');
    } else {
        log('win: eliminated ' + rivals.length + ' rival(s); the game posted its victory window');
    }
    return true;
}

// Characters/cars (list 1, GetKind 5 = CCharacter/CCadillac, Mobiles.md §1) owned by a player.
function ownedUnits(world, pred) {
    return worldList(world, 1).filter((u) => u.getKind() === 5 && u.isAlive() && pred(u.getOwner()));
}

function killEnemyUnits() {
    const g = game(false); if (!g) return false;
    const victims = ownedUnits(g.world, (owner) => owner && owner !== g.local);
    for (const u of victims) {
        // Unit slot +0xec = sub_42bc00 (take damage -> sub_438710; at 0 HP slot +0xfc sub_42b8a3 = death, killer 0
        // handled there @0x42b8df / 0x42b96e).
        let guard = 4;
        while (u.isAlive() && guard--) u.adjustHitPoints(-Math.min(u.getHitPoints(), 0x7fff), 0);
    }
    log('killed ' + victims.length + ' enemy unit(s)');
    return victims.length;
}

function heal() {
    const g = game(); if (!g) return false;
    const units = ownedUnits(g.world, (owner) => owner === g.local);
    let n = 0;
    for (const u of units) {
        const max = u.getMaxHitPoints();                       // slot +0xf8 sub_42ca90: max HP
        if (u.getHitPoints() >= max) continue;
        // Same call as the unit's own regeneration in sub_42a535 @0x42a690: sub_438710(unit, +delta, 0)
        // (adds and clamps to slot +0xf8).
        CMapObject.prototype.adjustHitPoints.call(u, Math.min(max, 0x7fff), 0);
        n++;
    }
    log('healed ' + n + ' of ' + units.length + ' own unit(s)');
    return n;
}

// --- revealMap -------------------------------------------------------------------------------------------------
// Fog of war in this game is per object, not a grid: slot +0xd8 (sub_438b50) stamps +0x1c = now ("last seen") and
// slot +0xdc (sub_438b80) reports visible while now < +0x1c + 0x3d (or the local player owns it); slot +0xe0
// refreshes the remembered owner relation / business data. A unit's vision pass (CCharacter sub_42aa86,
// 0x42ac9f..0x42ad88) does, for every in-range cell: obj = world->vt[4](sub_43ab00(pos)); obj->vt[0xd8]();
// obj->vt[0xe0](); m = obj->vt[0x130](); if (m) { m->vt[0xd8](); m->vt[0xe0](); }. revealMap does that for every
// in-bounds cell. The stamp expires after 0x3d game minutes, so while on it is re-applied every 500 ms.
let revealTimer = 0;
function revealPass(quiet) {
    const app = G.data_477994;
    const world = app && app.field_0xd878;
    if (!world || !world.getLocalPlayer()) { if (!quiet) err('revealMap: no mission is running'); return false; }
    const seen = new Set();   // multi-cell buildings: the vision loop would call them once per cell; once is enough
    const touch = (o) => { if (!o || seen.has(o)) return; seen.add(o); o.markSeen(); o.updateRelation(); };
    const W = i16(world.field_0x6), H = i16(world.field_0x8);   // map bounds used by sub_43bfb0
    for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
            const pos = pack16(x, y);
            if (!world.isCellInMapBounds(pos)) continue;                              // 0x42ac9f..0x42acaf
            const obj = world.getObjectById(world.getCellObjectId(pos));       // 0x42acb5..0x42acd0
            if (!obj) continue;
            touch(obj);                                                         // 0x42acf1..0x42acff
            touch(obj.getFirstOccupant());                                      // 0x42ad4f..0x42ad88
        }
    }
    return true;
}
function revealMap(on = true) {
    if (revealTimer) { clearInterval(revealTimer); revealTimer = 0; }
    if (!on) { log('revealMap off (objects fade back to fog 0x3d game minutes after their last stamp)'); return false; }
    if (!revealPass(false)) return false;
    revealTimer = setInterval(() => { try { revealPass(true); } catch (e) { console.error(TAG, 'revealMap stopped:', e); clearInterval(revealTimer); revealTimer = 0; } }, 500);
    log('revealMap on (re-applied every 500 ms; cheat.revealMap(false) to stop)');
    return true;
}

// --- instantBuild ----------------------------------------------------------------------------------------------
// The game's timed actions are three commands that a building holds while they run (building slot +0x9c sets,
// +0xa0 returns the command; CBusinessBuilding +0xc4 sub_4239a0/sub_4239c0, CHotelHQ +0x48 sub_416710):
//   CCommand_Id22 (0x4839d4) HQ recruit: completion event 0x3e8 at +0x34 (sub_427505 @0x42778a / 0x4277b2)
//   CCommand_Id21 (0x483948) business conversion: completion event 0x3e8 at +0x34 (sub_427050 @0x42711c / 0x427368)
//   CCommand_Id30 (0x483c98) building repair: repeating step event 0x3eb (+5 HP per step, sub_4289e8 @0x428b21)
// There is no other construction timer. instantBuild moves the pending event of every such command on a building
// owned by the local player to the time of the scheduler's next due event, so the game's own handler runs on the
// next world tick: remove = scheduler slot +0x18 sub_416da0 (as CWorld sub_43ab50 @0x43abbd), re-add = sub_43af10
// (as the commands themselves do). "Next due time" = the time of the current bucket's first record, read exactly
// like the world tick sub_43abd0 (0x43ad19..0x43ad24: sched->vt[8](), sub_4175e0). The completion handlers still
// run their own checks (e.g. recruit cost, sub_427505 @0x427578), so nothing is free.
let buildTimer = 0;
const rushed = new WeakMap();   // command -> time it was moved to
const TIMED = new Map([[CCommand_Id22.prototype, 0x3e8], [CCommand_Id21.prototype, 0x3e8], [CCommand_Id30.prototype, 0x3eb]]);
function buildPass(quiet) {
    const app = G.data_477994;
    const world = app && app.field_0xd878;
    const local = world && world.getLocalPlayer();
    if (!local) { if (!quiet) err('instantBuild: no mission is running'); return -1; }
    const sched = world.field_0x15a;                                            // CScheduler (WorldScheduler.md)
    let n = 0;
    for (const obj of worldList(world, 0)) {
        if (obj.getOwner() !== local) continue;                          // owner
        const cmd = obj.getCurrentCommand();                                      // running command or 0
        if (!cmd || !TIMED.has(Object.getPrototypeOf(cmd))) continue;
        const now = world.getGameTimeValue();                                          // CWorld +0x166 game time
        if (rushed.has(cmd) && now < rushed.get(cmd)) continue;                 // already moved, not yet due
        sched.removeEventsFor(cmd);                                         // drop its pending event(s)
        const head = sched.getCurrentEvent();                                  // first record of the due bucket
        if (!head) { if (!quiet) err('instantBuild: the scheduler is empty'); return n; }
        const when = head.getEventTime(zeroInit({}, 'CPtr')).field_0x0 >>> 0;    // its time (record +0xc)
        if (Object.getPrototypeOf(cmd) !== CCommand_Id30.prototype) cmd.field_0x34.setValueAndCopyTo(zeroInit({}, 'CPtr'), when);   // end stamp
        world.scheduleEvent(cmd, TIMED.get(Object.getPrototypeOf(cmd)), when);
        rushed.set(cmd, when);
        n++;
    }
    return n;
}
function instantBuild(on = true) {
    if (buildTimer) { clearInterval(buildTimer); buildTimer = 0; }
    if (!on) { log('instantBuild off'); return false; }
    const n = buildPass(false);
    if (n < 0) return false;
    buildTimer = setInterval(() => { try { buildPass(true); } catch (e) { console.error(TAG, 'instantBuild stopped:', e); clearInterval(buildTimer); buildTimer = 0; } }, 250);
    log('instantBuild on (' + n + ' action(s) rushed now; re-applied every 250 ms; cheat.instantBuild(false) to stop)');
    return true;
}

// --- goals (read-only) -----------------------------------------------------------------------------------------
// Episode goal objects live in CWorld list 0xe (filled by the episode loader sub_4670a5 and sub_4043d0). The
// result check sub_43c1b2 ends the episode at the first goal whose slot +0 (world) is non-zero; its slot +4
// (local player) then picks SUCCESSTEXT (1) or FAILURETEXT (0). Descriptions from the src/port class headers.
const GOAL_DESC = new Map([
    [CNetMsg_49137c.prototype, 'first player (list 2) vt+0x64 > value'], [CNetMsg_4913c4.prototype, 'VCOND 2: player owns >= N businesses of a kind'],
    [CNetMsg_4913d0.prototype, 'VCOND 3: no living unit of a type'], [CNetMsg_491394.prototype, 'VCOND 4: a unit of a type exists'],
    [CNetMsg_4913b8.prototype, 'VCOND 5: first player category value > f'], [CNetMsg_4913ac.prototype, 'VCOND 6: player owns a business of a kind'],
    [CNetMsg_4913dc.prototype, 'VCOND 7: player unit near a map position'], [CNetMsg_4913e8.prototype, 'player businesses inside a map box >= N'],
    [CNetMsg_491400.prototype, 'player has no units left'], [CNetMsg_49140c.prototype, 'last player standing'],
    [CNetMsg_491418.prototype, 'fewer than N living units of a type'], [CNetMsg_491424.prototype, 'local player eliminated'],
]);
function goals() {
    const g = game(false); if (!g) return false;
    const rows = worldList(g.world, 0xe).map((c) => ({
        class: Object.getPrototypeOf(c).constructor.name,
        goal: GOAL_DESC.get(Object.getPrototypeOf(c)) || '?',
        reachedNow: c.isEpisodeEndMet(g.world),       // slot +0 (as sub_43c1b2 @0x43c1df)
        localWins: c.isVictoryFor(g.local),        // slot +4 (as sub_43c1b2 @0x43c20d)
    }));
    console.table(rows);
    return rows;
}

// --- influence (favour with the authorities) -------------------------------------------------------------------
// CPlayer keeps five spending categories (Players.md field table; the HUD spending panel CGameScreen 0x40c3d0..
// 0x40c7c9 labels them): 0 = savings, 1 = army, 2 = FBI, 3 = politician (the Mayor), 4 = police. Per faction i=1..4:
//   +0xa4[i] int32  total money paid to that faction ("bribe level"). Each favour action (row of the 0xc-byte table
//                   0x488268: int16 category, int32 minimum level @+4, f32 point cost @+8) needs +0xa4[cat] >= the
//                   minimum (sub_4310a0 @0x4310c4). The police level also feeds the police curve 0x48817c in
//                   sub_430fc6 (0 -> -10 -> -20 -> -30 at 1 000 000 / 6 500 000 / 19 500 000). Asking the Mayor for
//                   bribing investigations multiplies every alive player's levels except the politician's by 0.75
//                   (CHotelHQ 0x4163a4 -> player slot +0x11c sub_432a61).
//   +0xb8[i] float  favour points: action cost is subtracted by sub_4310f6 (0x431121) after the sub_4310a0 check.
//                   The HUD shows floor(points) with "<Faction> own %1.0f points worth of favour" (0x40c491..0x40c79f).
// Income is split by the slider weights +0x90[i] (%) in sub_430790: +0xa4[i] += share (0x4307fd) and
// +0xb8[i] += share / int32[0x488254+4i] (= 5000 $ per point, 0x43081e). The game applies NO cap to either value.
const FACTIONS = [
    { cat: 1, keys: ['army'], many: 0x41, one: 0x42 },
    { cat: 2, keys: ['fbi'], many: 0x44, one: 0x45 },
    { cat: 3, keys: ['politician', 'mayor', 'politics', 'cityhall'], many: 0x47, one: 0x48 },
    { cat: 4, keys: ['police', 'cops'], many: 0x4a, one: 0x4b },
];
const FAVOUR_ROWS = 0x36;   // rows 0..0x35 of 0x488268 hold categories 1..4 (CPlayer_part2.js sub_4310a0 note)
function favourRows(cat) {
    const out = [];
    for (let r = 0; r < FAVOUR_ROWS; r++) {
        const a = 0x488268 + r * 0xc;
        if ((ro_i32(a) << 16 >> 16) === cat) out.push({ minLevel: ro_i32(a + 4), points: ro_f32(a + 8) });
    }
    return out;
}
function parseFaction(f) {
    if (isInt(f)) return FACTIONS.find((x) => x.cat === f) || null;
    if (typeof f === 'string') { const k = f.trim().toLowerCase(); return FACTIONS.find((x) => x.keys.includes(k)) || null; }
    return null;
}
function favourLine(fac, points) {
    const shown = Math.floor(points);                                    // sub_46ba5c floor (0x40c4aa)
    const id = shown > 1.5 ? fac.many : fac.one;                         // fcomp qword [0x476e70] = 1.5 (0x40c4b5)
    return ro_cstr(G.data_4a0cc0.getString(5, id)).replace('%1.0f', String(shown)).replace('%%', '%');
}

function influence() {
    const g = game(false); if (!g) return false;
    const p = g.local;
    const rows = FACTIONS.map((fac) => ({
        faction: fac.keys[0], index: fac.cat,
        favourPoints: p.field_0xb8[fac.cat],                             // slot +0xc0 sub_432d20 reads this
        bribeLevel: p.field_0xa4[fac.cat],
        incomeSharePct: p.field_0x90[fac.cat],                           // slider weight (sub_432d00 writes it)
        hud: favourLine(fac, p.field_0xb8[fac.cat]),
        maxActionLevel: Math.max(...favourRows(fac.cat).map((r) => r.minLevel)),
    }));
    console.table(rows);
    return rows;
}

// Adds `amount` favour points to a faction exactly as if that much had been bribed through sub_430790:
// points += amount (0x43081e, float store) and level += amount * int32[0x488254+4*cat] (0x4307fd, int32 store).
// Results are kept >= 0 and within int32: the game itself never produces negative values (spend only after the
// sub_4310a0 check, decay is x0.75).
function addInfluence(faction, amount) {
    const fac = parseFaction(faction);
    if (!fac) return err("addInfluence(faction, amount): faction is 'army' | 'fbi' | 'politician' (mayor) | 'police' or 1..4");
    if (typeof amount !== 'number' || !Number.isFinite(amount)) return err('addInfluence: amount (favour points) must be a number');
    const g = game(); if (!g) return false;
    const p = g.local;
    const perPoint = ro_i32(0x488254 + 4 * fac.cat);                    // 5000 $ per point for categories 1..4
    const level = Math.max(0, Math.min(0x7fffffff, Math.trunc(p.field_0xa4[fac.cat] + amount * perPoint)));
    const points = Math.max(0, p.field_0xb8[fac.cat] + amount);
    p.field_0xa4[fac.cat] = level | 0;
    p.field_0xb8[fac.cat] = Math.fround(points);
    log(favourLine(fac, p.field_0xb8[fac.cat]) + ' (bribe level ' + p.field_0xa4[fac.cat] + ')');
    return p.field_0xb8[fac.cat];
}

// The game has no maximum, so "max" = everything the game ever checks is satisfied: level >= the highest minimum of
// that faction's actions in 0x488268 (police: also >= 19 500 000, the last breakpoint of the 0x48817c curve), and
// points >= the sum of all its action costs (every favour affordable once). Values already higher are kept.
function maxInfluence() {
    const g = game(); if (!g) return false;
    const p = g.local;
    for (const fac of FACTIONS) {
        const rows = favourRows(fac.cat);
        let level = Math.max(...rows.map((r) => r.minLevel));
        if (fac.cat === 4) level = Math.max(level, ro_i32(0x48817c + 8 * 3));   // 19 500 000
        const points = rows.reduce((s, r) => s + r.points, 0);
        if (p.field_0xa4[fac.cat] < level) p.field_0xa4[fac.cat] = level | 0;
        if (p.field_0xb8[fac.cat] < points) p.field_0xb8[fac.cat] = Math.fround(points);
    }
    return influence();
}

function help() {
    console.log([
        'Capone dev cheats (single-player testing only):',
        '  cheat.addMoney(amount)        add cash to the local player (negative subtracts); alias cheat.money(amount)',
        '  cheat.troopTypes()            list unit type index -> name, cost, hp',
        '  cheat.addTroop(type, count=1) create units (type index or name) next to the selected own object, else the HQ',
        '  cheat.win()                   destroy every rival HQ / eliminate rivals -> the game\'s own victory window',
        '  cheat.killEnemyUnits()        kill every unit owned by another player',
        '  cheat.heal()                  restore full HP to your own units',
        '  cheat.revealMap(on=true)      keep the whole map revealed; cheat.revealMap(false) stops',
        '  cheat.instantBuild(on=true)   finish recruits / business conversions / repairs on the next tick; (false) stops',
        '  cheat.goals()                 show this episode\'s goal objects and whether they are met',
        '  cheat.influence()             favour points / bribe level with army, FBI, politician (Mayor), police',
        '  cheat.addInfluence(f, pts)    add favour points to a faction (\'army\'|\'fbi\'|\'politician\'|\'police\' or 1..4)',
        '  cheat.maxInfluence()          raise every faction to the highest level/points the game ever checks',
        '  cheat.help()                  this list',
    ].join('\n'));
}

// Gives the local player every selected object (owner field +0x14), to test the panels of owned buildings.
// Fields only: CApp +0x4c screen, +0x8b8 selection CObList, its CList +0x4 (head +0x0; node next +0x8, item +0x10),
// item = list wrapper whose +0x8 is the object; CWorld +0x162 local player.
function ownSelected() {
    const app = G.data_477994, world = app && app.field_0xd878, local = world && world.field_0x162;
    if (!local || !app.field_0x4c) return err('no mission is running');
    let n = 0;
    for (let node = app.field_0x4c.field_0x8b8.field_0x4.field_0x0; node; node = node.field_0x8) { node.field_0x10.field_0x8.field_0x14 = local; n++; }
    log('the local player now owns ' + n + ' selected object(s)');
    return true;
}

export const cheat = Object.freeze({
    ownSelected,
    help, addMoney, money: addMoney, troopTypes, addTroop, win, killEnemyUnits, heal, revealMap, instantBuild, goals,
    influence, addInfluence, maxInfluence,
});
