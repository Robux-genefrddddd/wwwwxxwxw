import "dotenv/config";
import express from "express";
import cors from "cors";
import { handleDemo } from "./routes/demo";
import {
  handleRegister,
  handleLogin,
  handleMe,
  handleGetSubmission,
  handlePostSubmission
} from "./routes/auth";
import { handleDiscordLogin, handleDiscordCallback } from "./routes/discord-auth";
import {
  handleGetConfig,
  handleUpdateGift,
  handleAddGift,
  handleDeleteGift,
  handleUpdateQuestion,
  handleAddAdmin,
} from "./routes/admin";

export function createServer() {
  const app = express();

  // Middleware
  app.use(cors());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Example API routes
  app.get("/api/ping", (_req, res) => {
    const ping = process.env.PING_MESSAGE ?? "ping";
    res.json({ message: ping });
  });

  app.get("/api/demo", handleDemo);

  // Authentication & Giveaway Routes
  app.post("/api/auth/register", handleRegister);
  app.post("/api/auth/login", handleLogin);
  app.get("/api/auth/me", handleMe);
  app.get("/api/auth/submission", handleGetSubmission);
  app.post("/api/auth/submission", handlePostSubmission);

  // Discord OAuth Routes
  app.get("/api/auth/discord/login", handleDiscordLogin);
  app.get("/api/auth/discord/callback", handleDiscordCallback);

  // Admin Routes
  app.get("/api/admin/config", handleGetConfig);
  app.put("/api/admin/gift/:id", handleUpdateGift);
  app.post("/api/admin/gift", handleAddGift);
  app.delete("/api/admin/gift/:id", handleDeleteGift);
  app.put("/api/admin/question/:id", handleUpdateQuestion);
  app.post("/api/admin/admin", handleAddAdmin);

  return app;
}
