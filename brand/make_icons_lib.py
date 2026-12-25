from PIL import Image, ImageDraw
LAV=(0xB9,0xA6,0xFF); INK=(0x17,0x0F,0x33)
# (x, width, height, lean degrees clockwise about the bottom-left corner); shelf floor at y=236
BOOKS=[(56,46,168,0),(108,54,190,0),(196,46,156,-12)]
FLOOR=236
def mark(size, bg, fg, cut, rounded=True, scale=1.0, transparent=False):
    S=4*size
    im=Image.new('RGBA',(S,S),(0,0,0,0))
    d=ImageDraw.Draw(im)
    if bg and not transparent:
        if rounded: d.rounded_rectangle([0,0,S-1,S-1],radius=int(S*0.3),fill=bg+(255,))
        else: d.rectangle([0,0,S,S],fill=bg+(255,))
    k=S/300*scale; off=S/2-150*k
    P=lambda x,y:(off+x*k,off+y*k)
    for x,w,h,a in BOOKS:
        L=Image.new('RGBA',(S,S),(0,0,0,0)); ld=ImageDraw.Draw(L)
        x0,y0=P(x,FLOOR-h); x1,y1=P(x+w,FLOOR)
        ld.rounded_rectangle([x0,y0,x1,y1],radius=int(8*k),fill=fg+(255,))
        for by in (FLOOR-h+22, FLOOR-34):
            bx0,byy0=P(x,by); bx1,byy1=P(x+w,by+10)
            ld.rectangle([bx0,byy0,bx1,byy1],fill=(cut+(255,)) if cut else (0,0,0,0))
        if a: L=L.rotate(-a,resample=Image.BICUBIC,center=P(x,FLOOR))
        im.alpha_composite(L)
    return im.resize((size,size),Image.LANCZOS)
