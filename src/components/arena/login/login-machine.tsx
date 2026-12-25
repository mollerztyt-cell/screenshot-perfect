import { AuthError } from "./login-error";

/**
 * A placa-mãe deste PC. Só o app do Windows consegue ler (quem lê é o
 * desktop/main.cjs, e daqui pra frente só circula um resumo dela, nunca
 * o número de série). No navegador não existe: volta null.
 */

type Desktop = { isDesktop?: boolean; machineId?: () => Promise<string> };
const desktop = () => (window as { vyronDesktop?: Desktop }).vyronDesktop;

export const inApp = () => desktop()?.isDesktop === true;

export async function machineId(): Promise<string | null> {
  if (!inApp()) return null;
  try {
    const id = await desktop()?.machineId?.();
    if (id && id.length >= 32) return id;
  } catch {
    /* cai no aviso de baixo */
  }
  // Sem a placa não dá pra saber de quem é o PC: melhor avisar que liberar.
  throw new AuthError(
    "placa",
    "Não consegui ler a placa-mãe deste PC. Feche o Vyron e abra de novo.",
  );
}

export async function digest(text: string): Promise<string> {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(bytes)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

/* Marca de em qual PC a conta foi aberta. */

const PC_KEY = "vyron.account.pc";
const markOf = async (machine: string) => (await digest(`vyron-pc|${machine}`)).slice(0, 24);

export async function markThisPc(machine: string | null): Promise<void> {
  if (!machine) return;
  try {
    window.localStorage.setItem(PC_KEY, await markOf(machine));
  } catch {
    /* sem storage: a conta também não fica salva */
  }
}

/** false quando os arquivos do Vyron foram copiados de outro PC. */
export async function isSamePc(): Promise<boolean> {
  try {
    const machine = await machineId();
    if (!machine) return true;
    const saved = window.localStorage.getItem(PC_KEY);
    if (!saved) await markThisPc(machine);
    return !saved || saved === (await markOf(machine));
  } catch {
    // Não deu pra ler agora: não derruba quem já estava dentro.
    return true;
  }
}
