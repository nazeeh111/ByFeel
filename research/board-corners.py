"""Reproduce a grid from a public calibration photo. No OpenCV dependency.

The rough quadrilaterals below are a board locator only. Coordinates in a
280 x 210 preview go clockwise from the top left. A local saddle and an
independently fitted grid must agree before the photo is usable.
"""
from pathlib import Path
from runpy import run_path
from hashlib import sha256
from math import pi
import os,subprocess,json,sys
import numpy as np
source=run_path('research/board-inputs.py')
out=source['folder']
ff=os.environ.get('FFMPEG','ffmpeg')
boards={
'left':[
(98,25,234,21,232,134,101,127),
(83,18,266,48,205,181,96,162),
(118,14,278,55,231,192,58,129),
(75,39,235,26,241,172,69,162),
(86,38,200,9,273,165,101,207),
(167,44,275,49,255,190,155,178),
(91,36,181,51,135,183,53,155),
(110,25,225,33,198,206,61,168),
(88,15,229,45,208,154,66,151),
(81,16,193,21,211,161,119,205),
(83,27,202,22,219,185,65,193),
(64,53,192,14,226,151,132,171),
(68,24,196,12,211,161,105,203)],
'right':[
(49,34,176,23,176,139,52,131),
(6,31,173,53,147,188,41,160),
(57,21,215,60,163,205,2,132),
(18,47,165,29,166,178,11,167),
(29,48,143,13,191,176,20,208),
(115,50,221,52,202,203,105,179),
(46,43,125,57,81,187,12,154),
(58,33,164,37,120,209,2,170),
(21,25,174,52,154,157,10,155),
(12,27,135,22,157,161,48,209),
(30,37,140,26,142,200,1,193),
(10,62,118,18,169,156,76,177),
(2,37,133,16,155,165,44,204)]}
def read(path):
    raw=out/(path.stem+'.gray')
    if not raw.exists():
        data=subprocess.check_output([ff,'-nostdin','-v','error','-threads','1','-i',str(path),'-vf',
            'scale=640:480:flags=area','-pix_fmt','gray','-f','rawvideo','-'],timeout=120)
        assert len(data)==640*480
        with raw.open('xb') as f:f.write(data)
    return np.frombuffer(raw.read_bytes(),np.uint8).reshape(480,640).astype(float)

def candidates(image,quad):
    y,x=np.mgrid[0:480,0:640]
    inside=(x>=9)&(y>=9)&(x<631)&(y<471)
    for a,b in zip(quad,np.roll(quad,-1,axis=0)):
        d=b-a
        inside&=((x-a[0])*d[1]-(y-a[1])*d[0]<3*np.linalg.norm(d))
    # Opposite quadrants have the same polarity at an intersection.
    idx=np.flatnonzero(inside)
    pixels=image.ravel()
    circle=[]
    for a in np.arange(16)*pi/8:
        circle.append(sum(pixels[idx+round(r*np.cos(a))+640*round(r*np.sin(a))] for r in (4,6,8))/3)
    bins=np.array(circle)
    def response(j):
        a,b,c,d=(bins[(j+np.arange(-1,2)+4*i)%16,:].mean(axis=0) for i in range(4))
        return (abs(a-b+c-d)-abs(a-c)-abs(b-d))/2
    s=np.maximum.reduce([response(j) for j in range(4)])
    best=np.zeros(image.size)
    best[idx]=s
    reject=np.zeros(image.shape,bool)
    keep=[]
    for i in np.argsort(-best,kind='stable'):
        if best[i]<55 or len(keep)>=100:break
        a,b=divmod(i,640)
        if reject[a,b]:continue
        keep.append((b,a,best[i]))
        reject[max(0,a-9):a+10,max(0,b-9):b+10]=True
    return np.array(keep)

def refine(image,p):
    # Least squares intersection of local edge normals, with a Gaussian window.
    x,y=p
    yy,xx=np.mgrid[-6:7,-6:7]
    for k in range(7):
        u=xx+round(x);v=yy+round(y)
        if u.min()<1 or v.min()<1 or u.max()>=639 or v.max()>=479:break
        gx=image[v,u+1]-image[v,u-1]
        gy=image[v+1,u]-image[v-1,u]
        weights=np.exp(-((u-x)**2+(v-y)**2)/27)
        G=np.array([gx.ravel(),gy.ravel()])
        H=weights.ravel()*G
        res=np.linalg.solve(H@G.T,H@(gx*u+gy*v).ravel())
        if np.linalg.norm(res-p)>6:break
        x,y=res
    return x,y
# The automatic outermost-corner guess failed on three oblique views.
# Approximate four visible corners at half size to initialize the fit.
# No seed becomes a measurement. Every point must be a detected saddle.
seeds={'right11':[(39,44),(136,38),(162,188),(73,219)],
       'right13':[(32,77),(120,42),(174,177),(96,192)],
       'right14':[(27,52),(131,29),(158,191),(68,215)]}
def grid(candidates,name):
    points=candidates[:54]
    # Take the farthest point pair and the farthest point on each side
    # of that diagonal, then iterate fitted grid / nearest intersection.
    delta=points[:,None,:]-points[None,:,:]
    i,j=np.unravel_index(np.sum(delta**2,axis=-1).argmax(),delta.shape[:2])
    ax=points[j]-points[i]
    signed=(points-points[i])@np.array([-ax[1],ax[0]])
    hull=np.array([points[i],points[signed.argmin()],points[j],points[signed.argmax()]])
    if name in seeds:hull=np.array(seeds[name])*2
    hull=np.roll(hull,-np.argmin(hull@np.array([1,1])),axis=0)
    def project(labels,pairs,targets):
        a,b=labels.T;x,y=pairs.T
        z=np.zeros(len(a));one=np.ones(len(a))
        mat=np.vstack([np.array([a,b,one,z,z,z,-a*x,-b*x]).T,np.array([z,z,z,a,b,one,-a*y,-b*y]).T])
        val=np.r_[x,y]
        coeff=np.r_[np.linalg.lstsq(mat,val,rcond=None)[0],1].reshape(3,3)
        mapped=np.c_[targets,np.ones(len(targets))]@coeff.T
        return mapped[:,:2]/mapped[:,2:3]
    # Rank may exclude a low-contrast corner. Once orientation has
    # been estimated, let the fit recover it from all local candidates.
    points=candidates
    uv=np.array([[x,y]for y in range(6) for x in range(9)])
    corners=uv[[0,8,53,45]]
    def choose(extremes):
        pred=project(corners,extremes,uv)
        for step in range(4):
            cost=((pred[:,None,:]-points[None,:,:])**2).sum(axis=2)
            ix=cost.argmin(axis=1)
            good=(cost.min(axis=1)<81)
            if good.sum()<24:break
            pred=project(uv[good],points[ix[good]],uv)
        residual=np.linalg.norm(pred-points[ix],axis=1)
        return len(set(ix)),float(residual.max()),ix
    return max((choose(np.roll(hull,t,axis=0)) for t in [0,1]),key=lambda t:(t[0],-t[1]))

def run():
    result={}
    contact=[]
    for path in source['images']():
        name=path.stem;group=name[:-2];number=int(name[-2:])
        quad=np.array(boards[group][number-1-(number>10)]).reshape(4,2)*640/280
        a=read(path)
        detected=candidates(a,quad)
        refined=np.array([refine(a,p) for p in detected[:,:2]])
        number,residual,ix=grid(refined,name)
        points=refined[ix]
        strength=float(detected[ix,2].min())
        print(name,len(detected),number,round(residual,2),round(strength,2),flush=True)
        item={'n':number,'residual':round(residual,3),'low':round(strength,2)}
        if number==54:
            item['points']=np.rint((points+.5)*288/640-.5).astype(int).tolist()
        result[name]=item
        if '--preview' in sys.argv:
            rgb=np.repeat(a[:,:,None],3,axis=2).astype(np.uint8)
            for index,(x,y) in enumerate(points):
                x,y=round(x),round(y)
                rgb[y-3:y+4,x-3:x+4]=[255,0,0] if index%9==0 else [0,210,105] if index%9<8 else [0,111,255]
            contact.append(rgb)
    (out/'grids.json').write_text(json.dumps(result,indent=1)+'\n')
    if contact:
        for side,images in [('left',contact[:13]),('right',contact[13:])]:
            args=[ff,'-nostdin','-v','error','-f','rawvideo','-video_size','640x480','-pixel_format','rgb24',
                '-i','-','-vf','scale=320:240,tile=4x4:padding=2','-frames:v','1','-q:v','2','-f','image2pipe','-c:v','mjpeg','-']
            preview=subprocess.check_output(args,input=b''.join(b.tobytes() for b in images))
            (out/(side+'-marks.jpg')).write_bytes(preview)
if __name__=='__main__':run()
