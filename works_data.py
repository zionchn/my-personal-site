"""Projects and filter categories for the works page.

To add a project, add a dict to PROJECTS. To add a filter, add a dict to CATEGORIES.
Each project lists the category keys it belongs to, and the tags on its card are
built from those same categories, so the filter buttons and the tags can't drift apart.

video: a film of the project running (muted, 16:9, a few seconds long), shown on both pages
image: the picture on its card when there's no video, like the certificates. The last card on the home page
       uses it too, for anything not in FEATURED (or the first frame of its video, if there's no image)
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
        "title": "My Personal Website",
        "description": "The site you’re on, and the AI assistant that answers for me: a RAG system built with "
                       "LangChain over a knowledge base I wrote. Claude answers, and OpenAI steps in if it can’t.",
        "url": "https://github.com/zionchn/my-personal-site",
        "video": "assets/films/assistant.mp4",
        "categories": ["ai-ml", "fullstack", "python-backend"],
    },
    {
        "title": "Synthetic Data Generator",
        "description": "I developed a tool that anyone can use to generate synthetic data for a company "
                       "of their preference. This gives you data in both .csv and .xlsx. Built with python.",
        "url": "https://github.com/zionchn/llm-engineering-projects/tree/main/synthetic-data-generator",
        "video": "assets/films/data-generator.mp4",
        "categories": ["ai-ml", "python-backend"],
    },
    {
        "title": "Price Prediction Model",
        "description": "Regression models that predict prices, with plots of how well each one fits.",
        "url": "https://github.com/zionchn/data-science-projects/tree/main/predict-house-prices",
        "video": "assets/films/price-model.mp4",
        "categories": ["data-science", "python-backend"],
    },
    {
        "title": "Watermark Placer",
        "description": "A desktop application that helps add the custom watermarks (both text and image) to your uploaded photos.",
        "url": "https://github.com/zionchn/watermark_placer",
        "video": "assets/films/watermark.mp4",
        "categories": ["python-backend"],
    },
    {
        "title": "Tic Tac Toe",
        "description": "A tic-tac-toe game with a clean UI and functionality. It has 3 difficulty levels: Easy, Medium and Impossible.",
        "url": "https://github.com/zionchn/Tic-Tac-Toe-game",
        "video": "assets/films/tic-tac-toe.mp4",
        "categories": ["python-backend"],
    },
    {
        "title": "Injective Lounge Website",
        "description": "The official website for Injective lounge.",
        "url": "https://github.com/zionchn/Injective-lounge",
        "video": "assets/films/lounge.mp4",
        "categories": ["fullstack", "python-backend"],
    },
    {
        "title": "Deaths Involving Police in US",
        "description": "Exploratory analysis of 10,430 fatal police shooting records from The Washington Post's Fatal Force database, combined with U.S. Census population and socioeconomic data.",
        "url": "https://github.com/zionchn/data-science-projects/tree/main/deaths-involving-police-in-US",
        "video": "assets/films/police-data.mp4",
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

# A typo like "ai-ml " or "aiml" would silently hide a project from its filter, so fail loudly instead.
_KEYS = {c["key"] for c in CATEGORIES}
for _project in PROJECTS:
    _unknown = set(_project["categories"]) - _KEYS
    if _unknown:
        raise ValueError(f"{_project['title']!r} uses unknown categories: {sorted(_unknown)}")

# The picture that shows until a film plays has the same name
for _project in PROJECTS:
    if "video" in _project:
        _project["poster"] = _project["video"].replace(".mp4", ".webp")

# The projects on the home page, in the order they're in the strip.
# title: has to match a project above, which is where the link, the tag and the film come from
# line:  what it is, in a few words, for under the film. Up to about 60 letters fit on one line
# film:  a drawn one instead, for a project that can't be recorded: a drawing in templates/films/, moved by static/js/films.js
FEATURED = [
    {"title": "My Personal Website",      "line": "The site you’re on, and the AI assistant that answers for me."},
    {"title": "Synthetic Data Generator", "line": "Made-up data for any company you choose, in .csv and .xlsx."},
    {"title": "Price Prediction Model",   "line": "Predicts house prices, and plots how well each model fits."},
    {"title": "Injective Lounge Website", "line": "The official website for Injective Lounge."},
    {"title": "Watermark Placer",         "line": "A desktop app that puts your text or logo on your photos."},
    {"title": "Tic Tac Toe",              "line": "Play a friend, or the computer on Easy, Medium or Impossible."},
]

_PROJECTS = {p["title"]: p for p in PROJECTS}
_TAGS = {c["key"]: c["tag"] for c in CATEGORIES}
for _featured in FEATURED:
    _project = _PROJECTS[_featured["title"]]
    _featured["url"] = _project["url"]
    _featured["tag"] = _TAGS[_project["categories"][0]]
    if "film" not in _featured:
        _featured["video"], _featured["poster"] = _project["video"], _project["poster"]

# everything else, for the last card in the strip
NOT_FEATURED = [p for p in PROJECTS if p["title"] not in {f["title"] for f in FEATURED}]
