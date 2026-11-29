import express from 'express';
import morgan from 'morgan';
import authRouter from './routes/auth.routes.js';
import cookieParser from 'cookie-parser';
import leadRouter from './routes/lead.routes.js';

const app = express();

const defaultOrigins = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "https://crm-9ong-theta.vercel.app"
];

const envOrigins = (process.env.CORS_ORIGINS || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const allowedOrigins = new Set([...defaultOrigins, ...envOrigins]);

function isOriginAllowed(origin) {
  if (!origin) return false;
  if (allowedOrigins.has(origin)) return true;
  // Allow this project's Vercel production and preview URLs.
  return /^https:\/\/crm-9ong(?:-[a-z0-9-]+)?\.vercel\.app$/i.test(origin);
}

app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && isOriginAllowed(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Credentials", "true");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  }

  if (req.method === "OPTIONS") {
    if (!origin || !isOriginAllowed(origin)) {
      return res.status(403).send("Origin not allowed");
    }
    return res.sendStatus(204);
  }
  next();
});

app.use(express.json());
app.use(morgan("dev"));
app.use(cookieParser());

app.get("/health", (_req, res) => {
  res.status(200).json({ status: "ok" });
});

app.use("/api/auth", authRouter);
app.use("/api/leads", leadRouter);

export default app;
