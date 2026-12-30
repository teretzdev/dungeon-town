import sqlite3, json, sys

frag = sys.argv[1] if len(sys.argv) > 1 else "146265b"
n = int(sys.argv[2]) if len(sys.argv) > 2 else 8
path = r"C:/Users/Owner/AppData/Local/hermes/state.db"
con = sqlite3.connect(f"file:{path}?mode=ro", uri=True, timeout=10)
con.row_factory = sqlite3.Row
row = con.execute("select session_id from messages where session_id like ? limit 1", (f"%{frag}%",)).fetchone()
if not row:
    print("session not found:", frag)
    raise SystemExit
sid = row[0]
print("session:", sid)
rows = list(con.execute("select id, role, tool_name, tool_calls, substr(content,1,700) as c, substr(reasoning,1,300) as r from messages where session_id=? order by id desc limit ?", (sid, n)))
for m in reversed(rows):
    tc = m["tool_calls"] or ""
    arg = ""
    if tc:
        try:
            j = json.loads(tc)
            for call in j:
                fn = call["function"]
                a = fn["arguments"]
                if len(a) > 300:
                    a = a[:300] + "...[" + str(len(a)) + "]"
                arg += fn["name"] + " " + a + " || "
        except Exception:
            arg = tc[:400]
    print(f"--- [{m['id']}] {m['role']} {m['tool_name'] or ''}")
    if arg:
        print("CALL:", arg.replace("\\n", " ")[:520])
    if m["c"]:
        print("CONTENT:", m["c"].replace("\n", " ")[:400])
    if m["r"]:
        print("THINK:", m["r"].replace("\n", " ")[:200])
