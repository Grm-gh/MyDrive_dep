const express = require("express");
const multer = require("multer");
const path = require("path");
const { v4: uuidv4 } = require("uuid");
const { initFirebase } = require("../config/firebase");
const auth = require("../middleware/auth");
const User = require("../models/User");
const File = require("../models/File");

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

const FRONTEND_ORIGIN =
  process.env.FRONTEND_ORIGIN || "http://localhost:5173";

/**
 * GET /api/home
 * Dashboard data: current user + their files
 */
router.get("/api/home", auth, async (req, res) => {
  try {
    const user = await User.findById(req.userId).select("name email");
    const files = await File.find({ owner: req.userId }).sort({
      createdAt: -1,
    });
    res.json({ user, files });
  } catch (err) {
    console.error("/api/home error:", err.message);
    res.status(500).json({ message: "Failed to load dashboard" });
  }
});

/**
 * POST /upload
 * Upload file to Firebase Storage and store metadata in MongoDB
 */
router.post("/upload", auth, upload.single("file"), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: "No file uploaded" });
  }

  const admin = initFirebase();
  if (!admin) {
    return res.status(500).json({ message: "Firebase not configured" });
  }

  try {
    const bucket = admin.storage().bucket();
    const ext = path.extname(req.file.originalname);
    const fileName = `${req.userId}/${Date.now()}_${Math.random()
      .toString(36)
      .slice(2)}${ext}`;

    const file = bucket.file(fileName);

    await file.save(req.file.buffer, {
      contentType: req.file.mimetype,
      metadata: {
        cacheControl: "public, max-age=31536000",
      },
    });

    const savedFile = await File.create({
      owner: req.userId,
      name: req.file.originalname,
      path: fileName,
      size: req.file.size,
    });

    const files = await File.find({ owner: req.userId }).sort({
      createdAt: -1,
    });

    res.status(201).json({
      message: "File uploaded successfully",
      file: savedFile,
      files,
    });
  } catch (err) {
    console.error("Upload error:", err.message);
    res.status(500).json({ message: "Upload failed" });
  }
});

/**
 * GET /download/:path
 * Authenticated download (redirect to signed URL)
 */
router.get("/download/:path", auth, async (req, res) => {
  const encodedPath = req.params.path;
  if (!encodedPath) {
    return res.status(400).json({ message: "Invalid path" });
  }

  const admin = initFirebase();
  if (!admin) {
    return res.status(500).json({ message: "Firebase not configured" });
  }

  try {
    const filePath = decodeURIComponent(encodedPath);
    const bucket = admin.storage().bucket();
    const file = bucket.file(filePath);

    const [exists] = await file.exists();
    if (!exists) {
      return res.status(404).json({ message: "File not found" });
    }

    const [url] = await file.getSignedUrl({
      action: "read",
      expires: Date.now() + 15 * 60 * 1000, // 15 minutes
    });

    res.redirect(url);
  } catch (err) {
    console.error("Download error:", err.message);
    res.status(500).json({ message: "Download failed" });
  }
});

/**
 * POST /share/:fileId
 * Generate sharable link with optional expiry
 * Body: { expiresIn: "1d" | "7d" | "30d" | "never" }
 */
router.post("/share/:fileId", auth, async (req, res) => {
  try {
    const { expiresIn } = req.body; // "1d", "7d", "30d", "never"

    const file = await File.findOne({
      _id: req.params.fileId,
      owner: req.userId,
    });

    if (!file) return res.status(404).json({ message: "File not found" });

    // Always create a fresh token
    file.shareToken = uuidv4();

    const now = Date.now();
    let expiryDate = null;

    switch (expiresIn) {
      case "1d":
        expiryDate = new Date(now + 1 * 24 * 60 * 60 * 1000);
        break;
      case "7d":
        expiryDate = new Date(now + 7 * 24 * 60 * 60 * 1000);
        break;
      case "30d":
        expiryDate = new Date(now + 30 * 24 * 60 * 60 * 1000);
        break;
      case "never":
      default:
        expiryDate = null;
        break;
    }

    file.shareExpiresAt = expiryDate;
    await file.save();

    const link = `${FRONTEND_ORIGIN}/share/${file.shareToken}`;

    res.json({
      message: "Sharable link generated",
      link,
      expiresAt: expiryDate,
    });
  } catch (error) {
    console.error("Share link error:", error.message);
    res.status(500).json({ message: "Error generating link" });
  }
});

/**
 * GET /public/:token
 * Public route for accessing shared file (no auth required)
 */
router.get("/public/:token", async (req, res) => {
  try {
    const token = req.params.token;
    const file = await File.findOne({ shareToken: token });

    if (!file) return res.status(404).json({ message: "Invalid link" });

    if (file.shareExpiresAt && file.shareExpiresAt < new Date()) {
      return res.status(410).json({ message: "Link expired" });
    }

    const admin = initFirebase();
    if (!admin) {
      return res.status(500).json({ message: "Firebase not configured" });
    }

    const bucket = admin.storage().bucket();
    const storedFile = bucket.file(file.path);

    const [exists] = await storedFile.exists();
    if (!exists) {
      return res.status(404).json({ message: "File not found" });
    }

    const [url] = await storedFile.getSignedUrl({
      action: "read",
      expires: Date.now() + 5 * 60 * 1000, // 5 minutes
    });

    return res.redirect(url);
  } catch (err) {
    console.error("Public link error:", err.message);
    return res.status(500).json({ message: "Error processing request" });
  }
});
router.get("/public/:token/metadata", async (req, res) => {
  try {
    const token = req.params.token;
    const file = await File.findOne({ shareToken: token });

    if (!file) return res.status(404).json({ message: "Invalid link" });

    if (file.shareExpiresAt && file.shareExpiresAt < new Date()) {
      return res.status(410).json({ message: "Link expired" });
    }

    res.json({
      name: file.name,
      size: file.size,
      expiresAt: file.shareExpiresAt,
      token: file.shareToken,
    });
  } catch (err) {
    console.error("Metadata error:", err);
    return res.status(500).json({ message: "Server error" });
  }
});
router.get("/public/:token/download", async (req, res) => {
  try {
    const file = await File.findOne({ shareToken: req.params.token });

    if (!file) return res.status(404).json({ message: "Invalid link" });

    if (file.shareExpiresAt && file.shareExpiresAt < new Date()) {
      return res.status(410).json({ message: "Link expired" });
    }

    const admin = initFirebase();
    const bucket = admin.storage().bucket();
    const storedFile = bucket.file(file.path);

    const [exists] = await storedFile.exists();
    if (!exists) return res.status(404).json({ message: "File no longer exists" });

    const [url] = await storedFile.getSignedUrl({
      action: "read",
      expires: Date.now() + 5 * 60 * 1000,
    });

    res.json({ downloadUrl: url });

  } catch (err) {
    console.error("Download error:", err.message);
    res.status(500).json({ message: "Error generating download" });
  }
});


module.exports = router;
