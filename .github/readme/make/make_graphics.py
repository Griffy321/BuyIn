"""Makes every README graphic in .github/readme/.

    python .github/readme/make/make_graphics.py

The buttons, step numbers and divider are SVGs drawn here in the app's chip colours
(mobile/src/theme.js). The banner is a real 3D render: banner.html builds the app's pub,
The Red Lion, with three.js (scene.js) and this script screenshots it with headless Chrome
into banner.png. Needs Python 3 and Google Chrome, and `npm install` done in mobile/ (for three).
"""
import math, os, shutil, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.dirname(HERE)

# mobile/src/theme.js
WHITE, RED, GREEN, BLUE, BLACK = '#FFFFFF', '#D93636', '#15924F', '#2468DB', '#17191C'
BACKGROUND, BORDER, MUTED, INACTIVE = '#F4F6F9', '#DDE2E9', '#5F6773', '#A9B0BA'
CHIPS = [WHITE, RED, GREEN, BLUE, BLACK]
FONT = "'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif"


def shade(hex_colour, amount):
    """amount > 0 lightens towards white, < 0 darkens towards black."""
    r, g, b = (int(hex_colour[i:i + 2], 16) for i in (1, 3, 5))
    target = 255 if amount > 0 else 0
    a = abs(amount)
    r, g, b = (round(c + (target - c) * a) for c in (r, g, b))
    return f'#{r:02X}{g:02X}{b:02X}'


def poly(points, fill, extra=''):
    return f'<polygon points="{" ".join(f"{x:.1f},{y:.1f}" for x, y in points)}" fill="{fill}"{extra}/>'


def chip_top(cx, cy, size, colour, label=None, label_size=None):
    """A chip seen from above, like components/Chip.js, with a faceted (flat-shaded) face."""
    s = size / 100
    white = colour == WHITE
    mark = BORDER if white else WHITE
    parts = [f'<g transform="translate({cx - size / 2:.1f},{cy - size / 2:.1f}) scale({s:.4f})">']
    parts.append(f'<circle cx="50" cy="50" r="{48.5 if white else 50}" fill="{colour}"'
                 + (f' stroke="{BORDER}" stroke-width="3"' if white else '') + '/>')
    for i in range(6):
        parts.append(f'<rect x="42" y="1" width="16" height="15" fill="{mark}" transform="rotate({60 * i} 50 50)"/>')
    # Faceted inner face: six wedges, lit from the top left.
    parts.append(f'<circle cx="50" cy="50" r="31" fill="{colour}" stroke="{BORDER if white else WHITE}" stroke-width="3"/>')
    for i in range(6):
        a0, a1 = math.radians(60 * i - 90), math.radians(60 * (i + 1) - 90)
        light = math.cos(math.radians(60 * i + 30 - 315))  # facing the top-left light
        tone = shade(colour, 0.12 * light) if light > 0 else shade(colour, 0.14 * light)
        pts = [(50, 50), (50 + 29.5 * math.cos(a0), 50 + 29.5 * math.sin(a0)), (50 + 29.5 * math.cos(a1), 50 + 29.5 * math.sin(a1))]
        parts.append(poly(pts, tone))
    if label:
        parts.append(f'<text x="50" y="50" dy="0.36em" text-anchor="middle" font-family="{FONT}" font-weight="800" '
                     f'font-size="{label_size or 40}" fill="{BLACK if white else WHITE}">{label}</text>')
    parts.append('</g>')
    return ''.join(parts)


def side_chip(x, y, width, colour, seed=0, height=14):
    """One chip edge-on, like components/SideChip.js."""
    white = colour == WHITE
    mark = BORDER if white else WHITE
    turn = ((seed * 7) % 5 - 2) * 4
    r = height / 4
    out = [f'<rect x="{x:.1f}" y="{y:.1f}" width="{width}" height="{height}" rx="{r}" fill="{colour}" '
           f'stroke="{INACTIVE if white else "rgba(0,0,0,0.28)"}" stroke-width="1"/>']
    for p in (12, 45, 78):
        out.append(f'<rect x="{x + width * (p + turn) / 100:.1f}" y="{y:.1f}" width="{width * 0.1:.1f}" height="{height}" fill="{mark}"/>')
    out.append(f'<rect x="{x + 1:.1f}" y="{y + height - height / 6:.1f}" width="{width - 2}" height="{height / 6:.1f}" fill="rgba(0,0,0,0.22)"/>')
    return ''.join(out)


def stack(x, base_y, width, colours, height=14):
    return ''.join(side_chip(x + (((i * 7) % 5) - 2) * 0.5, base_y - (i + 1) * (height - 1), width, c, seed=i, height=height)
                   for i, c in enumerate(colours))


def svg(width, height, body, title):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" viewBox="0 0 {width} {height}" '
            f'role="img" aria-label="{title}"><title>{title}</title>{body}</svg>\n')


def write(name, content):
    with open(os.path.join(OUT, name), 'w', encoding='utf-8', newline='\n') as f:
        f.write(content)


# ---------- Buttons ----------
def button(name, title, line1, line2, colour, icon_colour, width=380):
    h = 84
    b = [f'<defs><clipPath id="b"><rect width="{width}" height="{h}" rx="42"/></clipPath></defs><g clip-path="url(#b)">']
    b.append(f'<rect width="{width}" height="{h}" fill="{colour}"/>')
    # Two big facets across the button, like a flat-shaded surface.
    b.append(poly([(0, 0), (width * 0.55, 0), (width * 0.35, h), (0, h)], shade(colour, 0.07)))
    b.append(poly([(width * 0.72, 0), (width, 0), (width, h), (width * 0.86, h)], shade(colour, -0.08)))
    b.append('</g>')
    b.append(chip_top(44, h / 2, 56, icon_colour))
    text_colour = BLACK if colour == WHITE else WHITE
    b.append(f'<text x="86" y="38" font-family="{FONT}" font-weight="800" font-size="25" fill="{text_colour}">{line1}</text>')
    b.append(f'<text x="86" y="63" font-family="{FONT}" font-weight="600" font-size="16" fill="{text_colour}" opacity="0.85">{line2}</text>')
    write(name, svg(width, h, ''.join(b), title))

button('download-android.svg', 'Download BuyIn for Android', 'Download for Android', 'Latest version · APK', RED, WHITE)
button('iphone-soon.svg', 'iPhone: coming soon', 'iPhone: coming soon', 'TestFlight, once it’s set up', BLACK, BLUE)


# ---------- Numbered step chips ----------
for n, colour in [(1, RED), (2, GREEN), (3, BLUE), (4, BLACK)]:
    write(f'step-{n}.svg', svg(64, 64, chip_top(32, 32, 64, colour, label=str(n), label_size=44), f'Step {n}'))


# ---------- Divider: our poker night's starting stacks, side by side in the middle ----------
# 20 white, 20 red, 12 green, 6 blue and 5 black: the chips we actually play with. The 20s are
# split into two stacks of 10 so the divider stays short between sections of text.
STARTING_STACKS = [(WHITE, 10), (WHITE, 10), (RED, 10), (RED, 10), (GREEN, 12), (BLUE, 6), (BLACK, 5)]
CHIP_WIDTH, CHIP_THICKNESS, STACK_GAP = 40, 8, 6
W2 = 1280
H2 = max(count for _, count in STARTING_STACKS) * (CHIP_THICKNESS - 1) + 8
group_width = len(STARTING_STACKS) * CHIP_WIDTH + (len(STARTING_STACKS) - 1) * STACK_GAP
left = (W2 - group_width) / 2
d = []
for index, (colour, count) in enumerate(STARTING_STACKS):
    # A little extra room between colours, so pairs of the same colour read as one pile.
    nudge = sum(STACK_GAP for before, after in zip(STARTING_STACKS[:index], STARTING_STACKS[1:index + 1]) if before[0] != after[0])
    d.append(stack(left + index * (CHIP_WIDTH + STACK_GAP) + nudge - 12, H2 - 3, CHIP_WIDTH, [colour] * count, height=CHIP_THICKNESS))
write('divider.svg', svg(W2, H2, ''.join(d), ''))


# ---------- Banner: screenshot banner.html in headless Chrome ----------
def find_chrome():
    candidates = [
        os.environ.get('CHROME', ''),
        r'C:\Program Files\Google\Chrome\Application\chrome.exe',
        r'C:\Program Files (x86)\Google\Chrome\Application\chrome.exe',
        '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
        shutil.which('google-chrome') or '',
        shutil.which('chromium') or '',
    ]
    return next((path for path in candidates if path and os.path.exists(path)), None)

chrome = find_chrome()
if not chrome:
    sys.exit('Chrome not found. Set CHROME to its path and run again.')
page = 'file:///' + os.path.join(HERE, 'banner.html').replace(os.sep, '/').lstrip('/')
subprocess.run([
    chrome, '--headless=new', '--allow-file-access-from-files',
    '--use-angle=swiftshader', '--enable-unsafe-swiftshader',   # renders the 3D without a GPU
    '--hide-scrollbars', '--force-device-scale-factor=2', '--window-size=1280,440',
    '--default-background-color=00000000',                      # transparent outside the rounded corners
    '--virtual-time-budget=15000',
    f'--screenshot={os.path.join(OUT, "banner.png")}', page,
], check=True, stderr=subprocess.DEVNULL)

print('Made the README graphics in', OUT)
