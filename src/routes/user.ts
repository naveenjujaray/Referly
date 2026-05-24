import express from "express";
import bcrypt from "bcrypt";
import { prisma } from "../lib/prisma";
import { authenticateToken, AuthRequest } from "../middleware/auth";

const router = express.Router();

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

    const { name, profileImage, currentPassword, newPassword } = req.body;
    
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
    });

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    const updateData: any = {};
    if (name) {
      const trimmedName = name.trim();
      if (!trimmedName) {
        return res.status(400).json({ error: "Name cannot be empty" });
      }
      updateData.name = trimmedName;
    }
    if (profileImage !== undefined) {
      updateData.profileImage = profileImage;
    }

    if (newPassword) {
      if (!currentPassword) {
        return res.status(400).json({ error: "Current password is required" });
      }

      const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
      if (!isMatch) {
         return res.status(401).json({ error: "Incorrect current password" });
      }

      const strongPasswordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+={}\[\]|\\:;"'<>,.?/-]).{8,}$/;
      if (!strongPasswordRegex.test(newPassword)) {
        return res.status(400).json({ error: "Password must be at least 8 characters and include uppercase, lowercase, number, and special character." });
      }

      updateData.passwordHash = await bcrypt.hash(newPassword, 10);
    }

    const updatedUser = await prisma.user.update({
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

    res.json({ success: true, user: updatedUser });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to update profile" });
  }
});

export default router;
