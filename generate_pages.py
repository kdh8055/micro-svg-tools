import os

PRESETS = [
    ("3mm-acrylic-box", "3mm Acrylic Box SVG Generator", 100, 80, 50, 3.0, 10, "Clear or colored 3mm cast acrylic enclosures and display boxes."),
    ("5mm-plywood-box", "5mm Plywood Storage Box SVG Generator", 200, 150, 100, 5.0, 15, "Heavy-duty 5mm birch plywood organizers and tool boxes."),
    ("3mm-mdf-gift-box", "3mm MDF Gift Box SVG Generator", 120, 120, 80, 3.0, 12, "Lightweight 3mm MDF gift boxes and favor packaging."),
    ("card-deck-box-svg", "Trading Card Deck Box SVG Generator", 75, 60, 100, 3.0, 8, "Custom laser-cut card deck box for TCG, board games, and sleeved cards."),
    ("dice-tray-box-svg", "Tabletop Dice Tray Box SVG Generator", 160, 160, 35, 3.0, 12, "Shallow finger-joint dice rolling tray for RPG and tabletop gaming."),
    ("watch-organizer-box", "Watch & Jewelry Organizer SVG Generator", 180, 100, 55, 3.0, 10, "Sleek laser-cut organizer box for watches, rings, and everyday carry."),
    ("100x100x100-cube-box", "100x100x100mm Cube Box SVG Generator", 100, 100, 100, 3.0, 10, "Standard 100mm cube finger-joint box blueprint ready for LightBurn & Glowforge."),
    ("150x100x60-electronics-case", "Electronics Enclosure Box SVG (150x100x60mm)", 150, 100, 60, 3.0, 10, "Project enclosure for Arduino, Raspberry Pi, and DIY electronics."),
]

os.makedirs("templates", exist_ok=True)

with open("index.html", "r", encoding="utf-8") as f:
    base_html = f.read()

urls = ["https://micro-svg-tools.kdh8055.workers.dev/"]

for slug, title, w, d, h, t, fw, desc in PRESETS:
    page = base_html
    page = page.replace(
        "<title>Free Laser Cut Box SVG Generator (Finger Joint)</title>",
        f"<title>{title} | Free Download</title>"
    )
    page = page.replace(
        'content="Instantly generate custom laser-cut finger joint box SVG blueprints. Adjust width, height, depth, material thickness, and kerf directly in your browser. Free download."',
        f'content="{desc} Download exact SVG blueprints directly in your browser."'
    )
    page = page.replace("<h1>Laser Cut Box SVG Generator</h1>", f"<h1>{title}</h1>")
    page = page.replace('id="w" type="number" value="120"', f'id="w" type="number" value="{w}"')
    page = page.replace('id="d" type="number" value="80"', f'id="d" type="number" value="{d}"')
    page = page.replace('id="h" type="number" value="60"', f'id="h" type="number" value="{h}"')
    page = page.replace('id="t" type="number" value="3"', f'id="t" type="number" value="{t}"')
    page = page.replace('id="fw" type="number" value="12"', f'id="fw" type="number" value="{fw}"')

    links_html = '<div style="margin-top:26px;font-size:13px;color:#9aa3b2;"><strong>More Presets:</strong> '
    links_html += " · ".join([f'<a href="/templates/{s}.html" style="color:#38bdf8;text-decoration:none;">{t.replace(" SVG Generator","")}</a>' for s, t, *_ in PRESETS])
    links_html += '</div>'
    page = page.replace("<!-- Future AdSense / Gumroad slot -->", links_html + "\n        <!-- Future AdSense / Gumroad slot -->")

    out_path = f"templates/{slug}.html"
    with open(out_path, "w", encoding="utf-8") as out:
        out.write(page)
    urls.append(f"https://micro-svg-tools.kdh8055.workers.dev/templates/{slug}.html")

sitemap = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
for u in urls:
    sitemap += f"  <url><loc>{u}</loc></url>\n"
sitemap += "</urlset>\n"

with open("sitemap.xml", "w", encoding="utf-8") as f:
    f.write(sitemap)

print(f"Generated {len(PRESETS)} SEO pages and sitemap.xml")
