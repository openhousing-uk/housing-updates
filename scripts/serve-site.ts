// pnpm site:serve: serves _site/ at http://127.0.0.1:4173/ (run pnpm site:build first).
import { serveSite } from "./lib/serve.js";

const port = Number(process.argv[2] ?? 4173);
const { url } = await serveSite(port);
console.log(`Serving _site/ at ${url}`);
