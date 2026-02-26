import "dotenv/config";
import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database("feedback.db");

// ---------- DATABASE ----------
db.exec(`
  CREATE TABLE IF NOT EXISTS feedback (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    courseId TEXT NOT NULL,
    ratingTeaching INTEGER NOT NULL,
    ratingClarity INTEGER NOT NULL,
    ratingEngagement INTEGER NOT NULL,
    comment TEXT NOT NULL,
    teachingQuality TEXT NOT NULL,
    sentiment TEXT NOT NULL,
    detectedIssues TEXT NOT NULL,
    biggestDifficulty TEXT NOT NULL,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

// Migration safety
try {
  db.prepare("SELECT biggestDifficulty FROM feedback LIMIT 1").get();
} catch {
  console.log("Adding biggestDifficulty column...");
  db.exec("ALTER TABLE feedback ADD COLUMN biggestDifficulty TEXT DEFAULT 'Other'");
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // allow frontend (5173) to call backend (3000)
  app.use((req, res, next) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
    next();
  });

  // ---------- API ----------
  app.post("/api/feedback", (req, res) => {
    console.log("Incoming feedback:", req.body);

    const {
      courseId,
      ratingTeaching,
      ratingClarity,
      ratingEngagement,
      comment,
      teachingQuality,
      sentiment,
      detectedIssues,
      biggestDifficulty
    } = req.body;

    try {
      const stmt = db.prepare(`
        INSERT INTO feedback (
          courseId, ratingTeaching, ratingClarity, ratingEngagement,
          comment, teachingQuality, sentiment, detectedIssues, biggestDifficulty
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      const result = stmt.run(
        courseId || "CSE101",
        ratingTeaching || 3,
        ratingClarity || 3,
        ratingEngagement || 3,
        comment || "",
        teachingQuality || "Good",
        sentiment || "Neutral",
        JSON.stringify(detectedIssues || []),
        biggestDifficulty || "Other"
      );

      res.json({ id: result.lastInsertRowid });

    } catch (error) {
      console.error("DB INSERT ERROR:", error);
      res.status(500).json({ error: "Failed to save feedback" });
    }
  });

  app.get("/api/feedback/:courseId", (req, res) => {
    const { courseId } = req.params;

    try {
      const rows = db.prepare(
        "SELECT * FROM feedback WHERE courseId = ? ORDER BY timestamp DESC"
      ).all(courseId);

      const feedback = rows.map((row: any) => ({
        ...row,
        detectedIssues: JSON.parse(row.detectedIssues || "[]")
      }));

      res.json(feedback);

    } catch (error) {
      console.error("FETCH ERROR:", error);
      res.status(500).json({ error: "Failed to fetch feedback" });
    }
  });

  // ---------- VITE ----------
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();