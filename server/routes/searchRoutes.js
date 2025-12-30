"use strict";

const express = require("express");
const router = express.Router();
const { search } = require("../controllers/searchController");
const { requireAuth } = require("../middlewares/auth");

// All routes require authentication
router.use(requireAuth);

router.get("/", search);

module.exports = router;

