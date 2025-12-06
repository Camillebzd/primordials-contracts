import { network } from "hardhat";
import * as fs from "fs";
import * as path from "path";
import { fileURLToPath } from "url";
import { getAllElementIds, ELEMENTS, TIER_CONFIG } from "../config/game-constants";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function main() {
  const { viem } = await network.connect();
  const [ deployer ] = await viem.getWalletClients();

  console.log("\n=== Deploying Material Contracts ===");
  console.log("Deployer:", deployer.account.address);

  // Load addresses.json
  const addressesPath = path.join(__dirname, "..", "config", "addresses.json");
  const addressesData = JSON.parse(fs.readFileSync(addressesPath, "utf8"));

  // Initialize materials structure
  if (!addressesData.materials) {
    addressesData.materials = {};
  }
  if (!addressesData.materials.normal) {
    addressesData.materials.normal = {};
  }
  if (!addressesData.materials.elements) {
    addressesData.materials.elements = {};
  }

  // Deploy normal materials (basic and advanced) per tier - shared across all weapon types
  console.log("\n--- Deploying Normal Materials (Shared) ---");
  for (let tier = 1; tier <= TIER_CONFIG.MAX_TIERS; tier++) {
    console.log(`\n  Tier ${tier}`);
    
    // Initialize tier structure if not exists
    if (!addressesData.materials.normal[tier.toString()]) {
      addressesData.materials.normal[tier.toString()] = {};
    }

    // Deploy basic normal material
    const basicName = `Basic Material T${tier}`;
    const basicSymbol = `BASIC_MAT_T${tier}`;
    
    console.log(`    Deploying ${basicName} (${basicSymbol})...`);
    const basicMaterial = await viem.deployContract("Material", [
      deployer.account.address,
      basicName,
      basicSymbol
    ]);
    console.log(`    ✓ Basic: ${basicMaterial.address}`);
    
    // Deploy advanced normal material
    const advancedName = `Advanced Material T${tier}`;
    const advancedSymbol = `ADV_MAT_T${tier}`;
    
    console.log(`    Deploying ${advancedName} (${advancedSymbol})...`);
    const advancedMaterial = await viem.deployContract("Material", [
      deployer.account.address,
      advancedName,
      advancedSymbol
    ]);
    console.log(`    ✓ Advanced: ${advancedMaterial.address}`);

    // Save addresses
    addressesData.materials.normal[tier.toString()].basic = basicMaterial.address;
    addressesData.materials.normal[tier.toString()].advanced = advancedMaterial.address;
  }  // Deploy element materials (normal and advanced) per element per tier
  console.log("\n--- Deploying Element Materials ---");
  for (const elementId of getAllElementIds()) {
    // Skip NONE element (0)
    if (elementId === 0) continue;

    const element = ELEMENTS[elementId];
    const elementName = element.name.toLowerCase();

    // Initialize structure if not exists
    if (!addressesData.materials.elements[elementName]) {
      addressesData.materials.elements[elementName] = {};
    }

    // Elements start at tier 2
    for (let tier = 2; tier <= TIER_CONFIG.MAX_TIERS; tier++) {
      console.log(`\n  ${element.name} - Tier ${tier}`);

      // Initialize tier structure if not exists
      if (!addressesData.materials.elements[elementName][tier.toString()]) {
        addressesData.materials.elements[elementName][tier.toString()] = {};
      }

      // Deploy basic element material
      const basicName = `${element.name} Material T${tier}`;
      const basicSymbol = `${element.name.toUpperCase()}_MAT_T${tier}`;

      console.log(`    Deploying ${basicName} (${basicSymbol})...`);
      const basicMaterial = await viem.deployContract("Material", [
        deployer.account.address,
        basicName,
        basicSymbol
      ]);
      console.log(`    ✓ Basic: ${basicMaterial.address}`);

      // Deploy advanced element material
      const advancedName = `${element.name} Advanced Material T${tier}`;
      const advancedSymbol = `${element.name.toUpperCase()}_AMAT_T${tier}`;
      
      console.log(`    Deploying ${advancedName} (${advancedSymbol})...`);
      const advancedMaterial = await viem.deployContract("Material", [
        deployer.account.address,
        advancedName,
        advancedSymbol
      ]);
      console.log(`    ✓ Advanced: ${advancedMaterial.address}`);

      // Save addresses
      addressesData.materials.elements[elementName][tier.toString()].basic = basicMaterial.address;
      addressesData.materials.elements[elementName][tier.toString()].advanced = advancedMaterial.address;
    }

    // Deploy infusion material for this element
    console.log(`\n  ${element.name} - Infusion Material`);
    
    const infusionName = `${element.name} Infusion Material`;
    const infusionSymbol = `${element.name.toUpperCase()}_INFUSION`;
    
    console.log(`    Deploying ${infusionName} (${infusionSymbol})...`);
    const infusionMaterial = await viem.deployContract("Material", [
      deployer.account.address,
      infusionName,
      infusionSymbol
    ]);
    console.log(`    ✓ Infusion: ${infusionMaterial.address}`);

    // Save infusion address
    addressesData.materials.elements[elementName].infusion = infusionMaterial.address;
  }

  // Save updated addresses
  fs.writeFileSync(addressesPath, JSON.stringify(addressesData, null, 2));
  console.log("\n✅ All materials deployed and addresses saved to config/addresses.json");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });