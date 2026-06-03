const hre = require("hardhat");
async function main() {
  const C = await hre.ethers.getContractFactory("Vote");
  const c = await C.deploy();
  await c.waitForDeployment();
  const addr = await c.getAddress();
  console.log("Vote deployed to:", addr);
  console.log(`NEXT_PUBLIC_CONTRACT_ADDRESS=${addr}`);
}
main().catch(e => { console.error(e); process.exitCode = 1; });
