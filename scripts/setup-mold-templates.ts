import { network } from "hardhat";
import ADDRESSES from "../config/Addresses.json";
import { getAllWeaponTypeIds, WEAPON_TYPES } from "../config/game-constants";
import initialWeaponsData from "../config/metadata/InitialWeaponsData.json";

async function main() {
  const { viem } = await network.connect();
  const [deployer] = await viem.getWalletClients();

  console.log(
    "Setting up Mold templates with the account:",
    deployer.account.address
  );

  const weaponMoldAddress = ADDRESSES.core.weaponMold;
  const weaponMold = await viem.getContractAt(
    "WeaponMold",
    weaponMoldAddress as `0x${string}`
  );

  console.log("\n=== Setting up Weapon Mold Templates ===");
  
  // Iterate over all weapon types
  for (const weaponTypeId of getAllWeaponTypeIds()) {
    const weaponType = WEAPON_TYPES[weaponTypeId];
    const weaponTypeName = weaponType.name.toLowerCase();

    console.log(`\nSetting template for: ${weaponType.name} (ID: ${weaponType.id})`);

    // Get the initial template data for this weapon type
    const initialTemplate = initialWeaponsData[weaponTypeName as keyof typeof initialWeaponsData];

    if (!initialTemplate) {
      console.log(`  ⚠ No initial data found for ${weaponType.name}, skipping...`);
      continue;
    }

    try {
      // Create the weapon template in the mold
      const txHash = await weaponMold.write.setWeaponTemplate([
        weaponType.id,
        initialTemplate.name,
        initialTemplate.description,
        initialTemplate.image,
        initialTemplate.stats,
        initialTemplate.abilities,
      ]);

      await (await viem.getPublicClient()).waitForTransactionReceipt({ hash: txHash });
      console.log(`  ✓ Template set successfully: ${txHash}`);
    } catch (error: any) {
      console.log(`  ✗ Error setting template: ${error.message}`);
    }
  }

  console.log("\n✅ Mold template setup complete!");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });