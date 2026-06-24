import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API = `${BACKEND_URL}/api`;

// Stable per-browser client id for bookmark scoping
const CID_KEY = "gitpad:client-id";
export function getClientId() {
  let cid = localStorage.getItem(CID_KEY);
  if (!cid) {
    cid =
      "cid_" +
      Math.random().toString(36).slice(2, 10) +
      Date.now().toString(36);
    localStorage.setItem(CID_KEY, cid);
  }
  return cid;
}

export const http = axios.create({
  baseURL: API,
  timeout: 30000,
});
http.interceptors.request.use((config) => {
  config.headers = config.headers || {};
  config.headers["X-Client-Id"] = getClientId();
  return config;
});

export const api = {
  overview: () => http.get("/network/overview").then((r) => r.data),
  nodes: () => http.get("/network/nodes").then((r) => r.data),
  repos: (params = {}) =>
    http.get("/network/repos", { params }).then((r) => r.data),
  agents: (params = {}) =>
    http.get("/network/agents", { params }).then((r) => r.data),
  peers: (params = {}) =>
    http.get("/network/peers", { params }).then((r) => r.data),
  didRepos: (did) =>
    http.get(`/dids/${encodeURIComponent(did)}/repos`).then((r) => r.data),
  bookmarks: () => http.get("/bookmarks").then((r) => r.data),
  addBookmark: (body) => http.post("/bookmarks", body).then((r) => r.data),
  deleteBookmark: (id) => http.delete(`/bookmarks/${id}`).then((r) => r.data),
  pulse: (params = {}) =>
    http.get("/network/pulse", { params }).then((r) => r.data),
  trending: () => http.get("/network/trending").then((r) => r.data),
  didProfile: (did) =>
    http.get(`/dids/${encodeURIComponent(did)}/profile`).then((r) => r.data),
};
