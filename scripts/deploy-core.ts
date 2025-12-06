import { network } from "hardhat";
import * as fs from "fs";
import * as path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function main() {
  const { viem } = await network.connect();
  const [ deployer ] = await viem.getWalletClients();

  // Deploy the WeaponMold contract first
  console.log("\nDeploying WeaponMold...");
  const weaponMold = await viem.deployContract("WeaponMold", [
    deployer.account.address // initialOwner
  ]);
  console.log("WeaponMold deployed to:", weaponMold.address);

  // Deploy the WeaponAnvil contract
  console.log("\nDeploying WeaponAnvil...");
  const weaponAnvil = await viem.deployContract("WeaponAnvil", [
    deployer.account.address, // initialOwner
  ]);
  console.log("WeaponAnvil deployed to:", weaponAnvil.address);

  // Deploy the Weapon contract with the WeaponMold address
  console.log("\nDeploying Weapon...");
  const weapon = await viem.deployContract("Weapon", [
    deployer.account.address, // initialOwner
    deployer.account.address, // serverAddress (using deployer as server for now)
    weaponMold.address,       // weaponMoldAddress
    weaponAnvil.address       // weaponAnvilAddress
  ]);
  console.log("Weapon deployed to:", weapon.address);

  // Link the Weapon contract to the WeaponAnvil
  console.log("\nLinking Weapon to WeaponAnvil...");
  try {
    const linkTxHash = await weaponAnvil.write.setWeapon([
      weapon.address
    ]);
    await (await viem.getPublicClient()).waitForTransactionReceipt({ hash: linkTxHash });
    console.log("Weapon linked to WeaponAnvil with tx:", linkTxHash);
  } catch (error) {
    console.error("Error linking Weapon to WeaponAnvil:", error);
  }

  // Update Addresses.json
  const addressesPath = path.join(__dirname, "..", "config", "Addresses.json");
  const addressesData = JSON.parse(fs.readFileSync(addressesPath, "utf8"));

  addressesData.core.weapon = weapon.address;
  addressesData.core.weaponMold = weaponMold.address;
  addressesData.core.weaponAnvil = weaponAnvil.address;

  fs.writeFileSync(addressesPath, JSON.stringify(addressesData, null, 2));
  console.log("\n✅ Addresses saved to config/Addresses.json");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });