from app.main import app

routes = []
for route in app.routes:
    methods = getattr(route, "methods", None)
    if methods:
        for m in methods:
            if m != "HEAD":
                routes.append((m, route.path))

routes.sort(key=lambda x: (x[1], x[0]))
print(f"Total FastAPI routes: {len(routes)}")
for m, p in routes:
    print(f"{m:6s} {p}")
