#!/usr/bin/env python3
"""tokens.json から tokens.css を作る。tokens.json を直したら、これを回して両方をコミットする。

  python3 design-system/make-tokens-css.py
"""
import json
import pathlib

here = pathlib.Path(__file__).resolve().parent
t = json.loads((here / "tokens.json").read_text())
lines = ["/* Lemma デザインシステム — tokens.json から作る（make-tokens-css.py）。直接直さない */", ":root {"]
lines += [f"  --{k['name']}: {k['value']};" for k in t["color"]["tokens"]]
lines += [f"  --font-{fam}: {v};" for fam, v in t["type"]["families"].items()]
for family in ["spacing", "radius", "shadow", "duration", "easing"]:
    lines += [f"  --{k['name']}: {k['value']};" for k in t[family]["tokens"]]
lines.append("}")
(here / "tokens.css").write_text("\n".join(lines) + "\n")
