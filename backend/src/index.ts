import fs from "fs";
import http from "http";
import path from "path";
import express from "express";
import cors from "cors";
import dotenv from "dotenv";

// ── Routes ────────────────────────────────────────────────────────────────────
import advisorRouter from "./routes/advisor";
import scanRouter from "./routes/scan";
import phoneScanRouter from "./routes/phone-scan";
import identityScanRouter from "./routes/identity-scan";
import riskRouter from "./routes/risk";
import profileRouter from "./routes/profile";
import notificationsRouter from "./routes/notifications";
import settingsRouter from "./routes/settings";
import searchRouter from "./routes/search";
import deletionsRouter from "./routes/deletions";
import cloneDetectRouter from "./routes/clone-detect";
import domainPredictRouter from "./routes/domain-predict";
import qrScanRouter from "./routes/qr-scan";
import didRouter from "./routes/did";

dotenv.config({ path: path.resolve(__dirname, "../.env") });

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOSTNAME = process.env.HOST || "localhost";
const FRONTEND_URL = process.env.FRONTEND_URL || `http://localhost:${PORT}`;

// ── Middleware ─────────────────────────────────────────────────────────────────
const allowedOrigins = [
  FRONTEND_URL,
  "http://localhost:3000",
  "http://localhost:3001",
  // Allow any Vercel deployment (production + previews)
  /^https:\/\/.*\.vercel\.app$/,
];

app.use(
  "/api",
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (e.g. curl, Postman, server-to-server, same-origin)
      if (!origin) return callback(null, true);
      const allowed = allowedOrigins.some((o) =>
        typeof o === "string" ? o === origin : o.test(origin)
      );
      if (allowed) return callback(null, true);
      callback(new Error(`CORS: origin ${origin} not allowed`));
    },
    credentials: true,
    methods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);
app.use("/api", express.json({ limit: "10mb" }));
app.use("/api", express.urlencoded({ extended: true }));

// ── Health check ───────────────────────────────────────────────────────────────
app.get("/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// ── API Routes ─────────────────────────────────────────────────────────────────
app.use("/api/advisor", advisorRouter);
app.use("/api/scan", scanRouter);
app.use("/api/phone-scan", phoneScanRouter);
app.use("/api/identity-scan", identityScanRouter);
app.use("/api/risk", riskRouter);
app.use("/api/profile", profileRouter);
app.use("/api/notifications", notificationsRouter);
app.use("/api/settings", settingsRouter);
app.use("/api/search", searchRouter);
app.use("/api/deletions", deletionsRouter);
app.use("/api/clone-detect", cloneDetectRouter);
app.use("/api/domain-predict", domainPredictRouter);
app.use("/api/qr-scan", qrScanRouter);
app.use("/api/did", didRouter);

// ── API 404 handler (keep before Next.js catch-all) ──────────────────────────
app.use("/api", (_req, res) => {
  res.status(404).json({ error: "Route not found" });
});

// ── Start unified server (Express API + Next.js frontend when available) ──────
function resolveNextModule(frontendDir: string): string | null {
  try {
    return require.resolve("next", { paths: [frontendDir] });
  } catch {
    return null;
  }
}

async function startServer(): Promise<void> {
  const frontendDir = path.resolve(__dirname, "../../frontend");
  const dev = process.env.NODE_ENV !== "production";
  const nextModulePath =
    process.env.SERVE_FRONTEND !== "false" && fs.existsSync(frontendDir)
      ? resolveNextModule(frontendDir)
      : null;
  const hasFrontendBuild =
    dev || fs.existsSync(path.join(frontendDir, ".next"));

  if (!nextModulePath || !hasFrontendBuild) {
    app.use((_req, res) => {
      res.status(404).json({ error: "Route not found" });
    });

    app.listen(PORT, () => {
      console.log(`✅ ScanRadar backend running on port ${PORT} (API-only mode)`);
      console.log(`   Health check: http://localhost:${PORT}/health`);
    });
    return;
  }

  const server = http.createServer(app);
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const createNextServer = require(nextModulePath) as (opts: {
    dev: boolean;
    dir: string;
    hostname: string;
    port: number;
    httpServer: http.Server;
  }) => {
    prepare: () => Promise<void>;
    getRequestHandler: () => (
      req: http.IncomingMessage,
      res: http.ServerResponse
    ) => Promise<void>;
  };

  const nextApp = createNextServer({
    dev,
    dir: frontendDir,
    hostname: HOSTNAME,
    port: PORT,
    httpServer: server,
  });

  await nextApp.prepare();
  const handle = nextApp.getRequestHandler();

  app.use((req, res) => {
    void handle(req, res);
  });

  server.listen(PORT, () => {
    console.log(
      `✅ ScanRadar frontend & backend running on http://localhost:${PORT}`
    );
    console.log(`   Health check: http://localhost:${PORT}/health`);
    console.log(`   API base:     http://localhost:${PORT}/api/*`);
  });
}

startServer().catch((err) => {
  console.error("❌ Failed to start ScanRadar server:", err);
  process.exit(1);
});

export default app;
