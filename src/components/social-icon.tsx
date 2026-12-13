type SocialPlatform = "telegram" | "instagram";

export function SocialIcon({ platform }: { platform: SocialPlatform }) {
  if (platform === "telegram") {
    return (
      <svg className="social-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
        <path
          d="M21.8 3.2 18.7 20c-.2 1.2-.9 1.5-1.8.9l-5-3.7-2.4 2.3c-.3.3-.6.6-1.2.6l.4-5.1 9.3-8.4c.4-.4-.1-.6-.6-.2L6 13.6 1.1 12c-1.1-.3-1.1-1 .2-1.5L20.4 3c.9-.3 1.7.2 1.4 1.2Z"
          fill="currentColor"
        />
      </svg>
    );
  }

  return (
    <svg className="social-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
      <rect x="3.25" y="3.25" width="17.5" height="17.5" rx="5" stroke="currentColor" strokeWidth="1.7" />
      <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.7" />
      <circle cx="17.8" cy="6.4" r="1.1" fill="currentColor" />
    </svg>
  );
}
