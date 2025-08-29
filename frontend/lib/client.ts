import { createPromiseClient } from "@connectrpc/connect";
import { createConnectTransport } from "@connectrpc/connect-web";
import { PriceStream } from "../../gen/pluto_connect";

// One transport reused by the whole app
const transport = createConnectTransport({
  baseUrl: "http://localhost:4000/connect",
});

export function getClient() {
  return createPromiseClient(PriceStream, transport);
}
