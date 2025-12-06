// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {WeaponTypes} from "./WeaponTypes.sol";

contract WeaponMold is Ownable {
    using WeaponTypes for WeaponTypes.WeaponData;

    // Mapping from weapon type ID to base weapon template
    mapping(uint8 => WeaponTypes.WeaponData)
        private _weaponTemplates;

    // Array to track which weapon type IDs have been configured
    uint8[] private _configuredWeaponTypeIds;

    // Mapping to check if a weapon type ID is configured
    mapping(uint8 => bool) private _isWeaponTypeConfigured;

    event WeaponTemplateAdded(
        uint8 indexed weaponTypeId,
        string name
    );
    event WeaponTemplateUpdated(
        uint8 indexed weaponTypeId,
        string name
    );

    constructor(address initialOwner) Ownable(initialOwner) {}

    /**
     * @dev Add or update a weapon template (only owner)
     */
    function setWeaponTemplate(
        uint8 weaponTypeId,
        string memory name,
        string memory description,
        string memory image,
        WeaponTypes.WeaponStats memory stats,
        string[] memory abilities
    ) external onlyOwner {
        bool isUpdate = _isWeaponTypeConfigured[weaponTypeId];

        _setWeaponTemplate(
            weaponTypeId,
            name,
            description,
            image,
            stats,
            abilities
        );

        if (isUpdate) {
            emit WeaponTemplateUpdated(weaponTypeId, name);
        } else {
            emit WeaponTemplateAdded(weaponTypeId, name);
        }
    }

    /**
     * @dev Internal function to set weapon template
     */
    function _setWeaponTemplate(
        uint8 weaponTypeId,
        string memory name,
        string memory description,
        string memory image,
        WeaponTypes.WeaponStats memory stats,
        string[] memory abilities
    ) private {
        _weaponTemplates[weaponTypeId] = WeaponTypes.WeaponData({
            name: name,
            description: description,
            image: image,
            level: 1,
            tier: 1,
            weaponTypeId: weaponTypeId,
            elementId: 0,
            stats: stats,
            xp: 0,
            abilities: abilities
        });

        if (!_isWeaponTypeConfigured[weaponTypeId]) {
            _configuredWeaponTypeIds.push(weaponTypeId);
            _isWeaponTypeConfigured[weaponTypeId] = true;
        }
    }

    /**
     * @dev Get base weapon data for a specific weapon type
     */
    function getWeaponTemplate(
        uint8 weaponTypeId
    ) external view returns (WeaponTypes.WeaponData memory) {
        require(
            _isWeaponTypeConfigured[weaponTypeId],
            "WeaponMold: Weapon type not configured"
        );
        return _weaponTemplates[weaponTypeId];
    }

    /**
     * @dev Create a new weapon instance from template
     */
    function createWeapon(
        uint8 weaponTypeId
    ) external view returns (WeaponTypes.WeaponData memory) {
        require(
            _isWeaponTypeConfigured[weaponTypeId],
            "WeaponMold: Weapon type not configured"
        );
        return _weaponTemplates[weaponTypeId];
    }

    /**
     * @dev Get all configured weapon type IDs
     */
    function getConfiguredWeaponTypes()
        external
        view
        returns (uint8[] memory)
    {
        return _configuredWeaponTypeIds;
    }

    /**
     * @dev Check if a weapon type is configured
     */
    function isWeaponTypeConfigured(
        uint8 weaponTypeId
    ) external view returns (bool) {
        return _isWeaponTypeConfigured[weaponTypeId];
    }

    /**
     * @dev Get the total number of configured weapon types
     */
    function getWeaponTypeCount() external view returns (uint256) {
        return _configuredWeaponTypeIds.length;
    }
}
