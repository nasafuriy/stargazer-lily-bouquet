"""Generate the butterfly's screen-space guide from the 60 fps Reel.
Usage: python track.py input.mp4  (requires ffmpeg and numpy)
The browser reads just the coordinates, never the video.
"""
import json
import subprocess
import sys
from pathlib import Path
import numpy as np

def measure(filename):
    command = ['ffmpeg','-v','error','-i',filename,'-vf',
               'fps=60,scale=1080:1920,crop=1030:1080:24:80,scale=412:432',
               '-pix_fmt','rgb24','-f','rawvideo','-']
    frames = []
    with subprocess.Popen(command, stdout=subprocess.PIPE) as reader:
        while True:
            raw = reader.stdout.read(412*432*3)
            if not raw:
                break
            rgb = np.frombuffer(raw,np.uint8).reshape(432,412,3)
            r,g,b = rgb.astype('int16').transpose(2,0,1)
            y,x = np.where((b>120)&(b-r>68)&(g>44)&(g-r>13))
            if len(x)<12:
                frames.append([np.nan,np.nan])
                continue
            frames.append([np.percentile(z,[2,98]).mean() for z in (x,y)])
    if reader.returncode or len(frames)<890:
        raise ValueError("Expected the 15 second portrait clip")
    return np.array(frames)

def guide(frames):
    # Ignore partial silhouettes as the butterfly passes behind the petals
    # and then flies out of frame during the close-up.
    corrections = {0:(68,318), 27:(74,124),28:(61,119),29:(53,117),
                   30:(56,124),31:(69,134),32:(83,138),70:(388,117),
                   71:(397,127),72:(406,143),73:(412,149),74:(417,153),
                   75:(421,163),76:(422,165),77:(423,161),78:(425,159),
                   79:(425,154),80:(424,144),81:(424,134),82:(422,126),
                   83:(420,114),84:(416,105),85:(411,97),86:(405,90),
                   87:(399,85),88:(390,81),89:(380,80),90:(371,78)}
    points=[]
    for i in range(151):
        sample=frames[max(0,6*i-5):6*i+6]
        center=corrections.get(i,np.nanmedian(sample,axis=0))
        points.append(np.round(center,1).tolist())
    return points

if __name__=='__main__':
    track=guide(measure(sys.argv[1]))
    Path(__file__).with_name('track.js').write_text(
        '// Screen positions in a 412 x 432 viewport at 10 Hz.\nconst flightGuide='+
        json.dumps(track,separators=(',',':'),allow_nan=False)+';\n',encoding='utf8')
