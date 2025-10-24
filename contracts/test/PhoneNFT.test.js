const { expect } = require("chai");
const { ethers } = require("hardhat");
const { time } = require("@nomicfoundation/hardhat-network-helpers");

describe("PhoneNFT", function () {
  let phoneNFT;
  let usdt;
  let owner;
  let projectWallet;
  let buyer1;
  let buyer2;
  let referrer;

  const TOTAL_SUPPLY = 1000;
  const PRICE = ethers.utils.parseUnits("100", 6); // 100 USDT
  const FUNDING_GOAL = ethers.BigNumber.from(TOTAL_SUPPLY).mul(PRICE);

  beforeEach(async function () {
    [owner, projectWallet, buyer1, buyer2, referrer] = await ethers.getSigners();

    // 部署Mock USDT
    const MockUSDT = await ethers.getContractFactory("MockUSDT");
    usdt = await MockUSDT.deploy();
    await usdt.deployed();

    // 部署PhoneNFT
    const PhoneNFT = await ethers.getContractFactory("PhoneNFT");
    phoneNFT = await PhoneNFT.deploy(usdt.address, "ipfs://");
    await phoneNFT.deployed();

    // 给买家分配USDT
    await usdt.mint(buyer1.address, ethers.utils.parseUnits("100000", 6));
    await usdt.mint(buyer2.address, ethers.utils.parseUnits("100000", 6));
  });

  describe("部署", function () {
    it("应该正确设置USDT地址", async function () {
      expect(await phoneNFT.usdtToken()).to.equal(usdt.address);
    });

    it("应该授予部署者管理员角色", async function () {
      const ADMIN_ROLE = await phoneNFT.ADMIN_ROLE();
      expect(await phoneNFT.hasRole(ADMIN_ROLE, owner.address)).to.be.true;
    });
  });

  describe("创建项目", function () {
    it("应该成功创建项目", async function () {
      const deadline = (await time.latest()) + 86400 * 30; // 30天后
      
      await expect(
        phoneNFT.createProject(
          TOTAL_SUPPLY,
          PRICE,
          FUNDING_GOAL,
          deadline,
          "ipfs://metadata",
          projectWallet.address
        )
      ).to.emit(phoneNFT, "ProjectCreated");

      const project = await phoneNFT.getProject(1);
      expect(project.totalSupply).to.equal(TOTAL_SUPPLY);
      expect(project.price).to.equal(PRICE);
      expect(project.soldAmount).to.equal(0);
    });

    it("非管理员不能创建项目", async function () {
      const deadline = (await time.latest()) + 86400 * 30;
      
      await expect(
        phoneNFT.connect(buyer1).createProject(
          TOTAL_SUPPLY,
          PRICE,
          FUNDING_GOAL,
          deadline,
          "ipfs://metadata",
          projectWallet.address
        )
      ).to.be.reverted;
    });

    it("应该拒绝无效的项目参数", async function () {
      const deadline = (await time.latest()) + 86400 * 30;
      
      // 总份额为0
      await expect(
        phoneNFT.createProject(
          0,
          PRICE,
          FUNDING_GOAL,
          deadline,
          "ipfs://metadata",
          projectWallet.address
        )
      ).to.be.revertedWith("Total supply must be positive");

      // 价格为0
      await expect(
        phoneNFT.createProject(
          TOTAL_SUPPLY,
          0,
          FUNDING_GOAL,
          deadline,
          "ipfs://metadata",
          projectWallet.address
        )
      ).to.be.revertedWith("Price must be positive");
    });
  });

  describe("购买NFT", function () {
    let projectId;

    beforeEach(async function () {
      const deadline = (await time.latest()) + 86400 * 30;
      const tx = await phoneNFT.createProject(
        TOTAL_SUPPLY,
        PRICE,
        FUNDING_GOAL,
        deadline,
        "ipfs://metadata",
        projectWallet.address
      );
      const receipt = await tx.wait();
      projectId = 1;

      // 买家授权USDT
      await usdt.connect(buyer1).approve(phoneNFT.address, ethers.utils.parseUnits("100000", 6));
      await usdt.connect(buyer2).approve(phoneNFT.address, ethers.utils.parseUnits("100000", 6));
    });

    it("应该成功购买NFT", async function () {
      const amount = 10;
      const totalPrice = PRICE.mul(amount);

      const initialBalance = await usdt.balanceOf(projectWallet.address);

      await expect(
        phoneNFT.connect(buyer1).buyNFT(projectId, amount, ethers.constants.AddressZero)
      ).to.emit(phoneNFT, "NFTPurchased");

      // 检查NFT余额
      expect(await phoneNFT.balanceOf(buyer1.address, projectId)).to.equal(amount);

      // 检查项目已售份额
      const project = await phoneNFT.getProject(projectId);
      expect(project.soldAmount).to.equal(amount);

      // 检查USDT转账
      const finalBalance = await usdt.balanceOf(projectWallet.address);
      expect(finalBalance.sub(initialBalance)).to.equal(totalPrice);
    });

    it("购买全部份额后应该完成募资", async function () {
      await phoneNFT.connect(buyer1).buyNFT(projectId, TOTAL_SUPPLY, ethers.constants.AddressZero);

      const project = await phoneNFT.getProject(projectId);
      expect(project.status).to.equal(1); // Completed
    });

    it("应该拒绝超过可用份额的购买", async function () {
      await expect(
        phoneNFT.connect(buyer1).buyNFT(projectId, TOTAL_SUPPLY + 1, ethers.constants.AddressZero)
      ).to.be.revertedWith("Exceeds available supply");
    });

    it("应该拒绝在截止日期后购买", async function () {
      // 快进到截止日期后
      await time.increase(86400 * 31);

      await expect(
        phoneNFT.connect(buyer1).buyNFT(projectId, 10, ethers.constants.AddressZero)
      ).to.be.revertedWith("Funding deadline passed");
    });

    it("应该拒绝自己推荐自己", async function () {
      await expect(
        phoneNFT.connect(buyer1).buyNFT(projectId, 10, buyer1.address)
      ).to.be.revertedWith("Cannot refer yourself");
    });
  });

  describe("项目查询", function () {
    it("应该返回所有项目ID", async function () {
      const deadline = (await time.latest()) + 86400 * 30;
      
      await phoneNFT.createProject(TOTAL_SUPPLY, PRICE, FUNDING_GOAL, deadline, "ipfs://1", projectWallet.address);
      await phoneNFT.createProject(TOTAL_SUPPLY, PRICE, FUNDING_GOAL, deadline, "ipfs://2", projectWallet.address);
      await phoneNFT.createProject(TOTAL_SUPPLY, PRICE, FUNDING_GOAL, deadline, "ipfs://3", projectWallet.address);

      const projectIds = await phoneNFT.getAllProjectIds();
      expect(projectIds.length).to.equal(3);
      expect(await phoneNFT.getProjectCount()).to.equal(3);
    });

    it("应该返回用户持有量", async function () {
      const deadline = (await time.latest()) + 86400 * 30;
      await phoneNFT.createProject(TOTAL_SUPPLY, PRICE, FUNDING_GOAL, deadline, "ipfs://1", projectWallet.address);
      
      await usdt.connect(buyer1).approve(phoneNFT.address, ethers.utils.parseUnits("100000", 6));
      await phoneNFT.connect(buyer1).buyNFT(1, 50, ethers.constants.AddressZero);

      expect(await phoneNFT.getHolding(buyer1.address, 1)).to.equal(50);
    });
  });

  describe("暂停功能", function () {
    let projectId;

    beforeEach(async function () {
      const deadline = (await time.latest()) + 86400 * 30;
      await phoneNFT.createProject(TOTAL_SUPPLY, PRICE, FUNDING_GOAL, deadline, "ipfs://1", projectWallet.address);
      projectId = 1;
      await usdt.connect(buyer1).approve(phoneNFT.address, ethers.utils.parseUnits("100000", 6));
    });

    it("暂停后应该无法购买", async function () {
      await phoneNFT.pause();

      await expect(
        phoneNFT.connect(buyer1).buyNFT(projectId, 10, ethers.constants.AddressZero)
      ).to.be.reverted;
    });

    it("恢复后应该可以购买", async function () {
      await phoneNFT.pause();
      await phoneNFT.unpause();

      await expect(
        phoneNFT.connect(buyer1).buyNFT(projectId, 10, ethers.constants.AddressZero)
      ).to.not.be.reverted;
    });
  });
});
