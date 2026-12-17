from datetime import datetime
from dotenv import load_dotenv
from flask import Flask, render_template
from about_data import EDUCATION, EXPERIENCE, INTERESTS, SKILLS
from contact import register_contact
from portfolio_data import CATEGORIES, FEATURED, PROJECTS

load_dotenv() 

app = Flask(__name__)
register_contact(app)


# Processes the year and then my name, instead of hardcoding it in base.html
@app.context_processor
def inject_globals():
    return {
        "current_year": datetime.now().year,
        "site_owner": "Zion Chukwunelo",
    }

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
    certifications = [p for p in PROJECTS if "certifications" in p["categories"]]
    return render_template("about.html", certifications=certifications, education=EDUCATION, experience=EXPERIENCE,
                           skills=SKILLS, interests=INTERESTS)


if __name__ == "__main__":
    app.run(debug=True, port=5001)