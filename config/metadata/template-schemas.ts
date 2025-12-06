import { z } from "zod";

// Define allowed keys as enums
const WeaponTypeKeySchema = z.enum(["sword"]);
const ElementKeySchema = z.enum(["none", "fire"]);
const NoneTierKeySchema = z.enum(["1"]);
const ElementTierKeySchema = z.enum(["2", "3", "4", "5", "6", "7", "8"]);
const ElementUpgradeTierKeySchema = z.enum(["2", "3", "4", "5", "6", "7"]);

// Stats schemas
const OffensiveStatsSchema = z.object({
  sharpDamage: z.number(),
  bluntDamage: z.number(),
  burnDamage: z.number(),
  pierce: z.number(),
  lethality: z.number(),
});

const DefensiveStatsSchema = z.object({
  sharpResistance: z.number(),
  bluntResistance: z.number(),
  burnResistance: z.number(),
  guard: z.number(),
});

const WeaponStatsSchema = z.object({
  health: z.number(),
  speed: z.number(),
  mind: z.number(),
  handling: z.number(),
  offensiveStats: OffensiveStatsSchema,
  defensiveStats: DefensiveStatsSchema,
});

// Level template schema (for leveling within a tier)
const TierLevelDataSchema = z.object({
  xpRequiredPerLevel: z.number(),
  basicMaterialCost: z.number(),
  elementMaterialCost: z.number(),
  baseStatBonus: WeaponStatsSchema,
});

// Upgrade template schema (for tier upgrades)
const TierUpgradeDataSchema = z.object({
  advancedMaterialCost: z.number(),
  elementAdvancedMaterialCost: z.number(),
  newName: z.string(),
  newImage: z.string(),
  baseStatBonus: WeaponStatsSchema,
  newAbilities: z.array(z.string()),
});

// Element templates with restricted tier keys
// None element only has tier 1
const NoneElementLevelTemplatesSchema = z.record(NoneTierKeySchema, TierLevelDataSchema);
const NoneElementUpgradeTemplatesSchema = z.record(NoneTierKeySchema, TierUpgradeDataSchema);

// Regular elements have tiers 2-8 for leveling, but only 2-7 for upgrades (can't upgrade beyond tier 8)
const ElementLevelTemplatesSchema = z.record(ElementTierKeySchema, TierLevelDataSchema);
const ElementUpgradeTemplatesSchema = z.record(ElementUpgradeTierKeySchema, TierUpgradeDataSchema);

// Weapon templates with restricted element keys
const WeaponLevelTemplatesSchema = z.object({
  none: NoneElementLevelTemplatesSchema,
  fire: ElementLevelTemplatesSchema,
});

const WeaponUpgradeTemplatesSchema = z.object({
  none: NoneElementUpgradeTemplatesSchema,
  fire: ElementUpgradeTemplatesSchema,
});

// Root schemas with restricted weapon type keys
export const LevelTemplatesSchema = z.record(WeaponTypeKeySchema, WeaponLevelTemplatesSchema);
export const UpgradeTemplatesSchema = z.record(WeaponTypeKeySchema, WeaponUpgradeTemplatesSchema);

// Infer TypeScript types from schemas
export type WeaponTypeKey = z.infer<typeof WeaponTypeKeySchema>;
export type ElementKey = z.infer<typeof ElementKeySchema>;
export type NoneTierKey = z.infer<typeof NoneTierKeySchema>;
export type ElementTierKey = z.infer<typeof ElementTierKeySchema>;
export type ElementUpgradeTierKey = z.infer<typeof ElementUpgradeTierKeySchema>;
export type LevelTemplatesType = z.infer<typeof LevelTemplatesSchema>;
export type UpgradeTemplatesType = z.infer<typeof UpgradeTemplatesSchema>;
export type WeaponLevelTemplates = z.infer<typeof WeaponLevelTemplatesSchema>;
export type WeaponUpgradeTemplates = z.infer<typeof WeaponUpgradeTemplatesSchema>;
export type NoneElementLevelTemplates = z.infer<typeof NoneElementLevelTemplatesSchema>;
export type NoneElementUpgradeTemplates = z.infer<typeof NoneElementUpgradeTemplatesSchema>;
export type ElementLevelTemplates = z.infer<typeof ElementLevelTemplatesSchema>;
export type ElementUpgradeTemplates = z.infer<typeof ElementUpgradeTemplatesSchema>;
export type TierLevelData = z.infer<typeof TierLevelDataSchema>;
export type TierUpgradeData = z.infer<typeof TierUpgradeDataSchema>;

// Validation functions
export function validateLevelTemplates(data: unknown): LevelTemplatesType {
  return LevelTemplatesSchema.parse(data);
}

export function validateUpgradeTemplates(data: unknown): UpgradeTemplatesType {
  return UpgradeTemplatesSchema.parse(data);
}
