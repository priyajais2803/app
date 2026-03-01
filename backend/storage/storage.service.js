const { PutObjectCommand, DeleteObjectCommand, GetObjectCommand } = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
const s3Client = require('../config/s3');
const path = require('path');
const crypto = require('crypto');

const BUCKET = process.env.S3_BUCKET_NAME;

const uploadFile = async (file) => {
    const ext = path.extname(file.originalname);
    const key = `uploads/${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ext}`;

    const command = new PutObjectCommand({
        Bucket: BUCKET,
        Key: key,
        Body: file.buffer,
        ContentType: file.mimetype,
    });

    await s3Client.send(command);

    // Construct the public URL
    const endpoint = process.env.S3_ENDPOINT;
    const fileUrl = `${endpoint}/${BUCKET}/${key}`;

    return { key, fileUrl };
};

const deleteFile = async (key) => {
    const command = new DeleteObjectCommand({
        Bucket: BUCKET,
        Key: key,
    });

    await s3Client.send(command);
};

const generateSignedUrl = async (key, expiresIn = 3600) => {
    const command = new GetObjectCommand({
        Bucket: BUCKET,
        Key: key,
    });

    const url = await getSignedUrl(s3Client, command, { expiresIn });
    return url;
};

// Extract the S3 key from a full URL
const extractKeyFromUrl = (fileUrl) => {
    try {
        const url = new URL(fileUrl);
        // Remove leading slash and bucket name prefix
        const pathParts = url.pathname.split('/').filter(Boolean);
        if (pathParts[0] === BUCKET) {
            return pathParts.slice(1).join('/');
        }
        return pathParts.join('/');
    } catch {
        return fileUrl;
    }
};

module.exports = {
    uploadFile,
    deleteFile,
    generateSignedUrl,
    extractKeyFromUrl,
};
