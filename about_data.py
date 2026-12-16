"""Content for the about page.

PLACEHOLDERS: the jobs, skill levels and interests below are sample content.
Replace them with your own before publishing. Education comes from the
certifications in portfolio_data.py.
"""

# newest first
EXPERIENCE = [
    {
        "title": "Job title",
        "company": "Company name",
        "dates": "Year – Present",
        "description": "What you work on here, and one result you’re proud of.",
    },
    {
        "title": "Job title",
        "company": "Company name",
        "dates": "Year – Year",
        "description": "What you built in this role and who it was for.",
    },
    {
        "title": "Job title",
        "company": "Company name",
        "dates": "Year – Year",
        "description": "Where you started, and what you learned from it.",
    },
]

# level: 0 to 100, sets the number and the length of the bar
# icon:  the shapes inside a 24x24 Lucide icon (https://lucide.dev)
SKILLS = [
    {"name": "AI / LLM", "level": 85,
     "icon": '<rect width="16" height="16" x="4" y="4" rx="2"/><rect width="6" height="6" x="9" y="9" rx="1"/>'
             '<path d="M15 2v2M15 20v2M2 15h2M2 9h2M20 15h2M20 9h2M9 2v2M9 20v2"/>'},
    {"name": "Python / Backend", "level": 90,
     "icon": '<path d="m4 17 6-6-6-6M12 19h8"/>'},
    {"name": "Data Science", "level": 80,
     "icon": '<path d="M3 3v16a2 2 0 0 0 2 2h16M18 17V9M13 17V5M8 17v-3"/>'},
    {"name": "Frontend", "level": 75,
     "icon": '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18M9 21V9"/>'},
    {"name": "Database", "level": 70,
     "icon": '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5M3 12a9 3 0 0 0 18 0"/>'},
    {"name": "Git and deployment", "level": 75,
     "icon": '<path d="M6 3v12"/><circle cx="18" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M18 9a9 9 0 0 1-9 9"/>'},
]

INTERESTS = ["Interest one", "Interest two", "Interest three", "Interest four"]
