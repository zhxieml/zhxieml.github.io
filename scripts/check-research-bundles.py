"""Smoke-test the research layout with isolated Hugo page bundles."""
from pathlib import Path
import shutil
import subprocess
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parents[1]
HUGO = ["hugo", "--minify", "--printPathWarnings", "--panicOnWarning"]
POST = """---
layout: research
title: Example
article_class: demo
article_css: chart.css
article_js: chart.js
%s
---
{{< research-panel src="chart.html" >}}

{{< research-resource-link src="data/example.bin" >}}

{{< research-resource-link src="data/notes.html" label="Notes" >}}
"""


def check(site):
    for folder in ("layouts", "assets"):
        shutil.copytree(ROOT / folder, site / folder)
    (site / "hugo.toml").write_text(
        'baseURL = "https://example.org/subsite/"\n'
        'disableKinds = ["home", "section", "taxonomy", "term"]\n'
    )
    blog = site / "content/blog"
    blog.mkdir(parents=True)
    (blog / "plain.md").write_text("---\nlayout: research\ntitle: Plain\n---\nPlain post.")
    cases = [
        ("first", "", "blog/first"),
        ("second", "slug: custom", "blog/custom"),
        ("third", "url: /notes/third/", "notes/third"),
    ]
    for name, option, _ in cases:
        post = blog / name
        (post / "data").mkdir(parents=True)
        (post / "index.md").write_text(POST % option)
        (post / "chart.html").write_text(f"<strong>{name}</strong>")
        (post / "chart.css").write_text(f".{name} {{ color: blue }}")
        (post / "chart.js").write_text(f'console.log("{name}")')
        (post / "data/example.bin").write_bytes(b"\xff\x00" + name.encode())
        (post / "data/notes.html").write_text(f"<p>{name} notes</p>")

    subprocess.run(HUGO, cwd=site, check=True)
    output = site / "public"
    plain = (output / "blog/plain/index.html").read_text()
    assert "chart.min." not in plain and "class=demo" not in plain
    for name, _, path in cases:
        dest = output / path
        html = (dest / "index.html").read_text()
        assert f"<strong>{name}</strong>" in html and "class=demo" in html, path
        for ext in ("css", "js"):
            asset, = dest.glob(f"chart.min.*.{ext}")
            assert f"/subsite/{path}/{asset.name}" in html and name in asset.read_text(), path
        for filename in ("data/example.bin", "data/notes.html"):
            assert f"/subsite/{path}/{filename}" in html, path
        assert (dest / "data/example.bin").read_bytes() == (blog / name / "data/example.bin").read_bytes()
        assert f"{name} notes" in (dest / "data/notes.html").read_text()
        assert ">example.bin</a>" in html and ">Notes</a>" in html, path

    (blog / "first/chart.js").unlink()
    result = subprocess.run(HUGO, cwd=site, text=True, capture_output=True)
    assert result.returncode and "article_js" in result.stdout + result.stderr, "Missing script went unnoticed"
    print("Research bundle checks passed.")


if __name__ == "__main__":
    with TemporaryDirectory(prefix="hugo-bundles-") as tmp:
        check(Path(tmp))
