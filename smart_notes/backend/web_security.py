from urllib.parse import urlsplit


def trusted_write(request, allowed_origins=()) -> bool:
    origin = request.headers.get("origin")
    if not origin:
        return request.headers.get("sec-fetch-site", "").lower() != "cross-site"
    try:
        parsed = urlsplit(origin)
        port = parsed.port or (443 if parsed.scheme == "https" else 80)
        local = (
            parsed.scheme == "http"
            and (parsed.hostname or "").lower() in {"127.0.0.1", "localhost", "::1"}
            and port == (request.url.port or 80)
        )
        return local or origin in allowed_origins
    except ValueError:
        return False
