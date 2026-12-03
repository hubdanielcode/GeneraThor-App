// Os limites vêm de variáveis de ambiente para permitir ajuste por ambiente sem alterar código.
const readLimit = (environmentValue: string | undefined, fallbackLimit: number) => {
  const parsedLimit = Number(environmentValue);
  return Number.isInteger(parsedLimit) && parsedLimit > 0 ? parsedLimit : fallbackLimit;
};

const maximumProjectsPerAccount = readLimit(process.env.MAX_PROJECTS_PER_ACCOUNT, 6);
const maximumAiCallsPerAccountPerDay = readLimit(process.env.MAX_AI_CALLS_PER_ACCOUNT_PER_DAY, 200);
const maximumEmailsPerAccountPerDay = readLimit(process.env.MAX_EMAILS_PER_ACCOUNT_PER_DAY, 100);

export { maximumProjectsPerAccount, maximumAiCallsPerAccountPerDay, maximumEmailsPerAccountPerDay, readLimit };
