import "@/styles/globals.css";
import "@/styles/tiptapEditor.css";

import type { AppProps } from "next/app";
import ReactGA from "react-ga4";
import { SessionProvider } from "next-auth/react";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

export default function App({
  Component,
  pageProps: { session, ...pageProps },
}: AppProps) {
  if (process.env.NODE_ENV === "production") {
    ReactGA.initialize(process.env.NEXT_PUBLIC_ANALYTICS_ID || "");
  }
  return (
    <SessionProvider session={session}>
      <Component {...pageProps} />
      <ToastContainer
        position="top-right"
        autoClose={5000}
        hideProgressBar={false}
        newestOnTop={false}
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme="dark"
        toastClassName="bg-slate-900 text-slate-200 border border-slate-800 shadow-2xl rounded-lg"
      />
    </SessionProvider>
  );
}
