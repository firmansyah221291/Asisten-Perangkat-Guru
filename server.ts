import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { generateTeachingMaterial, generateKDSuggestions } from "./src/services/geminiService";

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Support JSON payloads up to 15MB to allow base64 file uploads
  app.use(express.json({ limit: "15mb" }));
  app.use(express.urlencoded({ limit: "15mb", extended: true }));

  // API Endpoints
  app.post("/api/generate-teaching-material", async (req, res) => {
    try {
      const { type, subject, grade, topic, learningObjective, apiKey, details } = req.body;
      
      // Prioritize client-supplied key, fallback to server-side process.env.GEMINI_API_KEY
      const keyToUse = apiKey || process.env.GEMINI_API_KEY || "";
      
      const result = await generateTeachingMaterial({
        type,
        subject,
        grade,
        topic,
        learningObjective,
        apiKey: keyToUse,
        details
      });
      
      res.json({ success: true, result });
    } catch (error: any) {
      console.error("API Error generating material:", error);
      res.status(500).json({ success: false, error: error.message || "Gagal menghasilkan materi." });
    }
  });

  app.post("/api/generate-kd-suggestions", async (req, res) => {
    try {
      const { subject, grade, topic, cp, apiKey } = req.body;
      const keyToUse = apiKey || process.env.GEMINI_API_KEY || "";
      
      const suggestions = await generateKDSuggestions({
        subject,
        grade,
        topic,
        cp,
        apiKey: keyToUse
      });
      
      res.json({ success: true, suggestions });
    } catch (error: any) {
      console.error("API Error generating KD suggestions:", error);
      res.status(500).json({ success: false, error: error.message || "Gagal mendapatkan saran KD." });
    }
  });

  // Health check
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", mode: process.env.NODE_ENV || "development" });
  });

  // Vite Integration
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
    console.log(`[Asisten Pengajar Kreatif Server] running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
