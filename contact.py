import html
import os
import re
import threading
import time
from collections import defaultdict, deque

import nh3
import resend
from flask import current_app, jsonify, render_template, request

from visitors import clean_text, visitor

MAX_NAME = 100
MAX_EMAIL = 254
MAX_MESSAGE = 5000      # characters of visible text
MAX_HTML = 30000        # raw HTML size we're willing to even look at

# The only formatting the editor toolbar can produce. Everything else is stripped.
ALLOWED_TAGS = {"p", "div", "br", "b", "strong", "i", "em", "u", "ul", "ol", "li", "a"}
ALLOWED_SCHEMES = {"http", "https", "mailto"}

EMAIL_RE = re.compile(r"^[^@\s<>]+@[^@\s<>]+\.[^@\s<>]+$")

# Simple in-memory limiter: 5 messages per 10 minutes per visitor IP.
# It's per process, so for a bigger site use Flask-Limiter with Redis instead.
RATE_LIMIT = 5
RATE_WINDOW = 600
_hits = defaultdict(deque)
_hits_lock = threading.Lock()        # visitors are answered at the same time (threads, see Procfile)


def rate_limited(ip):
    now = time.monotonic()
    with _hits_lock:
        if len(_hits) > 2000:                   # forget visitors we haven't seen in a while
            for key in [k for k, v in _hits.items() if not v or now - v[-1] > RATE_WINDOW]:
                del _hits[key]
        hits = _hits[ip]
        while hits and now - hits[0] > RATE_WINDOW:
            hits.popleft()
        if len(hits) >= RATE_LIMIT:
            return True
        hits.append(now)
        return False


def html_to_text(clean_html):
    """Plain-text version of the (already cleaned) message, for the email's text part."""
    text = re.sub(r'(?is)<a\s+[^>]*href="([^"]*)"[^>]*>(.*?)</a>', r"\2 (\1)", clean_html)
    text = re.sub(r"(?i)<br\s*/?>", "\n", text)
    text = re.sub(r"(?i)<(?:ul|ol)[^>]*>", "\n", text)
    text = re.sub(r"(?i)<li[^>]*>", "• ", text)
    text = re.sub(r"(?i)</(div|p|li|ul|ol)>", "\n", text)
    text = nh3.clean(text, tags=set())          # drop any remaining tags
    text = html.unescape(text)
    return re.sub(r"\n{3,}", "\n\n", text).strip()


def validate(data):
    """Returns (cleaned message dict, errors dict)."""
    errors = {}
    name = re.sub(r"\s+", " ", clean_text(data.get("name", ""))).strip()   # no newlines in the subject line
    email = clean_text(data.get("email", "")).strip()
    raw_html = clean_text(data.get("message_html", ""))

    if not name:
        errors["name"] = "Please enter your name."
    elif len(name) > MAX_NAME:
        errors["name"] = f"Keep your name under {MAX_NAME} characters."

    if len(email) > MAX_EMAIL or not EMAIL_RE.match(email):
        errors["email"] = "Please enter a valid email address."

    clean_html, text = "", ""
    if len(raw_html) > MAX_HTML:
        errors["message"] = "Your message is too long."
    else:
        clean_html = nh3.clean(
            raw_html,
            tags=ALLOWED_TAGS,
            attributes={"a": {"href"}},
            url_schemes=ALLOWED_SCHEMES,
        )
        text = html_to_text(clean_html)
        if not text:
            errors["message"] = "Please write a message."
        elif len(text) > MAX_MESSAGE:
            errors["message"] = f"Keep your message under {MAX_MESSAGE} characters."

    return {"name": name, "email": email, "html": clean_html, "text": text}, errors


def send_email(msg):
    api_key = os.environ.get("RESEND_API_KEY")
    to = os.environ.get("CONTACT_TO")
    if not api_key or not to:
        raise RuntimeError("RESEND_API_KEY and CONTACT_TO must be set")
    resend.api_key = api_key

    esc = html.escape
    body = (
        '<div style="font-family:system-ui,-apple-system,sans-serif;font-size:15px;line-height:1.5">'
        f"<p><strong>{esc(msg['name'])}</strong> ({esc(msg['email'])}) sent you a message:</p>"
        '<hr style="border:0;border-top:1px solid #ddd">'
        f"{msg['html']}"
        "</div>"
    )
    return resend.Emails.send({
        "from": os.environ.get("CONTACT_FROM", "Works contact <onboarding@resend.dev>"),
        "to": [to],
        "reply_to": msg["email"],               # hitting Reply goes straight to the visitor
        "subject": f"New message from {msg['name']}",
        "html": body,
        "text": f"From: {msg['name']} <{msg['email']}>\n\n{msg['text']}",
    })


def register_contact(app):
    # endpoint="contact" keeps url_for('contact') in your nav working
    @app.route("/contact", methods=["GET", "POST"], endpoint="contact")
    def contact():
        if request.method == "GET":
            return render_template("contact.html")

        # JSON only. A cross-site <form> can't send JSON, so this also blocks CSRF.
        data = request.get_json(silent=True)
        if not isinstance(data, dict):
            return jsonify(ok=False, message="Bad request."), 400

        if data.get("website"):                 # honeypot: real visitors never see this field
            return jsonify(ok=True)

        msg, errors = validate(data)
        if errors:
            return jsonify(ok=False, errors=errors), 400

        if rate_limited(visitor()):
            return jsonify(ok=False, message="Too many messages. Please try again in a few minutes."), 429

        try:
            send_email(msg)
        except Exception:
            current_app.logger.exception("Contact email failed")
            return jsonify(ok=False, message="Couldn't send your message right now. Please try again later."), 502

        return jsonify(ok=True)