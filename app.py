import gzip
import hashlib
import os
from datetime import datetime
from functools import cache
from pathlib import Path
from urllib.parse import urlsplit
from dotenv import load_dotenv
from flask import Flask, Response, jsonify, redirect, render_template, request, url_for
from werkzeug.middleware.proxy_fix import ProxyFix
from about_data import ASK, ASK_FALLBACK, ASK_FALLBACK_LINK
from ask_ai import register_ask
from contact import register_contact
from works_data import CATEGORIES, FEATURED, NOT_FEATURED, PROJECTS

load_dotenv() 

app = Flask(__name__)

# The most anyone can send at once. The longest contact message fits easily; without a limit, a few huge
# requests could use up the server's memory
app.config["MAX_CONTENT_LENGTH"] = 128 * 1024

# Behind a host's proxy (Render, Railway, Nginx…), every request seems to come from the proxy, so the
# rate limits would lump all visitors together, and links would say http instead of https.
# Set PROXY_COUNT=1 in .env when there's one proxy in front, and Flask trusts what it forwards.
# Left off by default: with no proxy, trusting those headers would let anyone fake their IP
_proxies = int(os.environ.get("PROXY_COUNT", "0") or 0)
if _proxies:
    app.wsgi_app = ProxyFix(app.wsgi_app, x_for=_proxies, x_proto=_proxies, x_host=_proxies)

# The site's public address, for link previews and the sitemap (e.g. https://zionchukwunelo.com).
# Without it they use whatever address the page was opened on
SITE_URL = os.environ.get("SITE_URL", "").rstrip("/")


def absolute(endpoint, **values):
    """A full URL (https://…) for link previews, which can't use relative ones."""
    if SITE_URL:
        return SITE_URL + url_for(endpoint, **values)
    return url_for(endpoint, _external=True, **values)


# Every page, and the name the back link shows for it. Also used by the sitemap
PAGES = {"home": "Home", "works": "Works", "about": "About", "contact": "Contact"}


def back_link():
    """The link at the top of every page but Home. It goes one step back, to the page they came from
    (with its filter, if it had one). Anyone who came from outside the site gets Home."""
    if request.endpoint in ("home", None):   # None: error pages, which have their own button
        return None
    try:
        came_from = urlsplit(request.referrer or "")
    except ValueError:                       # not a real address
        came_from = urlsplit("")
    page = None
    if came_from.netloc in (request.host, urlsplit(SITE_URL).netloc):
        page = {url_for(p): p for p in PAGES}.get(came_from.path)
    if page in (None, request.endpoint):
        return {"name": PAGES["home"], "url": url_for("home")}
    query = f"?{came_from.query}" if came_from.query else ""
    return {"name": PAGES[page], "url": url_for(page) + query}


register_contact(app)
register_ask(app)          # the About page's "Ask me" chat, answered by AI


def ask_payload():
    """The chat answers from about_data.py for the page's JavaScript. Links become {"text", "href"}."""
    def link(pair):
        return {"text": pair[0], "href": url_for(pair[1])} if pair else None
    topics = [{**a, "link": link(a.get("link"))} for a in ASK]
    fallback = {"answer": ASK_FALLBACK, "link": link(ASK_FALLBACK_LINK)}
    return topics, fallback


# Processes the year and then my name, instead of hardcoding it in base.html.
# Every page but About, which has the full chat, also gets the corner assistant (templates/_assistant.html),
# which needs the answers
@app.context_processor
def inject_globals():
    data = {
        "current_year": datetime.now().year,
        "site_owner": "Zion Chukwunelo",
        "show_assistant": request.endpoint not in ("about", None),   # None: error pages
        "absolute": absolute,
        "back": back_link(),
    }
    if data["show_assistant"]:
        topics, fallback = ask_payload()
        data["assistant_data"] = {"topics": topics, "fallback": fallback}
    return data

# home route
@app.route("/")
def home():
    return render_template("index.html", featured=FEATURED, the_rest=NOT_FEATURED)


# works route
@app.route("/works")
def works():
    tag_for = {c["key"]: c["tag"] for c in CATEGORIES}
    return render_template("works.html", projects=PROJECTS, categories=CATEGORIES, tag_for=tag_for)


# the works page used to live here, so links people already have still get there (with their filter)
@app.route("/portfolio")
def old_works():
    return redirect(url_for("works", category=request.args.get("category")), 301)


# About route
@app.route("/about")
def about():
    # the "Ask me" chat's answers, for about-ask.js
    ask, fallback = ask_payload()
    return render_template("about.html", ask=ask, ask_fallback=fallback)


# robots.txt and sitemap.xml, so search engines find every page

@app.route("/robots.txt")
def robots():
    body = f"User-agent: *\nAllow: /\n\nSitemap: {absolute('sitemap')}\n"
    return Response(body, mimetype="text/plain")


@app.route("/sitemap.xml")
def sitemap():
    urls = "".join(f"<url><loc>{absolute(page)}</loc></url>" for page in PAGES)
    body = ('<?xml version="1.0" encoding="UTF-8"?>'
            f'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">{urls}</urlset>')
    return Response(body, mimetype="application/xml")


@app.errorhandler(413)
def too_big(error):         # only the contact form and the chat get sent anything, and both expect JSON
    return jsonify(ok=False, message="That's too long. Please shorten it and try again."), 413


@app.errorhandler(404)
def not_found(error):
    if request.endpoint == "static":    # a missing file, not a page: nobody would see the 404 page
        return error
    return render_template("404.html"), 404


# Speed: browsers keep everything in static/ for a year, so they only ask for each file once. Its link has a
# version in it (?v=…) made from what's in the file, so when I change one its link changes too, and everyone
# gets the new one straight away

@cache
def _version(path, saved):      # saved: when the file last changed, so it's only read again after that
    return hashlib.sha256(path.read_bytes()).hexdigest()[:8]


def file_version(filename):
    path = Path(app.root_path, "static", filename)
    return _version(path, path.stat().st_mtime_ns)


@app.url_defaults
def add_version(endpoint, values):
    if endpoint == "static":
        try:
            values["v"] = file_version(values["filename"])
        except OSError:         # no such file: leave the link alone, and it's a 404 like any other
            pass


@app.after_request
def cache_static_files(response):
    if request.endpoint == "static" and response.status_code < 400:
        version = request.args.get("v")
        if version is None:     # the cursors: style.css links to those, and can't add a version. Kept for a day
            response.headers["Cache-Control"] = "public, max-age=86400"
        elif version == file_version((request.view_args or {})["filename"]):
            response.headers["Cache-Control"] = "public, max-age=31536000, immutable"
    return response


# Speed: text is sent compressed, at about a quarter of its size. Pictures, films and fonts already are
COMPRESSED = {"text/html", "text/css", "text/javascript", "application/javascript", "application/json", "image/svg+xml"}


@app.after_request
def compress(response):
    if response.mimetype not in COMPRESSED:
        return response
    response.vary.add("Accept-Encoding")
    if response.status_code not in (200, 404) or not request.accept_encodings["gzip"]:
        return response
    response.direct_passthrough = False     # files normally go straight from the disk to the visitor
    body = response.get_data()
    if len(body) < 500:                     # too small to be worth it
        return response
    response.set_data(gzip.compress(body))
    response.headers["Content-Encoding"] = "gzip"
    response.headers["Accept-Ranges"] = "none"      # half a compressed file is no use to anyone
    etag, _ = response.get_etag()
    if etag:
        response.set_etag(etag, weak=True)          # weak: the same file, but not the same bytes
    return response


# Security headers on every response.
# CSP: scripts, styles, fonts and data only from this site. 'unsafe-inline' is needed for
# the small inline scripts that set the theme and the intros before the page draws, and for the inline
# styles the robot animation writes. frame-ancestors stops other sites from framing this one
CSP = "; ".join([
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline'",
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self'",
    "img-src 'self' data:",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
])


@app.after_request
def security_headers(response):
    response.headers.setdefault("Content-Security-Policy", CSP)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    if response.mimetype == "text/html":
        response.vary.add("Referer")   # the back link depends on it, so a saved copy can't show the wrong page
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    # the chats' voice input needs the mic; nothing else is used
    response.headers.setdefault("Permissions-Policy", "microphone=(self), camera=(), geolocation=()")
    if request.is_secure:
        response.headers.setdefault("Strict-Transport-Security", "max-age=31536000")
    return response


if __name__ == "__main__":
    app.run(debug=True, port=5001)