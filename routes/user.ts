import express from "express";
import { prisma } from "../src/lib/prisma";
import { authenticateToken, AuthRequest } from "../src/middleware/auth";

const router = express.Router();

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

export default router;
