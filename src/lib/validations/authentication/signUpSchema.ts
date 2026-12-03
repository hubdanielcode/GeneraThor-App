import { z } from "zod";
import { emailSchema } from "./emailSchema";
import { passwordSchema } from "./passwordSchema";

const signUpSchema = z
  .object({ email: emailSchema, password: passwordSchema, confirmPassword: z.string() })
  .refine((signUpFormData) => signUpFormData.password === signUpFormData.confirmPassword, {
    path: ["confirmPassword"],
    message: "As senhas não coincidem",
  });

export { signUpSchema };
