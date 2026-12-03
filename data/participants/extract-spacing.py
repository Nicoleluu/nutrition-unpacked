"""Recover rank-label centers from archived screenshots, never infer nutrient guesses.
Run with a Python environment providing Pillow and NumPy, from repository root.
"""
from pathlib import Path
import json
import numpy as np
from PIL import Image
ROOT=Path(__file__).resolve().parents[4]
SRC=ROOT/'nutrition-exploration/research/participant-responses'
SITE=Path(__file__).resolve().parents[2]
records=[r for p in sorted(SRC.glob('batch-??-rankings.json')) for r in json.loads(p.read_text())['records']]
ref=json.loads((SITE/'data/chapter-02.json').read_text())
foods={f['display_name']:f for g in ref['groups'].values() for f in g['foods']}
fields={'Calories':('energy_kcal_per_100g','kcal'),'Protein':('protein_g_per_100g','g'),'Fiber':('fiber_g_per_100g','g')}
tasks=[]
for c,t in enumerate(records[0]['rankings']):
 field,unit=fields[t['metric']]; names=t['ranking_highest_to_lowest']; vals=[foods[n][field] for n in names]
 tasks.append({'category':t['category'],'metric':t['metric'],'unit':unit,'foods':[{'id':foods[n]['id'],'name':n,'value':foods[n][field],'actual':round(100*(foods[n][field]-min(vals))/(max(vals)-min(vals)),3),'source':foods[n]['source_url'],'responses':[]} for n in names]})
for r in records:
 a=np.array(Image.open(SRC/r['archived_source']).convert('RGB'));assert a.shape[:2]==(1392,1846)
 for c,x in enumerate([94,377,672,955,1250,1533]):
  mask=np.all(a[310:,x:x+45]==[153,142,128],axis=2)
  ys=np.where(mask.any(axis=1))[0]+310
  gs=[g for g in np.split(ys,np.where(np.diff(ys)>4)[0]+1) if len(g)>3]
  centers=[float((g.min()+g.max())/2) for g in gs]
  # R012–R014: ranks 1 and 2 share y=355.5, with separate x positions.
  if r['record_id'] in ['R012','R013','R014'] and c==4:
   assert centers[0]==355.5 and len(centers)==4
   xx=np.where(mask[39:53].any(axis=0))[0]
   assert len(np.split(xx,np.where(np.diff(xx)>5)[0]+1))==2
   centers.insert(0,centers[0])
  assert len(centers)==5,(r['record_id'],c,centers)
  for rank,(n,y) in enumerate(zip(r['rankings'][c]['ranking_highest_to_lowest'],centers),1):
   f=next(f for f in tasks[c]['foods'] if f['name']==n)
   f['responses'].append({'record':r['record_id'],'rank':rank,'y_px':y,'position':round(100*(max(centers)-y)/(max(centers)-min(centers)),3)})
assert all(len(f['responses'])==30 for t in tasks for f in t['foods'])
out={'n':30,'method':'Each column is independently min-max normalized: 100*(bottomY-y)/(bottomY-topY). Reference values use the same min-max operation across the five foods. These positions preserve relative spacing, not nutrient estimates or ratios. Endpoints are forced to 0 and 100; agreement there is not evidence of accurate magnitude estimation.','provenance':'30 user-supplied screenshots; ranks transcribed previously; y coordinates recovered from gray rank-label pixel bounds. About ±1 px extraction precision. Three tied top positions retained. User reports 30 participants; independence and recruitment not verified.','tasks':tasks}
(SITE/'data/participant-spacing.json').write_text(json.dumps(out,indent=2)+'\n')
print('Validated 30 records, 180 columns, 900 positions; three tied pairs preserved.')
