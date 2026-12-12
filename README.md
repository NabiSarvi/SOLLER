# SOLLER

Particle-based Solana wallet viewer. The default is the reference-derived nebula;
only an explicit wallet/sample action forms holdings. Approved visual behavior is
preserved: fixed holdings camera, gentle hero yaw, circular movement-triggered
scatter, engraved tickers and collision-aware callouts.

## Run

- Node20.11+; npm ci; npm run dev opens127.0.0.1:5173.
- Optional private .env (template: .env.example) or process environment sets
  COINGECKO_API_KEY. A key selects CoinGecko Pro; no key selects public API limits.
- npm test; npm run check; npm run build.
- Production: NODE_ENV=production npm start, default127.0.0.1:5180.
- Live: https://soller.site (deployed 10 December 2026). Operations: deploy/README.md.

## Data and behavior

- Native SOL and both SPL programs; duplicate token accounts aggregate by mint.
- CoinGecko Solana mint-to-ID metadata, daily cache, batched pricing, per-price
  timestamps, explicit unpriced balances and stale-price status. Unknown assets
  remain visible by abbreviated mint, with no invented price.
- Server-only key, bounded caches, request coalescing, upstream timeouts, read-only
  RPC fallback, client request limits and same-origin production security headers.
- Live SOL/BTC market context replaces illustrative hero numbers. Editorial copy
  is deterministic and sourced; four-hour AI-written/news publishing is NOT active.
- Screen This Moment stores quantities/prices locally and exports a share PNG.
  Saved assets can be repriced independently after being moved/sold. Missing quote
  data is explicit. The card hides the address and can hide dollar totals.
- Assets with no price at capture are excluded from the benchmark and counted.
  This is fixed-basket value change, not realized trading profit/loss.
- No server database of wallet addresses. Credentials never enter client bundles.
  Nginx template disables query-string API access logs.

## Verification

11 backend/snapshot tests pass. Real Pro key, SOL/BTC quotes, free Solana RPC,
CoinGecko mint mapping, production HTTP/CSP and traversal protection were verified.
Browser exercised a real public wallet and snapshot capture. No paid RPC or LLM API
was purchased. Production archive excludes credentials, caches and local files.

## Visual development history

Earlier notes below describe successive visual prototypes; the current behavior
above and deployment guide supersede old prototype-only limitations.

## Reference fidelity revision

Procedural slabs/cones replaced with point sculptures sampled from the supplied concept, following TLDR intro-demo's reference-derived headphone implementation. Source silhouette, color and shading are preserved in XYZ/RGB binary buffers under public/particles. No reference bitmap or texture is loaded by the app. Rebuild via scripts/sample_reference.py (requires the original local reference path, Pillow and NumPy).

These are shallow-depth reference-view sculptures, not reconstructed watertight meshes. Orbit angles are deliberately bounded to preserve their silhouettes; a true arbitrary-angle 360-degree reconstruction is not implemented. The current four sample token forms are reference-specific; generic token identity geometry needs a separate pass before broad wallet support.

## Motion and wallet-entry revision

- Camera is fixed orthographic; all orbit/drag/zoom controls removed, including hero yaw.
- Shared 140,000-particle buffer morphs from animated address prompt into holdings. Motion-triggered eight-point mouse trail follows the TLDR wake approach, with exponential recovery. Every point gets bounded idle motion. Reduced-motion preference suppresses movement and makes formation immediate.
- Baked-in token names/logo removed from point-data material patches. Dynamic white beveled TextGeometry supplies tickers for every holding, independent of particle scatter.
- 30 deterministic geometry recipes vary four approved reference silhouettes (stretch, height, skew, ridge); these are reusable derived variants, not 30 independently illustrated assets. Asset mint/ticker chooses its stable variation.
- Default state has no sample holdings. Explicit Try sample wallet allows visual testing. Actual successful wallet reads persist the address and cached balances in localStorage; cached data is labeled and can be refreshed by submitting again.
- IntersectionObserver delays formation until the holdings section enters view, and replays after leaving/re-entering. Existing cached holdings preload without becoming visible above the section.
- Browser verified empty state, sample formation, separate solid ticker geometry, fixed view and pointer-wake activity. Syntax and build pass.

## Nebula, material-contact lettering and silhouette variation

Replaced the text prompt with a Solana-colored spiral nebula and a narrow continuous particle filament from the hero logo's left tip to holdings. Cloud and destination share destination RGB values during formation, preserving the rock material palette. Three-second staggered, curved gathering replaces the immediate ease-out morph. Fixed camera and pointer wake remain.

Ticker geometry now scales with both island width and allocation, has a shallow bevel, surface placement and an offset dark contact-shadow mesh. Thirty distinct silhouette/undercut recipes now alter profiles, ledge proportions and asymmetric crystal bottoms; top surfaces stay planar. Variants are selected without duplication within a portfolio. These remain generated variants of the approved reference-derived sculptures, not thirty new source illustrations.

## Supplied flowing-nebula reference

Replaced the procedural spiral with 140,000 XYZ/RGB samples from the new user-supplied nebula composition. Sampling removes captions and preserves the asymmetric teal/violet channels, bright knots and diffuse wisps. No source bitmap is shipped or rendered. A subtle additive particle halo provides glow. Small bounded displacement and pointer wake preserve reference contours; the same point population morphs into holdings. The approved hero-to-holdings filament and ticker integration remain.

Browser reviewed the initial cloud and exercised sample formation with no console errors. npm run check and npm run build pass.

## Attached flowing ribbon, live aura and immutable morph colors

Ribbon head is anchored to the middle Solana bar's actual left edge and tracks logo float. A 256-sample centerline/width texture from the reference drives real downstream point advection, replacing in-place jitter. Cloud has bounded lateral sway, slow yaw, per-particle depth drift and local movement. Removed the four leader endpoints and line paths from the nebula mask.

Morph RGB now comes exclusively from immutable aFromColor. Hue/brightness matching permutes destination positions to appropriate fixed-color particles; no color interpolation or intermediate blue palette exists. Glow opacity is constant across cloud and rock states. Numerical check validates target bijection and unchanged input RGB; browser sample formation reports immutable-per-particle and no console errors. Default cloud restored for review.

## Rock-authoritative palette and cloud circulation

Corrected color mapping direction: exact reference rock RGB stays paired with its original destination positions; those colored particles are placed backward into the cloud by hue/brightness matching. Default cloud preloads the sample rock palette. Sample formation reuses identical initial cloud coordinates when palettes match. Shader continues using immutable aFromColor; it never blends RGB mid-morph. Cloud-only tangent vectors around the four luminous knots create continuous local looping circulation, depth motion and lateral sway, fading out as particles settle. Hero attachment moved to the lowest slab's bottom-left tip (reference 363,319), tracking its float.

Browser confirms restored rock material, lower-tip connection, successful sample formation and no shader errors; initial cloud restored for review. Syntax/build checks pass.

## Double cursor wake, trimmed lower-right bevel and logo sway

Cursor displacement doubled 48 -> 96 CSS pixels; exponential decay constant doubled 330 -> 660 ms for every particle scene. Radius and other interactions preserved. Hero now has slow +/-12-degree in-plane sway (reduced-motion aware). Ribbon attachment projects the actual transformed lower-left anchor each frame, so it stays connected. Trimmed lower slab violet overspill outside its diagonal bevel; right bevel retains neutral dark/silver shading rather than purple fringe. Browser reviewed logo and pointer wake with no console errors; syntax/build pass.

## Horizontal yaw and circular repulsion

Hero sway corrected from in-plane Z rotation to +/-12-degree vertical-axis Y yaw; vertical bob removed. Ribbon remains attached through projected transformed anchor. Replaced independent XY scatter with circular radial exclusion: 64px inner radius with 26px soft edge, 80% of points pushed into an outer radial band, 20% retain their positions. Current cursor sustains the field; eight fading trail positions preserve the 660ms release. Browser screenshot verified circular cleared interior with sparse remaining particles and no square-shaped displacement; no shader errors.

Ticker suggestion discussed, not implemented in this revision: shallow inlaid lettering with narrow contact occlusion and edge overlap may integrate better than floating extrusion.

## Mouseover rollback

Owner rejected radial exclusion. Restored the prior movement-triggered scatter exactly: Gaussian trail influence, 96px mixed-direction displacement, 660ms decay. No sustained cursor hole or 80/20 exclusion remains. Horizontal logo yaw and all other visuals preserved.

## Collision-aware portfolio callouts

Replaced fixed translated labels and CSS pseudo-element lines with projected rock-bound layout and SVG leader polylines. Candidate positions are scored against every rock footprint, already placed label, and connector path. Exterior empty space is preferred, with resize/font-load relayout. Leaders terminate at sampled points on their own rock surface. Sample portfolio browser review confirms USDC no longer covers JUP and all four annotations remain readable. Labels expose data-rock-overlaps for layout QA.
