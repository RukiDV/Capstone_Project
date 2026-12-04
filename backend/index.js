import "dotenv/config";
import express from "express"

export const app = express();

app.get("/api/health", (req, res) => {
  res.status(200).json({status: "ok"});
})

const PORT = process.env.PORT ?? 3001;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`)
});