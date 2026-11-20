import express from "express";
import cors from "cors";
import { MAX_UPLOAD_BYTES } from "./config/storage.js";
import healthRoutes from "./routes/health.routes.js";
import authRoutes from "./routes/auth.routes.js";
import userRoutes from "./routes/user.routes.js";
import resourceRoutes from "./routes/resource.routes.js";
const app = express();
const port = Number(process.env.PORT ?? 3001);
app.use(cors());
app.use(express.json());
app.use("/api/health", healthRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/resources", resourceRoutes);
app.use("/api", (_request, response) => {
    response.status(404).json({ error: "Not found." });
});
// Catches malformed JSON bodies, oversized uploads and any unexpected errors.
app.use((error, _request, response, _next) => {
    const status = error?.status ?? 500;
    if (status >= 500)
        console.error(error);
    const message = status >= 500
        ? "Something went wrong."
        : status === 413
            ? `The file is too large (maximum ${MAX_UPLOAD_BYTES / 1024 / 1024} MB).`
            : "Invalid request.";
    response.status(status).json({ error: message });
});
app.listen(port, () => {
    console.log(`API server listening on http://localhost:${port}`);
});
