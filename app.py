from datetime import datetime
from dotenv import load_dotenv
from flask import Flask, render_template, request, url_for
from about_data import ASK, ASK_FALLBACK, ASK_FALLBACK_LINK
from ask_ai import register_ask
from contact import register_contact
from portfolio_data import CATEGORIES, FEATURED, PROJECTS

load_dotenv() 

app = Flask(__name__)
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
# Every page but About also gets the corner assistant (templates/_assistant.html), which needs the answers
@app.context_processor
def inject_globals():
    data = {
        "current_year": datetime.now().year,
        "site_owner": "Zion Chukwunelo",
        "show_assistant": request.endpoint != "about",
    }
    if data["show_assistant"]:
        topics, fallback = ask_payload()
        data["assistant_data"] = {"topics": topics, "fallback": fallback}
    return data

# home route
@app.route("/")
def home():
    return render_template("index.html", featured=FEATURED)


# portfolio route
@app.route("/portfolio")
def portfolio():
    tag_for = {c["key"]: c["tag"] for c in CATEGORIES}
    return render_template("portfolio.html", projects=PROJECTS, categories=CATEGORIES, tag_for=tag_for)


# About route
@app.route("/about")
def about():
    # the "Ask me" chat's answers, for about-ask.js
    ask, fallback = ask_payload()
    return render_template("about.html", ask=ask, ask_fallback=fallback)


if __name__ == "__main__":
    app.run(debug=True, port=5001)