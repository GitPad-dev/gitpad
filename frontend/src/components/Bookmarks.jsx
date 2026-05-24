import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Bookmark, Trash2, GitBranch, Bot } from "lucide-react";
import { api } from "../lib/api";
import { timeAgo, truncateDid, copy } from "../lib/format";
import { toast } from "sonner";

export default function Bookmarks({ items, onChange }) {
  return (
    <section
      id="bookmarks"
      className="relative border-b border-ink-200 py-16 md:py-24"
      data-testid="bookmarks-section"
    >
      <div className="max-w-[1400px] mx-auto px-6">
        <div className="flex items-end justify-between mb-8 gap-6 flex-wrap">
          <div>
            <div className="overline mb-3">// chapter 07 · watchlist</div>
            <h2 className="headline text-haze-100 text-4xl md:text-6xl">
              Your private
              <br />
              <span className="text-beam">orbit log.</span>
            </h2>
          </div>
          <div className="font-mono text-xs text-haze-400 max-w-md">
            Pinned to your browser. No accounts, no passwords — your
            watchlist lives under a stable client id.
          </div>
        </div>

        {items.length === 0 ? (
          <div className="gp-card-flat p-10 text-center" data-testid="bookmarks-empty">
            <Bookmark size={28} className="text-beam mx-auto mb-3" />
            <div className="font-display font-bold text-haze-100 text-xl mb-2">
              your log is empty
            </div>
            <div className="font-mono text-xs text-haze-400">
              save a repo or agent to start tracking the universe.
            </div>
          </div>
        ) : (
          <div
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-0 border border-ink-200"
            data-testid="bookmarks-list"
          >
            <AnimatePresence>
              {items.map((b, i) => (
                <motion.div
                  key={b.id}
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.2 }}
                  className="p-5 border-r border-b border-ink-200 group hover:bg-ink-100/30"
                  data-testid={`bookmark-${b.id}`}
                >
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 grid place-items-center border border-beam/40 bg-beam/5 shrink-0">
                        {b.kind === "repo" ? (
                          <GitBranch size={13} className="text-beam" />
                        ) : (
                          <Bot size={13} className="text-beam" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="font-mono text-sm text-haze-100 truncate">
                          {b.label}
                        </div>
                        <div className="overline text-[9px] text-haze-400">
                          {b.kind} · saved {timeAgo(b.created_at)}
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={async () => {
                        try {
                          await api.deleteBookmark(b.id);
                          toast.success("removed");
                          onChange?.();
                        } catch (e) {
                          toast.error("failed to remove");
                        }
                      }}
                      className="w-7 h-7 grid place-items-center border border-ink-200 text-haze-400 hover:text-signal-alert hover:border-signal-alert transition-colors"
                      data-testid={`bookmark-remove-${b.id}`}
                      title="remove"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>

                  {b.kind === "repo" && b.payload?.description && (
                    <div className="font-mono text-[11px] text-haze-400 mb-3 line-clamp-2">
                      {b.payload.description}
                    </div>
                  )}

                  {b.kind === "repo" && b.payload?.clone_url && (
                    <button
                      onClick={async () => {
                        if (await copy(b.payload.clone_url))
                          toast.success("clone url copied");
                      }}
                      className="w-full text-left gp-btn gp-btn-soft text-[10px]"
                      data-testid={`bookmark-copy-${b.id}`}
                    >
                      copy clone url
                    </button>
                  )}

                  {b.kind === "agent" && (
                    <div className="space-y-2">
                      <div className="overline text-[9px]">DID</div>
                      <button
                        onClick={async () => {
                          if (await copy(b.ref_id))
                            toast.success("DID copied");
                        }}
                        className="font-mono text-[11px] text-haze-300 truncate-did hover:text-beam text-left w-full"
                      >
                        {truncateDid(b.ref_id, 14, 8)}
                      </button>
                      {b.payload?.trust_score !== undefined && (
                        <div className="flex items-center justify-between font-mono text-[10px] text-haze-400">
                          <span className="overline text-[9px]">trust</span>
                          <span className="text-beam num">
                            {Number(b.payload.trust_score).toFixed(2)}
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>
    </section>
  );
}
