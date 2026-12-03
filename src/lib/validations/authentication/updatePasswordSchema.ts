import { z } from "zod";
import { passwordSchema } from "./passwordSchema";

const updatePasswordSchema = z
  .object({ password: passwordSchema, confirmPassword: z.string() })
  .refine((passwordUpdateFormData) => passwordUpdateFormData.password === passwordUpdateFormData.confirmPassword, {
    path: ["confirmPassword"],
    message: "As senhas não coincidem",
  });

export { updatePasswordSchema };
