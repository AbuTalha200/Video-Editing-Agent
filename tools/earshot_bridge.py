#!/usr/bin/env python3
"""earshot_bridge — use Earshot from this repo's SFX agents without hard-depending on it.

Earshot (https://github.com/Leonxlnx/earshot, MIT) makes sound effects for
coding agents: ask in plain words, it renders a new take from a catalogue of
922 designs in code, on CPU, with no audio model and no network. This repo's
the video editor agent and ``tools/style_cloner/audio_engine.py`` can call it
when it is installed, and fall back to their own procedural synth / user
library when it is not.

Zero third-party dependencies — standard library only. It shells out to the
``earshot`` CLI (or ``python -m earshot``) so the heavy deps (numpy, scipy,
soundfile, soxr, numba) stay optional.

Install (note: the name ``earshot`` on PyPI belongs to another project,
so install from GitHub)::

    pip install "earshot @ git+https://github.com/Leonxlnx/earshot"
    # optional: listening models + MCP server
    pip install "earshot[listen,mcp] @ git+https://github.com/Leonxlnx/earshot"

Usage::

    from earshot_bridge import Earshot
    e = Earshot()
    print(e.doctor())                       # is it installed? what can it do?
    print(e.make("a soft whoosh", "sfx/whoosh.wav"))
    print(e.make_set("ui", "sfx/ui/"))      # a family of sounds in one call
    print(e.sounds("whoosh"))               # search the catalogue by words

CLI::

    python3 tools/earshot_bridge.py doctor
    python3 tools/earshot_bridge.py make "a soft whoosh" -o sfx/whoosh.wav
    python3 tools/earshot_bridge.py sounds whoosh
"""
from __future__ import annotations

import argparse
import json
import os
import shutil
import subprocess
import sys
from pathlib import Path
from typing import Any

__all__ = ["Earshot", "EarshotError", "available"]

INSTALL_CMD = 'pip install "earshot @ git+https://github.com/Leonxlnx/earshot"'
INSTALL_CMD_LISTEN = 'pip install "earshot[listen,mcp] @ git+https://github.com/Leonxlnx/earshot"'


class EarshotError(RuntimeError):
    """Raised when Earshot is missing or a call fails."""


def _which(name: str) -> str | None:
    return shutil.which(name)


def available() -> bool:
    """True when an ``earshot`` command is on PATH (or importable)."""
    if _which("earshot"):
        return True
    try:
        import earshot  # noqa: F401

        return True
    except Exception:
        return False


class Earshot:
    """Subprocess facade over the ``earshot`` CLI."""

    def __init__(self, python: str | None = None) -> None:
        self.python = python or sys.executable
        self._cli = _which("earshot")

    # ------------------------------------------------------------- internals
    def _argv(self, *args: str) -> list[str]:
        if self._cli:
            return [self._cli, *args]
        # Fall back to the module entry point (pip install puts it on PATH,
        # but a venv without bin/ on PATH still works via -m).
        return [self.python, "-m", "earshot", *args]

    def _run(self, *args: str, timeout: int = 600) -> str:
        if not available():
            raise EarshotError(
                "earshot is not installed. Install it with:\n"
                f"  {INSTALL_CMD}\n"
                "Then run `earshot doctor` to check it."
            )
        proc = subprocess.run(
            self._argv(*args),
            capture_output=True,
            text=True,
            timeout=timeout,
        )
        out = (proc.stdout or "") + (proc.stderr or "")
        if proc.returncode != 0:
            tail = "\n".join(out.strip().splitlines()[-15:])
            raise EarshotError(f"earshot {' '.join(args)} failed ({proc.returncode}):\n{tail}")
        return out

    # ---------------------------------------------------------------- checks
    def doctor(self) -> dict[str, Any]:
        """Report what Earshot can do on this machine (never raises)."""
        report: dict[str, Any] = {
            "installed": available(),
            "cli": self._cli,
            "python": self.python,
        }
        if not report["installed"]:
            report["hint"] = INSTALL_CMD
            report["can_make"] = False
            return report
        try:
            report["doctor"] = self._run("doctor").strip()
            report["can_make"] = True
        except EarshotError as exc:
            report["doctor_error"] = str(exc)
            report["can_make"] = False
        return report

    # ----------------------------------------------------------------- make
    def make(self, words: str, out: str | os.PathLike[str], **opts: Any) -> str:
        """Render one sound from words. Extra opts become CLI flags."""
        argv: list[str] = ["make", words, "-o", str(out)]
        for key, val in opts.items():
            if val is None or val is False:
                continue
            flag = "--" + key.replace("_", "-")
            argv.append(flag)
            if val is not True:
                argv.append(str(val))
        return self._run(*argv)

    def make_set(self, name: str, out_dir: str | os.PathLike[str]) -> str:
        """Render a ready-made family (app / game / film kit) in one call."""
        return self._run("make", "--set", name, "-o", str(out_dir))

    def sounds(self, words: str = "") -> str:
        """Search the catalogue by words (empty = list all)."""
        argv = ["sounds"]
        if words:
            argv.append(words)
        return self._run(*argv)

    def sfx_list(self) -> str:
        """List the 252 code-made film sound effects (bank, no models)."""
        return self._run("sfx", "list")

    def sfx_render(self, sound_id: str, out: str | os.PathLike[str]) -> str:
        """Render one bank sound by id (e.g. ``ui_pop``, ``cut_hit``)."""
        return self._run("sfx", "render", sound_id, "-o", str(out))


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description="Earshot bridge for Video Editing Agent")
    sub = ap.add_subparsers(dest="cmd", required=True)
    sub.add_parser("doctor")
    p_make = sub.add_parser("make")
    p_make.add_argument("words")
    p_make.add_argument("-o", "--out", required=True)
    p_sounds = sub.add_parser("sounds")
    p_sounds.add_argument("words", nargs="?", default="")
    args = ap.parse_args(argv)

    e = Earshot()
    if args.cmd == "doctor":
        print(json.dumps(e.doctor(), indent=2))
    elif args.cmd == "make":
        print(e.make(args.words, args.out))
    elif args.cmd == "sounds":
        print(e.sounds(args.words))
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except EarshotError as exc:
        print(f"earshot_bridge: error: {exc}", file=sys.stderr)
        raise SystemExit(1)
