const hre = require("hardhat");

async function main() {
  console.log("开始部署合约...");

  const [deployer] = await hre.ethers.getSigners();
  console.log("部署账户:", deployer.address);
  console.log("账户余额:", (await deployer.getBalance()).toString());

  // 1. 部署Mock USDT（仅测试环境）
  console.log("\n1. 部署 Mock USDT...");
  const MockUSDT = await hre.ethers.getContractFactory("MockUSDT");
  const usdt = await MockUSDT.deploy();
  await usdt.deployed();
  console.log("Mock USDT 部署地址:", usdt.address);

  // 2. 部署 PhoneNFT
  console.log("\n2. 部署 PhoneNFT...");
  const baseURI = "ipfs://"; // 基础URI
  const PhoneNFT = await hre.ethers.getContractFactory("PhoneNFT");
  const phoneNFT = await PhoneNFT.deploy(usdt.address, baseURI);
  await phoneNFT.deployed();
  console.log("PhoneNFT 部署地址:", phoneNFT.address);

  // 3. 部署 ReferralReward
  console.log("\n3. 部署 ReferralReward...");
  const rewardPool = deployer.address; // 使用部署者地址作为奖励池
  const ReferralReward = await hre.ethers.getContractFactory("ReferralReward");
  const referralReward = await ReferralReward.deploy(usdt.address, rewardPool);
  await referralReward.deployed();
  console.log("ReferralReward 部署地址:", referralReward.address);

  // 4. 部署 EarningDistribution
  console.log("\n4. 部署 EarningDistribution...");
  const distributionPool = deployer.address; // 使用部署者地址作为分配池
  const EarningDistribution = await hre.ethers.getContractFactory("EarningDistribution");
  const earningDistribution = await EarningDistribution.deploy(usdt.address, distributionPool);
  await earningDistribution.deployed();
  console.log("EarningDistribution 部署地址:", earningDistribution.address);

  // 5. 配置合约关联
  console.log("\n5. 配置合约关联...");
  
  // 设置PhoneNFT的推荐合约
  console.log("设置 PhoneNFT 的推荐合约...");
  await phoneNFT.setReferralContract(referralReward.address);
  
  // 设置ReferralReward的NFT合约
  console.log("设置 ReferralReward 的 NFT 合约...");
  await referralReward.setNFTContract(phoneNFT.address);

  // 为奖励池和分配池授权USDT（测试用）
  console.log("\n6. 为奖励池授权 USDT...");
  const approvalAmount = hre.ethers.utils.parseUnits("1000000", 6); // 100万USDT
  await usdt.approve(referralReward.address, approvalAmount);
  await usdt.approve(earningDistribution.address, approvalAmount);

  console.log("\n部署完成！");
  console.log("=".repeat(50));
  console.log("合约地址汇总:");
  console.log("=".repeat(50));
  console.log("Mock USDT:            ", usdt.address);
  console.log("PhoneNFT:             ", phoneNFT.address);
  console.log("ReferralReward:       ", referralReward.address);
  console.log("EarningDistribution:  ", earningDistribution.address);
  console.log("=".repeat(50));

  // 保存部署信息
  const deploymentInfo = {
    network: hre.network.name,
    deployer: deployer.address,
    timestamp: new Date().toISOString(),
    contracts: {
      MockUSDT: usdt.address,
      PhoneNFT: phoneNFT.address,
      ReferralReward: referralReward.address,
      EarningDistribution: earningDistribution.address
    }
  };

  const fs = require("fs");
  const path = require("path");
  const deploymentsDir = path.join(__dirname, "../deployments");
  
  if (!fs.existsSync(deploymentsDir)) {
    fs.mkdirSync(deploymentsDir, { recursive: true });
  }

  fs.writeFileSync(
    path.join(deploymentsDir, `${hre.network.name}.json`),
    JSON.stringify(deploymentInfo, null, 2)
  );

  console.log(`\n部署信息已保存到: deployments/${hre.network.name}.json`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
