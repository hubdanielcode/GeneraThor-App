/* - Validação de URL pública HTTPS - */

const isPublicHttpsUrl = (candidateUrl: string) => {
  try {
    const parsedUrl = new URL(candidateUrl);

    // Exige HTTPS na porta padrão (443) e rejeita credenciais na URL para reduzir superfície de SSRF e evitar vazamento de segredos.

    if (parsedUrl.protocol !== "https:" || parsedUrl.username || parsedUrl.password || (parsedUrl.port && parsedUrl.port !== "443")) {
      return false;
    }

    const hostname = parsedUrl.hostname.toLowerCase();
    // Bloqueia localhost, loopback (127.x), RFC1918 (10/172.16-31/192.168), link-local/metadata (169.254), CGNAT (100.64-127), 0.x, multicast (224+) e IPv6 literal ([...]).

    const blockedHostnamePattern =
      /^(localhost|127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.|0\.|2(2[4-9]|[3-5]\d)\.|\[)/;

    // Também exige domínio com ponto e recusa sufixos locais/internos que só existem em redes privadas.

    return (
      hostname.includes(".") &&
      !blockedHostnamePattern.test(hostname) &&
      !hostname.endsWith(".localhost") &&
      !hostname.endsWith(".local") &&
      !hostname.endsWith(".internal")
    );
  } catch {
    return false;
  }
};

export { isPublicHttpsUrl };
