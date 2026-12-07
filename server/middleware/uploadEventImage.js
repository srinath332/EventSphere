const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { v2: cloudinary } = require('cloudinary');
const multer = require('multer');

const uploadDirectory = path.join(__dirname, '..', 'uploads', 'events');
const cloudinaryConfig = {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
    apiSecret: process.env.CLOUDINARY_API_SECRET
};
const hasCloudinaryConfig = Object.values(cloudinaryConfig).some(Boolean);
const cloudinaryConfigured = Object.values(cloudinaryConfig).every(Boolean);
const extensionsByMimeType = {
    'image/jpeg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp',
    'image/gif': '.gif'
};

if (hasCloudinaryConfig && !cloudinaryConfigured) {
    throw new Error('All Cloudinary environment variables must be configured together.');
}

if (cloudinaryConfigured) {
    cloudinary.config({
        cloud_name: cloudinaryConfig.cloudName,
        api_key: cloudinaryConfig.apiKey,
        api_secret: cloudinaryConfig.apiSecret,
        secure: true
    });
}

const upload = multer({
    storage: cloudinaryConfigured ? multer.memoryStorage() : multer.diskStorage({
        destination: (req, file, callback) => {
            fs.mkdir(uploadDirectory, { recursive: true }, (error) => callback(error, uploadDirectory));
        },
        filename: (req, file, callback) => {
            callback(null, `${crypto.randomUUID()}${extensionsByMimeType[file.mimetype]}`);
        }
    }),
    limits: {
        fileSize: 5 * 1024 * 1024,
        files: 1
    },
    fileFilter: (req, file, callback) => {
        if (!Object.hasOwn(extensionsByMimeType, file.mimetype)) {
            return callback(new Error('Choose a JPG, PNG, GIF, or WEBP poster image.'));
        }
        callback(null, true);
    }
}).single('image');

module.exports = (req, res, next) => {
    if (process.env.NODE_ENV === 'production' && !cloudinaryConfigured) {
        return res.status(503).json({ message: 'Event image storage is not configured.' });
    }

    upload(req, res, async (error) => {
        if (!error) {
            if (!req.file || !cloudinaryConfigured) {
                return next();
            }

            try {
                const imageUrl = await new Promise((resolve, reject) => {
                    const stream = cloudinary.uploader.upload_stream(
                        { folder: 'eventsphere/events', resource_type: 'image' },
                        (uploadError, result) => {
                            if (uploadError) return reject(uploadError);
                            if (!result?.secure_url) return reject(new Error('Cloudinary returned no image URL.'));
                            resolve(result.secure_url);
                        }
                    );
                    stream.end(req.file.buffer);
                });
                req.file.cloudinaryUrl = imageUrl;
                return next();
            } catch (uploadError) {
                console.error('Cloudinary image upload error:', uploadError);
                return res.status(502).json({ message: 'Image upload failed.' });
            }
        }

        const message = error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE'
            ? 'Poster images must be 5 MB or smaller.'
            : error.message;
        return res.status(400).json({ message });
    });
};
