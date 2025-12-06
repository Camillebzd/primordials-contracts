/**
 * Game Constants - Single Source of Truth for Weapon Types, Elements, and IDs
 * 
 * This file provides TypeScript types and constants that mirror the on-chain registry.
 * Keep this synchronized with your on-chain WeaponRegistry configuration.
 */

// ============ WEAPON TYPES ============

export enum WeaponTypeId {
  SWORD = 1,
}

export const WEAPON_TYPES = {
  [WeaponTypeId.SWORD]: {
    id: WeaponTypeId.SWORD,
    name: "Sword",
    description: "A balanced weapon for offense and defense",
  },
} as const;

// ============ ELEMENTS ============

export enum ElementId {
  NONE = 0,
  FIRE = 1,
}

export const ELEMENTS = {
  [ElementId.NONE]: {
    id: ElementId.NONE,
    name: "None",
    description: "No elemental affinity",
  },
  [ElementId.FIRE]: {
    id: ElementId.FIRE,
    name: "Fire",
    description: "Burns enemies over time",
  },
} as const;

// ============ TIER CONSTANTS ============

export const TIER_CONFIG = {
  MAX_TIERS: 8,
  LEVELS_PER_TIER: 10,
  
  getTierFromLevel: (level: number): number => {
    return Math.floor((level - 1) / TIER_CONFIG.LEVELS_PER_TIER) + 1;
  },
  
  getMaxLevelForTier: (tier: number): number => {
    return tier * TIER_CONFIG.LEVELS_PER_TIER;
  },
  
  getTierStartLevel: (tier: number): number => {
    return (tier - 1) * TIER_CONFIG.LEVELS_PER_TIER + 1;
  },
} as const;

// ============ HELPER TYPES ============

export type WeaponType = typeof WEAPON_TYPES[keyof typeof WEAPON_TYPES];
export type Element = typeof ELEMENTS[keyof typeof ELEMENTS];

// Helper functions
export const getWeaponTypeName = (id: WeaponTypeId): string => {
  return WEAPON_TYPES[id]?.name ?? "Unknown";
};

export const getElementName = (id: ElementId): string => {
  return ELEMENTS[id]?.name ?? "Unknown";
};

export const getWeaponTypeById = (id: WeaponTypeId): WeaponType | undefined => {
  return WEAPON_TYPES[id];
};

export const getElementById = (id: ElementId): Element | undefined => {
  return ELEMENTS[id];
};

// Get all weapon type IDs as array
export const getAllWeaponTypeIds = (): WeaponTypeId[] => {
  return Object.keys(WEAPON_TYPES).map(id => parseInt(id) as WeaponTypeId);
};

// Get all element IDs as array
export const getAllElementIds = (): ElementId[] => {
  return Object.keys(ELEMENTS).map(id => parseInt(id) as ElementId);
};
