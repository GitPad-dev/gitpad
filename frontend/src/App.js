import { useCallback, useEffect, useRef, useState } from "react";
import "@/App.css";
import { Toaster } from "sonner";

import Header from "./components/Header";
import Hero from "./components/Hero";
import OverviewStats from "./components/OverviewStats";
import CosmicMap from "./components/CosmicMap";
import RepoBrowser from "./components/RepoBrowser";
import AgentList from "./components/AgentList";
import PeerInspector from "./components/PeerInspector";
import NodePanel from "./components/NodePanel";
import Bookmarks from "./components/Bookmarks";
import Footer from "./components/Footer";
import PulseFeed from "./components/PulseFeed";
import TrendingPanel from "./components/TrendingPanel";
import DidExplorer from "./components/DidExplorer";
import { api } from "./lib/api";

function jumpTo(id) {
  const target = id === "hero" ? document.body : document.getElementById(id);
  if (!target) return;
  if (id === "hero") {
    window.scrollTo({ top: 0, behavior: "smooth" });
  } else {
    target.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

function App() {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [bookmarks, setBookmarks] = useState([]);
  const didExplorerRef = useRef(null);

  const inspectDid = useCallback((did) => {
    if (didExplorerRef.current) didExplorerRef.current.inspect(did);
  }, []);

  const loadOverview = useCallback(() => {
    api
      .overview()
      .then((d) => setOverview(d))
      .catch(() => setOverview(null))
      .finally(() => setLoading(false));
  }, []);

  const loadBookmarks = useCallback(() => {
    api
      .bookmarks()
      .then((d) => setBookmarks(Array.isArray(d) ? d : []))
      .catch(() => setBookmarks([]));
  }, []);

  useEffect(() => {
    loadOverview();
    loadBookmarks();
    const t = setInterval(loadOverview, 20000); // 20s pulse
    return () => clearInterval(t);
  }, [loadOverview, loadBookmarks]);

  const live = overview && overview.nodes_online > 0;
  const online = overview?.nodes_online ?? 0;
  const total = overview?.nodes_total ?? 3;

  return (
    <div className="App min-h-screen text-haze-100" data-testid="app-root">
      <Toaster
        position="bottom-right"
        toastOptions={{
          style: {
            background: "#0A0A0F",
            color: "#F8FAFC",
            border: "1px solid #1A1A24",
            fontFamily: "JetBrains Mono, monospace",
            fontSize: "12px",
            borderRadius: 0,
          },
        }}
      />

      <Header
        live={live}
        online={online}
        total={total}
        onJump={jumpTo}
      />

      <Hero
        overview={overview}
        onLaunch={() => jumpTo("mission")}
        onScroll={jumpTo}
      />

      <OverviewStats overview={overview} loading={loading} />

      <CosmicMap overview={overview} />

      <PulseFeed onInspectDid={inspectDid} />

      <RepoBrowser
        bookmarkRefs={bookmarks}
        onBookmarkChange={loadBookmarks}
      />

      <AgentList
        bookmarkRefs={bookmarks}
        onBookmarkChange={loadBookmarks}
      />

      <TrendingPanel onInspectDid={inspectDid} />

      <DidExplorer ref={didExplorerRef} />

      <PeerInspector />

      <NodePanel overview={overview} />

      <Bookmarks items={bookmarks} onChange={loadBookmarks} />

      <Footer />
    </div>
  );
}

export default App;
