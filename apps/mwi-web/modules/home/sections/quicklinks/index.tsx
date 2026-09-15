"use client";

import {
  Box,
  Button,
  Container,
  Divider,
  Group,
  Stack,
  Text,
} from "@peppermint/ui";
import styles from "./quicklinks.module.css";

const QUICK_LINKS = [
  { label: "Find a Store", href: "#" },
  { label: "Order Status", href: "#" },
  { label: "Shopping Help", href: "#" },
  { label: "Returns", href: "#" },
  { label: "Your Saves", href: "#" },
];

const TERMS_TEXT =
  'Subject to credit approval. The cost of AirPods Pro 3, for purposes of this offer, does not include applicable taxes, fees, or other charges. Offer may be modified at any time and is not available to applicants who have had this card or who have another pending or approved application for the card. New Apple Card account owners who (1) first open a new Apple Card account and (2) then use it to buy AirPods Pro 3 directly from Apple, May 18, 2025, through June 15, 2026 ("Qualifying Period"), will qualify to earn up to $250 total Bonus Daily Cash after meeting the following spend requirements: beginning July 1, 2026, through April 30, 2027 ("Offer Period"), earn $25 Bonus Daily Cash each month when you use your new Apple Card to make a minimum of ten (10) purchases of any dollar amount ("Qualifying Purchases"). AirPods Pro 3 purchases must be made directly from Apple (online or in an Apple Store) using the new Apple Card. Refurbished products, other AirPods models, purchases from third-party retailers, international purchases, and purchases for business purposes such as company bulk orders are excluded. All AirPods Pro 3 payment options from Apple using Apple Card are eligible for this offer including pay in full or financing via Apple Card Monthly Installments, and regardless of whether a trade-in value was applied to reduce the purchase cost. The qualifying AirPods Pro 3 purchase cannot be made entirely with an Apple Gift Card or Apple Account balance. The AirPods Pro 3 purchase does not count toward the ten (10) Qualifying Purchases required in any month during Offer Period. Returning the qualifying AirPods Pro 3 purchase may result in forfeiture of eligibility for this offer.';

export function HomeQuickLinks() {
  return (
    <Container py={100}>
      <Stack gap="xl">
        <Divider />

        <Box>
          <Text size="xs" opacity={0.6} className={styles.termsText}>
            {TERMS_TEXT}
          </Text>
        </Box>
      </Stack>
    </Container>
  );
}
