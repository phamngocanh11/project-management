"use strict";

const express = require("express");
const router = express.Router();
const multer = require("multer");
const bcrypt = require("bcryptjs");
const cloudinary = require("../configs/cloudinary");
const { requireAuth } = require("../middlewares/auth");
const { User } = require("../models");

// Configure multer for memory storage
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith("image/")) {
      cb(null, true);
    } else {
      cb(new Error("Only image files are allowed"));
    }
  },
});

// Upload avatar
router.post(
  "/avatar",
  requireAuth,
  upload.single("avatar"),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      // Upload to Cloudinary
      const result = await new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
          {
            folder: "avatars",
            transformation: [
              { width: 400, height: 400, crop: "fill" },
              { quality: "auto" },
            ],
          },
          (error, result) => {
            if (error) reject(error);
            else resolve(result);
          }
        );
        uploadStream.end(req.file.buffer);
      });

      // Update user avatar URL in database
      const user = await User.findByIdAndUpdate(
        req.user.id,
        { avatarUrl: result.secure_url },
        { new: true }
      );

      return res.json({
        success: true,
        message: "Avatar uploaded successfully",
        avatarUrl: result.secure_url,
      });
    } catch (err) {
      console.error("Avatar upload error:", err);
      return res.status(500).json({ message: "Failed to upload avatar" });
    }
  }
);

// Get profile
router.get("/", requireAuth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).lean();
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    return res.json({
      success: true,
      data: {
        id: user._id?.toString(),
        userName: user.userName,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        avatarUrl: user.avatarUrl,
        bio: user.bio || "",
        jobTitle: user.jobTitle || "",
        department: user.department || "",
      },
      id: user._id?.toString(),
      userName: user.userName,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      avatarUrl: user.avatarUrl,
      bio: user.bio || "",
      jobTitle: user.jobTitle || "",
      department: user.department || "",
    });
  } catch (err) {
    console.error("Profile fetch error:", err);
    return res.status(500).json({ message: "Failed to fetch profile" });
  }
});

// Update profile
router.put("/", requireAuth, async (req, res) => {
  try {
    const { firstName, lastName, bio, jobTitle, department } = req.body;

    const updateData = {};
    if (firstName !== undefined) updateData.firstName = firstName;
    if (lastName !== undefined) updateData.lastName = lastName;
    if (bio !== undefined) updateData.bio = bio;
    if (jobTitle !== undefined) updateData.jobTitle = jobTitle;
    if (department !== undefined) updateData.department = department;

    const user = await User.findByIdAndUpdate(req.user.id, updateData, {
      new: true,
      runValidators: true,
    });

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    return res.json({
      success: true,
      data: {
        id: user._id?.toString(),
        userName: user.userName,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        avatarUrl: user.avatarUrl,
        bio: user.bio || "",
        jobTitle: user.jobTitle || "",
        department: user.department || "",
      },
      id: user._id?.toString(),
      userName: user.userName,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      avatarUrl: user.avatarUrl,
      bio: user.bio || "",
      jobTitle: user.jobTitle || "",
      department: user.department || "",
    });
  } catch (err) {
    console.error("Profile update error:", err);
    return res.status(500).json({ message: "Failed to update profile" });
  }
});

// Change password
router.post("/change-password", requireAuth, async (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body;
    if (!oldPassword || !newPassword) {
      return res
        .status(400)
        .json({ message: "oldPassword and newPassword are required" });
    }
    if (newPassword.length < 6) {
      return res
        .status(400)
        .json({ message: "New password must be at least 6 characters" });
    }

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const isMatch = await bcrypt.compare(oldPassword, user.hashedPassword);
    if (!isMatch) {
      return res.status(400).json({ message: "Old password is incorrect" });
    }

    user.hashedPassword = await bcrypt.hash(newPassword, 10);
    await user.save();

    return res.json({
      success: true,
      data: { message: "Password changed successfully" },
      message: "Password changed successfully",
    });
  } catch (err) {
    console.error("Change password error:", err);
    return res.status(500).json({ message: "Failed to change password" });
  }
});

module.exports = router;
