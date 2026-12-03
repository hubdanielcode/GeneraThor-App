// Só permitimos caminhos internos absolutos para que links de confirmação não redirecionem o usuário para um site externo.

const safeRedirectPath = (redirectPath: string | null | undefined, fallbackRedirectPath = "/") => {
  if (!redirectPath || !redirectPath.startsWith("/") || redirectPath.startsWith("//") || redirectPath.includes("\\")) {
    return fallbackRedirectPath;
  }

  return redirectPath;
};

export { safeRedirectPath };
