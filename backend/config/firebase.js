// backend/config/firebase.js
const admin = require("firebase-admin");
const fs = require("fs");
const path = require("path");

let appInitialized = false;

function initFirebase() {
  if (appInitialized) return admin;

  // Resolve relative to this file's directory
  const defaultPath = path.join(__dirname, "..", "service-account.json");
  const serviceAccountPath =
    process.env.FIREBASE_SERVICE_ACCOUNT_PATH || defaultPath;

  console.log("Using Firebase service account at:", serviceAccountPath);

  if (!fs.existsSync(serviceAccountPath)) {
    console.warn("Firebase service account JSON not found at", serviceAccountPath);
    return null;
  }

  const serviceAccount = require(serviceAccountPath);

  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
    storageBucket: process.env.FIREBASE_BUCKET_NAME
  });

  appInitialized = true;
  return admin;
}

module.exports = {
  initFirebase
};
