import sqlite3, sys
from pathlib import Path

db = sqlite3.connect(r".thoth/brain.db")
db.row_factory = sqlite3.Row
row = db.execute("select * from runs where id=1").fetchone()
prompt = row["prompt"]
out = Path(".thoth/worktrees/T1/.thoth/scratch/brief-R1.md")
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(prompt, encoding="utf-8")
print("prompt chars:", len(prompt), "->", out)
print(prompt[:3000])
print("...")
print(prompt[-1500:])
