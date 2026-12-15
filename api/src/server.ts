import app from "./app.ts";
import { connectToMongoDB } from "./config/db.ts";
import { ensureApplicationIndexes } from "./infrastructure/mongodb/indexes.ts";

const port = Number(process.env.PORT ?? 5000);

await connectToMongoDB();
await ensureApplicationIndexes();

app.listen(port, () => {
  console.log(`API listening on http://localhost:${port}`);
});
