"""Short silent clips of Maimoon writing, for the home page (D-069).

Run once on a computer with Python and ffmpeg; never in the browser:

    python scripts/clips/build-clips.py <folder with the originals as <id>.mp4> public/clips

Each clip is cut to the paper (captions and logos fall outside), sped up, made silent and stripped of
hidden data. The poster is the finished writing.
"""
import subprocess
import sys
from pathlib import Path

# name: (original, start, end, seconds on the page, cut to the paper, poster second in the original)
CLIPS = {
    'wisdom': ('874', 0.6, 16.8, 7, 'crop=558:418:74:477', 16.5),
    'awesome': ('869', 0.4, 10.6, 6, 'crop=720:540:0:240', 10.4),
    'road': ('867', 3, 44, 7, 'crop=2160:1620:0:1000', 44),
    'brush': ('866', 1, 42, 7, 'crop=1620:1215:30:742,transpose=2,crop=1215:911:0:0', 40),  # turned so the words read
}


def run(*args):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', *map(str, args)], check=True)


src, out = Path(sys.argv[1]), Path(sys.argv[2])
for name, (clip, start, end, secs, cut, poster) in CLIPS.items():
    file, size = src / f'{clip}.mp4', f'{cut},scale=640:480'
    run('-ss', start, '-to', end, '-i', file, '-an', '-map_metadata', -1, '-vf', f'{size},setpts={secs / (end - start):.5f}*PTS,fps=24', '-c:v', 'libx264', '-preset', 'slow',
        '-crf', 29, '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out / f'{name}.mp4')
    run('-ss', poster, '-i', file, '-frames:v', 1, '-map_metadata', -1, '-vf', size, '-c:v', 'libwebp', '-quality', 74, out / f'{name}.webp')
