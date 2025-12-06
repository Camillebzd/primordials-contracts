import { network } from "hardhat";
import { WeaponTypeId, getWeaponTypeName } from "../config/game-constants";
import ADDRESSES from "../config/Addresses.json";

async function main() {
  const { viem } = await network.connect();
  const [ deployer ] = await viem.getWalletClients();

  console.log("Requesting weapon with the account:", deployer.account.address);

  const weaponAddress = ADDRESSES.core.weapon;
  const weapon = await viem.getContractAt("Weapon", weaponAddress as `0x${string}`);
  const weaponType = WeaponTypeId.SWORD;

  console.log(`Requesting weapon type: ${getWeaponTypeName(weaponType)} (ID: ${weaponType})`);

  try {
    const txHash = await weapon.write.requestWeapon([weaponType]);
    console.log("Transaction hash for requesting weapon:", txHash);
  } catch (error) {
    console.error("Error requesting weapon:", error);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });