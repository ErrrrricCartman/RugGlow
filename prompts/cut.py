# Cuts the painted cleaner into the pieces that ui/worker.js puts together. Usage: python cut.py <icons dir>
import sys,numpy as np
from PIL import Image
A=sys.argv[1]+'/'
base=Image.open('out/worker_base.png').convert('RGBA');sheet=Image.open('out/worker_parts.png').convert('RGBA');front=Image.open('out/worker_front.png').convert('RGBA')
def clean(i):i.putalpha(i.getchannel('A').point(lambda v:0 if v<40 else v));return i
def save(i,box,k,name):
    i=clean(i.crop(box));i=i.resize((round(i.width*k),round(i.height*k)),Image.LANCZOS);i.save(A+name+'.webp',quality=88,method=6);print(name,box,i.size)
a=np.array(base).astype(float);y=np.arange(1536)[:,None];x=np.arange(1024)[None,:]
def part(m):
    b=a.copy();b[...,3]*=np.clip(m,0,1);return Image.fromarray(b.astype('uint8'))
save(part((1024-y)/18*np.ones_like(x)),(204,4,784,1030),.5,'wk_body')
save(part((y>=965)*(x<490)*1.),(270,960,494,1500),.5,'wk_legl')
save(part((y>=965)*(x>=484)*1.),(480,960,704,1500),.5,'wk_legr')
save(sheet,(100,56,514,482),.62,'wk_head')
save(sheet,(546,64,980,482),.62,'wk_side')
save(front,(36,52,892,1526),.42,'wk_front')
