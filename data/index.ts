import { dataMode } from './gateway'
import { MockFeed, type PriceFeed } from './feed'

let feed: PriceFeed | null = null

/**
 * The one price feed for the app. Mock for now. The live CoinGecko feed plugs in here once the API key and
 * the plan's cadence are known (see `_notes`); nothing else changes.
 */
export function getFeed(): PriceFeed {
  if (!feed) {
    if (dataMode() === 'live') throw new Error('Live price feed is not connected yet.')
    feed = new MockFeed(Math.floor(Date.now() / 60000))
  }
  return feed
}
