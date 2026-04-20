import { Storage } from "@google-cloud/storage";

const storage = new Storage({
    keyFilename: "gcp-key.json", // your downloaded file
});

const bucketName = "esg-report-uploads-2026"; // <-- change this
const bucket = storage.bucket(bucketName);

export { storage, bucket };