import { SignUp } from "@/features/authentication";

type SearchParameters = Promise<{ error?: string; message?: string }>;

/* - Rota de cadastro - */

const SignUpPage = ({ searchParams }: { searchParams: SearchParameters }) => <SignUp searchParameters={searchParams} />;

export default SignUpPage;
