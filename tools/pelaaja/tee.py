"""Pelaajan perusukko: MakeHuman-pohja (CC0) -> low poly -vartalo + alushousut + tukka -> pikselitekstuurit -> assets/models/pelaaja_rp.glb

Käyttö:
  python3 -m venv .venv && .venv/bin/pip install bpy pillow numpy
  pip download anny==0.6.2 --no-deps && unzip anny-*.whl -d anny      # sisältää MPFB2:n CC0-aineiston
  MPFB=anny/anny/data/mpfb2 .venv/bin/python tools/pelaaja/tee.py

Vaiheet:
  ryhti.py   luurangon mittasuhteet ja kävelyanimaation ryhti (vain kerran, tulos on merkitty malliin)
  low.py     MakeHuman-muodon (shape.py) puolikas karsitaan osittaisella pinta-alatavoitteella (decim.py)
  mirror.py  peilaus ja sovitus pelin luurankoon (fit.py, skel.py)
  layout.py  UV-saarekkeet (uvs.py), piilopinnat pois, silmät
  paint.py   ihon ja alushousujen (pants.py) pikselimaalaus, perustukka (tukka.py), painot (weights.py), särmikäs varjostus, GLB (glbout.py)
  reidet.py  sisäreidet erilleen ja reisien yläpää umpeen boksereiden sisälle
Tekstuurit tallentuvat myös PNG-kuvina tähän kansioon (iho.png, alushousut.png, tukka_kuva.png) ja sängen värimaski (tukka.png).
"""
import os, shutil, subprocess, sys
from polut import *; from ryhti import oikaise
if not os.path.isdir(MPFB+'/targets'): sys.exit('Aseta MPFB osoittamaan MPFB2:n data-kansioon (ks. ohje tiedoston alussa).')
K=os.path.dirname(os.path.abspath(__file__)); kopio=TYO+'/luuranko.glb'; oikaise(LUURANKO,kopio)
env={**os.environ,'LUURANKO':kopio,'MPFB':os.path.abspath(MPFB),'TYO':TYO,'PYTHONDONTWRITEBYTECODE':'1'}
for v in('low.py','mirror.py','layout.py','paint.py'): print('==',v,flush=True); subprocess.run([sys.executable,v],cwd=K,env=env,check=True)
for n in('iho.png','alushousut.png','tukka.png','tukka_kuva.png'): shutil.copy(f'{TYO}/{n}',K)
subprocess.run([sys.executable,'reidet.py'],cwd=K,check=True)
