
import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z
    .string()
    .min(1, "DATABASE_URL is required")
    .refine(
      (value) => {
        try {
          const url = new URL(value);

          return (
            url.protocol === "postgres:" ||
            url.protocol === "postgresql:"
          );
        } catch {
          return false;
        }
      },
      "DATABASE_URL must be a valid PostgreSQL connection URL"
    ),
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  const errors = parsedEnv.error.issues
    .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
    .join("\n");

  throw new Error(`Environment validation failed:\n${errors}`);
}

export const env = parsedEnv.data;
