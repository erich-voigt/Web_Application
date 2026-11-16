import express from "express";
import type { NextFunction, Request, Response } from "express";
import cors from "cors";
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

app.use("/api", (_request: Request, response: Response) => {
  response.status(404).json({ error: "Not found." });
});

// Catches malformed JSON bodies and any unexpected errors.
app.use(
  (
    error: unknown,
    _request: Request,
    response: Response,
    _next: NextFunction,
  ) => {
    const status = (error as { status?: number })?.status ?? 500;
    if (status >= 500) console.error(error);
    response
      .status(status)
      .json({
        error: status >= 500 ? "Something went wrong." : "Invalid request.",
      });
  },
);

app.listen(port, () => {
  console.log(`API server listening on http://localhost:${port}`);
});
