// Os rótulos legíveis evitam expor valores internos do banco na interface e mantêm o texto consistente.

const authenticationLabels: Record<string, string> = {
  supabase: "Supabase Auth",
  custom: "Login próprio",
  none: "Sem login",
};

const featureCategoryLabels: Record<string, string> = {
  authentication: "Autenticação",
  navigation: "Navegação",
  interaction: "Interação",
  content: "Conteúdo",
};

const featureSourceLabels: Record<string, string> = {
  auth_type: "Tipo de auth",
  html_link: "Link público",
  html_form: "Formulário",
  sitemap: "Sitemap",
};

export { authenticationLabels, featureCategoryLabels, featureSourceLabels };
