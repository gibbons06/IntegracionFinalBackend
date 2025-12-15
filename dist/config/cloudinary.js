"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const cloudinary = {
    uploader: {
        upload: (path, options, cb) => cb(null, { secure_url: "http://url" })
    }
};
exports.default = cloudinary;
