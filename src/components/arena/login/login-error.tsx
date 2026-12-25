export type AuthProblem = "login" | "existe" | "outro-pc" | "admin" | "placa" | "rede" | "outro";

/** Erro da entrada, já com o texto que a pessoa lê. */
export class AuthError extends Error {
  problem: AuthProblem;
  constructor(problem: AuthProblem, message: string) {
    super(message);
    this.problem = problem;
  }
}
