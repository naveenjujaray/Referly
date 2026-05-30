import express from "express";
import path from "path";
import cors from "cors";
import authRoutes from "./src/routes/auth";
import userRoutes from "./src/routes/user";
import contactsRoutes from "./src/routes/contacts";
import activityLogsRoutes from "./src/routes/activity_logs";

export async function createExpressApp() {
  const app = express();

  app.use(cors());
  app.use(express.json());

  // API Routes
  app.use("/api/auth", authRoutes);
  app.use("/api/user", userRoutes);
  app.use("/api/contacts", contactsRoutes);
  app.use("/api/activity_logs", activityLogsRoutes);

  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // Catch-all for unmatched api routes
  app.all("/api/*", (req, res) => {
    res.status(404).json({ error: `API endpoint not found: ${req.method} ${req.originalUrl}` });
  });

  // Serve static files ONLY if not on Vercel
  // Vercel handles static routing automatically
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else if (!process.env.VERCEL) {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  return app;
}

// Global variable to cache the app instance
let cachedApp: any = null;

export async function getApp() {
  if (!cachedApp) {
    cachedApp = await createExpressApp();
  }
  return cachedApp;
}

const PORT = 3000;
// Start standalone server if not on Vercel
if (process.env.NODE_ENV !== "production" || !process.env.VERCEL) {
  getApp().then(app => {
    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  });
}
