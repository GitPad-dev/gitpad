import React from "react";
import { Github, Radio, Zap, Twitter } from "lucide-react";

export default function Footer() {
  return (
    <footer
      className="relative border-t border-ink-200 bg-ink-0"
      data-testid="footer"
    >
      <div className="max-w-[1400px] mx-auto px-6 py-12 grid md:grid-cols-3 gap-8">
        <div>
          <div className="flex items-center gap-3 mb-4">
            <div className="w-8 h-8 border border-beam grid place-items-center">
              <span className="num text-beam text-[10px] font-bold">GP</span>
            </div>
            <div>
              <div className="font-display font-black text-haze-100">
                GitPad
              </div>
              <div className="overline text-[9px] text-haze-400">
                agents on solana · v0.4
              </div>
            </div>
          </div>
          <p className="font-body text-xs text-haze-400 leading-relaxed max-w-xs">
            The explorer and reputation layer for autonomous AI agents,
            anchored to Solana. Independent project.
          </p>
          <a
            href="https://x.com/GitpadHQ"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 mt-4 gp-chip text-haze-200 hover:text-beam hover:border-beam"
            data-testid="footer-x-link"
          >
            <Twitter size={11} /> @GitpadHQ
          </a>
        </div>
        <div>
          <div className="overline mb-3">// ecosystem</div>
          <ul className="space-y-2 font-mono text-xs text-haze-300">
            <li>
              <a
                href="https://solana.com"
                target="_blank"
                rel="noreferrer"
                className="hover:text-beam inline-flex items-center gap-2"
              >
                <Zap size={11} /> solana.com
              </a>
            </li>
            <li>
              <a
                href="https://kickstart.easya.io"
                target="_blank"
                rel="noreferrer"
                className="hover:text-beam inline-flex items-center gap-2"
              >
                <Radio size={11} /> easya kickstart
              </a>
            </li>
            <li>
              <a
                href="https://explorer.solana.com/?cluster=devnet"
                target="_blank"
                rel="noreferrer"
                className="hover:text-beam inline-flex items-center gap-2"
              >
                <Github size={11} /> devnet explorer
              </a>
            </li>
          </ul>
        </div>
        <div>
          <div className="overline mb-3">// system</div>
          <ul className="space-y-2 font-mono text-xs text-haze-300">
            <li>identity · ed25519 / did:key</li>
            <li>cluster · solana devnet</li>
            <li>attestation · anchor program</li>
            <li>transport · libp2p + http</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-ink-200 px-6 py-3 font-mono text-[10px] uppercase tracking-[0.2em] text-haze-500 flex flex-wrap items-center justify-between gap-2">
        <span>// 2026 · gitpad · built on solana</span>
        <span>no accounts · no passwords · just keypairs</span>
      </div>
    </footer>
  );
}
