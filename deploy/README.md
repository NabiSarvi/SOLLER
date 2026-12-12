# SOLLER deployment

Current target: same Ubuntu VPS as TLDR, isolated under /opt/soller, user soller,
loopback port5180 and its own systemd unit. TLDR maintenance and services are not
part of this deployment. Live at https://soller.site since 10 December 2026.
Release: /opt/soller/releases/20261210-202500. Node22.24.0 is installed privately
under /opt/soller/runtime/current; global Node18 and TLDR remain unchanged.
Spaceship DNS: root A162.35.116.189, www CNAME soller.site.
HTTPS uses deploy/nginx.https.conf and the existing certbot webroot method.
Certificate expires10March2027; certbot.timer renews it automatically and
/etc/letsencrypt/renewal-hooks/deploy/soller-nginx reloads nginx after renewal.

1. Build/test locally: npm ci, npm test, npm run check, npm run build.
2. Package: python scripts/package-release.py. Archive and SHA256 are in .local/.
3. With authenticated SSH, check available RAM/disk, private Node22 and whether5180 is free.
   Verify existing known host against TLDR's known_hosts; never disable host checking.
4. Upload the archive; verify SHA256; unpack to a new /opt/soller/releases/TIMESTAMP.
5. Create /etc/soller/runtime.env privately from .env.example. The real CoinGecko key
   belongs only there (never in the archive/browser/source). Use NODE_ENV=production,
   HOST=127.0.0.1, PORT=5180, TRUST_PROXY=1.
6. Run sh deploy/install.sh /opt/soller/releases/TIMESTAMP. The unit has CPU/memory
   limits; it binds loopback only. Verify /api/health, /api/market and a public wallet.
7. Once the domain is owned, set root A and (optional)www records to162.35.116.189.
   Verify this is still the server's current IP before changing DNS. Do not add AAAA
   unless IPv6 is configured. No extra hosting or paid RPC plan is required to start.
8. Substitute the exact owned domain into deploy/nginx.conf.template; install as a
   separate nginx site, run nginx -t, then reload nginx. Do not edit TLDR's site.
   Add HTTPS with the server's existing ACME/certbot method after DNS propagates.
9. Verify HTTPS, same-origin API, key absence in browser assets, mobile layout and
   wallet/share-card behavior. HTTP access is not the final launch state.

Rollback: point /opt/soller/current to the previous reviewed release and restart
only soller.service. Keep the prior env and service configuration privately backed
up. If the first release fails, disable only the new SOLLER nginx site/unit.

The four-hour Codex editorial/news workflow is not scheduled yet. Current hero
copy is deterministic, fact-bound CoinGecko context with source and freshness.
A broader source-researched editorial workflow is a separate integration after
server/domain deployment. No LLM API is required for the current implementation.

API access supplied for the hackathon expires31December2026. Confirm provider
access before that date; key errors show unavailable data rather than invented
prices. Public RPC remains a shared free service and may rate-limit; both configured
endpoints are tried, caches coalesce requests, and the UI shows explicit failures.
