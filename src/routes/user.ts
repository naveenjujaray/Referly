import express from "express";
import bcrypt from "bcrypt";
import { prisma } from "../lib/prisma";
import { authenticateToken, AuthRequest } from "../middleware/auth";

const router = express.Router();

// Password validation helper
const validatePassword = (password: string): { valid: boolean; errors: string[] } => {
  const errors: string[] = [];
  
  if (password.length < 8) {
    errors.push("Minimum 8 characters");
  }
  if (!/[A-Z]/.test(password)) {
    errors.push("One uppercase letter");
  }
  if (!/[a-z]/.test(password)) {
    errors.push("One lowercase letter");
  }
  if (!/\d/.test(password)) {
    errors.push("One number");
  }
  if (!/[!@#$%^&*()_+={}\[\]|\\:;"'<>,.?/-]/.test(password)) {
    errors.push("One special character");
  }

  return {
    valid: errors.length === 0,
    errors
  };
};

// GET /api/user/me - Fetch current user details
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
        referralCode: true,
        profileImage: true,
        createdAt: true,
      },
    });

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    res.json({ user });
  } catch (error) {
    console.error("Fetch user error:", error);
    res.status(500).json({ error: "Failed to fetch user" });
  }
});

// PUT /api/user/profile - Update name and profile image
router.put("/profile", authenticateToken, async (req: AuthRequest, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { name, profileImage } = req.body;
    
    // Validation
    if (name && typeof name === 'string') {
      const trimmedName = name.trim();
      if (!trimmedName) {
        return res.status(400).json({ error: "Name cannot be empty" });
      }

      // Update with trimmed name
      const user = await prisma.user.update({
        where: { id: req.user.id },
        data: {
          name: trimmedName,
          ...(profileImage !== undefined && { profileImage })
        },
        select: {
          id: true,
          name: true,
          email: true,
          referralCode: true,
          profileImage: true,
        },
      });

      return res.json({ success: true, user });
    }

    res.status(400).json({ error: "Invalid name provided" });
  } catch (error) {
    console.error("Update profile error:", error);
    res.status(500).json({ error: "Failed to update profile" });
  }
});

// PUT /api/user/change-password - Update password
router.put("/change-password", authenticateToken, async (req: AuthRequest, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { currentPassword, newPassword, confirmPassword } = req.body;

    // Validation
    if (!currentPassword) {
      return res.status(400).json({ error: "Current password is required" });
    }

    if (!newPassword) {
      return res.status(400).json({ error: "New password is required" });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({ error: "Passwords do not match" });
    }

    // Validate new password strength
    const passwordValidation = validatePassword(newPassword);
    if (!passwordValidation.valid) {
      return res.status(400).json({ 
        error: "Password requirements not met",
        requirements: passwordValidation.errors
      });
    }

    // Fetch user and verify current password
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
    });

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    const isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!isCurrentPasswordValid) {
      return res.status(401).json({ error: "Incorrect current password" });
    }

    // Hash new password and update
    const passwordHash = await bcrypt.hash(newPassword, 10);
    
    await prisma.user.update({
      where: { id: req.user.id },
      data: { passwordHash },
    });

    res.json({ success: true, message: "Password updated successfully" });
  } catch (error) {
    console.error("Change password error:", error);
    res.status(500).json({ error: "Failed to change password" });
  }
});

// DELETE /api/user/delete-account - Delete user account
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
    await prisma.contact.deleteMany({
      where: {
        OR: [
          { ownerId: req.user.id },
          { createdBy: req.user.id }
        ]
      }
    });

    await prisma.activityLog.deleteMany({
      where: { userId: req.user.id }
    });

    // Delete user (cascading deletes will handle other relations)
    await prisma.user.delete({
      where: { id: req.user.id },
    });

    res.json({ success: true, message: "Your account has been deleted successfully." });
  } catch (error) {
    console.error("Delete account error:", error);
    res.status(500).json({ error: "Failed to delete account" });
  }
});

export default router;
