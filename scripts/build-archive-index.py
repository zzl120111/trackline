"""Build a portable read-only index in the GitHub runner's temp directory."""
import hashlib, json, os, sqlite3, subprocess
from pathlib import Path

if os.environ.get("GITHUB_ACTIONS") != "true" or os.environ.get("RUNNER_ENVIRONMENT") != "github-hosted":
    raise SystemExit("This index is built only on GitHub-hosted runners.")
out = Path(os.environ["RUNNER_TEMP"]) / "trackline.sqlite"
if out.exists():
    raise SystemExit("Unexpected existing database")
sha = os.environ["GITHUB_SHA"]
files = set(subprocess.check_output(["git","ls-tree","-r","--name-only","HEAD"], text=True).splitlines())
def js(path):
    return json.loads(Path(path).read_text("utf8").split("=",1)[1].strip().rstrip(";"))
def dump(x):
    return json.dumps(x, ensure_ascii=False, separators=(",",":"))
def read(p):
    return json.loads(Path(p).read_text("utf8"))

db = sqlite3.connect(out)
sql = db.execute
db.executescript("""
PRAGMA foreign_keys=ON;
PRAGMA user_version=1;
CREATE TABLE build(commit_sha TEXT PRIMARY KEY, schema_version INTEGER);
CREATE TABLE profiles(id TEXT PRIMARY KEY, name TEXT, kind TEXT, group_name TEXT, aliases TEXT, catalog TEXT, details TEXT);
CREATE TABLE editions(id INTEGER PRIMARY KEY, catalog TEXT NOT NULL, route TEXT, title TEXT, date TEXT, credit TEXT, source TEXT, state TEXT, details TEXT);
CREATE TABLE tracks(id INTEGER PRIMARY KEY, edition INTEGER REFERENCES editions(id), route TEXT, title TEXT, credit TEXT, disc, position, url TEXT, kind TEXT, languages TEXT, language_source TEXT, details TEXT);
CREATE TABLE assets(path TEXT PRIMARY KEY, sha256 TEXT, in_repo INTEGER);
CREATE TABLE images(id INTEGER PRIMARY KEY, profile TEXT REFERENCES profiles(id), edition INTEGER REFERENCES editions(id), track INTEGER REFERENCES tracks(id), role TEXT, label TEXT, path TEXT REFERENCES assets(path), url TEXT, source TEXT, width INTEGER, height INTEGER, verdict TEXT, credit TEXT, license TEXT, license_url TEXT, details TEXT);
CREATE TABLE metadata(section TEXT, item_key TEXT, details TEXT);
CREATE INDEX edition_route ON editions(catalog,route);
CREATE INDEX edition_title ON editions(title);
CREATE INDEX track_title ON tracks(title);
CREATE INDEX track_edition ON tracks(edition,route);
CREATE INDEX image_profile ON images(profile,role);
CREATE INDEX image_edition ON images(edition,role);
CREATE INDEX image_track ON images(track);
CREATE INDEX file_hash ON assets(sha256);
CREATE INDEX profile_catalog ON profiles(catalog);
CREATE VIEW duplicate_files AS SELECT sha256,count(*) AS paths FROM assets WHERE sha256 IS NOT NULL GROUP BY sha256 HAVING count(*)>1;
CREATE VIEW media_originals AS
SELECT profile, id AS image_id, json_extract(details, '$.repoDisplay.url') AS url,
       json_extract(details, '$.repoDisplay.sha256') AS sha256, width, height, credit, license, license_url, source
FROM images
WHERE json_extract(details, '$.repoDisplay.kind')='native-original'
AND json_extract(details, '$.repoDisplay.httpStatus')=200
AND json_extract(details, '$.repoDisplay.sha256')=json_extract(details, '$.sourceSha256')
AND json_extract(details, '$.repoDisplay.url') LIKE 'https://raw.githubusercontent.com/zzl120111/trackline-media-photos/%';
CREATE VIEW missing_assets AS SELECT path FROM assets WHERE in_repo=0;
""")
sql("INSERT INTO build VALUES(?,1)",(sha,))
# The Pages build and this job share the same validated assembly procedure.
split_assets = {}
manifest = Path("assets/artist-photo-source-parts/manifest.json")
if str(manifest) in files:
    for entry in read(manifest)["originals"]:
        item = Path(entry["path"])
        if item.parent != Path("assets/artist-photos") or item.is_symlink():
            raise ValueError("Invalid archive image path")
        if item.is_file() and item.stat().st_size == entry["bytes"] and hashlib.sha256(item.read_bytes()).hexdigest() == entry["sha256"]:
            split_assets[str(item)] = entry["sha256"]

def image(x,role,profile=None,edition=None,track=None,label=None):
    if not isinstance(x,dict) or not x:return
    path=x.get("localPath") or None
    if path:
        sql("INSERT OR IGNORE INTO assets VALUES(?,?,?)",(path,x.get("localSha256") or x.get("sha256"),int(path in files or (path in split_assets and split_assets[path]==x.get("localSha256")) )))
    review=x.get("clarityReview") or {}
    verdict="excluded" if x.get("qualityExcluded") or x.get("nonOriginalDerivative") else review.get("verdict")
    sql("INSERT INTO images VALUES(NULL,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
        (profile,edition,track,role,label or x.get("variantLabel"),path,x.get("url") or x.get("rawUrl"),x.get("source") or x.get("page"),x.get("localW") or x.get("w"),x.get("localH") or x.get("h"),verdict,x.get("credit"),x.get("license"),x.get("licenseUrl"),dump(x)))
md=js("metadata-data.js")
root={p["id"]:p for p in js("artists/catalog.js")}
members={"member-"+p[0]:p for p in js("artists/member-search.js")}
links=read("artists/member-catalogs.json")["members"]
profiles=set(root)|{Path(p).stem for p in files if p.startswith("artists/member-") and p.endswith(".html") and p.count("/")==1}
for key in sorted(profiles):
    artist=root.get(key,{})
    member=members.get(key,[key,key,None,None,[]])
    m=md["artists"].get(key,{})
    cat=links.get(key,key.removeprefix("artist-"))
    if not isinstance(cat,str) or "releases/"+cat+".json" not in files:cat=None
    sql("INSERT INTO profiles VALUES(?,?,?,?,?,?,?)",(key,artist.get("name") or member[1],"artist" if key in root else "member",member[3],dump(artist.get("find") or member[2:]),cat,dump(m)))
    seen=set()
    for x in [m.get("photo"),*m.get("photos",[])]:
        if not x or dump(x) in seen:continue
        seen.add(dump(x))
        image(x,"portrait",profile=key)
    for field,role in [("logos","logo"),("lightsticks","lightstick")]:
        for entry in m.get(field,[]):
            for x in entry.get("images",[]):image(x,role,profile=key,label=entry.get("name"))
for section,entries in md.items():
    if section=="artists":continue
    rows=entries.items() if isinstance(entries,dict) else enumerate(entries)
    db.executemany("INSERT INTO metadata VALUES(?,?,?)",((section,str(k),dump(v)) for k,v in rows))
for file in sorted(Path("releases").glob("*.json")):
    for r in read(file).get("releases",[]):
        state=next((k for k in ("identityExcluded","identityPending","videoOnly") if r.get(k)),"listed")
        eid=sql("INSERT INTO editions VALUES(NULL,?,?,?,?,?,?,?,?)",(file.stem,r.get("routeId"),r.get("title"),r.get("date"),r.get("credit"),r.get("source"),state,dump({k:v for k,v in r.items() if k!="tracks"}))).lastrowid
        image(r.get("cover"),"cover",edition=eid)
        for x in r.get("coverVariants",[]):image(x,"variant",edition=eid)
        for x in [r.get("previousCover"),*r.get("previousCovers",[])]:image(x,"historical",edition=eid)
        for t in r.get("tracks",[]):
            lang=t.get("trackLanguage") or {}
            tid=sql("INSERT INTO tracks VALUES(NULL,?,?,?,?,?,?,?,?,?,?,?)",(eid,t.get("routeId"),t.get("title"),t.get("credit"),t.get("disc"),t.get("number"),t.get("url"),lang.get("kind"),dump(lang.get("codes")) if lang else None,lang.get("source"),dump(t))).lastrowid
            image(t.get("cover"),"track",edition=eid,track=tid)
db.commit()
counts={k:sql("SELECT count(*) FROM "+k).fetchone()[0] for k in ["profiles","editions","tracks","images","assets","missing_assets","duplicate_files","media_originals"]}
print(counts,flush=True)
if min(counts[k] for k in ("profiles","editions","tracks","assets"))<1:raise ValueError("Incomplete checkout")
if sql("PRAGMA integrity_check").fetchall()!=[("ok",)] or sql("PRAGMA foreign_key_check").fetchone():raise ValueError("Integrity error")
db.close()
report={"source":sha,"schema":1,"counts":counts,"integrity":"ok","file":out.name,"bytes":out.stat().st_size,"sha256":hashlib.sha256(out.read_bytes()).hexdigest()}
out.with_suffix(".json").write_text(json.dumps(report,indent=2)+"\n",encoding="utf8")
print(report)
