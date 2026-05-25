export default async (req: any, res: any) => {
  try {
    const { getApp } = await import("../dist/server.cjs");
    const app = await getApp();
    return app(req, res);
  } catch (error: any) {
    console.error("Vercel App Init Error:", error);
    res.status(500).json({ error: "Server Initialization Error", details: String(error), stack: error?.stack });
  }
};
