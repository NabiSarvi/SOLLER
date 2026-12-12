# SOLLER deployment verification — 10 December 2026

Live URLs: https://soller.site and https://www.soller.site
HTTP redirects to HTTPS. Certificate expires 10 March 2027.

- Release: /opt/soller/releases/20261210-202500
- Private Node runtime: /opt/soller/runtime/current (22.24.0)
- Service: soller.service, loopback 127.0.0.1:5180, 384MB limit
- Environment: /etc/soller/runtime.env (root:soller, 0640)
- Nginx: /etc/nginx/sites-available/soller
- DNS: Spaceship root A 162.35.116.189; www CNAME soller.site
- Certbot webroot: /var/www/letsencrypt, certbot.timer active
- Renewal deploy hook: /etc/letsencrypt/renewal-hooks/deploy/soller-nginx

Verified: production health reports CoinGecko Pro; live SOL/BTC market context;
public wallet reads and pricing; sample cloud-to-holdings formation; share PNG
preview; default cloud restored after reload; no browser console errors.
Local syntax checks and all 11 tests passed.

TLDR PID remained 841892. TLDR service, maintenance file, and nginx config hashes
were identical before and after deployment. Global Node remains 18.19.1.
SOLLER showed zero restarts and about 55MB memory during verification.

The four-hour AI editorial workflow is not active. Current market wording uses
live, deterministic CoinGecko context. Snapshot benchmarks are browser-local.

Layout update: holdings with more than four displayed assets use two columns,
additional vertical rows, and a viewport height based on row count. Verified with
nine displayed groups: five rows, no callout/rock overlaps in the desktop check.

Reference composition correction: removed aligned pairs. The original four
staggered positions and dominant-asset sizing are restored for every wallet;
extra assets continue at irregular left/right offsets below them. Desktop check
with nine groups found zero label/rock overlaps.

Density/readability update: particle budget is distributed by squared island
width instead of equally. Contiguous ranges also drive the ticker surface veil;
repeat samples are offset slightly to avoid stacking identical points. Total
budget remains 140000. Small assets (<1.5% after the leading two) form a compact,
staggered three-across cluster. Larger reference positions and sizes are retained.
Small engraved tickers have a minimum size and more face width; long identifiers
are abbreviated on the rock while full labels remain available.
Desktop nine-group visual check: readable small tickers, zero label/rock overlaps,
no console errors. Build and syntax checks passed.

Full-frame desktop update: removed 1300/1400px container caps. Desktop hero plus
header fills the viewport; gutters, typography and logo scale with the display.
Particle point size tracks camera pixel scale to preserve apparent surface coverage
on wider screens. Checked 1920x1080 and 2560x1440: hero reaches viewport bottom,
main spans available width, no horizontal overflow. Nine-group holdings check had
zero callout/rock overlaps and no console errors. Mobile390px has no horizontal
overflow. Temporary browser viewport override was reset.

Token metadata/grouping: unknown Solana mints fall back to CoinGecko Onchain
multi-token metadata (50 mints per batch, at most100 per wallet refresh, hourly
batch cache with stale fallback). Only exact requested mint matches are accepted;
name/symbol/ID are validated. This lookup supplies names and CoinGecko IDs; quotes
continue to use the existing CoinGecko pricing path. DEX-only assets without a
CoinGecko quote remain explicitly unpriced.
Unnamed assets and shares strictly below0.5% enter Others; exact0.5% remains
eligible individually. All underlying balances remain in the wallet/snapshot.
Others shows priced subtotal plus unpriced count and expandable, scrollable details.
Verified14tests, real authenticated DEX200response and live root public wallet:
6individual assets plus Others, no console errors.
Documentation: https://docs.coingecko.com/reference/tokens-data-contract-addresses

Composition redesign: src/composition.js places actual warped-silhouette footprints
along a diagonal visual flow and packs smaller assets below, replacing fixed
coordinate rows. Shapes reserve external annotation lanes; ellipse spacing avoids
collisions and scene height derives from resulting bounds. Annotation search is
local to the corresponding rock instead of anywhere on the canvas. Verified
seven-group desktop preview with zero label/rock overlaps and no console errors;
15 tests including dominant/balanced composition frame bounds pass.

11 December compact-spacing revision: reduced collision padding and major-island
vertical steps; smaller islands start inside the lower open pockets of the major
composition rather than below the lowest major footprint. Small-asset anchors now
alternate left/right/center with tighter bands. Reduced minimum scene height and
outer vertical padding while retaining full-width framing and asymmetric sizes.
All15tests and production build pass.

11 December load performance work (live release20261211-064615):
- Baseline cold browser load: last particle download13.481s; all UI was blocked
  behind all7 particle fetches. Particle wire8,393,624bytes; JS605,663bytes.
- Optimized same-browser cold run: shell3.307s, hero5.652s, full scene8.466s.
  Particle wire6,663,409bytes; JS152,516bytes. Single-run network measurements,
  not universal timing guarantees. Cache-disabled test setting was restored.
- Lossless dictionary encoding preserves every float32 bit, original number of
  particles, color, placement and geometry. All7 assets passed byte-for-byte
  build verification and production HTTP decode verification.
- Precompressed Brotli/gzip for JS/CSS/packed particles; correct Vary and
  content-hashed immutable particle URLs. Gzip and identity fallbacks tested.
- Shell and market request precede graphics download; full-quality hero starts
  before remaining sculptures.17tests pass; local/live hero visual check and
  live cold-load console show no errors. Final wallet follow-up was interrupted
  by loss of browser availability; wallet functionality had passed prior checks.
