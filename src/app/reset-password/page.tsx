import { ResetPassword } from "@/features/authentication";

type SearchParameters = Promise<{ error?: string; message?: string }>;

/* - Rota de redefinição de senha - */

const ResetPasswordPage = ({ searchParams }: { searchParams: SearchParameters }) => <ResetPassword searchParameters={searchParams} />;

export default ResetPasswordPage;
