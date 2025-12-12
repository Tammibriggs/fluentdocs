import "@/styles/globals.css";
import "@/styles/tiptapEditor.css";

import type { AppProps } from "next/app";
import ReactGA from "react-ga4";
import { SessionProvider } from "next-auth/react";

export default function App({
  Component,
  pageProps: { session, ...pageProps },
}: AppProps) {
  if (process.env.NODE_ENV === "production") {
    console.log("reacehd");
    ReactGA.initialize(process.env.NEXT_PUBLIC_ANALYTICS_ID || "");
  }
  return (
    <SessionProvider session={session}>
      <Component {...pageProps} />
    </SessionProvider>
  );
}
