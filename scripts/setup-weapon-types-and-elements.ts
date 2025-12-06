import { network } from "hardhat";
import { 
  WEAPON_TYPES, 
  ELEMENTS, 
  getAllWeaponTypeIds, 
  getAllElementIds 
} from "../config/game-constants";
import ADDRESSES from "../config/Addresses.json";

/**
 * Setup script to populate the WeaponRegistry with weapon types and elements
 */
async function main() {
  const { viem } = await network.connect();
  const [ deployer ] = await viem.getWalletClients();

  console.log("Setting up registry with the account:", deployer.account.address);

  const weaponAddress = ADDRESSES.core.weapon;
  const weapon = await viem.getContractAt("Weapon", weaponAddress as `0x${string}`);

  // Add all weapon types
  console.log("\n=== Adding Weapon Types ===");
  for (const weaponTypeId of getAllWeaponTypeIds()) {
    const weaponType = WEAPON_TYPES[weaponTypeId];
    console.log(`Adding weapon type: ${weaponType.name} (ID: ${weaponType.id})`);

    try {
      const txHash = await weapon.write.addWeaponType([
        weaponType.id,
        weaponType.name
      ]);
      await (await viem.getPublicClient()).waitForTransactionReceipt({ hash: txHash });
      console.log(`  ✓ Transaction hash: ${txHash}`);
    } catch (error: any) {
      console.log(`  ⚠ Already exists or error: ${error.message}`);
    }
  }

  // Add all elements
  console.log("\n=== Adding Elements ===");
  for (const elementId of getAllElementIds()) {
    // Skip NONE (0) as it's set in constructor
    if (elementId === 0) continue;

    const element = ELEMENTS[elementId];
    console.log(`Adding element: ${element.name} (ID: ${element.id})`);

    try {
      const txHash = await weapon.write.addElement([
        element.id,
        element.name
      ]);
      await (await viem.getPublicClient()).waitForTransactionReceipt({ hash: txHash });
      console.log(`  ✓ Transaction hash: ${txHash}`);
    } catch (error: any) {
      console.log(`  ⚠ Already exists or error: ${error.message}`);
    }
  }

  console.log("\n✅ Registry setup complete!");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
