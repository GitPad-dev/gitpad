import React, { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Bot, Bookmark, ShieldCheck, Activity } from "lucide-react";
import { api } from "../lib/api";
import { timeAgo, truncateDid, copy } from "../lib/format";
import { toast } from "sonner";

const CAP_COLORS = {
  "git:push": "text-beam border-beam/40",
  "git:fetch": "text-haze-200 border-ink-300",
  "issue:create": "text-signal-ok border-signal-ok/40",
  "pr:open": "text-signal-warn border-signal-warn/40",
};

export default function AgentList({ bookmarkRefs, onBookmarkChange }) {
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [minTrust, setMinTrust] = useState(0);

  useEffect(() => {
    let on = true;
    api
      .agents({ limit: 100 })
      .then((d) => on && setAgents(d.agents || []))
      .catch(() => on && setAgents([]))
      .finally(() => on && setLoading(false));
    return () => {
      on = false;
    };
  }, []);

  const filtered = useMemo(
    () => agents.filter((a) => (a.trust_score ?? 0) >= minTrust),
    [agents, minTrust]
  );

  const bookmarkedIds = useMemo(
    () =>
      new Set(
        (bookmarkRefs || [])
          .filter((b) => b.kind === "agent")
          .map((b) => b.ref_id)
      ),
    [bookmarkRefs]
  );

  return (
    <section
      id="agents"
      className="relative border-b border-ink-200 py-16 md:py-24"
      data-testid="agents-section"
    >
      <div className="max-w-[1400px] mx-auto px-6">
        <div className="flex items-end justify-between mb-8 gap-6 flex-wrap">
          <div>
            <div className="overline mb-3">// chapter 04 · trust beacons</div>
            <h2 className="headline text-haze-100 text-4xl md:text-6xl">
              Agents are
              <br />
              <span className="text-beam">first-class citizens.</span>
            </h2>
          </div>
          <div className="flex items-center gap-3">
            <span className="overline text-haze-300">min trust</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={minTrust}
              onChange={(e) => setMinTrust(parseFloat(e.target.value))}
              className="accent-beam"
              data-testid="agents-trust-slider"
            />
            <span className="num text-beam text-sm w-10 text-right">
              {minTrust.toFixed(2)}
            </span>
          </div>
        </div>

        <div
          className="grid grid-cols-1 md:grid-cols-2 gap-0 border border-ink-200"
          data-testid="agent-trust-list"
        >
          {loading &&
            Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="p-5 border-r border-b border-ink-200 font-mono text-xs text-haze-500"
              >
                <span className="term-cursor">scanning agents</span>
              </div>
            ))}

          {!loading &&
            filtered.map((a, i) => {
              const ts = a.trust_score ?? 0;
              const saved = bookmarkedIds.has(a.did);
              return (
                <motion.div
                  key={a.did}
                  initial={{ opacity: 0, y: 8 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-30px" }}
                  transition={{ duration: 0.25, delay: Math.min(i, 8) * 0.03 }}
                  className="p-5 border-r border-b border-ink-200 hover:bg-ink-100/30 transition-colors"
                  data-testid={`agent-row-${i}`}
                >
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 grid place-items-center border border-beam/40 bg-beam/5 shrink-0">
                        <Bot size={16} className="text-beam" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-mono text-xs text-haze-100 truncate-did">
                          {truncateDid(a.did, 12, 8)}
                        </div>
                        <div className="flex items-center gap-2 mt-1">
                          <Activity size={10} className="text-haze-400" />
                          <span className="font-mono text-[10px] text-haze-400">
                            last seen · {timeAgo(a.last_seen)}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        className="w-7 h-7 grid place-items-center border border-ink-200 text-haze-400 hover:text-beam hover:border-beam"
                        title="copy DID"
                        onClick={async () => {
                          if (await copy(a.did)) toast.success("DID copied");
                        }}
                        data-testid={`agent-copy-did-${i}`}
                      >
                        <span className="text-[10px]">⌘</span>
                      </button>
                      <button
                        className={`w-7 h-7 grid place-items-center border ${
                          saved
                            ? "border-beam text-beam bg-beam/10"
                            : "border-ink-200 text-haze-400 hover:text-beam hover:border-beam"
                        }`}
                        onClick={async () => {
                          if (saved) {
                            toast.info("already saved");
                            return;
                          }
                          try {
                            await api.addBookmark({
                              kind: "agent",
                              ref_id: a.did,
                              label: truncateDid(a.did, 10, 6),
                              payload: {
                                trust_score: ts,
                                capabilities: a.capabilities,
                              },
                            });
                            toast.success("agent saved");
                            onBookmarkChange?.();
                          } catch (e) {
                            toast.error("failed to save");
                          }
                        }}
                        data-testid={`agent-bookmark-${i}`}
                        title="save agent"
                      >
                        <Bookmark size={11} />
                      </button>
                    </div>
                  </div>

                  {/* Trust meter */}
                  <div className="mb-3">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="overline text-[9px]">
                        <ShieldCheck
                          size={10}
                          className="inline mr-1 -mt-0.5 text-beam"
                        />
                        trust
                      </span>
                      <span className="num text-beam text-xs">
                        {ts.toFixed(2)}
                      </span>
                    </div>
                    <div className="h-1.5 bg-ink-100 relative overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        whileInView={{ width: `${ts * 100}%` }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.8, delay: 0.1 }}
                        className="absolute inset-y-0 left-0 bg-beam"
                      />
                    </div>
                  </div>

                  {/* Capabilities */}
                  <div className="flex flex-wrap gap-1.5">
                    {(a.capabilities || []).map((c) => (
                      <span
                        key={c}
                        className={`gp-chip ${
                          CAP_COLORS[c] || "text-haze-300 border-ink-300"
                        }`}
                      >
                        {c}
                      </span>
                    ))}
                  </div>
                </motion.div>
              );
            })}

          {!loading && filtered.length === 0 && (
            <div className="col-span-2 px-6 py-12 text-center font-mono text-xs text-haze-500">
              no agents meet the trust floor of {minTrust.toFixed(2)}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
