const express = require("express");
const cors = require("cors");
require("dotenv").config();

const grantsRouter = require("./routes/grants");
const authRouter = require("./routes/auth");
const paymentsRouter = require("./routes/payments");
const leadsRouter = require("./routes/leads");
const placesRouter = require("./routes/places");
const featuresRouter = require("./routes/features");
const adminRouter = require("./routes/admin");
const db = require("./db");

const app = express();
app.use(cors());
app.use(express.json());

app.use("/grants", grantsRouter);
app.use("/auth", authRouter);
app.use("/payments", paymentsRouter);
app.use("/leads", leadsRouter);
app.use("/places", placesRouter);
app.use("/features", featuresRouter);
app.use("/admin", adminRouter);

app.get("/health", (req, res) => res.json({ ok: true }));

const PORT = process.env.PORT || 4000;

async function startServer() {
  try {
    await db.connect();
    app.listen(PORT, () => {
      console.log(`Backend listening on ${PORT}`);
    });
  } catch (err) {
    console.error("Database connection failed", err.message);
    if (String(process.env.ALLOW_DBLESS || "").toLowerCase() === "true") {
      console.warn("Starting server in DB-less mode (dev only)");
      app.listen(PORT, () => {
        console.log(`Backend listening on ${PORT} (DB-less mode)`);
      });
    } else {
      process.exit(1);
    }
  }
}

startServer();
