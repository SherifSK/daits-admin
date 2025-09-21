import { ethers } from "ethers";

/**
 * Verify EIP-712 typed data signature.
 * Returns the recovered address.
 */
export function verifyEIP712(domain: any, types: any, value: any, signature: string): string {
  // ethers.verifyTypedData (v6) returns the recovered address
  const recovered = ethers.verifyTypedData(domain, types, value, signature);
  return recovered;
}