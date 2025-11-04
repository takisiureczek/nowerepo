// Force production mode if NODE_ENV not set (Replit deployment doesn't always pass it)
// MUST BE FIRST - before any imports that check NODE_ENV
if (!process.env.NODE_ENV) {
  process.env.NODE_ENV = 'production';
  console.log('⚠️  NODE_ENV was undefined - forcing to production');
}

import express, { type Request, Response, NextFunction } from "express";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import createMemoryStore from "memorystore";
import pg from "pg";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";

const app = express();

// Trust Replit's reverse proxy for secure cookies in autoscale deployment
app.set("trust proxy", 1);

// Session configuration
declare module 'express-session' {
  interface SessionData {
    isAdmin: boolean;
  }
}

const sessionSecret = process.env.SESSION_SECRET || 'dev-secret-' + Math.random().toString(36);
console.log('=== STARTUP INFO ===');
console.log('NODE_ENV:', process.env.NODE_ENV);
console.log('SESSION_SECRET:', process.env.SESSION_SECRET ? 'SET ✓' : 'MISSING - using generated');
console.log('DATABASE_URL:', process.env.DATABASE_URL ? 'SET ✓' : 'MISSING');
console.log('ADMIN_PASSWORD:', process.env.ADMIN_PASSWORD ? 'SET ✓' : 'MISSING');
console.log('PORT:', process.env.PORT);
console.log('==================');

// Session store: PostgreSQL if available, otherwise memory store
let sessionStore: session.Store | undefined;

if (process.env.DATABASE_URL) {
  console.log('Configuring PostgreSQL session store...');
  const PgSession = connectPgSimple(session);
  const pgPool = new pg.Pool({
    connectionString: process.env.DATABASE_URL,
  });

  pgPool.on('error', (err) => {
    console.error('PostgreSQL pool error:', err);
  });

  // Test connection asynchronously
  (async () => {
    try {
      const res = await pgPool.query('SELECT NOW()');
      console.log('✓ PostgreSQL session store connected:', res.rows[0]);
    } catch (err) {
      console.error('WARNING: PostgreSQL connection failed:', err);
    }
  })();

  sessionStore = new PgSession({
    pool: pgPool,
    tableName: 'session',
    createTableIfMissing: true,
  });

  sessionStore.on('error', (err) => {
    console.error('Session store error:', err);
  });
} else {
  console.log('DATABASE_URL not found - using memory session store (sessions will not persist)');
  const MemoryStore = createMemoryStore(session);
  sessionStore = new MemoryStore({
    checkPeriod: 86400000, // prune expired entries every 24h
  });
}

app.use(session({
  store: sessionStore,
  secret: sessionSecret,
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    maxAge: 60 * 60 * 1000, // 1 hour
    sameSite: 'lax', // Works for same-domain deployment (custom domain or Replit subdomain)
  },
}));

declare module 'http' {
  interface IncomingMessage {
    rawBody: unknown
  }
}
app.use(express.json({
  limit: '10mb',
  verify: (req, _res, buf) => {
    req.rawBody = buf;
  }
}));
app.use(express.urlencoded({ extended: false, limit: '10mb' }));

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "…";
      }

      log(logLine);
    }
  });

  next();
});

(async () => {
  const server = await registerRoutes(app);

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    res.status(status).json({ message });
    throw err;
  });

  // importantly only setup vite in development and after
  // setting up all the other routes so the catch-all route
  // doesn't interfere with the other routes
  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  // ALWAYS serve the app on the port specified in the environment variable PORT
  // Other ports are firewalled. Default to 5000 if not specified.
  // this serves both the API and the client.
  // It is the only port that is not firewalled.
  const port = parseInt(process.env.PORT || '5000', 10);
  server.listen({
    port,
    host: "0.0.0.0",
    reusePort: true,
  }, () => {
    log(`serving on port ${port}`);
  });
})();
