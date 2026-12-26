import { TABLE_LABEL_MAX, type Table, labelKey } from "@invite-me/api/invites/seating";
import { Input } from "@invite-me/ui/components";
import { useId, useState } from "react";

/** The name of a table, typed where it stands. Saved when you leave it; a name that can't be used goes back. */
export function TableName({ table, tables, onRename }: { table: Table; tables: readonly Table[]; onRename: (label: string) => void }) {
  const [name, setName] = useState(table.label);
  const errorId = useId();
  const label = name.trim();
  const taken = tables.some((t) => t.id !== table.id && labelKey(t.label) === labelKey(label));
  const leave = () => {
    if (label === "" || taken) setName(table.label);
    else if (label !== table.label) onRename(label);
  };
  return (
    <>
      <Input
        aria-label="Table name"
        aria-invalid={taken}
        aria-describedby={taken ? errorId : undefined}
        maxLength={TABLE_LABEL_MAX}
        value={name}
        onChange={(e) => setName(e.target.value)}
        onBlur={leave}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
          if (e.key === "Escape") setName(table.label);
        }}
      />
      {taken ? (
        <p id={errorId} className="mt-1 text-label font-medium text-danger">
          Another table has that name.
        </p>
      ) : null}
    </>
  );
}
