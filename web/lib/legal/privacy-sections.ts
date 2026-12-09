export const PRIVACY_EMAIL = "hello@duple-match.example.com";
export const EVERBOND_WEB_URL = "/";

export type PolicyBlock =
  | { type: "text"; content: string }
  | { type: "bullets"; items: string[] }
  | { type: "highlight"; title: string; text: string }
  | { type: "email"; prefix: string; suffix?: string };

export type PolicySection = {
  title: string;
  blocks: PolicyBlock[];
};

export const PRIVACY_SECTIONS: PolicySection[] = [
  {
    title: "Age Restriction",
    blocks: [
      {
        type: "text",
        content:
          "Duple Match is intended strictly for individuals aged 18 and above. We do not knowingly collect data from anyone under this age. If we discover that a minor has registered, we will promptly delete the account and all associated data.",
      },
    ],
  },
  {
    title: "Information We Collect",
    blocks: [
      {
        type: "text",
        content:
          "When you use Duple Match, we may collect the following types of personal and device-related information:",
      },
      {
        type: "highlight",
        title: "Account Details",
        text: "Your name, email address, phone number, date of birth, password, gender identity, and optional details like biography, sexual orientation, and interests.",
      },
      {
        type: "highlight",
        title: "Media Content",
        text: "Profile photos, videos, voice notes, or other media you voluntarily upload.",
      },
      {
        type: "highlight",
        title: "Device and Usage Information",
        text: "IP address, device type, operating system, app version, language settings, interactions within the app, crash logs, and system performance data.",
      },
      {
        type: "highlight",
        title: "Location Data",
        text: "Approximate or precise GPS location, only with your permission, used for showing nearby users.",
      },
      {
        type: "highlight",
        title: "In-App Purchases",
        text: "Payment confirmation data (via Google Play or Apple App Store), such as transaction IDs and subscription status. We do not collect or store your full payment details.",
      },
      {
        type: "highlight",
        title: "Third-Party Logins",
        text: "If you use Apple or Google login, we may receive limited profile data from those platforms, such as your name and email address.",
      },
    ],
  },
  {
    title: "How We Use Your Information",
    blocks: [
      { type: "text", content: "We use the collected information to:" },
      {
        type: "bullets",
        items: [
          "Create and maintain your account.",
          "Suggest compatible matches and enhance your experience using matchmaking algorithms.",
          "Moderate user-generated content to detect spam, nudity, hate speech, or abuse.",
          "Provide customer support and respond to your requests.",
          "Improve, personalize, and secure the app and website.",
          "Send service-related notifications and optional promotional content (only if you opt in).",
          "Comply with legal obligations or respond to lawful government requests.",
        ],
      },
      {
        type: "text",
        content:
          "We do not use your data for any unlawful profiling or decision-making that produces legal or similarly significant effects without your explicit consent.",
      },
    ],
  },
  {
    title: "Sensitive Personal Data",
    blocks: [
      {
        type: "text",
        content:
          "You may choose to share sensitive data such as your sexual orientation, religious beliefs, or political views. This is entirely optional and visible only to others based on your privacy settings. We collect such information only with your explicit consent, and you may remove it at any time.",
      },
    ],
  },
  {
    title: "Information Sharing",
    blocks: [
      {
        type: "text",
        content:
          "We do not sell your personal data. However, we may share your information in the following circumstances:",
      },
      {
        type: "bullets",
        items: [
          "With other users, limited to the profile content you choose to make public.",
          "With trusted service providers (e.g., cloud storage, analytics, customer support tools) who operate under strict confidentiality agreements.",
          "With Apple or Google for processing in-app payments or login.",
          "With legal authorities if required by law or to protect the safety of any person.",
          "In connection with business transfers such as mergers, acquisitions, or sale of assets, subject to similar data protections.",
        ],
      },
    ],
  },
  {
    title: "Data Retention",
    blocks: [
      {
        type: "text",
        content:
          "We retain your personal data only as long as needed to provide our services and fulfill our legal obligations. If you delete your account, most of your data will be removed within 30 days, except where longer retention is legally required or justified for fraud prevention, dispute resolution, or backup purposes.",
      },
    ],
  },
  {
    title: "Your Rights",
    blocks: [
      {
        type: "text",
        content:
          "Depending on your location, you may have rights to access, correct, delete, or restrict your personal data. These rights may include:",
      },
      {
        type: "bullets",
        items: [
          "Right to know what data we collect and how we use it.",
          "Right to access or download your data.",
          "Right to correct or update inaccurate information.",
          "Right to delete your data permanently.",
          "Right to withdraw consent at any time.",
          "Right to object to certain uses, such as direct marketing or profiling.",
        ],
      },
      {
        type: "email",
        prefix:
          "You can exercise these rights through your account settings or by emailing",
        suffix: ".",
      },
    ],
  },
  {
    title: "Data Security",
    blocks: [
      {
        type: "text",
        content:
          "We implement modern security practices to safeguard your data. This includes secure encryption (HTTPS/TLS), access controls, anonymization of sensitive records, and regular system audits. Web chats are end-to-end encrypted with AES-GCM when both people use a client that has published an encryption key. Otherwise, messages are stored as they are sent. While no system is 100% secure, we take every reasonable step to protect your information.",
      },
      {
        type: "text",
        content:
          "In the unlikely event of a data breach that may affect your rights or safety, we will notify you promptly as required by law.",
      },
    ],
  },
  {
    title: "Cookies and Tracking Technologies",
    blocks: [
      {
        type: "text",
        content:
          "Our website uses cookies and similar technologies to improve user experience, track site usage, and provide essential services. You can disable cookies in your browser settings, though this may impact certain features.",
      },
      {
        type: "text",
        content:
          "Our mobile apps use anonymous device identifiers for performance tracking and advertising (subject to your opt-in permission through Apple's App Tracking Transparency or Google Play settings).",
      },
    ],
  },
  {
    title: "International Data Transfers",
    blocks: [
      {
        type: "text",
        content:
          "Some of our services and partners may operate in countries outside your home jurisdiction. Where required, we rely on lawful mechanisms such as Standard Contractual Clauses or equivalent protections to safeguard international data transfers.",
      },
    ],
  },
  {
    title: "Third-Party Links",
    blocks: [
      {
        type: "text",
        content:
          "Duple Match may contain links to third-party websites or services. We are not responsible for their privacy practices. We recommend you review their privacy policies before providing any personal data.",
      },
    ],
  },
  {
    title: "Account Deletion and Opt-Out",
    blocks: [
      {
        type: "text",
        content:
          'You may delete your Duple Match account at any time through the app\'s Settings menu under "Delete Account." You may also email hello@duple-match.example.com with the subject line "Delete My Account." Once deleted, your account and associated media will be removed from our systems, subject to legal retention requirements.',
      },
      {
        type: "text",
        content:
          "You may opt out of promotional messages via email or app settings. However, you will still receive essential service-related notifications (e.g., password resets or account warnings).",
      },
    ],
  },
  {
    title: "Changes to This Privacy Policy",
    blocks: [
      {
        type: "text",
        content:
          "We may update this policy from time to time. When we do, we will notify users via email or in-app notice prior to the effective date. Continued use of the app after changes take effect constitutes acceptance of the updated policy.",
      },
    ],
  },
];
