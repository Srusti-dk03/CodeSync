import type { NextApiRequest, NextApiResponse } from "next";
import { createApp } from "@/server/app";

// Initialize the Express app once at module scope for serverless warm execution reuse
const app = createApp();

export const config = {
  api: {
    bodyParser: false, // Let Express handle body parsing (JSON, urlencoded, etc.)
    externalResolver: true, // Express handles the response asynchronously
  },
};

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  return app(req, res);
}
