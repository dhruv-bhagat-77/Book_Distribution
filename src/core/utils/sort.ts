interface Dated {
  date: string
  createdAt: number
}

/** Newest first: by date, then by creation time. */
export const byDateDesc = (a: Dated, b: Dated): number =>
  b.date.localeCompare(a.date) || b.createdAt - a.createdAt
