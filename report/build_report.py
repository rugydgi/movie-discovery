from pathlib import Path
import html
import re
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import (
    BaseDocTemplate, Frame, PageTemplate, Paragraph, Spacer, Table, TableStyle,
    PageBreak, KeepTogether, Flowable, ListFlowable, ListItem
)
from reportlab.graphics.shapes import Drawing, Rect, String, Line, Polygon

ROOT = Path(__file__).resolve().parents[1]
REPORT_DIR = ROOT / 'report'
PDF_PATH = ROOT / 'output' / 'pdf' / 'Web_Development_Coursework_Report.pdf'
MD_PATH = REPORT_DIR / 'Web_Development_Coursework_Report.md'

TITLE = 'Movie Discovery'
SUBTITLE = 'Web Application Development Report'
MODULE = 'UFCE4W-30-2 | Web Development and User Experience'
DATE = '10 December 2026'

sections = [
    ('1. Project overview', [
        ('p', 'Movie Discovery is a web portal for finding films and maintaining a personal viewing library. A visitor can browse popular films, search by title, filter by genre, and paginate results. A registered user can add a film to a private library, assign a viewing status, mark it as a favourite, add a rating, and remove it.'),
        ('p', 'The implementation uses a browser client, a Node.js and Express backend, PostgreSQL, and The Movie Database (TMDB) API. The project is run locally for demonstration. The application code is complete for the main user journeys, while a live TMDB request still requires the account owner’s API Read Access Token.'),
    ]),
    ('2. Requirements and acceptance', [
        ('table', (["Requirement", "Implementation and evidence"], [
            ["Frontend and backend", "Semantic HTML, responsive CSS and browser JavaScript served by Express; JSON API routes handle application data."],
            ["Session management", "Registration, login, profile and logout use random server-side sessions stored in PostgreSQL and an HttpOnly cookie."],
            ["External API", "Popular, search and genre discovery requests go from Express to TMDB using a backend Bearer token."],
            ["Database", "PostgreSQL stores users, sessions, shared movie records and per-user library entries with foreign keys and constraints."],
            ["Responsive UX and SEO", "CSS grids and breakpoints, labelled forms, page titles, descriptions, Open Graph metadata and keyboard skip links."],
        ])),
        ('p', 'The intended quality targets are predictable validation, clear loading and error messages, keyboard-accessible controls, narrow-screen reflow, parameterised database queries, and keeping provider credentials out of browser code.'),
    ]),
    ('3. Architecture', [
        ('p', 'The browser talks only to same-origin Express routes for account, profile and library operations. Express validates requests and reads or writes PostgreSQL data. For movie discovery it calls TMDB’s v3 API; the provider token is read from backend/.env and sent in the Authorization header. The browser receives movie JSON and requests poster images from TMDB’s image CDN.'),
        ('diagram', None),
        ('p', 'This separation keeps the TMDB token out of page source and browser requests. The database is the source of truth for user accounts, session expiry, library status, favourites and ratings. A unique constraint on each user/movie pair prevents duplicate library entries.'),
    ]),
    ('4. Design and implementation choices', [
        ('p', 'Frontend. Plain HTML, CSS and JavaScript were chosen because the coursework needs a compact, demonstrable application without a build step. The home page and catalogue share a movie-card renderer. Search and genre links lead to the catalogue, which provides previous/next pagination. The profile page reads real library data and allows status, rating, favourite and removal changes.'),
        ('p', 'Responsive design and accessibility. Grid and flex layouts reflow at defined viewport breakpoints. Form fields have visible labels, search and feedback areas announce status, poster images have alternative text, and a skip link helps keyboard users reach page content. The intent follows WCAG reflow guidance, which calls for readable content without two-dimensional scrolling at narrow widths [6]. A formal conformance audit has not been performed.'),
        ('p', 'Backend and provider integration. Express 5 provides small, explicit routes and Node’s built-in fetch calls TMDB. The API Read Access Token is used as a Bearer credential, consistent with TMDB’s application authentication documentation [1]. Search terms, page numbers, genre names, movie IDs, ratings and statuses are validated before use. Provider requests have a ten-second timeout. The browser never receives the API token.'),
        ('p', 'Database. PostgreSQL was selected for relational integrity. Foreign keys connect sessions and library entries to their owners, a unique (user_id, movie_id) key prevents duplicates, and status/rating checks constrain stored values. Parameterised queries keep user-controlled values separate from SQL text. The schema setup is repeatable and contains no destructive data-removal statements.'),
        ('p', 'Authentication and security. Passwords are hashed with bcrypt. Login creates a cryptographically random 32-byte session token, stores its expiry in the database, and returns it in an HttpOnly, SameSite=Lax cookie. The cookie is marked Secure in production mode. Logout deletes the session row and clears the cookie. The backend also validates request bodies, caps JSON size, disables the X-Powered-By header, and sends a restrictive Content Security Policy plus anti-framing and MIME-sniffing headers. These choices follow Express and OWASP guidance on input handling and session-cookie protections [3, 4]. Failed-login rate limiting and TLS deployment are not implemented and remain production hardening tasks.'),
        ('p', 'SEO and attribution. Public pages have specific titles and descriptions, semantic headings and Open Graph title/description metadata. Search engines use page titles and may use meta descriptions when forming result links and snippets [5]. The authenticated profile and account forms are marked noindex. No canonical host or sitemap is declared because the site has no deployment domain yet. The footer Credits area contains the TMDB logo and the required non-endorsement notice [2].'),
    ]),
    ('5. Verification and usability review', [
        ('table', (["Check", "Result"], [
            ["Automated tests: npm test", "8 passed: cookie parsing; missing token; empty query; unsupported genre; invalid page; and mocked TMDB search URL/Bearer header."],
            ["Account/session flow", "Temporary test account registered (201), logged in (200), loaded profile (200), logged out (200); its database session count was zero afterward and profile returned 401."],
            ["Personal library", "Authenticated API test added a film (201), updated status/favourite/rating to 10.0 (200), listed it, deleted it (204), and verified anonymous access returns 401. Temporary account and movie data were removed."],
            ["Database and schema", "Database health route returned 200. The repeatable schema was applied; existing tables were retained and rating precision was widened to support 10.0."],
            ["HTTP and page checks", "Home and catalogue returned 200. Search/genre routes return 503 without a TMDB token; invalid search, genre and page inputs return 400. CSP and security headers were present."],
            ["Browser smoke check", "The home search navigated to catalogue results for a sample title. With no provider token, the page displayed the configuration message instead of fabricated movie data."],
        ])),
        ('p', 'The browser walkthrough covered a basic discovery task and the unauthenticated library response. This is a scenario-based smoke test, not a study with representative participants. A short user session with three to five target users should be run before submission to observe search, saving a film, changing its status and finding a saved title.'),
    ]),
    ('6. Limitations and next steps', [
        ('p', 'The machine had no TMDB token in its environment or project configuration when this report was prepared. Consequently, the backend proxy and its Bearer-header behavior were tested with a mocked provider response, but live movie data, poster loading and TMDB rate-limit behavior could not be verified. The remaining setup step is to obtain a TMDB API Read Access Token and place it in backend/.env; that file is Git-ignored. No account or credential was created on the user’s behalf.'),
        ('p', 'Before a public release, configure TLS and a production database user, add login rate limiting and monitoring, review the session-token storage model, run a WCAG-oriented audit at 320 CSS pixels and with keyboard/screen-reader use, and set the deployed canonical URL and sitemap. The local project is ready for demonstration once the owner adds the provider token and starts the server.'),
    ]),
]

references = [
    ('[1] TMDB, “Application Authentication,” API Read Access Token and Bearer authentication.', 'https://developer.themoviedb.org/docs/authentication-application'),
    ('[2] TMDB, “FAQ,” API attribution, logo and disclaimer requirements.', 'https://developer.themoviedb.org/docs/faq'),
    ('[3] OWASP, “Session Management Cheat Sheet,” cookie and session-ID guidance.', 'https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html'),
    ('[4] Express.js, “Production Best Practices: Security,” headers, input validation and TLS.', 'https://expressjs.com/en/advanced/best-practice-security/'),
    ('[5] Google Search Central, “Influencing Title Links in Google Search.”', 'https://developers.google.com/search/docs/appearance/title-link'),
    ('[6] W3C WAI, “Understanding Success Criterion 1.4.10: Reflow.”', 'https://www.w3.org/WAI/WCAG22/Understanding/reflow.html'),
]

# Generate editable Markdown from the same structured content as the PDF.
md = [f'# {TITLE}', f'## {SUBTITLE}', '', MODULE, DATE, '']
for heading, blocks in sections:
    md += [f'## {heading}', '']
    for kind, content in blocks:
        if kind == 'p':
            md += [content, '']
        elif kind == 'table':
            headers, rows = content
            md += ['| ' + ' | '.join(headers) + ' |', '| ' + ' | '.join(['---'] * len(headers)) + ' |']
            for row in rows:
                md += ['| ' + ' | '.join(row) + ' |']
            md += ['']
        elif kind == 'diagram':
            md += ['```text', 'Browser (HTML/CSS/JS) -> Express API -> PostgreSQL', '                                  -> TMDB API', '```', '']
md += ['## References', '']
for label, url in references:
    md += [f'- [{label}]({url})']
MD_PATH.write_text('\n'.join(md) + '\n')
countable = []
for heading, blocks in sections:
    countable.append(heading)
    for kind, content in blocks:
        if kind == 'p':
            countable.append(content)
        elif kind == 'table':
            headers, rows = content
            countable.extend(headers)
            countable.extend(cell for row in rows for cell in row)
        elif kind == 'diagram':
            countable.extend(['Browser', 'HTML CSS JS', 'Express API', 'Authentication movies library', 'PostgreSQL', 'Users sessions library', 'TMDB API', 'HTTPS'])
word_count = len(re.findall(r"\b[\w’'-]+\b", ' '.join(countable)))

# ReportLab document styles.
NAVY = colors.HexColor('#16324F')
BLUE = colors.HexColor('#246B8E')
PALE = colors.HexColor('#EAF1F5')
INK = colors.HexColor('#202A35')
MUTED = colors.HexColor('#5C6873')
PINK = colors.HexColor('#C82173')
styles = getSampleStyleSheet()
styles.add(ParagraphStyle(name='CoverTitleCustom', parent=styles['Title'], fontName='Helvetica-Bold', fontSize=26, leading=31, textColor=NAVY, alignment=TA_CENTER, spaceAfter=8))
styles.add(ParagraphStyle(name='CoverSubtitleCustom', parent=styles['Normal'], fontName='Helvetica', fontSize=15, leading=20, textColor=BLUE, alignment=TA_CENTER, spaceAfter=18))
styles.add(ParagraphStyle(name='MetaCustom', parent=styles['Normal'], fontName='Helvetica', fontSize=9.5, leading=14, textColor=MUTED, alignment=TA_CENTER))
styles.add(ParagraphStyle(name='H1Custom', parent=styles['Heading1'], fontName='Helvetica-Bold', fontSize=14, leading=18, textColor=NAVY, spaceBefore=13, spaceAfter=6, keepWithNext=True))
styles.add(ParagraphStyle(name='BodyCustom', parent=styles['BodyText'], fontName='Helvetica', fontSize=9.2, leading=13, textColor=INK, spaceAfter=6, alignment=TA_LEFT))
styles.add(ParagraphStyle(name='TableCustom', parent=styles['BodyText'], fontName='Helvetica', fontSize=7.8, leading=10.4, textColor=INK, spaceAfter=0))
styles.add(ParagraphStyle(name='TableHeaderCustom', parent=styles['BodyText'], fontName='Helvetica-Bold', fontSize=8, leading=10, textColor=colors.white, spaceAfter=0))
styles.add(ParagraphStyle(name='SmallCustom', parent=styles['Normal'], fontName='Helvetica', fontSize=8, leading=10, textColor=MUTED, spaceAfter=5))
styles.add(ParagraphStyle(name='BulletCustom', parent=styles['BodyText'], fontName='Helvetica', fontSize=9.1, leading=12.5, textColor=INK, leftIndent=9, firstLineIndent=-7, spaceAfter=4))


def clean_para(text):
    escaped = html.escape(text)
    escaped = re.sub(r'\[([0-9]+)\]', r'<super>[\1]</super>', escaped)
    return escaped


def on_page(canvas, doc):
    canvas.saveState()
    page_w, page_h = A4
    canvas.setStrokeColor(colors.HexColor('#D6DEE5'))
    canvas.setLineWidth(0.5)
    canvas.line(18*mm, 15*mm, page_w-18*mm, 15*mm)
    canvas.setFont('Helvetica', 8)
    canvas.setFillColor(MUTED)
    canvas.drawString(18*mm, 10*mm, 'Movie Discovery | Coursework Report')
    canvas.drawRightString(page_w-18*mm, 10*mm, f'{doc.page}')
    if doc.page > 1:
        canvas.setFont('Helvetica-Bold', 8)
        canvas.setFillColor(NAVY)
        canvas.drawString(18*mm, page_h-12*mm, 'WEB APPLICATION DEVELOPMENT')
    canvas.restoreState()


class ArchitectureDiagram(Flowable):
    def __init__(self):
        super().__init__()
        self.width = 500
        self.height = 112

    def draw(self):
        c = self.canv
        boxes = [
            (0, 34, 128, 52, 'Browser', 'HTML, CSS, JS'),
            (184, 34, 132, 52, 'Express API', 'Auth, movies, library'),
            (372, 62, 126, 46, 'PostgreSQL', 'Users, sessions, library'),
            (372, 2, 126, 46, 'TMDB API', 'V3 movies, HTTPS'),
        ]
        c.setStrokeColor(BLUE)
        c.setFillColor(PALE)
        c.setLineWidth(1)
        for x,y,w,h,top,bottom in boxes:
            c.roundRect(x, y, w, h, 7, fill=1, stroke=1)
            c.setFillColor(NAVY)
            c.setFont('Helvetica-Bold', 9)
            c.drawCentredString(x+w/2, y+h-18, top)
            c.setFillColor(INK)
            c.setFont('Helvetica', 7.3)
            c.drawCentredString(x+w/2, y+10, bottom)
            c.setFillColor(PALE)
        self._arrow(c, 128, 60, 184, 60)
        self._arrow(c, 316, 64, 372, 85)
        self._arrow(c, 316, 55, 372, 27)
        c.setFillColor(MUTED)
        c.setFont('Helvetica', 7)
        c.drawCentredString(156, 68, 'HTTP / JSON')
        c.drawCentredString(342, 82, 'SQL')
        c.drawCentredString(343, 27, 'Bearer')

    @staticmethod
    def _arrow(canvas, x1, y1, x2, y2):
        canvas.setStrokeColor(PINK)
        canvas.setFillColor(PINK)
        canvas.setLineWidth(1.3)
        canvas.line(x1, y1, x2, y2)
        import math
        angle = math.atan2(y2-y1, x2-x1)
        size = 5
        points = [x2, y2,
                  x2-size*math.cos(angle-0.45), y2-size*math.sin(angle-0.45),
                  x2-size*math.cos(angle+0.45), y2-size*math.sin(angle+0.45)]
        canvas.setFillColor(PINK)
        canvas.drawPath(canvas.beginPath(), stroke=0, fill=0) if False else None
        path = canvas.beginPath()
        path.moveTo(points[0], points[1]); path.lineTo(points[2], points[3]); path.lineTo(points[4], points[5]); path.close()
        canvas.drawPath(path, stroke=0, fill=1)


def make_table(headers, rows, col_widths=None):
    data = [[Paragraph(clean_para(str(v)), styles['TableHeaderCustom']) for v in headers]]
    for row in rows:
        data.append([Paragraph(clean_para(str(v)), styles['TableCustom']) for v in row])
    if col_widths is None:
        col_widths = [160, 335] if len(headers) == 2 else None
    table = Table(data, colWidths=col_widths, repeatRows=1, hAlign='LEFT')
    commands = [
        ('BACKGROUND', (0,0), (-1,0), NAVY),
        ('TEXTCOLOR', (0,0), (-1,0), colors.white),
        ('GRID', (0,0), (-1,-1), 0.35, colors.HexColor('#CAD4DC')),
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ('LEFTPADDING', (0,0), (-1,-1), 6),
        ('RIGHTPADDING', (0,0), (-1,-1), 6),
        ('TOPPADDING', (0,0), (-1,-1), 5),
        ('BOTTOMPADDING', (0,0), (-1,-1), 5),
    ]
    for row_index in range(1, len(data)):
        if row_index % 2 == 0:
            commands.append(('BACKGROUND', (0,row_index), (-1,row_index), colors.HexColor('#F4F7F9')))
    table.setStyle(TableStyle(commands))
    return table


def build_pdf():
    page_w, page_h = A4
    doc = BaseDocTemplate(str(PDF_PATH), pagesize=A4, rightMargin=18*mm, leftMargin=18*mm, topMargin=22*mm, bottomMargin=22*mm, title=f'{TITLE} - {SUBTITLE}', author='')
    frame = Frame(doc.leftMargin, doc.bottomMargin, doc.width, doc.height, id='normal', leftPadding=0, rightPadding=0, topPadding=0, bottomPadding=0)
    doc.addPageTemplates([PageTemplate(id='main', frames=frame, onPage=on_page)])
    story = [Spacer(1, 25*mm), Paragraph(TITLE, styles['CoverTitleCustom']), Paragraph(SUBTITLE, styles['CoverSubtitleCustom']), Spacer(1, 8*mm)]
    metadata = Table([[Paragraph(f'<b>Module</b><br/>{html.escape(MODULE)}', styles['MetaCustom']), Paragraph(f'<b>Report date</b><br/>{DATE}', styles['MetaCustom'])], [Paragraph('<b>Assessment</b><br/>Web portal design and development', styles['MetaCustom']), Paragraph('<b>Word limit</b><br/>2,750 words', styles['MetaCustom'])]], colWidths=[doc.width/2, doc.width/2])
    metadata.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,-1),PALE),('BOX',(0,0),(-1,-1),0.7,colors.HexColor('#C8D5DF')),('INNERGRID',(0,0),(-1,-1),0.4,colors.HexColor('#D6DEE5')),('VALIGN',(0,0),(-1,-1),'MIDDLE'),('TOPPADDING',(0,0),(-1,-1),11),('BOTTOMPADDING',(0,0),(-1,-1),11)]))
    story += [metadata, Spacer(1, 8*mm), Paragraph(f'Approximate report word count: {word_count} (within the 2,750-word limit).', styles['MetaCustom']), Spacer(1, 14*mm)]
    story.append(Paragraph('Submission note', styles['H1Custom']))
    story.append(Paragraph('This report describes the implemented local coursework project and its verification. A live TMDB API call remains dependent on the owner adding a private API token to the ignored backend environment file.', styles['BodyCustom']))
    story.append(PageBreak())

    for heading, blocks in sections:
        story.append(Paragraph(html.escape(heading), styles['H1Custom']))
        for kind, content in blocks:
            if kind == 'p':
                story.append(Paragraph(clean_para(content), styles['BodyCustom']))
            elif kind == 'table':
                headers, rows = content
                widths = [125, doc.width-125] if len(headers) == 2 and heading.startswith('2.') else ([105, doc.width-105] if len(headers)==2 else None)
                story += [Spacer(1, 2), make_table(headers, rows, widths), Spacer(1, 6)]
            elif kind == 'diagram':
                story += [Spacer(1, 5), ArchitectureDiagram(), Paragraph('Figure 1. Request and data flow. Movie information is fetched by the backend; poster files are loaded from the TMDB image CDN.', styles['SmallCustom']), Spacer(1, 4)]
    story.append(Paragraph('References', styles['H1Custom']))
    for label, url in references:
        text = f'{html.escape(label)} <link href="{html.escape(url, quote=True)}" color="#246B8E">Open source</link>'
        story.append(Paragraph(text, styles['SmallCustom']))
    doc.build(story)

build_pdf()
print(f'PDF: {PDF_PATH}')
print(f'Markdown: {MD_PATH}')
print(f'Approximate word count: {word_count}')
