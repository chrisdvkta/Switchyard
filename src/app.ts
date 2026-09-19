import express, { type Express } from "express";
import { errorHandler } from "./middlewares/errorHandler";
import authRouter from "./routes/auth";
import commentRouter from "./routes/comment";
import projectRouter from "./routes/project";
import usersRouter from "./routes/user";
export const app: Express = express();

app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

app.use("/api/auth", authRouter);
app.use("/api/users", usersRouter);
app.use("/api/projects", projectRouter);
app.use("/api/tasks", commentRouter);
app.use((req, res) => {
  res.status(404).json({ error: "Not found" });
});

app.use(errorHandler);
