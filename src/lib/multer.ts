import multer from "multer";

const allowedMimeTypes = new Set(["image/jpeg", "image/png"]);

export const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 20 * 1024 * 1024,
  },
  fileFilter(_req, file, callback) {
    if (allowedMimeTypes.has(file.mimetype)) {
      callback(null, true);
    } else {
      callback(new Error("Invalid file type. Only JPEG and PNG are allowed"));
    }
  },
});
