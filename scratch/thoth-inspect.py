import sqlite3, sys

db = sqlite3.connect(r".thoth/brain.db")
db.row_factory = sqlite3.Row
tables = [r[0] for r in db.execute("select name from sqlite_master where type='table'")]
print("tables:", tables)
for t in tables:
    print("==", t)
    for r in db.execute(f"select * from {t} order by rowid desc limit 5"):
        d = dict(r)
        for k, v in list(d.items()):
            if isinstance(v, str) and len(v) > 600:
                d[k] = v[:600] + "..."
        print(d)
