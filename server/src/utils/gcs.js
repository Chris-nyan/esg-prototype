// Google Cloud Storage access without key files.
// On Cloud Run the backend authenticates as its own service account (Application Default
// Credentials) and signs upload URLs through the IAM Credentials API, so no private key is
// ever stored in the repo or the image. For local development, run
// `gcloud auth application-default login --impersonate-service-account=<runtime SA>`.
const { Storage } = require('@google-cloud/storage');

const BUCKET = process.env.GCS_BUCKET || 'esg-report-uploads-2026';
let bucket;
const getBucket = () => {
    if (!bucket) bucket = new Storage().bucket(BUCKET);
    return bucket;
};

module.exports = { BUCKET, getBucket };
