import type { CSSProperties } from "react"

export interface TableColumn {
  label: string
  /* Right aligned, with mono tabular figures. */
  numeric?: boolean
}

export interface TableRow {
  cells: readonly React.ReactNode[]
  highlight?: boolean
}

/* A ruled table. How many rows fit depends on the theme's type scale, so run
 * deckard check-overflow after adding some. */
export function DataTable({
  columns,
  rows,
}: {
  columns: readonly TableColumn[]
  rows: readonly TableRow[]
}) {
  return (
    <table data-slide-surface="" data-slide-table="">
      <thead data-slide-table-head="">
        <tr>
          {columns.map((column) => (
            <th
              data-slide-table-heading=""
              data-slide-table-numeric={column.numeric ? "" : undefined}
              key={column.label}
              scope="col"
            >
              {column.label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, rowIndex) => (
          <tr
            data-slide-table-highlight={row.highlight ? "" : undefined}
            data-slide-table-row=""
            // biome-ignore lint/suspicious/noArrayIndexKey: a row is authored cells with no identity of its own, and the table never reorders
            key={rowIndex}
          >
            {row.cells.map((cell, cellIndex) => (
              <td
                data-slide-table-cell=""
                data-slide-table-numeric={
                  columns[cellIndex]?.numeric ? "" : undefined
                }
                // biome-ignore lint/suspicious/noArrayIndexKey: the cell's identity is its column, which is its position
                key={cellIndex}
              >
                {cell}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export interface TimelineEntry {
  date: string
  detail?: string
  done?: boolean
  label: string
}

/* Milestones as columns, each with a short label, its date, and a line of detail.
 * A finished one carries data-slide-timeline-done for the theme to style. */
export function Timeline({ items }: { items: readonly TimelineEntry[] }) {
  return (
    <div
      data-slide-surface=""
      data-slide-timeline=""
      style={{ "--slide-columns": items.length } as CSSProperties}
    >
      {items.map((item) => (
        <div data-slide-timeline-item="" key={item.label}>
          <span
            data-slide-timeline-done={item.done ? "" : undefined}
            data-slide-timeline-marker=""
          />
          <h3 data-slide-timeline-label="">{item.label}</h3>
          <span data-slide-timeline-date="">{item.date}</span>
          {item.detail ? (
            <p data-slide-timeline-detail="">{item.detail}</p>
          ) : null}
        </div>
      ))}
    </div>
  )
}

export type LogTone = "alert" | "note" | "ok"

export interface LogEntry {
  message: string
  status?: string
  time: string
  tone?: LogTone
}

/* Timestamped rows with a status on the right: a build log, a rollout, an
 * incident read back in order. */
export function LogList({ items }: { items: readonly LogEntry[] }) {
  return (
    <ol data-slide-log="" data-slide-surface="">
      {items.map((item, index) => (
        <li
          data-slide-log-row=""
          data-slide-log-tone={item.tone ?? "note"}
          // biome-ignore lint/suspicious/noArrayIndexKey: a log repeats its messages, and the list never reorders
          key={index}
        >
          <span data-slide-log-time="">{item.time}</span>
          <span data-slide-log-message="">{item.message}</span>
          {item.status ? (
            <span data-slide-log-status="">{item.status}</span>
          ) : null}
        </li>
      ))}
    </ol>
  )
}
