import { Pause } from "@/features/generator";

type SearchParameters = Promise<{ error?: string; message?: string }>;

/* - Rota de pausa - */

const PausePage = ({ searchParams }: { searchParams: SearchParameters }) => <Pause searchParameters={searchParams} />;

export default PausePage;
