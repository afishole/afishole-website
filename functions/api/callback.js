// Cloudflare Pages Function: GET /api/callback
// Finishes the Decap CMS admin login started by /api/auth:
// GitHub redirects the admin popup here with a one-time code, this
// exchanges the code for an access token (using the OAuth App
// credentials from the environment — never from code), then hands
// the token to Decap in the admin window via the standard Decap
// postMessage handshake:
//   popup -> opener: "authorizing:github"
//   opener -> popup: "authorizing:github" (echo)
//   popup -> opener: 'authorization:github:success:{"token":...,"provider":"github"}'
// The token is only ever posted to this site's own origin.

const STATE_COOKIE = "decap_oauth_state";
const CLEAR_STATE_COOKIE =
  `${STATE_COOKIE}=; Path=/api; Max-Age=0; HttpOnly; Secure; SameSite=Lax`;

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const githubError = url.searchParams.get("error");

  if (githubError) {
    return resultPage(
      "error",
      { message: `GitHub login was not completed (${githubError}).` },
      "GitHub login was not completed. Close this window and try again."
    );
  }
  if (!code) {
    return resultPage(
      "error",
      { message: "Missing authorization code from GitHub." },
      "Missing authorization code from GitHub. Close this window and try again."
    );
  }
  if (!env.GITHUB_CLIENT_ID || !env.GITHUB_CLIENT_SECRET) {
    return resultPage(
      "error",
      { message: "Admin login is not configured on the server." },
      "Admin login is not configured yet: GITHUB_CLIENT_ID / " +
        "GITHUB_CLIENT_SECRET are missing from the Cloudflare Pages " +
        "environment variables. See README.md."
    );
  }

  // The state must match the cookie set by /api/auth.
  const cookieState = readCookie(request.headers.get("Cookie"), STATE_COOKIE);
  if (!state || !cookieState || state !== cookieState) {
    return resultPage(
      "error",
      { message: "Login state mismatch. Please try again." },
      "Login state mismatch. Close this window and try logging in again."
    );
  }

  let token;
  try {
    const exchange = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        "User-Agent": "afishole-water-gardens-admin",
      },
      body: JSON.stringify({
        client_id: env.GITHUB_CLIENT_ID,
        client_secret: env.GITHUB_CLIENT_SECRET,
        code,
        redirect_uri: `${url.origin}/api/callback`,
      }),
    });
    const data = await exchange.json().catch(() => ({}));
    if (!exchange.ok || !data.access_token) {
      const detail = data.error_description || data.error || `HTTP ${exchange.status}`;
      return resultPage(
        "error",
        { message: `GitHub token exchange failed: ${detail}` },
        "GitHub login failed. Close this window and try again."
      );
    }
    token = data.access_token;
  } catch {
    return resultPage(
      "error",
      { message: "Could not reach GitHub to finish login." },
      "Could not reach GitHub to finish login. Close this window and try again."
    );
  }

  return resultPage(
    "success",
    { token, provider: "github" },
    "Login complete — you can close this window."
  );
}

function readCookie(header, name) {
  if (!header) return null;
  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return rest.join("=");
  }
  return null;
}

// The standard Decap CMS auth result page. The payload is embedded
// as JSON with "<" escaped so it can never break out of the script.
function resultPage(status, payload, visibleText) {
  const message = `authorization:github:${status}:${JSON.stringify(payload)}`;
  const html = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>Admin login</title></head>
<body>
<p>${visibleText}</p>
<script>
(function () {
  var message = ${JSON.stringify(message).replace(/</g, "\\u003c")};
  function receiveMessage(e) {
    // Only hand the result to the admin page on this same site.
    if (e.origin !== window.location.origin) return;
    if (!window.opener) return;
    window.opener.postMessage(message, e.origin);
    window.removeEventListener("message", receiveMessage, false);
  }
  window.addEventListener("message", receiveMessage, false);
  if (window.opener) {
    window.opener.postMessage("authorizing:github", window.location.origin);
  }
})();
</script>
</body>
</html>`;
  return new Response(html, {
    status: status === "success" ? 200 : 400,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "Set-Cookie": CLEAR_STATE_COOKIE,
    },
  });
}
