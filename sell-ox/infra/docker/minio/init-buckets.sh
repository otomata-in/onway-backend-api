#!/bin/sh
# infra/docker/minio/init-buckets.sh
# Idempotent MinIO bucket bootstrap using minio/mc.
# Creates ${S3_BUCKET:-sellox-media} and grants anonymous read ONLY on processed
# public listing variants while keeping raw uploads (/orig, /uploads, /raw, /private, /exports) private.
set -eu

MINIO_ENDPOINT="${MINIO_ENDPOINT:-http://minio:9000}"
MINIO_USER="${MINIO_ROOT_USER:-${S3_ACCESS_KEY_ID:-selloxminio}}"
MINIO_PASS="${MINIO_ROOT_PASSWORD:-${S3_SECRET_ACCESS_KEY:-selloxminiosecret123}}"
BUCKET="${S3_BUCKET:-sellox-media}"

mc alias set local "${MINIO_ENDPOINT}" "${MINIO_USER}" "${MINIO_PASS}"
mc mb --ignore-existing "local/${BUCKET}"

POLICY_FILE="/tmp/bucket-policy-${BUCKET}.json"
cat <<EOF > "${POLICY_FILE}"
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "DenyPrivateAndRawOriginals",
      "Effect": "Deny",
      "Principal": "*",
      "Action": ["s3:GetObject"],
      "Resource": [
        "arn:aws:s3:::${BUCKET}/*/orig",
        "arn:aws:s3:::${BUCKET}/*/orig.*",
        "arn:aws:s3:::${BUCKET}/uploads/*",
        "arn:aws:s3:::${BUCKET}/raw/*",
        "arn:aws:s3:::${BUCKET}/private/*",
        "arn:aws:s3:::${BUCKET}/exports/*"
      ]
    },
    {
      "Sid": "PublicReadProcessedVariants",
      "Effect": "Allow",
      "Principal": "*",
      "Action": ["s3:GetObject"],
      "Resource": [
        "arn:aws:s3:::${BUCKET}/listings/*",
        "arn:aws:s3:::${BUCKET}/public/*"
      ]
    }
  ]
}
EOF

mc anonymous set-json "${POLICY_FILE}" "local/${BUCKET}"
rm -f "${POLICY_FILE}"

echo "MinIO bucket '${BUCKET}' initialized (processed public variants readable; raw uploads private)."
