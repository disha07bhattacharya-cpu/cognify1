
import multer from "multer";
import path from "path";

const storage = multer.memoryStorage();

const allowedExtensions = [
  ".mp4",
  ".mov",
  ".webm",
  ".mkv",
  ".avi",
];

const fileFilter = (req, file, cb) => {
  const extension = path.extname(file.originalname).toLowerCase();

  const isVideoMime = file.mimetype.startsWith("video/");
  const isAllowedExtension = allowedExtensions.includes(extension);

  if (
    isVideoMime ||
    (file.mimetype === "application/octet-stream" &&
      isAllowedExtension)
  ) {
    cb(null, true);
  } else {
    cb(new Error("Only valid video files are allowed"), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 100 * 1024 * 1024,
  },
});

export default upload;
