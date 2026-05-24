import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Search, Copy, ExternalLink, Sparkles } from "lucide-react";
import { api } from "../lib/api";
import { truncateDid, timeAgo, formatNumber, copy } from "../lib/format";
import { toast } from "sonner";

const DID_RE = /^did:[a-z0-9]+:[A-Za-z0-9._-]+$/;

const DidExplorer = forwardRef(function DidExplorer(props, ref) {
  const inputRef = useRef(null);
  const [value, setValue] = useState("");
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const inspect = async (did) => {
    if (!did) return;
    if (!DID_RE.test(did)) {
      setError("not a valid DID (expected did:method:identifier)");
      setProfile(null);
      return;
    }
    setError("");
    setLoading(true);
    try {
      const p = await api.didProfile(did);
      setProfile(p);
      if (!p.found) setError("DID not found on any observed node");
    } catch {
      setError("lookup failed");
      setProfile(null);
    } finally {
      setLoading(false);
    }
  };

  useImperativeHandle(ref, () => ({
    inspect: (did) => {
      setValue(did);
      // Scroll into view, then run lookup
      const el = document.getElementById("did-explorer");
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      inspect(did);
    },
  }));

  useEffect(() => {
    // Pull a sensible default DID once trending loads — gives users something
    // to click into instantly without having to paste anything.
    let on = true;
    api
      .trending()
      .then((d) => {
        const top = d?.top_owners?.[0]?.did;
        if (on && top && !value && !profile) {
          setValue(top);
          inspect(top);
        }
      })
      .catch(() => {});
    return () => {
      on = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <section
      id="did-explorer"
      className="relative border-b border-ink-200 py-16 md:py-24"
      data-testid="did-explorer-section"
    >
      <div className="max-w-[1400px] mx-auto px-6">
        <div className="mb-6">
          <div className="overline mb-3">// chapter 07 · did explorer</div>
          <h2 className="headline text-haze-100 text-4xl md:text-6xl">
            Inspect any
            <br />
            <span className="text-beam">decentralized identity.</span>
          </h2>
          <p className="text-haze-400 text-sm mt-3 max-w-xl">
            Paste a <code className="font-mono text-haze-200">did:key:…</code>{" "}
            or click any DID anywhere on this page to see its agent record,
            owned repos, and which nodes it's known on.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            inspect(value.trim());
          }}
          className="flex gap-2 mb-6 max-w-3xl"
          data-testid="did-explorer-form"
        >
          <div className="flex-1 flex items-center border border-ink-200 bg-ink-100/40 focus-within:border-beam">
            <Search size={14} className="ml-3 text-haze-400" />
            <input
              ref={inputRef}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="did:key:z6Mk…"
              className="flex-1 bg-transparent px-3 py-2.5 outline-none font-mono text-xs text-haze-100 placeholder:text-haze-500"
              data-testid="did-explorer-input"
              spellCheck={false}
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2.5 border border-beam text-beam hover:bg-beam/10 font-mono text-[10px] uppercase tracking-[0.18em]"
            data-testid="did-explorer-submit"
            disabled={loading}
          >
            {loading ? "scanning…" : "inspect"}
          </button>
        </form>

        {error && (
          <div
            className="gp-card-flat px-4 py-3 mb-6 font-mono text-[11px] text-signal-warn"
            data-testid="did-explorer-error"
          >
            ! {error}
          </div>
        )}

        {profile && profile.found && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22 }}
            className="grid grid-cols-1 lg:grid-cols-3 gap-6"
            data-testid="did-explorer-result"
          >
            <div className="gp-card-flat p-5 lg:col-span-1">
              <div className="overline mb-2">// identity</div>
              <button
                className="truncate-did text-haze-100 hover:text-beam text-left text-sm font-mono break-all"
                onClick={async () => {
                  if (await copy(profile.did)) toast.success("DID copied");
                }}
                data-testid="did-explorer-did"
                title={profile.did}
              >
                {profile.did}
              </button>

              <div className="grid grid-cols-2 gap-4 mt-5">
                <Field
                  label="trust"
                  value={profile.agent?.trust_score?.toFixed(3) ?? "—"}
                />
                <Field
                  label="repos"
                  value={formatNumber(profile.repo_count)}
                />
                <Field
                  label="registered"
                  value={timeAgo(profile.agent?.registered_at)}
                />
                <Field
                  label="last seen"
                  value={timeAgo(profile.agent?.last_seen)}
                />
              </div>

              <div className="mt-5">
                <div className="overline mb-2">// known on</div>
                <div className="flex flex-wrap gap-2">
                  {profile.seen_on_nodes.length === 0 && (
                    <span className="font-mono text-[11px] text-haze-500">
                      no agent record · only owns repos
                    </span>
                  )}
                  {profile.seen_on_nodes.map((n) => (
                    <span
                      key={n}
                      className="gp-chip text-haze-200 border-ink-300"
                    >
                      <span className="live-dot scale-75" /> {n}
                    </span>
                  ))}
                </div>
              </div>

              {profile.capabilities.length > 0 && (
                <div className="mt-5">
                  <div className="overline mb-2 flex items-center gap-1">
                    <Sparkles size={11} className="text-beam" /> capabilities
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {profile.capabilities.map((c) => (
                      <span
                        key={c}
                        className="gp-chip text-beam border-beam/40"
                      >
                        {c}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="gp-card-flat lg:col-span-2" data-testid="did-explorer-repos">
              <div className="px-4 py-2 bg-ink-100/40 border-b border-ink-200 text-[10px] uppercase tracking-[0.2em] text-haze-400 font-mono flex items-center justify-between">
                <span>owned repos</span>
                <span className="text-haze-500">
                  {profile.repos.length} / {profile.repo_count}
                </span>
              </div>
              <div className="divide-y divide-ink-200 max-h-[420px] overflow-y-auto">
                {profile.repos.length === 0 && (
                  <div className="px-6 py-10 text-center font-mono text-xs text-haze-500">
                    this DID owns no public repos on observed nodes
                  </div>
                )}
                {profile.repos.map((r, i) => (
                  <div
                    key={r.id}
                    className="grid grid-cols-12 px-4 py-2.5 items-center font-mono text-[11px] hover:bg-ink-100/30"
                    data-testid={`did-repo-${i}`}
                  >
                    <div className="col-span-4 text-haze-100 truncate" title={r.name}>
                      {r.name}
                    </div>
                    <div
                      className="col-span-4 text-haze-400 truncate"
                      title={r.description}
                    >
                      {r.description || "—"}
                    </div>
                    <div className="col-span-2 text-haze-500 truncate">
                      {r.source_node}
                    </div>
                    <div className="col-span-1 text-right text-haze-400">
                      {timeAgo(r.updated_at)}
                    </div>
                    <div className="col-span-1 flex justify-end gap-1.5">
                      <button
                        className="p-1 text-haze-400 hover:text-beam"
                        title="copy clone url"
                        onClick={async () => {
                          if (await copy(r.clone_url))
                            toast.success("clone url copied");
                        }}
                      >
                        <Copy size={12} />
                      </button>
                      <a
                        href={r.clone_url}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1 text-haze-400 hover:text-beam"
                        title="open"
                      >
                        <ExternalLink size={12} />
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </section>
  );
});

function Field({ label, value }) {
  return (
    <div>
      <div className="overline">{label}</div>
      <div className="font-mono text-sm text-haze-100 mt-1">{value}</div>
    </div>
  );
}

export default DidExplorer;
