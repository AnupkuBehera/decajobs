export const DEFAULT_TRIAL_DAYS = 14;

export interface PostgrestErrorLike {
  code?: string | null;
  message?: string | null;
}

/**
 * Returns true when PostgREST rejects a query due to an unapplied column migration (42703).
 */
export function isMissingColumnError(
  error: PostgrestErrorLike | null | undefined
): boolean {
  if (!error) return false;
  if (error.code === "42703") return true;
  return /column\s+.+\s+does not exist/i.test(error.message || "");
}

/**
 * Runs a Supabase query across progressively narrower column selections,
 * falling back only when PostgREST reports a missing column.
 */
export async function queryCandidateWithFallback<T>(
  selectTiers: readonly string[],
  execute: (
    selectFields: string
  ) => PromiseLike<{ data: T | null; error: PostgrestErrorLike | null }>
): Promise<{ data: T | null; error: PostgrestErrorLike | null }> {
  let lastResult: { data: T | null; error: PostgrestErrorLike | null } = {
    data: null,
    error: null,
  };

  for (let i = 0; i < selectTiers.length; i++) {
    const tier = selectTiers[i]!;
    const result = await execute(tier);
    lastResult = result;

    if (!result.error) {
      return result;
    }

    if (isMissingColumnError(result.error) && i < selectTiers.length - 1) {
      console.warn(
        `[schema-fallback] Missing column in candidates query (${result.error.message}); retrying narrower selection.`
      );
      continue;
    }

    return result;
  }

  return lastResult;
}
