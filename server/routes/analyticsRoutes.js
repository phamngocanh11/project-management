"use strict";

const express = require("express");
const router = express.Router();
const { requireAuth } = require("../middlewares/auth");
const { getAnalytics } = require("../controllers/analyticsController");

// All routes require authentication
router.use(requireAuth);

router.get("/", getAnalytics);

module.exports = router;

