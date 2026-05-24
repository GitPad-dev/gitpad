import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { api } from "../lib/api";
import { timeAgo, truncateDid, copy } from "../lib/format";
import { toast } from "sonner";

export default function PeerInspector() {
  const [data, setData] = useState({ peers: [], count: 0, source: "" });
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all"); // all | online | offline

  useEffect(() => {
    let on = true;
    api
      .peers()
      .then((d) => on && setData(d))
      .catch(() => on && setData({ peers: [], count: 0 }))
      .finally(() => on && setLoading(false));
    return () => {
      on = false;
    };
  }, []);

  const peers = data.peers.filter((p) =>
    filter === "all"
      ? true
      : filter === "online"
      ? p.reachable
      : !p.reachable
  );

  return (
    <section
      id="peers"
      className="relative border-b border-ink-200 py-16 md:py-24"
      data-testid="peers-section"
    >
      <div className="max-w-[1400px] mx-auto px-6">
        <div className="flex items-end justify-between mb-8 gap-6 flex-wrap">
          <div>
            <div className="overline mb-3">// chapter 05 · gossip mesh</div>
            <h2 className="headline text-haze-100 text-4xl md:text-6xl">
              The peer
              <br />
              <span className="text-beam">discovery web.</span>
            </h2>
          </div>
          <div className="flex items-center gap-2" data-testid="peer-filter-group">
            {[
              { id: "all", label: "all" },
              { id: "online", label: "online" },
              { id: "offline", label: "offline" },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setFilter(f.id)}
                className={`px-3 py-1.5 border font-mono text-[10px] uppercase tracking-[0.18em] transition-colors ${
                  filter === f.id
                    ? "border-beam text-beam bg-beam/5"
                    : "border-ink-200 text-haze-300 hover:text-beam hover:border-beam"
                }`}
                data-testid={`peer-filter-${f.id}`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="gp-card-flat" data-testid="peer-inspector-grid">
          <div className="grid grid-cols-12 px-4 py-2 bg-ink-100/40 border-b border-ink-200 text-[10px] uppercase tracking-[0.2em] text-haze-400 font-mono">
            <div className="col-span-1">#</div>
            <div className="col-span-4">peer did</div>
            <div className="col-span-4">http url</div>
            <div className="col-span-2">last seen</div>
            <div className="col-span-1 text-right">status</div>
          </div>

          {loading && (
            <div className="px-6 py-10 text-center font-mono text-xs text-haze-500">
              <span className="term-cursor">listening for gossip</span>
            </div>
          )}

          <div className="divide-y divide-ink-200 max-h-[600px] overflow-y-auto">
            {peers.map((p, i) => (
              <motion.div
                key={p.did}
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.15, delay: Math.min(i, 16) * 0.008 }}
                className="grid grid-cols-12 px-4 py-2.5 items-center hover:bg-ink-100/30 font-mono text-[11px]"
                data-testid={`peer-row-${i}`}
              >
                <div className="col-span-1 text-haze-500 num">
                  {String(i + 1).padStart(3, "0")}
                </div>
                <button
                  className="col-span-4 truncate-did text-haze-200 hover:text-beam text-left"
                  onClick={async () => {
                    if (await copy(p.did)) toast.success("DID copied");
                  }}
                  title={p.did}
                >
                  {truncateDid(p.did, 14, 8)}
                </button>
                <a
                  href={p.http_url}
                  target="_blank"
                  rel="noreferrer"
                  className="col-span-4 text-haze-300 hover:text-beam truncate"
                >
                  {p.http_url}
                </a>
                <div className="col-span-2 text-haze-400">
                  {timeAgo(p.last_seen)}
                </div>
                <div className="col-span-1 flex justify-end">
                  <span
                    className={`gp-chip ${
                      p.reachable
                        ? "text-signal-ok border-signal-ok/40"
                        : "text-haze-500 border-ink-300"
                    }`}
                  >
                    <span
                      className={
                        p.reachable
                          ? "live-dot scale-75"
                          : "live-dot live-dot-off scale-75"
                      }
                    />
                    {p.reachable ? "ON" : "OFF"}
                  </span>
                </div>
              </motion.div>
            ))}

            {!loading && peers.length === 0 && (
              <div className="px-6 py-10 text-center font-mono text-xs text-haze-500">
                no peers match this filter
              </div>
            )}
          </div>

          <div className="px-4 py-2 border-t border-ink-200 font-mono text-[10px] uppercase tracking-[0.18em] text-haze-500 flex items-center justify-between">
            <span>source · {data.source || "—"}</span>
            <span>
              {peers.length} / {data.peers.length} peers
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
