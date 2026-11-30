import type { IncomingMessage, ServerResponse } from 'node:http';
import { handleUploadThingRequest } from '../server/uploadHandler';

export const config = {
  api: {
    bodyParser: false,
  },
};

export default async function handler(
  req: IncomingMessage,
  res: ServerResponse
): Promise<void> {
  await handleUploadThingRequest(req, res);
}
