import NextAuth from "next-auth";

const issuer = process.env.AUTH_THUNDERID_ISSUER?.trim();
const clientId = process.env.AUTH_THUNDERID_ID?.trim();
const clientSecret = process.env.AUTH_THUNDERID_SECRET?.trim();

export const thunderIdConfigured = Boolean(
  issuer && clientId && clientSecret && process.env.AUTH_SECRET,
);

const { auth, handlers, signIn, signOut } = NextAuth({
  providers: thunderIdConfigured ? [{
    id: "thunderid",
    name: "ThunderID",
    type: "oidc",
    issuer,
    clientId,
    clientSecret,
    client: { token_endpoint_auth_method: "client_secret_basic" },
    authorization: { params: { scope: "openid profile email" } },
    checks: ["pkce", "state", "nonce"],
  }] : [],
  pages: { signIn: "/", error: "/" },
  session: { strategy: "jwt" },
  callbacks: {
    session({ session, token }) {
      if (session.user && token.sub) session.user.id = token.sub;
      return session;
    },
  },
});

export async function getSignedInUser() {
  if (!thunderIdConfigured) return null;

  const session = await auth();
  return session?.user?.id ? session.user : null;
}

export { handlers, signIn, signOut };
