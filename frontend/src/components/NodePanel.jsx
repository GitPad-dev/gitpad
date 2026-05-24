import React from "react";
import { motion } from "framer-motion";
import { Server, Shield, Network, Cpu } from "lucide-react";
import { copy, formatNumber, truncateDid } from "../lib/format";
import { toast } from "sonner";

export default function NodePanel({ overview }) {
  const nodes = overview?.nodes || [];
  return (
    <section
      id="nodes"
      className="relative border-b border-ink-200 py-16 md:py-24"
      data-testid="nodes-section"
    >
      <div className="max-w-[1400px] mx-auto px-6">
        <div className="flex items-end justify-between mb-8 gap-6 flex-wrap">
          <div>
            <div className="overline mb-3">// chapter 06 · node bay</div>
            <h2 className="headline text-haze-100 text-4xl md:text-6xl">
              Every node
              <br />
              <span className="text-beam">in deep inspection.</span>
            </h2>
          </div>
          <div className="font-mono text-xs text-haze-400 max-w-md">
            Each node exposes the same surface: HTTP signature auth, an MCP
            server, libp2p gossip, and git-smart-http transport.
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-0 border border-ink-200">
          {nodes.map((n, i) => (
            <motion.div
              key={n.url}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: i * 0.08 }}
              className="p-6 border-r last:border-r-0 border-ink-200 relative"
              data-testid={`node-card-${n.label}`}
            >
              <div className="flex items-start justify-between mb-5">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 grid place-items-center border border-beam/40 bg-beam/5">
                    <Server size={16} className="text-beam" />
                  </div>
                  <div>
                    <div className="font-mono text-xs uppercase tracking-[0.18em] text-haze-100">
                      {n.label}
                    </div>
                    <div className="text-[10px] text-haze-400 font-mono uppercase tracking-[0.18em]">
                      region · {n.region} · v{n.version}
                    </div>
                  </div>
                </div>
                <span
                  className={`gp-chip ${
                    n.online
                      ? "text-signal-ok border-signal-ok/40"
                      : "text-signal-alert border-signal-alert/40"
                  }`}
                >
                  <span
                    className={
                      n.online ? "live-dot scale-75" : "live-dot live-dot-off scale-75"
                    }
                  />
                  {n.online ? "online" : "offline"}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-0 border border-ink-200 mb-5">
                <Cell
                  label="repos"
                  value={formatNumber(n.stats?.repos)}
                  icon={Network}
                />
                <Cell
                  label="agents"
                  value={formatNumber(n.stats?.agents)}
                  icon={Cpu}
                  accent
                />
                <Cell
                  label="pushes"
                  value={formatNumber(n.stats?.pushes)}
                  icon={Shield}
                />
              </div>

              <div className="space-y-2.5">
                <Row label="auth" value={n.auth || "—"} />
                <Row
                  label="did"
                  value={truncateDid(n.did, 14, 8)}
                  onClick={async () => {
                    if (await copy(n.did)) toast.success("DID copied");
                  }}
                  testid={`node-copy-did-${n.label}`}
                />
                <Row
                  label="p2p peer"
                  value={truncateDid(n.p2p_peer_id, 8, 8)}
                />
                <Row
                  label="network"
                  value={n.network || "—"}
                  accent
                />
              </div>

              <div className="mt-5 pt-4 border-t border-ink-200 flex flex-wrap gap-1.5">
                {(n.protocols || []).map((p) => (
                  <span key={p} className="gp-chip">
                    {p}
                  </span>
                ))}
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Cell({ label, value, icon: Icon, accent }) {
  return (
    <div className="p-3 border-r last:border-r-0 border-ink-200">
      <div className="flex items-center justify-between mb-1">
        <span className="overline text-[8px] text-haze-400">{label}</span>
        {Icon && <Icon size={11} className="text-haze-500" />}
      </div>
      <div className={`num text-lg ${accent ? "text-beam" : "text-haze-100"}`}>
        {value ?? "—"}
      </div>
    </div>
  );
}

function Row({ label, value, onClick, accent, testid }) {
  const Inner = (
    <>
      <span className="overline text-[9px] w-20 shrink-0">{label}</span>
      <span
        className={`font-mono text-[11px] truncate-did ${
          accent ? "text-beam" : "text-haze-200"
        }`}
        title={value}
      >
        {value}
      </span>
    </>
  );
  if (onClick)
    return (
      <button
        onClick={onClick}
        className="flex items-center gap-3 w-full text-left hover:text-beam group"
        data-testid={testid}
      >
        {Inner}
      </button>
    );
  return <div className="flex items-center gap-3">{Inner}</div>;
}
