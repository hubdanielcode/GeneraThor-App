import { AccountPassword } from "@/features/authentication";

type SearchParameters = Promise<{ error?: string; message?: string }>;

/* - Rota de senha da conta - */

const AccountPasswordPage = ({ searchParams }: { searchParams: SearchParameters }) => <AccountPassword searchParameters={searchParams} />;

export default AccountPasswordPage;
