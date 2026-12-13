// Structured data for Home only (decision 022): a Person and a WebSite, nothing elsewhere.
import { BRAND, PERSON_NAME, ROLE, SITE_URL } from "./seo";

interface ProfileLinks {
  github: string;
  linkedin: string;
}

export function homeJsonLd({ github, linkedin }: ProfileLinks) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Person",
        name: PERSON_NAME,
        alternateName: BRAND,
        jobTitle: ROLE,
        url: SITE_URL,
        sameAs: [github, linkedin],
        worksFor: { "@type": "Organization", name: "Premium Minds" },
      },
      { "@type": "WebSite", name: BRAND, url: SITE_URL },
    ],
  } as const;
}

/** JSON for an inline <script>: `<` is escaped so no value can close the tag. */
export const serializeJsonLd = (data: unknown): string =>
  JSON.stringify(data).replace(/</g, "\\u003c");
