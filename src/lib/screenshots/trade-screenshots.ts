export function getTradeScreenshots(trade: any): string[] {
  const urls: string[] = [];
  const metaUrls = trade?.tradeMetadata?.screenshotUrls;
  if (Array.isArray(metaUrls)) {
    for (const u of metaUrls) {
      if (typeof u === "string" && u.trim() && !urls.includes(u.trim())) {
        urls.push(u.trim());
      }
    }
  }
  if (
    typeof trade?.screenshotUrl === "string" &&
    trade.screenshotUrl.trim() &&
    !urls.includes(trade.screenshotUrl.trim())
  ) {
    urls.unshift(trade.screenshotUrl.trim());
  }
  return urls;
}
