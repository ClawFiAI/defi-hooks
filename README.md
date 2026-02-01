# DeFi Hooks

[![npm version](https://badge.fury.io/js/defi-hooks.svg)](https://www.npmjs.com/package/defi-hooks)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

React hooks for DeFi data - token prices, balances, and market data.

## Features

- 💰 Token price hooks
- 🔍 Token search
- 🔄 Auto-refresh polling
- 💾 Local storage state
- 📊 Format utilities

## Installation

```bash
npm install defi-hooks
```

## Quick Start

```tsx
import { useTokenPrice, formatPrice, formatChange } from 'defi-hooks';

function TokenCard({ address }: { address: string }) {
  const { data, loading, error } = useTokenPrice(address, 30000);

  if (loading) return <div>Loading...</div>;
  if (error) return <div>Error loading token</div>;
  if (!data) return null;

  return (
    <div>
      <h2>{data.symbol} - {data.name}</h2>
      <p>Price: {formatPrice(data.price)}</p>
      <p>24h: {formatChange(data.priceChange24h)}</p>
    </div>
  );
}
```

## Hooks

### useTokenPrice

Fetch single token price with optional auto-refresh.

```tsx
const { data, loading, error, refresh } = useTokenPrice(
  '0x...', // token address
  30000    // refresh interval (ms)
);
```

### useTokenPrices

Fetch multiple token prices.

```tsx
const { data, loading, error } = useTokenPrices(
  ['0x...', '0x...'],
  60000
);

// Access: data.get(address)
```

### useTokenSearch

Search tokens with debouncing.

```tsx
const { results, loading } = useTokenSearch(query, 300);
```

### usePolling

Generic polling hook.

```tsx
const { data, loading } = usePolling(
  () => fetchData(),
  5000,  // interval
  true   // enabled
);
```

### useDebounce

Debounce a value.

```tsx
const debouncedValue = useDebounce(inputValue, 300);
```

### useLocalStorage

Persist state to localStorage.

```tsx
const [favorites, setFavorites] = useLocalStorage('favorites', []);
```

## Format Utilities

```tsx
import { formatPrice, formatChange, formatCompact } from 'defi-hooks';

formatPrice(0.00001234);  // "$0.00001234"
formatChange(-5.5);       // "-5.50%"
formatCompact(1500000);   // "$1.50M"
```

## Types

```typescript
interface TokenPrice {
  address: string;
  chain: string;
  price: number;
  priceChange24h: number;
  volume24h: number;
  liquidity: number;
  marketCap?: number;
  symbol?: string;
  name?: string;
}
```

## License

MIT © [ClawFi](https://github.com/ClawFiAI)
