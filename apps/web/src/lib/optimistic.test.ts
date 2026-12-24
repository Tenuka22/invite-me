import { expect, test } from "bun:test";
import { QueryClient } from "@tanstack/react-query";

import { patchRow } from "./optimistic";

type Row = { id: string; name: string };
const key = ["rows"];
const start: Row[] = [{ id: "a", name: "Ann" }, { id: "b", name: "Ben" }, { id: "c", name: "Cy" }];

function cache() {
  const queryClient = new QueryClient();
  queryClient.setQueryData(key, start);
  return { queryClient, rows: () => queryClient.getQueryData<Row[]>(key) };
}

test("a failed removal puts the row back where it was", async () => {
  const { queryClient, rows } = cache();
  const undo = await patchRow<Row>(queryClient, key, "b", () => null);
  expect(rows()?.map((r) => r.id)).toEqual(["a", "c"]);
  undo();
  expect(rows()).toEqual(start);
});

test("undoing one change keeps another that is still on its way", async () => {
  const { queryClient, rows } = cache();
  const undo = await patchRow<Row>(queryClient, key, "a", (r) => ({ ...r, name: "Anne" }));
  await patchRow<Row>(queryClient, key, "c", (r) => ({ ...r, name: "Cyril" }));
  undo();
  expect(rows()?.map((r) => r.name)).toEqual(["Ann", "Ben", "Cyril"]);
});
