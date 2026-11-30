import json
import time
import urllib.error
import urllib.parse
import urllib.request

BASE = "http://127.0.0.1:8000"
USER_ID = f"u_smoke_{int(time.time())}"

results = []

def test_endpoint(name, method, path, body=None, headers=None, expected_status=200):
    url = f"{BASE}{path}"
    req_headers = {"User-Agent": "LegalEase-Smoke/1.0", "X-Client": "legalease-mobile/1.0.0"}
    if headers:
        req_headers.update(headers)
    
    data = None
    if body is not None:
        if isinstance(body, dict):
            req_headers["Content-Type"] = "application/json"
            data = json.dumps(body).encode("utf-8")
        elif isinstance(body, (bytes, bytearray)):
            data = body
        else:
            data = str(body).encode("utf-8")
            
    req = urllib.request.Request(url, data=data, headers=req_headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            status = resp.status
            content_type = resp.headers.get("Content-Type", "")
            raw = resp.read()
            parsed = None
            if "application/json" in content_type:
                parsed = json.loads(raw.decode("utf-8"))
            ok = (status == expected_status)
            results.append((name, ok, f"status={status} (expected {expected_status})", parsed, content_type, raw))
            return parsed, content_type, raw, status
    except urllib.error.HTTPError as err:
        raw = err.read()
        parsed = None
        try:
            parsed = json.loads(raw.decode("utf-8"))
        except Exception:
            pass
        ok = (err.code == expected_status)
        results.append((name, ok, f"HTTPError {err.code} (expected {expected_status})", parsed, err.headers.get("Content-Type", ""), raw))
        return parsed, err.headers.get("Content-Type", ""), raw, err.code
    except Exception as e:
        results.append((name, False, f"Exception: {e}", None, "", b""))
        return None, "", b"", 0

print(f"=== Testing LegalEase Endpoints on {BASE} ===")

# 1. Health
data, ct, _, _ = test_endpoint("1. GET /health", "GET", "/health")
assert data and data.get("status") == "ok", f"Health failed: {data}"

# 2. Setup status
data, ct, _, _ = test_endpoint("2. GET /setup/status", "GET", "/setup/status")
assert data and "keys" in data and "kb" in data, f"Setup status failed: {data}"

# 3. Setup bootstrap
data, ct, _, _ = test_endpoint("3. POST /setup/bootstrap", "POST", "/setup/bootstrap", body={"select_models": "auto", "max_case_chunks": 5}, expected_status=202)
job_id = data.get("job_id") if data else None

# 4. Bootstrap job status
if job_id:
    test_endpoint("4. GET /setup/jobs/{id}", "GET", f"/setup/jobs/{job_id}")

# 5. Datasets manual manifest
test_endpoint("5. GET /datasets/manual-manifest", "GET", "/datasets/manual-manifest")

# 6. Ingest status
data, _, _, _ = test_endpoint("6. GET /ingest/status", "GET", "/ingest/status")
assert data and ("constitution_db" in data or "constitution_rows" in data)

# 7. Search constitution
data, _, _, _ = test_endpoint("7. POST /search/constitution", "POST", "/search/constitution", body={"query": "life and liberty"})
assert data and "results" in data and "total" in data, f"Search constitution failed: {data}"

# 8. Get constitution article 21
data, _, _, _ = test_endpoint("8. GET /constitution/articles/21", "GET", "/constitution/articles/21")
assert data and data.get("article_no") == "21"

# 9. Get non-existent article 9999 (expect 404)
test_endpoint("9. GET /constitution/articles/9999 (404 expected)", "GET", "/constitution/articles/9999", expected_status=404)

# 10. Search cases
data, _, _, _ = test_endpoint("10. POST /search/cases", "POST", "/search/cases", body={"query": "personal liberty and fair procedure"})
assert data and "results" in data and "total" in data

# 11. Get case record
test_endpoint("11. GET /cases/case_maneka_1978", "GET", "/cases/case_maneka_1978")

# 12. Verify article
test_endpoint("12. POST /verify/article", "POST", "/verify/article", body={"article_no": "21", "claimed_text": "procedure established by law"})

# 13. Verify case
test_endpoint("13. POST /verify/case", "POST", "/verify/case", body={"case_title": "Maneka Gandhi v. Union of India", "year": 1978})

# 14. Verify citations
data, _, _, _ = test_endpoint("14. POST /verify/citations", "POST", "/verify/citations", body={"text": "Article 21 and Article 9999"})
assert data and "checked_count" in data and "unverified_mentions" in data, f"Verify citations failed: {data}"

# 15. Analyze issue
data, _, _, _ = test_endpoint(
    "15. POST /analyze-issue",
    "POST",
    "/analyze-issue",
    body={
        "user_id": USER_ID,
        "text": "My landlord refuses to return my security deposit.",
        "input_lang": "auto",
        "output_lang": "same",
        "consent_to_store": True,
    },
)
assert data and "analysis_id" in data, f"Analyze issue failed: {data}"
analysis_id = data.get("analysis_id")

# 16. Get analysis
if analysis_id:
    test_endpoint("16. GET /analyses/{id}", "GET", f"/analyses/{analysis_id}")

# 17. Create receipt
receipt_dl = None
if analysis_id:
    data, _, _, _ = test_endpoint("17. POST /receipt", "POST", "/receipt", body={"analysis_id": analysis_id}, expected_status=201)
    if data and "download_url" in data:
        receipt_dl = data["download_url"]

# 18. Download receipt PDF
if receipt_dl:
    _, ct, _, status = test_endpoint("18. GET receipt PDF download", "GET", receipt_dl)
    assert "pdf" in ct.lower(), f"Expected PDF content-type, got {ct}"

# 19. Voice command JSON
data, _, _, _ = test_endpoint("19. POST /voice/command", "POST", "/voice/command", body={"command": "slower", "user_id": USER_ID})
assert data and "intent" in data, f"Voice command failed: {data}"

# 20. Voices list
data, _, _, _ = test_endpoint("20. GET /voices?lang=hi", "GET", "/voices?lang=hi")
assert data and "voices" in data

# 21. User preferences GET & PUT
test_endpoint("21a. GET /users/{id}/preferences", "GET", f"/users/{USER_ID}/preferences")
test_endpoint(
    "21b. PUT /users/{id}/preferences",
    "PUT",
    f"/users/{USER_ID}/preferences",
    body={"speaking_rate": 0.9, "auto_play": True},
)

# 22. User metadata
data, _, _, _ = test_endpoint("22. GET /metadata?user_id={id}", "GET", f"/metadata?user_id={USER_ID}&limit=5")
assert data and ("records" in data or "items" in data)

# 23. Delete user data
test_endpoint("23. DELETE /users/{id}/data", "DELETE", f"/users/{USER_ID}/data")

# 24. Diagnostics endpoints
test_endpoint("24a. GET /compliance/allowlist", "GET", "/compliance/allowlist")
test_endpoint("24b. GET /compliance/report", "GET", "/compliance/report")
test_endpoint("24c. GET /tts/selected", "GET", "/tts/selected")

# 25. Static SPA delivery
_, ct, raw, _ = test_endpoint("25. GET / (SPA index.html)", "GET", "/")
assert b"<html" in raw.lower() or b"<!doctype html>" in raw.lower(), "Expected HTML response for SPA"

# 26. CORS preflight check
req_cors = urllib.request.Request(
    f"{BASE}/health",
    headers={
        "Origin": "http://example.com",
        "Access-Control-Request-Method": "GET",
        "Access-Control-Request-Headers": "X-Client",
    },
    method="OPTIONS",
)
with urllib.request.urlopen(req_cors) as resp:
    cors_hdr = resp.headers.get("Access-Control-Allow-Headers", "")
    assert "x-client" in cors_hdr.lower() or "*" in cors_hdr, f"Expected X-Client in CORS headers, got: {cors_hdr}"
results.append(("26. OPTIONS /health CORS check", True, f"CORS headers OK: {cors_hdr}", None, "", b""))

# 27. Semantic domain collision checks: "traffic chalan"
data, _, _, _ = test_endpoint("27a. POST /search/constitution 'traffic chalan'", "POST", "/search/constitution", body={"query": "traffic chalan"})
if data and "results" in data:
    art_nos = [r.get("article_no") for r in data["results"]]
    assert "23" not in art_nos, f"COLLISION ERROR: Article 23 returned for traffic chalan! Got: {art_nos}"
    results.append(("27a. Collision Guard (Art 23 excluded for traffic challan)", True, f"Article 23 excluded. Hits: {art_nos}", None, "", b""))

data, _, _, _ = test_endpoint("27b. POST /search/cases 'traffic chalan'", "POST", "/search/cases", body={"query": "traffic chalan"})
if data and "results" in data:
    texts = " ".join([r.get("text", "") for r in data["results"]]).lower()
    assert "land revenue" not in texts, f"COLLISION ERROR: Land revenue returned for traffic chalan! Got: {texts}"
    assert "motor vehicles" in texts or "traffic" in texts or len(data["results"]) == 0, f"Expected motor vehicles case: {texts}"
    results.append(("27b. Case Disambiguation (Traffic cases returned, land excluded)", True, "Disambiguation verified", None, "", b""))

print("\n=== SUMMARY OF RESULTS ===")
all_passed = True
for name, ok, note, _, _, _ in results:
    status_str = "PASS" if ok else "FAIL"
    print(f"[{status_str}] {name}: {note}")
    if not ok:
        all_passed = False

if all_passed:
    print("\n>>> ALL ENDPOINT TESTS PASSED SUCCESSFULLY! <<<")
else:
    print("\n>>> SOME TESTS FAILED <<<")
    exit(1)
