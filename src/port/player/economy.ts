// CPlayer's hourly economy statistics: net and gross income, salary expenses, the per-category income, market share
// and income multipliers, and the (uncalled) heat lookups. No money moves here: businesses accrue income in
// CBusinessBuilding's income slots, collectors bring it to CPlayer.addIncome, and CCharacter.paySalaryAndHeal pays the
// salaries.
// <imports>
import { int16 } from "../../runtime/mem.ts";
import { add, div, fromDouble, fromInt32, mul, sub, toFloat32 } from "../../runtime/x87.ts";
import { crtFtol } from "../crt.ts";
import { INCOME_HEAT_CURVE, POLICE_RELIEF_CURVE } from "../gameData.ts";
import { BRIBE_BODY, ILLEGAL_KIND, KIND, LIST_OP, MARKET_CATEGORY_COUNT, PERCENT, WORLD_LIST } from "../ids.ts";
import { lookupStepTable } from "../math.ts";
// </imports>
import type { CBusinessBuilding, CCityBlock, CPlayer } from "../classes.ts";

// Category income multipliers while a rumour / an investigation runs against the player (float32 0.7 / 0.85).
const RUMOUR_INCOME_FACTOR = 0.699999988079071;
const INVESTIGATION_INCOME_FACTOR = 0.8500000238418579;
// Income multiplier per category level 0..3 (float32 table at 0x485b7c).
const CATEGORY_LEVEL_INCOME_FACTOR = [1, 0.75, 0.5, 0.25];
// Income multiplier by number of buildings in a category, and by market share percent: {key, value} step tables
// (keys ascending, terminated by key -1; tables at 0x4881cc and 0x4881f4).
const BUILDING_COUNT_INCOME_STEPS = [{ key: 0, value: 1 }, { key: 3, value: 1 }, { key: 10, value: 1 }, { key: 20, value: 1 }, { key: -1, value: -1 }];
const MARKET_SHARE_INCOME_STEPS = [{ key: 0, value: 1 }, { key: 10, value: 1.1100000143051147 }, { key: 20, value: 1.149999976158142 }, { key: 30, value: 1.3300000429153442 }, { key: 40, value: 1.3700000047683716 }, { key: 50, value: 1.559999942779541 }, { key: 60, value: 1.6100000143051147 }, { key: 70, value: 1.6399999856948853 }, { key: 80, value: 1.850000023841858 }, { key: 90, value: 1.909999966621399 }, { key: 100, value: 2.25 }, { key: -1, value: -1 }];

// Market shares are computed against a category total of at least this much income.
const MIN_MARKET_TOTAL = 0x4c4b40;

// Original: sub_430c30 at 0x430c30
// (The original returns the last category level read; the only caller ignores it.)
// The income formula, which this method feeds. CBusinessBuilding.computeIncome, with each step truncated to an int:
//   negative table income: used as it is, with no factors (upkeep)
//   else: income * getConditionIncomeFactor (hit points), * getDistrictIncomeFactor if legal (1, 1.25, 1.875), and for
//   an owned business * categoryIncomeMultiplier[illegalKind]
// The multiplier of an illegal kind, set here:
//   LEGAL: always 1; rumours, investigations and market share never touch it
//   TROUBLESHOOTING: no market bonus, only the three factors below
//   the others: MARKET_SHARE_INCOME_STEPS[share percent] (BUILDING_COUNT_INCOME_STEPS is all 1, so the building count has
//   no effect), then the three factors
//   the factors: RUMOUR_INCOME_FACTOR and INVESTIGATION_INCOME_FACTOR while they run, and
//   CATEGORY_LEVEL_INCOME_FACTOR[legalization level]
//   share: the kind's income before the multiplier / all players' total for the kind (at least MIN_MARKET_TOTAL)
// Only businesses that are collected, not browned out and idle count for the statistics and the shares. See
// INCOME_WEEK_DIVISOR in CBusinessBuilding.ts for what a business then really accrues.
/** Recompute net and gross income, salary expenses, per-category income, market share and multipliers. */
export function recomputeEconomy(player: CPlayer) {
  let net = 0;
  for (let cat = 0; cat < MARKET_CATEGORY_COUNT; cat++) {
    player.categoryIncome[cat] = 0;
    player.categoryBuildingCount[cat] = 0;
  }
  player.salaryExpenses = 0;
  player.grossIncome = 0;
  const characters = player.world.getCategoryList(WORLD_LIST.CHARACTERS);
  let character = characters.seek(LIST_OP.FIRST, 0);
  if (character !== 0) {
    do {
      if (character.getOwner() === player) {
        net = (net - character.getSalary()) | 0;
        player.salaryExpenses = (player.salaryExpenses + character.getSalary()) | 0;
      }
      character = characters.seek(LIST_OP.NEXT, 0);
    } while (character !== 0);
  }
  player.totalPropertyValue = 0;
  const buildings = player.world.getCategoryList(WORLD_LIST.BUILDINGS);
  let building = buildings.seek(LIST_OP.FIRST, 0);
  if (building !== 0) {
    do {
      if (building.getOwner() === player && building.getKind() === KIND.BUSINESS) {
        const business = building as CBusinessBuilding;
        if (business.getCollectorStatus() !== 0) {
          const block = business.getParentBlock() as CCityBlock;
          if (block.isBrownoutOver() !== 0) {
            if (business.getCurrentCommand() === 0) {
              net = (net + business.computeIncome()) | 0;
              player.grossIncome = (player.grossIncome + business.computeIncome()) | 0;
              const baseIncome = business.computeIncomeWithoutOwnerBonus();
              const cat = business.getIllegalKind();
              // Original bug: the index is getIllegalKind(), with no range check, and it can be 5
              // (ILLEGAL_KIND.SUPPORT): an owned, finished training centre, collection centre or fortification
              // with an active collector in a block without a brownout passes every test above. The original
              // (sub_430c30) then writes past the 5-element arrays: categoryIncome[5] is categoryBuildingCount[0]
              // (+= the negative upkeep) and categoryBuildingCount[5] is categoryMarketShare[0] (+1 on its float
              // bits). The typed arrays here drop both writes. Nothing observes the difference:
              // categoryMarketShare[0] is rewritten below before any read (the total is at least
              // MIN_MARKET_TOTAL, never 0), and categoryBuildingCount[0] is read only for the LEGAL multiplier,
              // whose step table is all 1.0 and which is then set to 1. Only the constructor and this method
              // touch categoryBuildingCount (+0xe4), and this method zeroes it first. Only the value left in
              // categoryBuildingCount[0] between recomputes differs (legal count + upkeep there, legal count
              // here).
              player.categoryIncome[cat] = (player.categoryIncome[cat] + baseIncome) | 0;
              const kind = business.getIllegalKind();
              player.categoryBuildingCount[kind] = (player.categoryBuildingCount[kind] + 1) | 0;
            }
          }
        }
        player.totalPropertyValue = (player.totalPropertyValue + business.getPropertyValue()) | 0;
      }
      building = buildings.seek(LIST_OP.NEXT, 0);
    } while (building !== 0);
  }
  const curCash = player.cash;
  if (curCash < 0) {
    // a negative cash balance counts against netIncome and salaryExpenses again at every recompute
    net = (net + crtFtol(fromInt32(curCash))) | 0;
    player.salaryExpenses = crtFtol(sub(fromInt32(player.salaryExpenses), fromInt32(curCash)));
  }
  player.netIncome = net;
  const totals = new Int32Array(MARKET_CATEGORY_COUNT);   // local int32[5], zeroed (the original zeroes it in a loop)
  const players = player.world.getCategoryList(WORLD_LIST.PLAYERS);
  let listedPlayer = players.seek(LIST_OP.FIRST, 0);
  if (listedPlayer !== 0) {
    do {
      for (let cat = 0; cat < MARKET_CATEGORY_COUNT; cat++) {
        totals[cat] = (totals[cat] + listedPlayer.getCategoryIncome(cat)) | 0;
      }
      listedPlayer = players.seek(LIST_OP.NEXT, 0);
    } while (listedPlayer !== 0);
  }
  for (let i = 0; i < MARKET_CATEGORY_COUNT; i++) {
    if (totals[i] < MIN_MARKET_TOTAL) {
      totals[i] = MIN_MARKET_TOTAL;
    }
    const total = totals[i];
    if (total !== 0) {                 // always true after the clamp above
      player.categoryMarketShare[i] = toFloat32(div(fromInt32(player.categoryIncome[i]), fromInt32(total)));
    } else {
      player.categoryMarketShare[i] = toFloat32(fromInt32(0));
    }
    const countFactor = lookupStepTable(BUILDING_COUNT_INCOME_STEPS, player.categoryBuildingCount[i]);
    const sharePct = crtFtol(mul(fromDouble(player.categoryMarketShare[i]), fromDouble(PERCENT)));
    // countFactor is kept at full x87 precision
    const shareFactor = lookupStepTable(MARKET_SHARE_INCOME_STEPS, sharePct);
    player.categoryIncomeMultiplier[i] = toFloat32(mul(shareFactor, countFactor));
  }
  player.categoryIncomeMultiplier[ILLEGAL_KIND.LEGAL] = toFloat32(fromInt32(1));
  player.categoryIncomeMultiplier[ILLEGAL_KIND.TROUBLESHOOTING] = toFloat32(fromInt32(1));
  for (let cat = 1; cat < MARKET_CATEGORY_COUNT; cat++) {
    if (player.isRumourActive() !== 0) {
      player.categoryIncomeMultiplier[cat] = toFloat32(mul(fromDouble(RUMOUR_INCOME_FACTOR), fromDouble(player.categoryIncomeMultiplier[cat])));
    }
    if (player.isInvestigationActive() !== 0) {
      player.categoryIncomeMultiplier[cat] = toFloat32(mul(fromDouble(INVESTIGATION_INCOME_FACTOR), fromDouble(player.categoryIncomeMultiplier[cat])));
    }
    const level = int16(player.world.getLegalizationLevel(cat));
    player.categoryIncomeMultiplier[cat] = toFloat32(mul(fromDouble(CATEGORY_LEVEL_INCOME_FACTOR[level]), fromDouble(player.categoryIncomeMultiplier[cat])));
  }
}

// Original: sub_430fc6 at 0x430fc6
// Two piecewise-linear lookups: INCOME_HEAT_CURVE on grossIncome, POLICE_RELIEF_CURVE on the police bribe total. Both
// results are float32; tierBase is the last table base value (which the original returns, storing the other two
// through pointers). No caller, so it is not exported.
/** Piecewise-linear lookups: heat from gross income and relief from police bribes total. */
function getHeatFactors(player: CPlayer): { incomeHeat: number; policeRelief: number; tierBase: number } {
  let tier = 0;
  let key = player.grossIncome;
  if (key > INCOME_HEAT_CURVE[1].key) {
    do {
      tier = int16(tier + 1);
      key = INCOME_HEAT_CURVE[tier + 1].key;
    } while (key < player.grossIncome);
  }
  let tierBase = INCOME_HEAT_CURVE[tier].key;
  let diff = (player.grossIncome - tierBase) | 0;
  let value = mul(fromDouble(INCOME_HEAT_CURVE[tier + 1].value), fromInt32(diff));
  diff = (INCOME_HEAT_CURVE[tier + 1].key - tierBase) | 0;
  value = div(value, fromInt32(diff));
  value = add(value, fromDouble(INCOME_HEAT_CURVE[tier].value));
  const incomeHeat = toFloat32(value);
  tier = 0;
  key = player.bribeTotals[BRIBE_BODY.POLICE];
  if (key > POLICE_RELIEF_CURVE[1].key) {
    do {
      tier = int16(tier + 1);
      key = POLICE_RELIEF_CURVE[tier + 1].key;
    } while (key < player.bribeTotals[BRIBE_BODY.POLICE]);
  }
  tierBase = POLICE_RELIEF_CURVE[tier].key;
  diff = (player.bribeTotals[BRIBE_BODY.POLICE] - tierBase) | 0;
  value = mul(fromDouble(POLICE_RELIEF_CURVE[tier + 1].value), fromInt32(diff));
  diff = (POLICE_RELIEF_CURVE[tier + 1].key - tierBase) | 0;
  value = div(value, fromInt32(diff));
  value = add(value, fromDouble(POLICE_RELIEF_CURVE[tier].value));
  const policeRelief = toFloat32(value);
  return { incomeHeat, policeRelief, tierBase };
}
