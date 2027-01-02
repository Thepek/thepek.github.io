#!/usr/bin/env python3
"""Refresh or check the script hashes in the site's CSP meta tags.
Run from repository root: python3 security/csp.py --check
After editing HTML with an inline script: python3 security/csp.py --write path/to/index.html
Do not loosen the allowlist to silence errors. The Morocco guide intentionally uses a
different compatibility policy at present; this tool does not change it.
"""
import argparse, base64, hashlib, re, pathlib, sys
SCRIPT=re.compile(r'<script\b([^>]*)>([\s\S]*?)</script\s*>', re.I)
META=re.compile(r'<meta http-equiv="Content-Security-Policy" content="([^"]*)">',re.I)
HASH=re.compile(r"\s+'sha256-[A-Za-z0-9+/=]+'")
def refresh(s):
    m=META.search(s)
    if not m: raise ValueError("missing CSP")
    policy=m.group(1)
    d=policy.split("; ")
    pos=next(i for i,x in enumerate(d) if x.startswith("script-src "))
    if "'unsafe-inline'" in d[pos]: return s
    hashes=[]
    for a,b in SCRIPT.findall(s):
        if re.search(r'\bsrc\s*=|type=["\']application/(?:ld\+)?json',a,re.I): continue
        hashes.append("'sha256-"+base64.b64encode(hashlib.sha256(b.replace("\r\n","\n").replace("\r","\n").encode()).digest()).decode()+"'")
    d[pos]=HASH.sub("",d[pos])+(" "+" ".join(hashes) if hashes else "")
    return s[:m.start(1)]+"; ".join(d)+s[m.end(1):]
def main():
    p=argparse.ArgumentParser();g=p.add_mutually_exclusive_group(required=True)
    g.add_argument("--check",action="store_true");g.add_argument("--write",action="store_true")
    p.add_argument("paths",nargs="*");a=p.parse_args()
    paths=[pathlib.Path(x) for x in a.paths] or sorted(pathlib.Path(".").rglob("*.html"))
    bad=[]
    for x in paths:
        if ".git" in x.parts: continue
        old=x.read_text(encoding="utf-8")
        try: new=refresh(old)
        except ValueError as e: bad.append(str(x)+": "+str(e));continue
        # Source order is not significant. Preserve existing order if all hash tokens match.
        o=META.search(old).group(1);n=META.search(new).group(1)
        if sorted(o.split())==sorted(n.split()): continue
        if a.write: x.write_text(new,encoding="utf-8");print("Updated",x)
        else: bad.append(str(x)+": stale CSP hashes")
    if bad: print("\n".join(bad),file=sys.stderr);return 1
    print("CSP policy check passed");return 0
if __name__=="__main__":sys.exit(main())
