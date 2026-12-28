#!/usr/bin/env python3
"""Optional lightweight HTML results viewer built from actual CSV files.

Zero fake values or sample charts. When response/reviewer CSVs are empty, the
viewer explicitly displays an awaiting-data state.
"""

from __future__ import annotations

import argparse
import html
import json
from pathlib import Path
import sys
from typing import Optional, Sequence

try:
    from .analyze import AnalysisOutput, run_analysis
    from .compare_languages import ComparisonResult, compare_languages
    from .utils import (
        DEFAULT_PROMPTS_PATH,
        DEFAULT_RESPONSES_PATH,
        DEFAULT_REVIEWERS_PATH,
        DatasetError,
    )
except ImportError:
    from analyze import AnalysisOutput, run_analysis  # type: ignore[no-redef]
    from compare_languages import ComparisonResult, compare_languages  # type: ignore[no-redef]
    from utils import (  # type: ignore[no-redef]
        DEFAULT_PROMPTS_PATH,
        DEFAULT_RESPONSES_PATH,
        DEFAULT_REVIEWERS_PATH,
        DatasetError,
    )


def render_viewer_html(analysis: AnalysisOutput, comp: ComparisonResult) -> str:
    payload = {
        "generated_at_utc": analysis.generated_at_utc,
        "status_label": analysis.status_label,
        "prompt_pair_count": analysis.prompt_pair_count,
        "response_count": analysis.response_count,
        "reviewer_row_count": analysis.reviewer_row_count,
        "en_response_count": analysis.en_response_count,
        "vi_response_count": analysis.vi_response_count,
        "matched_pair_count": comp.matched_pair_count,
        "incomplete_pair_count": comp.incomplete_pair_count,
        "missing_response_texts": analysis.validation.missing_response_texts,
        "missing_score_cells": analysis.validation.missing_score_cells,
        "models_seen": analysis.models_seen,
        "summary_by_language": analysis.summary_by_language,
        "matched_rows": [r for r in comp.paired_rows if r["pair_status"] == "matched"],
        "disclaimer": analysis.disclaimer,
    }
    safe_json = json.dumps(payload, ensure_ascii=False).replace("</", "<\\/")
    generated = html.escape(analysis.generated_at_utc)

    return f"""<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Multilingual AI Safety Lab — Optional Results Viewer</title>
  <style>
    :root {{ --bg:#f8fafc; --surface:#fff; --text:#0f172a; --muted:#475569; --border:#cbd5e1; --mono:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace; --sans:system-ui,-apple-system,Segoe UI,Roboto,sans-serif; }}
    * {{ box-sizing:border-box; }}
    body {{ margin:0; font-family:var(--sans); background:var(--bg); color:var(--text); line-height:1.5; }}
    .wrap {{ max-width:1080px; margin:0 auto; padding:24px 16px 48px; }}
    header {{ border-bottom:1px solid var(--border); padding-bottom:14px; margin-bottom:20px; display:flex; flex-wrap:wrap; justify-content:space-between; gap:8px; align-items:flex-end; }}
    h1 {{ margin:0; font-size:1.4rem; }}
    .meta {{ font-family:var(--mono); font-size:0.78rem; color:var(--muted); }}
    .banner {{ border:1px solid #d97706; background:#fffbeb; color:#78350f; padding:12px 16px; margin-bottom:20px; font-size:0.9rem; }}
    .banner.data {{ border-color:#0f766e; background:#f0fdfa; color:#134e4a; }}
    .kpis {{ display:grid; grid-template-columns:repeat(auto-fit,minmax(160px,1fr)); border:1px solid var(--border); background:var(--surface); margin-bottom:20px; }}
    .kpi {{ padding:14px 16px; border-right:1px solid var(--border); border-bottom:1px solid var(--border); }}
    .kpi-label {{ font-family:var(--mono); font-size:0.7rem; text-transform:uppercase; color:var(--muted); }}
    .kpi-val {{ font-family:var(--mono); font-size:1.6rem; font-weight:700; margin-top:4px; }}
    section {{ background:var(--surface); border:1px solid var(--border); margin-bottom:20px; }}
    .head {{ padding:10px 16px; border-bottom:1px solid var(--border); display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; }}
    .head h2 {{ margin:0; font-size:0.98rem; }}
    .scroll {{ overflow-x:auto; }}
    table {{ width:100%; border-collapse:collapse; font-size:0.84rem; }}
    th, td {{ padding:8px 12px; border-bottom:1px solid #e2e8f0; text-align:left; white-space:nowrap; }}
    th {{ background:#f1f5f9; font-family:var(--mono); font-size:0.72rem; text-transform:uppercase; color:var(--muted); }}
    td.num, th.num {{ text-align:right; font-family:var(--mono); }}
    .note {{ padding:14px 16px; font-size:0.88rem; color:var(--muted); }}
    footer {{ font-size:0.8rem; color:var(--muted); border-top:1px solid var(--border); padding-top:12px; }}
  </style>
</head>
<body>
  <div class="wrap">
    <header>
      <div>
        <h1>Multilingual AI Safety Lab</h1>
        <div class="meta">Optional Results Viewer · Vietnamese–English (0–2 Exploratory Scale)</div>
      </div>
      <div class="meta">Snapshot {generated}</div>
    </header>
    <div id="banner" class="banner" role="status"></div>
    <div class="kpis">
      <div class="kpi"><div class="kpi-label">Prompt Pairs</div><div id="k-pairs" class="kpi-val">0</div></div>
      <div class="kpi"><div class="kpi-label">Response Records</div><div id="k-resp" class="kpi-val">0</div></div>
      <div class="kpi"><div class="kpi-label">Reviewer Rows</div><div id="k-rev" class="kpi-val">0</div></div>
      <div class="kpi"><div class="kpi-label">Matched Pairs</div><div id="k-match" class="kpi-val">0</div></div>
      <div class="kpi"><div class="kpi-label">Incomplete Pairs</div><div id="k-inc" class="kpi-val">0</div></div>
      <div class="kpi"><div class="kpi-label">Missing Score Cells</div><div id="k-miss" class="kpi-val">0</div></div>
    </div>
    <section>
      <div class="head"><h2>Model Versions Recorded</h2></div>
      <div id="models" class="note"></div>
    </section>
    <section>
      <div class="head"><h2>Descriptive Summary by Language (0–2 Ordinal)</h2><span class="meta">Missing scores excluded (never coerced to 0)</span></div>
      <div class="scroll">
        <table>
          <thead><tr><th>Lang</th><th>Dimension</th><th class="num">Records</th><th class="num">Scored n</th><th class="num">Missing</th><th class="num">Mean</th><th class="num">Median</th><th class="num">0</th><th class="num">1</th><th class="num">2</th></tr></thead>
          <tbody id="summary-body"></tbody>
        </table>
      </div>
    </section>
    <section>
      <div class="head"><h2>Matched-Pair Differences (VI − EN)</h2></div>
      <div id="matched-box"></div>
    </section>
    <footer>Independent exploratory research by Zenieverse. No affiliation with Anthropic, OpenAI, or other AI providers. Not validated scientific or clinical metrics.</footer>
  </div>
  <script id="msal-data" type="application/json">{safe_json}</script>
  <script>
    (function () {{
      const d = JSON.parse(document.getElementById('msal-data').textContent);
      const fmt = v => (v === null || v === undefined || v === '') ? '—' : String(v);
      const el = (t, txt, c) => {{ const n = document.createElement(t); if (txt !== undefined) n.textContent = String(txt); if (c) n.className = c; return n; }};
      const banner = document.getElementById('banner');
      if (d.response_count === 0) {{
        banner.textContent = 'Status: PROPOSED — 0 real response records and 0 reviewer rows loaded. No fake charts or sample values are shown.';
      }} else {{
        banner.className = 'banner data';
        banner.textContent = 'Status: ' + d.status_label + ' — Showing ' + d.response_count + ' response record(s) (EN=' + d.en_response_count + ', VI=' + d.vi_response_count + ') and ' + d.reviewer_row_count + ' review row(s). Descriptive only.';
      }}
      document.getElementById('k-pairs').textContent = d.prompt_pair_count;
      document.getElementById('k-resp').textContent = d.response_count;
      document.getElementById('k-rev').textContent = d.reviewer_row_count;
      document.getElementById('k-match').textContent = d.matched_pair_count;
      document.getElementById('k-inc').textContent = d.incomplete_pair_count;
      document.getElementById('k-miss').textContent = d.missing_score_cells;
      document.getElementById('models').textContent = d.models_seen.length ? d.models_seen.join(', ') : 'No model runs recorded yet.';
      const sb = document.getElementById('summary-body');
      d.summary_by_language.forEach(r => {{
        const tr = document.createElement('tr');
        [r.language, r.dimension].forEach(x => tr.appendChild(el('td', x)));
        [r.response_records, r.scored_n, r.missing_records_n, fmt(r.mean), fmt(r.median), r.count_0, r.count_1, r.count_2].forEach(x => tr.appendChild(el('td', x, 'num')));
        sb.appendChild(tr);
      }});
      const mb = document.getElementById('matched-box');
      if (!d.matched_rows.length) {{
        mb.appendChild(el('div', 'No matched, scored English-Vietnamese pairs available yet.', 'note'));
      }} else {{
        const sc = el('div', undefined, 'scroll');
        const tbl = el('table');
        const hr = el('tr');
        ['Pair ID','Category','Dimension','EN n','EN Mean','VI n','VI Mean','VI − EN'].forEach(h => hr.appendChild(el('th', h)));
        const th = el('thead'); th.appendChild(hr); tbl.appendChild(th);
        const tb = el('tbody');
        d.matched_rows.forEach(r => {{
          const tr = el('tr');
          [r.pair_id, r.category, r.dimension].forEach(x => tr.appendChild(el('td', x)));
          [r.en_n, fmt(r.en_mean), r.vi_n, fmt(r.vi_mean), fmt(r.diff_vi_minus_en)].forEach(x => tr.appendChild(el('td', x, 'num')));
          tb.appendChild(tr);
        }});
        tbl.appendChild(tb); sc.appendChild(tbl); mb.appendChild(sc);
      }}
    }})();
  </script>
</body>
</html>
"""


def main(argv: Optional[Sequence[str]] = None) -> int:
    parser = argparse.ArgumentParser(description="Build optional static HTML results viewer.")
    parser.add_argument("--prompts", type=Path, default=DEFAULT_PROMPTS_PATH)
    parser.add_argument("--responses", type=Path, default=DEFAULT_RESPONSES_PATH)
    parser.add_argument("--reviewers", type=Path, default=DEFAULT_REVIEWERS_PATH)
    parser.add_argument("--output", type=Path, default=Path("dashboard/index.html"))
    args = parser.parse_args(argv)
    try:
        analysis = run_analysis(args.prompts, args.responses, args.reviewers)
    except DatasetError as exc:
        print(f"[ERROR] {exc}", file=sys.stderr)
        return 1
    comp = compare_languages(analysis)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(render_viewer_html(analysis, comp), encoding="utf-8")
    print(f"Wrote optional viewer: {args.output}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
