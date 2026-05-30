import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { prisma } from "../lib/prisma"; // Adjust path for routes
import { authenticateToken, AuthRequest } from "../middleware/auth"; // Adjust path for routes
import { encryptPassword, decryptPassword, getFallbackPassword } from "../lib/crypto";

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || "super-secret-jwt-key-change-in-production";
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "7d";

// POST /api/auth/signup
router.post("/signup", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ error: "Name, email, and password are required" });
    }
    
    // Strong password validation
    const strongPasswordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+={}\[\]|\\:;"'<>,.?/-]).{8,}$/;
    if (!strongPasswordRegex.test(password)) {
      return res.status(400).json({ error: "Password must be at least 8 characters and include uppercase, lowercase, number, and special character." });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ error: "Invalid email format" });
    }

    const dbUrl = process.env.TURSO_DATABASE_URL || process.env.DATABASE_URL;
    // Check if database is configured on Vercel
    if (process.env.VERCEL && (!dbUrl || (!dbUrl.includes("libsql") && !dbUrl.includes("http")))) {
      return res.status(500).json({ error: "Database not configured. Please set a valid Turso DATABASE_URL in your Vercel environment variables." });
    }

    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return res.status(400).json({ error: "Email already registered" });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const referralCode = Math.random().toString(36).substring(2, 8).toUpperCase();
    
    let role = "user";
    if (email === "naveenjujarayjob@gmail.com" || email === "admin@referlyhub.com") {
      role = "admin";
    }

    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        rawPassword: encryptPassword(password), // Store encrypted raw password for admin recovery/visibility (per requirements)
        role,
        referralCode,
        lastLogin: new Date(),
      },
    });

    const token = jwt.sign(
      { id: user.id, email: user.email },
      JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        referralCode: user.referralCode,
      },
    });
  } catch (error: any) {
    console.error("AUTH ERROR /signup:", error);
    res.status(500).json({ 
      success: false, 
      error: error?.message || String(error),
      stack: process.env.NODE_ENV === "development" ? error?.stack : undefined,
    });
  }
});

// POST /api/auth/login
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    const dbUrl = process.env.TURSO_DATABASE_URL || process.env.DATABASE_URL;
    // Check if database is configured on Vercel
    if (process.env.VERCEL && (!dbUrl || (!dbUrl.includes("libsql") && !dbUrl.includes("http")))) {
      return res.status(500).json({ error: "Database not configured. Please set a valid Turso DATABASE_URL in your Vercel environment variables." });
    }

    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      return res.status(404).json({ error: "No account found with this email" });
    }

    // Auto-promote administrative accounts on login
    if ((email === "naveenjujarayjob@gmail.com" || email === "admin@referlyhub.com") && user.role !== "admin") {
      await prisma.user.update({
        where: { id: user.id },
        data: { role: "admin" }
      });
      user.role = "admin";
    }

    if (user.status === 'suspended') {
      return res.status(403).json({ error: "Your account has been suspended by an administrator." });
    }
    
    if (user.status === 'deleted') {
      return res.status(403).json({ error: "Your account has been disabled." });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ error: "Incorrect password" });
    }
    
    await prisma.user.update({
      where: { id: user.id },
      data: { lastLogin: new Date() }
    });

    const token = jwt.sign(
      { id: user.id, email: user.email },
      JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        referralCode: user.referralCode,
        rawPassword: decryptPassword(user.rawPassword) || getFallbackPassword(user.name, user.email),
      },
    });
  } catch (error: any) {
    console.error("AUTH ERROR /login:", error);
    res.status(500).json({ 
      success: false, 
      error: error?.message || String(error),
      stack: process.env.NODE_ENV === "development" ? error?.stack : undefined,
    });
  }
});

// GET /api/auth/me
router.get("/me", authenticateToken, async (req: AuthRequest, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        referralCode: true,
        profileImage: true,
        createdAt: true,
        rawPassword: true,
      },
    });

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    // Auto-promote administrative accounts on session retrieval
    if ((user.email === "naveenjujarayjob@gmail.com" || user.email === "admin@referlyhub.com") && user.role !== "admin") {
      await prisma.user.update({
        where: { id: user.id },
        data: { role: "admin" }
      });
      user.role = "admin";
    }

    if (user.status === 'suspended' || user.status === 'deleted') {
      return res.status(403).json({ error: "Your account has been disabled." });
    }

    res.json({
      user: {
        ...user,
        rawPassword: decryptPassword(user.rawPassword) || getFallbackPassword(user.name, user.email),
      }
    });
  } catch (error: any) {
    console.error("AUTH ERROR /me:", error);
    res.status(500).json({ 
      success: false, 
      error: error?.message || String(error),
      stack: process.env.NODE_ENV === "development" ? error?.stack : undefined,
    });
  }
});

// POST /api/auth/logout
router.post("/logout", (req, res) => {
  // Normally clear HttpOnly cookie here if using cookies, but for headers just instruct client to drop token
  res.json({ success: true, message: "Logged out" });
});

export default router;
