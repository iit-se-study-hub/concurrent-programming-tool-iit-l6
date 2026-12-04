import re,sys
sys.stdout.reconfigure(encoding='utf-8')
for spec in sys.argv[1:]:
  k,rng=spec.split(':'); a,b=(rng.split('-')+[rng])[:2]
  t=open('text/'+k+'.txt',encoding='utf8').read()
  pages=re.split(r'\n=== (\w+-\d+) ===\n',t)
  for i in range(1,len(pages),2):
    n=int(pages[i].split('-')[1])
    if int(a)<=n<=int(b):
      body=re.sub(r'[ \t]+',' ',pages[i+1]); body=re.sub(r'\n\s*\n+','\n',body)
      print('=== '+pages[i]+'\n'+body.strip())
