import "dotenv/config";
import express from "express";
import { connectDatabases } from "./db";
import { errorHandler } from "./middleware/errorHandler";
import router from "./router";

const app = express();
app.use(express.json());
app.use("/api", router);
app.use(errorHandler);

await connectDatabases();

const port = process.env.PORT || 4000;
app.listen(port, () => console.log(`Server running on http://localhost:${port}`));
