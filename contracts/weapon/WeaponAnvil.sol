// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "./Weapon.sol";
import "./WeaponTypes.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {IMaterial} from "../materials/IMaterial.sol";

/**
 * @title WeaponAnvil V2
 * @notice Manages weapon leveling and tier upgrades with element-based progression
 * @dev Tier 1: Simple weapon type-based templates
 *      Tier 2+: Element-integrated templates (weaponType -> element -> tier)
 */
contract WeaponAnvil is Ownable {

    Weapon public weapon;

    // Tier templates for leveling within a tier
    struct TierTemplate {
        uint16 xpRequiredPerLevel;              // XP required to level up within this tier
        uint256 basicMaterialCost;              // Basic material cost for level up
        uint256 elementMaterialCost;            // Element material cost for level up (tier 2+)
        WeaponTypes.WeaponStats baseStatBonus;  // Flat stat bonus per level within this tier
    }

    // Tier upgrade templates - major upgrades every 10 levels
    struct TierUpgradeTemplate {
        uint256 advancedMaterialCost;           // Advanced material cost
        uint256 elementAdvancedMaterialCost;    // Advanced element material cost (tier 2+)
        string newName;                         // New name
        string newImage;                        // Image for new appearance
        WeaponTypes.WeaponStats baseStatBonus;  // Flat stat bonus for reaching this tier
        string[] newAbilities;                  // New abilities unlocked with tier upgrade
    }

    // weaponTypeId => elementId => tier => template
    // For tier 1, use elementId = 0 (None)
    mapping(uint8 => mapping(uint8 => mapping(uint16 => TierTemplate))) public tierTemplates;
    mapping(uint8 => mapping(uint8 => mapping(uint16 => TierUpgradeTemplate))) public tierUpgradeTemplates;

    // Token mappings for materials
    // tier => basic material address (shared across all weapon types)
    mapping(uint16 => address) public basicMaterials;
    
    // tier => advanced material address (shared across all weapon types)
    mapping(uint16 => address) public advancedMaterials;
    
    // elementId => tier => basic element address
    mapping(uint8 => mapping(uint16 => address)) public elementBasicMaterials;
    
    // elementId => tier => advanced element address
    mapping(uint8 => mapping(uint16 => address)) public elementAdvancedMaterials;

    // elementId => ERC20 address for element infusion
    mapping(uint8 => address) public elementInfusionMaterials;

    // Amount of tokens required for element infusion (same for all elements)
    uint256 public elementInfusionCost = 1;

    // Constants
    uint16 public constant LEVELS_PER_TIER = 10;
    uint16 public constant MAX_TIERS = 8;

    // Events
    event WeaponLeveledUp(uint256 indexed tokenId, uint16 newLevel);
    event WeaponTierUpgraded(uint256 indexed tokenId, uint16 newTier);
    event TierTemplateSet(uint8 indexed weaponTypeId, uint8 indexed elementId, uint16 tier);
    event TierUpgradeTemplateSet(uint8 indexed weaponTypeId, uint8 indexed elementId, uint16 tier);
    event BasicMaterialSet(uint16 tier, address basic, address advanced);
    event ElementMaterialSet(uint8 indexed elementId, uint16 tier, address basic, address advanced);
    event ElementInfusionMaterialSet(uint8 indexed elementId, address material, uint256 cost);
    event ElementApplied(uint256 indexed tokenId, uint8 elementId);

    error NotWeaponOwner();
    error InvalidTier();
    error MaxTierReached();
    error TierTemplateNotSet();
    error TierUpgradeTemplateNotSet();
    error InsufficientXP();
    error TierTooLow();
    error InvalidElement();
    error ElementMaterialNotSet();
    error WeaponAlreadyHasElement();
    error WeaponMissingElement();
    error BasicMaterialNotSet();

    modifier onlyWeaponOwner(uint256 tokenId) {
        if (weapon.ownerOf(tokenId) != msg.sender) {
            revert NotWeaponOwner();
        }
        _;
    }

    constructor(address initialOwner) 
        Ownable(initialOwner)
    {}

    /**
     * @dev Set the weapon contract address
     */
    function setWeapon(address _weapon) external onlyOwner {
        weapon = Weapon(_weapon);
    }

    // ============ CONFIGURATION ============

    /**
     * @dev Set tier template for leveling
     * @param weaponTypeId The weapon type ID
     * @param elementId The element ID (use 0 for tier 1)
     * @param tier The tier to configure (1+)
     * @param template The tier template data
     */
    function setTierTemplate(
        uint8 weaponTypeId,
        uint8 elementId,
        uint16 tier,
        TierTemplate memory template
    ) external onlyOwner {
        if (tier < 1 || tier > MAX_TIERS) {
            revert InvalidTier();
        }
        tierTemplates[weaponTypeId][elementId][tier] = template;
        emit TierTemplateSet(weaponTypeId, elementId, tier);
    }

    /**
     * @dev Set tier upgrade template
     * @param weaponTypeId The weapon type ID
     * @param elementId The element ID (use 0 for tier 1)
     * @param tier The tier to upgrade FROM
     * @param template The tier upgrade template data
     */
    function setTierUpgradeTemplate(
        uint8 weaponTypeId,
        uint8 elementId,
        uint16 tier,
        TierUpgradeTemplate memory template
    ) external onlyOwner {
        if (tier < 1 || tier >= MAX_TIERS) {
            revert InvalidTier();
        }
        tierUpgradeTemplates[weaponTypeId][elementId][tier] = template;
        emit TierUpgradeTemplateSet(weaponTypeId, elementId, tier);
    }

    /**
     * @dev Set basic and advanced materials for a specific tier (shared across all weapon types)
     * @param tier The tier number
     * @param basic The basic material address
     * @param advanced The advanced material address
     */
    function setBasicMaterials(
        uint16 tier,
        address basic,
        address advanced
    ) external onlyOwner {
        basicMaterials[tier] = basic;
        advancedMaterials[tier] = advanced;
        emit BasicMaterialSet(tier, basic, advanced);
    }

    /**
     * @dev Set element materials for a specific element and tier
     * @param elementId The element ID
     * @param tier The tier number
     * @param basic The basic element material address
     * @param advanced The advanced element material address
     */
    function setElementMaterials(
        uint8 elementId,
        uint16 tier,
        address basic,
        address advanced
    ) external onlyOwner {
        elementBasicMaterials[elementId][tier] = basic;
        elementAdvancedMaterials[elementId][tier] = advanced;
        emit ElementMaterialSet(elementId, tier, basic, advanced);
    }

    // ============ ELEMENT INFUSION ============

    /**
     * @dev Set the element infusion material for a specific element
     * @param elementId The element ID to configure
     * @param material The ERC20 material address used for this element
     */
    function setElementInfusionMaterial(
        uint8 elementId,
        address material
    ) external onlyOwner {
        if (!weapon.isValidElement(elementId)) {
            revert InvalidElement();
        }
        if (elementId == 0) {
            revert InvalidElement(); // Cannot set material for "None" element
        }

        elementInfusionMaterials[elementId] = material;

        emit ElementInfusionMaterialSet(elementId, material, elementInfusionCost);
    }

    /**
     * @dev Set the element infusion cost (applies to all elements)
     * @param cost The amount of tokens required for infusion
     */
    function setElementInfusionCost(uint256 cost) external onlyOwner {
        elementInfusionCost = cost;
    }

    /**
     * @dev Apply an element to a weapon by burning element infusion tokens
     * Requirements:
     * - Weapon must be at least tier 2
     * - Weapon must not already have an element (elementId must be 0 "None")
     * - Element token must be configured
     * - Caller must approve token transfer
     * @param tokenId The weapon token ID to infuse with element
     * @param elementId The element ID to apply
     */
    function applyElement(uint256 tokenId, uint8 elementId) external onlyWeaponOwner(tokenId) {
        WeaponTypes.WeaponData memory weaponData = weapon.getWeapon(tokenId);

        // Check weapon is at least tier 2
        if (weaponData.tier < 2) {
            revert TierTooLow();
        }

        // Check weapon doesn't already have an element
        if (weaponData.elementId != 0) {
            revert WeaponAlreadyHasElement();
        }

        // Validate element
        if (!weapon.isValidElement(elementId)) {
            revert InvalidElement();
        }
        if (elementId == 0) {
            revert InvalidElement(); // Cannot apply "None" element
        }

        // Check element infusion material is configured
        address materialAddress = elementInfusionMaterials[elementId];
        if (materialAddress == address(0) || elementInfusionCost == 0) {
            revert ElementMaterialNotSet();
        }

        // Burn element infusion materials
        IMaterial elementMaterial = IMaterial(materialAddress);
        elementMaterial.burnFrom(msg.sender, elementInfusionCost);

        // Apply element to weapon
        weaponData.elementId = elementId;

        // Update weapon in contract
        weapon.updateWeapon(tokenId, weaponData);

        emit ElementApplied(tokenId, elementId);
    }

    // ============ LEVELING & UPGRADING ============

    /**
     * @dev Level up a weapon spending XP and materials
     * Tier 1: Burns weapon type basic token
     * Tier 2+: Burns weapon type basic token + element basic token, requires element
     * @param tokenId The weapon token ID to level up
     */
    function levelUp(uint256 tokenId) external onlyWeaponOwner(tokenId) {
        WeaponTypes.WeaponData memory weaponData = weapon.getWeapon(tokenId);
        uint8 weaponTypeId = weaponData.weaponTypeId;
        uint8 elementId = weaponData.elementId;

        uint16 currentTier = _getTierFromLevel(weaponData.level);
        uint16 nextTier = _getTierFromLevel(weaponData.level + 1);

        // Check if leveling up would exceed tier boundaries
        if (nextTier != currentTier) {
            revert InvalidTier();
        }

        // Check if already at max level (tier 8, level 80)
        if (currentTier >= MAX_TIERS && weaponData.level >= MAX_TIERS * LEVELS_PER_TIER) {
            revert MaxTierReached();
        }

        // Tier 2+ requires element
        if (currentTier >= 2 && elementId == 0) {
            revert WeaponMissingElement();
        }

        // For tier 1, use elementId 0; for tier 2+, use weapon's elementId
        uint8 templateElementId = currentTier == 1 ? 0 : elementId;
        TierTemplate memory tierTemplate = tierTemplates[weaponTypeId][templateElementId][currentTier];
        
        if (tierTemplate.xpRequiredPerLevel == 0) {
            revert TierTemplateNotSet();
        }

        // Burn weapon type basic material
        address weaponMaterial = basicMaterials[currentTier];
        if (weaponMaterial == address(0) || tierTemplate.basicMaterialCost == 0) {
            revert BasicMaterialNotSet();
        }
        IMaterial(weaponMaterial).burnFrom(msg.sender, tierTemplate.basicMaterialCost);

        // Burn element basic material (tier 2+ only)
        if (currentTier >= 2) {
            address elemMaterial = elementBasicMaterials[elementId][currentTier];
            if (elemMaterial == address(0) || tierTemplate.elementMaterialCost == 0) {
                revert ElementMaterialNotSet();
            }
            IMaterial(elemMaterial).burnFrom(msg.sender, tierTemplate.elementMaterialCost);
        }

        // Check XP and level up
        if (weaponData.xp >= tierTemplate.xpRequiredPerLevel) {
            weaponData.xp -= tierTemplate.xpRequiredPerLevel;
            weaponData.level += 1;
            _applyLevelUpStats(weaponData, tierTemplate);
        } else {
            revert InsufficientXP();
        }

        weapon.updateWeapon(tokenId, weaponData);
        emit WeaponLeveledUp(tokenId, weaponData.level);
    }

    /**
     * @dev Upgrade a weapon to the next tier
     * Tier 1 to 2: Burns weapon type basic + advanced tokens
     * Tier 2+ to next: Burns weapon type basic + advanced + element basic + advanced tokens, requires element
     * @param tokenId The weapon token ID to upgrade
     */
    function upgradeTier(uint256 tokenId) external onlyWeaponOwner(tokenId) {
        WeaponTypes.WeaponData memory weaponData = weapon.getWeapon(tokenId);
        uint8 weaponTypeId = weaponData.weaponTypeId;
        uint8 elementId = weaponData.elementId;

        uint16 currentTier = _getTierFromLevel(weaponData.level);
        uint16 nextTier = currentTier + 1;

        // Check if at max level of current tier
        require(weaponData.level == currentTier * LEVELS_PER_TIER, "Must be at max level of tier");
        if (currentTier >= MAX_TIERS) {
            revert MaxTierReached();
        }

        // Tier 2+ requires element
        if (currentTier >= 2 && elementId == 0) {
            revert WeaponMissingElement();
        }

        // For tier 1, use elementId 0; for tier 2+, use weapon's elementId
        uint8 templateElementId = currentTier == 1 ? 0 : elementId;
        
        TierUpgradeTemplate memory upgradeTemplate = tierUpgradeTemplates[weaponTypeId][templateElementId][currentTier];
        if (bytes(upgradeTemplate.newName).length == 0) {
            revert TierUpgradeTemplateNotSet();
        }

        // Get basic costs from tier template
        TierTemplate memory tierTemplate = tierTemplates[weaponTypeId][templateElementId][currentTier];
        if (tierTemplate.xpRequiredPerLevel == 0) {
            revert TierTemplateNotSet();
        }

        // Burn weapon type basic material
        address weaponBasicMaterial = basicMaterials[currentTier];
        if (weaponBasicMaterial == address(0) || tierTemplate.basicMaterialCost == 0) {
            revert BasicMaterialNotSet();
        }
        IMaterial(weaponBasicMaterial).burnFrom(msg.sender, tierTemplate.basicMaterialCost);

        // Burn weapon type advanced material
        address weaponAdvancedMaterial = advancedMaterials[currentTier];
        if (weaponAdvancedMaterial == address(0) || upgradeTemplate.advancedMaterialCost == 0) {
            revert BasicMaterialNotSet();
        }
        IMaterial(weaponAdvancedMaterial).burnFrom(msg.sender, upgradeTemplate.advancedMaterialCost);

        // Burn element materials (tier 2+ only)
        if (currentTier >= 2) {
            // Burn element basic material
            address elemBasicMaterial = elementBasicMaterials[elementId][currentTier];
            if (elemBasicMaterial == address(0) || tierTemplate.elementMaterialCost == 0) {
                revert ElementMaterialNotSet();
            }
            IMaterial(elemBasicMaterial).burnFrom(msg.sender, tierTemplate.elementMaterialCost);

            // Burn element advanced material
            address elemAdvancedMaterial = elementAdvancedMaterials[elementId][currentTier];
            if (elemAdvancedMaterial == address(0) || upgradeTemplate.elementAdvancedMaterialCost == 0) {
                revert ElementMaterialNotSet();
            }
            IMaterial(elemAdvancedMaterial).burnFrom(msg.sender, upgradeTemplate.elementAdvancedMaterialCost);
        }

        // Apply tier upgrade
        _applyTierUpgrade(weaponData, upgradeTemplate);

        weaponData.level += 1;
        weaponData.tier = nextTier;
        weaponData.xp = 0;

        weapon.updateWeapon(tokenId, weaponData);
        emit WeaponTierUpgraded(tokenId, nextTier);
    }

    /**
     * @dev Internal function to apply level up stat improvements
     */
    function _applyLevelUpStats(
        WeaponTypes.WeaponData memory weaponData,
        TierTemplate memory tierTemplate
    ) private pure {
        // Apply base stat
        weaponData.stats.health += tierTemplate.baseStatBonus.health;
        weaponData.stats.speed += tierTemplate.baseStatBonus.speed;
        weaponData.stats.mind += tierTemplate.baseStatBonus.mind;
        weaponData.stats.handling += tierTemplate.baseStatBonus.handling;

        // Apply offensive stat
        weaponData.stats.offensiveStats.sharpDamage += tierTemplate.baseStatBonus.offensiveStats.sharpDamage;
        weaponData.stats.offensiveStats.bluntDamage += tierTemplate.baseStatBonus.offensiveStats.bluntDamage;
        weaponData.stats.offensiveStats.burnDamage += tierTemplate.baseStatBonus.offensiveStats.burnDamage;
        weaponData.stats.offensiveStats.pierce += tierTemplate.baseStatBonus.offensiveStats.pierce;
        weaponData.stats.offensiveStats.lethality += tierTemplate.baseStatBonus.offensiveStats.lethality;
            
        // Apply defensive stat
        weaponData.stats.defensiveStats.sharpResistance += tierTemplate.baseStatBonus.defensiveStats.sharpResistance;
        weaponData.stats.defensiveStats.bluntResistance += tierTemplate.baseStatBonus.defensiveStats.bluntResistance;
        weaponData.stats.defensiveStats.burnResistance += tierTemplate.baseStatBonus.defensiveStats.burnResistance;
        weaponData.stats.defensiveStats.guard += tierTemplate.baseStatBonus.defensiveStats.guard;
    }

    /**
     * @dev Internal function to apply tier upgrade bonuses
     */
    function _applyTierUpgrade(
        WeaponTypes.WeaponData memory weaponData,
        TierUpgradeTemplate memory template
    ) private pure {
        // Update name with new name
        weaponData.name = template.newName;

        // Update image with new image
        weaponData.image = template.newImage;

        // Apply flat stat bonuses
        weaponData.stats.health += template.baseStatBonus.health;
        weaponData.stats.speed += template.baseStatBonus.speed;
        weaponData.stats.mind += template.baseStatBonus.mind;
        weaponData.stats.handling += template.baseStatBonus.handling;

        // Apply offensive stat bonuses
        weaponData.stats.offensiveStats.sharpDamage += template.baseStatBonus.offensiveStats.sharpDamage;
        weaponData.stats.offensiveStats.bluntDamage += template.baseStatBonus.offensiveStats.bluntDamage;
        weaponData.stats.offensiveStats.burnDamage += template.baseStatBonus.offensiveStats.burnDamage;
        weaponData.stats.offensiveStats.pierce += template.baseStatBonus.offensiveStats.pierce;
        weaponData.stats.offensiveStats.lethality += template.baseStatBonus.offensiveStats.lethality;

        // Apply defensive stat bonuses
        weaponData.stats.defensiveStats.sharpResistance += template.baseStatBonus.defensiveStats.sharpResistance;
        weaponData.stats.defensiveStats.bluntResistance += template.baseStatBonus.defensiveStats.bluntResistance;
        weaponData.stats.defensiveStats.burnResistance += template.baseStatBonus.defensiveStats.burnResistance;
        weaponData.stats.defensiveStats.guard += template.baseStatBonus.defensiveStats.guard;

        // Add new abilities by creating a merged memory array
        uint256 oldLen = weaponData.abilities.length;
        uint256 addLen = template.newAbilities.length;
        string[] memory merged = new string[](oldLen + addLen);

        for (uint256 i = 0; i < oldLen; i++) {
            merged[i] = weaponData.abilities[i];
        }
        for (uint256 j = 0; j < addLen; j++) {
            merged[oldLen + j] = template.newAbilities[j];
        }

        weaponData.abilities = merged;
    }

    /**
     * @dev Internal function to get tier from level
     * @param level The weapon level
     * @return tier The tier (1-based)
     */
    function _getTierFromLevel(uint16 level) private pure returns (uint16 tier) {
        return ((level - 1) / LEVELS_PER_TIER) + 1;
    }
}
