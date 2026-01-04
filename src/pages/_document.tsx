import { Html, Head, Main, NextScript } from "next/document";

export default function Document() {
  return (
    <Html lang="en">
      <Head>
        <meta
          name="description"
          content="Every git push keeps your docs accurate. FluentDocs detects affected documentation, suggests updates, and lets you review changes before creating a pull request."
        />
        <link rel="icon" href="/fluent-docs-icon.png" type="image/png" />
        {/* Open Graph Meta Tags for Social Sharing */}
        <meta
          property="og:title"
          content="Every Git Push Keeps Your Docs Accurate"
        />
        <meta
          property="og:description"
          content="FluentDocs detects which documentation is affected by code changes and prepares precise, reviewable updates. You approve the changes and ship them as a pull request."
        />
        <meta property="og:image" content="/fluent-docs-banner.png" />
        <meta property="og:image:type" content="image/png" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:url" content="https://fluentdocs.dev" />
        <meta property="og:type" content="website" />
        {/* Twitter Card Meta Tags */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta
          name="twitter:title"
          content="Every Git Push Keeps Your Docs Accurate"
        />
        <meta
          name="twitter:description"
          content="Detect affected docs, review precise updates, and ship documentation changes with your code. FluentDocs keeps docs accurate as code evolves."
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
