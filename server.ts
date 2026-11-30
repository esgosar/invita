import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = 3000;

// Serve static files from /web and root
app.use(express.static(path.join(__dirname, 'web')));
app.use(express.static(path.join(__dirname)));

app.get('*', (req, res) => {
  const cleanPath = req.path === '/' ? '/index.html' : req.path;
  const filePath = path.join(__dirname, 'web', cleanPath);
  res.sendFile(filePath, (err) => {
    if (err) {
      res.sendFile(path.join(__dirname, 'web', 'index.html'));
    }
  });
});

app.listen(port, '0.0.0.0', () => {
  console.log(`INVITÁ server running at http://0.0.0.0:${port}`);
});
