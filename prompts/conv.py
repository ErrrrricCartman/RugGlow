# Turns the generated PNGs in out/ into the WebP files under art/. Usage: python conv.py <art dir> [rug quality]
import os,sys,glob
from PIL import Image,ImageEnhance
A=sys.argv[1]+'/';Q=int(sys.argv[2]) if len(sys.argv)>2 else 60
for d in('rugs','thumbs','icons','tex'):os.makedirs(A+d,exist_ok=True)
CUR={f'cur{i}' for i in range(9)}|{'bottop','cur_twin'}
SMALL={'clump','paw','leaf0','leaf1','leaf2','leaf3'}
TEX={'plant':(700,82),'linen':(640,82)}
def fit(im,w,h,bottom=False):
    a=im.getchannel('A').point(lambda v:255 if v>12 else 0);b=a.getbbox();im=im.crop(b)
    k=min((w-6)/im.width,(h-6)/im.height);im=im.resize((max(1,round(im.width*k)),max(1,round(im.height*k))),Image.LANCZOS)
    c=Image.new('RGBA',(w,h));c.paste(im,((w-im.width)//2,(h-3-im.height) if bottom else (h-im.height)//2));return c
def corners(im):return max(im.getpixel(p)[3] for p in((0,0),(im.width-1,0),(0,im.height-1),(im.width-1,im.height-1)))
for f in sorted(glob.glob('out/*.png')):
    n=os.path.basename(f)[:-4]
    if 'retry' in n:continue
    im=Image.open(f)
    if n.startswith('rug'):
        im=im.convert('RGB');im=im.crop((9,6,im.width-9,im.height-6)).resize((1536,1024),Image.LANCZOS)
        im.save(A+f'rugs/{n[3:]}.webp',quality=Q,method=6);im.resize((480,320),Image.LANCZOS).save(A+f'thumbs/{n[3:]}.webp',quality=46,method=6);continue
    if n.startswith(('table_','wall_','floor','tex_')):
        # The panelling of this wall is too dark for the captions, so only the plaster above it is used.
        if n=='wall_2':im=im.crop((0,0,1050,700))
        im=im.convert('RGB');w=1600 if n[0] in'tw' and not n.startswith('tex_') else 1200
        if n=='tex_slab':im=im.resize((300,300),Image.LANCZOS)
        else:im=im.resize((w,round(w*im.height/im.width)),Image.LANCZOS)
        if n=='tex_slab':im=ImageEnhance.Brightness(ImageEnhance.Color(im).enhance(1.05)).enhance(.68)
        if n=='table_oak':im=ImageEnhance.Brightness(ImageEnhance.Color(im).enhance(.7)).enhance(1.12)
        if n=='table_felt':im=ImageEnhance.Brightness(ImageEnhance.Color(im).enhance(.62)).enhance(2.1)
        im.save(A+f'tex/{n}.webp',quality=70,method=6);continue
    im=im.convert('RGBA');im.putalpha(im.getchannel('A').point(lambda v:0 if v<40 else v))
    if corners(im)>0:print('corner alpha',n,corners(im))
    # Mud crusts are toned down to the colour of the crumbs around them.
    if n.startswith('slab'):
        a=im.getchannel('A');im=ImageEnhance.Brightness(ImageEnhance.Color(im.convert('RGB')).enhance(.5)).enhance(.66);im.putalpha(a)
        fit(im,300,300).save(A+f'tex/{n}.webp',quality=82,method=6);continue
    # The fringe is a tile: cut to the threads at the sides, full height so it repeats.
    if n=='fringe':
        b=im.getchannel('A').point(lambda v:255 if v>60 else 0).getbbox();im=im.crop((b[0],0,b[2],im.height));w=120
        im.resize((w,round(w*im.height/im.width)),Image.LANCZOS).save(A+'tex/fringe.webp',quality=86,method=6);continue
    if n in TEX:fit(im,TEX[n][0],TEX[n][0]).save(A+f'tex/{n}.webp',quality=TEX[n][1],method=6)
    elif n.startswith('roll') or n=='splat':fit(im,440,200).save(A+f'icons/{n}.webp',quality=84,method=6)
    elif n in CUR:
        b=im.getchannel('A').point(lambda v:255 if v>12 else 0).getbbox();im=im.crop(b);k=420/max(im.size)
        im.resize((round(im.width*k),round(im.height*k)),Image.LANCZOS).save(A+f'icons/{n}.webp',quality=86,method=6)
    elif n in SMALL:fit(im,160,160).save(A+f'icons/{n}.webp',quality=84,method=6)
    elif n.startswith(('nav_','ui_','coin')):fit(im,128,128).save(A+f'icons/{n}.webp',quality=88,method=6)
    else:fit(im,256,256,not n.startswith(('tool','logo'))).save(A+f'icons/{n}.webp',quality=86,method=6)
for d in('rugs','thumbs','icons','tex'):
    z=[os.path.getsize(x) for x in glob.glob(A+d+'/*')];print(d,len(z),sum(z)//1024,'KB max',max(z or [0])//1024)
