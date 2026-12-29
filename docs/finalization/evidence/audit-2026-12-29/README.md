# Audit evidence, 2026-12-29

Raw output of the checks behind `docs/finalization/AUDIT.md`. The scripts only read the project.

| File | What it shows |
|---|---|
| `pytest.txt`, `ruff.txt`, `playwright.txt`, `npm_audit.txt` | Results of the existing checks |
| `rebuild.txt` | The full refresh, run from the saved downloads into a temporary folder |
| `data_quality.py`, `.txt` | Duplicates, coverage, ranges and the largest yearly jumps |
| `scoring_experiments.py`, `forecast_and_price_experiments.py`, `experiments.txt` | Scoring options, forecast test and price effect |
| `python_advisories.py`, `.txt` | Installed Python packages looked up in the OSV database |

The web unit tests (5 passed) and the type check (exit 0) were read on screen and not saved to a file.

To repeat an experiment in PowerShell, from the project folder. The copy matters: downloads are
reused only when they carry today's date, so a copy avoids fetching newer data.

```powershell
$copy = Join-Path $env:TEMP "livability-audit-cache"
New-Item -ItemType Directory -Force $copy | Out-Null
Get-ChildItem data\cache | ForEach-Object { Copy-Item $_.FullName $copy }
Get-ChildItem $copy | ForEach-Object { $_.LastWriteTime = Get-Date }
$e = "docs\finalization\evidence\audit-2026-12-29"
.venv\Scripts\python.exe $e\data_quality.py .
.venv\Scripts\python.exe $e\scoring_experiments.py . $copy base   # or carry, drop, real
.venv\Scripts\python.exe $e\forecast_and_price_experiments.py . $copy evaluation
```

`real` downloads two World Bank series. `undp` needs the GDP file that `real` saves.
