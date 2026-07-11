import express, { type Express, type Request, type Response } from "express";

const app: Express = express();
const auth = require("./routes/auth");

app.get("/", (req: Request, res: Response) => {
  res.send("Hello World!");
});

app.use("/api/auth", auth);

app.listen(3000);
