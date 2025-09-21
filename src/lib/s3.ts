import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import dotenv from "dotenv";
dotenv.config();

const REGION = process.env.AWS_REGION!;
const BUCKET = process.env.S3_BUCKET!;

const s3 = new S3Client({ region: REGION });

export async function createPresignedUploadKey(key: string, contentType: string, expiresSeconds = 900) {
  const cmd = new PutObjectCommand({
    Bucket: BUCKET,
    Key: key,
    ContentType: contentType,
    ACL: "private",
  });
  const url = await getSignedUrl(s3, cmd, { expiresIn: expiresSeconds });
  return { url, key };
}