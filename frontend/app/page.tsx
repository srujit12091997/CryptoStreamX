"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { getClient } from "../lib/client";
import type { PriceUpdate } from "../../gen/pluto_pb";

type Status = "connecting" | "live" | "stopped";
type StreamCtrl = { abort: AbortController; running: boolean };
type Prices = Record<string, string>;
type Statuses = Record<string, Status>;

const tidy = (s: string) => s.trim().toUpperCase();
const STORAGE_KEY = "pluto.tickers";

export default function Page() {
  const client = useMemo(getClient, []);
  const [input, setInput] = useState("");
  const [prices, setPrices] = useState<Prices>({});
  const [status, setStatus] = useState<Statuses>({});
  const [lastPrices, setLastPrices] = useState<Record<string, number>>({});
  const [flash, setFlash] = useState<Record<string, "up" | "down" | null>>({});
  const streams = useRef<Record<string, StreamCtrl>>({});

  useEffect(() => {
    try {
      const saved: string[] = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      if (Array.isArray(saved)) {
        for (const t of saved) addTicker(t);
      }
    } catch {}
  }, []);

  useEffect(() => {
    const list = Object.keys(prices).sort((a, b) => a.localeCompare(b));
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  }, [prices]);

  async function addTicker(raw: string) {
    const ticker = tidy(raw);
    if (!ticker) return;

    if (streams.current[ticker]?.running) return;

    setStatus((s) => ({ ...s, [ticker]: "connecting" }));
    setPrices((p) => (ticker in p ? p : { ...p, [ticker]: "" }));

    const abort = new AbortController();
    streams.current[ticker] = { abort, running: true };

    (async () => {
      try {
        const stream = client.streamPrices({ ticker }, { signal: abort.signal });
        for await (const msg of stream as AsyncIterable<PriceUpdate>) {
          const newPrice = Number(msg.price);
          setStatus((s) => ({ ...s, [ticker]: "live" }));
          setPrices((p) => ({ ...p, [msg.ticker]: msg.price }));

          setFlash((f) => {
            const prev = lastPrices[msg.ticker];
            let dir: "up" | "down" | null = null;
            if (prev !== undefined) {
              if (newPrice > prev) dir = "up";
              else if (newPrice < prev) dir = "down";
            }
            setLastPrices((lp) => ({ ...lp, [msg.ticker]: newPrice }));
            if (dir) {
              setTimeout(() => {
                setFlash((f2) => ({ ...f2, [msg.ticker]: null }));
              }, 500);
            }
            return { ...f, [msg.ticker]: dir };
          });
        }
      } catch (err: any) {
        if (err?.name === "AbortError") {
          console.log(`[FE] ${ticker} aborted`);
        } else {
          console.error(`[FE] ${ticker} stream error`, err);
        }
      } finally {
        delete streams.current[ticker];
        setStatus((s) => ({ ...s, [ticker]: "stopped" }));
      }
    })();
  }

  function removeTicker(raw: string) {
    const ticker = tidy(raw);
    streams.current[ticker]?.abort.abort();
    delete streams.current[ticker];
    setPrices(({ [ticker]: _drop, ...rest }) => rest);
    setStatus(({ [ticker]: _drop, ...rest }) => rest);
    setLastPrices(({ [ticker]: _drop, ...rest }) => rest);
    setFlash(({ [ticker]: _drop, ...rest }) => rest);
  }

  const sortedTickers = Object.keys(prices).sort((a, b) => a.localeCompare(b));

  return (
    <main style={{ padding: 24, maxWidth: 720, margin: "0 auto", fontFamily: "Inter, system-ui, sans-serif" }}>
      <h2 style={{ marginBottom: 16 }}>Streaming Prices</h2>

      {/* Add box */}
      <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ticker (e.g., BTCUSD)"
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              addTicker(input);
              setInput("");
            }
          }}
          style={{ flex: 1, padding: "10px 12px", border: "1px solid #ddd", borderRadius: 8 }}
        />
        <button
          onClick={() => { addTicker(input); setInput(""); }}
          style={{ padding: "10px 16px", borderRadius: 8, border: "1px solid #111", background: "#111", color: "white" }}
        >
          Add
        </button>
      </div>

      {/* List */}
      {sortedTickers.length === 0 ? (
        <p>Nothing yet — add a ticker above.</p>
      ) : (
        <div style={{ display: "grid", gap: 8 }}>
          {sortedTickers.map((t) => (
            <div key={t}
              style={{
                display: "grid",
                gridTemplateColumns: "1fr auto 120px 32px",
                alignItems: "center",
                padding: "12px 14px",
                border: "1px solid #eee",
                borderRadius: 12,
                boxShadow: "0 1px 2px rgba(0,0,0,0.04)",
              }}
            >
              <strong>{t}</strong>

              {/* Live price */}
              <div
                style={{
                  justifySelf: "end",
                  minWidth: 120,
                  textAlign: "right",
                  fontWeight: 500,
                  color: flash[t] === "up" ? "green" : flash[t] === "down" ? "red" : "inherit",
                  transition: "color 0.3s",
                }}
              >
                {status[t] === "connecting" ? (
                  <span style={{ opacity: 0.6 }}>…</span>
                ) : prices[t] ? (
                  `${Number(prices[t]).toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })} USD`
                ) : (
                  "—"
                )}
              </div>

              {/* Status pill */}
              <div
                title={status[t]}
                style={{
                  justifySelf: "end",
                  padding: "2px 8px",
                  borderRadius: 999,
                  fontSize: 12,
                  border: "1px solid #ddd",
                  background: status[t] === "live" ? "#eaffea" : status[t] === "connecting" ? "#fffbe6" : "#fff0f0",
                }}
              >
                {status[t] === "live" ? "live" : status[t] === "connecting" ? "connecting…" : "stopped"}
              </div>

              <button
                aria-label={`Remove ${t}`}
                onClick={() => removeTicker(t)}
                style={{ marginLeft: 8, width: 28, height: 28, borderRadius: 8, border: "1px solid #ddd", background: "#fafafa" }}
                title="Remove"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
