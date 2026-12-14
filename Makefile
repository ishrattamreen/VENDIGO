.PHONY: help setup dev mock backend frontend test lint format check contract db-test

help: ## list the commands
	@grep -E '^[a-z-]+:.*##' Makefile | sed 's/:.*## /\t/'

setup: ## install frontend and backend dependencies
	cd frontend && npm install
	cd backend && python3 -m venv .venv && .venv/bin/pip install -r requirements-dev.txt

mock: ## website only, on fake data (no backend, no database)
	cd frontend && npm run dev:mock

dev: ## API + website together (needs backend/.env)
	bash scripts/dev.sh

backend: ## API only, http://localhost:8000/docs
	cd backend && .venv/bin/uvicorn app.main:app --reload --port 8000

frontend: ## website only, http://localhost:5173
	cd frontend && npm run dev

test: ## frontend and backend tests
	cd frontend && npm test
	cd backend && .venv/bin/pytest -q

lint: ## lint and format checks, both sides
	cd frontend && npm run lint && npm run format:check
	cd backend && .venv/bin/ruff check . && .venv/bin/ruff format --check .

format: ## auto-format both sides
	bash scripts/format.sh

contract: ## do the frontend and backend still agree?
	python3 scripts/check_contract.py

db-test: ## security tests on a throwaway Postgres (set DATABASE_URL first)
	bash scripts/db_test.sh

check: lint test contract ## everything except the database and browser tests
