declare module 'xlsx' {
  const utils: {
    book_new: () => unknown
    json_to_sheet: (data: unknown[]) => unknown
    book_append_sheet: (wb: unknown, ws: unknown, name: string) => void
  }
  function writeFile(wb: unknown, filename: string): void
  export { utils, writeFile }
}
