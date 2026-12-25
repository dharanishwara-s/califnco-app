import path from "path";
import dotenv from "dotenv";

/**
 * Loads environment variables for local CLI scripts from admin/.env.local
 * and admin/.env without overriding values already present in process.env.
 */
export function loadScriptEnv(): void {
  const root = path.resolve(__dirname, "..");
  dotenv.config({ path: path.join(root, ".env.local") });
  dotenv.config({ path: path.join(root, ".env") });
}
