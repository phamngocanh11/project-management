"use strict";

const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const axios = require("axios");
const { User } = require("../models");
const { sendPasswordResetEmail } = require("../configs/email");

function signToken(userId) {
  const secret = process.env.JWT_SECRET;
  const expiresIn = process.env.JWT_EXPIRES_IN || "7d";
  return jwt.sign({ sub: userId }, secret, { expiresIn });
}

exports.register = async (req, res) => {
  try {
    const { userName, email, password, firstName, lastName } = req.body;
    if (!userName || !email || !password) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    const existing = await User.findOne({ $or: [{ userName }, { email }] });
    if (existing) {
      return res.status(409).json({ message: "User already exists" });
    }

    const hash = await bcrypt.hash(password, 10);
    const user = await User.create({
      userName,
      email,
      hashedPassword: hash,
      firstName: firstName || "",
      lastName: lastName || "",
    });

    const token = signToken(user._id.toString());
    const responsePayload = {
      user: {
        id: user._id,
        userName: user.userName,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        avatarUrl: user.avatarUrl,
      },
      token,
    };
    return res.status(201).json({
      success: true,
      data: responsePayload,
      ...responsePayload,
    });
  } catch (err) {
    return res.status(500).json({ message: "Registration failed" });
  }
};

exports.login = async (req, res) => {
  try {
    const { userNameOrEmail, password } = req.body;
    if (!userNameOrEmail || !password) {
      return res.status(400).json({ message: "Missing credentials" });
    }
    const user = await User.findOne({
      $or: [{ userName: userNameOrEmail }, { email: userNameOrEmail }],
    });
    if (!user) {
      return res.status(401).json({ message: "Invalid credentials" });
    }
    const ok = await bcrypt.compare(password, user.hashedPassword);
    if (!ok) {
      return res.status(401).json({ message: "Invalid credentials" });
    }
    const token = signToken(user._id.toString());
    const responsePayload = {
      user: {
        id: user._id,
        userName: user.userName,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        avatarUrl: user.avatarUrl,
      },
      token,
    };
    return res.json({
      success: true,
      data: responsePayload,
      ...responsePayload,
    });
  } catch (_err) {
    return res.status(500).json({ message: "Login failed" });
  }
};

exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ message: "Email is required" });
    }
    const user = await User.findOne({ email });
    if (!user) {
      // Do not reveal user existence
      return res.json({
        success: true,
        data: { message: "If the email exists, a reset link was sent" },
        message: "If the email exists, a reset link was sent",
      });
    }
    const token = crypto.randomBytes(20).toString("hex");
    const expires = Date.now() + 1000 * 60 * 60; // 1 hour
    user.passwordResetToken = token;
    user.passwordResetExpires = new Date(expires);
    await user.save();

    // Send password reset email
    const emailResult = await sendPasswordResetEmail(user.email, token);

    if (!emailResult.success) {
      console.error("Failed to send email:", emailResult.error);
      return res.status(500).json({ message: "Failed to send reset email" });
    }

    return res.json({
      success: true,
      data: { message: "Password reset email sent successfully" },
      message: "Password reset email sent successfully",
      // Don't return token in production for security
    });
  } catch (_err) {
    console.error("Forgot password error:", _err);
    return res.status(500).json({ message: "Failed to process request" });
  }
};

exports.resetPassword = async (req, res) => {
  try {
    const { token, newPassword } = req.body;
    if (!token || !newPassword) {
      return res.status(400).json({ message: "Missing token or password" });
    }

    const user = await User.findOne({
      passwordResetToken: token,
      passwordResetExpires: { $gt: new Date() },
    });

    if (!user) {
      return res.status(400).json({ message: "Invalid or expired token" });
    }
    user.hashedPassword = await bcrypt.hash(newPassword, 10);
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await user.save();
    return res.json({
      success: true,
      data: { message: "Password updated" },
      message: "Password updated",
    });
  } catch (_err) {
    return res.status(500).json({ message: "Failed to reset password" });
  }
};

exports.logout = async (_req, res) => {
  // Stateless JWT: client discards token. Optionally implement blacklist if needed.
  return res.json({
    success: true,
    data: { message: "Logged out" },
    message: "Logged out",
  });
};

exports.me = async (req, res) => {
  return res.json({
    success: true,
    data: req.user,
    user: req.user,
  });
};

exports.googleAuth = async (req, res) => {
  try {
    const { accessToken } = req.body;
    if (!accessToken) {
      return res.status(400).json({ message: "Access token is required" });
    }

    // Fetch user info from Google
    const { data: googleUser } = await axios.get(
      "https://www.googleapis.com/oauth2/v3/userinfo",
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      }
    );

    if (!googleUser.email) {
      return res
        .status(400)
        .json({ message: "Failed to get user email from Google" });
    }

    // Check if user exists
    let user = await User.findOne({ email: googleUser.email });

    if (!user) {
      // Create new user from Google data
      const userName =
        googleUser.email.split("@")[0] + Math.floor(Math.random() * 1000);
      user = await User.create({
        userName,
        email: googleUser.email,
        firstName: googleUser.given_name || "",
        lastName: googleUser.family_name || "",
        avatarUrl: googleUser.picture || null,
        hashedPassword: await bcrypt.hash(
          crypto.randomBytes(20).toString("hex"),
          10
        ), // Random password for OAuth users
      });
    } else {
      // Update user info from Google if missing
      let needsUpdate = false;

      if (!user.firstName && googleUser.given_name) {
        user.firstName = googleUser.given_name;
        needsUpdate = true;
      }

      if (!user.lastName && googleUser.family_name) {
        user.lastName = googleUser.family_name;
        needsUpdate = true;
      }

      if (!user.avatarUrl && googleUser.picture) {
        user.avatarUrl = googleUser.picture;
        needsUpdate = true;
      }

      if (needsUpdate) {
        await user.save();
      }
    }

    const token = signToken(user._id.toString());
    const responsePayload = {
      user: {
        id: user._id,
        userName: user.userName,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        avatarUrl: user.avatarUrl,
      },
      token,
    };
    return res.json({
      success: true,
      data: responsePayload,
      ...responsePayload,
    });
  } catch (err) {
    console.error("Google auth error:", err);
    return res.status(500).json({ message: "Google authentication failed" });
  }
};

/**
 * @desc    Search users by name or email
 * @route   GET /auth/users/search
 * @access  Private
 */
exports.searchUsers = async (req, res) => {
  try {
    const { q } = req.query;
    
    if (!q || q.trim().length === 0) {
      return res.json({
        success: true,
        data: [],
      });
    }

    const searchQuery = q.trim();
    const users = await User.find({
      $or: [
        { userName: { $regex: searchQuery, $options: "i" } },
        { email: { $regex: searchQuery, $options: "i" } },
        { firstName: { $regex: searchQuery, $options: "i" } },
        { lastName: { $regex: searchQuery, $options: "i" } },
      ],
    })
      .select("userName email firstName lastName avatarUrl")
      .limit(20)
      .lean();

    const transformedUsers = users.map((user) => ({
      id: user._id.toString(),
      userName: user.userName,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      avatarUrl: user.avatarUrl,
      name: user.firstName && user.lastName 
        ? `${user.firstName} ${user.lastName}` 
        : user.userName,
    }));

    res.json({
      success: true,
      data: transformedUsers,
    });
  } catch (error) {
    console.error("Search users error:", error);
    res.status(500).json({
      success: false,
      error: "Failed to search users",
    });
  }
};