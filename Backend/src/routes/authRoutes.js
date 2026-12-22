
import express from "express";

import {
  registerUser,
  loginUser,
  logoutUser,
  getProfile,
  updateAccount,
  updatePassword,
} from "../controllers/authControllers.js";

import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// Public
router.post("/register", registerUser);
router.post("/login", loginUser);

// Protected
router.post("/logout", protect, logoutUser);
router.get("/profile", protect, getProfile);
router.put("/update-account", protect, updateAccount);
router.put("/update-password", protect, updatePassword);

export default router;
