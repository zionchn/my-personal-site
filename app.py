import os
from datetime import datetime
from urllib.parse import urlsplit
from dotenv import load_dotenv
from flask import Flask, Response, redirect, render_template, request, url_for
from werkzeug.middleware.proxy_fix import ProxyFix
from about_data import ASK, ASK_FALLBACK, ASK_FALLBACK_LINK
from ask_ai import register_ask
from contact import register_contact
from works_data import CATEGORIES, FEATURED, NOT_FEATURED, PROJECTS

load_dotenv() 

app = Flask(__name__)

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
# Every page but About (it has the full chat) and Contact (a chat of its own, and on phones the robot
# covered the message box) also gets the corner assistant (templates/_assistant.html), which needs the answers
@app.context_processor
def inject_globals():
    data = {
        "current_year": datetime.now().year,
        "site_owner": "Zion Chukwunelo",
        "show_assistant": request.endpoint not in ("about", "contact", None),   # None: error pages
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


@app.errorhandler(404)
def not_found(error):
    return render_template("404.html"), 404


# Security headers on every response.
# CSP: scripts, styles and data only from this site (plus Google Fonts). 'unsafe-inline' is needed for
# the small inline scripts that set the theme and the intros before the page draws, and for the inline
# styles the robot animation writes. frame-ancestors stops other sites from framing this one
CSP = "; ".join([
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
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