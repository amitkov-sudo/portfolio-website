/* Answer options for the project intake form. The API route checks each
   answer against these lists, so edit them here and both sides stay in step. */

export const BUSINESS_TYPES = [
  "Salon or beauty",
  "Health or wellness",
  "Fitness or studio",
  "Restaurant or café",
  "Shop or retail",
  "Other",
] as const;

export const FEATURES = [
  "New website",
  "Redesign of a current site",
  "Online booking",
  "Deposits and payments",
  "Memberships or rewards",
  "Customer accounts and sign-in",
  "AI tools, such as a style matcher or chat assistant",
  "Click-to-edit content",
  "Email or text marketing",
] as const;

export const PAGE_COUNTS = ["1 to 3", "4 to 6", "7 to 10", "More than 10", "Not sure"] as const;

export const TIMELINES = ["Within a month", "1 to 2 months", "2 to 3 months", "Flexible"] as const;

export const BUDGETS = ["$3,000 to $5,000", "$5,000 to $7,000", "$7,000+", "Not sure yet"] as const;
