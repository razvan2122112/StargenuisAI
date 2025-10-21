import express from "express";
import session from "express-session";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic } from "./vite";
import { passport } from "./auth";

const app = express();

// Session with CSRF protection
app.use(session({
  secret: process.env.SESSION_SECRET || 'dev-secret-change-in-production',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    sameSite: 'strict',
    maxAge: 1000 * 60 * 60 * 24 * 7 // 7 days
  }
}));

app.use(passport.initialize());
app.use(passport.session());
app.use(express.json());

// Routes
const server = await registerRoutes(app);

// Vite (dev) or static files (production)
if (app.get("env") === "development") {
  await setupVite(app, server);
} else {
  serveStatic(app);
}

const port = parseInt(process.env.PORT || '5000', 10);
server.listen({ port, host: "0.0.0.0" }, () => {
  console.log(`🚀 Server running on port ${port}`);
});