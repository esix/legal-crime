// Favour ladders: the (district class, value tier) → favour if-chains of the permit, raid and demolish checks.
// <imports>
import { getBusinessValueTier } from "./cityMap.ts";
import { DISTRICT_CLASS, FAVOUR } from "./ids.ts";
// </imports>

/** One rung of a favour ladder: the favour that a business of this district class and value tier needs. */
export interface FavourLadderStep {
    districtClass: number;
    tier: number;                    // getBusinessValueTier
    favour: number;
}

// The permit favours of opening or converting to a business type (CPlayer.canOpenBusiness and getPermitFavourCost,
// CUpgradeBusinessCommand), in the order the original tests them. Slum tier 0 needs no favour and is not a rung: the
// callers that allow it test it first. PERMIT_CENTER_TIER2 is a politician favour, the others are police favours.
export const PERMIT_FAVOURS: FavourLadderStep[] = [
    { districtClass: DISTRICT_CLASS.SLUM, tier: 1, favour: FAVOUR.PERMIT_SLUM_TIER1 },
    { districtClass: DISTRICT_CLASS.SLUM, tier: 2, favour: FAVOUR.PERMIT_SLUM_TIER2 },
    { districtClass: DISTRICT_CLASS.MIDDLE_CLASS, tier: 0, favour: FAVOUR.PERMIT_MIDDLE_TIER0 },
    { districtClass: DISTRICT_CLASS.MIDDLE_CLASS, tier: 1, favour: FAVOUR.PERMIT_MIDDLE_TIER1 },
    { districtClass: DISTRICT_CLASS.MIDDLE_CLASS, tier: 2, favour: FAVOUR.PERMIT_MIDDLE_TIER2 },
    { districtClass: DISTRICT_CLASS.CENTER, tier: 0, favour: FAVOUR.PERMIT_CENTER_TIER0 },
    { districtClass: DISTRICT_CLASS.CENTER, tier: 1, favour: FAVOUR.PERMIT_CENTER_TIER1 },
    { districtClass: DISTRICT_CLASS.CENTER, tier: 2, favour: FAVOUR.PERMIT_CENTER_TIER2 },
];

// The raid favours: the favour a raid that the player pays with favours costs (CBusinessBuilding's raid button,
// CPoliceRaidCommand), in the order the original tests them. Middle-class tier 2 and the center cost nothing.
export const RAID_FAVOURS: FavourLadderStep[] = [
    { districtClass: DISTRICT_CLASS.SLUM, tier: 0, favour: FAVOUR.RAID_SLUM_TIER0 },
    { districtClass: DISTRICT_CLASS.SLUM, tier: 1, favour: FAVOUR.RAID_SLUM_TIER1 },
    { districtClass: DISTRICT_CLASS.SLUM, tier: 2, favour: FAVOUR.RAID_SLUM_TIER2 },
    { districtClass: DISTRICT_CLASS.MIDDLE_CLASS, tier: 0, favour: FAVOUR.RAID_MIDDLE_TIER0 },
    { districtClass: DISTRICT_CLASS.MIDDLE_CLASS, tier: 1, favour: FAVOUR.RAID_MIDDLE_TIER1 },
];

// The demolish favours (CBusinessBuilding's demolish button and its DEMOLISH action). Only slum businesses can be
// demolished.
export const DEMOLISH_FAVOURS: FavourLadderStep[] = [
    { districtClass: DISTRICT_CLASS.SLUM, tier: 0, favour: FAVOUR.DEMOLISH_SLUM_TIER0 },
    { districtClass: DISTRICT_CLASS.SLUM, tier: 1, favour: FAVOUR.DEMOLISH_SLUM_TIER1 },
    { districtClass: DISTRICT_CLASS.SLUM, tier: 2, favour: FAVOUR.DEMOLISH_SLUM_TIER2 },
];

// Helper (not an original function): walks a favour ladder as the original's if-chains do. For each rung it calls
// districtClassOf() and compares the result with the rung's district class, then calls
// getBusinessValueTier(businessType) and compares it with the rung's tier, then, if tryFavour is given, calls it
// (hasFavoursFor or spendFavoursFor) with the rung's favour. Each test runs only when the ones before it matched.
// Returns the first rung where all of them match, or null.
export function findFavourLadderStep(ladder: FavourLadderStep[], districtClassOf: () => number, businessType: number,
    tryFavour?: (favour: number) => number): FavourLadderStep | null {
    for (const step of ladder) {
        if (districtClassOf() === step.districtClass) {
            if (getBusinessValueTier(businessType) === step.tier) {
                if (tryFavour === undefined || tryFavour(step.favour) !== 0) {
                    return step;
                }
            }
        }
    }
    return null;
}
