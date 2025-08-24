import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import { createServer } from "http";
import { Server } from "socket.io";

import formsRouter from "./routes/forms.js";
import eventsRouter from "./routes/events.js";
import metricsRouter from "./routes/metrics.js";

import dotenv from "dotenv";
dotenv.config();

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, { cors: { origin: "*" } });

app.use(cors());
app.use(express.json());
app.set("io", io);

// routes
app.use("/api/forms", formsRouter);
app.use("/api/events", eventsRouter);
app.use("/api/metrics", metricsRouter);

mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log("✅ MongoDB connected"))
  .catch(err => console.error("❌ Mongo error", err));

io.on("connection", socket => {
  console.log("Client connected");
});

const PORT = process.env.PORT || 4000;
httpServer.listen(PORT, () => console.log(`🚀 Server running on ${PORT}`));
