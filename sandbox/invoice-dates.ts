import moment from 'moment';

/** Invoice date for the PDF export, as an agent might write it. */
export function invoiceDate(d: Date): string {
  return moment(d).format('YYYY-MM-DD');
}
