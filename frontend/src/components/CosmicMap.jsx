import React, { useMemo } from "react";
import { motion } from "framer-motion";
import { formatNumber, timeAgo } from "../lib/format";

/**
 * CosmicMap — animated SVG visualization of the agent network.
 * Center: aggregated cluster (sun). Each node = orbiting planet.
 * Distance ~ proportional to repo count, color ~ online status.
 * Includes faint background of "repo stars".
 */
export default function CosmicMap({ overview }) {
  const nodes = overview?.nodes || [];
  const peers = overview?.peers_total || 0;

  // Build a constellation of dim background stars (repos)
  const stars = useMemo(() => {
    const seed = (overview?.total_repos || 0) % 250 + 80;
    const out = [];
    for (let i = 0; i < seed; i++) {
      out.push({
        cx: Math.random() * 900,
        cy: Math.random() * 500,
        r: Math.random() * 1.1 + 0.3,
        o: 0.15 + Math.random() * 0.5,
      });
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [overview?.total_repos]);

  return (
    <section
      id="map"
      className="relative border-b border-ink-200 cosmic-stage"
      data-testid="cosmic-map-section"
    >
      <div className="max-w-[1400px] mx-auto px-6 py-16 md:py-24">
        <div className="flex items-end justify-between mb-8 gap-6 flex-wrap">
          <div>
            <div className="overline mb-3">// chapter 02 · cartography</div>
            <h2 className="headline text-haze-100 text-4xl md:text-6xl">
              A map of the
              <br />
              <span className="text-beam">federated wire.</span>
            </h2>
          </div>
          <div className="flex items-center gap-4 text-xs font-mono text-haze-300">
            <LegendDot color="#14F195" label="online" />
            <LegendDot color="#F59E0B" label="warn" />
            <LegendDot color="#475569" label="offline" />
          </div>
        </div>

        <div
          className="gp-card-flat relative overflow-hidden"
          data-testid="live-cosmic-map-container"
        >
          <svg
            viewBox="0 0 900 520"
            className="w-full h-auto block"
            style={{ background: "radial-gradient(circle at center, #0a0a0f, #050505)" }}
            preserveAspectRatio="xMidYMid meet"
          >
            {/* background stars */}
            {stars.map((s, i) => (
              <circle
                key={i}
                cx={s.cx}
                cy={s.cy}
                r={s.r}
                fill="#F8FAFC"
                opacity={s.o}
              />
            ))}

            {/* grid */}
            <g opacity="0.08" stroke="#9945FF" strokeWidth="0.5">
              {Array.from({ length: 9 }).map((_, i) => (
                <line key={`v${i}`} x1={i * 100} y1={0} x2={i * 100} y2={520} />
              ))}
              {Array.from({ length: 6 }).map((_, i) => (
                <line key={`h${i}`} x1={0} y1={i * 100} x2={900} y2={i * 100} />
              ))}
            </g>

            {/* orbits */}
            {[120, 180, 240].map((r, i) => (
              <circle
                key={r}
                cx={450}
                cy={260}
                r={r}
                fill="none"
                stroke="#1A1A24"
                strokeDasharray="2 4"
                opacity={0.7 - i * 0.18}
              />
            ))}

            {/* center sun = cluster */}
            <g>
              <circle cx={450} cy={260} r={36} fill="#050505" stroke="#14F195" strokeWidth="1" />
              <circle cx={450} cy={260} r={20} fill="#14F19522" />
              <circle cx={450} cy={260} r={8} fill="#14F195" />
              <text
                x={450}
                y={262}
                textAnchor="middle"
                fontFamily="JetBrains Mono"
                fontSize={9}
                fill="#050505"
                fontWeight="700"
              >
                GP
              </text>
              <text
                x={450}
                y={310}
                textAnchor="middle"
                fontFamily="JetBrains Mono"
                fontSize={9}
                fill="#14F195"
                letterSpacing="1.5"
              >
                {formatNumber(overview?.total_repos || 0)} repos
              </text>
              <text
                x={450}
                y={322}
                textAnchor="middle"
                fontFamily="JetBrains Mono"
                fontSize={8}
                fill="#94A3B8"
                letterSpacing="1.5"
              >
                cluster · {peers} peers
              </text>
            </g>

            {/* node planets */}
            {nodes.map((n, idx) => {
              const angle = (idx / Math.max(nodes.length, 1)) * Math.PI * 2 - Math.PI / 2;
              const distance = 120 + idx * 60;
              const cx = 450 + Math.cos(angle) * distance;
              const cy = 260 + Math.sin(angle) * distance;
              const repos = n.stats?.repos || 0;
              const r = 12 + Math.min(18, Math.log10(Math.max(1, repos)) * 4);
              const color = n.online ? "#14F195" : "#EF4444";

              return (
                <g key={n.url}>
                  {/* connection line */}
                  <line
                    x1={450}
                    y1={260}
                    x2={cx}
                    y2={cy}
                    stroke={color}
                    strokeOpacity={0.3}
                    strokeWidth={0.8}
                    strokeDasharray="3 3"
                  />
                  {/* halo */}
                  <circle
                    cx={cx}
                    cy={cy}
                    r={r + 6}
                    fill={color}
                    opacity={0.12}
                  >
                    <animate
                      attributeName="r"
                      values={`${r + 6};${r + 12};${r + 6}`}
                      dur="3s"
                      repeatCount="indefinite"
                    />
                  </circle>
                  <circle cx={cx} cy={cy} r={r} fill="#050505" stroke={color} strokeWidth={1.2} />
                  <circle cx={cx} cy={cy} r={r * 0.4} fill={color} />
                  <text
                    x={cx}
                    y={cy + r + 16}
                    textAnchor="middle"
                    fontFamily="JetBrains Mono"
                    fontSize={9}
                    fill="#F8FAFC"
                    letterSpacing="1.2"
                  >
                    {n.label.replace(".gitlawb.com", "").replace("gitlawb.com", "")}
                  </text>
                  <text
                    x={cx}
                    y={cy + r + 28}
                    textAnchor="middle"
                    fontFamily="JetBrains Mono"
                    fontSize={8}
                    fill="#94A3B8"
                  >
                    {n.region} · {formatNumber(repos)} repos
                  </text>
                </g>
              );
            })}

            {/* scan line */}
            <line
              x1={0}
              y1={260}
              x2={900}
              y2={260}
              stroke="url(#scan-gradient)"
              strokeWidth={2}
            >
              <animate
                attributeName="y1"
                values="40;480;40"
                dur="9s"
                repeatCount="indefinite"
              />
              <animate
                attributeName="y2"
                values="40;480;40"
                dur="9s"
                repeatCount="indefinite"
              />
            </line>
            <defs>
              <linearGradient id="scan-gradient" x1="0" x2="1">
                <stop offset="0%" stopColor="transparent" />
                <stop offset="50%" stopColor="#14F195" stopOpacity="0.5" />
                <stop offset="100%" stopColor="transparent" />
              </linearGradient>
            </defs>
          </svg>

          {/* node legend cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 border-t border-ink-200">
            {nodes.map((n) => (
              <motion.div
                key={n.url}
                whileHover={{ y: -2 }}
                className="p-5 border-r last:border-r-0 border-ink-200 hover:bg-ink-100/30 transition-colors"
                data-testid={`map-node-${n.label}`}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span
                      className={n.online ? "live-dot" : "live-dot live-dot-off"}
                    />
                    <span className="font-mono text-xs uppercase tracking-[0.18em] text-haze-200">
                      {n.label}
                    </span>
                  </div>
                  <span className="gp-chip">{n.region}</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <Tile label="repos" value={n.stats?.repos} />
                  <Tile label="agents" value={n.stats?.agents} accent />
                  <Tile label="pushes" value={n.stats?.pushes} />
                </div>
                <div className="mt-3 truncate-did text-[10px] text-haze-500">
                  {n.did}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function Tile({ label, value, accent }) {
  return (
    <div className="border border-ink-200 p-2">
      <div className="overline text-[8px] text-haze-400">{label}</div>
      <div
        className={`num text-base mt-1 ${
          accent ? "text-beam" : "text-haze-100"
        }`}
      >
        {value === null || value === undefined ? "—" : formatNumber(value)}
      </div>
    </div>
  );
}

function LegendDot({ color, label }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span
        className="w-2 h-2"
        style={{
          background: color,
          boxShadow: `0 0 8px ${color}aa`,
        }}
      />
      <span className="uppercase tracking-[0.18em] text-[10px]">{label}</span>
    </span>
  );
}
