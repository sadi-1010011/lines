import express from 'express';
import path from 'node:path';
import { handleUploadThingRequest } from './server/uploadHandler';

const app = express();
const port = Number(process.env.PORT || 3000);
const distDir = path.resolve(process.cwd(), 'dist');

app.post('/api/upload', (req, res) => {
  void handleUploadThingRequest(req, res);
});

app.use(express.static(distDir));

app.get('*', (_req, res) => {
  res.sendFile(path.join(distDir, 'index.html'));
});

app.listen(port, '0.0.0.0', () => {
  console.log(`Lines server listening on http://localhost:${port}`);
});
