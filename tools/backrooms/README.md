# Backrooms-video (VHS found footage)

Erillinen lyhytvideo, ei osa peliä. Kaikki – tekstuurit, tasot, hahmo, liike ja äänet – syntyy koodista.

    pip install bpy numpy scipy opencv-python-headless OpenEXR pillow
    python scene.py   ulos/backrooms.blend              # rakentaa Blender-kohtauksen
    python render.py  ulos/backrooms.blend ulos/ruudut 0 1   # Cycles, EXR-ruudut (jatkaa keskeytyneestä)
    python audio.py   ulos/aani.wav
    python vhs.py     ulos/ruudut ulos/aani.wav ulos/backrooms.mp4

`timeline.py` = kamera, valot ja ajoitus · `level.py` = pohjapiirros · `creature.py` = olento · `edit.py` = leikkaus
