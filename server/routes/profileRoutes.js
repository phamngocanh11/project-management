"use strict";

const express = require("express");
const router = express.Router();
const multer = require("multer");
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
        message: "Avatar uploaded successfully",
        avatarUrl: result.secure_url,
      });
    } catch (err) {
      console.error("Avatar upload error:", err);
      return res.status(500).json({ message: "Failed to upload avatar" });
    }
  }
);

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
    });

    return res.json({
      message: "Profile updated successfully",
      user: {
        id: req.user._id,
        userName: req.user.userName,
        email: req.user.email,
        firstName: req.user.firstName,
        lastName: req.user.lastName,
        avatarUrl: req.user.avatarUrl,
        bio: req.user.bio,
        jobTitle: req.user.jobTitle,
        department: req.user.department,
      },
    });
  } catch (err) {
    console.error("Profile update error:", err);
    return res.status(500).json({ message: "Failed to update profile" });
  }
});

module.exports = router;
