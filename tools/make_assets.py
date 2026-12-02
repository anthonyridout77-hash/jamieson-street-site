"""Build site images from the DA design report and the sales-kit floor plans."""
import subprocess, sys, tempfile, os
from PIL import Image, ImageDraw, ImageChops
DR='/mnt/project-files/Appendix C - Architectural Design Report.pdf'
KIT='/mnt/project-files/sales-kit/02-Jamieson-St-Floor-Plans-DRAFT.pdf'
OUT='assets'
# page -> (name, crop box as fractions x0,y0,x1,y1)
RENDERS={41:('hero',(0.167,0,0.943,1)),40:('street',(0.167,0,0.943,1)),42:('garden',(0.167,0,0.943,1)),
         43:('entry',(0.0,0,0.943,1)),24:('massing',(0.04,0.37,0.50,0.745)),  # elevation drawing only; reference photo excluded
         1:('cover',(0.507,0,1.0,0.885)),29:('south',(0.0,0.20,0.94,0.815)),
         4:('aerial',(0.0,0.182,0.937,0.893))}  # p4 oblique aerial: site outlined, river and CBD beyond
# p33 material palette: six photo tiles (x0,x1 as page fractions), shared y band
MATS=[('brick',0.0,0.175),('concrete',0.176,0.360),('batten',0.362,0.519),('perf',0.522,0.671),('glass',0.674,0.828),('board',0.831,0.94)]
IDS=['G01','101','102','103','201','202','203']
def page(pdf,n,dpi,tmp):
    base=os.path.join(tmp,f'p{n}')
    subprocess.run(['pdftoppm','-r',str(dpi),'-png','-f',str(n),'-l',str(n),'-singlefile',pdf,base],check=True)
    return Image.open(base+'.png').convert('RGB')
def save(im,stem,w,q=80):
    im=im.resize((w,round(im.height*w/im.width)),Image.LANCZOS) if im.width>w else im
    im.save(f'{OUT}/{stem}.webp','WEBP',quality=q); im.save(f'{OUT}/{stem}.jpg','JPEG',quality=min(q,70) if w>=1600 else q,optimize=True,progressive=True)
def fade(im):
    # Neutral (pure black) fade baked into the hero so white type reads without a CSS overlay.
    W,H=im.size; m=Image.new('L',(1,H))
    for y in range(H):
        t=y/H; top=max(0,(0.22-t)/0.22)*0.55; bot=max(0,(t-0.42)/0.58)**1.4*0.78
        m.putpixel((0,y),int(255*max(top,bot)))
    return Image.composite(Image.new('RGB',im.size,(0,0,0)),im,m.resize(im.size))
def whiten(im):
    # Turn the kit page's tinted margin white (floor plans sit on white), then trim to the drawing.
    bg=im.getpixel((2,2)); W,H=im.size
    close=lambda p:sum(abs(a-b) for a,b in zip(p,bg))<24
    seeds=[(x,y) for x in range(0,W,6) for y in (0,H-1)]+[(x,y) for y in range(0,H,6) for x in (0,W-1)]
    for sd in seeds:
        if close(im.getpixel(sd)): ImageDraw.floodfill(im,sd,(255,255,255),thresh=20)
    box=ImageChops.difference(im,Image.new('RGB',im.size,'white')).getbbox()
    return im.crop(box) if box else im
def main(arg):
    os.makedirs(OUT,exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        if arg in ('all','renders'):
            for n,(name,(a,b,c,d)) in RENDERS.items():
                im=page(DR,n,400 if name in ('massing','cover') else 220,tmp); W,H=im.size
                im=im.crop((int(a*W),int(b*H),int(c*W),int(d*H)))
                if name=='hero': im=fade(im)
                for w in (800,1600): save(im,f'render-{name}-{w}',w,78 if w==1600 else 80)
        if arg in ('all','materials'):
            im=page(DR,33,300,tmp); W,H=im.size
            for name,a,c in MATS:
                t=im.crop((int(a*W)+4,int(0.352*H)+4,int(c*W)-4,int(0.672*H)-4))
                t=t.resize((640,round(t.height*640/t.width)),Image.LANCZOS) if t.width>640 else t
                t.save(f'{OUT}/mat-{name}.webp','WEBP',quality=82); t.save(f'{OUT}/mat-{name}.jpg','JPEG',quality=82,optimize=True)
        if arg in ('all','plans'):
            for i,id_ in enumerate(IDS,1):
                im=page(KIT,i,150,tmp); W,H=im.size
                im=whiten(im.crop((int(0.36*W),int(0.06*H),W,int(0.90*H))))
                im=im.resize((1400,round(im.height*1400/im.width)),Image.LANCZOS) if im.width>1400 else im
                im.save(f'{OUT}/plan-{id_}.webp','WEBP',quality=80)
def map_rings():
    # The sales-kit Google Maps underlay with the booklet's walking rings (250/500/1000 m) and site pin baked in.
    im=Image.open('/mnt/project-files/sales-kit/src/img/map-google.jpg').convert('RGB'); k=im.width/297
    d=ImageDraw.Draw(im); cx,cy=143.3*k,100.0*k; ink=(39,39,39)
    import math
    for r in (21.6,43.3,86.6):
        R=r*k; n=int(2*math.pi*R/14)
        for i in range(0,n,2): d.arc((cx-R,cy-R,cx+R,cy+R),360*i/n,360*(i+1)/n,fill=ink,width=4)
    R=4.2*k; d.ellipse((cx-R,cy-R,cx+R,cy+R),fill=(138,117,89),outline=(243,241,236),width=8)
    for w in (800,1600): save(im,f'map-{w}',w,82)
if __name__=='__main__':
    a=sys.argv[1] if len(sys.argv)>1 else 'all'
    if a in ('all','map'): map_rings()
    if a!='map': main(a)
