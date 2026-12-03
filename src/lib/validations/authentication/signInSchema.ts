import { z } from "zod";
import { emailSchema } from "./emailSchema";

// Não reforçamos força da senha no login porque contas existentes podem ter sido criadas com regras diferentes.

const signInSchema = z.object({ email: emailSchema, password: z.string().min(1).max(72) });

export { signInSchema };
