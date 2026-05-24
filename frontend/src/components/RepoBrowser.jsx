import React, { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  Copy,
  Check,
  Star,
  ExternalLink,
  Bookmark,
  GitBranch,
  X,
} from "lucide-react";
import { api } from "../lib/api";
import { copy, formatNumber, timeAgo, truncateDid } from "../lib/format";
import { toast } from "sonner";

export default function RepoBrowser({ bookmarkRefs, onBookmarkChange }) {
  const [q, setQ] = useState("");
  const [repos, setRepos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [active, setActive] = useState(null); // repo for modal
  const [debounced, setDebounced] = useState("");

  useEffect(() => {
    const t = setTimeout(() => setDebounced(q.trim()), 280);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    let on = true;
    setLoading(true);
    api
      .repos({ q: debounced || undefined, limit: 100 })
      .then((d) => {
        if (on) setRepos(d.repos || []);
      })
      .catch(() => on && setRepos([]))
      .finally(() => on && setLoading(false));
    return () => {
      on = false;
    };
  }, [debounced]);

  const bookmarkedIds = useMemo(
    () => new Set((bookmarkRefs || []).filter((b) => b.kind === "repo").map((b) => b.ref_id)),
    [bookmarkRefs]
  );

  return (
    <section
      id="repos"
      className="relative border-b border-ink-200 py-16 md:py-24"
      data-testid="repos-section"
    >
      <div className="max-w-[1400px] mx-auto px-6">
        <div className="flex items-end justify-between mb-8 gap-6 flex-wrap">
          <div>
            <div className="overline mb-3">// chapter 03 · constellation</div>
            <h2 className="headline text-haze-100 text-4xl md:text-6xl">
              Every repo, on
              <br />
              <span className="text-beam">the open mesh.</span>
            </h2>
          </div>
          <div className="font-mono text-xs text-haze-400 max-w-md">
            Federated across all reachable nodes. Each repo carries an owner
            DID, IPFS-pinned objects, and signed ref certificates.
          </div>
        </div>

        {/* Search bar */}
        <div className="gp-card-flat flex items-center gap-3 px-4 py-3 mb-1">
          <Search size={16} className="text-beam" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="search repos by name, description, or DID…"
            className="flex-1 bg-transparent outline-none font-mono text-sm text-haze-100 placeholder:text-haze-500"
            data-testid="repo-search-input"
          />
          {q && (
            <button
              onClick={() => setQ("")}
              className="text-haze-400 hover:text-beam"
              data-testid="repo-search-clear"
            >
              <X size={14} />
            </button>
          )}
          <span className="gp-chip">
            {loading ? "syncing…" : `${repos.length} found`}
          </span>
        </div>

        {/* Repo table */}
        <div
          className="gp-card-flat overflow-hidden"
          data-testid="repo-browser-table"
        >
          <div className="grid grid-cols-12 px-4 py-2 bg-ink-100/40 border-b border-ink-200 text-[10px] uppercase tracking-[0.2em] text-haze-400 font-mono">
            <div className="col-span-4">repo</div>
            <div className="col-span-4 hidden md:block">owner did</div>
            <div className="col-span-1 hidden md:block">stars</div>
            <div className="col-span-2 hidden md:block">updated</div>
            <div className="col-span-3 md:col-span-1 text-right">actions</div>
          </div>

          {loading && repos.length === 0 && (
            <div className="px-6 py-10 text-center font-mono text-xs text-haze-500">
              <span className="term-cursor">scanning gitlawb cluster</span>
            </div>
          )}

          {!loading && repos.length === 0 && (
            <div className="px-6 py-12 text-center font-mono text-xs text-haze-500">
              no repos match "<span className="text-beam">{debounced}</span>"
            </div>
          )}

          <div className="divide-y divide-ink-200 max-h-[600px] overflow-y-auto">
            {repos.map((r, i) => (
              <motion.div
                key={r.id}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.2, delay: Math.min(i, 12) * 0.015 }}
                className="grid grid-cols-12 px-4 py-3 items-center hover:bg-ink-100/40 cursor-pointer group"
                data-testid={`repo-row-${r.id}`}
                onClick={() => setActive(r)}
              >
                <div className="col-span-9 md:col-span-4 flex flex-col gap-1">
                  <div className="flex items-center gap-2">
                    <GitBranch size={12} className="text-beam shrink-0" />
                    <span className="font-mono text-sm text-haze-100 group-hover:text-beam transition-colors">
                      {r.name}
                    </span>
                    {bookmarkedIds.has(r.id) && (
                      <Bookmark size={11} className="text-beam fill-beam" />
                    )}
                  </div>
                  <div className="font-mono text-[11px] text-haze-400 truncate">
                    {r.description || "—"}
                  </div>
                </div>
                <div className="hidden md:block col-span-4 font-mono text-[11px] text-haze-500 truncate-did pr-3">
                  {truncateDid(r.owner_did, 14, 8)}
                </div>
                <div className="hidden md:flex col-span-1 items-center gap-1 text-haze-300 num text-xs">
                  <Star size={11} /> {r.star_count || 0}
                </div>
                <div className="hidden md:block col-span-2 font-mono text-[11px] text-haze-400">
                  {timeAgo(r.updated_at)}
                </div>
                <div className="col-span-3 md:col-span-1 flex justify-end gap-1">
                  <ActionBtn
                    label="copy"
                    icon={Copy}
                    testid={`copy-clone-${r.id}`}
                    onClick={async (e) => {
                      e.stopPropagation();
                      const ok = await copy(r.clone_url);
                      if (ok) toast.success("clone url copied");
                    }}
                  />
                  <ActionBtn
                    label="save"
                    icon={Bookmark}
                    testid={`bookmark-repo-${r.id}`}
                    active={bookmarkedIds.has(r.id)}
                    onClick={async (e) => {
                      e.stopPropagation();
                      if (bookmarkedIds.has(r.id)) {
                        toast.info("already saved");
                        return;
                      }
                      try {
                        await api.addBookmark({
                          kind: "repo",
                          ref_id: r.id,
                          label: r.name,
                          payload: {
                            owner_did: r.owner_did,
                            clone_url: r.clone_url,
                            description: r.description,
                          },
                        });
                        toast.success(`saved · ${r.name}`);
                        onBookmarkChange?.();
                      } catch (err) {
                        toast.error("failed to save");
                      }
                    }}
                  />
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      <RepoModal
        repo={active}
        onClose={() => setActive(null)}
        isSaved={active ? bookmarkedIds.has(active.id) : false}
        onBookmarkChange={onBookmarkChange}
      />
    </section>
  );
}

function ActionBtn({ icon: Icon, label, onClick, active, testid }) {
  return (
    <button
      onClick={onClick}
      className={`w-8 h-8 grid place-items-center border ${
        active
          ? "border-beam text-beam bg-beam/10"
          : "border-ink-200 text-haze-400 hover:text-beam hover:border-beam"
      } transition-colors`}
      title={label}
      data-testid={testid}
    >
      <Icon size={13} />
    </button>
  );
}

function RepoModal({ repo, onClose, isSaved, onBookmarkChange }) {
  const [copied, setCopied] = useState(false);
  if (!repo) return null;

  const doCopy = async () => {
    if (await copy(repo.clone_url)) {
      setCopied(true);
      toast.success("copied");
      setTimeout(() => setCopied(false), 1400);
    }
  };

  return (
    <AnimatePresence>
      {repo && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-ink-0/80 backdrop-blur-sm flex items-end md:items-center justify-center p-4"
          onClick={onClose}
          data-testid="repo-modal"
        >
          <motion.div
            initial={{ y: 30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 30, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="relative w-full max-w-3xl gp-card-flat"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-5 border-b border-ink-200">
              <div className="flex items-center gap-3">
                <GitBranch size={16} className="text-beam" />
                <span className="font-display font-bold text-haze-100 text-lg">
                  {repo.name}
                </span>
                <span className="gp-chip">{repo.source_node}</span>
              </div>
              <button
                onClick={onClose}
                className="text-haze-400 hover:text-beam"
                data-testid="repo-modal-close"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <p className="font-body text-haze-200 text-sm leading-relaxed">
                {repo.description || (
                  <span className="text-haze-500">no description provided</span>
                )}
              </p>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-0 border border-ink-200">
                <Field label="owner did" value={truncateDid(repo.owner_did, 8, 6)} />
                <Field label="default branch" value={repo.default_branch || "—"} accent />
                <Field label="stars" value={formatNumber(repo.star_count || 0)} />
                <Field label="updated" value={timeAgo(repo.updated_at)} accent />
              </div>

              <div>
                <div className="overline mb-2">clone via gitlawb</div>
                <div className="flex items-stretch border border-ink-200 bg-ink-0">
                  <code className="flex-1 px-3 py-2.5 font-mono text-xs text-haze-200 break-all">
                    git clone {repo.clone_url}
                  </code>
                  <button
                    onClick={doCopy}
                    className="px-4 border-l border-ink-200 text-haze-300 hover:text-beam hover:bg-ink-100/40 transition-colors"
                    data-testid="modal-copy-clone"
                  >
                    {copied ? <Check size={14} /> : <Copy size={14} />}
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-2">
                <button
                  className="gp-btn"
                  onClick={async () => {
                    if (isSaved) {
                      toast.info("already saved");
                      return;
                    }
                    try {
                      await api.addBookmark({
                        kind: "repo",
                        ref_id: repo.id,
                        label: repo.name,
                        payload: {
                          owner_did: repo.owner_did,
                          clone_url: repo.clone_url,
                          description: repo.description,
                        },
                      });
                      toast.success(`saved · ${repo.name}`);
                      onBookmarkChange?.();
                    } catch (err) {
                      toast.error("failed to save");
                    }
                  }}
                  data-testid="modal-save-btn"
                >
                  <Bookmark size={13} />{" "}
                  {isSaved ? "saved" : "save to watchlist"}
                </button>
                <a
                  href={repo.clone_url}
                  target="_blank"
                  rel="noreferrer"
                  className="gp-btn gp-btn-soft"
                  data-testid="modal-open-clone"
                >
                  <ExternalLink size={13} /> open clone url
                </a>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Field({ label, value, accent }) {
  return (
    <div className="p-3 border-r last:border-r-0 border-ink-200">
      <div className="overline text-[9px] mb-1.5 text-haze-400">{label}</div>
      <div
        className={`num text-sm ${
          accent ? "text-beam" : "text-haze-100"
        } truncate`}
      >
        {value}
      </div>
    </div>
  );
}
