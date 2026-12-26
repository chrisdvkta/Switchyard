import multer from "multer";

const MAX_FILE_SIZE = 20 * 1024 * 1024;

/** Reads one file from the "file" field into memory. */
export const uploadSingleFile = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE, files: 1, fields: 0 },
  defParamCharset: "utf8",
}).single("file");
