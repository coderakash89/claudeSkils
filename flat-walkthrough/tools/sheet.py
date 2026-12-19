# python sheet.py out.jpg columns width img...
import sys,glob
from PIL import Image
o,c,w=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]);f=sum((sorted(glob.glob(a)) for a in sys.argv[4:]),[]);I=[Image.open(x).convert('RGB') for x in f];h=int(w*I[0].height/I[0].width)
S=Image.new('RGB',(c*w,-(-len(I)//c)*h))
for k,i in enumerate(I): S.paste(i.resize((w,h)),(k%c*w,k//c*h))
S.save(o,quality=85);print(len(f))
