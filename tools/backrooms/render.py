"""python render.py kohtaus.blend ulos_kansio osa osia [ruutu,ruutu,...]  -- ohittaa valmiit ruudut"""
import os, sys, time
import bpy
blend, out, k, n = sys.argv[1], os.path.abspath(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4])
bpy.ops.wm.open_mainfile(filepath=os.path.abspath(blend)); S = bpy.context.scene; R = S.render
os.makedirs(out, exist_ok=True); R.threads_mode = 'FIXED'; R.threads = max(1, os.cpu_count() // n)
fr = [int(x) for x in sys.argv[5].split(',')] if len(sys.argv) > 5 else range(S.frame_start, S.frame_end + 1)
# karkeasta tiheään: ensin joka 8. ruutu, jotta liikkeen voi tarkistaa heti
fr = sorted(fr, key=lambda f: ([0, 4, 2, 6, 1, 5, 3, 7].index(f % 8), f))
for f in fr[k::n]:
    p = os.path.join(out, f'{f:05d}.exr')
    if os.path.exists(p): continue
    t = time.time(); S.frame_set(f); R.filepath = p[:-4] + f'.tmp{k}.exr'; bpy.ops.render.render(write_still=True); os.replace(R.filepath, p)
    print(f'ruutu {f} {time.time() - t:.2f}s', flush=True)
