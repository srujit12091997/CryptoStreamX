import { Listener, PriceProvider, Unsubscribe } from "./priceProvider";

type Entry = {
  listeners: Set<Listener>;
  stop?: () => void;
  price: number;
};

export class MockPriceProvider implements PriceProvider {
  private tickers = new Map<string, Entry>();

  async subscribe(raw: string, onPrice: Listener): Promise<Unsubscribe> {
    const ticker = raw.trim().toUpperCase();
    let entry = this.tickers.get(ticker);

    if (!entry) {
      const base =
        ticker.includes("BTC") ? 68000 :
        ticker.includes("ETH") ? 3500  :
        50 + Math.random() * 2000;

      entry = { listeners: new Set(), price: base };
      this.tickers.set(ticker, entry);


      const id = setInterval(() => {

        const delta = (Math.random() - 0.5) * (entry!.price * 0.0015);
        entry!.price = Math.max(0.01, entry!.price + delta);
        const txt = entry!.price.toFixed(2);
        for (const cb of entry!.listeners) cb(txt);
      }, 200);

      entry.stop = () => clearInterval(id as unknown as number);
    }

    entry.listeners.add(onPrice);

    return () => {
      entry!.listeners.delete(onPrice);
      if (entry!.listeners.size === 0) {
        entry!.stop?.();
        this.tickers.delete(ticker);
      }
    };
  }

  async shutdown(): Promise<void> {
    for (const [, e] of this.tickers) e.stop?.();
    this.tickers.clear();
  }
}
