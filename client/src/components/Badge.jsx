import { label } from '../utils';

// <Badge value="in_progress" />  ->  coloured pill
export default function Badge({ value }) {
  return <span className={`badge ${value}`}>{label(value)}</span>;
}
