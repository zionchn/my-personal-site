"""Content for the about page: the "Ask me" chat's tap-to-ask questions, small talk and
keyword answers. Typed questions are answered by the AI (ask_ai.py) from
Knowledge-base/about.md; these keyword answers are used when the AI can't answer.
"""

# the "Ask me" chat under the intro (about-ask.js). Visitors tap a question or type their own.
# question: rotates through the box's placeholder, and is shown as a chip to tap.
#           Leave it out for answers that only come up when typed
# chip:     False keeps the question in the placeholder but leaves out its chip
# keywords: words or phrases in a typed question that point to this answer. The answer with the
#           most matches wins, and longer phrases count for more
# link:     a button under the answer, as (text, page)
# small_talk: only answers when nothing else matches, so "how are you finding your degree?"
#             gets the education answer, not "I am doing okay"
ASK = [
    {"question": "Where do you work?", "chip": False,
     "answer": "I’m a Moderator and the Ambassador Lead at Injective. I help users solve technical issues "
               "and run an ambassador program of over 100 people.",
     "keywords": ["work", "working", "job", "jobs", "experience", "career", "role", "company", "employed",
                  "injective", "moderator", "moderate", "ambassador", "community", "lead"]},
    {"question": "What are you studying?", "chip": False,
     "answer": "Computer Science at the National Open University of Nigeria. I’m in my final year, "
               "and I’ve picked up a few certificates along the way.",
     "keywords": ["study", "studying", "studies", "student", "school", "university", "uni", "college",
                  "degree", "bsc", "education", "educated", "graduate", "noun", "computer science",
                  "certificate", "certificates", "certification", "certifications", "course", "courses",
                  "bootcamp", "qualifications"]},
    {"question": "What are you good at?",
     "answer": "Python and AI are my strongest. I build LLM-powered tools, backends and data projects.",
     "keywords": ["good at", "skill", "skills", "strength", "strengths", "best at", "python", "ai", "llm",
                  "llms", "machine learning", "ml", "data", "data science", "backend", "frontend",
                  "database", "git", "stack", "tech", "tools", "languages", "language", "code", "coding",
                  "program", "programming", "build", "develop", "developer", "engineer", "langchain",
                  "openai", "claude", "ollama", "html", "css"]},
    {"question": "What do you do for fun?", "chip": False,
     "answer": "Anime, video games, the gym and the neighbourhood sports center. I’m also a huge Manchester United fan, "
               "and I love learning new things, which is how most of my projects start.",
     "keywords": ["fun", "hobby", "hobbies", "free time", "spare time", "interests", "interested",
                  "enjoy", "football", "soccer", "anime", "manga", "gaming", "games", "game", "play",
                  "learning", "outside of", "weekend", "weekends", "relax", "gym", "work out", "workout", "exercise",
                  "fitness", "sport", "sports", "manchester united", "man united"]},
    {"question": "What do you create?", "chip": False,
     "answer": "I write posts and articles, and I make videos, graphics, motion graphics and 3D.",
     "keywords": ["create", "creator", "creative", "content", "content creator", "article", "articles", "write",
                  "writing", "writer", "video", "videos", "graphics", "graphic design", "graphic designer",
                  "motion graphics", "motion", "animation", "3d"]},
    {"question": "Can we work together?",
     "answer": "Yes, I’m open to work! Tell me about the role, or what you’re working on.",
     "keywords": ["work together", "work with", "hire", "hiring", "hired", "freelance", "freelancer",
                  "collaborate", "collab", "available", "availability", "contact", "reach", "email",
                  "message", "talk", "project for", "build for", "open to", "open to work",
                  "looking for work", "looking for a job", "recruiter", "recruiting", "rates", "price", "cost"],
     "link": ("Say hi →", "contact")},

    # only when typed
    {"answer": "I’m Zion Chukwunelo, an Applied AI Engineer based in Abuja, Nigeria. I build AI tools, "
               "web apps and data projects, mostly in Python.",
     "keywords": ["who are you", "who is", "yourself", "your name", "about you", "where are you",
                  "where do you live", "based", "location", "from", "abuja", "nigeria", "age", "old"]},
    {"answer": "I am doing okay, thanks for asking. Ask me anything, or tap one of the questions above.",
     "keywords": ["how are you", "how are u", "how r u", "how you doing", "hows it going", "how is it going",
                  "hows everything", "how is everything", "how are things", "hows life", "how is life",
                  "hows your day", "how is your day", "how have you been", "how do you do", "you okay",
                  "you ok", "are you well", "you alright", "how are you feeling", "hope youre well",
                  "hope you are well", "hope youre good", "hope you are good"],
     "small_talk": True},
    {"answer": "Hey! Ask me anything, or tap one of the questions above.",
     "keywords": ["hi", "hello", "hey", "heya", "yo", "sup", "hiya", "good morning", "good afternoon",
                  "good evening", "whats up"],
     "small_talk": True},
    {"answer": "Anytime! Anything else you want to know?",
     "keywords": ["thanks", "thank", "thx", "cool", "nice", "awesome", "great", "ok", "okay"],
     "small_talk": True},
]

# when nothing matches what they typed
ASK_FALLBACK = ("I don’t have an answer for that one yet. Try one of the questions above, "
                "or ask me directly.")
ASK_FALLBACK_LINK = ("Say hi →", "contact")
