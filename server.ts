import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { PrismaClient } from "@prisma/client";
import { fileURLToPath } from "url";
import crypto from "crypto";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use(express.json());

// Lazy-initialize Prisma Client to prevent crashing on missing env variables or incorrect URLs
let prisma: PrismaClient | null = null;
let isDbConnectionDisabled = false;

function isValidDatabaseUrl(url: string | undefined): boolean {
  if (!url) return false;
  const val = url.trim();
  if (
    val === "" ||
    val.includes("placeholder") ||
    val.includes("HOST:") ||
    val.includes("USER:") ||
    val.includes("PASSWORD") ||
    val.includes("<") ||
    val.includes(">")
  ) {
    return false;
  }
  try {
    const parsed = new URL(val);
    if (!["postgresql:", "postgres:", "mysql:", "mongodb:", "sqlite:"].includes(parsed.protocol)) {
      return false;
    }
    if (parsed.port && isNaN(Number(parsed.port))) {
      return false;
    }
    return true;
  } catch (e) {
    return false;
  }
}

function getPrisma(): PrismaClient | null {
  if (isDbConnectionDisabled) {
    return null;
  }
  if (!process.env.DATABASE_URL || !isValidDatabaseUrl(process.env.DATABASE_URL)) {
    return null;
  }
  if (!prisma) {
    try {
      prisma = new PrismaClient({
        datasources: {
          db: {
            url: process.env.DATABASE_URL,
          },
        },
      });
    } catch (e) {
      console.warn("Could not instantiate PrismaClient:", e);
      isDbConnectionDisabled = true;
      return null;
    }
  }
  return prisma;
}

function handlePrismaError(error: any) {
  if (!error) return;
  const errMsg = String(error);
  if (
    error?.name === "PrismaClientInitializationError" ||
    error?.name === "PrismaClientKnownRequestError" ||
    error?.code === "P1012" ||
    errMsg.includes("PrismaClientInitializationError") ||
    errMsg.includes("invalid port number") ||
    errMsg.includes("Prisma")
  ) {
    console.warn("Disabling Prisma/relational DB mode due to connection string/initialization error. Falling back exclusively to local sandboxed memory.");
    isDbConnectionDisabled = true;
    prisma = null;
  }
}

// Memory fallbacks to keep the application fully functional in the live preview
let localContacts: any[] = [
  {
    id: "demo-contact-1",
    company: "Google",
    name: "Sundar Pichai",
    fullName: "Sundar Pichai",
    email: "sundar@google.com",
    phone: "+91 9999988888",
    linkedin: "https://linkedin.com/in/sundar-pichai",
    active: true,
    ownerId: "naveenjujarayjob@gmail.com",
    createdBy: "Naveen Jujaray",
    createdAt: new Date(Date.now() - 3600000).toISOString(),
    updatedAt: new Date(Date.now() - 3600000).toISOString(),
    thumbsUpCount: 15,
    thumbsDownCount: 0,
    votedUsers: { "naveenjujarayjob@gmail.com": "up" },
    linkedinVerified: true,
  },
  {
    id: "demo-contact-2",
    company: "Vercel",
    name: "Guillermo Rauch",
    fullName: "Guillermo Rauch",
    email: "rauchg@vercel.com",
    phone: "+91 8888877777",
    linkedin: "https://linkedin.com/in/rauchg",
    active: true,
    ownerId: "naveenjujarayjob@gmail.com",
    createdBy: "Naveen Jujaray",
    createdAt: new Date(Date.now() - 7200000).toISOString(),
    updatedAt: new Date(Date.now() - 7200000).toISOString(),
    thumbsUpCount: 9,
    thumbsDownCount: 1,
    votedUsers: { "another@domain.com": "down" },
    linkedinVerified: true,
  },
  {
    id: "demo-contact-3",
    company: "Supabase",
    name: "Paul Copplestone",
    fullName: "Paul Copplestone",
    email: "paul@supabase.io",
    phone: "+91 7777766666",
    linkedin: "https://linkedin.com/in/paulcopplestone",
    active: false,
    ownerId: "test-user@domain.com",
    createdBy: "Demo Recruiter",
    createdAt: new Date(Date.now() - 86400000).toISOString(),
    updatedAt: new Date(Date.now() - 43200000).toISOString(),
    thumbsUpCount: 4,
    thumbsDownCount: 0,
    votedUsers: {},
    linkedinVerified: false,
  }
];

let localActivityLogs: any[] = [
  {
    id: "demo-log-1",
    contactId: "demo-contact-1",
    contactName: "Sundar Pichai",
    company: "Google",
    action: "created",
    userId: "naveenjujarayjob@gmail.com",
    userName: "Naveen Jujaray",
    timestamp: new Date(Date.now() - 3600000).toISOString(),
  },
  {
    id: "demo-log-2",
    contactId: "demo-contact-2",
    contactName: "Guillermo Rauch",
    company: "Vercel",
    action: "created",
    userId: "naveenjujarayjob@gmail.com",
    userName: "Naveen Jujaray",
    timestamp: new Date(Date.now() - 7200000).toISOString(),
  }
];

// Helper to standardise timestamps for client responses
function parseDates(item: any): any {
  if (!item) return item;
  return {
    ...item,
    createdAt: item.createdAt ? new Date(item.createdAt).toISOString() : new Date().toISOString(),
    updatedAt: item.updatedAt ? new Date(item.updatedAt).toISOString() : new Date().toISOString(),
  };
}

// ---------------- API ROUTES ----------------

// GET /api/auth/google/url?origin=<client-origin>
app.get("/api/auth/google/url", (req, res) => {
  const origin = (req.query.origin as string) || "https://referlyhub.vercel.app";
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    return res.json({
      error: "credentials_missing",
      message: "Google OAuth credentials are not configured in environment variables (GOOGLE_CLIENT_ID or GOOGLE_CLIENT_SECRET)."
    });
  }

  // Construct Google Auth URL
  const redirectUri = `${origin}/api/auth/google/callback`;
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "openid email profile",
    prompt: "consent",
    access_type: "offline",
    state: encodeURIComponent(origin)
  });

  const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
  res.json({ url: authUrl });
});

// GET /api/auth/google/callback
app.get(["/api/auth/google/callback", "/api/auth/google/callback/"], async (req, res) => {
  const code = req.query.code as string;
  const state = req.query.state as string;

  if (!code) {
    return res.status(400).send("Authorization code is missing");
  }

  let origin = "https://referlyhub.vercel.app";
  if (state) {
    try {
      origin = decodeURIComponent(state);
    } catch (e) {
      console.warn("Could not decode state origin parameter:", e);
    }
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const redirectUri = `${origin}/api/auth/google/callback`;

  try {
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded"
      },
      body: new URLSearchParams({
        code,
        client_id: clientId || "",
        client_secret: clientSecret || "",
        redirect_uri: redirectUri,
        grant_type: "authorization_code"
      })
    });

    if (!tokenResponse.ok) {
      const errText = await tokenResponse.text();
      throw new Error(`Google token exchange failed: ${errText}`);
    }

    const tokens = await tokenResponse.json() as any;
    const accessToken = tokens.access_token;

    if (!accessToken) {
      throw new Error("No access_token returned from Google Auth exchange");
    }

    const profileResponse = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
      headers: {
        Authorization: `Bearer ${accessToken}`
      }
    });

    if (!profileResponse.ok) {
      const errText = await profileResponse.text();
      throw new Error(`Google userinfo fetching failed: ${errText}`);
    }

    const profile = await profileResponse.json() as any;

    const userPayload = {
      uid: profile.sub,
      email: profile.email || "",
      displayName: profile.name || "Authorized Member",
      photoURL: profile.picture || null,
      emailVerified: profile.email_verified || true
    };

    res.send(`
      <html>
        <head>
          <title>Authenticating with Google...</title>
          <style>
            body {
              font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
              display: flex;
              align-items: center;
              justify-content: center;
              height: 100vh;
              background-color: #0f172a;
              color: #f8fafc;
              margin: 0;
            }
            .container {
              text-align: center;
              padding: 2rem;
            }
            .spinner {
              border: 3px solid rgba(255, 255, 255, 0.1);
              width: 36px;
              height: 36px;
              border-radius: 50%;
              border-left-color: #3b82f6;
              animation: spin 1s linear infinite;
              margin: 0 auto 1rem auto;
            }
            @keyframes spin {
              0% { transform: rotate(0deg); }
              100% { transform: rotate(360deg); }
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="spinner"></div>
            <h3>Google Authentication Successful!</h3>
            <p>Syncing your session and returning to Referly Hub...</p>
          </div>
          <script>
            try {
              if (window.opener) {
                window.opener.postMessage({ 
                  type: 'OAUTH_AUTH_SUCCESS', 
                  user: ${JSON.stringify(userPayload)} 
                }, '*');
                window.close();
              } else {
                localStorage.setItem("referer_user_session", JSON.stringify(${JSON.stringify(userPayload)}));
                window.location.href = '/';
              }
            } catch (err) {
              console.error("Popup message delivery failed:", err);
              document.body.innerHTML = "<div class='container'><h3>Authentication Successful!</h3><p>Could not close window automatically. You may close this tab and refresh the main app page.</p></div>";
            }
          </script>
        </body>
      </html>
    `);
  } catch (error: any) {
    console.error("Google authentication callback exception:", error);
    res.status(500).send(`
      <html>
        <head>
          <title>Authentication Error</title>
          <style>
            body {
              font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
              display: flex;
              align-items: center;
              justify-content: center;
              height: 100vh;
              background-color: #0f172a;
              color: #f8fafc;
              margin: 0;
            }
            .container {
              max-width: 480px;
              text-align: center;
              padding: 2rem;
              border: 1px solid #ef4444;
              border-radius: 12px;
              background: #1e1b4b;
              box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1);
            }
            h3 { color: #ef4444; margin-top: 0; }
            button {
              background: #3b82f6;
              color: white;
              border: none;
              padding: 10px 20px;
              border-radius: 8px;
              font-size: 14px;
              cursor: pointer;
              margin-top: 1rem;
              font-weight: 500;
              transition: background 0.15s ease;
            }
            button:hover {
              background: #2563eb;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <h3>Authentication Failed</h3>
            <p>${error?.message || "An error occurred during Google sign-in. Please ensure GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are configured correctly."}</p>
            <button onclick="window.close()">Close Window</button>
          </div>
        </body>
      </html>
    `);
  }
});

// GET /api/contacts
app.get("/api/contacts", async (req, res) => {
  try {
    const dbClient = getPrisma();
    if (dbClient) {
      const dbContacts = await dbClient.contact.findMany({
        orderBy: { createdAt: "desc" }
      });
      res.json(dbContacts.map(parseDates));
    } else {
      res.json(localContacts.map(parseDates));
    }
  } catch (error) {
    handlePrismaError(error);
    console.error("Database connection failed, falling back to local storage:", error);
    res.json(localContacts.map(parseDates));
  }
});

// POST /api/contacts
app.post("/api/contacts", async (req, res) => {
  try {
    const data = req.body;
    const dbClient = getPrisma();
    
    // Auto-generate UUID standard if not present
    const id = data.id || crypto.randomUUID();
    const newContactData = {
      id,
      company: data.company || "",
      name: data.name || "",
      fullName: data.fullName || data.name || "",
      email: data.email || "",
      phone: data.phone || null,
      linkedin: data.linkedin || null,
      active: data.active !== undefined ? data.active : true,
      ownerId: data.ownerId || "",
      createdBy: data.createdBy || "Authorized Member",
      thumbsUpCount: data.thumbsUpCount || 0,
      thumbsDownCount: data.thumbsDownCount || 0,
      votedUsers: data.votedUsers || {},
      linkedinVerified: data.linkedinVerified || false,
    };

    if (dbClient) {
      const created = await dbClient.contact.create({
        data: {
          ...newContactData,
          createdAt: new Date(),
          updatedAt: new Date(),
        }
      });
      res.status(201).json(parseDates(created));
    } else {
      const created = {
        ...newContactData,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      localContacts.unshift(created);
      res.status(201).json(parseDates(created));
    }
  } catch (error) {
    handlePrismaError(error);
    console.error("Postgres/Prisma error saving contact, falling back to local:", error);
    const data = req.body;
    const created = {
      id: data.id || "local-" + Date.now(),
      company: data.company || "",
      name: data.name || "",
      fullName: data.fullName || data.name || "",
      email: data.email || "",
      phone: data.phone || null,
      linkedin: data.linkedin || null,
      active: data.active !== undefined ? data.active : true,
      ownerId: data.ownerId || "",
      createdBy: data.createdBy || "Authorized Member",
      thumbsUpCount: data.thumbsUpCount || 0,
      thumbsDownCount: data.thumbsDownCount || 0,
      votedUsers: data.votedUsers || {},
      linkedinVerified: data.linkedinVerified || false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    localContacts.unshift(created);
    res.status(201).json(parseDates(created));
  }
});

// PUT /api/contacts/:id
app.put("/api/contacts/:id", async (req, res) => {
  try {
    const id = req.params.id;
    const data = req.body;
    const dbClient = getPrisma();

    // Prevent overriding read-only key values
    const { id: _, createdAt, updatedAt, ...updateFields } = data;

    if (dbClient) {
      const updated = await dbClient.contact.update({
        where: { id },
        data: {
          ...updateFields,
          updatedAt: new Date(),
        }
      });
      res.json(parseDates(updated));
    } else {
      const idx = localContacts.findIndex(c => c.id === id);
      if (idx !== -1) {
        localContacts[idx] = {
          ...localContacts[idx],
          ...updateFields,
          votedUsers: updateFields.votedUsers || localContacts[idx].votedUsers,
          updatedAt: new Date().toISOString()
        };
        res.json(parseDates(localContacts[idx]));
      } else {
        res.status(404).json({ error: "Contact not found" });
      }
    }
  } catch (error) {
    handlePrismaError(error);
    console.error("Prisma update failed, fallback updating local array:", error);
    const id = req.params.id;
    const data = req.body;
    const idx = localContacts.findIndex(c => c.id === id);
    if (idx !== -1) {
      const { id: _, createdAt, updatedAt, ...updateFields } = data;
      localContacts[idx] = {
        ...localContacts[idx],
        ...updateFields,
        votedUsers: updateFields.votedUsers || localContacts[idx].votedUsers,
        updatedAt: new Date().toISOString()
      };
      res.json(parseDates(localContacts[idx]));
    } else {
      res.status(404).json({ error: "Contact not found" });
    }
  }
});

// DELETE /api/contacts/:id
app.delete("/api/contacts/:id", async (req, res) => {
  try {
    const id = req.params.id;
    const dbClient = getPrisma();
    if (dbClient) {
      await dbClient.contact.delete({
        where: { id }
      });
      res.json({ success: true, message: "Contact deleted successfully." });
    } else {
      localContacts = localContacts.filter(c => c.id !== id);
      res.json({ success: true, message: "Local contact deleted successfully." });
    }
  } catch (error) {
    handlePrismaError(error);
    console.error("Prisma delete failed, fallback local update:", error);
    const id = req.params.id;
    localContacts = localContacts.filter(c => c.id !== id);
    res.json({ success: true, message: "Contact deleted logically." });
  }
});

// POST /api/contacts/bulk-delete
app.post("/api/contacts/bulk-delete", async (req, res) => {
  try {
    const { ids } = req.body;
    const dbClient = getPrisma();
    if (!ids || !Array.isArray(ids)) {
      return res.status(400).json({ error: "Invalid IDs submitted for batch action." });
    }
    if (dbClient) {
      await dbClient.contact.deleteMany({
        where: {
          id: { in: ids }
        }
      });
      res.json({ success: true, message: `${ids.length} contacts deleted.` });
    } else {
      localContacts = localContacts.filter(c => !ids.includes(c.id));
      res.json({ success: true, message: `${ids.length} local contacts deleted.` });
    }
  } catch (error) {
    handlePrismaError(error);
    console.error("Prisma bulk delete failed, fallback local update:", error);
    const { ids } = req.body || {};
    if (ids && Array.isArray(ids)) {
      localContacts = localContacts.filter(c => !ids.includes(c.id));
    }
    res.json({ success: true, message: "Batch items cleared locally." });
  }
});

// GET /api/activity_logs
app.get("/api/activity_logs", async (req, res) => {
  try {
    const dbClient = getPrisma();
    if (dbClient) {
      const dbLogs = await dbClient.activityLog.findMany({
        orderBy: { timestamp: "desc" }
      });
      res.json(dbLogs.map(l => ({ ...l, timestamp: l.timestamp.toISOString() })));
    } else {
      res.json(localActivityLogs);
    }
  } catch (error) {
    handlePrismaError(error);
    console.error("Database connection failed for activity logs, fallback local store:", error);
    res.json(localActivityLogs);
  }
});

// POST /api/activity_logs
app.post("/api/activity_logs", async (req, res) => {
  try {
    const data = req.body;
    const dbClient = getPrisma();
    const newLogData = {
      id: crypto.randomUUID(),
      contactId: data.contactId || null,
      contactName: data.contactName || "",
      company: data.company || "",
      action: data.action || "",
      userId: data.userId || "",
      userName: data.userName || "System User",
    };

    if (dbClient) {
      const created = await dbClient.activityLog.create({
        data: {
          ...newLogData,
          timestamp: new Date(),
        }
      });
      res.status(201).json({ ...created, timestamp: created.timestamp.toISOString() });
    } else {
      const created = {
        ...newLogData,
        timestamp: new Date().toISOString(),
      };
      localActivityLogs.unshift(created);
      res.status(201).json(created);
    }
  } catch (error) {
    handlePrismaError(error);
    console.error("Database exception for activity log logging, fallback local store:", error);
    const data = req.body;
    const created = {
      id: "local-log-" + Date.now(),
      contactId: data.contactId || null,
      contactName: data.contactName || "",
      company: data.company || "",
      action: data.action || "",
      userId: data.userId || "",
      userName: data.userName || "System User",
      timestamp: new Date().toISOString(),
    };
    localActivityLogs.unshift(created);
    res.status(201).json(created);
  }
});

// ---------------- VITE MIDDLEWARE CONFIG ----------------

async function configureFrontend() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Express custom server running at http://0.0.0.0:${PORT} in ${process.env.NODE_ENV || "development"} mode`);
  });
}

configureFrontend();
