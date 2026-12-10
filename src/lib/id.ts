const ALPHABET = "abcdefghijklmnopqrstuvwxyz0123456789";

/** Gera um id curto, seguro para URL. Nunca é digitado pelo usuário. */
export function randomId(len = 10): string {
  const bytes = new Uint8Array(len);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < len; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join("");
}

export const newWorkflowId = () => `wf-${randomId(12)}`;
export const newNodeId = () => `n-${randomId(8)}`;
