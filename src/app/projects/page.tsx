import { Projects } from "@/features/projects";

type SearchParameters = Promise<{ error?: string; message?: string; project?: string }>;

/* - Rota de projetos - */

const ProjectsPage = ({ searchParams }: { searchParams: SearchParameters }) => <Projects searchParameters={searchParams} />;

export default ProjectsPage;
