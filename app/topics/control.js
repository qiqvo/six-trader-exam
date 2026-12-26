"use strict";
Study.topic({
id: "control",
title: "Market Control and settlement",
chapters: ["16", "19"],
exam: 1,
keys: [
  "Market Control can delay the opening, interrupt trading, delete orders and declare trades invalid.",
  "Mistrade: the price is far away from the market price, or fair and orderly conditions are not ensured.",
  "A wrong order that was executed at the market price stays valid.",
  "Claims: 30 minutes after matching. Bonds, and structured products with a client transaction: 30 minutes after the close.",
  "Trade on T, settlement on T+2, buy-in on T+6.",
  "SIX x-clear steps in between: it is the seller to the buyer and the buyer from the seller."
],
terms: {
  mistrade: ["Mistrade", "A trade that Market Control declares invalid, for example because its price is far away from the market price."],
  claim: ["Claim", "The request of a participant to declare a trade invalid. It has to be lodged before the deadline."],
  ccp: ["Central counterparty (CCP)", "Steps between buyer and seller and guarantees that both get what they have agreed. An example is SIX x-clear."],
  clearing: ["Clearing", "The step between trade and delivery: who owes what to whom. This is where the central counterparty steps in."],
  settlement: ["Settlement", "Securities and money change hands. On SIX Swiss Exchange this happens two business days after the trade (T+2)."],
  valuechain: ["Swiss Value Chain", "Trading, clearing, settlement and payment as one connected chain of systems."],
  margin: ["Margin and default fund", "Collateral that the central counterparty asks for, to cover losses if somebody cannot pay."],
  secom: ["SECOM and SIC", "SECOM is the system that moves the securities, SIC the one that moves the money."],
  buyin: ["Buy-in", "The seller has not delivered, so the missing securities are bought elsewhere."]
},
guide: [
  { h: "What Market Control does", src: "16", body: [
    "Market Control watches trading in real time. It can act on its own initiative, nobody has to ask for it.",
    { quote: [159, "The Market Control unit of the Exchange actively monitors trading in real-time", "to reverse them."] },
    "It may",
    ["delay the opening in a security, or restrict or suspend trading,",
     "have orders adjusted or deleted, or delete them itself,",
     "declare trades void,",
     "adjust trading parameters at short notice,",
     "suspend the market as a whole."]
  ] },
  { h: "Mistrades", src: "16.1", body: [
    "There are two reasons to declare a trade invalid. **One of them is enough**:",
    ["The price deviates considerably from the market price.",
     "Orderly and fair market conditions are not ensured."],
    { quote: [159, "Trades at market prices resulting from wrongful order submissions", "declared invalid."] },
    "So the question is never “Did somebody make a mistake?” but “Was the **price** wrong?”",
    { figure: [160, [0.135, 0.12, 0.935, 0.37], "Deadlines for a claim, by product"] },
    "Late claims are generally refused. For structured products with extended trading hours, Market Control decides by 21:50 at the latest. In exceptional cases it may extend this to 23:00 or to 08:00 on the next trading day."
  ] },
  { h: "From the trade to the settlement", src: "19.1", body: [
    { table: [["Step", "Who", "When"],
      ["Trade", "SIX Swiss Exchange", "T"],
      ["Clearing", "SIX x-clear, the central counterparty", "T, from 08:00 to 18:15"],
      ["Settlement", "SIX Securities Services: securities in SECOM, money in SIC", "**T+2**"],
      ["Buy-in, if the seller does not deliver", "Triggered through SIX x-clear", "4 days after settlement, **T+6**"]] },
    { quote: [183, "The moment the buy and sell orders are matched", "buyer from Trader V."] },
    "One trade becomes two contracts. Neither side has to worry about whether the other one pays or delivers. For this guarantee, SIX x-clear asks for margins and for contributions to a default fund.",
    { figure: [185, [0.135, 0.115, 0.935, 0.668], "The Swiss Value Chain. The labels are in German: Handel means trade, clearingfähig means eligible for a central counterparty"] },
    "After 18:15 there is no clearing through the central counterparty. Later trades and cancellations are settled bilaterally."
  ] }
],
notes: {
  "c2lqt0b8n9": { a: "02", src: "16.1", quote: [159, "Market Control may declare an on-exchange, on-order-book trade to be invalid", "are not ensured"], terms: ["mc", "mistrade"],
    why: "The module names exactly these two reasons. The request within 45 minutes fails twice: a request alone is not a reason, and for shares and funds the deadline is **30 minutes**, not 45." },
  "zaoywjbluf": { src: "16", quote: [159, "The Exchange can interrupt trading, delete orders", "to reverse them."], terms: ["mc", "mistrade"],
    why: "Market Control is the part of the Exchange that watches trading in real time, so it also decides on mistrades. FINMA and SIX Exchange Regulation are not involved." }
},
practice: [
  { q: "What can Market Control do in order to ensure fair and orderly trading?",
    o: ["Delay the opening of trading in a security", "Correct the price of a trade to the market price", "Delete orders of a participant from the order book", "Declare trades null and void"], a: [0, 2, 3],
    src: "16", quote: [159, "delay the opening of trading in a security", "trading in a given security or on the market as a whole."], terms: ["mc"],
    why: "A trade is either valid or invalid. Market Control does not **change** its price." },
  { q: "A trader wants to buy 1,000 shares but types 10,000. The order is executed at normal market prices. What applies?",
    o: ["The trades are declared invalid if the trader reports the error within 30 minutes", "The surplus of 9,000 shares is cancelled", "The trades remain valid", "The trades are invalid if the order was a client transaction"], a: [2],
    src: "16.1", quote: [159, "Trades at market prices resulting from wrongful order submissions", "declared invalid."], terms: ["mistrade"],
    why: "The price was right, so it is not a mistrade. The other side has done nothing wrong and may rely on its trade." },
  { tf: "Market Control can declare a trade invalid only if one of the parties involved asks for it.", a: false,
    src: "16.1", quote: [160, "The Market Control unit of SIX Swiss Exchange actively monitors trading.", "a mistrade by Market Control."], terms: ["mc", "mistrade"],
    why: "Both ways are possible: at the **request** of a participant involved, or on the initiative of the Exchange itself." },
  { q: "A share was traded at 10:12 at a price far away from the market. Until when can the participant lodge a claim?",
    o: ["10:27", "10:42", "30 minutes after the close of trading", "The close of trading on the next trading day"], a: [1],
    src: "16.1", figure: [160, [0.135, 0.12, 0.935, 0.37], "Deadlines for a claim, by product"], terms: ["claim", "mistrade"],
    why: "For shares, funds and ETFs it is **30 minutes after matching**. “30 minutes after the close” applies to bonds, and to structured products if a client transaction is involved." },
  { q: "For which trades can a claim be lodged on the same day until 30 minutes after the close of trading?",
    o: ["Trades in ETFs", "Trades in bonds", "Trades in structured products, if both sides trade for their own account", "Trades in structured products, if one side has marked its order as a client transaction"], a: [1, 3],
    src: "16.1", figure: [160, [0.135, 0.12, 0.935, 0.37], "Deadlines for a claim, by product"], terms: ["claim"],
    why: "Clients who trade structured products get more time than professionals. For all other products in this list the deadline is 30 minutes after **matching**." },
  { q: "An exchange trade in a share takes place on a Thursday. There are no public holidays. On which day is it settled?",
    o: ["On Thursday", "On Friday", "On Monday", "On Tuesday"], a: [2],
    src: "19.1", quote: [183, "These transactions are transferrable and payable two bank business days", "(T+2)"], terms: ["settlement"],
    why: "T+2 counts **business days**: Friday is T+1, Monday is T+2. Saturday and Sunday do not count." },
  { q: "Which statements about the central counterparty SIX x-clear are correct?",
    o: ["It becomes the seller to the buyer and the buyer from the seller", "It matches the orders in the order book", "It guarantees the fulfilment of its obligations", "It requires margins and contributions to a default fund"], a: [0, 2, 3],
    src: "19.1.2", quote: [183, "As central counterparty, SIX x-clear Ltd guarantees", "any losses as needed."], terms: ["ccp", "margin"],
    why: "Matching is the job of the **Exchange**. The central counterparty steps in at the moment the orders are matched." },
  { q: "The seller of a CCP-eligible share does not deliver on the settlement date. When is the buy-in triggered?",
    o: ["On the settlement date (T+2)", "4 days after the trade date (T+4)", "4 days after the settlement date (T+6)", "10 days after the trade date (T+10)"], a: [2],
    src: "19.1.4", quote: [184, "For CCP-eligible instruments settled through", "(i.e. trade date +6 days)."], terms: ["buyin", "ccp"],
    why: "Settlement is on T+2. Four more days make **T+6**. The four days are counted from the settlement date, not from the trade." },
  { q: "Which assignments in the Swiss Value Chain are correct?",
    o: ["Clearing: SIX x-clear", "Settlement: SIX Securities Services", "Clearing: SIX Swiss Exchange", "Settlement: SIX Exchange Regulation"], a: [0, 1],
    src: "19.1", quote: [183, "The Swiss Value Chain is the grouping of electronic systems", "(funds transfer)."], terms: ["valuechain", "clearing", "settlement"],
    why: "SIX Swiss Exchange is where the **trade** takes place. SIX Exchange Regulation supervises, it is not part of this chain." }
]
});
