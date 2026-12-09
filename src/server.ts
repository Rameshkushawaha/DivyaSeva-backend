import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import path from "path";
import fs from "fs";
import { config } from "./config";
import { pool } from "./db";
import { pgHint } from "./db/errors";
import { optionalAuth } from "./middleware/auth";
import { notFoundHandler, errorHandler } from "./middleware/error";

import authRoutes from "./modules/auth/auth.routes";
import homeRoutes from "./modules/home/home.routes";
import catalogRoutes from "./modules/catalog/catalog.routes";
import contentRoutes from "./modules/content/content.routes";
import templeRoutes from "./modules/temples/temple.routes";
import orderRoutes from "./modules/orders/order.routes";
import paymentRoutes from "./modules/payments/payment.routes";
import staffRoutes from "./modules/staff/staff.routes";
import orgRoutes from "./modules/orgadmin/org.routes";
import superRoutes from "./modules/superadmin/super.routes";

const app = express();

app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(cors());
app.use(express.json({ limit: "100kb" }));
if (config.env !== "test") {
  app.use(morgan(config.env === "production" ? "combined" : "dev"));
}

// Attached to every /api request: guest by default, req.auth when a
// valid Bearer token is provided.
app.use("/api", optionalAuth);

/* ----------------------------- API routes ------------------------------ */
app.get("/api/health", async (_req, res) => {
  res.json({
    status: "ok",
    service: "DivyaSeva API",
    time: new Date().toISOString()
  });
});

app.get("/api/health/db", async (_req, res) => {
  try {
    await pool.query("SELECT 1");

    res.json({
      status: "ok",
      database: "connected"
    });
  } catch (error) {
    console.error("[health] Database connection failed:", error);

    res.status(503).json({
      status: "error",
      database: "disconnected"
    });
  }
});

app.use("/api/auth", authRoutes);
app.use("/api", homeRoutes);        // /api/home, /api/search
app.use("/api", catalogRoutes);     // pujas, temples(public), offerings, campaigns, causes, packages, slots
app.use("/api", contentRoutes);     // gyan, rashifal, faqs, reviews, panchang, contact
app.use("/api", templeRoutes);      // temples module: public directory + org/superadmin temple management
app.use("/api/bookings", orderRoutes.bookingRouter);
app.use("/api/chadhava-requests", orderRoutes.chadhavaRouter);
app.use("/api/donations", orderRoutes.donationRouter);
app.use("/api/staff", staffRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/org", orgRoutes);
app.use("/api/superadmin", superRoutes);

/* --------------------- static assets + production SPA ------------------ */
const staticAssetsDir = path.resolve(__dirname, "../../frontend/public/assets");
if (fs.existsSync(staticAssetsDir)) {
  app.use("/assets", express.static(staticAssetsDir, { maxAge: "7d", immutable: false }));
}

// In production (npm run build in ../divyaseva-frontend) Express also
// serves the compiled Angular bundle — one process, one port.
const distDir = path.resolve(__dirname, "../../divyaseva-frontend/dist/divyaseva-frontend/browser");
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir, { maxAge: "1h" }));
  app.get(/^(?!\/api\/).*/, (_req, res) => {
    res.sendFile(path.join(distDir, "index.html"));
  });
}

/* ------------------------- error handling ------------------------------ */
app.use("/api", notFoundHandler);
app.use(errorHandler);

const server = app.listen(config.port, () => {
  console.log(`DivyaSeva API listening on http://localhost:${config.port} (${config.env})`);
});

// Startup check: warn loudly (with a fix) instead of serving blind 500s
// when the database is not set up yet. The server keeps running so no
// restart is needed once PostgreSQL becomes reachable.
(async () => {
  try {
    await pool.query("SELECT 1");
    console.log(`[db] connected to "${config.pg.database}" at ${config.pg.host}:${config.pg.port}`);
  } catch (error) {
    console.warn("\n[db] WARNING: cannot reach PostgreSQL — API routes will return 500 until the database is up.\n");
    console.warn(`[db] ${(error as Error).message}`);
    const hint = pgHint(error);
    if (hint) console.warn(`[db] fix: ${hint}\n`);
  }
})();

export { app, server };
