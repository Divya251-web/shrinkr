const express = require("express");
const crypto = require("crypto");
const path = require("path");

const CHARS = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
const randomCode = () => Array.from({ length: 6 }, () => CHARS[crypto.randomInt(CHARS.length)]).join("");

// Only http and https links are allowed (blocks "javascript:" and similar).
function cleanUrl(text) {
  try {
    const url = new URL(String(text).trim());
    return ["http:", "https:"].includes(url.protocol) && url.href.length <= 2000 ? url.href : null;
  } catch {
    return null;
  }
}

// "links" is the MongoDB collection. The short code is stored as _id, so it is always unique.
function createApp(links) {
  const app = express();
  app.use(express.json({ limit: "10kb" }));
  app.use(express.static(path.join(__dirname, "public")));

  app.post("/api/links", async (req, res, next) => {
    const url = cleanUrl(req.body?.url);
    const custom = String(req.body?.code || "").trim();
    const owner = String(req.get("x-owner") || "");

    if (!url) return res.status(400).json({ error: "Enter a full link starting with http:// or https://" });
    if (custom && !/^[A-Za-z0-9_-]{3,30}$/.test(custom)) {
      return res.status(400).json({ error: "Custom code: 3 to 30 letters, numbers, - or _" });
    }
    if (custom.toLowerCase() === "api") return res.status(400).json({ error: "That code is reserved." });
    if (!owner) return res.status(400).json({ error: "Missing owner ID." });

    try {
      // A random code can clash (rarely), so try a few times.
      for (let attempt = 0; attempt < 5; attempt++) {
        const link = { _id: custom || randomCode(), url, owner, clicks: 0, createdAt: new Date() };
        try {
          await links.insertOne(link);
          return res.status(201).json({ code: link._id });
        } catch (error) {
          if (error.code !== 11000) throw error; // 11000 = duplicate _id
          if (custom) return res.status(409).json({ error: "That code is taken. Try another." });
        }
      }
      res.status(500).json({ error: "Could not create a code. Try again." });
    } catch (error) {
      next(error);
    }
  });

  // Lists only the links made by this browser.
  app.get("/api/links", async (req, res, next) => {
    try {
      const owner = String(req.get("x-owner") || "");
      const list = await links.find({ owner }).sort({ createdAt: -1 }).limit(100).toArray();
      res.json(list.map(l => ({ code: l._id, url: l.url, clicks: l.clicks })));
    } catch (error) {
      next(error);
    }
  });

  // The redirect. Counting and finding happen in one step, so no click is lost.
  app.get("/:code", async (req, res, next) => {
    try {
      const link = await links.findOneAndUpdate({ _id: req.params.code }, { $inc: { clicks: 1 } });
      if (!link) return res.status(404).send("Short link not found.");
      res.set("Cache-Control", "no-store");
      res.redirect(302, link.url); // 302 is not cached, so every visit is counted
    } catch (error) {
      next(error);
    }
  });

  app.use((error, req, res, next) => {
    console.error(error);
    res.status(500).json({ error: "Server error. Try again." });
  });

  return app;
}

module.exports = createApp;
