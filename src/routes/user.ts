import express from "express";
import bcrypt from "bcryptjs";
import { prisma } from "../lib/prisma";
import { authenticateToken, AuthRequest } from "../middleware/auth";

const router = express.Router();

router.get("/admin-stats", authenticateToken, async (req: AuthRequest, res) => {
  try {
    if (!req.user || req.user.email !== "naveenjujarayjob@gmail.com") {
      return res.status(403).json({ error: "Access denied: Administrator privileges required" });
    }

    // 1. Total number of users
    const totalUsers = await prisma.user.count();

    // 2. New users in past 7 days (including date comparison)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    const recentUsers = await prisma.user.findMany({
      where: {
        createdAt: {
          gte: sevenDaysAgo,
        },
      },
      orderBy: {
        createdAt: "desc",
      },
      select: {
        id: true,
        name: true,
        email: true,
        referralCode: true,
        createdAt: true,
        lastLogin: true,
      },
    });

    // 3. Signup statistics for the past 7 days grouped by date
    const signupHistory: { date: string; count: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateString = d.toISOString().split("T")[0];
      signupHistory.push({ date: dateString, count: 0 });
    }

    // Now count signups per day
    const allUsersLast7Days = await prisma.user.findMany({
      where: {
        createdAt: {
          gte: sevenDaysAgo,
        },
      },
      select: {
        createdAt: true,
      },
    });

    allUsersLast7Days.forEach((u) => {
      const dateStr = u.createdAt.toISOString().split("T")[0];
      const found = signupHistory.find((item) => item.date === dateStr);
      if (found) {
        found.count += 1;
      }
    });

    res.json({
      totalUsers,
      recentUsers,
      signupHistory,
    });
  } catch (error) {
    console.error("Admin stats error:", error);
    res.status(500).json({ error: "Failed to fetch admin stats" });
  }
});

router.delete("/delete-account", authenticateToken, async (req: AuthRequest, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { password } = req.body;
    if (!password) {
      return res.status(400).json({ error: "Current password is required" });
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
    });

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ error: "Incorrect password" });
    }

    // Delete related records that don't have cascade delete
    // Contact ownerId or createdBy
    await prisma.contact.deleteMany({
      where: {
        OR: [
          { ownerId: req.user.id },
          { createdBy: req.user.id }
        ]
      }
    });

    // ActivityLog userId
    await prisma.activityLog.deleteMany({
      where: { userId: req.user.id }
    });

    // Note: Referral, Analytics, Earnings will be deleted automatically via cascade delete in Prisma
    await prisma.user.delete({
      where: { id: req.user.id },
    });

    res.json({ success: true, message: "Your account has been deleted successfully." });
  } catch (error) {
    console.error("Delete account error:", error);
    res.status(500).json({ error: "Failed to delete account" });
  }
});

router.put("/profile", authenticateToken, async (req: AuthRequest, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { name, profileImage } = req.body;
    
    // Only allow updating name and profile image for now
    const updateData: any = {};
    if (name) updateData.name = name;
    if (profileImage !== undefined) updateData.profileImage = profileImage;

    const user = await prisma.user.update({
      where: { id: req.user.id },
      data: updateData,
      select: {
        id: true,
        name: true,
        email: true,
        referralCode: true,
        profileImage: true,
      },
    });

    res.json({ success: true, user });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to update profile" });
  }
});

router.put("/password", authenticateToken, async (req: AuthRequest, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { currentPassword, newPassword } = req.body;
    
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: "Current and new passwords are required" });
    }

    // Password rules validation (duplicate protection on server)
    const hasMinLength = newPassword.length >= 8;
    const hasUpperCase = /[A-Z]/.test(newPassword);
    const hasLowerCase = /[a-z]/.test(newPassword);
    const hasNumber = /[0-9]/.test(newPassword);
    const hasSpecial = /[!@#$%^&*(),.?":{}|<>]/.test(newPassword);
    
    if (!hasMinLength || !hasUpperCase || !hasLowerCase || !hasNumber || !hasSpecial) {
      return res.status(400).json({ error: "New password does not meet complexity requirements" });
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
    });

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!isMatch) {
      return res.status(400).json({ error: "Incorrect current password" });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(newPassword, salt);

    await prisma.user.update({
      where: { id: req.user.id },
      data: { passwordHash },
    });

    res.json({ success: true, message: "Password updated successfully" });
  } catch (error) {
    console.error("Password update error:", error);
    res.status(500).json({ error: "Failed to update password" });
  }
});

export default router;
