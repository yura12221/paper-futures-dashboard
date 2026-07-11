import { memo, useEffect, useMemo, useState, type ReactElement, type ReactNode } from "react";
import { EmptyState } from "./EmptyState";

type SortDirection = "asc" | "desc";

export type TableColumn<Row> = {
  key: string;
  label: string;
  align?: "left" | "right";
  render: (row: Row) => ReactNode;
  sortValue?: (row: Row) => number | string | null | undefined;
  defaultVisible?: boolean;
  sticky?: boolean;
  mobileHidden?: boolean;
};

function compareValues(left: number | string | null | undefined, right: number | string | null | undefined): number {
  if (left == null && right == null) return 0;
  if (left == null) return 1;
  if (right == null) return -1;
  if (typeof left === "number" && typeof right === "number") return left - right;
  return String(left).localeCompare(String(right), "uk");
}

export const DataTable = memo(function DataTable<Row>({
  columns,
  rows,
  emptyTitle,
  emptyDescription,
  onRowClick,
  rowKey,
  renderCard,
  enableColumnSelector = false,
  initialSort
}: {
  columns: TableColumn<Row>[];
  rows: Row[];
  emptyTitle: string;
  emptyDescription: string;
  onRowClick?: (row: Row) => void;
  rowKey: (row: Row) => string;
  renderCard?: (row: Row) => ReactNode;
  enableColumnSelector?: boolean;
  initialSort?: { key: string; direction: SortDirection };
}) {
  const defaultVisibleKeys = useMemo(
    () => columns.filter((column) => column.defaultVisible !== false).map((column) => column.key),
    [columns]
  );
  const [visibleKeys, setVisibleKeys] = useState<string[]>(defaultVisibleKeys);
  const [sortState, setSortState] = useState<{ key: string; direction: SortDirection } | null>(initialSort ?? null);

  useEffect(() => {
    setVisibleKeys((current) => {
      const next = current.filter((key) => defaultVisibleKeys.includes(key));
      for (const key of defaultVisibleKeys) {
        if (!next.includes(key)) next.push(key);
      }
      return next.length ? next : defaultVisibleKeys;
    });
  }, [defaultVisibleKeys]);

  const visibleColumns = useMemo(
    () => columns.filter((column) => visibleKeys.includes(column.key)),
    [columns, visibleKeys]
  );

  const sortedRows = useMemo(() => {
    if (!sortState) return rows;
    const column = columns.find((item) => item.key === sortState.key);
    if (!column?.sortValue) return rows;
    return [...rows].sort((left, right) => {
      const result = compareValues(column.sortValue?.(left), column.sortValue?.(right));
      return sortState.direction === "asc" ? result : -result;
    });
  }, [columns, rows, sortState]);

  if (!rows.length) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  }

  return (
    <div className="tableShell">
      {enableColumnSelector ? (
        <div className="tableToolbar">
          <details className="columnSelector">
            <summary>Колонки</summary>
            <div className="columnSelectorMenu">
              {columns.map((column) => {
                const checked = visibleKeys.includes(column.key);
                const disableToggle = checked && visibleKeys.length === 1;
                return (
                  <label key={column.key}>
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={disableToggle}
                      onChange={() => {
                        setVisibleKeys((current) => (
                          current.includes(column.key)
                            ? current.filter((key) => key !== column.key)
                            : [...current, column.key]
                        ));
                      }}
                    />
                    <span>{column.label}</span>
                  </label>
                );
              })}
            </div>
          </details>
        </div>
      ) : null}

      <div className="tableWrap">
        <table className="dataTable">
          <thead>
            <tr>
              {visibleColumns.map((column, index) => {
                const sortable = Boolean(column.sortValue);
                const activeSort = sortState?.key === column.key ? sortState.direction : null;
                return (
                  <th
                    key={column.key}
                    className={[
                      column.align === "right" ? "right" : "",
                      column.sticky || index === 0 ? "sticky" : ""
                    ].join(" ").trim()}
                  >
                    {sortable ? (
                      <button
                        type="button"
                        className="tableSortButton"
                        onClick={() => {
                          setSortState((current) => {
                            if (!current || current.key !== column.key) {
                              return { key: column.key, direction: "desc" };
                            }
                            return { key: column.key, direction: current.direction === "desc" ? "asc" : "desc" };
                          });
                        }}
                        aria-label={`Сортувати за колонкою ${column.label}`}
                      >
                        <span>{column.label}</span>
                        <span aria-hidden="true">{activeSort === "asc" ? "↑" : activeSort === "desc" ? "↓" : "↕"}</span>
                      </button>
                    ) : column.label}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {sortedRows.map((row) => (
              <tr
                key={rowKey(row)}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                onKeyDown={onRowClick ? (event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    onRowClick(row);
                  }
                } : undefined}
                className={onRowClick ? "clickable" : ""}
                tabIndex={onRowClick ? 0 : -1}
              >
                {visibleColumns.map((column, index) => (
                  <td
                    key={column.key}
                    className={[
                      column.align === "right" ? "right" : "",
                      column.sticky || index === 0 ? "sticky" : ""
                    ].join(" ").trim()}
                    data-label={column.label}
                  >
                    {column.render(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="tableCards" aria-hidden="true">
        {sortedRows.map((row) => (
          <article
            key={rowKey(row)}
            className={`tableCard ${onRowClick ? "clickable" : ""}`}
            onClick={onRowClick ? () => onRowClick(row) : undefined}
          >
            {renderCard ? renderCard(row) : (
              visibleColumns
                .filter((column) => !column.mobileHidden)
                .map((column) => (
                  <div key={column.key} className="tableCardRow">
                    <span>{column.label}</span>
                    <strong>{column.render(row)}</strong>
                  </div>
                ))
            )}
          </article>
        ))}
      </div>
    </div>
  );
}) as <Row>(props: {
  columns: TableColumn<Row>[];
  rows: Row[];
  emptyTitle: string;
  emptyDescription: string;
  onRowClick?: (row: Row) => void;
  rowKey: (row: Row) => string;
  renderCard?: (row: Row) => ReactNode;
  enableColumnSelector?: boolean;
  initialSort?: { key: string; direction: SortDirection };
}) => ReactElement;
