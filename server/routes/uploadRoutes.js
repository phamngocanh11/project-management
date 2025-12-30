"use strict";

const express = require("express");
const router = express.Router();
const { requireAuth } = require("../middlewares/auth");
const upload = require("../middlewares/upload");
const {
  uploadFile,
  uploadMultipleFiles,
  deleteFile,
  getAttachments,
} = require("../controllers/uploadController");

// All routes require authentication
router.use(requireAuth);

router.post("/", upload.single("file"), uploadFile);
router.post("/multiple", upload.array("files", 10), uploadMultipleFiles);
router.delete("/:id", deleteFile);
router.get("/attachments", getAttachments);

module.exports = router;
