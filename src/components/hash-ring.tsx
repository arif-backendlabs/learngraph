import type { CSSProperties } from "react";

const nodes = [
  { label: "10", x: 79.4, y: 9.5 },
  { label: "30", x: 97.6, y: 65.5 },
  { label: "70", x: 2.4, y: 65.5 },
];

export function HashRing() {
  return (
    <figure className="ring-figure">
      <div className="ring-stage" aria-hidden="true">
        <div className="ring-grid" />
        <div className="ring-layout">
          <div className="ring-track" />
          <div className="ring-arc" />
          <div className="ring-center"><strong>Hash ring</strong><span>0–99</span></div>
          {nodes.map(({ label, x, y }) => (
            <div key={label} className={"ring-point ring-node" + (label === "30" ? " ring-owner" : "")}
              style={{ "--point-x": x + "%", "--point-y": y + "%" } as CSSProperties}>
              <span>{label}</span>
            </div>
          ))}
          <div className="ring-point ring-key"><span>Key 25</span></div>
        </div>
      </div>
      <figcaption>
        <span><i className="legend-node" /> Node position</span>
        <span><i className="legend-key" /> Key position</span>
        <span className="sr-only">A key at 25 reaches node 30 first when moving clockwise past nodes at 10, 30 and 70 on a ring numbered 0 to 99.</span>
      </figcaption>
    </figure>
  );
}
