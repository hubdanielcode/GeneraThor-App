import "server-only";
import { authenticationTypes, type DetectedFeature } from "@/lib/validations";
import { assertSafePublicHostname, assertSafePublicUrl, fetchPublicText } from "./verification";

/* - Limites seguros de inspeção - */

// Orçamento rígido por execução (máximo de 3 GETs passivos: /robots.txt, / e /sitemap.xml) para não gerar tráfego abusivo no projeto-alvo.
const maximumFeatureDetectionHtmlBytes = 262144;
const maximumFeatureDetectionSitemapBytes = 65536;
const maximumFeatureDetectionRobotsBytes = 16384;
const maximumDetectedFeaturesPerProject = 20;
const featureDetectionUserAgent = "GeneraThor-FeatureDetector/1.0";

type AuthenticationType = (typeof authenticationTypes)[number];

type FeaturePatternDefinition = {
  id: string;
  name: string;
  category: DetectedFeature["category"];
  pathPattern: RegExp;
  requiresAuthentication?: boolean;
};

/* - Padrões de rotas observáveis (alinhados aos projetos-alvo) - */

// Regras declarativas para transformar rotas públicas observadas em nomes legíveis sem acessar áreas administrativas.
const observableFeaturePatterns: FeaturePatternDefinition[] = [
  { id: "auth-login", name: "Login de conta", category: "authentication", pathPattern: /^\/(login|entrar|signin|sign-in|auth)(\/|$)/i, requiresAuthentication: true },
  { id: "auth-signup", name: "Cadastro de usuário", category: "authentication", pathPattern: /^\/(signup|sign-up|register|cadastro|criar-conta)(\/|$)/i, requiresAuthentication: true },
  {
    id: "auth-password-recovery",
    name: "Recuperação de senha",
    category: "authentication",
    pathPattern: /^\/(forgot-password|reset-password|recuperar-senha)(\/|$)/i,
    requiresAuthentication: true,
  },
  { id: "profile", name: "Perfil do usuário", category: "interaction", pathPattern: /^\/(profile|perfil|account|conta|me)(\/|$)/i },
  { id: "reviews", name: "Avaliações e comentários", category: "interaction", pathPattern: /^\/(reviews|avaliacoes|comentarios|comments|feedback)(\/|$)/i },
  {
    id: "checkout-events",
    name: "Ingressos, eventos e compras",
    category: "interaction",
    pathPattern: /^\/(shows|eventos|events|tickets|ingressos|checkout|orders|pedidos|cart|carrinho)(\/|$)/i,
  },
  { id: "badges-ranking", name: "Medalhas e ranking", category: "content", pathPattern: /^\/(medals|medalhas|badges|conquistas|ranking|leaderboard)(\/|$)/i },
  {
    id: "transactions-finance",
    name: "Transações financeiras",
    category: "interaction",
    pathPattern: /^\/(transactions|transacoes|lancamentos|finance|financas|expenses|despesas|incomes|receitas)(\/|$)/i,
  },
  { id: "categories-filters", name: "Categorias e filtros", category: "interaction", pathPattern: /^\/(categories|categorias|filters|filtros)(\/|$)/i },
  {
    id: "charts-reports",
    name: "Gráficos e relatórios",
    category: "content",
    pathPattern: /^\/(charts|graficos|reports|relatorios|analytics|dashboard|resumo)(\/|$)/i,
  },
  { id: "pets-adoption", name: "Perfis de pets e adoção", category: "interaction", pathPattern: /^\/(pets|adocao|adoption|matches|match|tutors|tutores)(\/|$)/i },
  { id: "anamnesis", name: "Cadastro e anamnese", category: "interaction", pathPattern: /^\/(anamnese|anamnesis)(\/|$)/i },
  { id: "quiz-play", name: "Quiz e perguntas", category: "interaction", pathPattern: /^\/(quiz|play|jogar|questions|perguntas)(\/|$)/i },
  {
    id: "ai-code-analysis",
    name: "Chat e análise por IA",
    category: "interaction",
    pathPattern: /^\/(chat|chats|analysis|analise|analises|history|historico)(\/|$)/i,
  },
  { id: "search", name: "Busca interna", category: "interaction", pathPattern: /^\/(search|busca|pesquisa|explore|explorar)(\/|$)/i },
];

/* - Filtro anti-admin e rotas restritas - */

const restrictedAdminSegmentPattern = /(^|\/)(admin|administracao|administrator|backoffice|cms|staff|moderator|mod|internal|private|debug)(\/|$)/i;
const staticAssetExtensionPattern = /\.(png|jpe?g|gif|webp|svg|ico|css|js|mjs|map|woff2?|ttf|eot|pdf|xml|json|txt|zip|mp4|mp3)$/i;

const normalizePathname = (rawPathname: string) => {
  const withoutHashOrQuery = rawPathname.split(/[?#]/)[0] ?? "/";
  const trimmedPathname = withoutHashOrQuery.trim();

  if (!trimmedPathname || !trimmedPathname.startsWith("/")) {
    return null;
  }

  // Remove barra final redundante (exceto na raiz) para evitar features duplicadas como "/pets" e "/pets/".
  const collapsedPathname = trimmedPathname.replace(/\/{2,}/g, "/");
  return collapsedPathname.length > 1 && collapsedPathname.endsWith("/") ? collapsedPathname.slice(0, -1) : collapsedPathname;
};

// Bloqueia rotas administrativas, rotas internas de API/Next.js, arquivos estáticos e prefixos específicos proibidos no robots.txt.
const isRestrictedOrAdminPath = (pathname: string, disallowedPrefixes: string[] = []) => {
  const lowerPathname = pathname.toLowerCase();

  if (
    restrictedAdminSegmentPattern.test(lowerPathname) ||
    lowerPathname.startsWith("/_next") ||
    lowerPathname.startsWith("/api/") ||
    lowerPathname === "/api" ||
    lowerPathname.startsWith("/.well-known") ||
    staticAssetExtensionPattern.test(lowerPathname)
  ) {
    return true;
  }

  return disallowedPrefixes.some((disallowedPrefix) => {
    const normalizedPrefix = normalizePathname(disallowedPrefix);
    // Ignora "Disallow: /" genérico porque o próprio dono verificou posse e autorizou a leitura do projeto.
    if (!normalizedPrefix || normalizedPrefix === "/") {
      return false;
    }
    return lowerPathname === normalizedPrefix.toLowerCase() || lowerPathname.startsWith(`${normalizedPrefix.toLowerCase()}/`);
  });
};

/* - Parsers de robots.txt, HTML e sitemap.xml - */

const parseRobotsTxt = (robotsContent: string, deployOrigin: string) => {
  const disallowedPrefixes: string[] = [];
  let sameOriginSitemapUrl: string | null = null;
  let isApplicableUserAgentSection = true;

  for (const rawLine of robotsContent.split(/\r?\n/)) {
    const cleanedLine = rawLine.split("#")[0]?.trim() ?? "";
    if (!cleanedLine) continue;

    const userAgentMatch = cleanedLine.match(/^User-agent:\s*(.+)$/i);
    if (userAgentMatch?.[1]) {
      const targetAgent = userAgentMatch[1].trim().toLowerCase();
      isApplicableUserAgentSection = targetAgent === "*" || targetAgent.includes("generathor");
      continue;
    }

    const disallowMatch = cleanedLine.match(/^Disallow:\s*(.+)$/i);
    if (isApplicableUserAgentSection && disallowMatch?.[1]) {
      const normalizedPrefix = normalizePathname(disallowMatch[1].trim());
      if (normalizedPrefix) {
        disallowedPrefixes.push(normalizedPrefix);
      }
      continue;
    }

    const sitemapMatch = cleanedLine.match(/^Sitemap:\s*(https:\/\/\S+)$/i);
    if (!sameOriginSitemapUrl && sitemapMatch?.[1]) {
      try {
        const candidateSitemapUrl = new URL(sitemapMatch[1].trim());
        // Só aceita sitemap declarado no mesmo origin do deploy para evitar redirecionamento para domínios externos.
        if (candidateSitemapUrl.origin === deployOrigin) {
          sameOriginSitemapUrl = candidateSitemapUrl.toString();
        }
      } catch {
        // Ignora URLs de sitemap malformadas.
      }
    }
  }

  return { disallowedPrefixes, sameOriginSitemapUrl };
};

const extractSameOriginPathsFromHtml = (htmlContent: string, deployOrigin: string) => {
  const discoveredPaths = new Set<string>();
  const hrefPattern = /<a\b[^>]*\bhref=["']([^"']+)["']/gi;

  for (const match of htmlContent.matchAll(hrefPattern)) {
    const rawHref = match[1]?.trim();
    if (!rawHref || rawHref.startsWith("#") || /^(mailto:|tel:|javascript:)/i.test(rawHref)) {
      continue;
    }

    try {
      const resolvedUrl = new URL(rawHref, deployOrigin);
      if (resolvedUrl.origin !== deployOrigin) continue;

      const normalizedPath = normalizePathname(resolvedUrl.pathname);
      if (normalizedPath) {
        discoveredPaths.add(normalizedPath);
      }
    } catch {
      // Ignora links malformados no HTML.
    }
  }

  return [...discoveredPaths];
};

const extractSameOriginPathsFromSitemap = (sitemapXml: string, deployOrigin: string) => {
  const discoveredPaths = new Set<string>();
  const locationPattern = /<loc>\s*([^<\s]+)\s*<\/loc>/gi;

  for (const match of sitemapXml.matchAll(locationPattern)) {
    const rawLocation = match[1]?.trim();
    if (!rawLocation) continue;

    try {
      const resolvedUrl = new URL(rawLocation);
      if (resolvedUrl.origin !== deployOrigin) continue;

      const normalizedPath = normalizePathname(resolvedUrl.pathname);
      if (normalizedPath) {
        discoveredPaths.add(normalizedPath);
      }
    } catch {
      // Ignora entradas inválidas do sitemap.
    }
  }

  return [...discoveredPaths];
};

const detectHtmlInteractionSignals = (htmlContent: string) => {
  const hasSearchInput = /<input\b[^>]*(type=["']search["']|name=["'](q|query|search|busca|filtro|filter)["'])/i.test(htmlContent);
  const hasInteractiveForm = /<form\b[^>]*>/i.test(htmlContent);

  return { hasSearchInput, hasInteractiveForm };
};

/* - Classificação e mesclagem de features - */

const buildSlugFromPathname = (pathname: string) => {
  const slugBody = pathname
    .toLowerCase()
    .replace(/^\/+/, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);

  return slugBody ? `route-${slugBody}` : "home-navigation";
};

const formatRouteLabelFromPathname = (pathname: string) => {
  const firstSegment = pathname.split("/").filter(Boolean)[0] ?? "";
  if (!firstSegment) return "Navegação na página inicial";

  const readableSegment = firstSegment.replace(/[-_]+/g, " ").trim();
  const capitalizedSegment = readableSegment.charAt(0).toUpperCase() + readableSegment.slice(1);
  return `Seção ${capitalizedSegment}`;
};

// Constrói a lista deduplicada de features a partir do tipo de autenticação e dos sinais públicos coletados (sem áreas de admin).
const classifyObservableFeatures = ({
  authenticationType,
  htmlPaths,
  sitemapPaths,
  htmlContent,
  disallowedPrefixes,
  detectedAt,
}: {
  authenticationType: AuthenticationType;
  htmlPaths: string[];
  sitemapPaths: string[];
  htmlContent: string;
  disallowedPrefixes: string[];
  detectedAt: string;
}): DetectedFeature[] => {
  const featuresById = new Map<string, DetectedFeature>();

  const registerFeature = (feature: DetectedFeature) => {
    if (featuresById.size >= maximumDetectedFeaturesPerProject || featuresById.has(feature.id)) {
      return;
    }
    featuresById.set(feature.id, feature);
  };

  // Features base guiadas pelo tipo de autenticação declarado no vínculo do projeto.
  if (authenticationType === "supabase" || authenticationType === "custom") {
    const authLabelSuffix = authenticationType === "supabase" ? "(Supabase Auth)" : "(Login próprio)";
    registerFeature({
      id: "auth-login",
      name: `Login de conta ${authLabelSuffix}`,
      category: "authentication",
      path: "/login",
      source: "auth_type",
      enabled: true,
      detectedAt,
    });
    registerFeature({
      id: "auth-signup",
      name: `Cadastro de usuário ${authLabelSuffix}`,
      category: "authentication",
      path: "/signup",
      source: "auth_type",
      enabled: true,
      detectedAt,
    });
  }

  const candidateRoutes: Array<{ path: string; source: DetectedFeature["source"] }> = [
    ...htmlPaths.map((path) => ({ path, source: "html_link" as const })),
    ...sitemapPaths.map((path) => ({ path, source: "sitemap" as const })),
  ];

  // Primeiro classifica rotas que correspondem a padrões conhecidos (evitando áreas administrativas e rotas bloqueadas).
  const unmatchedPublicRoutes: Array<{ path: string; source: DetectedFeature["source"] }> = [];

  for (const candidateRoute of candidateRoutes) {
    if (candidateRoute.path === "/" || isRestrictedOrAdminPath(candidateRoute.path, disallowedPrefixes)) {
      continue;
    }

    const matchedPattern = observableFeaturePatterns.find((pattern) => pattern.pathPattern.test(candidateRoute.path));

    if (matchedPattern) {
      // Projetos sem login ("none") não devem receber features de autenticação mesmo se houver algum link residual.
      if (matchedPattern.requiresAuthentication && authenticationType === "none") {
        continue;
      }

      const existingFeature = featuresById.get(matchedPattern.id);
      if (existingFeature) {
        // Quando a rota real da autenticação foi encontrada no HTML/sitemap, atualiza o caminho observado.
        if (existingFeature.source === "auth_type") {
          featuresById.set(matchedPattern.id, { ...existingFeature, path: candidateRoute.path, source: candidateRoute.source });
        }
        continue;
      }

      registerFeature({
        id: matchedPattern.id,
        name: matchedPattern.name,
        category: matchedPattern.category,
        path: candidateRoute.path,
        source: candidateRoute.source,
        enabled: true,
        detectedAt,
      });
    } else {
      unmatchedPublicRoutes.push(candidateRoute);
    }
  }

  // Sinais observáveis diretamente no HTML da página inicial (busca e formulários interativos).
  const { hasSearchInput, hasInteractiveForm } = detectHtmlInteractionSignals(htmlContent);

  if (hasSearchInput) {
    registerFeature({
      id: "search",
      name: "Busca e filtro na interface",
      category: "interaction",
      path: "/",
      source: "html_form",
      enabled: true,
      detectedAt,
    });
  }

  if (hasInteractiveForm && !featuresById.has("interactive-form")) {
    registerFeature({
      id: "interactive-form",
      name: "Interação via formulário",
      category: "interaction",
      path: "/",
      source: "html_form",
      enabled: true,
      detectedAt,
    });
  }

  // Adiciona rotas públicas restantes (nível superior ou secundário) até o teto configurado para cobrir projetos fora dos padrões conhecidos.
  for (const unmatchedRoute of unmatchedPublicRoutes) {
    const routeDepth = unmatchedRoute.path.split("/").filter(Boolean).length;
    if (routeDepth > 2) continue;

    registerFeature({
      id: buildSlugFromPathname(unmatchedRoute.path),
      name: formatRouteLabelFromPathname(unmatchedRoute.path),
      category: "navigation",
      path: unmatchedRoute.path,
      source: unmatchedRoute.source,
      enabled: true,
      detectedAt,
    });
  }

  // Garante pelo menos a navegação inicial quando o site respondeu, respeitando a regra de projetos com poucas features.
  if (featuresById.size === 0) {
    registerFeature({
      id: "home-navigation",
      name: "Navegação na página inicial",
      category: "navigation",
      path: "/",
      source: "html_link",
      enabled: true,
      detectedAt,
    });
  }

  return [...featuresById.values()];
};

// Preserva a decisão de revisão (habilitado/desmarcado) feita anteriormente pelo dono ao redetectar features.
const mergeWithPreviousFeatureSelections = (detectedFeatures: DetectedFeature[], previousFeatures: DetectedFeature[]) => {
  const previousEnabledById = new Map(previousFeatures.map((feature) => [feature.id, feature.enabled]));

  return detectedFeatures.map((feature) => ({
    ...feature,
    enabled: previousEnabledById.has(feature.id) ? Boolean(previousEnabledById.get(feature.id)) : feature.enabled,
  }));
};

/* - Execução segura da detecção - */

const detectFeaturesForProject = async ({
  deployUrl,
  authenticationType,
  previousFeatures = [],
}: {
  deployUrl: string;
  authenticationType: AuthenticationType;
  previousFeatures?: DetectedFeature[];
}): Promise<DetectedFeature[]> => {
  const parsedDeployUrl = new URL(deployUrl);

  // Valida URL pública e resolução DNS antes de iniciar qualquer requisição externa.
  assertSafePublicUrl(parsedDeployUrl);
  await assertSafePublicHostname(parsedDeployUrl.hostname);

  const deployOrigin = parsedDeployUrl.origin;
  const detectedAt = new Date().toISOString();

  let disallowedPrefixes: string[] = [];
  let sitemapUrl = new URL("/sitemap.xml", deployOrigin);
  let homepageHtml = "";
  let sitemapXml = "";
  let succeededRequests = 0;

  // 1/3: Lê /robots.txt (opcional) para respeitar Disallow específicos e descobrir Sitemap do mesmo origin.
  try {
    const robotsTxt = await fetchPublicText(new URL("/robots.txt", deployOrigin), {
      maximumBytes: maximumFeatureDetectionRobotsBytes,
      truncateOnLimit: true,
      acceptHeader: "text/plain,*/*;q=0.8",
      userAgent: featureDetectionUserAgent,
    });
    const parsedRobots = parseRobotsTxt(robotsTxt, deployOrigin);
    disallowedPrefixes = parsedRobots.disallowedPrefixes;
    if (parsedRobots.sameOriginSitemapUrl) {
      sitemapUrl = new URL(parsedRobots.sameOriginSitemapUrl);
    }
    succeededRequests += 1;
  } catch {
    // Ausência de robots.txt é comum e não impede a detecção.
  }

  // 2/3: Lê a homepage (/) para observar links internos e elementos interativos reais.
  try {
    homepageHtml = await fetchPublicText(new URL("/", deployOrigin), {
      maximumBytes: maximumFeatureDetectionHtmlBytes,
      truncateOnLimit: true,
      acceptHeader: "text/html,*/*;q=0.8",
      userAgent: featureDetectionUserAgent,
    });
    succeededRequests += 1;
  } catch {
    // Se a homepage falhar, ainda tentamos o sitemap antes de abortar.
  }

  // 3/3: Lê o sitemap (opcional) para descobrir rotas públicas sem precisar fazer crawling página por página.
  try {
    sitemapXml = await fetchPublicText(sitemapUrl, {
      maximumBytes: maximumFeatureDetectionSitemapBytes,
      truncateOnLimit: true,
      acceptHeader: "application/xml,text/xml,*/*;q=0.8",
      userAgent: featureDetectionUserAgent,
    });
    succeededRequests += 1;
  } catch {
    // Ausência de sitemap.xml é esperada em projetos mais simples.
  }

  if (succeededRequests === 0) {
    throw new Error("feature_detection_unreachable");
  }

  const htmlPaths = extractSameOriginPathsFromHtml(homepageHtml, deployOrigin);
  const sitemapPaths = extractSameOriginPathsFromSitemap(sitemapXml, deployOrigin);

  const detectedFeatures = classifyObservableFeatures({
    authenticationType,
    htmlPaths,
    sitemapPaths,
    htmlContent: homepageHtml,
    disallowedPrefixes,
    detectedAt,
  });

  return mergeWithPreviousFeatureSelections(detectedFeatures, previousFeatures);
};

export {
  detectFeaturesForProject,
  classifyObservableFeatures,
  mergeWithPreviousFeatureSelections,
  parseRobotsTxt,
  extractSameOriginPathsFromHtml,
  extractSameOriginPathsFromSitemap,
  isRestrictedOrAdminPath,
  maximumFeatureDetectionHtmlBytes,
  maximumFeatureDetectionSitemapBytes,
  maximumFeatureDetectionRobotsBytes,
  maximumDetectedFeaturesPerProject,
};
