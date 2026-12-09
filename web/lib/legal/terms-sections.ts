export const EVERBOND_HOME_URL = "/";
export const EVERBOND_SUPPORT_URL = "/support";
export const EVERBOND_TERMS_URL = "/terms";
export const TERMS_CONTACT_EMAIL = "hello@duple-match.example.com";

export type TermsBlock =
  | { type: "text"; content: string }
  | { type: "bullets"; items: string[] }
  | { type: "highlight"; title: string; text: string }
  | { type: "privacy-link" }
  | { type: "contact-link" };

export type TermsSection = {
  title: string;
  blocks: TermsBlock[];
};

export const TERMS_SECTIONS: TermsSection[] = [
  {
    title: "Introduction",
    blocks: [
      {
        type: "text",
        content:
          "Duple Match is a mobile application designed to help users connect, interact, and share experiences. These Terms & Conditions govern your use of Duple Match on iOS and Android.",
      },
      {
        type: "text",
        content:
          "By using Duple Match, you agree to be bound by these Terms. If you do not agree, please discontinue use of the App.",
      },
    ],
  },
  {
    title: "Eligibility",
    blocks: [
      {
        type: "text",
        content:
          "You must be at least 18 years old to use Duple Match. Paid features and subscriptions are only available to users 18 years or older.",
      },
      {
        type: "text",
        content:
          "By using the App, you confirm that you meet these requirements.",
      },
    ],
  },
  {
    title: "User Accounts",
    blocks: [
      {
        type: "text",
        content:
          "To access certain features, you may need to create an account using a valid email address, Apple ID, or Google account.",
      },
      {
        type: "text",
        content: "You are responsible for:",
      },
      {
        type: "bullets",
        items: [
          "maintaining the confidentiality of your login details",
          "all activity under your account",
          "ensuring your information is accurate and up to date",
        ],
      },
      {
        type: "text",
        content:
          "We may suspend or terminate accounts that violate these Terms.",
      },
    ],
  },
  {
    title: "License to Use",
    blocks: [
      {
        type: "text",
        content:
          "We grant you a limited, non-exclusive, non-transferable license to use Duple Match for personal, non-commercial purposes.",
      },
      {
        type: "text",
        content: "You may not:",
      },
      {
        type: "bullets",
        items: [
          "copy, modify, distribute, or sell the App",
          "reverse engineer or attempt to extract source code",
          "use the App in ways not permitted by these Terms",
        ],
      },
    ],
  },
  {
    title: "Acceptable Use & User Responsibilities",
    blocks: [
      {
        type: "text",
        content: "You agree not to:",
      },
      {
        type: "bullets",
        items: [
          "use the App for unlawful or harmful purposes",
          "interfere with or disrupt App functionality",
          "upload false, harmful, or infringing content",
          "violate the rights or privacy of others",
        ],
      },
      {
        type: "text",
        content:
          "You are responsible for your interactions and compliance with applicable laws.",
      },
    ],
  },
  {
    title: "Subscriptions & Payments",
    blocks: [
      {
        type: "text",
        content: "Duple Match may offer free and paid subscription plans.",
      },
      {
        type: "highlight",
        title: "Apple App Store Purchases",
        text: "Subscriptions purchased through the iOS App Store are billed via your Apple ID. Auto-renewal occurs unless cancelled at least 24 hours before renewal. Refunds must be requested directly from Apple.",
      },
      {
        type: "highlight",
        title: "Google Play Store Purchases",
        text: "Subscriptions purchased through Google Play are billed via your Google account. Auto-renewal occurs unless cancelled at least 24 hours before renewal. Refunds must be requested directly from Google.",
      },
      {
        type: "highlight",
        title: "Stripe Payments (Web Purchases)",
        text: "Web-based purchases are processed securely through Stripe. You must be 18+ to make payments. Refunds for Stripe purchases are handled according to our Refund Policy.",
      },
    ],
  },
  {
    title: "Intellectual Property",
    blocks: [
      {
        type: "text",
        content:
          "All content, trademarks, logos, designs, code, and features of Duple Match are owned by Duple Match and protected under applicable copyright and trademark laws.",
      },
      {
        type: "text",
        content:
          "You may not use our intellectual property without written permission.",
      },
    ],
  },
  {
    title: "User Content & Rights",
    blocks: [
      {
        type: "text",
        content: "Users retain ownership of content they upload or share.",
      },
      {
        type: "text",
        content:
          "By posting content, you grant Duple Match a worldwide, royalty-free license to:",
      },
      {
        type: "bullets",
        items: [
          "display",
          "host",
          "store",
          "distribute",
          "and moderate your content within the App",
        ],
      },
      {
        type: "text",
        content:
          "We may remove content that violates these Terms or applicable laws.",
      },
    ],
  },
  {
    title: "Data & Privacy",
    blocks: [
      {
        type: "privacy-link",
      },
      {
        type: "text",
        content:
          "We do not sell your data. We may share certain data with trusted third-party services such as:",
      },
      {
        type: "bullets",
        items: ["Google Firebase", "Stripe", "Apple", "Google"],
      },
      {
        type: "text",
        content: "This is solely to support App functionality.",
      },
    ],
  },
  {
    title: "Safety, Misconduct & Reporting",
    blocks: [
      {
        type: "text",
        content: "Duple Match does not tolerate:",
      },
      {
        type: "bullets",
        items: [
          "harassment",
          "threats",
          "hate speech",
          "fraud",
          "impersonation",
          "harmful behavior",
        ],
      },
      {
        type: "text",
        content:
          "We may suspend or terminate accounts involved in misconduct.",
      },
      {
        type: "text",
        content:
          "Users can report harmful behavior through the App or via our support email.",
      },
    ],
  },
  {
    title: "Termination",
    blocks: [
      {
        type: "text",
        content:
          "We may suspend or terminate your access to Duple Match if you:",
      },
      {
        type: "bullets",
        items: [
          "violate these Terms",
          "misuse the App",
          "engage in fraudulent or abusive behavior",
          "fail to comply with payment rules",
        ],
      },
      {
        type: "text",
        content:
          "You may delete your account at any time through the App settings.",
      },
    ],
  },
  {
    title: "Contact Us",
    blocks: [{ type: "contact-link" }],
  },
];
