/** Turns any thrown value into readable text. */
export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
