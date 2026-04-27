const express = require('express');
const multer = require('multer');
const ftp = require('basic-ftp');
const cors = require('cors');
const path = require('path');

const app = express();

// Updated CORS - allow your preview domain
app.use(cors({
  origin: ['https://2270c77d-1f9c-4c61-b95d-620a380c7155.app-preview.com', '*'], // add * for testing
  methods: ['GET', 'POST'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json({ limit: '500mb' }));
app.use(express.urlencoded({ limit: '500mb', extended: true }));

const upload = multer({ storage: multer.memoryStorage() });

app.post('/upload-to-ftp', upload.single('file'), async (req, res) => {
  try {
    const { patientID, ftp_host, ftp_port = 21, ftp_username, ftp_password } = req.body;
    const file = req.file;

    if (!file || !ftp_host || !ftp_username || !ftp_password) {
      return res.status(400).json({ success: false, error: "Missing required fields" });
    }

    const client = new ftp.Client();
    await client.access({
      host: ftp_host,
      port: parseInt(ftp_port),
      user: ftp_username,
      password: ftp_password,
      secure: false
    });

    const finalFileName = `${patientID}_${Date.now()}${path.extname(file.originalname)}`;
    const finalPath = `/htdocs/zip/${finalFileName}`;

    console.log(`Uploading ${finalFileName} (${(file.size / 1024 / 1024).toFixed(2)} MB)`);

    await client.uploadFrom(file.buffer, finalPath);

    client.close();

    console.log(`✅ Upload successful: ${finalFileName}`);

    res.json({ success: true, filename: finalFileName });

  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, error: error.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
