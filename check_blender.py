"""Read-only check of an opened .blend. Run via Blender with --disable-autoexec."""
import argparse
import json
import sys
from fractions import Fraction
from pathlib import Path
import bpy

def check():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('width',type=int)
    parser.add_argument('height',type=int)
    parser.add_argument('fps',type=Fraction)
    parser.add_argument('first',type=int)
    parser.add_argument('last',type=int)
    parser.add_argument('--packed-audio',action='store_true')
    parser.add_argument('--track',action='append',default=[],help='Object expected to move across the samples. Repeatable.')
    parser.add_argument('--frames',nargs='+',type=int)
    args = parser.parse_args(sys.argv[sys.argv.index('--')+1:])
    scene = bpy.context.scene
    r = scene.render
    issues = []
    def require(ok,reason):
        if not ok: issues.append(reason)
    width,height = [v*r.resolution_percentage//100 for v in (r.resolution_x,r.resolution_y)]
    fps = r.fps/r.fps_base
    require(bool(bpy.data.filepath),'No saved scene open')
    require((width,height)==(args.width,args.height),'Effective output size differs')
    require(abs(r.pixel_aspect_x-r.pixel_aspect_y)<1e-6,'Non-square pixels')
    require(not r.use_border,'Render border is active')
    require(abs(fps-float(args.fps))<1e-4,'Frame rate differs')
    require((scene.frame_start,scene.frame_end,scene.frame_step)==(args.first,args.last,1),'Frame range or step differs')
    points = sorted(set(args.frames or [args.first,(args.first+args.last)//2,args.last]))
    require(all(args.first<=f<=args.last for f in points),'Sample outside requested range')
    transforms = {name:set() for name in args.track}
    cameras = {}
    current = scene.frame_current
    try:
        for f in points:
            scene.frame_set(f)
            graph = bpy.context.evaluated_depsgraph_get()
            if scene.camera is None or scene.camera.type!='CAMERA':
                issues.append(f'No camera at {f}')
            else:
                c = scene.camera.evaluated_get(graph)
                cameras[f] = [c.name, c.data.type, round(c.data.lens,3)]
            for name,poses in transforms.items():
                if name not in scene.objects:
                    issues.append(f'Missing object {name}')
                    continue
                ob = scene.objects[name].evaluated_get(graph)
                poses.add(tuple(round(x,6) for row in ob.matrix_world for x in row))
    finally:
        scene.frame_set(current)
    for name,poses in transforms.items():
        require(len(poses)>1, f'{name} has no transform change across sampled frames')
    editor=scene.sequence_editor
    strips = getattr(editor,'strips_all',getattr(editor,'sequences_all',[])) if editor else []
    sounds = [st for st in strips if st.type=='SOUND' and not st.mute and st.sound]
    if args.packed_audio:
        require(bool(sounds) and all(st.sound.packed_file for st in sounds),'Expected packed sequencer sound')
    print('SCENE_QA',json.dumps(dict(file=Path(bpy.data.filepath).name,blender=bpy.app.version_string,
        resolution=[width,height],fps=fps,first=scene.frame_start,last=scene.frame_end,
        engine=r.engine,cameras=cameras,transforms={n:len(v) for n,v in transforms.items()},
        audio=[dict(name=st.name,packed=bool(st.sound.packed_file),start=st.frame_final_start,
                    end_exclusive=st.frame_final_end) for st in sounds],issues=sorted(set(issues)))))
    if issues: raise ValueError('Scene check failed. See SCENE_QA above.')

check()