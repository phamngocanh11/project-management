"use strict";

const mongoose = require("mongoose");

const { Schema } = mongoose;

const UserSchema = new Schema(
  {
    userName: { type: String, required: true, unique: true, trim: true },
    hashedPassword: { type: String, required: true },
    email: { type: String, required: true, unique: true, trim: true, lowercase: true },
    firstName: { type: String, default: "" },
    lastName: { type: String, default: "" },
    avatarUrl: { type: String, default: null },
    bio: { type: String, default: "" },
    jobTitle: { type: String, default: "" },
    department: { type: String, default: "" },

    passwordResetToken: { type: String, default: undefined },
    passwordResetExpires: { type: Date, default: undefined },

    createdBy: { type: Schema.Types.ObjectId, ref: "User" },
    modifiedBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  {
    timestamps: { createdAt: "createdTime", updatedAt: "modifiedTime" },
  }
);

module.exports = mongoose.models.User || mongoose.model("User", UserSchema);


