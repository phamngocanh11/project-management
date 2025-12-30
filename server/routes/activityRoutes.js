"use strict";

const express = require("express");
const router = express.Router();
const { getActivities } = require("../controllers/activityController");
const { requireAuth } = require("../middlewares/auth");

// All routes require authentication
router.use(requireAuth);

router.get("/", getActivities);

module.exports = router;

