export type Unsubscribe = () => Promise<void> | void;
export type Listener = (price: string) => void;

export interface PriceProvider {

  subscribe(ticker: string, onPrice: Listener): Promise<Unsubscribe>;

  shutdown(): Promise<void>;
}
