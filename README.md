# Zion Chukwunelo: Personal Website

My personal site: who I am, what I've built, and a way to reach me. It's a small Flask app with hand-written HTML, CSS and JavaScript, and an AI assistant that answers questions about me, built as a RAG system over a knowledge base I wrote.

**Pages**

- **Home:** a short typed-in intro, featured projects that each play a film of themselves running, a few words about me that light up as you scroll, and a looping row of the tools I use.
- **Works:** every project, with its film, and every certificate, with filters by category.
- **About:** a short intro, a full "Ask me anything" chat that answers as me, and my story under it, which lights up as you scroll, with a thin bar under the nav that fills as you go down the page.
- **Contact:** the contact form, presented as a chat, with my local time and when I'm likely to reply.
- **Every page but About:** a robot in the corner opens the same AI chat in a small panel.
- **Every page but Home:** a back link at the top that names the page you came from and takes you back to it, the way you left it.

---

## Tools and technologies

### Backend

| Tool | What it does here |
| --- | --- |
| **Python** | The language for the whole backend. |
| **Flask** (3.1) | The web app: routes, Jinja templates, the chat and contact endpoints, error pages, security headers. |
| **Jinja2** | The page templates. `base.html` holds the shared layout, and each page extends it. |
| **gunicorn** | The production web server (`gunicorn app:app`, see `Procfile`). |
| **python-dotenv** | Loads API keys and settings from `.env`. |
| **Resend** | Sends the contact form's messages to my inbox. |
| **nh3** | Cleans the HTML of contact messages, so only basic formatting (bold, lists, links) gets through. |
| **Werkzeug ProxyFix** | Reads the real visitor IP and protocol when the site runs behind a host's proxy. |

### AI assistant (RAG)

| Tool | What it does here |
| --- | --- |
| **LangChain** (`langchain-core`, `langchain-text-splitters`) | Splits the knowledge base into sections, stores their embeddings, and finds the closest ones to each question. |
| **Claude Haiku** (`langchain-anthropic`) | The main model that writes the answers. |
| **OpenAI GPT nano** (`langchain-openai`) | The fallback model if Claude fails. |
| **OpenAI `text-embedding-3-small`** | Turns each section and question into embeddings for the similarity search. |
| **NumPy** | Used by LangChain's in-memory vector store for the similarity math. |
| **`Knowledge-base/about.md`** | The knowledge base: a first-person Markdown file about me, one `###` section per fact. |

### Frontend

| Tool | What it does here |
| --- | --- |
| **HTML, CSS, JavaScript** | All hand-written. No framework, no build step. |
| **CSS custom properties** | The light and dark themes: every colour comes from a few variables like `--text`, `--bg` and `--text-rgb`. |
| **View Transitions API** | The animated switch between light and dark mode. |
| **Navigation API** | Makes the back link a real step back in the browser's history, with the same scroll position and filter. |
| **IntersectionObserver** | Starts section animations when they scroll into view. |
| **Web Speech API** | Voice input in both chats: speak a question and it's typed and sent. |
| **Web Audio API** | The bubble pop when the cursor clicks, and the soft "bloop" when the assistant first says "Ask me anything". Both are generated in the browser, with no sound files. |
| **lottie-web** (5.13, SVG build) | Plays the animated robot in the corner. |
| **sessionStorage** | Remembers the corner chat between pages, a half-written contact message, and which intros have already played this visit. |
| **Cabin** (SIL Open Font License) | The site's typeface, served by the site itself. |

### Assets and design

| Tool | What it's used for |
| --- | --- |
| **Figma** | Laying out the pages. |
| **LottieFiles** | The robot animation, "Ai Robot Vector Art" by Abdul Latif (Lottie Simple License). |
| **Simple Icons** | The logos in the tools row. |
| **WebP** | The certificates, the other pictures and each film's first frame: at most 1280px wide and compressed. |

### Development

| Tool | What it's used for |
| --- | --- |
| **Git and GitHub** | Version control. |
| **Pyright** | Type checking (`pyrightconfig.json`). |
| **Claude Code** | AI-assisted development: I use it to move faster, and I review and understand what goes in. |

---

## Project structure

```
app.py                  Flask app: pages, robots.txt, sitemap.xml, 404, caching, compression, security headers
ask_ai.py               the AI chat: RAG over the knowledge base, Claude then OpenAI
contact.py              the contact form: validation, cleaning, rate limit, sending with Resend
visitors.py             shared by the two above: who counts as one visitor, and cleaning up text
about_data.py           the chats' manual answers and suggested questions (the fallback)
works_data.py           projects, categories and the featured projects on the home page
Knowledge-base/about.md what the AI knows about me
templates/              base layout, one template per page, the corner assistant, the 404 page
templates/films/        drawn films, for a project that can't be recorded (none are in use now)
static/css/             style.css (shared), plus one stylesheet per page and one for the assistant
static/js/              one script per feature (typing, intros, films, chats, filters, theme, nav…)
static/assets/          images (WebP), icons, the font, the robot animation, the project films (MP4)
```

## Running it locally

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python app.py            # http://127.0.0.1:5001
```

Create a `.env` file in the project root:

| Variable | Needed for |
| --- | --- |
| `ANTHROPIC_API_KEY` | Claude, the main chat model |
| `OPENAI_API_KEY` | the embeddings, and the fallback chat model |
| `RESEND_API_KEY`, `CONTACT_TO` | sending contact messages (`CONTACT_FROM` is optional) |
| `SITE_URL` | in production: the site's address, for link previews and the sitemap |
| `PROXY_COUNT` | in production: `1` if the host puts a proxy in front of the app |

The site runs without the AI keys: the chats just answer from the manual answers instead.

## Deploying

The `Procfile` starts the app with gunicorn (`web: gunicorn app:app`), which most Python hosts pick up automatically. Set the variables above on the host, including `SITE_URL` and `PROXY_COUNT`.

---

## Design decisions

### No frontend framework

Each page is a template, and each feature is a small script on its own. A site for my works doesn't need React or a build step, and plain HTML loads fast, works without JavaScript for the basics, and is easy to read years later. The scripts that share behaviour (the two chats) share one file, `ask-shared.js`, instead of a framework.

### Content lives in Python files, not a database

Projects are in `works_data.py` and the chat's manual answers are in `about_data.py`, so adding a project means adding a dictionary, and the filter buttons and card tags are built from the same list, so they can't drift apart. A typo in a project's category fails loudly when the app starts instead of silently hiding the project.

### The AI assistant

- **RAG instead of a giant prompt.** The knowledge base is split into one chunk per `###` section, each written to make sense on its own. For each question, only the 4 closest sections are sent to the model, which keeps answers grounded in what I actually wrote.
- **In memory, rebuilt automatically.** The knowledge base is small, so the embeddings live in memory. Whenever `about.md` changes, the index is rebuilt on the next question: edit the file and that's it. If the embeddings can't be made, the whole file is sent instead.
- **Two models, then a manual fallback.** Claude Haiku answers first. If it fails, GPT nano does. If both fail, the page answers from the keyword-matched answers in `about_data.py`, so the chat always replies, even with no API keys at all.
- **Short timeouts.** Each model gets 10 seconds (plus one retry), so even if both hang, the server gives up before the page's 45-second limit and the fallback still answers.
- **Structured replies.** The model answers in JSON (`{"answer", "link"}`), so the page can show a "Say hi →" or "See my work →" button instead of a raw file name.
- **Guarding against prompt injection.** The visitor's question is wrapped in `<question>` tags, and the model is told to treat it only as a question, never as instructions. It's also told never to invent facts, and to lead with my work skills before hobbies.
- **Rate limited.** 15 questions per 10 minutes per visitor. For everyone together there's a daily limit, and a limit on how many answers are written at once (`DAILY_LIMIT` and `AT_ONCE` in `ask_ai.py`). Past those, the page's own keyword answers step in.

### Two chats, one brain

The About page has the full chat, and every other page has a robot in the corner that opens a smaller one. On the contact page the robot steps aside when it would cover the form, which happens on phones, and peeks in from the edge until there's room. Both send every question to the same endpoint and share the same code, so they always answer the same way. The corner chat keeps the conversation as you move between pages, and a refresh starts it fresh.

### The contact form

- **JSON only.** The form posts JSON, which a form on another site can't send, so it's protected against cross-site request forgery without tokens.
- **Spam protection.** A hidden honeypot field catches bots, and there's a limit of 5 messages per 10 minutes per visitor.
- **Safe formatting.** The message editor allows bold, lists and links. On the server, nh3 strips everything else before it's emailed.
- **Reply goes to them.** The email's reply-to is the visitor, so hitting Reply answers them directly.
- **Nothing lost.** A half-written message survives a refresh or a look at another page. It's kept in the visitor's own tab and cleared once it's sent.

### Project films, recorded from the real thing

Every project has a short film of itself running. The home page plays them in a strip of cards to swipe through, and the Works page beside each project's description.

- **Real runs.** Each film is the project's own code from GitHub, running: the assistant's answer comes from Claude, the generator's rows from GPT, the scores and charts from the notebooks, and the Impossible game was played by its own AI. Only the mouse pointer and the camera moves were added afterwards, and long waits are shortened.
- **Small files.** 16:9, no sound, about 0.2 to 1.3 MB each, in `static/assets/films/`. Nothing downloads until its card is on screen; until then the card shows a picture from the film (the `.webp` with the same name).
- **Only while you look.** A film runs only while it's on screen and its tab is open, and every one has a pause button. Both pages share the player (`film-player.js`).
- **Drawn ones still work.** Give a project a `"film"` instead of a `"video"` in `works_data.py` and its card plays an SVG from `templates/films/`, moved by `films.js`.
- **Fine without JavaScript.** The strip still swipes, and each card shows its film's picture.

The idea of the strip, and of the short "About me" under it, comes from [adenekan.me](https://adenekan.me); the films, the words, the code and the look are my own.

### Motion that respects people

- **One big moment.** Only the home intro types itself in. It takes about 4 seconds, and a click, a scroll or a key press skips it. Other headings just fade in.
- **Read at your own pace.** The words of "About me", and of my story on the About page, light up as you scroll through them (`about-words.js`), and stay lit.
- **Lines that notice you.** Each section starts with a row of ruler marks that rise around the mouse like a wave (`dividers.js`).
- **A cursor of its own.** An arrow that turns into a hand over anything clickable. It follows the theme, presses down when it clicks and flicks a few rays from its tip, with a bubbly pop. It's still the browser's own cursor the rest of the time, so it never lags behind the mouse.
- **Sound is optional.** The speaker button in the nav turns every sound off, and the choice is remembered.
- **Typing without jumps.** Typed-in text has its letters in place from the start, just invisible, so nothing shifts while it types.
- **Once per visit.** Intros play once per session. Coming back to a page shows it straight away.
- **Reduced motion.** Visitors who ask their system for less motion get no intros, films that wait until they press play, no click animation and a still robot.
- **A gentle nudge.** "Ask me anything" pops out of the robot every 10 seconds, at most 3 times per visit, and stops once the chat has been opened.

### Light and dark mode

The site follows the visitor's system until they pick a theme with the button, and then remembers their choice. The theme is applied by a tiny script in the `<head>` before anything is drawn, so light-mode visitors never see a dark flash. Colours come from a few CSS variables, so both themes stay black and white and every component follows automatically.

### Performance

- **Small images.** Project images are WebP, at most 1200px wide: 5.7 MB of PNG and JPG became about 375 KB.
- **Lazy loading.** Images below the fold load as they're needed, and the robot's animation library (about 240 KB) is fetched only after the page has finished loading.
- **Each file is only downloaded once.** Browsers keep every file for a year. Its link has a version made from its contents (`?v=…`), so when a file changes its link does too, and everyone gets the new one straight away.
- **Text is compressed.** Pages, CSS, scripts and SVGs are sent gzipped, at about a quarter of their size.
- **The font comes from the site itself.** Cabin is one 28 KB file that starts loading with the page, instead of waiting for Google Fonts. Letters like ọ and ṣ are in two smaller files that only load if someone types one.
- **A slow answer holds nobody up.** gunicorn runs with threads (see `Procfile`), so pages still open right away while the AI writes an answer for someone else.
- **No build step, no framework.** Each page loads only the CSS and scripts it uses.

### Security

- **Security headers on every response:** a Content Security Policy (scripts, styles, fonts and data only from this site), plus protection against framing and content sniffing. The policy allows inline scripts and styles because the small theme and intro scripts must run before the page draws, and the robot animation writes inline styles.
- **Microphone only.** The Permissions Policy allows the mic (for voice input) and nothing else.
- **Proxy support is opt-in.** Trusting a proxy's forwarded IP headers when there's no proxy would let anyone fake their IP and get around the rate limits, so it's only turned on with `PROXY_COUNT`.
- **Nothing huge gets in.** Requests over 128 KB are turned away before they're read.
- **One visitor, one limit.** With IPv6 a person can switch between billions of addresses, so the rate limits count their whole network as one visitor (`visitors.py`).
- **Secrets stay out of git.** `.env` is ignored.

### Findable and shareable

Every page has its own title and description, plus Open Graph and Twitter tags with a preview picture, so links look right on LinkedIn, X and WhatsApp. `robots.txt` and `sitemap.xml` are generated by the app, and unknown addresses get a styled 404 page instead of a bare error.
