import { z } from "zod";
import { emailSchema } from "./emailSchema";

const forgotPasswordSchema = z.object({ email: emailSchema });

export { forgotPasswordSchema };
