import NextAuth from "next-auth";
import GithubProvider from "next-auth/providers/github";
import { MongoDBAdapter } from "@auth/mongodb-adapter";
import clientPromise from "../../../utils/mongodb";
import { NextAuthOptions } from "next-auth";

const databaseName =
  process.env.NODE_ENV === "production" ? "fluentdocs" : "fluentdocs-dev";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      name?: string | null;
      email?: string | null;
      image?: string | null;
      githubUsername?: string;
      githubId?: number;
      githubAccessToken?: string;
    };
  }
  interface User {
    githubUsername?: string;
    githubId?: number;
    tier?: string;
    scanCredits?: number;
  }
}

export const authOptions: NextAuthOptions = {
  adapter: MongoDBAdapter(clientPromise, { databaseName }),
  providers: [
    GithubProvider({
      clientId: process.env.GITHUB_ID!,
      clientSecret: process.env.GITHUB_SECRET!,
      // authorization: {
      //   params: { scope: "repo read:user user:email offline_access" },
      // },
      profile(profile) {
        return {
          id: profile.id.toString(),
          name: profile.name || profile.login,
          email: profile.email,
          image: profile.avatar_url,
          githubUsername: profile.login,
          githubId: profile.id,
          tier: "free",
          scanCredits: 200,
        };
      },
    }),
  ],
  secret: process.env.NEXTAUTH_SECRET,
  session: { strategy: "jwt" },
  callbacks: {
    async jwt({ token, user, account, profile }) {
      // First login, store GitHub info and tokens
      if (user && account) {
        token.id = user.id;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        token.githubUsername = profile && (profile as any).login;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        token.githubId = (profile && (profile as any).id) || undefined;
        token.githubAccessToken = account.access_token;
        token.accessTokenExpires = account.expires_at
          ? account.expires_at * 1000
          : null;
      }

      // Return previous token if still valid
      if (
        typeof token.accessTokenExpires === "number" &&
        Date.now() < token.accessTokenExpires
      ) {
        return token;
      }

      // Refresh logic removed, just return token
      return token;
    },

    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.githubUsername = token.githubUsername as string;
        session.user.githubId = token.githubId as number;
        session.user.githubAccessToken = token.githubAccessToken as
          | string
          | undefined;
      }
      return session;
    },

    async signIn({ user, account, profile }) {
      return true;
    },
  },
  pages: {
    signIn: "/",
  },
};

export default NextAuth(authOptions);
