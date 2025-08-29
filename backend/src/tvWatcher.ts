import { chromium, Browser, BrowserContext, Page } from "playwright";

type Unsubscribe = () => Promise<void> | void;
type Listener = (price: string) => void;

interface TickerEntry {
  page: Page;
  listeners: Set<Listener>;
  stopObserver?: () => Promise<void>;
}

export class TradingViewWatcher {
  private browser?: Browser;
  private context?: BrowserContext;
  private tickers = new Map<string, TickerEntry>();

  private async ensureBrowser() {
  if (!this.browser) {
    const headless = !!process.env.HEADLESS;

    this.browser = await chromium.launch({
      headless,
      args: headless
        ? [
          ]
        : [
            "--start-minimized",
            "--disable-notifications",
            "--mute-audio",
            "--no-first-run",
            "--no-default-browser-check",
          ],
    });

    this.context = await this.browser.newContext({
      viewport: { width: 1280, height: 900 },
    });
  }
}


  async subscribe(tickerRaw: string, onPrice: Listener): Promise<Unsubscribe> {
    const ticker = tickerRaw.trim().toUpperCase();
    if (!ticker) throw new Error("ticker is required");

    await this.ensureBrowser();

    let entry = this.tickers.get(ticker);
    if (!entry) {
      const page = await this.context!.newPage();


      try {

        await page.evaluate(() => (window as any).blur?.());
      } catch {}

      const url = `https://www.tradingview.com/symbols/${encodeURIComponent(
        ticker
      )}/?exchange=BINANCE`;
      console.log(`[TV] Opening ${url}`);
      await page.goto(url, { waitUntil: "domcontentloaded" });

      const selectorCandidates = [
        '[data-qa="tv-symbol-price-quote__value"]',
        '.tv-symbol-price-quote__value',
        '[data-symbol-last]',
        '[data-ticker-last]',
        'div[data-qa="tv-symbol-price-quote"] span',
      ];

      await page.exposeFunction("__pushPrice", (p: string) => {
        for (const cb of entry!.listeners) cb(p);
      });

      await page.evaluate((selectors: string[]) => {

        const push = (window as any).__pushPrice as (p: string) => void;

        function findPriceEl(): HTMLElement | null {
          for (const s of selectors) {
            const el = document.querySelector(s) as HTMLElement | null;
            if (el && el.textContent && el.textContent.trim()) return el;
          }
          return null;
        }

        const priceEl = findPriceEl();
        const target = (priceEl ?? document.body) as HTMLElement;

        const read = () =>
          (priceEl ? priceEl.textContent : target?.textContent || "")
            ?.toString()
            .trim() ?? "";

        const obs = new MutationObserver(() => {
          const txt = read();
          if (txt) push(txt);
        });

        obs.observe(target, { characterData: true, childList: true, subtree: true });

        const first = read();
        if (first) push(first);

        (window as any).__priceObserver = obs;
      }, selectorCandidates);

      entry = {
        page,
        listeners: new Set<Listener>(),
        stopObserver: async () => {
          try {
            await page.evaluate(() => {

              (window as any).__priceObserver?.disconnect?.();
            });
          } catch {}
        },
      };

      this.tickers.set(ticker, entry);
    }

    entry.listeners.add(onPrice);

    return async () => {
      entry!.listeners.delete(onPrice);
      if (entry!.listeners.size === 0) {
        try {
          await entry!.stopObserver?.();
          await entry!.page.close();
        } finally {
          this.tickers.delete(ticker);
          console.log(`[TV] Closed ${ticker} page (no listeners)`);
        }
      }
    };
  }

  async shutdown() {
    for (const [t, entry] of this.tickers) {
      try {
        await entry.stopObserver?.();
        await entry.page.close();
      } catch {}
      this.tickers.delete(t);
    }
    await this.context?.close().catch(() => {});
    await this.browser?.close().catch(() => {});
    this.context = undefined;
    this.browser = undefined;
  }
}
