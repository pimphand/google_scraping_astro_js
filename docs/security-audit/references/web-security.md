# Node.js, Astro, Vue and TypeScript checklist

## Node.js / APIs
- Trace authentication, session rotation, logout, JWT algorithm/issuer/audience/expiry validation and server-side object/tenant authorization. Deny by default.
- Validate input with schemas; use parameterized SQL; allowlist dynamic identifiers. Avoid shell interpolation, unsafe deserialization, prototype pollution and unsafe path joins.
- For URL fetching/browser automation, allowlist destinations and validate redirects and resolved IPs; reject private, loopback, link-local and metadata endpoints unless explicitly required. Enforce egress restrictions, timeouts, bounded concurrency and response size.
- Check CORS allowlists, CSRF for cookie auth, Secure/HttpOnly/SameSite cookies, upload limits, rate limits, proxy trust and error redaction.
- Review npm lifecycle scripts, lockfile integrity, dependency advisories and supported runtime versions. Do not run npm audit fix --force.

## Astro
- Identify static vs SSR/hybrid rendering and adapter. Enforce auth in server endpoints/actions and middleware; never rely on client guards alone.
- Check prerendered pages and caches for private data. Review public environment variables (PUBLIC_ prefix), client bundles, hydration props and server-only modules for secrets.
- Review set:html, untrusted redirects, content rendering, form origin/CSRF checks and adapter-specific security configuration. Verify framework-version-specific behavior.

## Vue
- Trace v-html, innerHTML, dynamic URLs and untrusted templates. Prefer escaped interpolation; sanitize necessary HTML with a maintained sanitizer.
- Never compile untrusted templates. Route guards and hidden buttons are not authorization. Review token storage, API client error handling, state hydration and VITE_ public environment variables.
- Check CSP compatibility, third-party scripts, dependency versions and source-map exposure.

## Tests
Add negative tests for unauthenticated requests, cross-tenant access, invalid inputs, malicious HTML rendered as inert text, rejected URLs and sensitive data leakage. Use local fixtures and mock services. Review PostgreSQL least privilege, Redis authentication/network isolation and secret redaction.
