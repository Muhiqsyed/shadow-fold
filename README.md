# Shadow Fold

An offline courtyard sketch pad for site planners deciding where to place one vertical shade screen. Compare two layouts against three fixed light directions, check individual seats, and keep a CSV of the tradeoff.

## Open on Windows (or macOS/Linux)

1. Extract the folder.
2. Open `dist/index.html` in a current Edge, Chrome, or Firefox. No installation, internet, or server is needed.
3. Click **East light**, **South light**, and **West light** to see both shade footprints on the same grid. Seat coverage is also listed beneath the map.
4. Change the two ends or height of either screen, then click **Compare layouts**. Click **Download coverage CSV** to receive all 18 seat results, with the light angles and entered screen dimensions.

**Try this:** The sample covers 2 of 9 seat–light combinations in layout A and 6 of 9 in layout B. B covers at least two seats in every preset; A covers none in its worst preset. In layout B, try setting End X and End Y equal to their Start values. The comparison rejects the collapsed screen, leaves the last valid map visible, and disables export until the input is fixed or reset.

## What it calculates

The grid is in metres, with X east and Y north. A finite vertical screen is represented by a line at ground level and a height. Each top endpoint projects opposite the incoming light by `height / tan(elevation)`. Its two projected points and two base points form the ground footprint. A seat is covered if its center is inside or on the boundary of that footprint; a degenerate footprint, such as overhead light, counts as zero coverage. The score counts each seat once per preset, not the amount of shaded floor. The three light presets are equally weighted by design.

Fictional sample only. Assumes flat ground, infinitely distant directional light, point targets and a perfectly opaque upright screen. No weather, solar-position calculation, structures around the yard, reflection, or engineering advice. AI-assisted demo, not validated for construction.

## Source and tests

`dist/index.html` contains the full interface and calculation source. The core and UI are separate inline scripts to keep the exact tested source usable offline. No browser or Python packages required. Node.js 18+ is needed only for the development tests.

```powershell
node --test tests/shadow.test.cjs
```

The tests cover known distances, opposite directions, overhead and degenerate directions, reversed endpoints, geometric input errors, 1,960 comparisons with a separate ray-intersection implementation, sample counts, and CSV output.
