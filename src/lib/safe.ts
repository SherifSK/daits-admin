import { ethers } from "ethers";
import SafeServiceClient from "@safe-global/safe-service-client";
import { EthersAdapter } from "@safe-global/safe-ethers-adapters";
import dotenv from "dotenv";
dotenv.config();

const RPC = process.env.ETH_RPC_URL!;
const RELAYER_PRIVATE_KEY = process.env.RELAYER_PRIVATE_KEY!;
const SAFE_ADDRESS = process.env.SAFE_SAFE_ADDRESS!;
const SAFE_SERVICE_URL = process.env.SAFE_SERVICE_URL!;

const provider = new ethers.JsonRpcProvider(RPC);
const relayerWallet = new ethers.Wallet(RELAYER_PRIVATE_KEY, provider);

const ethAdapter = new EthersAdapter({
  ethers,
  signerOrProvider: relayerWallet,
});

const safeService = new SafeServiceClient({ txServiceUrl: SAFE_SERVICE_URL, ethAdapter });

/**
 * Propose a Safe transaction to the Safe service.
 * `to` = target contract, `data` = calldata encoded for target.
 */
export async function proposeSafeTransaction(to: string, data: string, meta: { title?: string; description?: string } = {}) {
  // Build a Safe transaction object (adapter helper)
  const safeTransactionData = {
    to,
    value: "0",
    data,
  };

  // Create SafeTransaction (adapter helper)
  // Note: method names in safe SDKs have changed across versions — adapt if needed.
  // ethAdapter.createSafeTransaction returns a Safe transaction object you can use with SafeServiceClient.
  const safeTx = await (ethAdapter as any).createSafeTransaction(safeTransactionData);

  // Request tx hash from service
  const safeTxHash = await safeService.getTransactionHash(safeTx);

  // Sign the tx hash with relayer wallet (proposer)
  const signature = await (ethAdapter as any).signTransactionHash(safeTxHash);

  // Propose the transaction to the Safe Transaction Service
  await safeService.proposeTransaction({
    safeAddress: SAFE_ADDRESS,
    safeTransaction: safeTx,
    safeTxHash,
    senderAddress: relayerWallet.address,
    senderSignature: signature.data,
    origin: "daits-backend",
    transactionMetadata: { title: meta.title || "propose tx", description: meta.description || "" },
  });

  return { safeTxHash };
}