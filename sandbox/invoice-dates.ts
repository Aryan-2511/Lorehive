import { format } from 'date-fns';

/** Invoice date for the PDF export, as an agent might write it. */
export function invoiceDate(d: Date): string {
  return format(d, 'yyyy-MM-dd');
}
