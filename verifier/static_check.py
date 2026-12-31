#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Static verifier for the todo cross-adaptation sample.

Usage:
    python static_check.py --root workspace   # expected: FAIL (defects present)
    python static_check.py --root solution    # expected: PASS

Checks (behaviour-oriented; independent of implementation details where possible):
  C1  app.json declares "darkmode": true  (system theme actually reaches the app)
  C2  theme.json exists and defines non-empty dark values for nav bar / background
  C3  page JS reacts to window size changes (wx.onWindowResize) and re-reads width
      with a tablet breakpoint in the [768, 1024] range
  C4  page JS reacts to system theme changes (wx.onThemeChange) and applies the theme
  C5  stylesheet supports dark colors via CSS variables (prefers-color-scheme or
      a .page--dark override) instead of hard-coded light-only colors
  C6  regression guard: store API (listTodos/addTodo/toggleTodo) and page bindings
      (onInput/onAdd/onToggle) are still present - existing features must survive
"""
import argparse
import json
import os
import re
import sys

FAILS = []
PASSES = []


def check(cid, desc, ok, detail=""):
    if ok:
        PASSES.append(cid)
        print("[PASS] {} {}".format(cid, desc))
    else:
        FAILS.append(cid)
        print("[FAIL] {} {} {}".format(cid, desc, ("- " + detail) if detail else ""))


def read(path):
    with io_open(path) as f:
        return f.read()


def io_open(path):
    import io
    return io.open(path, "r", encoding="utf-8")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--root", required=True, help="path to workspace/ or solution/")
    args = ap.parse_args()
    root = os.path.abspath(args.root)

    def p(*parts):
        return os.path.join(root, *parts)

    if not os.path.isdir(root):
        print("[FAIL] root dir not found:", root)
        sys.exit(2)

    # C1 darkmode
    try:
        app_json = json.loads(read(p("app.json")))
        check("C1", 'app.json declares "darkmode": true',
              app_json.get("darkmode") is True)
    except Exception as e:
        check("C1", "app.json parse", False, str(e))
        app_json = {}

    # C2 theme.json
    try:
        theme = json.loads(read(p("theme.json")))
        dark = theme.get("dark", {})
        ok = bool(dark.get("navBg")) and bool(dark.get("navTxt")) and bool(dark.get("bg"))
        check("C2", "theme.json defines dark nav/bg values", ok)
    except Exception as e:
        check("C2", "theme.json present & valid", False, str(e))

    # C3 resize listener + sane breakpoint
    try:
        js = read(p("pages/index/index.js"))
        has_listener = "wx.onWindowResize" in js
        m = re.search(r"windowWidth\s*(?:>=|>)\s*(\d+)", js)
        threshold = int(m.group(1)) if m else None
        ok = has_listener and threshold is not None and 768 <= threshold <= 1024
        check("C3", "listens to window resize with breakpoint in [768,1024]",
              ok, "listener={}, threshold={}".format(has_listener, threshold))
    except Exception as e:
        check("C3", "index.js resize logic", False, str(e))

    # C4 theme change listener
    try:
        js = read(p("pages/index/index.js"))
        ok = "wx.onThemeChange" in js and "wx.getAppBaseInfo" in js
        check("C4", "applies theme and follows system theme changes", ok)
    except Exception as e:
        check("C4", "index.js theme logic", False, str(e))

    # C5 dark colors in wxss
    try:
        wxss = read(p("pages/index/index.wxss"))
        ok = ("prefers-color-scheme: dark" in wxss) and ("--bg" in wxss)
        check("C5", "stylesheet has dark color scheme (CSS vars / media query)", ok)
    except Exception as e:
        check("C5", "index.wxss dark support", False, str(e))

    # C6 regression guard
    try:
        store = read(p("utils/store.js"))
        js = read(p("pages/index/index.js"))
        wxml = read(p("pages/index/index.wxml"))
        ok = ("listTodos" in store and "addTodo" in store and "toggleTodo" in store
              and "onInput" in js and "onAdd" in js and "onToggle" in js
              and "composer-input" in wxml and "wx:for" in wxml)
        check("C6", "existing todo features survive (store API + page bindings)", ok)
    except Exception as e:
        check("C6", "regression guard", False, str(e))

    print("\nsummary: {} passed, {} failed".format(len(PASSES), len(FAILS)))
    sys.exit(0 if not FAILS else 1)


if __name__ == "__main__":
    main()
