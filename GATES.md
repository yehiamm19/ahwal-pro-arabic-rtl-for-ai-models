# Gates: extension performance and gemini fix

OWNS: assets/js/content.js, assets/js/bidi-engine.js, assets/css/output.css, scripts/verify-extension.mjs

Scope: Extension loads without syntax errors, Gemini uses safe text-only processing, engine remains fast and correct.

- [x] G1: JavaScript syntax valid
  CHECK: node scripts/verify-extension.mjs
  EXPECT: extension verification passed
  EVIDENCE: automatic-evidence=v1; definition-sha256=2dcd6db1b586c6a8abdff090b72861cdd1a2cf1f4d9eb926f116dc4961b31da7; exit=0; EXPECT=matched; output-sha256=a746dec08bc1bd6f531b4c99fbca195f5524872d1f26ec5c515a973185b176fa; output-bytes=30; shell=C:\Windows\system32\cmd.exe; cwd=C:\Users\yehia moh\Downloads\Compressed\الاحول - RTL ai models - by yehia; path=ca521705a1b5/40 entries

- [x] G2: bidi-engine isBlockTarget present and Gemini processGemini not called
  CHECK: node -e "const fs=require('fs');const b=fs.readFileSync('assets/js/bidi-engine.js','utf8');const c=fs.readFileSync('assets/js/content.js','utf8');if(!b.includes('function isBlockTarget'))process.exit(1);if(c.includes('processGemini();'))process.exit(1);console.log('ok')"
  EXPECT: ok
  EVIDENCE: automatic-evidence=v1; definition-sha256=b5b11140a3a208543814c7f87779a1c409025071608d17dd05b795e02b8515d4; exit=0; EXPECT=matched; output-sha256=dc51b8c96c2d745df3bd5590d990230a482fd247123599548e0632fdbf97fc22; output-bytes=3; shell=C:\Windows\system32\cmd.exe; cwd=C:\Users\yehia moh\Downloads\Compressed\الاحول - RTL ai models - by yehia; path=ca521705a1b5/40 entries
