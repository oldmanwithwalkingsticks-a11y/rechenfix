"""
W17A.1.F — Social-Image-Builder
1080×1080 PNG pro Slug aus lib/social/queue.json.

Portierung von scripts/build_phase0_posts.py:
  - 10 hartcodierte POSTS → Iteration über queue.json (160 Slugs)
  - Linux-Font-Pfade → Cross-Platform-Resolution (ENV/Windows/Linux)
  - /home/claude/-Output → public/social-posts/<slug>.png
  - Layout-Helper (render_emoji, render_bolt_mini, render_post)
    aus Phase 0 übernommen; seit Welle 192 zeichnet render_emoji
    das Emoji mit Rand, damit oben nichts mehr abgeschnitten wird.

Datenquellen:
  - lib/social/queue.json                (Slug-Reihenfolge)
  - lib/social/kategorie-farben.json     (bg + accent pro Kategorie)
  - lib/social/_rechner-snapshot.json    (titel, icon pro Slug — TS-Dump)
  - lib/social/captions.json             (socialHeadline + socialEyebrow
                                          pro Slug, KI-generiert)

Pflicht-Voraussetzungen:
  1. npx tsx scripts/verify-kategorie-slugs.ts        (exit 0)
  2. npx tsx scripts/dump-rechner-data.ts             (Snapshot)
  3. npx tsx scripts/social-caption-builder.ts        (Captions + Headlines)

Aufruf:
  python scripts/social-image-builder.py
  python scripts/social-image-builder.py --slug bmi-rechner   (nur ein Slug)
  python scripts/social-image-builder.py --skip-existing      (nur fehlende)
  python scripts/social-image-builder.py --from-config --stale   (nur veraltete, Welle 172)
  python scripts/social-image-builder.py --from-config --check   (nur melden, Exit 1 bei veralteten)
  (jeweils mit --vertical für die TikTok-Hochformate)

Manifest (Welle 172): lib/social/kacheln-manifest.json hält je Bild die
Eingaben (Emoji, Eyebrow, Titelzeilen, Headline, Farben, Layout-Kennung)
und den SHA-256 der Datei. Jeder Renderlauf trägt dort ein, was er
geschrieben hat. --stale und --check vergleichen Manifest, Datei und die
aktuellen Eingaben aus captions.json und dem Snapshot.

Rechner ohne Social-Posts (Welle 231) stehen in OHNE_SOCIAL_POSTS in
lib/social/config.ts. Sie werden in jedem Modus übersprungen und in der
Ausgabe genannt.

ENV-Overrides für Font-Pfade (Linux/Windows-Unterschiede):
  SOCIAL_FONT_BOLD   = absoluter Pfad zur Bold-TTF
  SOCIAL_FONT_REG    = absoluter Pfad zur Regular-TTF
  SOCIAL_FONT_EMOJI  = absoluter Pfad zur Color-Emoji-TTF
  SOCIAL_FONT_EMOJI_FALLBACK = Ersatz-Font für Emojis, die dem Emoji-Font fehlen
                     (Default: .fonts/NotoColorEmoji.ttf im Repo, gitignored;
                     unter Linux /usr/share/fonts/truetype/noto/NotoColorEmoji.ttf)
  SOCIAL_BOLT_PNG    = absoluter Pfad zur Bolt-PNG (Default: public/bolt-footer.png)

Dependencies:  pip install Pillow
(cairosvg/libcairo NICHT mehr nötig — der Bolt wird Pillow-only nachgezeichnet.)
"""

import argparse
import sys as _sys

# Windows-Konsolen laufen per Default unter cp1252 und brechen beim Ausgeben
# der Statuszeichen mit UnicodeEncodeError ab. Der Abbruch wird als "Failed"
# protokolliert, obwohl das Bild erfolgreich erzeugt wurde — die Erfolgsmeldung
# des Skripts wäre damit unbrauchbar. Deshalb die Ausgabe fest auf UTF-8 stellen.
try:
    _sys.stdout.reconfigure(encoding="utf-8")
    _sys.stderr.reconfigure(encoding="utf-8")
except AttributeError:
    pass
import hashlib
import json
import os
import sys
from pathlib import Path

try:
    from PIL import Image, ImageDraw, ImageFont
except ImportError:
    sys.exit("FEHLER: Pillow nicht installiert. Run: pip install Pillow")


# ============================================================
# Brand constants (unverändert aus Phase 0)
# ============================================================
SLATE_900 = (15, 23, 42)
WHITE = (255, 255, 255)
CANVAS = 1080

# W18.3a — Hochformat (TikTok 9:16). Eigene Konstanten, CANVAS bleibt Quadrat.
CANVAS_V_W = 1080
CANVAS_V_H = 1920

# TikTok-Vertical-Farbschema (W18.3a-2) — fest, kategorie-unabhängig.
# Maximaler Feed-Kontrast: dunkler Grund + Neongelb-Akzent + weißer Text.
TIKTOK_BG     = (13, 13, 15)    # #0D0D0F  fast-schwarz
TIKTOK_ACCENT = (223, 255, 0)   # #DFFF00  neongelb
TIKTOK_TEXT   = (255, 255, 255) # weiß


# ============================================================
# Cross-Platform-Font-Resolution
# ============================================================
def _resolve_font(env_var: str, candidates: list[str]) -> str:
    """Suche zuerst ENV, dann Kandidaten-Pfade. Wirft RuntimeError wenn keiner."""
    env = os.environ.get(env_var)
    if env and Path(env).is_file():
        return env
    for cand in candidates:
        if Path(cand).is_file():
            return cand
    raise RuntimeError(
        f"Kein Font gefunden für {env_var}. Setze ENV oder lege eine "
        f"der Dateien an: {candidates}"
    )


def get_fonts():
    bold = _resolve_font(
        "SOCIAL_FONT_BOLD",
        [
            # Linux
            "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
            "/usr/share/fonts/TTF/LiberationSans-Bold.ttf",
            # Windows
            "C:/Windows/Fonts/arialbd.ttf",
            "C:\\Windows\\Fonts\\arialbd.ttf",
            # macOS
            "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
        ],
    )
    reg = _resolve_font(
        "SOCIAL_FONT_REG",
        [
            "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
            "/usr/share/fonts/TTF/LiberationSans-Regular.ttf",
            "C:/Windows/Fonts/arial.ttf",
            "C:\\Windows\\Fonts\\arial.ttf",
            "/System/Library/Fonts/Supplemental/Arial.ttf",
        ],
    )
    emoji = _resolve_font(
        "SOCIAL_FONT_EMOJI",
        [
            # Linux (Phase-0-Original)
            "/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf",
            # Windows
            "C:/Windows/Fonts/seguiemj.ttf",
            "C:\\Windows\\Fonts\\seguiemj.ttf",
            # macOS
            "/System/Library/Fonts/Apple Color Emoji.ttc",
        ],
    )
    return bold, reg, emoji


# ============================================================
# Bolt-PNG (Pillow-only, kein cairosvg/libcairo nötig)
# ============================================================
# Polygon-Daten 1:1 aus public/bolt.svg (viewBox 0 0 48 48):
#   <polygon points="28,6 14,26 22,26 18,42 34,20 26,20 30,6"
#            fill="url(#bolt)" stroke="#1e40af" stroke-width="1.5" />
#   gradient: #FBBF24 (251,191,36) → #F59E0B (245,158,11)
# Wir approximieren den Gradient mit der Mittel-Farbe — bei der
# Display-Größe 54×54 Footer ist der Gradient ohnehin nicht sichtbar.
BOLT_POLYGON_48 = [
    (28, 6), (14, 26), (22, 26), (18, 42),
    (34, 20), (26, 20), (30, 6),
]
BOLT_FILL = (248, 174, 24)       # Mittel zwischen #FBBF24 und #F59E0B
BOLT_STROKE = (30, 64, 175)      # #1e40af
BOLT_VIEWBOX = 48
BOLT_CACHE_SIZE = 256            # Master-Größe, wird beim Render downsized


def _generate_bolt_png(target_path: Path, size: int = BOLT_CACHE_SIZE) -> None:
    """Zeichnet den Bolt mit Pillow direkt nach (kein SVG-Parsing).

    Polygon-Koords aus public/bolt.svg viewBox 0 0 48 48 werden auf
    size×size skaliert. Solid-Fill (Gradient-Mittel) + Stroke #1e40af
    proportional skaliert. Output PNG mit Alpha-Kanal, transparenter
    Hintergrund.
    """
    scale = size / BOLT_VIEWBOX
    pts = [
        (int(round(x * scale)), int(round(y * scale)))
        for x, y in BOLT_POLYGON_48
    ]
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    stroke_w = max(2, int(round(1.5 * scale)))
    draw.polygon(pts, fill=BOLT_FILL, outline=BOLT_STROKE, width=stroke_w)
    target_path.parent.mkdir(parents=True, exist_ok=True)
    img.save(target_path, "PNG", optimize=True)


def get_bolt_png() -> Path:
    """Liefert Pfad zu bolt-footer.png. Erzeugt es einmalig wenn fehlt."""
    env = os.environ.get("SOCIAL_BOLT_PNG")
    if env and Path(env).is_file():
        return Path(env)
    default = (
        Path(__file__).resolve().parent.parent / "public" / "bolt-footer.png"
    )
    if not default.is_file():
        print(f"  ℹ {default.name} fehlt — erzeuge aus Bolt-Polygon …")
        _generate_bolt_png(default)
    return default


# ============================================================
# Layout-Helper (unverändert aus Phase 0)
# ============================================================
def measure(draw, text, font):
    bbox = draw.textbbox((0, 0), text, font=font)
    return bbox[2] - bbox[0], bbox[3] - bbox[1]


def _emoji_font(emoji_font_path):
    # Noto Color Emoji rendert nur in 109px; bei Windows seguiemj
    # können andere Größen verwendet werden. 109 als sicherer Default.
    try:
        return ImageFont.truetype(emoji_font_path, 109)
    except Exception:
        # Fallback für Windows (seguiemj erwartet andere Größen)
        return ImageFont.truetype(emoji_font_path, 96)


def _emoji_kachel(emoji_char, font):
    # Welle 192: Zeichenfläche mit Rand. Vorher 140 × 140 px, gezeichnet ab Ecke 0,0.
    # Pillow setzt die Oberlinie des Fonts auf y = 0. Was darüber oder links davon
    # liegt, bekommt negative Koordinaten und fiel weg. Segoe UI Emoji zeichnet viele
    # Emojis über die Oberlinie (📉, 🧊, 🍺, ❤️ waren oben flach abgeschnitten).
    # Jetzt eine Schriftgröße Rand auf allen Seiten.
    rand = font.size
    seite = 3 * font.size
    tile = Image.new("RGBA", (seite, seite), (0, 0, 0, 0))
    td = ImageDraw.Draw(tile)
    try:
        td.text((rand, rand), emoji_char, font=font, embedded_color=True)
    except Exception:
        # Manche Fonts unterstützen kein embedded_color
        td.text((rand, rand), emoji_char, font=font)
    return tile


def _beruehrt_rand(tile) -> bool:
    """True, wenn das Zeichen bis an den Rand der Zeichenfläche reicht (also abgeschnitten sein kann)."""
    bbox = tile.getbbox()
    return bool(bbox) and (bbox[0] == 0 or bbox[1] == 0 or bbox[2] == tile.width or bbox[3] == tile.height)


# Ein Zeichen, das in keinem Font vorkommt (Private Use, Ebene 16). Sieht ein
# Emoji genauso aus wie dieses Zeichen, hat der Font es nicht: Pillow zeichnet
# dann das Ersatz-Kästchen („Tofu“).
_KEIN_ZEICHEN = "\U0010FFFD"


def _fehlt_im_font(emoji_char, font) -> bool:
    return _emoji_kachel(emoji_char, font).tobytes() == _emoji_kachel(_KEIN_ZEICHEN, font).tobytes()


def _emoji_ersatz_font() -> str | None:
    env = os.environ.get("SOCIAL_FONT_EMOJI_FALLBACK")
    kandidaten = ([env] if env else []) + [
        str(Path(__file__).resolve().parent.parent / ".fonts" / "NotoColorEmoji.ttf"),
        "/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf",
    ]
    for k in kandidaten:
        if Path(k).is_file():
            return k
    return None


def render_emoji(emoji_char, target_size, emoji_font_path):
    """Render a color emoji at the given pixel size."""
    # Welle 172: Segoe UI Emoji unter Windows 10 kennt z. B. 🫁, 🛞 und 🪵 nicht und
    # zeichnete ein leeres Kästchen. Deshalb der Reihe nach: Emoji-Font, Ersatz-Font
    # (Noto Color Emoji), für einfache Zeichen wie „%“ der fette Textfont. Kennt
    # keiner das Zeichen, bricht der Slug ab statt ein Kästchen zu zeichnen.
    kandidaten = [emoji_font_path]
    ersatz = _emoji_ersatz_font()
    for k in (ersatz, get_fonts()[0]):
        if k and k not in kandidaten:
            kandidaten.append(k)
    tile = None
    for pfad in kandidaten:
        font = _emoji_font(pfad)
        if not _fehlt_im_font(emoji_char, font):
            tile = _emoji_kachel(emoji_char, font)
            break
    if tile is None:
        raise RuntimeError(
            f"Zeichen {emoji_char!r} fehlt in "
            + ", ".join(Path(k).name for k in kandidaten)
            + (" — Ersatz-Font .fonts/NotoColorEmoji.ttf fehlt" if not ersatz else "")
        )
    if _beruehrt_rand(tile):
        raise RuntimeError(f"Zeichen {emoji_char!r} reicht bis an den Rand der Zeichenfläche")
    bbox = tile.getbbox()
    if bbox:
        tile = tile.crop(bbox)
    w, h = tile.size
    if max(w, h) == 0:
        return tile
    scale = target_size / max(w, h)
    new_w = int(w * scale)
    new_h = int(h * scale)
    return tile.resize((new_w, new_h), Image.LANCZOS)


def _ist_textzeichen(zeichen) -> bool:
    """True für ein reines Textzeichen wie „%“ (alle Zeichen unter U+2000), also kein Emoji."""
    return all(ord(c) < 0x2000 for c in zeichen)


def render_textzeichen(zeichen, target_size, font_bold_path, farbe):
    """Zeichnet ein Textzeichen wie „%“ im fetten Textfont in der Farbe farbe (Welle 193).

    Segoe UI Emoji zeichnet „%“ weiß mit hellgrauer Kontur; auf dem hellen Grund der
    Kachel war es kaum zu sehen. Gezeichnet wird groß mit Rand, dann wie beim Emoji
    zugeschnitten und an der längeren Seite auf target_size verkleinert.
    """
    font = ImageFont.truetype(font_bold_path, 400)
    rand = font.size
    seite = 3 * font.size
    tile = Image.new("RGBA", (seite, seite), (0, 0, 0, 0))
    ImageDraw.Draw(tile).text((rand, rand), zeichen, font=font, fill=tuple(farbe) + (255,))
    if not tile.getbbox():
        raise RuntimeError(f"Zeichen {zeichen!r} ergibt im Textfont kein Bild")
    if _beruehrt_rand(tile):
        raise RuntimeError(f"Zeichen {zeichen!r} reicht bis an den Rand der Zeichenfläche")
    tile = tile.crop(tile.getbbox())
    w, h = tile.size
    scale = target_size / max(w, h)
    return tile.resize((int(w * scale), int(h * scale)), Image.LANCZOS)


def render_bolt_mini(size, bolt_png_path):
    """Lädt das transparente Bolt-PNG und skaliert auf Footer-Größe.

    Ersetzt die ehemalige cairosvg-Variante (libcairo-Dependency
    war auf Windows nicht trivial installierbar — OSError: no library
    called 'cairo-2'). Pillow-LANCZOS gibt sauberes Downsizing.
    """
    img = Image.open(bolt_png_path).convert("RGBA")
    return img.resize((size, size), Image.LANCZOS)


# ============================================================
# W17A.2: Content kommt aus captions.json (KI-generiert)
# ============================================================
# Vorher (W17A.1) wurden Eyebrow + Highlight aus rechner.beispiel
# geparst — Trefferquote ~50 %. Seit W17A.2 liefert der Caption-
# Builder pro Slug eine socialHeadline + socialEyebrow mit, der
# Image-Builder liest sie direkt. Default-Eyebrow bei fehlendem
# Eintrag (Pipeline robust gegen Teil-Befüllungen).
DEFAULT_EYEBROW = "Rechenfix.de"


def wrap_title(titel: str, max_chars_per_line: int = 22) -> list[str]:
    """Bricht den Titel maximal auf 2 Zeilen um (Wortgrenze)."""
    if len(titel) <= max_chars_per_line:
        return [titel]
    words = titel.split()
    line1, line2 = [], []
    for w in words:
        cur1 = " ".join(line1 + [w])
        if len(cur1) <= max_chars_per_line:
            line1.append(w)
        else:
            line2.append(w)
    result = [" ".join(line1)]
    if line2:
        result.append(" ".join(line2))
    return result


# ============================================================
# Spec-Builder pro Slug
# ============================================================
def build_spec(
    slug: str,
    snapshot: dict,
    farben: dict,
    captions: dict,
) -> dict | None:
    """Returnt spec oder None bei harten Daten-Fehlern.

    eyebrow + highlight kommen aus captions[slug] (W17A.2).
    Wenn der Slug noch keinen Captions-Eintrag hat (Pipeline mit
    Teil-Befüllung), greifen sanfte Defaults: eyebrow="Rechenfix.de",
    highlight leer (Highlight-Block wird einfach weggelassen).
    """
    r = snapshot.get(slug)
    if not r:
        print(f"  ✗ {slug:35} kein Snapshot-Eintrag", file=sys.stderr)
        return None
    kat = r["kategorieSlug"]
    farben_eintrag = farben.get(kat)
    if not farben_eintrag:
        print(
            f"  ✗ {slug:35} kategorieSlug '{kat}' nicht in kategorie-farben.json",
            file=sys.stderr,
        )
        return None
    caption = captions.get(slug) or {}
    eyebrow = (caption.get("socialEyebrow") or "").strip() or DEFAULT_EYEBROW
    highlight = (caption.get("socialHeadline") or "").strip()
    return {
        "slug": slug,
        "emoji": r.get("icon") or "📊",
        "bg": tuple(farben_eintrag["bg"]),
        "accent": tuple(farben_eintrag["accent"]),
        "eyebrow": eyebrow,
        "lines": wrap_title(r["titel"]),
        "highlight": highlight,
    }


# ============================================================
# Post-Renderer (Pixel-perfekte Phase-0-Optik, leicht erweitert)
# ============================================================
def render_post(spec, fonts, bolt_png_path):
    font_bold_path, _font_reg_path, font_emoji_path = fonts

    img = Image.new("RGBA", (CANVAS, CANVAS), spec["bg"] + (255,))
    draw = ImageDraw.Draw(img)

    accent = spec["accent"]
    dark = SLATE_900

    # ---- Emoji top ----
    emoji_target_h = 200
    # Welle 193: Ein reines Textzeichen wie „%“ zeichnet der fette Textfont in der
    # Akzentfarbe; als Emoji war es weiß auf hellem Grund kaum zu sehen.
    if _ist_textzeichen(spec["emoji"]):
        emoji_tile = render_textzeichen(spec["emoji"], emoji_target_h, font_bold_path, accent)
    else:
        emoji_tile = render_emoji(spec["emoji"], emoji_target_h, font_emoji_path)
    ew, eh = emoji_tile.size
    emoji_x = (CANVAS - ew) // 2
    emoji_y = 110
    img.alpha_composite(emoji_tile, dest=(emoji_x, emoji_y))

    cursor_y = emoji_y + eh + 40

    # ---- Eyebrow ----
    font_eyebrow = ImageFont.truetype(font_bold_path, 42)
    eyebrow = spec["eyebrow"].upper()
    spaced = "  ".join(list(eyebrow))
    sw, sh = measure(draw, spaced, font_eyebrow)
    draw.text(((CANVAS - sw) // 2, cursor_y), spaced, font=font_eyebrow, fill=accent + (255,))
    cursor_y += sh + 60

    # ---- Normal lines (Titel, ggf. 2 Zeilen) ----
    font_line = ImageFont.truetype(font_bold_path, 72)
    for line in spec["lines"]:
        lw, lh = measure(draw, line, font_line)
        # falls Titel-Zeile zu lang → kleiner
        if lw > CANVAS - 80:
            for size in [64, 56, 48]:
                font_line_shrink = ImageFont.truetype(font_bold_path, size)
                lw, lh = measure(draw, line, font_line_shrink)
                if lw <= CANVAS - 80:
                    draw.text(((CANVAS - lw) // 2, cursor_y), line, font=font_line_shrink, fill=dark + (255,))
                    cursor_y += lh + 14
                    break
            continue
        draw.text(((CANVAS - lw) // 2, cursor_y), line, font=font_line, fill=dark + (255,))
        cursor_y += lh + 14

    # ---- Highlight ----
    if spec["highlight"]:
        cursor_y += 50
        font_highlight = ImageFont.truetype(font_bold_path, 110)
        hw, hh = measure(draw, spec["highlight"], font_highlight)
        if hw > CANVAS - 100:
            for try_size in [100, 92, 84, 78, 72, 66, 60]:
                font_highlight = ImageFont.truetype(font_bold_path, try_size)
                hw, hh = measure(draw, spec["highlight"], font_highlight)
                if hw <= CANVAS - 100:
                    break
        draw.text(
            ((CANVAS - hw) // 2, cursor_y),
            spec["highlight"],
            font=font_highlight,
            fill=accent + (255,),
        )

    # ---- Footer ----
    footer_y = CANVAS - 90
    font_url = ImageFont.truetype(font_bold_path, 42)
    bolt = render_bolt_mini(54, bolt_png_path)
    bw = bolt.size[0]
    gap = 14
    url = "rechenfix.de"
    uw, _uh = measure(draw, url, font_url)
    group_w = bw + gap + uw
    group_x = (CANVAS - group_w) // 2

    img.alpha_composite(bolt, dest=(group_x, footer_y - 8))
    draw.text(
        (group_x + bw + gap, footer_y),
        url,
        font=font_url,
        fill=dark + (255,),
    )

    return img


# ============================================================
# W18.3a — Vertical-Renderer (1080×1920, TikTok 9:16)
# ============================================================
def render_post_vertical(spec, fonts, bolt_png_path):
    """Rendert einen Slug als 1080×1920-Hochformat für TikTok.

    Drei vertikale Zonen (Vollbild-Logik: der Hook oben muss in den
    ersten Sekunden greifen):
      Zone 1 (oben)   — Eyebrow + großer Highlight-Hook
      Zone 2 (Mitte)  — Emoji-Motiv + Titel
      Zone 3 (unten)  — CTA "Jetzt berechnen →" + Marken-Footer

    Nutzt ausschließlich das vorhandene spec-Dict (build_spec bleibt
    unangetastet) sowie die geteilten Helfer measure/render_emoji/
    render_bolt_mini.
    """
    font_bold_path, _font_reg_path, font_emoji_path = fonts

    # W18.3a-2 — festes TikTok-Schema statt Kategorie-Pastell (spec["bg"]/
    # spec["accent"]). render_post (square, IG/FB) bleibt davon unberührt.
    img = Image.new("RGBA", (CANVAS_V_W, CANVAS_V_H), TIKTOK_BG + (255,))
    draw = ImageDraw.Draw(img)

    accent = TIKTOK_ACCENT
    text_color = TIKTOK_TEXT

    def center_x(w):
        return (CANVAS_V_W - w) // 2

    has_highlight = bool(spec["highlight"])

    # ---------- Zone 1 — HOOK (oben) ----------
    # Eyebrow gesperrt, accent, Bold 46 (shrinkt falls zu breit)
    font_eyebrow = ImageFont.truetype(font_bold_path, 46)
    eyebrow = spec["eyebrow"].upper()
    spaced = "  ".join(list(eyebrow))
    ebw, ebh = measure(draw, spaced, font_eyebrow)
    if ebw > CANVAS_V_W - 100:
        for size in [40, 36, 32, 28]:
            font_eyebrow = ImageFont.truetype(font_bold_path, size)
            ebw, ebh = measure(draw, spaced, font_eyebrow)
            if ebw <= CANVAS_V_W - 100:
                break
    eyebrow_y = 180
    draw.text((center_x(ebw), eyebrow_y), spaced, font=font_eyebrow, fill=accent + (255,))

    # Highlight = größter Text im Bild (der eigentliche Hook).
    # Auto-Shrink absteigend, bis Breite ≤ CANVAS_V_W − 120.
    if has_highlight:
        hl_y = eyebrow_y + ebh + 80
        font_hl = ImageFont.truetype(font_bold_path, 130)
        hw, hh = measure(draw, spec["highlight"], font_hl)
        for try_size in [130, 120, 110, 100, 92, 84, 76]:
            font_hl = ImageFont.truetype(font_bold_path, try_size)
            hw, hh = measure(draw, spec["highlight"], font_hl)
            if hw <= CANVAS_V_W - 120:
                break
        draw.text((center_x(hw), hl_y), spec["highlight"], font=font_hl, fill=accent + (255,))

    # ---------- Zone 2 — MOTIV (Mitte) ----------
    # Ohne Highlight rückt das Motiv nach oben, damit der Titel selbst
    # zum Hook wird und keine leere Fläche im oberen Drittel bleibt.
    emoji_target_h = 280
    emoji_tile = render_emoji(spec["emoji"], emoji_target_h, font_emoji_path)
    etw, eth = emoji_tile.size
    emoji_y = 780 if has_highlight else 520
    img.alpha_composite(emoji_tile, dest=(center_x(etw), emoji_y))

    title_y = emoji_y + eth + 60
    font_line = ImageFont.truetype(font_bold_path, 72)
    for line in spec["lines"]:
        lw, lh = measure(draw, line, font_line)
        if lw > CANVAS_V_W - 100:
            f_line = font_line
            for size in [64, 58, 52, 46]:
                f_line = ImageFont.truetype(font_bold_path, size)
                lw, lh = measure(draw, line, f_line)
                if lw <= CANVAS_V_W - 100:
                    break
            draw.text((center_x(lw), title_y), line, font=f_line, fill=text_color + (255,))
            title_y += lh + 18
            continue
        draw.text((center_x(lw), title_y), line, font=font_line, fill=text_color + (255,))
        title_y += lh + 18

    # ---------- Zone 3 — CTA / FOOTER (unten) ----------
    cta_text = "Jetzt berechnen →"
    font_cta = ImageFont.truetype(font_bold_path, 52)
    cw, _ch = measure(draw, cta_text, font_cta)
    cta_y = 1600
    draw.text((center_x(cw), cta_y), cta_text, font=font_cta, fill=accent + (255,))

    footer_y = 1720
    font_url = ImageFont.truetype(font_bold_path, 42)
    bolt = render_bolt_mini(54, bolt_png_path)
    bw = bolt.size[0]
    gap = 14
    url = "rechenfix.de"
    uw, _uh = measure(draw, url, font_url)
    group_w = bw + gap + uw
    group_x = (CANVAS_V_W - group_w) // 2
    img.alpha_composite(bolt, dest=(group_x, footer_y - 8))
    draw.text((group_x + bw + gap, footer_y), url, font=font_url, fill=text_color + (255,))

    return img


# ============================================================
# Manifest (Welle 172): aus welchen Eingaben ist welches Bild entstanden?
# ============================================================
# Ändert sich das Layout eines Renderers, die passende Kennung hochzählen.
# Dann gelten alle Bilder dieses Formats als veraltet und --stale erzeugt sie neu.
# Welle 192: -2, weil das Emoji jetzt mit Rand gezeichnet wird (vorher oben abgeschnitten).
# Welle 193: quadrat-3, weil ein Textzeichen wie „%“ jetzt in der Akzentfarbe gezeichnet wird.
LAYOUT_QUADRAT = "quadrat-3"
LAYOUT_HOCHFORMAT = "hochformat-2"
MANIFEST_REL = Path("lib") / "social" / "kacheln-manifest.json"
MANIFEST_HINWEIS = (
    "Erzeugt von scripts/social-image-builder.py und scripts/build-tiktok-videos.mjs. "
    "Nicht von Hand ändern."
)


def bild_eingaben(spec: dict, vertical: bool) -> dict:
    """Alles, was ins Bild einfließt, außer den Fonts des Rechners."""
    eingaben = {
        "layout": LAYOUT_HOCHFORMAT if vertical else LAYOUT_QUADRAT,
        "emoji": spec["emoji"],
        "eyebrow": spec["eyebrow"],
        "zeilen": list(spec["lines"]),
        "headline": spec["highlight"],
    }
    if not vertical:
        # Das Hochformat hat feste TikTok-Farben, das Quadrat die Kategoriefarben.
        eingaben["hintergrund"] = list(spec["bg"])
        eingaben["akzent"] = list(spec["accent"])
    return eingaben


def datei_sha256(pfad: Path) -> str:
    return hashlib.sha256(pfad.read_bytes()).hexdigest()


def manifest_laden(project_root: Path) -> dict:
    pfad = project_root / MANIFEST_REL
    manifest = {}
    if pfad.is_file():
        with open(pfad, encoding="utf-8") as f:
            manifest = json.load(f)
    manifest["hinweis"] = MANIFEST_HINWEIS
    manifest.setdefault("version", 1)
    for bereich in ("quadrat", "hochformat", "videos"):
        manifest.setdefault(bereich, {})
    return manifest


def manifest_schreiben(project_root: Path, manifest: dict) -> None:
    # Gleiches Format wie in build-tiktok-videos.mjs: sortierte Schlüssel,
    # zwei Leerzeichen Einzug, UTF-8, LF, Zeilenumbruch am Ende.
    text = json.dumps(manifest, ensure_ascii=False, indent=2, sort_keys=True) + "\n"
    with open(project_root / MANIFEST_REL, "w", encoding="utf-8", newline="\n") as f:
        f.write(text)


def veraltet_grund(eintrag: dict | None, eingaben: dict, out_path: Path) -> str | None:
    """None, wenn das Bild zu den aktuellen Eingaben passt, sonst der Grund."""
    if not out_path.is_file():
        return "Bild fehlt"
    if not eintrag:
        return "nicht im Manifest"
    if eintrag.get("sha256") != datei_sha256(out_path):
        return "Bilddatei passt nicht zum Manifest"
    alt = eintrag.get("eingaben") or {}
    geaendert = [k for k in sorted(set(alt) | set(eingaben)) if alt.get(k) != eingaben.get(k)]
    if geaendert:
        return "geändert: " + ", ".join(geaendert)
    return None


# ============================================================
# Drift-Check (vor Build)
# ============================================================
def verify_repo_state(targets: list, farben: dict, snapshot: dict) -> bool:
    """Sanity-Check: Target-Slugs alle in snapshot + Farben-Map komplett."""
    ok = True

    missing_snapshot = [s for s in targets if s not in snapshot]
    if missing_snapshot:
        print(
            f"✗ {len(missing_snapshot)} Slugs nicht im snapshot:",
            ", ".join(missing_snapshot[:5]),
            "…" if len(missing_snapshot) > 5 else "",
            file=sys.stderr,
        )
        ok = False

    used_kats = {snapshot[s]["kategorieSlug"] for s in targets if s in snapshot}
    missing_farben = [k for k in used_kats if k not in farben]
    if missing_farben:
        print(
            f"✗ kategorieSlug ohne Farb-Eintrag: {missing_farben}",
            file=sys.stderr,
        )
        ok = False

    return ok


# ============================================================
# Main
# ============================================================
def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--slug", help="Nur einen Slug rendern")
    parser.add_argument(
        "--skip-existing",
        action="store_true",
        help="Skip falls PNG bereits in public/social-posts/ existiert",
    )
    parser.add_argument(
        "--limit",
        type=int,
        help="Nur die ersten N Slugs der Queue (für Quick-Tests)",
    )
    parser.add_argument(
        "--vertical",
        action="store_true",
        help="1080×1920-Hochformat (TikTok 9:16) → public/social-videos-src/. "
        "Ohne dieses Flag: 1080×1080-Default → public/social-posts/.",
    )
    parser.add_argument(
        "--from-config",
        action="store_true",
        help="Slug-Liste aus rechner-config (alle 205) statt queue.json — "
        "für neue Rechner, die noch nicht in der Queue sind.",
    )
    parser.add_argument(
        "--stale",
        action="store_true",
        help="Nur Bilder erzeugen, die fehlen oder nicht mehr zu ihren Eingaben "
        "passen (Manifest lib/social/kacheln-manifest.json).",
    )
    parser.add_argument(
        "--check",
        action="store_true",
        help="Nichts erzeugen, nur veraltete Bilder melden. Exit 1, wenn eines veraltet ist.",
    )
    args = parser.parse_args()

    project_root = Path(__file__).resolve().parent.parent

    # Daten laden
    with open(project_root / "lib" / "social" / "queue.json", encoding="utf-8") as f:
        queue = json.load(f)
    with open(project_root / "lib" / "social" / "kategorie-farben.json", encoding="utf-8") as f:
        farben = json.load(f)["farben"]
    snapshot_path = project_root / "lib" / "social" / "_rechner-snapshot.json"
    if not snapshot_path.is_file():
        sys.exit(
            "FEHLER: lib/social/_rechner-snapshot.json fehlt.\n"
            "Erst ausführen: npx tsx scripts/dump-rechner-data.ts"
        )
    with open(snapshot_path, encoding="utf-8") as f:
        snapshot_datei = json.load(f)
    snapshot = snapshot_datei["rechner"]
    if "ohneSocialPosts" not in snapshot_datei:
        sys.exit(
            "FEHLER: lib/social/_rechner-snapshot.json ist älter als Welle 231.\n"
            "Erst ausführen: npx tsx scripts/dump-rechner-data.ts"
        )
    ohne_posts = snapshot_datei["ohneSocialPosts"]

    # Captions (W17A.2): socialHeadline + socialEyebrow pro Slug.
    # Bei leerem captions.json (Pre-Build-Stand) greifen sanfte Defaults
    # im build_spec — Pipeline läuft trotzdem, Bilder sehen aber dürftig
    # aus. Hinweis vor Build, damit Karsten weiß, was zu tun ist.
    captions_path = project_root / "lib" / "social" / "captions.json"
    if not captions_path.is_file():
        sys.exit(
            "FEHLER: lib/social/captions.json fehlt.\n"
            "Erst ausführen: npx tsx scripts/social-caption-builder.ts"
        )
    with open(captions_path, encoding="utf-8") as f:
        captions = json.load(f).get("captions") or {}

    # Fonts + Bolt-PNG (Bolt wird einmalig pillow-only erzeugt, falls fehlt)
    try:
        fonts = get_fonts()
        bolt_png = get_bolt_png()
    except RuntimeError as err:
        sys.exit(f"FEHLER: {err}")

    # Ziel-Liste bestimmen
    # Slug-Pool: --from-config → alle Snapshot-Slugs (config), sonst queue.json;
    # in beiden Fällen ohne die Rechner, die nicht gepostet werden.
    pool = list(snapshot.keys()) if args.from_config else queue["queue"]
    pool = [s for s in pool if s not in ohne_posts]
    if args.slug:
        if args.slug in ohne_posts:
            sys.exit(
                f"Slug '{args.slug}' bekommt keine Social-Posts "
                "(OHNE_SOCIAL_POSTS in lib/social/config.ts)."
            )
        if args.slug not in pool:
            src = "rechner-config" if args.from_config else "queue.json"
            sys.exit(f"Slug '{args.slug}' nicht in {src}.")
        targets = [args.slug]
    else:
        targets = pool
        if args.limit:
            targets = targets[: args.limit]
        if ohne_posts:
            print(f"  ℹ Ohne Social-Posts, übersprungen: {', '.join(ohne_posts)}")

    # Drift-Check (auf die tatsächliche Target-Liste — im --from-config-Modus
    # sind alle Targets per Definition aus dem Snapshot; die Farb-Prüfung läuft
    # über die tatsächlich zu rendernden Kategorien).
    if not verify_repo_state(targets, farben, snapshot):
        sys.exit("Drift erkannt — Build abgebrochen.")

    # Caption-Coverage-Report (informativ, kein exit)
    missing_caption = [s for s in targets if s not in captions]
    if missing_caption:
        print(
            f"  ℹ {len(missing_caption)} von {len(targets)} Slugs ohne Caption — "
            f"diese Bilder bekommen Default-Eyebrow + keinen Highlight-Block. "
            f"Caption-Build laufen lassen: npx tsx scripts/social-caption-builder.ts"
        )

    # W18.3a — Format-Weiche. Default (kein --vertical) unverändert:
    # 1080×1080 → public/social-posts/. Vertical: 1080×1920 → social-videos-src/.
    if args.vertical:
        out_dir = project_root / "public" / "social-videos-src"
        renderer = render_post_vertical
    else:
        out_dir = project_root / "public" / "social-posts"
        renderer = render_post
    out_dir.mkdir(parents=True, exist_ok=True)

    manifest = manifest_laden(project_root)
    eintraege = manifest["hochformat" if args.vertical else "quadrat"]

    ok = 0
    skipped = 0
    aktuell = 0
    veraltet: list[tuple[str, str]] = []
    failed: list[str] = []

    for slug in targets:
        out_path = out_dir / f"{slug}.png"
        if args.skip_existing and out_path.is_file():
            skipped += 1
            continue
        spec = build_spec(slug, snapshot, farben, captions)
        if spec is None:
            failed.append(slug)
            continue
        eingaben = bild_eingaben(spec, args.vertical)
        if args.stale or args.check:
            grund = veraltet_grund(eintraege.get(slug), eingaben, out_path)
            if grund is None:
                aktuell += 1
                continue
            if args.check:
                veraltet.append((slug, grund))
                continue
        try:
            img = renderer(spec, fonts, bolt_png)
            img.save(out_path, "PNG", optimize=True)
            eintraege[slug] = {"eingaben": eingaben, "sha256": datei_sha256(out_path)}
            print(f"  ✓ {slug:35} → {out_path.relative_to(project_root)}")
            ok += 1
        except Exception as exc:
            print(f"  ✗ {slug:35} {type(exc).__name__}: {exc}", file=sys.stderr)
            failed.append(slug)

    if args.check:
        for slug, grund in veraltet:
            print(f"  ✗ {slug:35} {grund}")
        print(f"\nAktuell:  {aktuell}")
        print(f"Veraltet: {len(veraltet)}")
        print(f"Failed:   {len(failed)}")
        if veraltet or failed:
            sys.exit(1)
        return

    if ok:
        manifest_schreiben(project_root, manifest)

    print(f"\nGenerated: {ok}")
    print(f"Skipped:   {skipped}")
    if args.stale:
        print(f"Aktuell:   {aktuell}")
    print(f"Failed:    {len(failed)}")
    if failed:
        print(f"Failed-Slugs: {', '.join(failed)}")
        sys.exit(1)


if __name__ == "__main__":
    main()
