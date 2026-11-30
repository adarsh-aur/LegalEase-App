import json

with open("postman/legal_assistant.postman_collection.json", encoding="utf-8") as f:
    data = json.load(f)

def inspect_items(items):
    for it in items:
        if "item" in it:
            inspect_items(it["item"])
        else:
            name = it.get("name")
            req = it.get("request", {})
            method = req.get("method")
            url = req.get("url", {})
            raw_url = url if isinstance(url, str) else url.get("raw", "")
            events = it.get("event", [])
            test_script = ""
            for ev in events:
                if ev.get("listen") == "test":
                    test_script = "\n".join(ev.get("script", {}).get("exec", []))
            print(f"=== {method} {raw_url} ===")
            print(f"Name: {name}")
            if test_script:
                print(f"Tests:\n{test_script[:300]}...")
            print()

inspect_items(data.get("item", []))
