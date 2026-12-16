import Script from 'next/script';

type UmamiScriptProps = {
  websiteId: string;
  /** Only page views on this host are counted, so previews and dev stay out. */
  domain: string;
};

/** Umami's cookieless tracker: no cookies, nothing stored in the browser. */
export const UmamiScript = ({ websiteId, domain }: UmamiScriptProps) => (
  <Script
    src="https://cloud.umami.is/script.js"
    data-website-id={websiteId}
    data-domains={domain}
    strategy="afterInteractive"
  />
);
