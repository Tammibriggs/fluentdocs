import { Html, Head, Main, NextScript } from "next/document";

export default function Document() {
  return (
    <Html lang="en">
      <Head>
        <meta
          name="description"
          content="Automated Docs That Never Get Outdated"
        />
        <link rel="icon" href="/fluent-docs-icon.png" type="image/png" />
        {/* Open Graph Meta Tags for Social Sharing */}
        <meta property="og:title" content="FluentDocs" />
        <meta
          property="og:description"
          content="Keep your docs in sync with code. FluentDocs automatically detects code changes and updates your documentation using advanced AI."
        />
        <meta property="og:image" content="/fluent-docs-banner.png" />
        <meta property="og:image:type" content="image/png" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:url" content="https://fluentdocs.dev" />
        <meta property="og:type" content="website" />
        {/* Twitter Card Meta Tags */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="FluentDocs" />
        <meta
          name="twitter:description"
          content="Keep your docs in sync with code. FluentDocs automatically detects code changes and updates your documentation using advanced AI."
        />
        <meta name="twitter:image" content="/fluent-docs-banner.png" />
      </Head>
      <body className="antialiased">
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}
