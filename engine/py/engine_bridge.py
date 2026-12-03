"""engine_bridge — drive the TypeScript/Remotion engine from Python.

The analysis and audio agents (forensic_analyzer, audio_engine, cloner, sfx-mixer)
are Python. Before this bridge they could only shell out to ffmpeg or talk to each
other through files. Now they can:

    build a FilmSpec, validate it, render a still, render an MP4, read the receipt.

Zero third-party dependencies — standard library only.

    from engine_bridge import Engine

    e = Engine()                       # locates engine/ from this file
    e.doctor()                         # check node/npm/ffmpeg/browser
    spec = e.spec_from_dict(my_dict)   # validate + normalise defaults
    e.write_spec(spec, "out/film.json")
    e.still("out/film.json", frame=90, out="out/check.png")
    e.render("out/film.json", out="out/film.mp4", scale=0.5)
    print(e.read_receipt("out/film.mp4"))
"""
from __future__ import annotations

import json
import os
import shutil
import subprocess
import sys
import time
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Iterable

__all__ = ["Engine", "EngineError", "FilmSpecBuilder"]


class EngineError(RuntimeError):
    """Raised when the engine rejects a spec or a render fails."""


# --------------------------------------------------------------------- helpers

def _which(name: str) -> str | None:
    return shutil.which(name)


def _find_engine_root(start: Path) -> Path:
    """Walk up from this file until we find the directory containing package.json."""
    here = start.resolve()
    for parent in [here, *here.parents]:
        if (parent / "package.json").exists() and (parent / "src" / "schema.ts").exists():
            return parent
    raise EngineError(
        "Could not locate engine/ (looked for package.json + src/schema.ts above "
        f"{start}). Pass root= explicitly."
    )


@dataclass
class RenderReceipt:
    spec: str
    output: str
    width: int
    height: int
    fps: int
    durationInFrames: int
    durationSeconds: float
    codec: str
    crf: int
    bytes: int | None
    renderMs: int
    renderedAt: str
    engine: dict[str, str] = field(default_factory=dict)

    @classmethod
    def from_dict(cls, d: dict[str, Any]) -> "RenderReceipt":
        known = {f for f in cls.__dataclass_fields__}  # type: ignore[attr-defined]
        return cls(**{k: v for k, v in d.items() if k in known})

    def __str__(self) -> str:  # pragma: no cover - cosmetic
        mb = f"{self.bytes / 1048576:.1f} MB" if self.bytes else "?"
        return (
            f"{self.output}  {self.width}x{self.height} @{self.fps}fps  "
            f"{self.durationSeconds:.2f}s  {mb}  ({self.renderMs / 1000:.1f}s)"
        )


# --------------------------------------------------------------------- engine

class Engine:
    """Subprocess facade over `engine/scripts/*.ts`."""

    def __init__(self, root: str | os.PathLike[str] | None = None, node: str | None = None):
        self.root = Path(root).resolve() if root else _find_engine_root(Path(__file__).parent)
        self.node = node or _which("node") or "node"
        self._npm = _which("npm")
        if not (self.root / "scripts" / "render.ts").exists():
            raise EngineError(f"{self.root} does not look like the engine (no scripts/render.ts)")

    # ------------------------------------------------------------- internals
    def _run(self, argv: list[str], *, capture: bool = True, timeout: int = 3600) -> str:
        proc = subprocess.run(
            argv,
            cwd=str(self.root),
            capture_output=capture,
            text=True,
            timeout=timeout,
            env={**os.environ, "REMOTION_DISABLE_TELEMETRY": "1"},
        )
        out = (proc.stdout or "") + (proc.stderr or "")
        if proc.returncode != 0:
            tail = "\n".join(out.strip().splitlines()[-25:])
            raise EngineError(f"command failed ({proc.returncode}): {' '.join(argv)}\n{tail}")
        return out

    def _tsx(self, script: str, *args: str, timeout: int = 3600) -> str:
        return self._run(["npx", "tsx", f"scripts/{script}", *args], timeout=timeout)

    # ---------------------------------------------------------------- checks
    def doctor(self) -> dict[str, Any]:
        """Return a dict describing what the engine can do on this machine."""
        report: dict[str, Any] = {
            "root": str(self.root),
            "node": self._run([self.node, "-v"]).strip(),
            "node_modules": (self.root / "node_modules").exists(),
            "ffmpeg_bundled": (self.root / "node_modules/@ffmpeg-installer").exists(),
            "chromium_bundled": (self.root / "node_modules/@sparticuz/chromium").exists(),
            "npm": self._npm,
        }
        if not report["node_modules"]:
            report["hint"] = "run `npm install` in engine/ first"
        return report

    def install(self, *, offline: bool = True) -> str:
        """Install engine dependencies. Offline-safe by default."""
        env_prefix = "PUPPETEER_SKIP_DOWNLOAD=1 REMOTION_SKIP_BROWSER_DOWNLOAD=1 "
        cmd = (env_prefix if offline else "") + "npm install --no-audit --no-fund"
        return self._run(["bash", "-lc", cmd], timeout=1800)

    def typecheck(self) -> str:
        """Raise EngineError if the TypeScript does not compile."""
        return self._run(["npx", "tsc", "--noEmit"], timeout=300)

    # ----------------------------------------------------------------- spec
    def build_props(self, draft: str | os.PathLike[str], out: str | os.PathLike[str] | None = None) -> Path:
        out_path = Path(out) if out else self.root / "public/api/film.json"
        self._tsx("build-props.ts", str(Path(draft).resolve()), "--out", str(out_path))
        return out_path

    def write_spec(self, spec: dict[str, Any], out: str | os.PathLike[str]) -> Path:
        path = Path(out)
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps(spec, indent=2), encoding="utf-8")
        return path

    def spec_from_dict(self, raw: dict[str, Any]) -> dict[str, Any]:
        """Validate through the Zod schema by round-tripping build-props."""
        tmp = self.root / "out" / "_bridge_draft.json"
        tmp.parent.mkdir(parents=True, exist_ok=True)
        tmp.write_text(json.dumps(raw, indent=2), encoding="utf-8")
        validated = self.root / "out" / "_bridge_validated.json"
        self.build_props(tmp, validated)
        return json.loads(validated.read_text(encoding="utf-8"))

    # --------------------------------------------------------------- render
    def still(self, spec: str | os.PathLike[str], frame: int, out: str | os.PathLike[str], *, scale: float = 1.0) -> Path:
        out_path = Path(out)
        out_path.parent.mkdir(parents=True, exist_ok=True)
        self._tsx(
            "render.ts",
            "--spec", str(Path(spec).resolve()),
            "--still", str(frame),
            "--scale", str(scale),
            "--out", str(out_path),
            timeout=900,
        )
        return out_path

    def render(
        self,
        spec: str | os.PathLike[str],
        out: str | os.PathLike[str],
        *,
        scale: float = 1.0,
        crf: int = 20,
        concurrency: int = 2,
        codec: str = "h264",
        timeout: int = 5400,
    ) -> RenderReceipt:
        out_path = Path(out)
        out_path.parent.mkdir(parents=True, exist_ok=True)
        self._tsx(
            "render.ts",
            "--spec", str(Path(spec).resolve()),
            "--out", str(out_path),
            "--scale", str(scale),
            "--crf", str(crf),
            "--concurrency", str(concurrency),
            "--codec", codec,
            timeout=timeout,
        )
        receipt = self.read_receipt(out_path)
        if receipt is None:
            raise EngineError(f"render finished but no receipt next to {out_path}")
        if not receipt.bytes:
            raise EngineError(f"render produced a zero-byte file: {out_path}")
        return receipt

    def read_receipt(self, output: str | os.PathLike[str]) -> RenderReceipt | None:
        p = Path(output)
        # render.ts writes `<stem>.render.json` beside the output (bridge-demo.mp4 -> bridge-demo.render.json)
        candidate = Path(str(p).rsplit(".", 1)[0] + ".render.json")
        if candidate.exists():
            return RenderReceipt.from_dict(json.loads(candidate.read_text(encoding="utf-8")))
        return None

    # --------------------------------------------------------- srt <-> cues
    @staticmethod
    def srt_to_cues(srt_path: str | os.PathLike[str]) -> list[dict[str, Any]]:
        """Parse an SRT from the Caption Agent into FilmSpec caption cues."""
        text = Path(srt_path).read_text(encoding="utf-8", errors="replace").strip()
        cues: list[dict[str, Any]] = []
        for block in text.split("\n\n"):
            lines = [ln for ln in block.splitlines() if ln.strip()]
            if len(lines) < 2 or "-->" not in lines[1]:
                continue
            start_s, end_s = [x.strip().split(" ")[0] for x in lines[1].split("-->")]
            cues.append({
                "start": _srt_time(start_s),
                "end": _srt_time(end_s),
                "text": " ".join(lines[2:]).strip(),
            })
        return cues

    @staticmethod
    def cues_to_srt(cues: Iterable[dict[str, Any]]) -> str:
        out: list[str] = []
        for i, c in enumerate(cues, 1):
            out += [str(i), f"{_fmt(c['start'])} --> {_fmt(c['end'])}", c["text"], ""]
        return "\n".join(out)


def _srt_time(stamp: str) -> float:
    h, m, rest = stamp.replace(",", ".").split(":")
    return int(h) * 3600 + int(m) * 60 + float(rest)


def _fmt(seconds: float) -> str:
    ms = int(round(seconds * 1000))
    h, ms = divmod(ms, 3_600_000)
    m, ms = divmod(ms, 60_000)
    s, ms = divmod(ms, 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


# --------------------------------------------------------------------- builder

class FilmSpecBuilder:
    """Fluent builder so Python agents can author a spec without dict soup.

    b = FilmSpecBuilder("my-film", "My film", aspect="9:16", fps=30)
    b.title("Hook", kicker="In 60 seconds", dur=2.5)
    b.three_hero("Product", dur=4.0, geometry="card")
    b.stat("18", label="agents", dur=2.0)
    spec = b.build()
    """

    def __init__(self, slug: str, title: str, *, aspect: str = "16:9", fps: int = 30, design: dict | None = None):
        self._spec: dict[str, Any] = {
            "version": "1.0",
            "meta": {"slug": slug, "title": title, "fps": fps, "aspect": aspect},
            "shots": [],
        }
        if design:
            self._spec["design"] = design
        self._cursor = 0

    # ------------------------------------------------------------- mechanics
    def _shot(self, scene: dict[str, Any], dur: float, transition: str = "fade") -> "FilmSpecBuilder":
        frames = max(1, round(dur * self._spec["meta"]["fps"]))
        self._spec["shots"].append({
            "id": f"s{len(self._spec['shots']) + 1:02d}",
            "from": self._cursor,
            "durationInFrames": frames,
            "transition": transition,
            "scene": scene,
        })
        self._cursor += frames
        return self

    # ---------------------------------------------------------------- scenes
    def title(self, text: str, *, kicker: str | None = None, subtitle: str | None = None, dur: float = 3.0, transition: str = "fade") -> "FilmSpecBuilder":
        scene: dict[str, Any] = {"kind": "title", "id": "title", "title": text}
        if kicker:
            scene["kicker"] = kicker
        if subtitle:
            scene["subtitle"] = subtitle
        return self._shot(scene, dur, transition)

    def text(self, lines: list[str], *, highlight: str | None = None, dur: float = 3.0, transition: str = "slideUp") -> "FilmSpecBuilder":
        scene: dict[str, Any] = {"kind": "text", "id": "text", "lines": lines}
        if highlight:
            scene["highlight"] = highlight
        return self._shot(scene, dur, transition)

    def stat(self, value: float, *, label: str, prefix: str = "", suffix: str = "", decimals: int = 0, dur: float = 2.5, transition: str = "wipeRight") -> "FilmSpecBuilder":
        return self._shot(
            {"kind": "stat", "id": "stat", "value": value, "label": label,
             "prefix": prefix, "suffix": suffix, "decimals": decimals},
            dur, transition,
        )

    def chart(self, data: list[dict[str, Any]], *, chart: str = "bars", title: str | None = None, unit: str = "", dur: float = 4.0, transition: str = "slideUp") -> "FilmSpecBuilder":
        scene: dict[str, Any] = {"kind": "chart", "id": "chart", "chart": chart, "data": data, "unit": unit}
        if title:
            scene["title"] = title
        return self._shot(scene, dur, transition)

    def three_hero(self, headline: str | None = None, *, geometry: str = "card", color: str = "#d7dde9", dur: float = 4.0, transition: str = "zoomBlur") -> "FilmSpecBuilder":
        scene: dict[str, Any] = {
            "kind": "three",
            "id": "three-hero",
            "ground": True,
            "environment": "studio",
            "objects": [{
                "id": "hero",
                "geometry": geometry,
                "material": {"color": color, "metalness": 0.75, "roughness": 0.28},
                "motion": {"spin": [0, 0.24, 0], "floatAmp": 0.1, "bob": 0.06},
            }],
        }
        if headline:
            scene["headline"] = headline
        return self._shot(scene, dur, transition)

    def shader(self, *, colors: list[str] | None = None, headline: str | None = None, dur: float = 3.0, transition: str = "fade") -> "FilmSpecBuilder":
        scene: dict[str, Any] = {"kind": "shader", "id": "shader"}
        if colors:
            scene["colors"] = colors
        if headline:
            scene["headline"] = headline
        return self._shot(scene, dur, transition)

    def image(self, src: str, *, caption: str | None = None, dur: float = 3.0, transition: str = "fade") -> "FilmSpecBuilder":
        scene: dict[str, Any] = {"kind": "image", "id": "image", "src": src}
        if caption:
            scene["caption"] = caption
        return self._shot(scene, dur, transition)

    def code(self, code: str, *, filename: str = "main.ts", dur: float = 5.0, transition: str = "whip") -> "FilmSpecBuilder":
        return self._shot(
            {"kind": "code", "id": "code", "code": code, "filename": filename},
            dur, transition,
        )

    def outro(self, title: str, *, cta: str | None = None, dur: float = 3.0) -> "FilmSpecBuilder":
        scene: dict[str, Any] = {"kind": "outro", "id": "outro", "title": title}
        if cta:
            scene["cta"] = cta
        return self._shot(scene, dur, "fade")

    # ------------------------------------------------------------- finishing
    def captions(self, cues: list[dict[str, Any]], *, style: str = "karaoke", position: str = "bottom", safe_zone: float = 0.1) -> "FilmSpecBuilder":
        self._spec["captions"] = {"cues": cues, "style": style, "position": position, "safeZone": safe_zone}
        return self

    def music(self, src: str, *, volume: float = 0.22, fade_in: float = 0.0, fade_out: float = 1.5) -> "FilmSpecBuilder":
        self._spec["music"] = {"src": src, "volume": volume, "fadeIn": fade_in, "fadeOut": fade_out}
        return self

    def voiceover(self, src: str, *, volume: float = 1.0) -> "FilmSpecBuilder":
        self._spec.setdefault("audio", []).append({"src": src, "volume": volume})
        return self

    def hud(self, *, label: str | None = None, progress_bar: bool = True) -> "FilmSpecBuilder":
        self._spec["hud"] = {"label": label, "progressBar": progress_bar}
        return self

    def build(self) -> dict[str, Any]:
        if not self._spec["shots"]:
            raise EngineError("FilmSpecBuilder has no shots")
        return self._spec


# --------------------------------------------------------------------- __main__

if __name__ == "__main__":  # pragma: no cover - manual smoke test
    eng = Engine()
    print(json.dumps(eng.doctor(), indent=2))
    if "--render" in sys.argv:
        b = (
            FilmSpecBuilder("bridge-demo", "Python bridge demo", aspect="16:9")
            .title("Driven from Python", kicker="engine_bridge", dur=2.0)
            .three_hero("Three.js from Python", geometry="roundedBox", dur=3.0)
            .stat(11, label="scene types", suffix="+", dur=2.0)
            .outro("done", cta="engine/py/engine_bridge.py", dur=2.0)
            .hud(label="bridge demo")
        )
        spec = eng.spec_from_dict(b.build())
        path = eng.write_spec(spec, "out/bridge-demo.json")
        t0 = time.time()
        receipt = eng.render(path, "out/bridge-demo.mp4", scale=0.5, crf=28)
        print(f"\n{receipt}\nwall {time.time() - t0:.1f}s")
