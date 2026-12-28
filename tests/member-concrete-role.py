import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent.parent/'scripts'))
from catalog_completeness import concrete_role_text
for t in ['成员 · 出处','原出道成员（KBS） · 出处','2018完整出道阵容成员','历史成员','团体成员；官方主唱未公布','团体成员（固定主副担当未核）','出道成员；具体固定担当未独立核实']:
 assert not concrete_role_text(t), t
for t in ['演唱（固定主唱职称未公布）','舞蹈与编舞构思；官方固定主副担当未公布','队长','年龄最小成员','历史演唱（1999年《Face》发行资料）','全能担当','嘻哈队','双语沟通与低音','Leader of Moon','Vocal','全员演唱定位（不设说唱担当）']:
 assert concrete_role_text(t),t
print('PASS sourced concrete duties distinct from roster membership; fixed positions may be unannounced.')
