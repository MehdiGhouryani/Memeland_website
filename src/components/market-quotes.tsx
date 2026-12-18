"use client";

import { useEffect, useState } from "react";
import type { Quotes } from "@/lib/market-quotes";

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export function MarketQuotes({ locale }: { locale: string }) {
  const [data, setData] = useState<Quotes & { stale: boolean } | null>(null);
  const fa = locale === "fa";
  useEffect(() => {
    const controller = new AbortController();
    let busy = false;
    async function read() {
      if (document.hidden || busy) return;
      busy = true;
      try {
        const response = await fetch("/api/market/quotes", {
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(8000)]),
          cache: "no-store", credentials: "omit",
        });
        setData(response.ok ? await response.json() : null);
      } catch {
        if (!controller.signal.aborted) setData(null);
      } finally {
        busy = false;
      }
    }
    void read();
    const interval = setInterval(read, 60000);
    document.addEventListener("visibilitychange", read);
    return () => {
      controller.abort();
      clearInterval(interval);
      document.removeEventListener("visibilitychange", read);
    };
  }, []);
  return (
    <section className="mb-4 text-center text-sm" aria-label={fa ? "قیمت به دلار" : "USD prices"}>
      <div className="flex flex-wrap gap-1" dir="ltr">
        {(["BTC", "ETH", "SOL"] as const).map(symbol => (
          <div className="grow max-w-full wrap-anywhere" key={symbol}><span className="muted text-xs">{symbol}</span>
            <div className="font-semibold tabular-nums">{data ? money.format(data.prices[symbol]) : "—"}</div>
          </div>
        ))}
      </div>
      <div className="muted mt-1 text-xs">
        {data?.stale && <strong>{fa ? "با تأخیر · " : "Delayed · "}</strong>}
        <a href="https://www.coinlore.com/" rel="noopener noreferrer" target="_blank">CoinLore</a>
        {" · "}{data ? <bdi>{new Date(data.at).toISOString().slice(11, 16)} UTC</bdi> : (fa ? "قیمت در دسترس نیست" : "Prices unavailable")}
      </div>
    </section>
  );
}
