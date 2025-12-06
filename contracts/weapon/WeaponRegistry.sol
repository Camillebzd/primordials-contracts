// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title WeaponRegistry
 * @dev Abstract contract to manage weapon types and elements with extensible registry
 */
abstract contract WeaponRegistry is Ownable {
    // Mappings for weapon types
    mapping(uint8 => bool) public validWeaponTypes;
    mapping(uint8 => string) public weaponTypeNames;
    uint8[] private _weaponTypeIds;

    // Mappings for elements
    mapping(uint8 => bool) public validElements;
    mapping(uint8 => string) public elementNames;
    uint8[] private _elementIds;

    // Events
    event WeaponTypeAdded(uint8 indexed id, string name);
    event WeaponTypeRemoved(uint8 indexed id);
    event ElementAdded(uint8 indexed id, string name);
    event ElementRemoved(uint8 indexed id);

    // Errors
    error WeaponTypeAlreadyExists(uint8 id);
    error WeaponTypeNotFound(uint8 id);
    error ElementAlreadyExists(uint8 id);
    error ElementNotFound(uint8 id);
    error InvalidId();
    error EmptyName();

    /**
     * @dev Constructor to initialize the registry with default element
     */
    constructor() {
        // Initialize default element (None)
        _addElement(0, "None");
    }

    /**
     * @dev Add a new weapon type (owner only)
     * @param id The unique identifier for the weapon type
     * @param name The human-readable name of the weapon type
     */
    function addWeaponType(uint8 id, string memory name) external onlyOwner {
        _addWeaponType(id, name);
    }

    /**
     * @dev Internal function to add a weapon type
     */
    function _addWeaponType(uint8 id, string memory name) private {
        if (validWeaponTypes[id]) {
            revert WeaponTypeAlreadyExists(id);
        }
        if (bytes(name).length == 0) {
            revert EmptyName();
        }

        validWeaponTypes[id] = true;
        weaponTypeNames[id] = name;
        _weaponTypeIds.push(id);

        emit WeaponTypeAdded(id, name);
    }

    /**
     * @dev Remove a weapon type (owner only)
     * @param id The identifier of the weapon type to remove
     */
    function removeWeaponType(uint8 id) external onlyOwner {
        if (!validWeaponTypes[id]) {
            revert WeaponTypeNotFound(id);
        }

        validWeaponTypes[id] = false;
        delete weaponTypeNames[id];

        // Remove from array
        for (uint256 i = 0; i < _weaponTypeIds.length; i++) {
            if (_weaponTypeIds[i] == id) {
                _weaponTypeIds[i] = _weaponTypeIds[_weaponTypeIds.length - 1];
                _weaponTypeIds.pop();
                break;
            }
        }

        emit WeaponTypeRemoved(id);
    }

    /**
     * @dev Add a new element (owner only)
     * @param id The unique identifier for the element
     * @param name The human-readable name of the element
     */
    function addElement(uint8 id, string memory name) external onlyOwner {
        _addElement(id, name);
    }

    /**
     * @dev Internal function to add an element
     */
    function _addElement(uint8 id, string memory name) private {
        if (validElements[id]) {
            revert ElementAlreadyExists(id);
        }
        if (bytes(name).length == 0) {
            revert EmptyName();
        }

        validElements[id] = true;
        elementNames[id] = name;
        _elementIds.push(id);

        emit ElementAdded(id, name);
    }

    /**
     * @dev Remove an element (owner only)
     * @param id The identifier of the element to remove
     */
    function removeElement(uint8 id) external onlyOwner {
        if (!validElements[id]) {
            revert ElementNotFound(id);
        }

        validElements[id] = false;
        delete elementNames[id];

        // Remove from array
        for (uint256 i = 0; i < _elementIds.length; i++) {
            if (_elementIds[i] == id) {
                _elementIds[i] = _elementIds[_elementIds.length - 1];
                _elementIds.pop();
                break;
            }
        }

        emit ElementRemoved(id);
    }

    /**
     * @dev Get all valid weapon type IDs
     */
    function getWeaponTypeIds() external view returns (uint8[] memory) {
        return _weaponTypeIds;
    }

    /**
     * @dev Get all valid element IDs
     */
    function getElementIds() external view returns (uint8[] memory) {
        return _elementIds;
    }

    /**
     * @dev Get the count of registered weapon types
     */
    function getWeaponTypeCount() external view returns (uint256) {
        return _weaponTypeIds.length;
    }

    /**
     * @dev Get the count of registered elements
     */
    function getElementCount() external view returns (uint256) {
        return _elementIds.length;
    }

    /**
     * @dev Validate a weapon type ID
     */
    function isValidWeaponType(uint8 id) public view returns (bool) {
        return validWeaponTypes[id];
    }

    /**
     * @dev Validate an element ID
     */
    function isValidElement(uint8 id) public view returns (bool) {
        return validElements[id];
    }
}
