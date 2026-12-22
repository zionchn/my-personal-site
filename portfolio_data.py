"""Projects and filter categories for the portfolio page.

To add a project, add a dict to PROJECTS. To add a filter, add a dict to CATEGORIES.
Each project lists the category keys it belongs to, and the tags on its card are
built from those same categories, so the filter buttons and the tags can't drift apart.
"""

# key:   used in the URL (?category=ai-ml) and to match projects to filters
# label: text on the filter button
# tag:   text on the project card (can be shorter than the label)
CATEGORIES = [
    {"key": "fullstack",      "label": "Fullstack",        "tag": "Fullstack"},
    {"key": "data-science",   "label": "Data Science",     "tag": "Data Science"},
    {"key": "ai-ml",          "label": "AI / ML",          "tag": "AI / ML"},
    {"key": "python-backend", "label": "Python / backend", "tag": "Python"},
    {"key": "certifications", "label": "Certifications",   "tag": "Certification"},
]

PROJECTS = [
    {
        "title": "My Portfolio Website",
        "description": "The site you’re on, and the AI assistant that answers for me: a RAG system built with "
                       "LangChain over a knowledge base I wrote. Claude answers, and OpenAI steps in if it can’t.",
        "url": "https://github.com/zionchn/my-personal-site",
        "image": "assets/images/portfolio-website.webp",
        "alt": "The AI assistant on my portfolio website, answering a question",
        "categories": ["ai-ml", "fullstack", "python-backend"],
    },
    {
        "title": "Synthetic Data Generator",
        "description": "I developed a tool that anyone can use to generate synthetic data for a company "
                       "of their preference. This gives you data in both .csv and .xlsx. Built with python.",
        "url": "https://github.com/zionchn/llm-engineering-projects/tree/main/synthetic-data-generator",
        "image": "assets/images/synthetic-data-generator.webp",
        "alt": "Screenshot of the synthetic data generator",
        "categories": ["ai-ml", "python-backend"],
    },
    {
        "title": "Price Prediction Model",
        "description": "Regression models that predict prices, with plots of how well each one fits.",
        "url": "https://github.com/zionchn/data-science-projects/tree/main/predict-house-prices",
        "image": "assets/images/boston.webp",
        "alt": "Charts comparing actual and predicted prices",
        "categories": ["data-science", "python-backend"],
    },
    {
        "title": "Watermark Placer",
        "description": "A desktop application that helps add the custom watermarks (both text and image) to your uploaded photos.",
        "url": "https://github.com/zionchn/watermark_placer",
        "image": "assets/images/watermark-placer.webp",
        "alt": "Picture of the watermark placer app",
        "categories": ["python-backend"],
    },
    {
        "title": "Tic Tac Toe",
        "description": "A tic-tac-toe game with a clean UI and functionality. It has 3 difficulty levels: Easy, Medium and Impossible.",
        "url": "https://github.com/zionchn/Tic-Tac-Toe-game",
        "image": "assets/images/tic-tac-toe.webp",
        "alt": "Picture of the tic tac toe game",
        "categories": ["python-backend"],
    },
    {
        "title": "Injective Lounge Website",
        "description": "The official website for Injective lounge.",
        "url": "https://github.com/zionchn/Injective-lounge",
        "image": "assets/images/injective-lounge.webp",
        "alt": "Picture of Injective lounge's website",
        "categories": ["fullstack", "python-backend"],
    },
    {
        "title": "Deaths Involving Police in US",
        "description": "Exploratory analysis of 10,430 fatal police shooting records from The Washington Post's Fatal Force database, combined with U.S. Census population and socioeconomic data.",
        "url": "https://github.com/zionchn/data-science-projects/tree/main/deaths-involving-police-in-US",
        "image": "assets/images/police.webp",
        "alt": "Picture of police officers",
        "categories": ["data-science", "python-backend"],
    },
    {
        "title": "100 Days of Code Python Bootcamp",
        "description": "Certificate of Completion for 100 Days of Code™: The Complete Python Pro Bootcamp.",
        "url": "https://www.udemy.com/certificate/UC-f38a7e43-f913-42bd-8c92-ac39cf0c239a/",
        "image": "assets/images/100doc.webp",
        "alt": "100 days of code certificate of completion",
        "categories": ["certifications"],
    },
    {
        "title": "The Git & GitHub Bootcamp",
        "description": "Certificate of Completion for the Git & GitHub Bootcamp.",
        "url": "https://ude.my/UC-1e3c3c42-e2b0-4c05-9712-1a37f41903a4",
        "image": "assets/images/github.webp",
        "alt": "git and github certificate of completion",
        "categories": ["certifications"],
    },
    {
        "title": "Software Engineering 101",
        "description": "Certificate of Completion for Software Engineering 101: Plan and Execute Better Software.",
        "url": "https://www.udemy.com/certificate/UC-a24adf38-95c0-4985-9a46-9d6ac9dd6a63/",
        "image": "assets/images/swe.webp",
        "alt": "software engineering 101 certificate of completion",
        "categories": ["certifications"],
    },
]

# The five projects on the home page, in the order they're laid out: two on top, three below.
# Phones only show the first three.
# title: has to match a project above, which is where the link comes from
# line:  one short sentence under the title
FEATURED = [
    {"title": "My Portfolio Website",     "image": "assets/images/portfolio-website-home.webp",
     "line": "This site, and the RAG assistant that answers for me."},
    {"title": "Synthetic Data Generator", "image": "assets/images/synthetic-data-generator.webp",
     "line": "Describe a company and get sample data for it, as CSV or Excel."},
    {"title": "Price Prediction Model",   "image": "assets/images/boston-house-survey.webp",
     "line": "Regression models that predict house prices."},
    {"title": "Injective Lounge Website", "image": "assets/images/injective-lounge.webp",
     "line": "The official website for Injective Lounge."},
    {"title": "Watermark Placer",         "image": "assets/images/watermark-placer.webp",
     "line": "A desktop app that puts your text or logo on photos."},
]

_URLS = {p["title"]: p["url"] for p in PROJECTS}
for _featured in FEATURED:
    _featured["url"] = _URLS[_featured["title"]]

# A typo like "ai-ml " or "aiml" would silently hide a project from its filter, so fail loudly instead.
_KEYS = {c["key"] for c in CATEGORIES}
for _project in PROJECTS:
    _unknown = set(_project["categories"]) - _KEYS
    if _unknown:
        raise ValueError(f"{_project['title']!r} uses unknown categories: {sorted(_unknown)}")