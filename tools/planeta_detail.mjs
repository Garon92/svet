// Místní dekódování jen ověřených vstupů. Kontrolní fotografie sem nesmí.
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { pripojDetail } from '../assets/planeta/foto-rastr.js';

const dekoder=`import sys
from PIL import Image,ImageOps
from math import sqrt
with Image.open(sys.argv[1]) as im:
    if im.format != 'JPEG' or im.width * im.height > 16000000:
        sys.exit(0)
    im=ImageOps.exif_transpose(im)
    p=float(sys.argv[2])
    if abs(im.height/im.width-p) > .08*p:
        sys.exit(0)
    w=int(min(im.width,int(sys.argv[3]),sqrt(2457600/p))//8)*8
    h=round(w*p/2)*2
    if w>512 and 128<=h<=4096:
        pix=im.convert('RGBA').resize((w,h),Image.Resampling.LANCZOS)
        sys.stdout.buffer.write(w.to_bytes(2,'little')+h.to_bytes(2,'little')+pix.tobytes())`;

export function detaily(d,key,fotky,odlozene,limit=2048){
  assert.match(key,/^[a-z0-9_-]+$/);
  for(const k of fotky){
    const id=k.udaje.id;
    assert.match(id,/^[a-f0-9-]{36}$/);
    assert.ok(!odlozene.has(id),'Kontrolní snímek je mezi detaily');
    const f=join(d,'sady',key,id+'.jpg');
    const b=execFileSync(process.env.PLANETA_PYTHON||'python3',
      ['-c',dekoder,f,String(k.zaber>6?.5:k.pomer),String(limit)],{maxBuffer:10000000});
    if(b.length)pripojDetail(k,b.readUInt16LE(),b.readUInt16LE(2),new Uint8ClampedArray(b.buffer,b.byteOffset+4,b.length-4));
  }
}
