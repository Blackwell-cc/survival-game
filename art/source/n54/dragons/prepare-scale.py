"""Historical empty guide superseded by actual dragon compositor."""
import runpy
from pathlib import Path
runpy.run_path(str(Path(__file__).with_name('build-dragon-previews.py')),run_name='__main__')
