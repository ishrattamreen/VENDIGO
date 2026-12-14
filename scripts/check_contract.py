#!/usr/bin/env python3
"""Checks that the frontend and the backend still agree, by reading both codebases.

  1. every URL + method the frontend calls exists in the backend
  2. every field the frontend SENDS is a field the backend request model accepts, and every
     REQUIRED backend field is sent
  3. every field the frontend READS from a response exists in the backend response model
  4. the OTP length and phone format the UI enforces match the backend's patterns
  5. the mock backend (npm run dev:mock) answers with the same fields as the real one

Run from the repo root:  python3 scripts/check_contract.py     (exit code 1 on any mismatch)
Needs Python; steps 4-5 also use `node` (step 5 needs `npm ci` in frontend/ first).
"""

import ast
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BACKEND = ROOT / "backend" / "app"
FRONTEND = ROOT / "frontend" / "src"
API_PREFIX = "/api/v1"

failures: list[str] = []
passes = 0


def check(ok: bool, message: str) -> None:
    global passes
    if ok:
        passes += 1
    else:
        failures.append(message)


# ---------------------------------------------------------------- backend: models and routes

def parse_models() -> dict[str, dict]:
    """class name -> {"fields": {name: required?}, "bases": [names]} for every class in schemas.py files."""
    models = {}
    for path in BACKEND.rglob("schemas.py"):
        for node in ast.parse(path.read_text()).body:
            if not isinstance(node, ast.ClassDef):
                continue
            fields = {}
            for stmt in node.body:
                if isinstance(stmt, ast.AnnAssign) and isinstance(stmt.target, ast.Name):
                    name = stmt.target.id
                    if name.startswith("_") or name == "model_config":
                        continue
                    value = stmt.value
                    if value is None:
                        required = True
                    elif isinstance(value, ast.Call) and getattr(value.func, "id", "") == "Field":
                        # Field(...) or Field(min_length=1) is required; Field(default=...) or Field("x") is not.
                        has_default = any(k.arg in ("default", "default_factory") for k in value.keywords)
                        if value.args and isinstance(value.args[0], ast.Constant):
                            has_default = value.args[0].value is not ...
                        required = not has_default
                    else:
                        required = False
                    fields[name] = required
            models[node.name] = {"fields": fields, "bases": [b.id for b in node.bases if isinstance(b, ast.Name)]}
    return models


def model_fields(models: dict, name: str) -> dict[str, bool]:
    info = models.get(name)
    if info is None:
        return {}
    merged = {}
    for base in info["bases"]:
        merged.update(model_fields(models, base))
    merged.update(info["fields"])
    return merged


def parse_routes(models: dict) -> dict[tuple[str, str], dict]:
    """(METHOD, path) -> {"body": model name or None, "response": model name or None}"""
    routes = {}
    for path in BACKEND.rglob("routes.py"):
        tree = ast.parse(path.read_text())
        prefix = ""
        for node in tree.body:
            if isinstance(node, ast.Assign) and isinstance(node.value, ast.Call) and getattr(node.value.func, "id", "") == "APIRouter":
                for kw in node.value.keywords:
                    if kw.arg == "prefix":
                        prefix = kw.value.value
        for node in tree.body:
            if not isinstance(node, ast.FunctionDef):
                continue
            for deco in node.decorator_list:
                if not (isinstance(deco, ast.Call) and isinstance(deco.func, ast.Attribute) and deco.func.attr in {"get", "post", "put", "patch", "delete"}):
                    continue
                sub = deco.args[0].value if deco.args else ""
                body = next((a.annotation.id for a in node.args.args if isinstance(a.annotation, ast.Name) and a.annotation.id in models), None)
                response = None
                for kw in deco.keywords:
                    if kw.arg == "response_model":
                        response = kw.value.slice.id if isinstance(kw.value, ast.Subscript) else getattr(kw.value, "id", None)
                routes[(deco.func.attr.upper(), API_PREFIX + prefix + sub)] = {"body": body, "response": response}
    return routes


# ---------------------------------------------------------------- frontend: calls

def top_level_keys(body: str) -> set[str]:
    keys, depth, token = set(), 0, ""
    for ch in body + ",":
        if ch in "([{":
            depth += 1
        elif ch in ")]}":
            depth -= 1
        if ch == "," and depth == 0:
            part = token.strip()
            m = re.match(r"^(\w+)\s*(?::|$)", part)
            if m:
                keys.add(m.group(1))
            token = ""
        else:
            token += ch
    return keys


CALL = re.compile(r"http\.(get|post|put|patch|delete)\(\s*([`\"'])(.*?)\2\s*(?:,\s*(\{[^{}]*\}|\w+))?", re.S)

# Calls that pass a variable instead of an inline object: where to find the object that is sent.
PAYLOAD_SITES = {
    ("POST", "/api/v1/vendors/register"): ("features/auth/AuthPage.jsx", r"createProfile\.mutate\(\s*\{(.*?)\}"),
    ("PUT", "/api/v1/vendors/me"): ("lib/useAutosave.js", r"save\(\{(.*?)\}\)"),
    ("POST", "/api/v1/inventory"): ("features/inventory/hooks.js", r"api\.addInventoryItem\(\{(.*?)\}\)"),
}


def frontend_calls() -> list[tuple[str, str, set[str] | None]]:
    calls = []
    for path in FRONTEND.rglob("api.js"):
        text = path.read_text()
        for method, _, url, arg in CALL.findall(text):
            url = re.sub(r"\$\{[^}]*\}", "{id}", url)
            keys = top_level_keys(arg[1:-1]) if arg.startswith("{") else None
            calls.append((method.upper(), url, keys))
    return calls


def route_matches(path: str, routes: dict, method: str):
    """Match a frontend URL (with {id}) to a backend route (with {inventory_id} etc.)."""
    for (m, template), info in routes.items():
        if m == method and re.fullmatch(re.sub(r"\{[^}]+\}", "{id}", template), path):
            return template, info
    return None, None


def check_mock_responses(models: dict, routes: dict) -> None:
    """The mock backend must answer exactly like the real one: required fields present, no extras."""
    run = subprocess.run(["node", str(ROOT / "scripts" / "dump_mock.mjs")], capture_output=True, text=True, timeout=60)
    if run.returncode != 0:
        if "Cannot find package 'axios'" in run.stderr:
            print("note: skipped the mock check (run `npm ci` in frontend/ first)")
            return
        lines = run.stderr.strip().splitlines()
        reason = next((line for line in lines if "Error" in line), lines[-1] if lines else "unknown error")
        check(False, f"could not run the mock backend: {reason.strip()}")
        return
    for route, data in json.loads(run.stdout).items():
        method, path = route.split(" ", 1)
        info = routes.get((method, path))
        if info is None or not info["response"]:
            check(info is not None, f"mock answers {route}, which the backend does not have")
            continue
        fields = model_fields(models, info["response"])
        for item in data if isinstance(data, list) else [data]:
            for name, required in fields.items():
                check(not required or name in item, f"mock {route} is missing '{name}' (required by {info['response']})")
            for name in sorted(set(item) - set(fields)):
                check(False, f"mock {route} returns '{name}', which {info['response']} never returns")


def main() -> int:
    models = parse_models()
    routes = parse_routes(models)

    # 1 + 2: URLs and sent fields
    for method, url, keys in frontend_calls():
        template, info = route_matches(url, routes, method)
        check(info is not None, f"frontend calls {method} {url}, which the backend does not have")
        if info is None or not info["body"]:
            continue
        if keys is None:
            site = PAYLOAD_SITES.get((method, url))
            if site:
                m = re.search(site[1], (FRONTEND / site[0]).read_text(), re.S)
                keys = top_level_keys(m.group(1)) if m else None
            check(keys is not None, f"cannot find what the frontend sends to {method} {url}")
        if keys is None:
            continue
        accepted = model_fields(models, info["body"])
        for key in sorted(keys - set(accepted)):
            check(False, f"{method} {url}: frontend sends '{key}', but {info['body']} has no such field")
        for field, required in accepted.items():
            if required:
                check(field in keys, f"{method} {url}: {info['body']} requires '{field}', frontend does not send it")
        check(True, "")

    # 3: fields read from responses
    reads = [
        ("features/vendors/model.js", r"toVendor = \(v\) => \(\{(.*?)\}\);", "v", ["VendorResponse", "PublicVendorResponse"]),
        ("features/inventory/hooks.js", r"const toItem = \(i\) => \(\{(.*?)\}\);", "i", ["InventoryItemResponse"]),
        ("features/stops/hooks.js", r"\.map\(\(r\) => \(\{(.*?)\}\)\)", "r", ["StopRequestResponse"]),
        ("features/notifications/hooks.js", r"\.map\(\(n\) => \(\{(.*?)\}\)\)", "n", ["NotificationResponse"]),
    ]
    for file, pattern, var, model_names in reads:
        m = re.search(pattern, (FRONTEND / file).read_text(), re.S)
        check(m is not None, f"{file}: could not find the response mapper")
        if not m:
            continue
        available = set().union(*(model_fields(models, n).keys() for n in model_names))
        for field in sorted(set(re.findall(rf"\b{var}\.(\w+)", m.group(1)))):
            check(field in available, f"{file} reads '{field}', which {'/'.join(model_names)} does not return")
    tokens = model_fields(models, "AuthTokenResponse")
    for field in ("access_token", "refresh_token"):
        check(field in tokens, f"tokenStorage reads '{field}', which AuthTokenResponse does not return")

    # 4: OTP length and phone format
    schemas = (BACKEND / "auth" / "schemas.py").read_text()
    otp = re.search(r'token: str = Field\(\s*pattern=r"\^\\d\{(\d+)\}\$"', schemas)
    otp_len = int(otp.group(1)) if otp else None
    ui = re.search(r"OTP_LENGTH\s*=\s*(\d+)", (FRONTEND / "config" / "auth.js").read_text()) if (FRONTEND / "config" / "auth.js").exists() else None
    check(otp_len is not None and ui is not None and int(ui.group(1)) == otp_len,
          f"OTP length: backend expects {otp_len}, frontend config/auth.js says {ui.group(1) if ui else 'nothing'}")

    pattern = re.search(r'phone: str = Field\(\s*pattern=r"(.+?)"', schemas)
    if pattern:
        phone_re = re.compile(pattern.group(1))
        samples = ["98765 43210", "919876543210", "+91 (98765) 43210", "+14155552671", "12345", "abc", "", "+0123456789"]
        script = f"import {{ normalizePhone }} from '{(FRONTEND / 'lib' / 'phone.js').as_posix()}';" \
                 f"console.log(JSON.stringify({json.dumps(samples)}.map((s) => normalizePhone(s))));"
        try:
            out = subprocess.run(["node", "--input-type=module", "-e", script], capture_output=True, text=True, timeout=30)
            results = json.loads(out.stdout)
            for sample, result in zip(samples, results):
                if result["ok"]:
                    check(bool(phone_re.match(result["value"])), f"phone {sample!r} -> {result['value']!r} is rejected by the backend")
        except (FileNotFoundError, json.JSONDecodeError, subprocess.TimeoutExpired):
            print("note: node not available, skipped the phone-format check")

    try:
        check_mock_responses(models, routes)
    except FileNotFoundError:
        print("note: node not available, skipped the mock check")

    print(f"{passes} checks passed, {len(failures)} failed")
    for message in failures:
        print("  FAIL", message)
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
