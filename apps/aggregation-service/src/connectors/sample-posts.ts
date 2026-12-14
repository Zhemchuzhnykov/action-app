/**
 * Fake posts used by the development connectors. They mimic what real
 * channels publish, including a duplicate (to exercise de-duplication in
 * parser-service) and a scam (to exercise moderation-service).
 */
export const SAMPLE_POSTS: string[] = [
  `Casting: actress 20-30 for a short drama "Night Tram"
- Fluent Ukrainian
- Stage experience is a plus
Location: Kyiv. Paid: $300 per shooting day. Deadline: 2027-02-15`,
  `Looking for a DOP and a sound designer for an indie feature in Lviv.
- Own equipment preferred
Deferred payment. Apply until 2027-03-01`,
  `Actor wanted (male, 30-40) for a commercial. Odesa. 500 USD. Deadline 20.02.2027`,
  `URGENT!!! Casting for a famous series. Pay a registration fee of $50 to get an audition. Contact via WhatsApp only, payment in USDT`,
  `Screenwriter wanted to co-write a short horror film. Unpaid / TFP. Kharkiv.`,
];
