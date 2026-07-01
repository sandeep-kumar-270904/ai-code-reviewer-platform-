import NextAuth from "next-auth"
import GithubProvider from "next-auth/providers/github"

const handler = NextAuth({
  providers: [
    GithubProvider({
      clientId: process.env.GITHUB_ID as string,
      clientSecret: process.env.GITHUB_SECRET as string,
    }),
  ],
  pages: {
    signIn: "/",
  },
  callbacks: {
    async session({ session, token }) {
      // Pass the github username/id to the session
      if (session.user) {
        // @ts-ignore
        session.user.id = token.sub
      }
      return session
    }
  }
})

export { handler as GET, handler as POST }
