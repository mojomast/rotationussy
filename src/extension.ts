import * as vscode from 'vscode';
import { analyzeBusinessFarm, sampleClients, sampleLeadWarmth, sampleServices, sampleWorkLog } from './agronomy';
import { RotationAnalysis } from './model';

const STATE_KEY = 'rotation.lastPlan';

export function activate(context: vscode.ExtensionContext) {
  context.subscriptions.push(
    vscode.commands.registerCommand('rotation.openPlanner', () => openPlanner(context)),
    vscode.commands.registerCommand('rotation.analyzeSample', async () => analyzeSample(context)),
    vscode.commands.registerCommand('rotation.exportPlan', async () => exportPlan(context))
  );
}

async function openPlanner(context: vscode.ExtensionContext): Promise<void> {
  const analysis = getOrCreateAnalysis(context);
  const panel = vscode.window.createWebviewPanel(
    'rotationPlanner',
    'Rotation Agronomy Planner',
    vscode.ViewColumn.One,
    { enableScripts: false }
  );
  panel.webview.html = renderDashboard(analysis);
}

async function analyzeSample(context: vscode.ExtensionContext): Promise<void> {
  const analysis = analyzeBusinessFarm({
    services: sampleServices,
    clients: sampleClients,
    workLog: sampleWorkLog,
    leadWarmth: sampleLeadWarmth,
    asOf: new Date('2026-04-30T00:00:00Z')
  });
  await context.globalState.update(STATE_KEY, analysis);
  vscode.window.showInformationMessage(`Rotation analysis saved. ${analysis.monoculture.message}`);
}

async function exportPlan(context: vscode.ExtensionContext): Promise<void> {
  const analysis = getOrCreateAnalysis(context);
  const doc = await vscode.workspace.openTextDocument({
    language: 'markdown',
    content: planToMarkdown(analysis)
  });
  await vscode.window.showTextDocument(doc, { preview: false });
}

function getOrCreateAnalysis(context: vscode.ExtensionContext): RotationAnalysis {
  const stored = context.globalState.get<RotationAnalysis>(STATE_KEY);
  if (stored) {
    return stored;
  }
  return analyzeBusinessFarm();
}

export function planToMarkdown(analysis: RotationAnalysis): string {
  const lines: string[] = [
    '# Rotation Agronomy Plan',
    '',
    `## Monoculture Alert`,
    `${analysis.monoculture.alert ? '⚠️' : '✅'} ${analysis.monoculture.message}`,
    '',
    '## Harvest Index Ranking',
    ...analysis.harvestRanking.map((item, index) => `${index + 1}. ${item.service}: ${item.harvestIndex}`),
    '',
    '## Soil Fertility Map',
    ...analysis.soil.map(item => `- ${item.service}: ${item.currentFertility}/100 (${item.status}, recovered ${item.recoveryAfterRest}/100)`),
    '',
    '## Rotation Plan',
    '| Season | Field | Service Crop | Expected HI |',
    '|---|---|---|---:|',
    ...analysis.plan.map(slot => `| ${slot.season} | ${slot.field} | ${slot.service} | ${slot.expectedHarvestIndex} |`),
    '',
    '## Fallow Recommendation',
    analysis.fallowRecommendation,
    '',
    '## Companion Bundles',
    ...analysis.companions.map(bundle => `- ${bundle.services.join(' + ')}: ${bundle.score} (${bundle.sharedClients.join(', ')})`),
    '',
    '## Growing Degree Days',
    `Lead warmth GDD: ${analysis.gdd.accumulated}/${analysis.gdd.target} — ${analysis.gdd.mature ? 'mature' : 'keep cultivating'}`,
    ''
  ];
  return lines.join('\n');
}

function renderDashboard(analysis: RotationAnalysis): string {
  const planRows = analysis.plan.map(slot => `<tr><td>${escapeHtml(slot.season)}</td><td>${escapeHtml(slot.field)}</td><td>${escapeHtml(slot.service)}</td><td>${slot.expectedHarvestIndex}</td></tr>`).join('');
  const soilCards = analysis.soil.map(item => `<li><strong>${escapeHtml(item.service)}</strong>: ${item.currentFertility}/100 — ${escapeHtml(item.status)}</li>`).join('');
  const harvest = analysis.harvestRanking.map(item => `<li>${escapeHtml(item.service)}: ${item.harvestIndex}</li>`).join('');
  const companions = analysis.companions.map(bundle => `<li>${escapeHtml(bundle.services.join(' + '))}: ${bundle.score}</li>`).join('');
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Rotation Agronomy Planner</title>
<style>
body { font-family: var(--vscode-font-family); padding: 1.5rem; line-height: 1.5; }
.grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 1rem; }
.card { border: 1px solid var(--vscode-panel-border); border-radius: 8px; padding: 1rem; background: var(--vscode-editor-background); }
table { border-collapse: collapse; width: 100%; }
th, td { border: 1px solid var(--vscode-panel-border); padding: 0.4rem; text-align: left; }
.alert { color: ${analysis.monoculture.alert ? 'var(--vscode-errorForeground)' : 'var(--vscode-testing-iconPassed)'}; font-weight: 700; }
</style>
</head>
<body>
<h1>Rotation Agronomy Planner</h1>
<p>Business operations modeled as crop rotation: plant services, rest depleted soil, avoid monoculture, and harvest at the right time.</p>
<div class="grid">
<section class="card"><h2>Monoculture Risk</h2><p class="alert">${escapeHtml(analysis.monoculture.message)}</p></section>
<section class="card"><h2>Fallow</h2><p>${escapeHtml(analysis.fallowRecommendation)}</p></section>
<section class="card"><h2>Growing Degree Days</h2><p>${analysis.gdd.accumulated}/${analysis.gdd.target} (${analysis.gdd.mature ? 'mature lead' : 'cultivate more warmth'})</p></section>
</div>
<section><h2>Soil Fertility Map</h2><ul>${soilCards}</ul></section>
<section><h2>Harvest Index Ranking</h2><ol>${harvest}</ol></section>
<section><h2>Rotation Plan</h2><table><thead><tr><th>Season</th><th>Field</th><th>Service</th><th>Expected HI</th></tr></thead><tbody>${planRows}</tbody></table></section>
<section><h2>Companion Bundles</h2><ul>${companions}</ul></section>
</body>
</html>`;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>'"]/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[char] ?? char));
}

export function deactivate() {}
