import NextAuth from "next-auth";
import GithubProvider from "next-auth/providers/github";
import { MongoDBAdapter } from "@auth/mongodb-adapter";
import clientPromise from "../../../utils/mongodb";
import { NextAuthOptions } from "next-auth";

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
  }
}

export const authOptions: NextAuthOptions = {
  adapter: MongoDBAdapter(clientPromise, { databaseName: "fluentdocs" }),
  providers: [
    GithubProvider({
      clientId: process.env.GITHUB_ID!,
      clientSecret: process.env.GITHUB_SECRET!,
      authorization: {
        params: { scope: "repo read:user user:email offline_access" },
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
        token.githubUsername = profile && (profile as any).login;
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
      if (account?.provider === "github" && profile) {
        user.githubUsername = (profile as any).login;
        user.githubId = (profile as any).id;
      }
      return true;
    },
  },
  pages: {
    signIn: "/",
  },
};

export default NextAuth(authOptions);
