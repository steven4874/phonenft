// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title MockUSDT
 * @dev Mock USDT合约用于测试
 */
contract MockUSDT is ERC20, Ownable {
    constructor() ERC20("Mock USDT", "USDT") {
        // 初始铸造1000万USDT给部署者
        _mint(msg.sender, 10000000 * 10**decimals());
    }

    /**
     * @dev 铸造代币（仅测试用）
     * @param to 接收地址
     * @param amount 数量
     */
    function mint(address to, uint256 amount) external onlyOwner {
        _mint(to, amount);
    }

    /**
     * @dev 返回6位小数（与真实USDT一致）
     */
    function decimals() public pure override returns (uint8) {
        return 6;
    }
}
