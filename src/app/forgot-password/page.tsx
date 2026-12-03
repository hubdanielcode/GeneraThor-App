import { ForgotPassword } from "@/features/authentication";

type SearchParameters = Promise<{ error?: string; message?: string }>;

/* - Rota de recuperação de senha - */

const ForgotPasswordPage = ({ searchParams }: { searchParams: SearchParameters }) => <ForgotPassword searchParameters={searchParams} />;

export default ForgotPasswordPage;
