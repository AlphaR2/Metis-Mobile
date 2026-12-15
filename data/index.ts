import { MockFeed, type PriceFeed } from './feed'
import { ServerFeed, digEnabled } from './dig-live'

let feed: PriceFeed | null = null

/**
 * The one price feed for the app. With `EXPO_PUBLIC_DIG_URL` set it follows the Dig server (CoinGecko prices,
 * proxied so no key ships in the app); without it, a simulated random walk labelled as such.
 */
export function getFeed(): PriceFeed {
  if (!feed) feed = digEnabled() ? new ServerFeed() : new MockFeed(Math.floor(Date.now() / 60000))
  return feed
}
