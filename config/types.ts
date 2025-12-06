/**
 * TypeScript types that mirror Solidity structs
 */

import { WeaponTypeId, ElementId } from "./game-constants";

// Mirror of WeaponTypes.sol structs
export interface OffensiveStats {
  sharpDamage: number;
  bluntDamage: number;
  burnDamage: number;
  pierce: number;
  lethality: number;
}

export interface DefensiveStats {
  sharpResistance: number;
  bluntResistance: number;
  burnResistance: number;
  guard: number;
}

export interface WeaponStats {
  health: number;
  speed: number;
  mind: number;
  offensiveStats: OffensiveStats;
  defensiveStats: DefensiveStats;
  handling: number;
}

export interface WeaponData {
  name: string;
  description: string;
  image: string;
  level: number;
  tier: number;
  weaponTypeId: WeaponTypeId;
  elementId: ElementId;
  stats: WeaponStats;
  xp: number;
  abilities: string[];
}

// Template types for WeaponAnvil
export interface TierTemplate {
  xpRequiredPerLevel: number;
  basicMaterialCost: bigint;
  elementMaterialCost: bigint;
  baseStatBonus: WeaponStats;
}

export interface TierUpgradeTemplate {
  advancedMaterialCost: bigint;
  elementAdvancedMaterialCost: bigint;
  newName: string;
  newImage: string;
  baseStatBonus: WeaponStats;
  newAbilities: string[];
}

// Token configuration types
export interface TokenConfig {
  weaponTypeId: WeaponTypeId;
  tier: number;
  basicToken: string;
  advancedToken: string;
}

export interface ElementTokenConfig {
  weaponTypeId: WeaponTypeId;
  elementId: ElementId;
  tier: number;
  basicToken: string;
  advancedToken: string;
}

export interface ElementInfusionConfig {
  elementId: ElementId;
  token: string;
  cost: bigint;
}

// Network-specific configuration
export interface NetworkConfig {
  weaponTypeTokens: TokenConfig[];
  elementTokens: ElementTokenConfig[];
  elementInfusionTokens: ElementInfusionConfig[];
}

export interface DeploymentConfig {
  networks: {
    [network: string]: NetworkConfig;
  };
}

// NFT types

export type Attribute = {
  trait_type: string;
  value: string | string[];
};

export type NFTMetadata = {
  name: string;
  description: string;
  image: string;
  attributes: Attribute[];
};