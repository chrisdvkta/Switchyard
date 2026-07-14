import express, { type Express } from "express";
import { errorHandler } from "./middlewares/errorHandler";
import authRouter from "./routes/auth";
export const app: Express = express();

app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

app.use("/api/auth", authRouter);

app.use((req, res) => {
  res.status(404).json({ error: "Not found" });
});

app.use(errorHandler);
