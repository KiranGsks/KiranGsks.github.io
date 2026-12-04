"""Rebuild the site's motion media from the project repos.

Run:  python tools/media/build.py            (all)
      python tools/media/build.py unspool    (one group)

Needs: pip install --user imageio-ffmpeg  (bundled ffmpeg with VP9, x264, webp)
Sources live in sibling repos under H:/Projects; outputs go to assets/media/.
"""
import csv, json, subprocess, sys, tempfile
from pathlib import Path

import imageio_ffmpeg

FF = imageio_ffmpeg.get_ffmpeg_exe()
ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "assets" / "media"
P = Path("H:/Projects")


def ff(*args):
    subprocess.run([FF, "-v", "error", "-y", *map(str, args)], check=True)


def loop(src, name, *, w, ss=0, t=None, fps=30, crop=None, crf_vp9=36, crf_264=27):
    """A muted, looping clip as webm (VP9) + mp4 (H.264) + a webp poster."""
    dst = OUT / name
    dst.parent.mkdir(parents=True, exist_ok=True)
    vf = []
    if crop:
        vf.append(f"crop={crop}")
    vf += [f"fps={fps}", f"scale={w}:-2:flags=lanczos", "format=yuv420p"]
    vf = ",".join(vf)
    cut = ["-ss", ss] + (["-t", t] if t else [])
    ff(*cut, "-i", src, "-an", "-vf", vf, "-c:v", "libvpx-vp9", "-b:v", "0", "-crf", crf_vp9,
       "-row-mt", "1", "-deadline", "good", "-cpu-used", "2", dst.with_suffix(".webm"))
    ff(*cut, "-i", src, "-an", "-vf", vf, "-c:v", "libx264", "-preset", "slow", "-crf", crf_264,
       "-profile:v", "high", "-movflags", "+faststart", dst.with_suffix(".mp4"))
    ff("-ss", ss, "-i", src, "-frames:v", "1", "-vf", vf.replace("format=yuv420p", "format=rgb24"),
       "-c:v", "libwebp", "-quality", "82", dst.with_suffix(".webp"))
    for ext in (".webm", ".mp4", ".webp"):
        print(f"  {dst.with_suffix(ext).relative_to(ROOT)}  {dst.with_suffix(ext).stat().st_size // 1024} KB")


def screens():
    """Real Unspool screens from the Play Store capture set (its example drives, so no real places)."""
    src = P / "Unspool/publishing/play-store/2026-10-25/captures"
    for name, out in [("04-lap-timing.png", "lap-timing"), ("02-route-exploration.png", "route")]:
        dst = OUT / "unspool" / f"{out}.webp"
        dst.parent.mkdir(parents=True, exist_ok=True)
        ff("-i", src / name, "-vf", "scale=600:-2:flags=lanczos", "-c:v", "libwebp", "-quality", "84", dst)
        print(f"  {dst.relative_to(ROOT)}  {dst.stat().st_size // 1024} KB")


def from_git(path, rev="64785b3"):
    """A source kept out of the published site, read back from a commit that still holds it."""
    dst = Path(tempfile.gettempdir()) / "roko-media" / Path(path).name
    if not dst.exists():
        dst.parent.mkdir(parents=True, exist_ok=True)
        dst.write_bytes(subprocess.run(["git", "-C", str(ROOT), "show", f"{rev}:{path}"],
                                       capture_output=True, check=True).stdout)
    return dst


def rash():
    # wrist footage of the watch build; crop to the dial area (portrait 534x848 source). The 9.4 MB
    # recording left the site on 4 Dec 2026, so it comes back out of git history.
    loop(from_git("assets/Race V1.mp4"), "rash/watch-race", w=480, ss=6, t=9, fps=30, crop="534:640:0:60")


def indigo():
    # The Blender light-sweep render (v12, 24 fps): the light goes once round the dial in 10 s, so the
    # clip loops whole, at its own speed. The dial fills a 1310 px circle in the 1400 px frame on a white
    # ground; the crop sits just inside it so the page's round mask shows no white edge.
    loop(P / "mechawatch/design/indigo/indigo_dial_light_sweep_v12_22deg_1400px.mp4", "watch/indigo-light",
         w=540, fps=24, crop="1300:1300:50:50")


def retro():
    loop(ROOT / "RetroTennisScreenshots/images/pronation.gif", "retro/pronation", w=240, fps=20, crop="240:240:93:0")


def timemachine():
    src = P / "Time machine/watchface/src/main/res/drawable"
    dst = ROOT / "assets/watch"
    names = ["everyday_dial", "wheel_third", "wheel_fourth", "wheel_balance", "rotor_parked", "drum_back",
             "drum_shade", "center_cap", "hand_hour", "hand_hour_shadow", "hand_minute", "hand_minute_shadow",
             "hand_second", "hand_second_shadow", "temp_needle", "temp_screw"] + [f"day_{i}" for i in range(7)]
    for n in names:
        ff("-i", src / f"{n}.png", "-c:v", "libwebp", "-quality", "86", dst / f"tm-{n.replace('_', '-')}.webp")
    ff("-i", src / "preview.png", "-vf", "scale=600:600", "-c:v", "libwebp", "-quality", "82", dst / "timemachine-still.webp")
    print("  time machine: %d layers" % len(names))


def unspool():
    """Kart session 78 (Mika, 31 Oct 2026): a public track, so the real coordinates are kept.
    Lap times beside the RaceFacer transponder reference from the log's own header."""
    f = P / "Unspool/Logs/session-78-share-mika-trimmed.csv"
    lines = f.read_text(encoding="utf-8").splitlines()
    head = {}
    for l in lines:
        if l.startswith("#") and ":" in l:
            k, v = l[1:].split(":", 1)
            head[k.strip()] = v.strip()
    rows = list(csv.DictReader(l for l in lines if not l.startswith("#")))

    def num(x):
        try:
            return float(x)
        except (TypeError, ValueError):
            return None

    pts = []
    t0 = None
    for r in rows:
        la, lo, sp = num(r["latitude"]), num(r["longitude"]), num(r["speed_kmh"])
        t = num(r["timestamp_ms"])
        if la is None or lo is None or sp is None or t is None:
            continue
        t0 = t if t0 is None else t0
        g = num(r["gps_accel_g"])
        lat_g = num(r["lateral_g"])
        lon_g = num(r["longitudinal_g"])
        pts.append([round((t - t0) / 1000, 2), round(la, 6), round(lo, 6), round(sp, 1),
                    r["lap"], None if lat_g is None else round(lat_g, 3),
                    None if lon_g is None else round(lon_g, 3), None if g is None else round(g, 3)])
    laps = [int(head[f"Lap {i} re-timed duration ms"]) for i in (1, 2, 3)]
    ref = [int(x) for x in head["Reference (RaceFacer transponder) lap ms"].split(",")]
    data = {
        "name": "Kart session, 31 Oct 2026",
        "recorded": head.get("Recorded"),
        "cols": ["t", "lat", "lon", "kmh", "lap", "latG", "lonG", "gpsG"],
        "laps": laps, "reference": ref,
        "points": pts,
    }
    dst = OUT / "unspool/kart.js"
    dst.parent.mkdir(parents=True, exist_ok=True)
    dst.write_text("window.UNSPOOL_KART=" + json.dumps(data, separators=(",", ":")) + ";\n", encoding="utf-8")
    vmax = max(p[3] for p in pts)
    print(f"  {dst.relative_to(ROOT)}  {dst.stat().st_size // 1024} KB, {len(pts)} points, {vmax} km/h max, laps {laps} vs {ref}")


def journal():
    for src, name in [("blog/cpu-cache-explained/images/soc-die-photo.png", "cpu-cache"),
                      ("blog/psu-buying-guide/images/lps-top.jpg", "psu-guide")]:
        dst = OUT / "journal" / f"{name}.webp"
        dst.parent.mkdir(parents=True, exist_ok=True)
        ff("-i", ROOT / src, "-vf", "scale='min(800,iw)':-2", "-c:v", "libwebp", "-quality", "80", dst)
        print(f"  {dst.relative_to(ROOT)}  {dst.stat().st_size // 1024} KB")


GROUPS = {"journal": journal, "screens": screens, "rash": rash, "indigo": indigo, "retro": retro,
          "timemachine": timemachine, "unspool": unspool}

if __name__ == "__main__":
    for name in sys.argv[1:] or GROUPS:
        print(name)
        GROUPS[name]()
