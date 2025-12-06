import { network } from "hardhat";
import ADDRESSES from "../config/Addresses.json";
import { getAllWeaponTypeIds, getAllElementIds, WEAPON_TYPES, ELEMENTS } from "../config/game-constants";
import levelTemplatesDataRaw from "../config/metadata/LevelTemplates.json";
import upgradeTemplatesDataRaw from "../config/metadata/UpgradeTemplates.json";
import { 
  validateLevelTemplates, 
  validateUpgradeTemplates,
  type WeaponTypeKey,
  type ElementKey,
  type ElementTierKey,
  type ElementUpgradeTierKey,
  type LevelTemplatesType,
  type UpgradeTemplatesType,
  type ElementLevelTemplates,
  type ElementUpgradeTemplates
} from "../config/metadata/template-schemas";

async function main() {
  const { viem } = await network.connect();
  const [deployer] = await viem.getWalletClients();

  console.log(
    "Setting up Anvil templates with the account:",
    deployer.account.address
  );

  const weaponAnvilAddress = ADDRESSES.core.weaponAnvil;
  const weaponAnvil = await viem.getContractAt(
    "WeaponAnvil",
    weaponAnvilAddress as `0x${string}`
  );

  const publicClient = await viem.getPublicClient();

  // Validate JSON data with Zod schemas - will throw clear error if invalid
  let levelTemplatesData: LevelTemplatesType;
  let upgradeTemplatesData: UpgradeTemplatesType;
  
  try {
    levelTemplatesData = validateLevelTemplates(levelTemplatesDataRaw);
    upgradeTemplatesData = validateUpgradeTemplates(upgradeTemplatesDataRaw);
  } catch (error) {
    console.error("❌ Invalid template data:", error);
    throw new Error("Failed to validate template data");
  }

  // ============ SETUP TIER TEMPLATES ============
  console.log("\n=== Setting up Tier Templates (Level Up) ===");

  // Iterate over all weapon types
  for (const weaponTypeId of getAllWeaponTypeIds()) {
    const weaponType = WEAPON_TYPES[weaponTypeId];
    const weaponTypeName = weaponType.name.toLowerCase() as WeaponTypeKey;

    console.log(`\n--- ${weaponType.name} (ID: ${weaponType.id}) ---`);

    const weaponLevelTemplates = levelTemplatesData[weaponTypeName];

    if (!weaponLevelTemplates) {
      console.log(`  ⚠ No level templates found for ${weaponType.name}, skipping...`);
      continue;
    }

    // First: Set tier 1 with elementId = 0 (None)
    console.log(`  Tier 1 (Element: None)`);
    const noElementData = weaponLevelTemplates.none;

    const tier1Data = noElementData["1"];

    try {
      const txHash = await weaponAnvil.write.setTierTemplate([
        weaponType.id,
        0, // elementId = 0 for "none"
        1, // tier 1
        {
          xpRequiredPerLevel: tier1Data.xpRequiredPerLevel,
          basicMaterialCost: BigInt(tier1Data.basicMaterialCost),
          elementMaterialCost: BigInt(tier1Data.elementMaterialCost),
          baseStatBonus: tier1Data.baseStatBonus,
        },
      ]);

      await publicClient.waitForTransactionReceipt({ hash: txHash });
      console.log(`    ✓ Tier 1 template set: ${txHash}`);
    } catch (error: any) {
      console.log(`    ✗ Error setting tier 1: ${error.message}`);
    }

    // Then: Iterate over all elements for tier 2-8
    for (const elementId of getAllElementIds()) {
      // Skip NONE (0) as it's only for tier 1
      if (elementId === 0) continue;

      const element = ELEMENTS[elementId];
      const elementName = element.name.toLowerCase() as ElementKey;
      console.log(`    Element: ${element.name} (ID: ${element.id})`);

      const elementTemplates = weaponLevelTemplates[elementName] as ElementLevelTemplates | undefined;

      if (!elementTemplates) {
        console.log(`      ⚠ No templates for ${element.name}, skipping...`);
        continue;
      }

      // Iterate through tiers 2-8 for this element
      const tierKeys: ElementTierKey[] = ["2", "3", "4", "5", "6", "7", "8"];

      for (const tierKey of tierKeys) {
        const tier = parseInt(tierKey);
        const tierData = elementTemplates[tierKey];

        if (!tierData) {
          console.log(`      ⚠ No data for tier ${tier}, skipping...`);
          continue;
        }

        try {
          const txHash = await weaponAnvil.write.setTierTemplate([
            weaponType.id,
            element.id,
            tier,
            {
              xpRequiredPerLevel: tierData.xpRequiredPerLevel,
              basicMaterialCost: BigInt(tierData.basicMaterialCost),
              elementMaterialCost: BigInt(tierData.elementMaterialCost),
              baseStatBonus: tierData.baseStatBonus,
            },
          ]);

          await publicClient.waitForTransactionReceipt({ hash: txHash });
          console.log(`      ✓ Tier ${tier} template set: ${txHash}`);
        } catch (error: any) {
          console.log(`      ✗ Error setting tier ${tier}: ${error.message}`);
        }
      }
    }
  }

  // ============ SETUP TIER UPGRADE TEMPLATES ============
  console.log("\n=== Setting up Tier Upgrade Templates ===");

  // Iterate over all weapon types
  for (const weaponTypeId of getAllWeaponTypeIds()) {
    const weaponType = WEAPON_TYPES[weaponTypeId];
    const weaponTypeName = weaponType.name.toLowerCase() as WeaponTypeKey;

    console.log(`\n--- ${weaponType.name} (ID: ${weaponType.id}) ---`);

    const weaponUpgradeTemplates = upgradeTemplatesData[weaponTypeName];

    if (!weaponUpgradeTemplates) {
      console.log(`  ⚠ No upgrade templates found for ${weaponType.name}, skipping...`);
      continue;
    }

    // First: Set tier 1 upgrade with elementId = 0 (None)
    console.log(`  Tier 1 Upgrade (Element: None)`);
    const tier1UpgradeTemplates = weaponUpgradeTemplates.none;

    const tierData = tier1UpgradeTemplates["1"];

    try {
      const txHash = await weaponAnvil.write.setTierUpgradeTemplate([
        weaponType.id,
        0, // elementId = 0 for "none"
        1, // tier 1 upgrade
        {
          advancedMaterialCost: BigInt(tierData.advancedMaterialCost),
          elementAdvancedMaterialCost: BigInt(tierData.elementAdvancedMaterialCost),
          newName: tierData.newName,
          newImage: tierData.newImage,
          baseStatBonus: tierData.baseStatBonus,
          newAbilities: tierData.newAbilities,
        },
      ]);

      await publicClient.waitForTransactionReceipt({ hash: txHash });
      console.log(`    ✓ Tier 1 upgrade template set: ${txHash}`);
    } catch (error: any) {
      console.log(`    ✗ Error setting tier 1 upgrade: ${error.message}`);
    }

    // Then: Iterate over all elements for tier 2-8 upgrades
    for (const elementId of getAllElementIds()) {
      // Skip NONE (0) as it's only for tier 1
      if (elementId === 0) continue;

      const element = ELEMENTS[elementId];
      const elementName = element.name.toLowerCase() as ElementKey;
      console.log(`    Element: ${element.name} (ID: ${element.id})`);

      const elementUpgradeTemplates = weaponUpgradeTemplates[elementName] as ElementUpgradeTemplates | undefined;
      
      if (!elementUpgradeTemplates) {
        console.log(`      ⚠ No upgrade templates for ${element.name}, skipping...`);
        continue;
      }

      // Iterate through tier upgrades 2-7 for this element (can't upgrade beyond tier 8)
      const tierKeys: ElementUpgradeTierKey[] = ["2", "3", "4", "5", "6", "7"];

      for (const tierKey of tierKeys) {
        const tier = parseInt(tierKey);
        const tierData = elementUpgradeTemplates[tierKey];

        if (!tierData) {
          console.log(`      ⚠ No data for tier ${tier} upgrade, skipping...`);
          continue;
        }

        try {
          const txHash = await weaponAnvil.write.setTierUpgradeTemplate([
            weaponType.id,
            element.id,
            tier,
            {
              advancedMaterialCost: BigInt(tierData.advancedMaterialCost),
              elementAdvancedMaterialCost: BigInt(tierData.elementAdvancedMaterialCost),
              newName: tierData.newName,
              newImage: tierData.newImage,
              baseStatBonus: tierData.baseStatBonus,
              newAbilities: tierData.newAbilities,
            },
          ]);

          await publicClient.waitForTransactionReceipt({ hash: txHash });
          console.log(`      ✓ Tier ${tier} upgrade template set: ${txHash}`);
        } catch (error: any) {
          console.log(`      ✗ Error setting tier ${tier} upgrade: ${error.message}`);
        }
      }
    }
  }
  console.log("\n✅ Anvil template setup complete!");

  // ============ SETUP MATERIALS ============
  console.log("\n=== Setting up Material Tokens ===");

  // Setup normal (shared) materials for tiers 1-8
  console.log("\n--- Setting up Normal Materials (Shared) ---");
  for (let tier = 1; tier <= 8; tier++) {
    const tierData = ADDRESSES.materials.normal[tier.toString() as keyof typeof ADDRESSES.materials.normal];

    if (!tierData) {
      console.log(`  ⚠ No material addresses found for tier ${tier}, skipping...`);
      continue;
    }

    try {
      const txHash = await weaponAnvil.write.setBasicMaterials([
        tier,
        tierData.basic as `0x${string}`,
        tierData.advanced as `0x${string}`
      ]);

      await publicClient.waitForTransactionReceipt({ hash: txHash });
      console.log(`  ✓ Tier ${tier} normal materials set: ${txHash}`);
    } catch (error: any) {
      console.log(`  ✗ Error setting tier ${tier} normal materials: ${error.message}`);
    }
  }

  // Setup element materials for each element (tiers 2-8)
  console.log("\n--- Setting up Element Materials ---");
  for (const elementId of getAllElementIds()) {
    // Skip NONE (0) as it doesn't have element materials
    if (elementId === 0) continue;

    const element = ELEMENTS[elementId];
    const elementName = element.name.toLowerCase() as keyof typeof ADDRESSES.materials.elements;
    const elementData = ADDRESSES.materials.elements[elementName];

    if (!elementData) {
      console.log(`  ⚠ No material addresses found for ${element.name}, skipping...`);
      continue;
    }

    console.log(`\n  Element: ${element.name} (ID: ${element.id})`);

    // Setup tier-based materials (2-8)
    for (let tier = 2; tier <= 8; tier++) {
      const tierData = elementData[tier.toString() as keyof Omit<typeof elementData, 'infusion'>];

      if (!tierData || typeof tierData === 'string') {
        console.log(`    ⚠ No material addresses found for tier ${tier}, skipping...`);
        continue;
      }

      try {
        const txHash = await weaponAnvil.write.setElementMaterials([
          element.id,
          tier,
          tierData.basic as `0x${string}`,
          tierData.advanced as `0x${string}`
        ]);

        await publicClient.waitForTransactionReceipt({ hash: txHash });
        console.log(`    ✓ Tier ${tier} element materials set: ${txHash}`);
      } catch (error: any) {
        console.log(`    ✗ Error setting tier ${tier} element materials: ${error.message}`);
      }
    }

    // Setup infusion material
    if (elementData.infusion) {
      try {
        const txHash = await weaponAnvil.write.setElementInfusionMaterial([
          element.id,
          elementData.infusion as `0x${string}`
        ]);

        await publicClient.waitForTransactionReceipt({ hash: txHash });
        console.log(`    ✓ Infusion material set: ${txHash}`);
      } catch (error: any) {
        console.log(`    ✗ Error setting infusion material: ${error.message}`);
      }
    }
  }

  console.log("\n✅ Material setup complete!");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
