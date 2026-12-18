import os

PRESETS = [
    # 두께·재질별 핵심 키워드
    ("2mm-plywood-box", "2mm Plywood Box SVG Generator", 100, 80, 50, 2.0, 10, "Thin 2mm plywood laser-cut boxes for lightweight crafts and packaging."),
    ("3mm-acrylic-box", "3mm Acrylic Box SVG Generator", 100, 80, 50, 3.0, 10, "Clear or colored 3mm cast acrylic enclosures and display boxes."),
    ("3mm-plywood-box", "3mm Plywood Box SVG Generator", 120, 90, 60, 3.0, 12, "Standard 3mm birch plywood finger-joint box blueprint for LightBurn and Glowforge."),
    ("3mm-mdf-gift-box", "3mm MDF Gift Box SVG Generator", 120, 120, 80, 3.0, 12, "Lightweight 3mm MDF gift boxes and favor packaging."),
    ("4mm-plywood-box", "4mm Plywood Storage Box SVG Generator", 160, 120, 80, 4.0, 14, "Sturdy 4mm plywood storage boxes for workshop and home organization."),
    ("5mm-acrylic-display-box", "5mm Acrylic Display Box SVG Generator", 150, 150, 120, 5.0, 15, "Thick 5mm acrylic display case blueprint for collectibles and models."),
    ("5mm-plywood-box", "5mm Plywood Storage Box SVG Generator", 200, 150, 100, 5.0, 15, "Heavy-duty 5mm birch plywood organizers and tool boxes."),
    ("6mm-mdf-heavy-box", "6mm MDF Heavy Duty Box SVG Generator", 220, 160, 110, 6.0, 16, "Reinforced 6mm MDF box blueprint for heavy tools and equipment."),
    ("3-17mm-baltic-birch-box", "1/8 inch (3.17mm) Baltic Birch Box SVG", 120, 80, 60, 3.17, 12, "Exact 1/8 inch (3.17mm) Baltic birch finger-joint box for US laser cutters."),
    ("6-35mm-quarter-inch-box", "1/4 inch (6.35mm) Plywood Box SVG", 200, 150, 100, 6.35, 18, "Exact 1/4 inch (6.35mm) plywood box blueprint ready for Glowforge and xTool."),

    # 표준 정사각형·직사각형 치수별
    ("50x50x50-mini-cube", "50x50x50mm Mini Cube Box SVG", 50, 50, 50, 3.0, 8, "Tiny 50mm cube box for rings, beads, and small parts."),
    ("80x80x80-cube-box", "80x80x80mm Cube Box SVG Generator", 80, 80, 80, 3.0, 10, "Compact 80mm finger-joint cube box blueprint."),
    ("100x100x50-flat-box", "100x100x50mm Flat Square Box SVG", 100, 100, 50, 3.0, 10, "Low-profile 100x100mm square box for desk accessories."),
    ("100x100x100-cube-box", "100x100x100mm Cube Box SVG Generator", 100, 100, 100, 3.0, 10, "Standard 100mm cube finger-joint box blueprint ready for LightBurn & Glowforge."),
    ("120x80x60-standard-box", "120x80x60mm Standard Box SVG", 120, 80, 60, 3.0, 12, "Versatile 120x80x60mm rectangular box template."),
    ("150x100x60-electronics-case", "Electronics Enclosure Box SVG (150x100x60mm)", 150, 100, 60, 3.0, 10, "Project enclosure for Arduino, Raspberry Pi, and DIY electronics."),
    ("150x150x100-medium-box", "150x150x100mm Medium Box SVG", 150, 150, 100, 3.0, 14, "Medium-sized laser cut storage box blueprint."),
    ("200x100x80-long-box", "200x100x80mm Long Organizer Box SVG", 200, 100, 80, 3.0, 14, "Elongated box template for pens, brushes, and cables."),
    ("200x200x100-large-box", "200x200x100mm Large Square Box SVG", 200, 200, 100, 4.0, 16, "Large square wooden box template for gifts and storage."),
    ("250x150x80-tray-box", "250x150x80mm Deep Tray Box SVG", 250, 150, 80, 4.0, 16, "Deep laser-cut tray box for workshop shelves."),

    # 게임·취미·미니어처·카드
    ("card-deck-box-svg", "Trading Card Deck Box SVG Generator", 75, 60, 100, 3.0, 8, "Custom laser-cut card deck box for TCG, board games, and sleeved cards."),
    ("mtg-commander-deck-box", "Commander Deck Box SVG (100 Cards)", 80, 75, 102, 3.0, 9, "Laser-cut deck box sized for 100 double-sleeved commander cards."),
    ("dice-tray-box-svg", "Tabletop Dice Tray Box SVG Generator", 160, 160, 35, 3.0, 12, "Shallow finger-joint dice rolling tray for RPG and tabletop gaming."),
    ("board-game-token-box", "Board Game Token Organizer Box SVG", 110, 70, 35, 3.0, 8, "Compact token storage box for board game inserts."),
    ("paint-bottle-box-svg", "Miniature Paint Storage Box SVG", 220, 120, 90, 3.0, 12, "Storage box sized for hobby model paint bottles."),
    ("watch-organizer-box", "Watch & Jewelry Organizer SVG Generator", 180, 100, 55, 3.0, 10, "Sleek laser-cut organizer box for watches, rings, and everyday carry."),
    ("scale-model-display-case", "Scale Model Display Case Box SVG", 260, 130, 110, 3.0, 14, "Clear acrylic display case blueprint for diecast cars and scale models."),

    # 데스크·문구·오피스·선물
    ("business-card-holder-box", "Business Card Holder Box SVG", 98, 62, 45, 3.0, 8, "Laser-cut desk box for standard business cards."),
    ("pen-pencil-holder-box", "Pen & Pencil Holder Box SVG", 85, 85, 115, 3.0, 10, "Vertical desk organizer cup with finger-joint sides."),
    ("sticky-note-holder-box", "Sticky Note Holder Box SVG (3x3 inch)", 85, 85, 45, 3.0, 8, "Custom holder box for standard 3x3 inch sticky notes."),
    ("usb-sd-card-organizer", "USB & SD Card Storage Box SVG", 110, 70, 30, 3.0, 8, "Small protective case for flash drives, SD cards, and adapters."),
    ("jewelry-keepsake-box", "Jewelry Keepsake Box SVG Generator", 140, 100, 60, 3.0, 10, "Elegant wooden keepsake box blueprint for rings and necklaces."),
    ("wedding-card-box-svg", "Wedding Card Gift Box SVG Generator", 250, 250, 250, 4.0, 18, "Large square wedding card reception box blueprint."),
    ("recipe-card-box-svg", "Recipe Card Box SVG (4x6 inch)", 162, 110, 115, 3.0, 12, "Kitchen recipe box sized for standard 4x6 inch index cards."),
    ("tea-bag-organizer-box", "Tea Bag Organizer Box SVG", 180, 95, 85, 3.0, 10, "Kitchen counter storage box for tea bags and coffee pods."),

    # 공방·전자·캠핑·기타
    ("raspberry-pi-case-svg", "Raspberry Pi Enclosure Box SVG", 95, 65, 35, 3.0, 8, "Compact laser-cut enclosure for Raspberry Pi projects."),
    ("arduino-uno-case-svg", "Arduino Uno Project Box SVG", 80, 60, 32, 3.0, 8, "Finger-joint case sized for Arduino Uno boards."),
    ("battery-storage-box", "AA/AAA Battery Storage Box SVG", 140, 90, 60, 3.0, 10, "Workshop organizer box for spare AA and AAA batteries."),
    ("screw-parts-bin-svg", "Screw & Hardware Parts Bin SVG", 130, 90, 55, 3.0, 10, "Stackable-style parts bin blueprint for screws, nuts, and bolts."),
    ("seed-packet-storage-box", "Seed Packet Organizer Box SVG", 180, 120, 110, 3.0, 12, "Garden seed packet box blueprint for easy seasonal sorting."),
    ("coffee-dripper-stand-box", "Coffee Gear Storage Box SVG", 160, 140, 100, 4.0, 12, "Minimal organizer box for coffee filters, drippers, and tools."),
    ("camping-utensil-box-svg", "Camping Utensil Storage Box SVG", 260, 110, 75, 4.0, 14, "Durable plywood box blueprint for camp kitchen utensils."),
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
        'content="Instantly generate custom laser-cut finger joint box SVG blueprints with optional lid. Adjust width, height, depth, and material thickness directly in your browser. Free download."',
        f'content="{desc} Download exact SVG blueprints directly in your browser."'
    )
    page = page.replace("<h1>Laser Cut Box SVG Generator</h1>", f"<h1>{title}</h1>")
    page = page.replace('id="w" type="number" value="120"', f'id="w" type="number" value="{w}"')
    page = page.replace('id="d" type="number" value="80"', f'id="d" type="number" value="{d}"')
    page = page.replace('id="h" type="number" value="60"', f'id="h" type="number" value="{h}"')
    page = page.replace('id="t" type="number" value="3"', f'id="t" type="number" value="{t}"')
    page = page.replace('id="fw" type="number" value="12"', f'id="fw" type="number" value="{fw}"')

    links_html = '<div style="margin-top:26px;font-size:12px;line-height:1.8;color:#9aa3b2;"><strong>More Free Box Presets:</strong> '
    links_html += " · ".join([f'<a href="/templates/{s}.html" style="color:#38bdf8;text-decoration:none;">{tt.replace(" SVG Generator","").replace(" SVG","")}</a>' for s, tt, *_ in PRESETS])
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
