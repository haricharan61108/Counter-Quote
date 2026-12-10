# Answers

- **Name:**
- **Email** (the one you applied with):
- **Phone** (optional):

A few sentences each is plenty.

## 1. What did you need to research, and how did you do it?

I had to learn how a US countertop shop turns a kitchen layout into a price: what they charge for, in what units, and how they measure an L or U shape. I read measuring guides and fabricator pricing guides, cross-checked price ranges across several sources, and looked at CounterGo (Moraware), an existing countertop drawing and quoting tool, to see how professionals calculate square footage. The key findings: stone is priced per square foot, edge shapes per linear foot of visible edge, and cutouts per item; standard depth is 25.5 in; areas are rounded up; and the inside corner of an L or U must be counted only once. My notes and sources are in `RESEARCH.md`.

- https://buildersontario.com/how-to-measure-kitchen-countertops/
- https://countergohelp.moraware.com/article/1216-how-sq-footage-is-calculated

## 2. How did you decide what to charge for, and how?

I charge for what showed up consistently across the sources, in the unit shops actually use: material per square foot (installed), edge profile per foot of exposed edge only (wall-side edges are free), sinks, cooktops and faucet holes per item, seams beyond the first one, and a minimum job charge for small jobs. Default prices sit in the middle of the ranges I found; the three without a consistent source (minimum charge and the rest) are marked as assumptions. All prices live in one file (`frontend/src/quote/prices.ts`) because they vary a lot by region and shop.

The quote shows the calculation behind every line ("34 sq ft × $80") so a shop owner can check it at a glance. Area comes from the counter's traced outline, so the corner can't be double counted, and each edge can be clicked to mark it as against a wall or finished.

## 3. How did you use AI? Where did it help, and how did you lead it?

I used Claude throughout, as a pair programmer and research assistant. It helped me understand the starter project, find and summarise pricing sources, and write most of the code. I led it by:

- splitting the work into small steps (research → saving the drawing → pricing engine → UI) and only moving on once each step ran on my machine;
- deciding the scope: simple shapes done well rather than every optional feature, and a short research document instead of a long one;
- asking for the pricing logic to be pure functions with tests, built before the UI, and checking the tests against the worked example from my research ($3,240);


## 4. What would you ask an industry expert to check or improve this?

1. Do you price by measured square feet or by whole slabs used, and when do you switch?
2. Are my assumed prices (minimum job $1,000, seam $100) realistic?
3. Where do you place seams, and do customers pay for them?

## 5. What did you leave out, and what would you work on next?

Left out to keep the scope small and solid: angled legs, bump-outs and islands; backsplash; radius corners; slab layout and pricing by slab; editing the price list in the app; and tax or delivery.

Next I would add: a price-settings page saved per shop (prices are already one config object); backsplash and islands (both are extra rectangles in the same outline model); dragging sinks to a position; and slab-based pricing, which the research shows real shops use.

## How to run it

The exact steps from a fresh unzip, and anything we need to install.

Install the .NET 8 SDK or newer, Node.js 20.19+ or 22.12+, and (optionally) Docker.

Terminal 1, backend (http://localhost:5080, Swagger at /swagger):

    cd backend/CounterQuote.Api
    dotnet run

Terminal 2, frontend (http://localhost:5173):

    cd frontend
    npm install
    npm run dev

Tests:

    cd backend && dotnet test
    cd frontend && npm test

The database is created and migrated automatically on first run.

## What we should know to evaluate it

What to try first, features we might miss, and known problems.

**Try first:** open Sample: Kitchen, choose Quartz, Bullnose edge, 1 undermount sink, with legs of 120 and 96 in. The quote should be 34 sq ft, 18 ft of edge, and $3,240. This matches the worked example in `RESEARCH.md` and a unit test.

**Easy to miss:**
- Click any edge in the drawing to switch it between "against wall" (grey, not charged) and "finished" (orange).
- The quote updates live as you type. Save stores the drawing and the total, and the job list shows the price.
- Impossible sizes (for example an L side shorter than the counter depth) show an error and disable Save.
- A small vanity (31 × 22 in) shows the minimum job charge as its own line.

**Design choices:**
- The drawing is stored as one JSON column on `Job` rather than in separate tables, because it is always loaded and saved as a whole.
- The pricing logic (`frontend/src/quote/`) is plain TypeScript with no UI, tested with Vitest. Geometry knows nothing about money, and pricing knows nothing about shapes.
- Area uses the shoelace formula on the counter's outline, so the corner overlap is handled automatically.

**Known limits:** sinks and cooktops are drawn evenly along the back run (their position doesn't affect price). Seam placement is a simple rule (corners, plus runs over 120 in). Prices are defaults, not one shop's real prices.

## Screenshots

Add 2–3 to your project and list them here.

Screenshots are there in /screenshots.

/screenshots/01-l-shape-quote.png: L-shape with the itemised $3,240 quote
/screenshots/02-u-shape.png: U-shape with two seams
/screenshots/03-vanity-minimum.png: small vanity showing the minimum job charge
