# Primordials contracts

Primordials is a protocol to create and evolve dynamic NFTs. This repository contains all the smart contracts and script needed to deploy and setup the on-chain side.

The NFTs metadata are stored and generate directly on-chain. It allows the protocol to modify them following certain rules in order to create an evolution and customisation path.

## Setup the repo

Run:
```bash
pnpm i
```

Then, create a `.env` file following the `.env.example`.

## The protocol

Overview:
1. The core contracts
    - Weapon, contains the NFT logic
    - Mold, contains the templates to create weapons
    - Anvil, contains the templates to level up and upgrade weapons
2. Material contracts
    - basic and advanced materials, materials used by all the weapons with specific tier
    - basic and advanced elemental materials, materials used by all the weapons with a specific element and tier

## Deployment & Setup

### Deploy

In order to deploy the core part and the materials, you will need to run:
```bash
npx hardhat run scripts/deploy-core.ts --network <network>
npx hardhat run scripts/deploy-materials.ts --network <network>
```

**Note:** all the contracts deployed will have their address added in the `config/Addresses.json` file.

### Setup

First, setup the weapons and elements supported:
```bash
npx hardhat run scripts/setup-weapon-types-and-elements.ts --network <network>
```

**Note:** you can modify the weapons and elements supported in `config/game-constants.ts`. If you modify them, remember to also update the `template-schemas.ts` and different JSON files.

Then you can setup the mold containing the initial templates with:
```bash
npx hardhat run scripts/setup-mold-templates.ts --network <network>
```

And finally you can setup the anvil by running:
```bash
npx hardhat run scripts/setup-anvil-templates.ts --network <network>
```

