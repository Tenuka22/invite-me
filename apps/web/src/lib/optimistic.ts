import type { QueryClient, QueryKey } from "@tanstack/react-query";

/**
 * Shows a change to one row of a cached list before the server has answered. `change` returns the new row, or
 * null to take it out. The function it gives back undoes that row alone, so other changes still on their way stay.
 */
export async function patchRow<T extends { id: string }>(
  queryClient: QueryClient,
  queryKey: QueryKey,
  id: string,
  change: (row: T) => T | null,
): Promise<() => void> {
  // A read still on its way would put the old row back.
  await queryClient.cancelQueries({ queryKey });
  const rows = queryClient.getQueryData<T[]>(queryKey);
  const index = rows?.findIndex((row) => row.id === id) ?? -1;
  const before = rows?.[index];
  if (!before) return () => {};
  const next = change(before);
  queryClient.setQueryData<T[]>(queryKey, (all) => all && (next ? all.map((row) => (row.id === id ? next : row)) : all.filter((row) => row.id !== id)));
  return () =>
    queryClient.setQueryData<T[]>(queryKey, (all) => {
      if (!all) return all;
      if (all.some((row) => row.id === id)) return all.map((row) => (row.id === id ? before : row));
      return [...all.slice(0, index), before, ...all.slice(index)];
    });
}
