import { RequestHandler } from "express";
import fs from "fs";
import path from "path";

const DATA_DIR = path.join(__dirname, "../data");
const ADMIN_FILE = path.join(DATA_DIR, "admin.json");
const CONFIG_FILE = path.join(DATA_DIR, "config.json");

interface AdminUser {
  id: string;
  discordId: string;
  username: string;
  role: "owner" | "admin";
  addedAt: string;
}

interface Gift {
  id: string;
  name: string;
  description: string;
  category: string;
  quantity?: string;
}

interface Question {
  id: string;
  section: string;
  title: string;
  definition: string;
  doNotMeasure: string[];
  options: string[];
  placeholder?: string;
}

interface Config {
  gifts: Gift[];
  questions: Question[];
  admins: AdminUser[];
}

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function loadConfig(): Config {
  ensureDataDir();
  try {
    if (fs.existsSync(CONFIG_FILE)) {
      return JSON.parse(fs.readFileSync(CONFIG_FILE, "utf-8"));
    }
  } catch (error) {
    console.error("Error loading config:", error);
  }
  
  const defaultConfig: Config = {
    gifts: [
      {
        id: "gift-1",
        name: "Robux",
        description: "Monnaie virtuelle Roblox",
        category: "Jeux",
      },
      {
        id: "gift-2",
        name: "Nitro Discord",
        description: "Abonnement Discord premium",
        category: "Streaming",
      },
      {
        id: "gift-3",
        name: "Carte cadeau",
        description: "Carte cadeau multi-usage",
        category: "General",
      },
    ],
    questions: [],
    admins: [
      {
        id: "1464371903941578863",
        discordId: "1464371903941578863",
        username: "Owner",
        role: "owner",
        addedAt: new Date().toISOString(),
      },
    ],
  };
  
  saveConfig(defaultConfig);
  return defaultConfig;
}

function saveConfig(config: Config) {
  ensureDataDir();
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2));
}

function isAdmin(discordId: string): AdminUser | null {
  const config = loadConfig();
  return config.admins.find((a) => a.discordId === discordId) || null;
}

export const handleGetConfig: RequestHandler = (req, res) => {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!token) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  try {
    const discordId = Buffer.from(token, "base64").toString("utf-8");
    const admin = isAdmin(discordId);
    
    if (!admin) {
      return res.status(403).json({ error: "Not an admin" });
    }

    const config = loadConfig();
    res.json(config);
  } catch (error) {
    res.status(401).json({ error: "Invalid token" });
  }
};

export const handleUpdateGift: RequestHandler = (req, res) => {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!token) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  try {
    const discordId = Buffer.from(token, "base64").toString("utf-8");
    const admin = isAdmin(discordId);
    
    if (!admin) {
      return res.status(403).json({ error: "Not an admin" });
    }

    const { id, name, description, category } = req.body;
    const config = loadConfig();
    
    const giftIndex = config.gifts.findIndex((g) => g.id === id);
    if (giftIndex === -1) {
      return res.status(404).json({ error: "Gift not found" });
    }

    config.gifts[giftIndex] = {
      ...config.gifts[giftIndex],
      name,
      description,
      category,
    };
    
    saveConfig(config);
    res.json({ success: true, gift: config.gifts[giftIndex] });
  } catch (error) {
    res.status(500).json({ error: "Failed to update gift" });
  }
};

export const handleAddGift: RequestHandler = (req, res) => {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!token) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  try {
    const discordId = Buffer.from(token, "base64").toString("utf-8");
    const admin = isAdmin(discordId);
    
    if (!admin) {
      return res.status(403).json({ error: "Not an admin" });
    }

    const { name, description, category } = req.body;
    const config = loadConfig();
    
    const newGift: Gift = {
      id: `gift-${Date.now()}`,
      name,
      description,
      category,
    };
    
    config.gifts.push(newGift);
    saveConfig(config);
    res.json({ success: true, gift: newGift });
  } catch (error) {
    res.status(500).json({ error: "Failed to add gift" });
  }
};

export const handleDeleteGift: RequestHandler = (req, res) => {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!token) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  try {
    const discordId = Buffer.from(token, "base64").toString("utf-8");
    const admin = isAdmin(discordId);
    
    if (!admin) {
      return res.status(403).json({ error: "Not an admin" });
    }

    const { id } = req.body;
    const config = loadConfig();
    
    config.gifts = config.gifts.filter((g) => g.id !== id);
    saveConfig(config);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: "Failed to delete gift" });
  }
};

export const handleUpdateQuestion: RequestHandler = (req, res) => {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!token) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  try {
    const discordId = Buffer.from(token, "base64").toString("utf-8");
    const admin = isAdmin(discordId);
    
    if (!admin) {
      return res.status(403).json({ error: "Not an admin" });
    }

    const { id, title, definition, doNotMeasure, options } = req.body;
    const config = loadConfig();
    
    const qIndex = config.questions.findIndex((q) => q.id === id);
    if (qIndex === -1) {
      return res.status(404).json({ error: "Question not found" });
    }

    config.questions[qIndex] = {
      ...config.questions[qIndex],
      title,
      definition,
      doNotMeasure,
      options,
    };
    
    saveConfig(config);
    res.json({ success: true, question: config.questions[qIndex] });
  } catch (error) {
    res.status(500).json({ error: "Failed to update question" });
  }
};

export const handleAddAdmin: RequestHandler = (req, res) => {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!token) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  try {
    const discordId = Buffer.from(token, "base64").toString("utf-8");
    const admin = isAdmin(discordId);
    
    if (!admin || admin.role !== "owner") {
      return res.status(403).json({ error: "Only owner can add admins" });
    }

    const { discordId: newAdminId, username } = req.body;
    const config = loadConfig();
    
    if (config.admins.some((a) => a.discordId === newAdminId)) {
      return res.status(400).json({ error: "Admin already exists" });
    }

    const newAdmin: AdminUser = {
      id: newAdminId,
      discordId: newAdminId,
      username,
      role: "admin",
      addedAt: new Date().toISOString(),
    };
    
    config.admins.push(newAdmin);
    saveConfig(config);
    res.json({ success: true, admin: newAdmin });
  } catch (error) {
    res.status(500).json({ error: "Failed to add admin" });
  }
};
