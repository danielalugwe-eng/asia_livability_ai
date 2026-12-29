
.PHONY: all data features train explain forecast app install clean mlflow-ui \
        lint test ci

# ── Full local pipeline ────────────────────────────────────────────────────────
all: data features train forecast

# ── Data pipeline ──────────────────────────────────────────────────────────────
data:
	python src/collect.py
	python src/harmonize.py
	python src/impute.py

# ── Feature engineering ────────────────────────────────────────────────────────
features:
	python src/features.py
	python src/target.py

# ── Model training + tuning ────────────────────────────────────────────────────
train:
	python src/tune.py
	python src/train.py

# ── SHAP explainability ────────────────────────────────────────────────────────
explain:
	python src/explain.py

# ── Prophet forecasting ────────────────────────────────────────────────────────
forecast:
	python src/forecast.py

# ── Streamlit app ──────────────────────────────────────────────────────────────
app:
	streamlit run app/app.py

# ── Setup ──────────────────────────────────────────────────────────────────────
install:
	pip install -r requirements.txt

# ── Code quality ───────────────────────────────────────────────────────────────
lint:
	ruff check src/ app/ --fix
	ruff format src/ app/

test:
	pytest tests/ -v --ignore=tests/test_data_quality.py

ci: lint test

# ── MLflow UI ─────────────────────────────────────────────────────────────────
mlflow-ui:
	mlflow ui --backend-store-uri sqlite:///mlflow.db --port 5000

# ── Clean generated artifacts ─────────────────────────────────────────────────
clean:
	rm -rf data/processed/* data/features/* models/* app/assets/*.png

