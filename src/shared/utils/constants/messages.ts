// As mensagens são mapeadas por códigos fixos para nunca renderizar texto vindo da URL diretamente na interface.
const messages: Record<string, string> = {
  invalidData: "Confira os dados informados e tente novamente.",
  invalidCredentials: "E-mail ou senha incorretos.",
  signUpSent: "Se o cadastro for possível, enviamos um e-mail de confirmação para você.",
  resetSent: "Se o e-mail existir, enviamos um link para redefinir a senha.",
  confirmFailed: "Link inválido ou expirado. Solicite um novo.",
  passwordUpdated: "Senha atualizada com sucesso.",
  projectLimit: "Você atingiu o limite de projetos por conta.",
  projectExists: "Esse projeto já está vinculado.",
  projectAdded: "Projeto vinculado com sucesso.",
  projectRemoved: "Projeto removido com sucesso.",
  projectVerified: "Posse do projeto verificada com sucesso.",
  projectAlreadyVerified: "Esse projeto já está com a posse verificada.",
  verificationFailed: "Não foi possível verificar a posse. Confira se o arquivo ou a meta tag estão publicados no domínio correto e tente novamente.",
  verificationTokenMismatch: "O token publicado não corresponde ao token esperado para este projeto.",
  verificationRateLimit: "Aguarde um minuto antes de tentar verificar este projeto novamente.",
  projectNotVerified: "Verifique a posse do projeto antes de detectar ou revisar features.",
  featureDetectionRateLimit: "Aguarde dois minutos antes de executar uma nova detecção neste projeto.",
  featureDetectionFailed: "Não foi possível ler o projeto para detectar features. Confira se o deploy está acessível e tente novamente.",
  featuresDetected: "Features detectadas e salvas com sucesso.",
  featuresUpdated: "Seleção de features atualizada com sucesso.",
  generatorPaused: "Gerador pausado para os seus projetos.",
  generatorResumed: "Gerador retomado para os seus projetos.",
  generic: "Algo deu errado. Tente novamente.",
};

const getMessage = (messageCode: string | undefined) => (messageCode ? messages[messageCode] : undefined);

export { messages, getMessage };
