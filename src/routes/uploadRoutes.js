
const express = require("express");
const streamifier = require("streamifier");
const { upload } = require("../utils/upload");
const { cloudinary } = require("../config/cloudinary");

const router = express.Router();

// POST /upload (form-data key: photo)
router.post("/upload", upload.single("photo"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded. Use form-data key: photo" });
    }

    // Upload buffer using a stream
    const uploadStream = cloudinary.uploader.upload_stream(
      { folder: "comp3133_assignment1_employees" },
      (error, result) => {
        if (error) {
          return res.status(500).json({ error: "Cloudinary upload failed", details: error.message });
        }
        return res.status(200).json({ url: result.secure_url });
      }
    );

    streamifier.createReadStream(req.file.buffer).pipe(uploadStream);
  } catch (err) {
    return res.status(500).json({ error: "Upload failed", details: err.message });
  }
});

module.exports = router;
