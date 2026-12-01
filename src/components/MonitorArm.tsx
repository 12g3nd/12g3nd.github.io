/**
 * The articulated arm that holds the "What I'm up to" monitor, drawn as
 * anime mecha: chamfered armour plates in flat ivory with a hard cel shadow,
 * one ink weight for every outline, hydraulic pistons under each segment,
 * joints with a lit core, and a wall plate with hazard striping. Hard
 * corners throughout: mitred outlines, square plates. Drawn in a 150 x 200 box that home/cards.css
 * positions so the plate sits on the page edge.
 *
 * Each plate is cut along its own segment, joint to joint, so its chamfers
 * meet the joint rings; the coordinates were computed from the three joint
 * centres at the bottom of this file. Move a joint and its two plates and
 * piston have to be recomputed with it, not nudged.
 *
 * Pure decoration, so it is hidden from assistive tech. The colours are
 * literals in cards.css: it is a machine, and it does not change with the
 * theme.
 */
export default function MonitorArm() {
  return (
    <svg className="monitor-arm" viewBox="0 0 150 200" aria-hidden="true" focusable="false">
      <defs>
        <pattern id="marm-hazard" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="6" height="6" fill="#f6cf1c" />
          <rect width="3" height="6" fill="#0b0e14" />
        </pattern>
      </defs>
      {/* The hose, slack between the screen and the plate, ribbed. */}
      <path className="marm__hose" d="M22 132 C 40 192, 112 198, 137 150" />
      <path className="marm__hose-rib" d="M22 132 C 40 192, 112 198, 137 150" />

      {/* Pistons first, so the armour sits over their ends. */}
      <line className="marm__rod" x1="22.2" y1="103.4" x2="54.2" y2="53.3" />
      <line className="marm__sleeve" x1="22.2" y1="103.4" x2="40.5" y2="74.7" />
      <line className="marm__rod" x1="86.4" y1="48.9" x2="122.6" y2="79.9" />
      <line className="marm__sleeve" x1="86.4" y1="48.9" x2="107.3" y2="66.8" />

      {/* forearm */}
      <polygon className="marm__armor" points="38.4,111.4 67,63.9 65.8,58.3 62.4,56.2 56.9,57.4 25.8,103.3 27,108.8 32.9,112.6" />
      <polygon className="marm__shade" points="29.1,110.2 63.2,56.7 62.4,56.2 56.9,57.4 25.8,103.3 27,108.8" />
      <polygon className="marm__accent" points="61.7,71.2 64.4,67 55.1,61.1 52.4,65.3" />
      <line className="marm__panel" x1="36.5" y1="106.6" x2="61.5" y2="66.3" />
      <line className="marm__hi" x1="38.1" y1="108.9" x2="64" y2="65.5" />
      <polygon className="marm__ink" points="38.4,111.4 67,63.9 65.8,58.3 62.4,56.2 56.9,57.4 25.8,103.3 27,108.8 32.9,112.6" />
      {/* upper arm */}
      <polygon className="marm__armor" points="77.2,62.7 109.4,92.3 115,91.9 120.3,85.8 119.8,80.2 85.6,52.8 80,53.3 76.7,57.1" />
      <polygon className="marm__shade" points="79,54.4 118.3,88.1 120.3,85.8 119.8,80.2 85.6,52.8 80,53.3" />
      <polygon className="marm__accent" points="102.9,86.1 106.7,89.3 116.5,77.9 112.7,74.7" />
      <line className="marm__panel" x1="81.8" y1="61.9" x2="108.5" y2="85.7" />
      <line className="marm__hi" x1="79.7" y1="62.8" x2="108.2" y2="89.1" />
      <polygon className="marm__ink" points="77.2,62.7 109.4,92.3 115,91.9 120.3,85.8 119.8,80.2 85.6,52.8 80,53.3 76.7,57.1" />
      <text className="marm__decal" transform="translate(95.5 71.5) rotate(40.6)" textAnchor="middle">SJ-02</text>

      {/* Wall plate: gunmetal, two hazard bands, four bolts. */}
      <rect className="marm__plate" x="127" y="50" width="28" height="96" />
      <rect className="marm__hazard" x="129" y="66" width="24" height="10" />
      <rect className="marm__hazard" x="129" y="118" width="24" height="10" />
      <rect className="marm__plate-ink" x="127" y="50" width="28" height="96" />
      {[[133, 56], [149, 56], [133, 140], [149, 140]].map(([cx, cy]) => (
        <circle key={`${cx}-${cy}`} className="marm__bolt" cx={cx} cy={cy} r="1.9" />
      ))}

      {/* Joints: mount, elbow, shoulder. Ring, collar, lit core. */}
      {[[24, 120], [70, 48], [126, 96]].map(([cx, cy]) => (
        <g key={`${cx}-${cy}`}>
          <circle className="marm__joint" cx={cx} cy={cy} r="10.5" />
          <circle className="marm__collar" cx={cx} cy={cy} r="6.6" />
          <circle className="marm__core" cx={cx} cy={cy} r="3.2" />
        </g>
      ))}
    </svg>
  );
}
