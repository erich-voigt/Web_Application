import express from "express";
import type { NextFunction, Request, Response } from "express";
import cors from "cors";
import { MAX_UPLOAD_BYTES } from "./config/storage.js";
import healthRoutes from "./routes/health.routes.js";
import authRoutes from "./routes/auth.routes.js";
import userRoutes from "./routes/user.routes.js";
import resourceRoutes from "./routes/resource.routes.js";

const app = express();
const port = Number(process.env.PORT ?? 3001);

// Other front ends (other origins) call this API too. Browsers only let their
// scripts read these response headers if they are listed here (needed to read
// the file name and size of a download).
app.use(
  cors({
    exposedHeaders: [
      "Content-Disposition",
      "Content-Length",
      "Content-Range",
      "Accept-Ranges",
    ],
  }),
);
app.use(express.json());

app.use("/api/health", healthRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/resources", resourceRoutes);

app.use("/api", (_request: Request, response: Response) => {
  response.status(404).json({ error: "Not found." });
});

// Catches malformed JSON bodies, oversized uploads and any unexpected errors.
app.use(
  (
    error: unknown,
    _request: Request,
    response: Response,
    _next: NextFunction,
  ) => {
    const status = (error as { status?: number })?.status ?? 500;
    if (status >= 500) console.error(error);
    const message =
      status >= 500
        ? "Something went wrong."
        : status === 413
          ? `The file is too large (maximum ${MAX_UPLOAD_BYTES / 1024 / 1024} MB).`
          : "Invalid request.";
    response.status(status).json({ error: message });
  },
);

app.listen(port, () => {
  console.log(`API server listening on http://localhost:${port}`);
});
