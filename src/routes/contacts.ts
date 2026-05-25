import express from "express";
import { prisma } from "../lib/prisma";
import { authenticateToken, AuthRequest } from "../middleware/auth";

const router = express.Router();

router.get("/", authenticateToken, async (req: AuthRequest, res) => {
  try {
    const contacts = await prisma.contact.findMany({
      orderBy: { createdAt: "desc" }
    });
    res.json(contacts);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch contacts" });
  }
});

router.post("/", authenticateToken, async (req: AuthRequest, res) => {
  try {
    const data = req.body;
    
    // Server-side validation
    if (!data.company || typeof data.company !== 'string' || data.company.trim() === '') {
      return res.status(400).json({ error: "Company is a required field" });
    }
    
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!data.email || !emailRegex.test(data.email)) {
      return res.status(400).json({ error: "A valid email address is required" });
    }

    const contact = await prisma.contact.create({
      data: {
        company: data.company,
        name: data.name,
        fullName: data.fullName || data.name,
        email: data.email,
        phone: data.phone,
        linkedin: data.linkedin,
        ownerId: req.user!.email,
        createdBy: req.user!.email,
      }
    });
    res.json(contact);
  } catch (error) {
    res.status(500).json({ error: "Failed to create contact" });
  }
});

router.put("/:id", authenticateToken, async (req: AuthRequest, res) => {
  try {
    const id = req.params.id;
    const data = req.body;
    const updateData: any = { ...data };
    delete updateData.createdAt;
    delete updateData.updatedAt;
    delete updateData.id;

    if (updateData.votedUsers !== undefined && typeof updateData.votedUsers === 'object') {
        updateData.votedUsers = JSON.stringify(updateData.votedUsers);
    }

    const contact = await prisma.contact.update({
      where: { id },
      data: updateData
    });
    res.json(contact);
  } catch (error) {
    res.status(500).json({ error: "Failed to update contact" });
  }
});

router.delete("/:id", authenticateToken, async (req: AuthRequest, res) => {
  try {
    await prisma.contact.delete({
      where: { id: req.params.id }
    });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: "Failed to delete contact" });
  }
});

export default router;
