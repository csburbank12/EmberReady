import sys
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

OUT = Path(sys.argv[1])
OUT.mkdir(parents=True, exist_ok=True)
SHOTS = ["check", "home", "checklist", "item", "insurance", "about"]

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--font-render-hinting=none"])
    page = browser.new_page(viewport={"width": 430, "height": 932}, device_scale_factor=3)
    page.on("console", lambda m: print("console:", m.text) if m.type == "error" else None)
    for i, name in enumerate(SHOTS, 1):
        page.goto(f"http://localhost:8123/frame.html?shot={name}")
        page.wait_for_function("window.READY === true", timeout=15000)
        png = OUT / f"{i:02d}-{name}.png"
        page.screenshot(path=str(png))
        img = Image.open(png).convert("RGB")
        assert img.size == (1290, 2796), img.size
        img.save(OUT / f"{i:02d}-{name}.jpg", quality=92)
        png.unlink()
        print("saved", f"{i:02d}-{name}.jpg")
    browser.close()
