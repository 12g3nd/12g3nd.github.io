import { Link } from 'react-router-dom';

/** The way back to the hub, dressed by each section's own stylesheet. */
export default function Back({ className }: { className?: string }) {
  return <Link to="/travel" className={`tw-back ${className ?? ''}`}><span aria-hidden="true">←</span> Travel</Link>;
}
