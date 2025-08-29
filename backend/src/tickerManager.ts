import { chromium, Browser, Page } from "playwright";

export class TickerManager {
  private browser: Browser | null = null;
  private pages: Map<string, Page> = new Map();

  async getBrowser(): Promise<Browser> {
    if (!this.browser) {
      this.browser = await chromium.launch({ headless: false, slowMo: 50 });
      console.log("Playwright browser started");
    }
    return this.browser;
  }

  async openPage(ticker: string, url: string): Promise<Page> {
  const browser = await this.getBrowser();
  if (this.pages.has(ticker)) {
    console.log(`[BE] Reusing existing page for ${ticker}`);
    return this.pages.get(ticker)!;
  }
  const page = await browser.newPage();
  await page.goto(url, { waitUntil: "domcontentloaded" });
  this.pages.set(ticker, page);
  console.log(`[BE] Opened TradingView for ${ticker}`);
  return page;
}


  async closePage(ticker: string) {
    const page = this.pages.get(ticker);
    if (page && !page.isClosed()) {
      await page.close();
      console.log(`[BE] Closed page for ${ticker}`);
    }
    this.pages.delete(ticker);
  }

  async shutdown() {
    for (const [ticker, page] of this.pages) {
      if (!page.isClosed()) await page.close();
    }
    this.pages.clear();
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
      console.log("Playwright browser closed");
    }
  }
}
