/**
 * CSV Header Intelligence & Semantic Content Classifier
 * 
 * Maps arbitrary broker CSV headers to standardized trading parameters,
 * identifies broker platform origin based on headers and symbol patterns,
 * and extracts the native Broker Trade ID for display and trade replay.
 */

export type SemanticTargetField =
  | "symbol"
  | "entryPrice"
  | "exitPrice"
  | "size"
  | "stake"
  | "side"
  | "entryTime"
  | "exitTime"
  | "income"
  | "profitOrPnl"
  | "netPnl"
  | "commission"
  | "swap"
  | "balance"
  | "account"
  | "brokerTradeId"
  | "stopLoss"
  | "target"
  | "riskAmount"
  | "riskReward"
  | "fees"
  | "currency"
  | "timeframe"
  | "assetClass"
  | "multiplier"
  | "payoutRate"
  | "result"
  | "broker";

export interface HeaderDefinition {
  targetField: SemanticTargetField;
  contentType: "TICKER_SYMBOL" | "PRICE_NUMERIC" | "DATE_TIME" | "AMOUNT_NUMERIC" | "DIRECTION_ACTION" | "IDENTIFIER_STRING" | "PERCENTAGE_OR_PNL";
  description: string;
  knownBrokers: string[];
}

export const HEADER_CONTENT_DICTIONARY: Record<string, HeaderDefinition> = {
  // 1. Symbol / Asset Identification
  info: { targetField: "symbol", contentType: "TICKER_SYMBOL", description: "Asset ticker or instrument name", knownBrokers: ["Quotex", "PocketOption", "Binomo", "OlympTrade"] },
  tradingsymbol: { targetField: "symbol", contentType: "TICKER_SYMBOL", description: "Official exchange trading symbol", knownBrokers: ["Zerodha", "Dhan", "Finvasia", "Shoonya"] },
  symbol: { targetField: "symbol", contentType: "TICKER_SYMBOL", description: "Market symbol / scrip ticker", knownBrokers: ["Angel One", "Interactive Brokers", "Generic", "Fyers", "Alice Blue", "Flattrade"] },
  scrip: { targetField: "symbol", contentType: "TICKER_SYMBOL", description: "Exchange scrip identifier", knownBrokers: ["Sharekhan", "Motilal Oswal"] },
  scripname: { targetField: "symbol", contentType: "TICKER_SYMBOL", description: "Scrip name of Indian equity/derivative", knownBrokers: ["5paisa", "SBI Securities", "Anand Rathi", "ICICI Direct", "HDFC Sky"] },
  ticker: { targetField: "symbol", contentType: "TICKER_SYMBOL", description: "Market ticker abbreviation", knownBrokers: ["TradingView", "Alpaca", "Robinhood"] },
  instrument: { targetField: "symbol", contentType: "TICKER_SYMBOL", description: "Derivative contract or underlying name", knownBrokers: ["Upstox", "Kotak Neo"] },
  instrumentname: { targetField: "symbol", contentType: "TICKER_SYMBOL", description: "Full instrument description", knownBrokers: ["Upstox"] },
  stocks: { targetField: "symbol", contentType: "TICKER_SYMBOL", description: "Upstox Stocks / Scrip header", knownBrokers: ["Upstox"] },
  stockname: { targetField: "symbol", contentType: "TICKER_SYMBOL", description: "Name of the listed equity", knownBrokers: ["Groww"] },
  stockcode: { targetField: "symbol", contentType: "TICKER_SYMBOL", description: "ICICI Direct stock identifier", knownBrokers: ["ICICI Direct"] },
  contractdescription: { targetField: "symbol", contentType: "TICKER_SYMBOL", description: "Axis Direct contract name", knownBrokers: ["Axis Direct"] },
  security: { targetField: "symbol", contentType: "TICKER_SYMBOL", description: "Security contract descriptor", knownBrokers: ["HDFC Securities", "Geojit"] },
  item: { targetField: "symbol", contentType: "TICKER_SYMBOL", description: "Traded currency pair or commodity", knownBrokers: ["MetaTrader (MT4/MT5)"] },
  market: { targetField: "symbol", contentType: "TICKER_SYMBOL", description: "Traded crypto or spot market pair", knownBrokers: ["Binance", "Bybit", "Coinbase"] },
  securitydescription: { targetField: "symbol", contentType: "TICKER_SYMBOL", description: "Official security contract descriptor", knownBrokers: ["Kotak Securities", "Kotak Neo", "BSE Direct"] },

  // 2. Open / Entry Price
  openprice: { targetField: "entryPrice", contentType: "PRICE_NUMERIC", description: "Price at trade entry or open strike", knownBrokers: ["Quotex", "MetaTrader", "Generic"] },
  openingprice: { targetField: "entryPrice", contentType: "PRICE_NUMERIC", description: "Opening price for position", knownBrokers: ["cTrader"] },
  entryprice: { targetField: "entryPrice", contentType: "PRICE_NUMERIC", description: "Execution fill price upon opening position", knownBrokers: ["Generic", "TradingView"] },
  buyprice: { targetField: "entryPrice", contentType: "PRICE_NUMERIC", description: "Purchase cost per lot/share", knownBrokers: ["Angel One", "Groww"] },
  avgprice: { targetField: "entryPrice", contentType: "PRICE_NUMERIC", description: "Weighted average execution price", knownBrokers: ["Zerodha", "Upstox", "Webull", "Paytm Money"] },
  tradeprice: { targetField: "entryPrice", contentType: "PRICE_NUMERIC", description: "Trade fill price on the exchange", knownBrokers: ["Angel One", "Kotak", "Alice Blue"] },
  execprice: { targetField: "entryPrice", contentType: "PRICE_NUMERIC", description: "Order execution fill rate", knownBrokers: ["Interactive Brokers"] },
  rate: { targetField: "entryPrice", contentType: "PRICE_NUMERIC", description: "Execution rate per unit", knownBrokers: ["5paisa", "Motilal Oswal", "Sharekhan", "Anand Rathi"] },
  executedrate: { targetField: "entryPrice", contentType: "PRICE_NUMERIC", description: "Executed trade rate", knownBrokers: ["ICICI Direct"] },
  spotpriceattransaction: { targetField: "entryPrice", contentType: "PRICE_NUMERIC", description: "Spot price on transaction fill", knownBrokers: ["Coinbase"] },

  // 3. Close / Exit Price
  closeprice: { targetField: "exitPrice", contentType: "PRICE_NUMERIC", description: "Price at trade settlement or expiry", knownBrokers: ["Quotex", "PocketOption", "OlympTrade"] },
  closingprice: { targetField: "exitPrice", contentType: "PRICE_NUMERIC", description: "cTrader closing position rate", knownBrokers: ["cTrader"] },
  exitprice: { targetField: "exitPrice", contentType: "PRICE_NUMERIC", description: "Square-off execution price", knownBrokers: ["Generic", "TradingView"] },
  sellprice: { targetField: "exitPrice", contentType: "PRICE_NUMERIC", description: "Sale fill price per share", knownBrokers: ["Angel One", "Groww"] },
  squareoffprice: { targetField: "exitPrice", contentType: "PRICE_NUMERIC", description: "Position closing market rate", knownBrokers: ["Zerodha", "Dhan"] },
  settleprice: { targetField: "exitPrice", contentType: "PRICE_NUMERIC", description: "Final settlement benchmark rate", knownBrokers: ["Interactive Brokers"] },

  // 4. Quantity / Volume / Shares / Lots (Physical units count)
  qty: { targetField: "size", contentType: "AMOUNT_NUMERIC", description: "Number of shares or units traded", knownBrokers: ["Zerodha", "Groww", "Upstox", "Fyers", "Flattrade", "SBI Securities", "IIFL Securities", "Anand Rathi"] },
  quantity: { targetField: "size", contentType: "AMOUNT_NUMERIC", description: "Traded contracts or shares volume", knownBrokers: ["Zerodha", "Angel One", "Paytm Money", "Shoonya", "Alice Blue", "Motilal Oswal", "ICICI Direct", "HDFC Securities", "Axis Direct", "Sharekhan", "Edelweiss"] },
  quantitytransacted: { targetField: "size", contentType: "AMOUNT_NUMERIC", description: "Transacted crypto volume", knownBrokers: ["Coinbase"] },
  closingquantity: { targetField: "size", contentType: "AMOUNT_NUMERIC", description: "Closing trade volume", knownBrokers: ["cTrader"] },
  size: { targetField: "size", contentType: "AMOUNT_NUMERIC", description: "Lot size or contracts count", knownBrokers: ["MetaTrader (MT4/MT5)", "cTrader"] },
  lots: { targetField: "size", contentType: "AMOUNT_NUMERIC", description: "Standard or micro lots traded", knownBrokers: ["MetaTrader", "Exness"] },
  shares: { targetField: "size", contentType: "AMOUNT_NUMERIC", description: "Number of equity shares", knownBrokers: ["Groww", "Webull"] },
  contracts: { targetField: "size", contentType: "AMOUNT_NUMERIC", description: "Derivatives contract count", knownBrokers: ["Interactive Brokers", "Zerodha"] },
  volume: { targetField: "size", contentType: "AMOUNT_NUMERIC", description: "Trading volume or lot size", knownBrokers: ["MetaTrader", "Binance", "cTrader", "Geojit"] },
  units: { targetField: "size", contentType: "AMOUNT_NUMERIC", description: "Trading units", knownBrokers: ["OANDA", "eToro"] },
  tradeqty: { targetField: "size", contentType: "AMOUNT_NUMERIC", description: "Exchange confirmed fill quantity", knownBrokers: ["Kotak", "Angel One", "Kotak Neo"] },
  executedqty: { targetField: "size", contentType: "AMOUNT_NUMERIC", description: "Executed fill volume", knownBrokers: ["Dhan", "Finvasia"] },

  // 4b. Invested Stake / Capital / Monetary Value (Currency stake, NOT share count)
  amount: { targetField: "stake", contentType: "AMOUNT_NUMERIC", description: "Invested money, capital stake or trade turnover", knownBrokers: ["Quotex", "PocketOption", "Binance", "Zerodha"] },
  stake: { targetField: "stake", contentType: "AMOUNT_NUMERIC", description: "Binary option stake amount", knownBrokers: ["Deriv", "Binomo"] },
  investment: { targetField: "stake", contentType: "AMOUNT_NUMERIC", description: "Capital allocated to contract", knownBrokers: ["OlympTrade", "IQ Option"] },
  tradevalue: { targetField: "stake", contentType: "AMOUNT_NUMERIC", description: "Gross monetary trade turnover", knownBrokers: ["Zerodha", "Upstox"] },
  turnover: { targetField: "stake", contentType: "AMOUNT_NUMERIC", description: "Exchange transaction turnover", knownBrokers: ["ICICI Direct"] },
  ordervalue: { targetField: "stake", contentType: "AMOUNT_NUMERIC", description: "Total monetary order value", knownBrokers: ["Angel One"] },
  totalamount: { targetField: "stake", contentType: "AMOUNT_NUMERIC", description: "Total transaction monetary amount", knownBrokers: ["Groww"] },
  subtotal: { targetField: "stake", contentType: "AMOUNT_NUMERIC", description: "Transaction subtotal capital", knownBrokers: ["Coinbase"] },

  // 5. Direction / Side / Order Type
  type: { targetField: "side", contentType: "DIRECTION_ACTION", description: "Direction (Up/Down, Buy/Sell, Call/Put)", knownBrokers: ["Quotex", "MetaTrader", "Binance", "Groww", "Edelweiss"] },
  side: { targetField: "side", contentType: "DIRECTION_ACTION", description: "Trade side (BUY/SELL or LONG/SHORT)", knownBrokers: ["Upstox", "Bybit", "Webull", "Generic"] },
  tradetype: { targetField: "side", contentType: "DIRECTION_ACTION", description: "Bse/Nse Trade type indicator", knownBrokers: ["Zerodha", "Finvasia", "Shoonya"] },
  buysell: { targetField: "side", contentType: "DIRECTION_ACTION", description: "B for Buy / S for Sell", knownBrokers: ["Upstox", "Angel One", "Kotak", "Motilal Oswal", "Geojit", "Sharekhan"] },
  direction: { targetField: "side", contentType: "DIRECTION_ACTION", description: "Bullish/Bearish trade orientation", knownBrokers: ["Generic", "cTrader"] },
  openingdirection: { targetField: "side", contentType: "DIRECTION_ACTION", description: "cTrader position opening side", knownBrokers: ["cTrader"] },
  action: { targetField: "side", contentType: "DIRECTION_ACTION", description: "Trade action (Buy/Sell)", knownBrokers: ["Paytm Money", "ICICI Direct", "Anand Rathi"] },
  txntype: { targetField: "side", contentType: "DIRECTION_ACTION", description: "SBI Securities transaction action", knownBrokers: ["SBI Securities"] },
  transactiontype: { targetField: "side", contentType: "DIRECTION_ACTION", description: "Transaction side", knownBrokers: ["HDFC Securities", "Coinbase"] },

  // 6. Execution Timestamps
  opentime: { targetField: "entryTime", contentType: "DATE_TIME", description: "Timestamp when contract was entered", knownBrokers: ["Quotex", "MetaTrader", "cTrader"] },
  openingtime: { targetField: "entryTime", contentType: "DATE_TIME", description: "Opening time of trade", knownBrokers: ["cTrader"] },
  openingtimeutc: { targetField: "entryTime", contentType: "DATE_TIME", description: "Opening timestamp UTC", knownBrokers: ["cTrader"] },
  entrytime: { targetField: "entryTime", contentType: "DATE_TIME", description: "Time of trade fill", knownBrokers: ["Generic", "cTrader"] },
  tradedate: { targetField: "entryTime", contentType: "DATE_TIME", description: "Exchange transaction date", knownBrokers: ["Zerodha", "Upstox", "Angel One", "Kotak", "5paisa", "Axis Direct", "IIFL", "Geojit"] },
  tradetime: { targetField: "entryTime", contentType: "DATE_TIME", description: "Confirmed fill time", knownBrokers: ["Upstox", "Kotak Neo", "Axis Direct", "Alice Blue"] },
  orderdate: { targetField: "entryTime", contentType: "DATE_TIME", description: "Order placement date and time", knownBrokers: ["Groww", "Upstox", "ICICI Direct", "HDFC Securities"] },
  executiontime: { targetField: "entryTime", contentType: "DATE_TIME", description: "Confirmed exchange fill timestamp", knownBrokers: ["Zerodha"] },
  orderexecutiontime: { targetField: "entryTime", contentType: "DATE_TIME", description: "Full execution timestamp with seconds", knownBrokers: ["Zerodha"] },
  placedtime: { targetField: "entryTime", contentType: "DATE_TIME", description: "Webull order placement time", knownBrokers: ["Webull"] },
  filledtime: { targetField: "entryTime", contentType: "DATE_TIME", description: "Webull fill confirmation time", knownBrokers: ["Webull"] },
  datetime: { targetField: "entryTime", contentType: "DATE_TIME", description: "Combined date and time timestamp", knownBrokers: ["Flattrade"] },

  closetime: { targetField: "exitTime", contentType: "DATE_TIME", description: "Timestamp when contract expired / closed", knownBrokers: ["Quotex", "MetaTrader", "cTrader"] },
  closingtime: { targetField: "exitTime", contentType: "DATE_TIME", description: "cTrader closing position timestamp", knownBrokers: ["cTrader"] },
  closingtimeutc: { targetField: "exitTime", contentType: "DATE_TIME", description: "cTrader closing timestamp UTC", knownBrokers: ["cTrader"] },
  exittime: { targetField: "exitTime", contentType: "DATE_TIME", description: "Square-off confirmation timestamp", knownBrokers: ["Generic", "cTrader"] },
  closedat: { targetField: "exitTime", contentType: "DATE_TIME", description: "Closed timestamp", knownBrokers: ["Generic"] },
  exitdate: { targetField: "exitTime", contentType: "DATE_TIME", description: "Settlement or exit date", knownBrokers: ["Zerodha", "Upstox"] },

  // 7. Binary Return & Net P&L
  income: { targetField: "income", contentType: "AMOUNT_NUMERIC", description: "Gross payout returned on expiry", knownBrokers: ["Quotex", "PocketOption", "OlympTrade"] },
  payout: { targetField: "income", contentType: "AMOUNT_NUMERIC", description: "Gross payout amount", knownBrokers: ["Binomo", "Deriv"] },
  profit: { targetField: "profitOrPnl", contentType: "PERCENTAGE_OR_PNL", description: "Gross Profit or payout percentage", knownBrokers: ["MetaTrader", "Quotex", "Generic"] },
  pnl: { targetField: "profitOrPnl", contentType: "AMOUNT_NUMERIC", description: "Profit and loss", knownBrokers: ["Generic", "TradingView"] },
  grosspnl: { targetField: "profitOrPnl", contentType: "AMOUNT_NUMERIC", description: "Gross realized P&L", knownBrokers: ["Tradovate", "NinjaTrader"] },
  grossprofit: { targetField: "profitOrPnl", contentType: "AMOUNT_NUMERIC", description: "Gross profit before commission/swap", knownBrokers: ["cTrader", "Generic"] },
  net: { targetField: "netPnl", contentType: "AMOUNT_NUMERIC", description: "True Net P&L after commission, fees, and swap", knownBrokers: ["Prop Firms", "MetaTrader", "Generic"] },
  netpnl: { targetField: "netPnl", contentType: "AMOUNT_NUMERIC", description: "Net profit after deducting brokerage/fees", knownBrokers: ["Zerodha", "Dhan", "Tradovate", "cTrader"] },
  netpl: { targetField: "netPnl", contentType: "AMOUNT_NUMERIC", description: "Net Profit / Loss", knownBrokers: ["NinjaTrader", "Apex", "Topstep"] },
  netprofit: { targetField: "netPnl", contentType: "AMOUNT_NUMERIC", description: "Net Profit", knownBrokers: ["Generic"] },
  realizedpnl: { targetField: "netPnl", contentType: "AMOUNT_NUMERIC", description: "Realized closed position Net P&L", knownBrokers: ["Interactive Brokers", "Zerodha"] },

  // 7b. Prop Firm Account & Balance
  account: { targetField: "account", contentType: "IDENTIFIER_STRING", description: "Account ID or prop firm account tag", knownBrokers: ["Prop Firms", "MT5", "Generic"] },
  accountname: { targetField: "account", contentType: "IDENTIFIER_STRING", description: "Prop account nickname", knownBrokers: ["Prop Firms"] },
  balance: { targetField: "balance", contentType: "AMOUNT_NUMERIC", description: "Account balance after trade settlement", knownBrokers: ["MetaTrader", "Prop Firms"] },

  // 8. Unique Broker Trade / Ticket ID (used for Trade Replay & Verification)
  id: { targetField: "brokerTradeId", contentType: "IDENTIFIER_STRING", description: "Unique broker trade ticket UUID or deal number", knownBrokers: ["Quotex", "PocketOption", "Generic"] },
  ticket: { targetField: "brokerTradeId", contentType: "IDENTIFIER_STRING", description: "MetaTrader ticket sequence ID", knownBrokers: ["MetaTrader (MT4/MT5)"] },
  tradeid: { targetField: "brokerTradeId", contentType: "IDENTIFIER_STRING", description: "Exchange confirmed trade identification number", knownBrokers: ["Zerodha", "Finvasia", "Upstox"] },
  orderid: { targetField: "brokerTradeId", contentType: "IDENTIFIER_STRING", description: "Exchange order registration ID", knownBrokers: ["Zerodha", "Angel One", "Groww"] },
  dealid: { targetField: "brokerTradeId", contentType: "IDENTIFIER_STRING", description: "Exchange executed deal ID", knownBrokers: ["MetaTrader 5", "Binance"] },

  // 9. Risk Management
  stoploss: { targetField: "stopLoss", contentType: "PRICE_NUMERIC", description: "Pre-set stop loss price", knownBrokers: ["MetaTrader", "TradingView"] },
  sl: { targetField: "stopLoss", contentType: "PRICE_NUMERIC", description: "Stop loss trigger level", knownBrokers: ["MetaTrader", "cTrader"] },
  target: { targetField: "target", contentType: "PRICE_NUMERIC", description: "Take profit target price", knownBrokers: ["TradingView", "Generic"] },
  tp: { targetField: "target", contentType: "PRICE_NUMERIC", description: "Take profit limit level", knownBrokers: ["MetaTrader", "cTrader"] },
  risk: { targetField: "riskAmount", contentType: "AMOUNT_NUMERIC", description: "Capital risked on the trade", knownBrokers: ["Generic", "Prop Firms"] },
  riskamount: { targetField: "riskAmount", contentType: "AMOUNT_NUMERIC", description: "Explicit dollar or rupee risk amount", knownBrokers: ["Generic", "TradingView"] },
  initialrisk: { targetField: "riskAmount", contentType: "AMOUNT_NUMERIC", description: "Initial risk amount", knownBrokers: ["Generic"] },
  maxrisk: { targetField: "riskAmount", contentType: "AMOUNT_NUMERIC", description: "Maximum risk amount", knownBrokers: ["Generic"] },
  risked: { targetField: "riskAmount", contentType: "AMOUNT_NUMERIC", description: "Amount risked on trade", knownBrokers: ["Generic"] },
  riskreward: { targetField: "riskReward", contentType: "PERCENTAGE_OR_PNL", description: "Risk to reward ratio", knownBrokers: ["Generic", "TradingView"] },
  rr: { targetField: "riskReward", contentType: "PERCENTAGE_OR_PNL", description: "Risk-reward ratio", knownBrokers: ["Generic"] },
  rmultiple: { targetField: "riskReward", contentType: "PERCENTAGE_OR_PNL", description: "Realized R-multiple", knownBrokers: ["Generic"] },

  // 10. Fees, Commission, Swap & Taxes
  fees: { targetField: "fees", contentType: "AMOUNT_NUMERIC", description: "Brokerage charges and regulatory taxes", knownBrokers: ["Binance", "Coinbase"] },
  fee: { targetField: "fees", contentType: "AMOUNT_NUMERIC", description: "Transaction fee", knownBrokers: ["Binance", "Tradovate"] },
  commission: { targetField: "commission", contentType: "AMOUNT_NUMERIC", description: "Broker fill commission", knownBrokers: ["MetaTrader", "Interactive Brokers", "Prop Firms"] },
  comm: { targetField: "commission", contentType: "AMOUNT_NUMERIC", description: "Commission charge", knownBrokers: ["Interactive Brokers", "NinjaTrader"] },
  commissions: { targetField: "commission", contentType: "AMOUNT_NUMERIC", description: "Total commission charges", knownBrokers: ["Tradovate", "Topstep"] },
  swap: { targetField: "swap", contentType: "AMOUNT_NUMERIC", description: "Overnight rollover swap credit or charge", knownBrokers: ["MetaTrader (MT4/MT5)", "cTrader", "Prop Firms"] },
  rollover: { targetField: "swap", contentType: "AMOUNT_NUMERIC", description: "Financing rollover charge", knownBrokers: ["Forex Brokers"] },
  brokerage: { targetField: "fees", contentType: "AMOUNT_NUMERIC", description: "Brokerage fees", knownBrokers: ["Zerodha", "Angel One"] },
  taxes: { targetField: "fees", contentType: "AMOUNT_NUMERIC", description: "Exchange transaction taxes (STT/GST)", knownBrokers: ["Zerodha", "Angel One"] },
  charges: { targetField: "fees", contentType: "AMOUNT_NUMERIC", description: "Total exchange & broker charges", knownBrokers: ["Generic", "Zerodha"] },
  totalcharges: { targetField: "fees", contentType: "AMOUNT_NUMERIC", description: "Total charges", knownBrokers: ["Generic"] },

  // 11. Extended Aliases from TLParser v2
  pair: { targetField: "symbol", contentType: "TICKER_SYMBOL", description: "Trading pair", knownBrokers: ["Forex", "Crypto"] },
  contract: { targetField: "symbol", contentType: "TICKER_SYMBOL", description: "Contract symbol", knownBrokers: ["Deriv", "Futures"] },
  asset: { targetField: "symbol", contentType: "TICKER_SYMBOL", description: "Asset symbol", knownBrokers: ["Generic"] },
  product: { targetField: "symbol", contentType: "TICKER_SYMBOL", description: "Product / contract", knownBrokers: ["Generic"] },
  position: { targetField: "side", contentType: "DIRECTION_ACTION", description: "Position side", knownBrokers: ["Generic"] },
  entrydatetime: { targetField: "entryTime", contentType: "DATE_TIME", description: "Entry date and time", knownBrokers: ["Generic"] },
  opendatetime: { targetField: "entryTime", contentType: "DATE_TIME", description: "Open date and time", knownBrokers: ["Generic"] },
  timestamp: { targetField: "entryTime", contentType: "DATE_TIME", description: "Trade timestamp", knownBrokers: ["Generic"] },
  createtimeest: { targetField: "entryTime", contentType: "DATE_TIME", description: "Rithmic order create time (EST)", knownBrokers: ["Rithmic"] },
  createtime: { targetField: "entryTime", contentType: "DATE_TIME", description: "Order create timestamp", knownBrokers: ["Rithmic", "Generic"] },
  updatetimeest: { targetField: "exitTime", contentType: "DATE_TIME", description: "Rithmic order update/fill time (EST)", knownBrokers: ["Rithmic"] },
  updatetime: { targetField: "exitTime", contentType: "DATE_TIME", description: "Order update/fill timestamp", knownBrokers: ["Rithmic", "Generic"] },
  qtyfilled: { targetField: "size", contentType: "AMOUNT_NUMERIC", description: "Filled order quantity", knownBrokers: ["Rithmic", "Generic"] },
  avgfillprice: { targetField: "entryPrice", contentType: "PRICE_NUMERIC", description: "Average fill execution price", knownBrokers: ["Rithmic", "Generic"] },
  ordernumber: { targetField: "brokerTradeId", contentType: "IDENTIFIER_STRING", description: "Broker order number", knownBrokers: ["Rithmic", "Generic"] },
  date: { targetField: "entryTime", contentType: "DATE_TIME", description: "Trade date", knownBrokers: ["Generic"] },
  entrydate: { targetField: "entryTime", contentType: "DATE_TIME", description: "Entry date", knownBrokers: ["Generic"] },
  opendate: { targetField: "entryTime", contentType: "DATE_TIME", description: "Open date", knownBrokers: ["Generic"] },
  time: { targetField: "entryTime", contentType: "DATE_TIME", description: "Trade time", knownBrokers: ["Generic"] },
  entrytimeonly: { targetField: "entryTime", contentType: "DATE_TIME", description: "Entry time of day", knownBrokers: ["Generic"] },
  exitdatetime: { targetField: "exitTime", contentType: "DATE_TIME", description: "Exit date and time", knownBrokers: ["Generic"] },
  closedatetime: { targetField: "exitTime", contentType: "DATE_TIME", description: "Close date and time", knownBrokers: ["Generic"] },
  closedate: { targetField: "exitTime", contentType: "DATE_TIME", description: "Close date", knownBrokers: ["Generic"] },
  exittimeonly: { targetField: "exitTime", contentType: "DATE_TIME", description: "Exit time of day", knownBrokers: ["Generic"] },
  closetimeonly: { targetField: "exitTime", contentType: "DATE_TIME", description: "Close time of day", knownBrokers: ["Generic"] },
  avgentryprice: { targetField: "entryPrice", contentType: "PRICE_NUMERIC", description: "Average entry price", knownBrokers: ["Generic"] },
  entry: { targetField: "entryPrice", contentType: "PRICE_NUMERIC", description: "Entry price", knownBrokers: ["Generic"] },
  avgexitprice: { targetField: "exitPrice", contentType: "PRICE_NUMERIC", description: "Average exit price", knownBrokers: ["Generic"] },
  exit: { targetField: "exitPrice", contentType: "PRICE_NUMERIC", description: "Exit price", knownBrokers: ["Generic"] },
  lotsize: { targetField: "size", contentType: "AMOUNT_NUMERIC", description: "Lot size", knownBrokers: ["Generic"] },
  multiplier: { targetField: "multiplier", contentType: "AMOUNT_NUMERIC", description: "Contract multiplier", knownBrokers: ["Futures", "CFD"] },
  contractsize: { targetField: "multiplier", contentType: "AMOUNT_NUMERIC", description: "Contract size", knownBrokers: ["Futures", "CFD"] },
  lotmultiplier: { targetField: "multiplier", contentType: "AMOUNT_NUMERIC", description: "Lot multiplier", knownBrokers: ["Generic"] },
  gross: { targetField: "profitOrPnl", contentType: "AMOUNT_NUMERIC", description: "Gross profit/loss", knownBrokers: ["Generic"] },
  profitloss: { targetField: "profitOrPnl", contentType: "AMOUNT_NUMERIC", description: "Profit/loss", knownBrokers: ["Generic"] },
  netresult: { targetField: "netPnl", contentType: "AMOUNT_NUMERIC", description: "Net result", knownBrokers: ["Generic"] },
  realisedpnl: { targetField: "netPnl", contentType: "AMOUNT_NUMERIC", description: "Realised PnL", knownBrokers: ["Generic"] },
  currency: { targetField: "currency", contentType: "IDENTIFIER_STRING", description: "Trade currency", knownBrokers: ["Generic"] },
  ccy: { targetField: "currency", contentType: "IDENTIFIER_STRING", description: "Currency code", knownBrokers: ["Generic"] },
  invested: { targetField: "stake", contentType: "AMOUNT_NUMERIC", description: "Invested stake", knownBrokers: ["Binary"] },
  tradeamount: { targetField: "stake", contentType: "AMOUNT_NUMERIC", description: "Trade amount", knownBrokers: ["Binary"] },
  payoutrate: { targetField: "payoutRate", contentType: "PERCENTAGE_OR_PNL", description: "Payout rate", knownBrokers: ["Binary"] },
  payoutpercent: { targetField: "payoutRate", contentType: "PERCENTAGE_OR_PNL", description: "Payout percentage", knownBrokers: ["Binary"] },
  result: { targetField: "result", contentType: "IDENTIFIER_STRING", description: "Trade outcome", knownBrokers: ["Binary", "Generic"] },
  outcome: { targetField: "result", contentType: "IDENTIFIER_STRING", description: "Trade outcome", knownBrokers: ["Generic"] },
  status: { targetField: "result", contentType: "IDENTIFIER_STRING", description: "Trade status", knownBrokers: ["Generic"] },
  winloss: { targetField: "result", contentType: "IDENTIFIER_STRING", description: "Win/loss label", knownBrokers: ["Generic"] },
  broker: { targetField: "broker", contentType: "IDENTIFIER_STRING", description: "Broker name", knownBrokers: ["Generic"] },
  brokername: { targetField: "broker", contentType: "IDENTIFIER_STRING", description: "Broker name", knownBrokers: ["Generic"] },
  platform: { targetField: "broker", contentType: "IDENTIFIER_STRING", description: "Trading platform", knownBrokers: ["Generic"] },
  positionid: { targetField: "brokerTradeId", contentType: "IDENTIFIER_STRING", description: "Position ID", knownBrokers: ["cTrader", "MT5"] },
  tradeno: { targetField: "brokerTradeId", contentType: "IDENTIFIER_STRING", description: "Trade number", knownBrokers: ["Generic"] },
  tradenumber: { targetField: "brokerTradeId", contentType: "IDENTIFIER_STRING", description: "Trade number", knownBrokers: ["Generic"] },
  assetclass: { targetField: "assetClass", contentType: "IDENTIFIER_STRING", description: "Asset class", knownBrokers: ["Generic"] },
  segment: { targetField: "assetClass", contentType: "IDENTIFIER_STRING", description: "Market segment", knownBrokers: ["Zerodha", "Indian Brokers"] },
  category: { targetField: "assetClass", contentType: "IDENTIFIER_STRING", description: "Instrument category", knownBrokers: ["Generic"] },
  instrumenttype: { targetField: "assetClass", contentType: "IDENTIFIER_STRING", description: "Instrument type", knownBrokers: ["Generic"] },
};

/**
 * Detects the specific broker platform by inspecting header signatures and instrument symbols.
 */
export function detectBrokerFromHeadersAndSymbols(
  headers: string[],
  symbols: string[] = [],
  isBinaryMode = false,
  fileName = ""
): string {
  const normHeaders = headers.map((h) => h.toLowerCase().replace(/[^a-z0-9]/g, ""));
  const sampleSymbol = (symbols[0] || "").toUpperCase();
  const normFile = fileName.toLowerCase().replace(/[^a-z0-9]/g, "");

  if (normFile) {
    const FILE_BROKER_MAP: Array<[string, string]> = [
      ["angelone", "Angel One"],
      ["zerodha", "Zerodha"],
      ["upstox", "Upstox"],
      ["dhan", "Dhan"],
      ["groww", "Groww"],
      ["kotak", "Kotak Neo"],
      ["fyers", "Fyers"],
      ["interactivebrokers", "Interactive Brokers"],
      ["webull", "Webull"],
      ["tastytrade", "tastytrade"],
      ["robinhood", "Robinhood"],
      ["ninjatrader", "NinjaTrader"],
      ["tradovate", "Tradovate"],
      ["exness", "Exness"],
      ["icmarkets", "IC Markets"],
      ["pepperstone", "Pepperstone"],
      ["binance", "Binance"],
      ["bitget", "Bitget"],
      ["bitmex", "BitMEX"],
      ["bybit", "Bybit"],
      ["okx", "OKX"],
      ["coindcx", "CoinDCX"],
      ["coinswitch", "CoinSwitch"],
      ["coinbase", "Coinbase"],
      ["deltaexchange", "Delta Exchange"],
      ["deribit", "Deribit"],
      ["gateio", "Gate.io"],
      ["kucoin", "KuCoin"],
      ["mexc", "MEXC"],
      ["mudrex", "Mudrex"],
      ["wazirx", "WazirX"],
      ["zebpay", "ZebPay"],
      ["charlesschwab", "Charles Schwab"],
      ["dastrader", "DAS Trader Pro"],
      ["dxtrade", "DXtrade"],
      ["poweretrade", "Power E*TRADE"],
      ["etrade", "E*TRADE"],
      ["etoro", "eToro"],
      ["fidelity", "Fidelity"],
      ["lightspeed", "Lightspeed"],
      ["motivewave", "MotiveWave"],
      ["oanda", "Oanda"],
      ["questrade", "Questrade"],
      ["refinitiv", "Refinitiv Redi"],
      ["sierrachart", "Sierra Chart"],
      ["silexx", "Silexx"],
      ["sterlingtrader", "Sterling Trader Pro"],
      ["tc2000", "TC2000"],
      ["tddirect", "TD Direct Investments"],
      ["thinkorswim", "thinkorswim"],
      ["tickblaze", "Tickblaze"],
      ["tradelocker", "TradeLocker"],
      ["tradestation", "TradeStation"],
      ["tradezero", "TradeZero"],
      ["tradier", "Tradier"],
      ["deriv", "Deriv"],
      ["iqoption", "IQ Option"],
      ["olymptrade", "Olymp Trade"],
      ["pocketoption", "Pocket Option"],
      ["quotex", "Quotex"],
      ["mt5", "MetaTrader 5"],
      ["mt4", "MetaTrader 4"],
    ];
    for (const [key, label] of FILE_BROKER_MAP) {
      if (normFile.includes(key)) return label;
    }
  }

  // 0. Prop Firm Account Detection (FundingPips, FTMO, FundedNext, The5%ers, Topstep, E8, MFFU, Apex, FXIFY, Fintokei)
  const allText = (headers.join(" ") + " " + symbols.join(" ")).toUpperCase();
  if (allText.includes("FUNDINGPIPS") || allText.includes("FUNDING PIPS")) return "FundingPips (MT5)";
  if (allText.includes("FTMO")) return "FTMO";
  if (allText.includes("FUNDEDNEXT") || allText.includes("FUNDED NEXT")) return "FundedNext";
  if (allText.includes("THE5ERS") || allText.includes("THE 5%ERS") || allText.includes("5%ERS")) return "The 5%ers (MT5)";
  if (allText.includes("TOPSTEP")) return "Topstep";
  if (allText.includes("E8") || allText.includes("E8 MARKETS") || allText.includes("E8MARKETS")) return "E8 Markets";
  if (allText.includes("MFFU") || allText.includes("MYFUNDEDFUTURES") || allText.includes("MY FUNDED FUTURES")) return "MyFundedFutures";
  if (allText.includes("APEX") || allText.includes("APEX TRADER FUNDING")) return "Apex Trader Funding";
  if (allText.includes("FXIFY")) return "FXIFY";
  if (allText.includes("FINTOKEI")) return "Fintokei";

  // 1. Quotex / Binomo / PocketOption / OlympTrade
  const hasIncome = normHeaders.includes("income") || normHeaders.includes("payout");
  const hasAmount = normHeaders.includes("amount") || normHeaders.includes("stake");
  const hasProfitCol = normHeaders.includes("profit") || normHeaders.includes("profitpct");
  const hasIdCol = normHeaders.includes("id");

  if (hasIncome && hasAmount && (hasProfitCol || hasIdCol || isBinaryMode)) {
    // Quotex statements typically feature Info, Profit, ID, Open time, Open Price...
    if (normHeaders.includes("info")) {
      return "Quotex";
    }
    return "PocketOption / Binary";
  }

  // 2. Zerodha Kite Tradebook
  if (
    normHeaders.includes("tradingsymbol") ||
    (normHeaders.includes("tradetype") && normHeaders.includes("orderexecutiontime")) ||
    (normHeaders.includes("tradeid") && normHeaders.includes("orderid") && normHeaders.includes("price"))
  ) {
    return "Zerodha";
  }

  // 3. Angel One
  if (
    (normHeaders.includes("buysell") && normHeaders.includes("tradeprice")) ||
    (normHeaders.includes("tradevalue") && normHeaders.includes("tradeprice"))
  ) {
    return "Angel One";
  }

  // 4. Groww
  if (
    (normHeaders.includes("stockname") && normHeaders.includes("orderdate")) ||
    (normHeaders.includes("stockname") && normHeaders.includes("type"))
  ) {
    return "Groww";
  }

  // 5. MetaTrader (MT4 / MT5)
  if (
    normHeaders.includes("ticket") ||
    (normHeaders.includes("item") && normHeaders.includes("opentime") && normHeaders.includes("closetime"))
  ) {
    return "MetaTrader 5";
  }

  // 6. Binance / Crypto Exchanges
  if (
    normHeaders.includes("feecoin") ||
    (normHeaders.includes("dateutc") && normHeaders.includes("market")) ||
    (normHeaders.includes("market") && normHeaders.includes("amount") && normHeaders.includes("fee"))
  ) {
    return "Binance";
  }

  // 7. Interactive Brokers
  if (
    normHeaders.includes("datadiscriminator") ||
    normHeaders.includes("tprice") ||
    (normHeaders.includes("trades") && normHeaders.includes("header"))
  ) {
    return "Interactive Brokers";
  }

  // 8. Upstox
  if (normHeaders.includes("instrumentname") || (normHeaders.includes("instrument") && normHeaders.includes("side"))) {
    return "Upstox";
  }

  // 9. Kotak Neo
  if (normHeaders.includes("securitydescription") || (normHeaders.includes("tradeqty") && normHeaders.includes("tradeprice"))) {
    return "Kotak Neo";
  }

  // Fallback inferred by instrument symbol
  if (isBinaryMode) {
    return "Quotex";
  }
  if (sampleSymbol.endsWith(".NS") || sampleSymbol.endsWith(".BO") || sampleSymbol.includes("NIFTY") || sampleSymbol.includes("SENSEX")) {
    return "Indian Exchange Broker";
  }
  if (sampleSymbol.endsWith("USDT") || sampleSymbol.startsWith("BTC") || sampleSymbol.startsWith("ETH")) {
    return "Crypto Exchange";
  }
  if (sampleSymbol.includes("EURUSD") || sampleSymbol.includes("GBPUSD") || sampleSymbol.includes("XAUUSD")) {
    return "Forex Broker";
  }

  return "Broker Statement";
}

/**
 * Classifies CSV headers into standardized trade fields with strict disqualification rules
 */
export function classifyCsvHeaders(rawHeaders: string[], sampleRows: string[][] = []) {
  const normHeaders = rawHeaders.map((h) => h.toLowerCase().trim());
  const tokenHeaders = normHeaders.map((h) => h.replace(/[^a-z0-9]/g, " ").split(/\s+/).filter(Boolean));
  const compactHeaders = normHeaders.map((h) => h.replace(/[^a-z0-9]/g, ""));

  const scores = {
    symbol: new Array(rawHeaders.length).fill(0),
    entryPrice: new Array(rawHeaders.length).fill(0),
    exitPrice: new Array(rawHeaders.length).fill(0),
    size: new Array(rawHeaders.length).fill(0),
    stake: new Array(rawHeaders.length).fill(0),
    side: new Array(rawHeaders.length).fill(0),
    entryTime: new Array(rawHeaders.length).fill(0),
    exitTime: new Array(rawHeaders.length).fill(0),
    income: new Array(rawHeaders.length).fill(0),
    profitOrPnl: new Array(rawHeaders.length).fill(0),
    netPnl: new Array(rawHeaders.length).fill(0),
    commission: new Array(rawHeaders.length).fill(0),
    swap: new Array(rawHeaders.length).fill(0),
    balance: new Array(rawHeaders.length).fill(0),
    account: new Array(rawHeaders.length).fill(0),
    brokerTradeId: new Array(rawHeaders.length).fill(0),
    stopLoss: new Array(rawHeaders.length).fill(0),
    target: new Array(rawHeaders.length).fill(0),
    riskAmount: new Array(rawHeaders.length).fill(0),
    plannedReward: new Array(rawHeaders.length).fill(0),
    riskReward: new Array(rawHeaders.length).fill(0),
    fees: new Array(rawHeaders.length).fill(0),
    currency: new Array(rawHeaders.length).fill(0),
    timeframe: new Array(rawHeaders.length).fill(0),
    assetClass: new Array(rawHeaders.length).fill(0),
    multiplier: new Array(rawHeaders.length).fill(0),
    payoutRate: new Array(rawHeaders.length).fill(0),
    result: new Array(rawHeaders.length).fill(0),
    broker: new Array(rawHeaders.length).fill(0),
  };

  const SYMBOL_PRIMARY = [
    "symbol", "tradingsymbol", "scrip", "scripname", "ticker", "instrument", "instrumentname",
    "stock", "stockname", "item", "contract", "contractname", "pair", "currencypair",
    "security", "securityname", "securitydescription", "underlying", "coin", "product",
    "symb", "sym", "crypto", "futurestradingpair", "coinorcryptopackname", "ulsymbol",
    "marketsymbol", "futures"
  ];
  const SYMBOL_ASSET = ["asset", "assetname"];
  const SYMBOL_FALLBACK = ["market", "info"];
  const MARKET_CLASS_COLS = new Set([
    "market", "markettype", "marketcategory", "segment", "series", "category",
    "assetclass", "assettype", "instrumenttype"
  ]);
  const KNOWN_MARKET_CATEGORY_VALUES = /^(stocks(\s*\/\s*etfs)?|equit(y|ies)|indian equities|forex(\s*\(fx\))?|fx|cfd|gold(\s*\(xau\))?|silver(\s*\(xag\))?|cryptocurrenc(y|ies)|crypto|futures?|options?|f&o|commodit(y|ies)|index|indices|binary(\s*options?)?|others?(\s*\/\s*custom)?|custom)$/i;

  const hasDedicatedSymbolCol = compactHeaders.some(
    (h) => SYMBOL_PRIMARY.includes(h) || SYMBOL_ASSET.includes(h)
  );

  const NON_SYMBOL_WORDS = [
    "price", "rate", "cost", "strike", "val", "value", "amt", "amount", "qty", "quantity", "size",
    "lot", "lots", "vol", "volume", "time", "date", "datetime", "pnl", "profit", "loss", "income", "yield",
    "return", "fee", "fees", "tax", "taxes", "comm", "commission", "swap", "id", "ticket", "order", "type",
    "side", "status", "exec", "sl", "tp", "stop", "target", "risk", "reward", "rr", "action", "account", "net",
    "balance", "multiplier", "payout", "broker", "result", "outcome", "currency", "ccy"
  ];

  for (let i = 0; i < rawHeaders.length; i++) {
    const tokens = tokenHeaders[i];
    const compact = compactHeaders[i];

    const isActionWithSymbol =
      !hasDedicatedSymbolCol &&
      compact === "action" &&
      sampleRows.some((r) => /^(?:buy|sell)\s+[A-Z0-9._-]+$/i.test(String(r[i] || "").trim()));

    // 1. SYMBOL Scoring (Strict: NEVER allow market/category or price/time/amount columns to overwrite real symbol)
    const hasNonSymbolWord = NON_SYMBOL_WORDS.some((w) => tokens.includes(w) || (w.length >= 4 && compact.includes(w)));
    if (hasDedicatedSymbolCol && MARKET_CLASS_COLS.has(compact)) {
      scores.symbol[i] -= 2000;
    } else if (isActionWithSymbol) {
      scores.symbol[i] += 90;
    } else if (!hasNonSymbolWord) {
      if (SYMBOL_PRIMARY.includes(compact)) {
        scores.symbol[i] += 140;
      } else if (SYMBOL_ASSET.includes(compact)) {
        scores.symbol[i] += 110;
      } else if (SYMBOL_PRIMARY.some((s) => tokens.includes(s))) {
        scores.symbol[i] += 95;
      } else if (SYMBOL_ASSET.some((s) => tokens.includes(s))) {
        scores.symbol[i] += 85;
      } else if (SYMBOL_FALLBACK.includes(compact)) {
        scores.symbol[i] += 65;
      }
    } else {
      scores.symbol[i] -= 1000;
    }

    // 2. ENTRY_PRICE Scoring
    if (
      compact === "openprice" ||
      compact === "entryprice" ||
      compact === "openingprice" ||
      compact === "buyprice" ||
      compact === "avgprice" ||
      compact === "averageprice" ||
      compact === "avgentryprice" ||
      compact === "averageopenprice" ||
      compact === "avgfilledprice" ||
      compact === "tradeprice" ||
      compact === "fillprice" ||
      compact === "execprice" ||
      compact === "tprice" ||
      compact === "priceattransaction" ||
      compact === "avgpriceinr" ||
      compact === "priceinr" ||
      compact === "openrate"
    ) {
      scores.entryPrice[i] += 100;
    } else if ((tokens.includes("open") || tokens.includes("opening")) && (tokens.includes("price") || tokens.includes("rate") || tokens.includes("quote"))) {
      scores.entryPrice[i] += 95;
    } else if (tokens.includes("entry") && (tokens.includes("price") || tokens.includes("rate") || tokens.includes("quote"))) {
      scores.entryPrice[i] += 95;
    } else if ((tokens.includes("exec") || tokens.includes("execution") || tokens.includes("fill") || tokens.includes("filled") || tokens.includes("trade") || tokens.includes("order")) && tokens.includes("price") && !tokens.includes("close") && !tokens.includes("exit")) {
      scores.entryPrice[i] += 90;
    } else if (tokens.includes("buy") && (tokens.includes("price") || tokens.includes("rate") || tokens.includes("avg"))) {
      scores.entryPrice[i] += 95;
    } else if (compact === "open" || compact === "entry") {
      scores.entryPrice[i] += 70;
    } else if ((compact === "price" || compact === "rate") && !tokens.includes("close") && !tokens.includes("closing") && !tokens.includes("exit") && !tokens.includes("payout") && !tokens.includes("fee") && !tokens.includes("fx")) {
      scores.entryPrice[i] += 50;
    }
    if (tokens.includes("close") || tokens.includes("closing") || tokens.includes("exit") || tokens.includes("time") || tokens.includes("date") || tokens.includes("datetime") || tokens.includes("qty") || tokens.includes("amount") || tokens.includes("id") || tokens.includes("payout") || tokens.includes("fx") || tokens.includes("fee")) {
      scores.entryPrice[i] -= 1000;
    }

    // 3. EXIT_PRICE Scoring
    if (
      compact === "closeprice" ||
      compact === "exitprice" ||
      compact === "closingprice" ||
      compact === "sellprice" ||
      compact === "avgexitprice" ||
      compact === "averagecloseprice" ||
      compact === "closedprice" ||
      compact === "squareoffprice" ||
      compact === "settleprice" ||
      compact === "closerate"
    ) {
      scores.exitPrice[i] += 100;
    } else if ((tokens.includes("close") || tokens.includes("closing")) && (tokens.includes("price") || tokens.includes("rate") || tokens.includes("quote"))) {
      scores.exitPrice[i] += 95;
    } else if ((tokens.includes("exit") || tokens.includes("settle") || tokens.includes("squareoff")) && (tokens.includes("price") || tokens.includes("rate") || tokens.includes("quote"))) {
      scores.exitPrice[i] += 95;
    } else if (tokens.includes("sell") && (tokens.includes("price") || tokens.includes("rate") || tokens.includes("avg"))) {
      scores.exitPrice[i] += 95;
    } else if (compact === "close" || compact === "exit") {
      scores.exitPrice[i] += 70;
    }
    if (tokens.includes("open") || tokens.includes("opening") || tokens.includes("entry") || tokens.includes("time") || tokens.includes("date") || tokens.includes("datetime") || tokens.includes("qty") || tokens.includes("amount") || tokens.includes("id") || tokens.includes("payout") || tokens.includes("fx") || tokens.includes("fee")) {
      scores.exitPrice[i] -= 1000;
    }

    // 4. ENTRY_TIME Scoring (Full Datetime > Date > Generic Time)
    if (compact === "filledtime" || compact.startsWith("filledtimeutc")) {
      scores.entryTime[i] += 125; // Prefer Filled Time over Placed Time (Webull)
    } else if (
      compact === "entrydatetime" ||
      compact === "opendatetime" ||
      compact === "openingdatetime" ||
      compact === "opentime" ||
      compact === "openingtime" ||
      compact === "openingtimeutc" ||
      compact === "entrytime" ||
      compact === "filltime" ||
      compact === "executiontime" ||
      compact === "exectime" ||
      compact === "timestamp" ||
      compact === "orderexecutiontime" ||
      compact === "tradetime" ||
      compact === "placedtime" ||
      compact === "openedat" ||
      compact === "entryat" ||
      compact === "transactiontime" ||
      compact === "transacttime" ||
      compact === "positioncreatetime" ||
      compact === "dateutc" ||
      compact === "timeutc" ||
      compact === "dateist" ||
      compact === "updatedatetimee" ||
      compact === "updatedatetime" ||
      compact.startsWith("timeutc")
    ) {
      scores.entryTime[i] += 115;
    } else if (
      compact === "entrydate" ||
      compact === "opendate" ||
      compact === "tradedate" ||
      compact === "orderdate" ||
      compact === "transactiondate" ||
      compact === "rundate" ||
      compact === "activitydate" ||
      compact === "td"
    ) {
      scores.entryTime[i] += 100;
    } else if (
      (tokens.includes("open") || tokens.includes("opening")) &&
      (tokens.includes("time") || tokens.includes("date") || tokens.includes("datetime") || tokens.includes("timestamp"))
    ) {
      scores.entryTime[i] += 95;
    } else if (
      (tokens.includes("entry") || tokens.includes("placed") || tokens.includes("filled") || tokens.includes("execution") || tokens.includes("create")) &&
      (tokens.includes("time") || tokens.includes("date") || tokens.includes("datetime") || tokens.includes("timestamp"))
    ) {
      scores.entryTime[i] += 95;
    } else if ((compact === "date" || compact === "time" || compact === "datetime") && !tokens.includes("close") && !tokens.includes("closing") && !tokens.includes("exit")) {
      scores.entryTime[i] += 50;
    }
    if (tokens.includes("close") || tokens.includes("closing") || tokens.includes("exit") || tokens.includes("settle") || tokens.includes("settlement") || tokens.includes("process") || tokens.includes("transfer") || tokens.includes("expiration") || tokens.includes("price") || tokens.includes("amount") || tokens.includes("id")) {
      scores.entryTime[i] -= 1000;
    }

    // 5. EXIT_TIME Scoring (Full Datetime > Date)
    if (
      compact === "exitdatetime" ||
      compact === "closedatetime" ||
      compact === "closingdatetime" ||
      compact === "closetime" ||
      compact === "closingtime" ||
      compact === "closingtimeutc" ||
      compact === "exittime" ||
      compact === "closedat" ||
      compact === "exitat" ||
      compact === "squareofftime" ||
      compact === "closedtime" ||
      compact === "positionupdatetime"
    ) {
      scores.exitTime[i] += 115;
    } else if (
      compact === "exitdate" ||
      compact === "closedate" ||
      compact === "squareoffdate"
    ) {
      scores.exitTime[i] += 100;
    } else if (
      (tokens.includes("close") || tokens.includes("closing")) &&
      (tokens.includes("time") || tokens.includes("date") || tokens.includes("datetime") || tokens.includes("timestamp"))
    ) {
      scores.exitTime[i] += 95;
    } else if (
      tokens.includes("exit") &&
      (tokens.includes("time") || tokens.includes("date") || tokens.includes("datetime") || tokens.includes("timestamp"))
    ) {
      scores.exitTime[i] += 95;
    }
    if (tokens.includes("open") || tokens.includes("opening") || tokens.includes("entry") || tokens.includes("price") || tokens.includes("amount") || tokens.includes("id")) {
      scores.exitTime[i] -= 1000;
    }

    // 6. SIZE (Quantity / Shares / Lots) Scoring
    if (
      compact === "qty" ||
      compact === "quantity" ||
      compact === "size" ||
      compact === "lots" ||
      compact === "shares" ||
      compact === "contracts" ||
      compact === "unitscontracts" ||
      compact === "volume" ||
      compact === "units" ||
      compact === "tradeqty" ||
      compact === "executedqty" ||
      compact === "executed" ||
      compact === "filled" ||
      compact === "filledqty" ||
      compact === "qtyfilled" ||
      compact === "filledqtycrypto" ||
      compact === "coinquantity" ||
      compact === "maxpositionquantity" ||
      compact === "totalclosequantity" ||
      (compact === "orderamount" && compactHeaders.includes("amount")) ||
      (compact === "position" && compactHeaders.includes("instrument") && compactHeaders.includes("cashflow"))
    ) {
      scores.size[i] += 100;
    } else if (tokens.includes("qty") || tokens.includes("quantity") || tokens.includes("lots") || tokens.includes("shares") || tokens.includes("contracts") || tokens.includes("executed") || tokens.includes("filled")) {
      scores.size[i] += 90;
    }
    if (tokens.includes("price") || tokens.includes("time") || tokens.includes("date") || tokens.includes("datetime") || tokens.includes("id") || tokens.includes("income") || tokens.includes("val") || tokens.includes("turnover") || tokens.includes("multiplier") || tokens.includes("unfilled") || tokens.includes("trading")) {
      scores.size[i] -= 1000;
    }

    // 6b. STAKE / INVESTMENT / TRADE AMOUNT (Monetary Capital) Scoring
    if (compact === "amount" || compact === "amountusdt" || compact === "amountinr" || compact === "amountusd" || compact === "stake" || compact === "investment" || compact === "invest" || compact === "invested" || compact === "tradeamount" || compact === "tradevalue" || compact === "turnover" || compact === "totalamount" || compact === "ordervalue") {
      scores.stake[i] += 100;
    } else if (tokens.includes("amount") || tokens.includes("stake") || tokens.includes("investment") || tokens.includes("invest") || tokens.includes("invested") || tokens.includes("turnover")) {
      scores.stake[i] += 90;
    }
    if (tokens.includes("price") || tokens.includes("time") || tokens.includes("date") || tokens.includes("datetime") || tokens.includes("id") || tokens.includes("income") || tokens.includes("qty") || tokens.includes("quantity") || tokens.includes("shares") || tokens.includes("lots") || tokens.includes("product")) {
      scores.stake[i] -= 1000;
    }

    // 6c. MULTIPLIER / CONTRACT SIZE Scoring
    if (
      compact === "multiplier" ||
      compact === "contractsize" ||
      compact === "lotmultiplier" ||
      compact === "contractmultiplier" ||
      compact === "pointvalue" ||
      (compact === "lotsize" && compactHeaders.some((h) => h === "qty" || h === "quantity" || h === "lots"))
    ) {
      scores.multiplier[i] += 120;
    } else if (tokens.includes("multiplier") || (tokens.includes("contract") && tokens.includes("size"))) {
      scores.multiplier[i] += 100;
    }
    if (tokens.includes("price") || tokens.includes("time") || tokens.includes("date") || tokens.includes("pnl") || tokens.includes("profit") || tokens.includes("id")) {
      scores.multiplier[i] -= 1000;
    }

    // 7. SIDE / TYPE Scoring
    if (compact === "action" || compact === "transcode" || compact === "botsld") {
      scores.side[i] += 120; // Action (BUY_TO_OPEN / SELL_TO_CLOSE) takes precedence over generic Type
    } else if (compact === "transactiontype" || compact === "buysell" || compact === "orderside" || compact === "sidebuyorsell" || compact === "sidebuysell" || compact === "actiontype") {
      scores.side[i] += 115; // Explicit Buy/Sell action beats Direction (Long/Short)
    } else if (compact === "side" || compact === "direction" || compact === "bs" || compact === "tradetype") {
      scores.side[i] += 100;
    } else if (compact === "type" || compact === "trans") {
      scores.side[i] += 80;
    }
    if (tokens.includes("price") || tokens.includes("time") || tokens.includes("date") || tokens.includes("datetime") || tokens.includes("qty") || tokens.includes("amount") || tokens.includes("id") || tokens.includes("market") || tokens.includes("instrument")) {
      scores.side[i] -= 1000;
    }

    // 8. INCOME & PAYOUT RATE Scoring
    if (compact === "income" || compact === "grossreturn" || compact === "return") {
      scores.income[i] += 100;
    } else if (compact === "payout" && !compactHeaders.includes("payoutrate") && !compactHeaders.includes("payoutpercent")) {
      scores.income[i] += 85;
    }
    if (tokens.includes("price") || tokens.includes("time") || tokens.includes("date") || tokens.includes("side") || tokens.includes("type") || tokens.includes("rate") || tokens.includes("percent") || tokens.includes("pct")) {
      scores.income[i] -= 1000;
    }

    if (
      compact === "payoutrate" ||
      compact === "payoutpercent" ||
      compact === "payoutpct" ||
      compact === "payoutpercentage" ||
      compact === "payoutratio" ||
      compact === "returnrate" ||
      compact === "returnpct" ||
      compact === "profitrate" ||
      compact === "profitpct" ||
      compact === "profitpercent" ||
      compact === "profitpercentage" ||
      compact === "yieldpct"
    ) {
      scores.payoutRate[i] += 120;
    } else if (
      (tokens.includes("payout") || tokens.includes("profit") || tokens.includes("return") || tokens.includes("yield")) &&
      (tokens.includes("rate") || tokens.includes("pct") || tokens.includes("percent") || tokens.includes("percentage") || tokens.includes("ratio"))
    ) {
      scores.payoutRate[i] += 110;
    } else if (compact === "payout" && (compactHeaders.includes("stake") || compactHeaders.includes("result"))) {
      scores.payoutRate[i] += 90;
    }

    // 8b. RESULT / OUTCOME Scoring (WIN / LOSS / TIE)
    if (compact === "result" || compact === "outcome" || compact === "winloss" || compact === "traderesult") {
      scores.result[i] += 115;
    }

    // 8c. BROKER / PLATFORM Scoring
    if (compact === "broker" || compact === "brokername" || compact === "platform" || compact === "brokerplatform") {
      scores.broker[i] += 115;
    }
    if (tokens.includes("id") || tokens.includes("fee") || tokens.includes("charges") || tokens.includes("brokerage")) {
      scores.broker[i] -= 1000;
    }

    // 9. NET PNL Scoring (Authoritative Net P&L: after commission, swap, fees)
    if (
      compact === "net" ||
      compact === "netpnl" ||
      compact === "netprofit" ||
      compact === "netprofits" ||
      compact === "netpl" ||
      compact === "netresult"
    ) {
      scores.netPnl[i] += 130;
    } else if (
      compact === "cashflow" &&
      compactHeaders.includes("instrument") &&
      compactHeaders.includes("feecharged")
    ) {
      scores.netPnl[i] += 125; // Deribit `Cash Flow` already includes fees
    } else if (
      compact === "pnl" &&
      compactHeaders.includes("instrumentname") &&
      compactHeaders.includes("positioncreatetime") &&
      compactHeaders.includes("pnlratio")
    ) {
      scores.netPnl[i] += 125; // OKX Position History `Pnl` is already net of fees
    } else if (tokens.includes("net") && (tokens.includes("pnl") || tokens.includes("profit") || tokens.includes("pl") || tokens.includes("result"))) {
      scores.netPnl[i] += 110;
    } else if (
      compact === "realizedpnl" ||
      compact === "realisedpnl" ||
      compact === "realizedprofit" ||
      compact === "realisedprofit" ||
      compact === "realizedpl" ||
      compact === "realisedpl"
    ) {
      // Realized Profit/P&L (Binance, IBKR) is gross before opening+closing fees
      scores.profitOrPnl[i] += 115;
    }
    if (tokens.includes("price") || tokens.includes("time") || tokens.includes("date") || tokens.includes("datetime") || tokens.includes("qty") || tokens.includes("amount") || tokens.includes("id")) {
      scores.netPnl[i] -= 1000;
    }

    // 9b. GROSS PROFIT / PNL Scoring
    if (
      compact === "cashflow" &&
      compactHeaders.includes("instrument") &&
      compactHeaders.includes("feecharged")
    ) {
      scores.profitOrPnl[i] -= 1000;
    } else if (
      compact === "pnl" &&
      compactHeaders.includes("instrumentname") &&
      compactHeaders.includes("positioncreatetime") &&
      compactHeaders.includes("pnlratio")
    ) {
      scores.profitOrPnl[i] -= 1000;
    } else if (
      compact === "profit" ||
      compact === "grosspnl" ||
      compact === "grossprofit" ||
      compact === "gross" ||
      compact === "pnl" ||
      compact === "pl" ||
      compact === "profitloss" ||
      compact === "profitlossc" ||
      compact === "flattoflatprofitlossc" ||
      compact === "profitandloss" ||
      compact === "tradepnl" ||
      compact === "closedpnl" ||
      compact === "closingpnl" ||
      compact === "totalpnl" ||
      compact === "cashflow" ||
      compact === "yield"
    ) {
      scores.profitOrPnl[i] += 100;
    }
    if (tokens.includes("net") || tokens.includes("price") || tokens.includes("time") || tokens.includes("date") || tokens.includes("datetime") || tokens.includes("side") || tokens.includes("type") || tokens.includes("payout") || tokens.includes("pct") || tokens.includes("percent") || tokens.includes("percentage") || tokens.includes("rate") || tokens.includes("ratio")) {
      scores.profitOrPnl[i] -= 1000;
    }

    // 9c. COMMISSION Scoring
    if (compact === "commission" || compact === "comm" || compact === "commissions" || compact === "totalcommission") {
      scores.commission[i] += 110;
    }

    // 9d. SWAP / ROLLOVER Scoring
    if (compact === "swap" || compact === "rollover" || compact === "interest" || compact === "financing") {
      scores.swap[i] += 110;
    }

    // 9e. BALANCE Scoring
    if (compact === "balance" || compact === "acctbalance" || compact === "equity") {
      scores.balance[i] += 100;
    }

    // 9f. ACCOUNT Scoring
    if (compact === "account" || compact === "accountid" || compact === "login" || compact === "loginid" || compact === "acct") {
      scores.account[i] += 100;
    }

    // 10. BROKER_TRADE_ID Scoring (Ticket / Fill / Deal / Order ID for Trade Replay)
    if (
      compact === "ticket" ||
      compact === "tradeid" ||
      compact === "dealid" ||
      compact === "orderid" ||
      compact === "fillid" ||
      compact === "transactid" ||
      compact === "positionid" ||
      compact === "ticketid" ||
      compact === "orderno" ||
      compact === "tradeno" ||
      compact === "tradenumber"
    ) {
      scores.brokerTradeId[i] += 110;
    } else if (compact === "position" && !(compactHeaders.includes("instrument") && compactHeaders.includes("cashflow"))) {
      scores.brokerTradeId[i] += 95;
    } else if (compact === "id" && !tokens.includes("account")) {
      scores.brokerTradeId[i] += 80;
    }
    if (tokens.includes("account") || compact === "account" || tokens.includes("price") || tokens.includes("time") || tokens.includes("date") || tokens.includes("datetime") || tokens.includes("qty") || tokens.includes("amount") || tokens.includes("income")) {
      scores.brokerTradeId[i] -= 1000;
    }

    // 11. STOP LOSS Scoring
    if (compact === "stoploss" || compact === "sl" || compact === "stopprice" || compact === "triggerprice" || compact === "stop") {
      scores.stopLoss[i] += 100;
    }
    if (tokens.includes("target") || tokens.includes("profit") || tokens.includes("pnl") || tokens.includes("time") || tokens.includes("date") || tokens.includes("datetime")) {
      scores.stopLoss[i] -= 1000;
    }

    // 12. TARGET Scoring
    if (compact === "target" || compact === "tp" || compact === "targetprice" || compact === "takeprofit") {
      scores.target[i] += 100;
    }
    if (tokens.includes("stop") || tokens.includes("loss") || tokens.includes("sl") || tokens.includes("time") || tokens.includes("date") || tokens.includes("datetime")) {
      scores.target[i] -= 1000;
    }

    // 12.5. RISK AMOUNT, PLANNED REWARD & RISK REWARD Scoring
    if (
      compact === "riskamount" ||
      compact === "risk" ||
      compact === "initialrisk" ||
      compact === "maxrisk" ||
      compact === "risked" ||
      compact === "riskcapital" ||
      compact === "dollarrisk" ||
      compact === "riskamt" ||
      compact === "riskusd" ||
      compact === "riskinr"
    ) {
      scores.riskAmount[i] += 100;
    } else if (tokens.includes("risk") && !tokens.includes("reward") && !tokens.includes("ratio") && !tokens.includes("percent") && !tokens.includes("pct")) {
      scores.riskAmount[i] += 90;
    }
    if (tokens.includes("reward") || tokens.includes("ratio") || tokens.includes("time") || tokens.includes("date") || tokens.includes("datetime")) {
      scores.riskAmount[i] -= 1000;
    }

    if (
      compact === "plannedreward" ||
      compact === "targetreward" ||
      compact === "expectedreward" ||
      compact === "rewardamount" ||
      compact === "plannedprofit"
    ) {
      scores.plannedReward[i] += 110;
    }

    if (
      compact === "riskreward" ||
      compact === "riskrewardratio" ||
      compact === "rr" ||
      compact === "rrratio" ||
      compact === "rmultiple" ||
      compact === "plannedrr"
    ) {
      scores.riskReward[i] += 100;
    } else if (tokens.includes("risk") && tokens.includes("reward")) {
      scores.riskReward[i] += 95;
    }
    if (tokens.includes("amount") || tokens.includes("amt") || tokens.includes("time") || tokens.includes("date") || tokens.includes("datetime")) {
      scores.riskReward[i] -= 1000;
    }

    // 13. FEES Scoring
    if (compact === "feescharged" || compact === "totalcharges") {
      scores.fees[i] += 115; // Prefer total/charged fees over Maker/Taker breakdown
    } else if (
      compact === "fees" ||
      compact === "fee" ||
      compact === "commission" ||
      compact === "comm" ||
      compact === "commision" ||
      compact === "commissions" ||
      compact === "commfee" ||
      compact === "ibcommission" ||
      compact === "execfee" ||
      compact === "feesandorspread" ||
      compact === "feeinr" ||
      compact === "feespaid" ||
      compact === "feecharged" ||
      compact === "feeamount" ||
      compact === "tradingfee" ||
      compact === "makerfees" ||
      compact === "takerfees" ||
      compact === "estfee" ||
      compact === "estcomm" ||
      compact === "brokerage" ||
      compact === "charges" ||
      compact === "taxes" ||
      compact === "stt"
    ) {
      scores.fees[i] += 100;
    } else if (tokens.includes("fee") || tokens.includes("fees") || tokens.includes("commission") || tokens.includes("charges") || tokens.includes("brokerage")) {
      scores.fees[i] += 95;
    }
    if (tokens.includes("rate") || tokens.includes("paid") && tokens.includes("in") || tokens.includes("currency") || tokens.includes("coin") || tokens.includes("balance")) {
      scores.fees[i] -= 1000;
    }

    // 14. CURRENCY Scoring
    if (compact === "currency" || compact === "ccy" || compact === "curr" || compact === "curncy" || compact === "currencycode") {
      scores.currency[i] += 100;
    }

    // 15. TIMEFRAME Scoring
    if (compact === "timeframe" || compact === "duration" || compact === "interval" || compact === "period") {
      scores.timeframe[i] += 100;
    }

    // 16. ASSET CLASS / MARKET TYPE Scoring
    if (
      compact === "assetclass" ||
      compact === "segment" ||
      compact === "series" ||
      compact === "markettype" ||
      compact === "marketcategory" ||
      compact === "instrumenttype" ||
      compact === "category" ||
      (compact === "market" && hasDedicatedSymbolCol)
    ) {
      scores.assetClass[i] += 120;
    }
  }

  // Row inspection to penalize pure numeric prices or market-category labels in the symbol column
  if (sampleRows.length > 0) {
    for (let i = 0; i < rawHeaders.length; i++) {
      if (scores.symbol[i] > 0) {
        let numericCount = 0;
        let letterCount = 0;
        let marketCategoryCount = 0;
        let nonEmptyCount = 0;
        for (const row of sampleRows.slice(0, 10)) {
          const val = (row[i] || "").trim();
          if (!val) continue;
          nonEmptyCount++;
          if (/^[\$₹€£]?\s*[\d,]+(\.\d+)?%?$/.test(val)) {
            numericCount++;
          }
          if (KNOWN_MARKET_CATEGORY_VALUES.test(val)) {
            marketCategoryCount++;
          }
          if (/[a-zA-Z]/.test(val) && !["BUY", "SELL", "UP", "DOWN", "CALL", "PUT", "WIN", "LOSS"].includes(val.toUpperCase())) {
            letterCount++;
          }
        }
        if (nonEmptyCount > 0 && marketCategoryCount === nonEmptyCount) {
          scores.symbol[i] -= 2000;
          scores.assetClass[i] += 120;
        } else if (numericCount > 3 && letterCount === 0) {
          scores.symbol[i] -= 2000; // Deduct if cells are purely numeric prices
        } else if (letterCount > 0) {
          scores.symbol[i] += 50;
        }
      }
    }
  }

  const pickBest = (scoreArr: number[]): number => {
    let bestIdx = -1;
    let max = 0;
    for (let i = 0; i < scoreArr.length; i++) {
      if (scoreArr[i] > max) {
        max = scoreArr[i];
        bestIdx = i;
      }
    }
    return bestIdx;
  };

  const colMap = {
    symbol: pickBest(scores.symbol),
    entryPrice: pickBest(scores.entryPrice),
    exitPrice: pickBest(scores.exitPrice),
    entryTime: pickBest(scores.entryTime),
    exitTime: pickBest(scores.exitTime),
    size: pickBest(scores.size),
    stake: pickBest(scores.stake),
    side: pickBest(scores.side),
    income: pickBest(scores.income),
    profitOrPnl: pickBest(scores.profitOrPnl),
    netPnl: pickBest(scores.netPnl),
    commission: pickBest(scores.commission),
    swap: pickBest(scores.swap),
    balance: pickBest(scores.balance),
    account: pickBest(scores.account),
    brokerTradeId: pickBest(scores.brokerTradeId),
    stopLoss: pickBest(scores.stopLoss),
    target: pickBest(scores.target),
    riskAmount: pickBest(scores.riskAmount),
    plannedReward: pickBest(scores.plannedReward),
    riskReward: pickBest(scores.riskReward),
    fees: pickBest(scores.fees),
    currency: pickBest(scores.currency),
    timeframe: pickBest(scores.timeframe),
    assetClass: pickBest(scores.assetClass),
    multiplier: pickBest(scores.multiplier),
    payoutRate: pickBest(scores.payoutRate),
    result: pickBest(scores.result),
    broker: pickBest(scores.broker),
  };

  // MT4 / MT5 duplicate column disambiguation:
  // 1) Two "Price" columns -> first is entryPrice, second is exitPrice
  if (colMap.exitPrice === -1) {
    const priceCols = compactHeaders
      .map((h, i) => (h === "price" ? i : -1))
      .filter((i) => i !== -1);
    if (priceCols.length >= 2) {
      colMap.entryPrice = priceCols[0];
      colMap.exitPrice = priceCols[1];
    }
  }
  // 2) Two "Time" columns (MT5) -> first is entryTime, second is exitTime
  if (colMap.exitTime === -1) {
    const timeCols = compactHeaders
      .map((h, i) => (h === "time" ? i : -1))
      .filter((i) => i !== -1);
    if (timeCols.length >= 2) {
      colMap.entryTime = timeCols[0];
      colMap.exitTime = timeCols[1];
    }
  }
  // 3) MT5 "Position" column alongside "Type" -> "Position" is brokerTradeId, not side
  if (colMap.brokerTradeId === -1 && compactHeaders.includes("position") && compactHeaders.includes("type")) {
    colMap.brokerTradeId = compactHeaders.indexOf("position");
  }

  return { colMap, compactHeaders };
}
