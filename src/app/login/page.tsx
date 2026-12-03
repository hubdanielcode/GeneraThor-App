import { Login } from "@/features/authentication";

type SearchParameters = Promise<{ error?: string; message?: string }>;

/* - Rota de login - */

const LoginPage = ({ searchParams }: { searchParams: SearchParameters }) => <Login searchParameters={searchParams} />;

export default LoginPage;
