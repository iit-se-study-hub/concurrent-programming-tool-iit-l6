import re,sys
sys.stdout.reconfigure(encoding='utf-8')
for k in sys.argv[1:]:
  t=open(k+'.txt',encoding='utf8').read()
  pages=re.split(r'\n=== (\w+-\d+) ===\n',t)
  print('##',pages[0].strip()[:90])
  for i in range(1,len(pages),2):
    lines=[l.strip() for l in pages[i+1].split('\n') if len(l.strip())>3 and not l.strip().startswith(('//','}','{'))]
    print(pages[i], ' | '.join(lines[:3])[:150])
