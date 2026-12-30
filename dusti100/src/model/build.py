"""Usage: STAGE=_stage/master LOD=0 python src/model/build.py"""
import sys,os
import geo,arch,portico,crown,plinth,somoni
from geo import *
base=[arch,portico,crown,plinth,somoni]
for module in base:
 print('Generating',module.__name__,flush=True)
 module.make()
if 'STUDY' in os.environ:
 group('01 | Square')
 box('Temporary datum','Paving',(0,0,-.17),(100,100,.34))
finish()
