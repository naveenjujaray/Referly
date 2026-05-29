import express from "express";
import { prisma } from "../lib/prisma";
import { authenticateToken, AuthRequest } from "../middleware/auth";

const router = express.Router();

router.get("/", authenticateToken, async (req: AuthRequest, res) => {
  try {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    
    // Delete logs older than 7 days
    await prisma.activityLog.deleteMany({
      where: {
        timestamp: {
          lt: sevenDaysAgo,
        },
      },
    });

    const logs = await prisma.activityLog.findMany({
      orderBy: { timestamp: "desc" }
    });
    res.json(logs);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch logs" });
  }
});

router.post("/", authenticateToken, async (req: AuthRequest, res) => {
  try {
    const data = req.body;
    const log = await prisma.activityLog.create({
      data: {
        contactId: data.contactId,
        contactName: data.contactName,
        company: data.company,
        action: data.action,
        userId: data.userId,
        userName: data.userName,
      }
    });
    res.json(log);
  } catch (error) {
    res.status(500).json({ error: "Failed to create log" });
  }
});

export default router;
