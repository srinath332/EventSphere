const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');

const uploadDirectory = path.join(__dirname, '..', 'uploads', 'events');
const extensionsByMimeType = {
    'image/jpeg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp',
    'image/gif': '.gif'
};

const upload = multer({
    storage: multer.diskStorage({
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
    upload(req, res, (error) => {
        if (!error) {
            return next();
        }
        const message = error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE'
            ? 'Poster images must be 5 MB or smaller.'
            : error.message;
        return res.status(400).json({ message });
    });
};
