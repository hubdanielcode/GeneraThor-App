import { scrypt, randomBytes } from "node:crypto";
import { promisify } from "node:util";

const scryptAsynchronous = promisify(scrypt) as (password: string, salt: Buffer, keyLength: number) => Promise<Buffer>;

// O sal fixo por processo é suficiente aqui porque este hash serve apenas para gastar CPU de forma comparável, não para proteger senhas reais armazenadas.
const dummyPasswordHashSalt = randomBytes(16);

/* - Hash fictício - */

const runDummyPasswordHash = async (password: string) => {
  // Sempre executamos este trabalho para que fluxos de autenticação gastem CPU semelhante, existindo ou não a conta.
  await scryptAsynchronous(password, dummyPasswordHashSalt, 64);
};

/* - Duração mínima - */

const withMinimumDuration = async <TaskResult>(minimumDurationInMilliseconds: number, task: () => Promise<TaskResult>): Promise<TaskResult> => {
  const startTimestamp = Date.now();
  const taskResult = await task();
  const elapsedDurationInMilliseconds = Date.now() - startTimestamp;

  // Aguardar o tempo restante reduz diferenças de resposta que poderiam indicar se um e-mail ou conta existe.

  if (elapsedDurationInMilliseconds < minimumDurationInMilliseconds) {
    await new Promise((resolvePromise) => setTimeout(resolvePromise, minimumDurationInMilliseconds - elapsedDurationInMilliseconds));
  }

  return taskResult;
};

export { runDummyPasswordHash, withMinimumDuration };
