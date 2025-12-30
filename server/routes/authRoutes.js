"use strict";

const { Router } = require("express");
const ctrl = require("../controllers/authController");
const { requireAuth } = require("../middlewares/auth");

const router = Router();

// Auth endpoints forwarded to auth controller
router.post("/register", ctrl.register);
router.post("/login", ctrl.login);
router.post("/google", ctrl.googleAuth);
router.post("/forgot-password", ctrl.forgotPassword);
router.post("/reset-password", ctrl.resetPassword);
router.post("/logout", requireAuth, ctrl.logout);
router.get("/me", requireAuth, ctrl.me);
router.get("/users/search", requireAuth, ctrl.searchUsers);

module.exports = router;
