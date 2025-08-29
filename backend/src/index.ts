import express from "express";
import cors from "cors";
import { ConnectRouter } from "@connectrpc/connect";
import { expressConnectMiddleware } from "@connectrpc/connect-express";
import { PriceStream } from "../../gen/pluto_connect";
import { StreamRequest, PriceUpdate } from "../../gen/pluto_pb";
import { TickerManager } from "./tickerManager";

const tickerManager = new TickerManager();

function routes(router: ConnectRouter) {
  router.service(PriceStream, {
    async *streamPrices(req: StreamRequest) {
      const ticker = (req.ticker || "").trim().toUpperCase();
      if (!ticker) throw new Error("ticker is required");

      const url = `https://www.tradingview.com/symbols/${ticker}/?exchange=BINANCE`;
      const page = await tickerManager.openPage(ticker, url);

      const priceLocator = page.locator("div[data-symbol-last], span[class*='last']");
      await priceLocator.first().waitFor({ timeout: 15000 });

      try {
        while (true) {
          if (page.isClosed()) break;

          const txt = await priceLocator.first().textContent();
          const price = txt?.replace(/,/g, "").trim();

          if (price && !isNaN(Number(price))) {
            const update = new PriceUpdate({ ticker, price});
            console.log(`[BE] ${ticker} → ${price}`);
            yield update;
          }

          await new Promise(r => setTimeout(r, 2000));
        }
      } finally {
        await tickerManager.closePage(ticker);
      }
    }
  });
  return router;
}

const app = express();
app.use(cors({ origin: true }));
app.use(express.json());
app.use("/connect", expressConnectMiddleware({ routes }));

const PORT = 4000;
app.listen(PORT, () => {
  console.log(`Backend RPC server running at http://localhost:${PORT}/connect`);
});

// Graceful shutdown
process.on("SIGINT", async () => {
  await tickerManager.shutdown();
  process.exit(0);
});
