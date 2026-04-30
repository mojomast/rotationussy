# Rotation Agronomy Planner

Rotation is a VS Code extension for solopreneurs who want to operate their business like a resilient farm instead of an always-on factory. It maps crop-science ideas onto business operations: service crops, client fields, soil fertility, harvest index, monoculture risk, companion planting, fallow periods, and growing degree days for leads.

Tournament slot metadata: **Language: nim** and **Form Factor: vscode_extension**. VS Code extensions run on the TypeScript/JavaScript extension host, so the practical implementation in this scaffold is TypeScript while preserving the assigned slot identity.

## Features

- **Soil fertility / recovery map**: estimates which service lines are depleted or recovered after rest.
- **Harvest index ranking**: ranks services by revenue per hour adjusted by energy cost.
- **Monoculture alert**: warns when one client field dominates revenue.
- **Rotation plan**: proposes a seasonal service schedule while avoiding more than two consecutive seasons of the same service in a field type.
- **Fallow recommendation**: suggests planned rest when capacity or service soil is depleted.
- **Companion bundles**: identifies services with overlapping client fields for cross-sell bundles.
- **Growing degree days**: tracks cumulative relationship warmth needed for a lead to mature.

## Install / Develop

```bash
cd ~/builds/rotation
npm install
npm run compile
```

Open the folder in VS Code and press `F5` to launch an Extension Development Host.

## Commands

The extension contributes three commands:

- `rotation.openPlanner` — opens the webview dashboard with the latest saved or sample plan.
- `rotation.analyzeSample` — analyzes bundled sample business-farm data and stores the plan in VS Code `globalState` Memento.
- `rotation.exportPlan` — opens the current rotation plan as a Markdown document.

## Sample Data

The bundled sample models a small operator with four service crops:

- Strategy Consulting
- Implementation Sprint
- Coaching Retainer
- Template Products

Client fields include AnchorCo, North Studio, Cedar SaaS, and Bright Ops. AnchorCo starts at 56% of revenue, intentionally triggering a monoculture alert so the dashboard demonstrates diversification guidance.

## Formulas

- **Soil fertility recovery**: `f(t) = f_max × (1 - e^(-rest_days / τ))`, with `f_max = 100` and `τ = 14` days.
- **Harvest index**: `HI = revenue / (hours × energy_rating)`.
- **Monoculture risk**: `R = max(client_revenue_share)`; alert when `R > 0.50`.
- **Rotation recommendation**: greedy selection by harvest index with a constraint that the same service cannot be planted in the same field type more than two seasons in a row.
- **Growing degree days**: `GDD = Σ(max(0, warmth_daily - 5))`; a lead matures when accumulated GDD reaches the target.
- **Companion planting score**: Jaccard index, `shared clients / union clients`.

## Test Command

Tests are pure Mocha/Node tests against compiled pure TypeScript modules and do not require Electron or Xvfb:

```bash
npm test
```

`npm test` runs `npm run compile` and then `mocha "out/test/**/*.test.js"`.

## Storage

Saved analysis uses VS Code Memento (`context.globalState`). The extension does not use SQLite or external APIs.
