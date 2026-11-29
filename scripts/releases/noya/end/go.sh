# make.py + the shot -> end-app.jpg
cd "$(dirname "$0")" && python make.py && node "$1" "C:/workspace/BoostMind/scripts/releases/noya/end/end.html" out.png 1080 1920 && python -c "
from PIL import Image
Image.open('out.png').convert('RGB').save('end-app.jpg',quality=95)" && rm -f out.png
