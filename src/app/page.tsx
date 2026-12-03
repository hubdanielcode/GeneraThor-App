import { Overview } from "@/features/generator";

type SearchParameters = Promise<{ error?: string; message?: string }>;

/* - Rota da visão geral - */

const HomePage = ({ searchParams }: { searchParams: SearchParameters }) => <Overview searchParameters={searchParams} />;

export default HomePage;
