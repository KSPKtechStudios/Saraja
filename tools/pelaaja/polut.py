"""Polut: MakeHuman-aineisto, luuranko, välitiedostot ja valmis malli."""
import os, tempfile
REPO=os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..'))
MALLI=REPO+'/assets/models/pelaaja_rp.glb'
LUURANKO=os.environ.get('LUURANKO',MALLI)            # luuranko ja kävelyanimaatio luetaan nykyisestä mallista ja säilyvät ennallaan
MPFB=os.environ.get('MPFB','')                       # MPFB2:n data-kansio (3dobjs, targets, rigs)
TYO=os.environ.get('TYO',os.path.join(tempfile.gettempdir(),'saraja-pelaaja')); os.makedirs(TYO,exist_ok=True)
