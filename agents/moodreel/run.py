#!/usr/bin/env python3
"""Run the vendored Moodreel CLI from this folder, no install needed.

    python3 agents/moodreel/run.py styles
    python3 agents/moodreel/run.py measure projects/<slug>/references/research
    python3 agents/moodreel/run.py --help

It puts this folder's `moodreel/` package on `sys.path` and calls the same
`moodreel.cli.main` the installed console script calls, so the built-in
`styles/` and `kit/` are always found (they are resolved relative to the
package, i.e. this folder). Upstream has no `__main__.py`, which is why plain
`python3 -m moodreel` does not work from a checkout.

If you prefer the installed command: `pip install -e agents/moodreel` once and
use `moodreel …` anywhere.
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

from moodreel.cli import main  # noqa: E402

if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]) or 0)
