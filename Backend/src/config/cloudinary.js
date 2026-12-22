
import dotenv from "dotenv";
import path from "path";
import { v2 as cloudinary } from "cloudinary";

// Load .env from Backend root folder
dotenv.config({
  path: path.resolve(process.cwd(), ".env"),
});

// Check credentials without exposing them
console.log("Cloudinary Config:", {
  cloudName: !!process.env.CLOUDINARY_CLOUD_NAME,
  apiKey: !!process.env.CLOUDINARY_API_KEY,
  apiSecret: !!process.env.CLOUDINARY_API_SECRET,
});

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export default cloudinary;
