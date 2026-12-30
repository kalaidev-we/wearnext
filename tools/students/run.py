from pathlib import Path
import sys
sys.path.insert(0,str(Path('tools/students').resolve()))
sys.path.insert(0,str(Path('.work/mcp').resolve()))
import addon
print(addon.BlenderMCPServer().execute_code(Path('tools/students/sculpt.py').read_text(encoding='utf-8-sig')))
