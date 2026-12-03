import { z } from "zod";

const emailSchema = z.string().trim().toLowerCase().email("E-mail inválido").max(254);

export { emailSchema };
