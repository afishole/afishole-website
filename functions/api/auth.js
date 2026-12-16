// Cloudflare Pages Function: GET /api/auth
// Starts the Decap CMS admin login: redirects the admin popup to
// GitHub's OAuth authorize page. GitHub then sends the browser back
// to /api/callback (functions/api/callback.js), which finishes the
// login and hands the token to Decap.
//
// Setup (Karra's own free accounts — see README.md, "The visual admin"):
//   1. GitHub -> Settings -> Developer settings -> OAuth Apps:
//        Homepage URL:               https://afishole-water-gardens.pages.dev
//        Authorization callback URL: https://afishole-water-gardens.pages.dev/api/callback
//   2. Cloudflare Pages project "afishole-water-gardens" ->
//      Settings -> Environment variables (Production):
//        GITHUB_CLIENT_ID      the OAuth App's Client ID
//        GITHUB_CLIENT_SECRET  the OAuth App's Client Secret (encrypt it)
// No secret is stored in this code — both values come from the
// environment at request time. When afishole.com becomes the live
// domain, update the OAuth App URLs, admin/config.yml base_url,
// and nothing here (the callback address is derived from the
// request origin).

const STATE_COOKIE = "decap_oauth_state";

export async function onRequestGet({ request, env }) {
  if (!env.GITHUB_CLIENT_ID) {
    return new Response(
      "Admin login is not configured yet: GITHUB_CLIENT_ID is missing " +
        "from the Cloudflare Pages environment variables. See README.md.",
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }

  // Random state guards against login CSRF: it is stored in a
  // short-lived HttpOnly cookie and checked in /api/callback.
  const state = crypto.randomUUID().replace(/-/g, "");
  const origin = new URL(request.url).origin;

  const authorize = new URL("https://github.com/login/oauth/authorize");
  authorize.searchParams.set("client_id", env.GITHUB_CLIENT_ID);
  authorize.searchParams.set("redirect_uri", `${origin}/api/callback`);
  authorize.searchParams.set("scope", "repo,user");
  authorize.searchParams.set("state", state);

  return new Response(null, {
    status: 302,
    headers: {
      Location: authorize.toString(),
      "Cache-Control": "no-store",
      "Set-Cookie":
        `${STATE_COOKIE}=${state}; Path=/api; Max-Age=600; ` +
        "HttpOnly; Secure; SameSite=Lax",
    },
  });
}
