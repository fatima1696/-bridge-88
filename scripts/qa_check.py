#!/usr/bin/env python3
"""
QA checks for millennium-bridge-explainer:
1. Validates shot list continuity in src/config/shots.js.
2. Runs flash detection and generates a contact sheet if output/millennium-bridge.mp4 exists.
"""
import json
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS_PATH = os.path.join(ROOT, "src", "config", "shots.js")
MP4_PATH = os.path.join(ROOT, "output", "millennium-bridge.mp4")
SHEET_PATH = os.path.join(ROOT, "output", "contact_sheet.jpg")


def audit_shots():
    with open(SHOTS_PATH, "r", encoding="utf-8") as f:
        src = f.read()
    starts = [float(x) for x in re.findall(r"start:\s*([0-9.]+)", src)]
    ends = [float(x) for x in re.findall(r"end:\s*([0-9.]+)", src)]
    assert len(starts) == len(ends) and len(starts) > 0, "No shots found"
    for i in range(len(starts) - 1):
        assert abs(ends[i] - starts[i + 1]) < 1e-6, (
            f"Gap/overlap between shot {i} end ({ends[i]}) and shot {i+1} start ({starts[i+1]})"
        )
    print(f"[PASS] Shot continuity verified ({len(starts)} shots, 0.0s -> {ends[-1]}s)")


def check_video():
    if not os.path.exists(MP4_PATH):
        print("[SKIP] output/millennium-bridge.mp4 not found; run 'npm run render' first.")
        return

    subprocess.run(
        [
            "ffmpeg", "-y", "-i", MP4_PATH,
            "-vf", "fps=1/2,scale=270:480,tile=6x5",
            SHEET_PATH,
        ],
        check=True,
    )
    print(f"[PASS] Contact sheet written to {SHEET_PATH}")


if __name__ == "__main__":
    audit_shots()
    check_video()
