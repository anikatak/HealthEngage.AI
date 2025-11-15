import { DefaultAzureCredential } from "@azure/identity";
import { KeyClient, CryptographyClient } from "@azure/keyvault-keys";
import crypto from "crypto";

let cryptoClient: CryptographyClient | null = null;

async function getCryptoClient(): Promise<CryptographyClient> {
  if (cryptoClient) {
    return cryptoClient;
  }

  const credential = new DefaultAzureCredential();
  const keyClient = new KeyClient(process.env.AZURE_KEY_VAULT_URL!, credential);
  const key = await keyClient.getKey(process.env.AZURE_KEY_VAULT_KEY_NAME!);
  cryptoClient = new CryptographyClient(key.id!, credential);
  return cryptoClient;
}

export async function encryptText(plaintext: string): Promise<string> {
  const dek = crypto.randomBytes(32);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", dek, iv);
  const enc = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();

  const client = await getCryptoClient();
  const { result: wrappedKey } = await client.wrapKey("RSA-OAEP-256", dek);

  return Buffer.concat([
    Buffer.from("v1."),
    wrappedKey,
    iv,
    tag,
    enc,
  ]).toString("base64");
}

export async function decryptText(payload: string): Promise<string> {
  const buf = Buffer.from(payload, "base64");
  const wrapped = buf.subarray(3, 3 + 512);
  const iv = buf.subarray(515, 527);
  const tag = buf.subarray(527, 543);
  const enc = buf.subarray(543);

  const client = await getCryptoClient();
  const { result: dek } = await client.unwrapKey("RSA-OAEP-256", wrapped);
  const decipher = crypto.createDecipheriv("aes-256-gcm", dek, iv);
  decipher.setAuthTag(tag);
  const dec = Buffer.concat([decipher.update(enc), decipher.final()]);
  return dec.toString("utf8");
}

