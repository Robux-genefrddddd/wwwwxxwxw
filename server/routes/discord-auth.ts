import { RequestHandler } from "express";
import crypto from "crypto";
import fs from "fs";
import path from "path";

const CLIENT_ID = process.env.DISCORD_CLIENT_ID || "1509582048275337217";
const CLIENT_SECRET = process.env.DISCORD_CLIENT_SECRET || "eomJzoiLAhB25cE1q0-J5_oX8Rmczra_";

function getRedirectUri(): string {
  if (process.env.DISCORD_REDIRECT_URI) {
    return process.env.DISCORD_REDIRECT_URI;
  }
  // Default for local development
  return "http://localhost:8080/api/auth/discord/callback";
}

const DATA_DIR = path.join(__dirname, "../data");
const USERS_FILE = path.join(DATA_DIR, "users.json");

interface User {
  username: string;
  discordId: string;
  discordUsername: string;
  createdAt: string;
}

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function loadUsers(): User[] {
  ensureDataDir();
  try {
    if (fs.existsSync(USERS_FILE)) {
      const data = fs.readFileSync(USERS_FILE, "utf-8");
      return JSON.parse(data);
    }
  } catch (error) {
    console.error("Error loading users:", error);
  }
  return [];
}

function saveUsers(users: User[]) {
  ensureDataDir();
  fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
}

function generateToken(discordId: string): string {
  return Buffer.from(discordId).toString("base64");
}

export const handleDiscordLogin: RequestHandler = (_req, res) => {
  const scope = "identify";
  const REDIRECT_URI = getRedirectUri();

  const authUrl = new URL("https://discord.com/oauth2/authorize");
  authUrl.searchParams.append("client_id", CLIENT_ID);
  authUrl.searchParams.append("redirect_uri", REDIRECT_URI);
  authUrl.searchParams.append("response_type", "code");
  authUrl.searchParams.append("scope", scope);

  res.json({ authUrl: authUrl.toString() });
};

export const handleDiscordCallback: RequestHandler = async (req, res) => {
  const { code, state } = req.query;

  if (!code || typeof code !== "string") {
    return res.status(400).json({ error: "Missing authorization code" });
  }

  const REDIRECT_URI = getRedirectUri();

  try {
    const tokenResponse = await fetch("https://discord.com/api/oauth2/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: CLIENT_ID,
        client_secret: CLIENT_SECRET,
        code: code,
        grant_type: "authorization_code",
        redirect_uri: REDIRECT_URI,
      }).toString(),
    });

    const tokenData = await tokenResponse.json() as any;

    if (!tokenData.access_token) {
      return res.status(400).json({ error: "Failed to get access token" });
    }

    const userResponse = await fetch("https://discord.com/api/users/@me", {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });

    const discordUser = await userResponse.json() as any;

    if (!discordUser.id) {
      return res.status(400).json({ error: "Failed to get Discord user" });
    }

    // Check if user exists, if not create them
    let users = loadUsers();
    let user = users.find((u: User) => u.discordId === discordUser.id);

    if (!user) {
      user = {
        username: discordUser.username,
        discordId: discordUser.id,
        discordUsername: discordUser.username,
        createdAt: new Date().toISOString(),
      };
      users.push(user);
      saveUsers(users);
    }

    const token = generateToken(user.discordId);

    // Redirect to frontend with token and temporary flag
    const frontendUrl = new URL("/", process.env.FRONTEND_URL || "http://localhost:8080");
    frontendUrl.searchParams.append("token", token);
    frontendUrl.searchParams.append("username", user.username);
    frontendUrl.searchParams.append("discord", "true");
    res.redirect(frontendUrl.toString());
  } catch (error) {
    console.error("Discord OAuth error:", error);
    res.status(500).json({ error: "OAuth failed" });
  }
};
