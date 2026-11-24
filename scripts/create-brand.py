# Reproducible original launcher artwork, drawn from geometric cards and type.
from PIL import Image, ImageDraw, ImageFont
from pathlib import Path
root=Path(__file__).resolve().parent.parent
font='/System/Library/Fonts/Supplemental/Arial Bold.ttf'
symbols='/System/Library/Fonts/Supplemental/Arial Unicode.ttf'
def draw_icon(size=1024,transparent=False):
    image=Image.new('RGBA',(1024,1024),(0,0,0,0) if transparent else '#0B2B23')
    d=ImageDraw.Draw(image)
    if not transparent:
        d.rounded_rectangle((65,65,959,959),radius=210,outline='#355E46',width=4)
        d.ellipse((120,120,904,904),outline='#234B39',width=2)
    for x,y,angle,suit,color in [(200,225,17,'♠','#153C30'),(475,225,-17,'♥','#BD534C')]:
        layer=Image.new('RGBA',(360,465),(0,0,0,0));p=ImageDraw.Draw(layer)
        p.rounded_rectangle((15,15,345,450),radius=37,fill='#FFF9E9',outline='#E6C778',width=4)
        p.text((48,35),'A' if suit=='♠' else '7',font=ImageFont.truetype(font,62),fill=color)
        p.text((180,225),suit,font=ImageFont.truetype(symbols,190),fill=color,anchor='mm')
        layer=layer.rotate(angle,resample=Image.Resampling.BICUBIC,expand=True)
        image.alpha_composite(layer,(x-60,y-70))
    d=ImageDraw.Draw(image)
    d.text((512,792),'502',font=ImageFont.truetype(font,175),fill='#E6C778',anchor='mm',stroke_width=1)
    return image.resize((size,size),Image.Resampling.LANCZOS)
draw_icon().convert('RGB').save(root/'assets/icon.png')
draw_icon(192).save(root/'assets/favicon.png')
draw_icon(1024,True).save(root/'assets/android-icon-foreground.png')
Image.new('RGB',(1024,1024),'#0B2B23').save(root/'assets/android-icon-background.png')
mono=Image.new('RGBA',(1024,1024),(0,0,0,0));ImageDraw.Draw(mono).text((512,512),'502',font=ImageFont.truetype(font,240),fill='white',anchor='mm');mono.save(root/'assets/android-icon-monochrome.png')
draw_icon(512,True).save(root/'assets/splash-icon.png')
