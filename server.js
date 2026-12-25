const express = require("express");
const multer = require("multer");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;

if (!ADMIN_PASSWORD) {
  console.error("Set ADMIN_PASSWORD in your environment before starting.");
  process.exit(1);
}

const uploadDir = path.join(__dirname, "private_uploads");
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const safe = Date.now() + "-" + Math.random().toString(36).slice(2, 10) + ".jpg";
    cb(null, safe);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    cb(null, file.mimetype === "image/jpeg");
  }
});

app.use(express.static(path.join(__dirname, "public")));
app.use(express.json());

app.post("/api/upload", upload.single("photo"), (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No valid JPEG photo received." });
  res.json({ ok: true });
});

function adminAuth(req, res, next) {
  const supplied = req.get("x-admin-password") || "";
  if (supplied !== ADMIN_PASSWORD) return res.status(401).json({ error: "Unauthorized" });
  next();
}

app.get("/api/photos", adminAuth, (_req, res) => {
  const photos = fs.readdirSync(uploadDir)
    .filter(name => name.toLowerCase().endsWith(".jpg"))
    .map(name => ({ name, url: "/admin-photo/" + encodeURIComponent(name) }))
    .sort((a, b) => b.name.localeCompare(a.name));
  res.json(photos);
});

app.get("/admin-photo/:name", adminAuth, (req, res) => {
  const name = path.basename(req.params.name);
  const file = path.join(uploadDir, name);
  if (!fs.existsSync(file)) return res.sendStatus(404);
  res.type("jpg").sendFile(file);
});

app.listen(PORT, () => console.log(`Server listening on ${PORT}`));
