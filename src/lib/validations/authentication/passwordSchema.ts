import { z } from "zod";

// O Supabase usa bcrypt, que tem limite prático de 72 bytes; validar aqui evita truncamento inesperado da senha.

const passwordSchema = z
  .string()
  .min(10, "Mínimo de 10 caracteres")
  .max(72, "Máximo de 72 caracteres")
  .regex(/[a-z]/, "Inclua uma letra minúscula")
  .regex(/[A-Z]/, "Inclua uma letra maiúscula")
  .regex(/[0-9]/, "Inclua um número");

export { passwordSchema };
