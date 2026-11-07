// Web-address part made from a title, e.g. "English Handwriting Workbook" → "english-handwriting-workbook".
export function slugify(title: string): string {
  return title
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}
