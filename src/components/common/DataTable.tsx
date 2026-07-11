import type { ReactNode } from "react";
import { EmptyState } from "./EmptyState";

export type TableColumn<Row> = {
  key: string;
  label: string;
  align?: "left" | "right";
  render: (row: Row) => ReactNode;
};

export function DataTable<Row>({
  columns,
  rows,
  emptyTitle,
  emptyDescription,
  onRowClick,
  rowKey
}: {
  columns: TableColumn<Row>[];
  rows: Row[];
  emptyTitle: string;
  emptyDescription: string;
  onRowClick?: (row: Row) => void;
  rowKey: (row: Row) => string;
}) {
  if (!rows.length) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  }

  return (
    <div className="tableWrap">
      <table>
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.key} className={column.align === "right" ? "right" : ""}>
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={rowKey(row)}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              className={onRowClick ? "clickable" : ""}
              tabIndex={onRowClick ? 0 : -1}
            >
              {columns.map((column) => (
                <td key={column.key} className={column.align === "right" ? "right" : ""}>
                  {column.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
