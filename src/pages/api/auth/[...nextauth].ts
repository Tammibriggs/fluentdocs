import NextAuth from "next-auth";
import GithubProvider from "next-auth/providers/github";
import { MongoDBAdapter } from "@auth/mongodb-adapter";
import clientPromise from "../../../utils/mongodb";
import dbConnect from "../../../utils/dbConnect";
import { NextAuthOptions } from "next-auth";
import User from "../../../models/User";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      name?: string | null;
      email?: string | null;
      image?: string | null;
      githubUsername?: string;
      githubId?: number;
    };
  }
  interface User {
    githubUsername?: string;
    githubId?: number;
  }
}

export const authOptions: NextAuthOptions = {
  adapter: MongoDBAdapter(clientPromise, {
    databaseName: "fluentdocs",
  }),
  providers: [
    GithubProvider({
      clientId: process.env.GITHUB_ID as string,
      clientSecret: process.env.GITHUB_SECRET as string,
    }),
  ],
  secret: process.env.NEXTAUTH_SECRET,
  session: {
    strategy: "jwt",
  },
  callbacks: {
    async jwt({ token, user, account, profile }) {
      if (user && account && profile) {
        token.id = user.id;
        if (account.provider === "github") {
          const githubProfile = profile as { login: string; id: number };
          token.githubUsername = githubProfile.login;
          token.githubId = githubProfile.id;
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        // Attach GitHub username and ID to session
        if (token.githubUsername)
          session.user.githubUsername = token.githubUsername as string;
        if (token.githubId) session.user.githubId = token.githubId as number;
      }
      return session;
    },
    async signIn({ user, account, profile }) {
      if (account?.provider === "github" && profile) {
        const githubProfile = profile as { login: string; id: number };
        // On the first sign-in, the adapter will use this user object to create a new document.
        // By adding the GitHub details here, they will be saved on user creation.
        user.githubUsername = githubProfile.login;
        user.githubId = githubProfile.id;
      }
      return true;
    },
  },
  pages: {
    signIn: "/",
  },
};

export default NextAuth(authOptions);
