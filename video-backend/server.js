const express = require("express");
const multer = require("multer");
const { BlobServiceClient } = require("@azure/storage-blob");
const cors = require("cors");
const path = require("path");

const app = express();
app.use(cors());
app.use(express.json());

// ========= CONFIGURE THESE VALUES ==========
const blobUrl = "https://videostoragens.blob.core.windows.net";
const containerName = "videos";
const sasToken =
  "?sv=2024-11-04&ss=bfqt&srt=co&sp=rwdlacupiytfx&se=2025-12-12T02:31:43Z&st=2025-12-11T18:16:43Z&spr=https&sig=ldS8RwSQ2qa%2BUYlJheWunyEiVwteyhM4CMngXVm%2F658%3D";
// ============================================

// Azure Blob Client
const blobService = new BlobServiceClient(`${blobUrl}${sasToken}`);
const containerClient = blobService.getContainerClient(containerName);

// File upload handler (multer)
const upload = multer({ storage: multer.memoryStorage() });

// -------------------------------------------
// UPLOAD VIDEO
// -------------------------------------------
app.post("/upload", upload.single("videoFile"), async (req, res) => {
  try {
    const file = req.file;
    const title = req.body.title || "Untitled";

    // Create a unique filename using timestamp
    const extension = path.extname(file.originalname);
    const blobName = `${Date.now()}${extension}`;

    const blockBlob = containerClient.getBlockBlobClient(blobName);

    // Upload video
    await blockBlob.uploadData(file.buffer, {
      blobHTTPHeaders: { blobContentType: file.mimetype },
    });

    // Save title as metadata
    await blockBlob.setMetadata({ title: title });

    res.json({ message: "Upload successful!", fileName: blobName, title });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Upload failed", details: err.message });
  }
});

// -------------------------------------------
// LIST VIDEOS
// -------------------------------------------
app.get("/videos", async (req, res) => {
  try {
    const list = [];

    for await (const blob of containerClient.listBlobsFlat({
      includeMetadata: true,
    })) {
      const videoUrl = `${blobUrl}/${containerName}/${blob.name}${sasToken}`;
      const title = blob.metadata?.title || blob.name;

      list.push({
        name: blob.name,
        title: title,
        url: videoUrl,
      });
    }

    res.json(list);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to list videos" });
  }
});

// Server listening
app.listen(3000, () => {
  console.log("Backend running at http://localhost:3000");
});
