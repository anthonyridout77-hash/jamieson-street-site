"""Build site images from the DA design report and the sales-kit floor plans."""
import subprocess, sys, tempfile, os
from PIL import Image
DR='/mnt/project-files/Appendix C - Architectural Design Report.pdf'
KIT='/mnt/project-files/sales-kit/02-Jamieson-St-Floor-Plans-DRAFT.pdf'
OUT='assets'
# page -> (name, crop box as fractions x0,y0,x1,y1)
RENDERS={41:('hero',(0.167,0,0.943,1)),40:('street',(0.167,0,0.943,1)),42:('garden',(0.167,0,0.943,1)),
         43:('entry',(0.0,0,0.943,1)),24:('massing',(0.04,0.37,0.50,0.745))}  # elevation drawing only; reference photo excluded
IDS=['G01','101','102','103','201','202','203']
def page(pdf,n,dpi,tmp):
    base=os.path.join(tmp,f'p{n}')
    subprocess.run(['pdftoppm','-r',str(dpi),'-png','-f',str(n),'-l',str(n),'-singlefile',pdf,base],check=True)
    return Image.open(base+'.png').convert('RGB')
def save(im,stem,w,q=80):
    im=im.resize((w,round(im.height*w/im.width)),Image.LANCZOS) if im.width>w else im
    im.save(f'{OUT}/{stem}.webp','WEBP',quality=q); im.save(f'{OUT}/{stem}.jpg','JPEG',quality=min(q,70) if w>=1600 else q,optimize=True,progressive=True)
def main(arg):
    os.makedirs(OUT,exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        if arg in ('all','renders'):
            for n,(name,(a,b,c,d)) in RENDERS.items():
                im=page(DR,n,400 if name=='massing' else 220,tmp); W,H=im.size
                im=im.crop((int(a*W),int(b*H),int(c*W),int(d*H)))
                for w in (800,1600): save(im,f'render-{name}-{w}',w,78 if w==1600 else 80)
        if arg in ('all','plans'):
            for i,id_ in enumerate(IDS,1):
                im=page(KIT,i,150,tmp); W,H=im.size
                im=im.crop((int(0.36*W),int(0.06*H),W,int(0.90*H)))
                im=im.resize((1400,round(im.height*1400/im.width)),Image.LANCZOS) if im.width>1400 else im
                im.save(f'{OUT}/plan-{id_}.webp','WEBP',quality=80)
if __name__=='__main__': main(sys.argv[1] if len(sys.argv)>1 else 'all')
