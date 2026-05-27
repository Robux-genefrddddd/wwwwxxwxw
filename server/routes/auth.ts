import { RequestHandler } from "express";
import fs from "fs";
import path from "path";
import crypto from "crypto";

const DATA_DIR = path.join(__dirname, "../data");
const USERS_FILE = path.join(DATA_DIR, "users.json");
const SUBMISSIONS_FILE = path.join(DATA_DIR, "submissions.json");

interface User {
  username: string;
  passwordHash: string;
}

interface Submission {
  username: string;
  answers: Record<string, string>;
  submittedAt: string;
  status: string; // "En attente", "Validé", "Rejeté"
}

// Helper to ensure data directory exists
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
    console.error("Error loading users, resetting:", error);
  }
  return [];
}

function saveUsers(users: User[]) {
  ensureDataDir();
  try {
    fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
  } catch (error) {
    console.error("Error saving users:", error);
  }
}

function loadSubmissions(): Submission[] {
  ensureDataDir();
  try {
    if (fs.existsSync(SUBMISSIONS_FILE)) {
      const data = fs.readFileSync(SUBMISSIONS_FILE, "utf-8");
      return JSON.parse(data);
    }
  } catch (error) {
    console.error("Error loading submissions:", error);
  }
  return [];
}

function saveSubmissions(submissions: Submission[]) {
  ensureDataDir();
  try {
    fs.writeFileSync(SUBMISSIONS_FILE, JSON.stringify(submissions, null, 2));
  } catch (error) {
    console.error("Error saving submissions:", error);
  }
}

function hashPassword(password: string): string {
  return crypto.createHash("sha256").update(password).digest("hex");
}

// Get user from token helper
function getUserByToken(token: string): User | null {
  try {
    const username = Buffer.from(token, "base64").toString("utf-8");
    const users = loadUsers();
    return users.find(u => u.username.toLowerCase() === username.toLowerCase()) || null;
  } catch (err) {
    return null;
  }
}

export const handleRegister: RequestHandler = (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      res.status(400).json({ success: false, message: "Nom d'utilisateur et mot de passe requis." });
      return;
    }

    const trimmedUsername = username.trim();
    if (trimmedUsername.length < 3) {
      res.status(400).json({ success: false, message: "Le nom d'utilisateur doit contenir au moins 3 caractères." });
      return;
    }

    if (password.length < 4) {
      res.status(400).json({ success: false, message: "Le mot de passe doit contenir au moins 4 caractères." });
      return;
    }

    const users = loadUsers();
    const existing = users.find(u => u.username.toLowerCase() === trimmedUsername.toLowerCase());
    if (existing) {
      res.status(400).json({ success: false, message: "Ce nom d'utilisateur est déjà pris." });
      return;
    }

    const newUser: User = {
      username: trimmedUsername,
      passwordHash: hashPassword(password)
    };

    users.push(newUser);
    saveUsers(users);

    const token = Buffer.from(trimmedUsername).toString("base64");
    res.json({
      success: true,
      message: "Inscription réussie !",
      token,
      user: { username: trimmedUsername }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Erreur serveur lors de l'inscription." });
  }
};

export const handleLogin: RequestHandler = (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      res.status(400).json({ success: false, message: "Nom d'utilisateur et mot de passe requis." });
      return;
    }

    const trimmedUsername = username.trim();
    const users = loadUsers();
    const user = users.find(u => u.username.toLowerCase() === trimmedUsername.toLowerCase());

    if (!user || user.passwordHash !== hashPassword(password)) {
      res.status(400).json({ success: false, message: "Nom d'utilisateur ou mot de passe incorrect." });
      return;
    }

    const token = Buffer.from(trimmedUsername).toString("base64");
    res.json({
      success: true,
      message: "Connexion réussie !",
      token,
      user: { username: user.username }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Erreur serveur lors de la connexion." });
  }
};

export const handleMe: RequestHandler = (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      res.status(401).json({ success: false, message: "Non autorisé." });
      return;
    }

    const token = authHeader.split(" ")[1];
    const user = getUserByToken(token);

    if (!user) {
      res.status(401).json({ success: false, message: "Session expirée ou invalide." });
      return;
    }

    res.json({
      success: true,
      user: { username: user.username }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Erreur serveur." });
  }
};

export const handleGetSubmission: RequestHandler = (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      res.status(401).json({ success: false, message: "Non autorisé." });
      return;
    }

    const token = authHeader.split(" ")[1];
    const user = getUserByToken(token);

    if (!user) {
      res.status(401).json({ success: false, message: "Session expirée ou invalide." });
      return;
    }

    const submissions = loadSubmissions();
    const submission = submissions.find(s => s.username.toLowerCase() === user.username.toLowerCase());

    res.json({
      success: true,
      submission: submission || null
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Erreur serveur." });
  }
};

export const handlePostSubmission: RequestHandler = (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      res.status(401).json({ success: false, message: "Non autorisé." });
      return;
    }

    const token = authHeader.split(" ")[1];
    const user = getUserByToken(token);

    if (!user) {
      res.status(401).json({ success: false, message: "Session expirée ou invalide." });
      return;
    }

    const { answers } = req.body;
    if (!answers || Object.keys(answers).length === 0) {
      res.status(400).json({ success: false, message: "Données de formulaire manquantes." });
      return;
    }

    const submissions = loadSubmissions();
    const existingIndex = submissions.findIndex(s => s.username.toLowerCase() === user.username.toLowerCase());

    const newSubmission: Submission = {
      username: user.username,
      answers,
      submittedAt: new Date().toISOString(),
      status: "En attente"
    };

    if (existingIndex > -1) {
      submissions[existingIndex] = newSubmission;
    } else {
      submissions.push(newSubmission);
    }

    saveSubmissions(submissions);

    res.json({
      success: true,
      message: "Demande enregistrée avec succès !",
      submission: newSubmission
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Erreur serveur lors de la soumission." });
  }
};
