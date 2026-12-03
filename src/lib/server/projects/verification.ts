import "server-only";
import dns from "node:dns/promises";
import net from "node:net";

const verificationFilePath = "/.well-known/user-generator.txt";
const verificationMetaTagName = "generathor-verification";
// Limite enxuto para o arquivo de texto (espera-se apenas o token) e limite maior para ler o <head> da homepage.

const maximumVerificationResponseBytes = 4096;
const maximumVerificationHtmlBytes = 131072;
const verificationRequestTimeoutMilliseconds = 5000;

/* - Faixas de IP privadas (proteção contra SSRF) - */

const isPrivateIpv4Address = (ipAddress: string) => {
  const octets = ipAddress.split(".").map(Number);
  const [first, second] = octets;

  // Se o endereço estiver malformado, trata como privado por precaução (fail-closed).

  if (octets.length !== 4 || octets.some((octet) => Number.isNaN(octet) || octet < 0 || octet > 255)) {
    return true;
  }

  // Bloqueia redes privadas (RFC1918), loopback, link-local/metadata (169.254), CGNAT (100.64/10) e multicast/reservados (224+).

  return (
    first === 10 ||
    first === 127 ||
    first === 0 ||
    (first === 169 && second === 254) ||
    (first === 172 && second >= 16 && second <= 31) ||
    (first === 192 && second === 168) ||
    (first === 100 && second >= 64 && second <= 127) ||
    first >= 224
  );
};

// Expande qualquer notação IPv6 (abreviada com "::" ou com sufixo IPv4) para 8 grupos de 16 bits, evitando falhas de comparação por texto.

const expandIpv6Groups = (ipAddress: string): number[] | null => {
  const normalizedIpAddress = ipAddress.toLowerCase();
  const [leftSection, rightSection, extraSection] = normalizedIpAddress.split("::");

  if (extraSection !== undefined) {
    return null;
  }

  const parseSegment = (segment: string) => {
    if (!segment) return [];
    const parts = segment.split(":");
    const groups: number[] = [];

    for (const part of parts) {
      if (part.includes(".")) {
        // Converte o sufixo IPv4 (ex.: "::ffff:169.254.169.254") nos dois últimos grupos de 16 bits.

        const octets = part.split(".").map(Number);
        if (octets.length !== 4 || octets.some((octet) => Number.isNaN(octet) || octet < 0 || octet > 255)) {
          return null;
        }

        groups.push((octets[0] << 8) | octets[1], (octets[2] << 8) | octets[3]);
      } else {
        const parsedGroup = Number.parseInt(part, 16);

        if (Number.isNaN(parsedGroup) || parsedGroup < 0 || parsedGroup > 0xffff) {
          return null;
        }
        groups.push(parsedGroup);
      }
    }

    return groups;
  };

  const leftGroups = parseSegment(leftSection);
  const rightGroups = rightSection !== undefined ? parseSegment(rightSection) : [];

  if (!leftGroups || !rightGroups) {
    return null;
  }

  if (rightSection === undefined) {
    return leftGroups.length === 8 ? leftGroups : null;
  }

  const missingZeroCount = 8 - leftGroups.length - rightGroups.length;
  if (missingZeroCount < 0) {
    return null;
  }

  return [...leftGroups, ...Array<number>(missingZeroCount).fill(0), ...rightGroups];
};

// Reconstrói um IPv4 decimal a partir dos 32 bits finais de um endereço IPv6.

const ipv4FromIpv6TailGroups = (highGroup: number, lowGroup: number) =>
  `${(highGroup >> 8) & 0xff}.${highGroup & 0xff}.${(lowGroup >> 8) & 0xff}.${lowGroup & 0xff}`;

const isPrivateIpv6Address = (ipAddress: string) => {
  const groups = expandIpv6Groups(ipAddress);

  if (!groups) {
    return true;
  }

  const isAllZeroPrefix = groups.slice(0, 5).every((group) => group === 0);

  // Bloqueia :: (não especificado) e ::1 (loopback).

  if (isAllZeroPrefix && groups[5] === 0 && groups[6] === 0 && (groups[7] === 0 || groups[7] === 1)) {
    return true;
  }

  // Extrai IPv4 embutido em ::ffff:0:0/96 (IPv4-mapped) e ::/96 (IPv4-compatible) para impedir bypass de SSRF via IPv6.

  if (isAllZeroPrefix && (groups[5] === 0xffff || groups[5] === 0)) {
    return isPrivateIpv4Address(ipv4FromIpv6TailGroups(groups[6], groups[7]));
  }

  // Verifica IPv4 embutido no prefixo padrão NAT64 (64:ff9b::/96).

  if (groups[0] === 0x0064 && groups[1] === 0xff9b && groups[2] === 0 && groups[3] === 0 && groups[4] === 0 && groups[5] === 0) {
    return isPrivateIpv4Address(ipv4FromIpv6TailGroups(groups[6], groups[7]));
  }

  // Bloqueia ULA (fc00::/7), link-local (fe80::/10), multicast (ff00::/8) e descarte (100::/64).

  const isUniqueLocal = (groups[0] & 0xfe00) === 0xfc00;
  const isLinkLocal = (groups[0] & 0xffc0) === 0xfe80;
  const isMulticast = (groups[0] & 0xff00) === 0xff00;
  const isDiscardPrefix = groups[0] === 0x0100 && groups[1] === 0 && groups[2] === 0 && groups[3] === 0;

  return isUniqueLocal || isLinkLocal || isMulticast || isDiscardPrefix;
};

const isPrivateIpAddress = (ipAddress: string) => {
  const ipVersion = net.isIP(ipAddress);
  if (ipVersion === 4) return isPrivateIpv4Address(ipAddress);
  if (ipVersion === 6) return isPrivateIpv6Address(ipAddress);

  // Qualquer valor que não seja IPv4/IPv6 válido é rejeitado por segurança.
  return true;
};

/* - Validação de URL e resolução DNS - */

const assertSafePublicUrl = (targetUrl: URL) => {
  // Aceita apenas HTTPS na porta padrão (443) e sem credenciais embutidas na URL.

  if (targetUrl.protocol !== "https:" || targetUrl.username || targetUrl.password || (targetUrl.port && targetUrl.port !== "443")) {
    throw new Error("unsafe_url");
  }
};

const assertSafePublicHostname = async (hostname: string) => {
  const normalizedHostname = hostname.toLowerCase();
  const blockedHostnamePattern = /^(localhost|.*\.localhost|.*\.local|.*\.internal)$/;

  if (blockedHostnamePattern.test(normalizedHostname) || !normalizedHostname.includes(".")) {
    throw new Error("unsafe_host");
  }

  // Resolve todos os registros DNS (A e AAAA) e recusa o domínio se qualquer IP apontar para rede interna.

  const resolvedAddresses = await dns.lookup(normalizedHostname, { all: true, verbatim: true });

  if (resolvedAddresses.length === 0) {
    throw new Error("dns_lookup_failed");
  }

  if (resolvedAddresses.some((resolvedAddress) => isPrivateIpAddress(resolvedAddress.address))) {
    throw new Error("unsafe_host");
  }
};

/* - Leitura segura da resposta HTTP - */

const readResponseTextWithLimit = async (
  response: Response,
  maximumBytes: number,
  {
    stopAfterHtmlHead = false,
    truncateOnLimit = false,
  }: { stopAfterHtmlHead?: boolean; truncateOnLimit?: boolean } = {},
) => {
  if (!response.body) return "";

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let totalBytes = 0;
  let responseText = "";

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      totalBytes += value.byteLength;
      if (totalBytes > maximumBytes) {
        // Para leitura parcial (HTML/<head>), aproveita o trecho lido até o teto; para .well-known, falha explicitamente.

        if (stopAfterHtmlHead || truncateOnLimit) {
          break;
        }
        throw new Error("response_too_large");
      }

      responseText += decoder.decode(value, { stream: true });

      // Para páginas HTML, interrompe assim que </head> é lido para evitar baixar o corpo inteiro da página.

      if (stopAfterHtmlHead && /<\/head>/i.test(responseText)) {
        break;
      }
    }

    responseText += decoder.decode();
    return responseText;
  } finally {
    // Cancela o stream restante para liberar a conexão de rede imediatamente ao interromper a leitura.

    await reader.cancel().catch(() => undefined);
  }
};

const fetchPublicText = async (
  targetUrl: URL,
  {
    maximumBytes = maximumVerificationResponseBytes,
    stopAfterHtmlHead = false,
    truncateOnLimit = false,
    acceptHeader,
    userAgent = "GeneraThor-Verification/1.0",
  }: {
    maximumBytes?: number;
    stopAfterHtmlHead?: boolean;
    truncateOnLimit?: boolean;
    acceptHeader?: string;
    userAgent?: string;
  } = {},
) => {
  assertSafePublicUrl(targetUrl);
  await assertSafePublicHostname(targetUrl.hostname);

  // Bloqueia redirects (manual) e aplica timeout curto para evitar redirecionamentos para alvos internos e travamentos.

  const response = await fetch(targetUrl, {
    method: "GET",
    redirect: "manual",
    cache: "no-store",
    headers: {
      "User-Agent": userAgent,
      Accept: acceptHeader ?? (stopAfterHtmlHead ? "text/html,*/*;q=0.8" : "text/plain,*/*;q=0.8"),
    },
    signal: AbortSignal.timeout(verificationRequestTimeoutMilliseconds),
  });

  if (response.status < 200 || response.status >= 300) {
    throw new Error("verification_resource_not_found");
  }

  return readResponseTextWithLimit(response, maximumBytes, { stopAfterHtmlHead, truncateOnLimit });
};

/* - Extração e busca do token publicado - */

const getVerificationTokenFromMetaTag = (htmlContent: string) => {
  // Aceita os atributos name e content em qualquer ordem dentro da tag <meta>.

  const metaTagPatterns = [
    /<meta[^>]*name=["']generathor-verification["'][^>]*content=["']([^"']+)["'][^>]*>/i,
    /<meta[^>]*content=["']([^"']+)["'][^>]*name=["']generathor-verification["'][^>]*>/i,
  ];

  for (const metaTagPattern of metaTagPatterns) {
    const match = htmlContent.match(metaTagPattern);
    if (match?.[1]) {
      return match[1].trim();
    }
  }

  return null;
};

const fetchPublishedVerificationTokens = async (deployUrl: string, isMatchingToken?: (publishedToken: string) => boolean) => {
  const parsedDeployUrl = new URL(deployUrl);

  // Valida URL e DNS antes dos blocos try/catch para que domínios inseguros sempre falhem explicitamente.

  assertSafePublicUrl(parsedDeployUrl);
  await assertSafePublicHostname(parsedDeployUrl.hostname);

  const verificationFileUrl = new URL(verificationFilePath, parsedDeployUrl.origin);
  const homepageUrl = new URL("/", parsedDeployUrl.origin);
  const publishedTokens: string[] = [];

  try {
    const verificationFileText = await fetchPublicText(verificationFileUrl, {
      maximumBytes: maximumVerificationResponseBytes,
    });
    const trimmedVerificationToken = verificationFileText.trim();

    if (trimmedVerificationToken) {
      publishedTokens.push(trimmedVerificationToken);

      // Evita requisição extra na homepage quando o arquivo .well-known já confirma a posse.

      if (isMatchingToken?.(trimmedVerificationToken)) {
        return publishedTokens;
      }
    }
  } catch {
    // A ausência do arquivo não invalida a verificação se a meta tag estiver presente.
  }

  try {
    const homepageHtml = await fetchPublicText(homepageUrl, {
      maximumBytes: maximumVerificationHtmlBytes,
      stopAfterHtmlHead: true,
    });
    const metaTagToken = getVerificationTokenFromMetaTag(homepageHtml);
    if (metaTagToken) publishedTokens.push(metaTagToken);
  } catch {
    // A homepage pode falhar; o arquivo .well-known já foi tentado.
  }

  return publishedTokens;
};

export {
  fetchPublishedVerificationTokens,
  fetchPublicText,
  getVerificationTokenFromMetaTag,
  verificationFilePath,
  verificationMetaTagName,
  isPrivateIpAddress,
  assertSafePublicUrl,
  assertSafePublicHostname,
  readResponseTextWithLimit,
  maximumVerificationResponseBytes,
  maximumVerificationHtmlBytes,
  verificationRequestTimeoutMilliseconds,
};
