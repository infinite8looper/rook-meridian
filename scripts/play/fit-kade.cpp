#include <algorithm>
#include <vector>
#include <cmath>
struct Point {float x,y,z;};
extern "C" void raster(float *pts,int n,int *tri,int nt,double *camera,int w,int h,float*depth,int*ids){
 const double yaw=camera[0],x=camera[1],y=camera[2],m=camera[3],roll=camera[4],r=8000;
 const double s=sin(yaw),c=cos(yaw),a=cos(roll),b=sin(roll);
 std::vector<Point> pv(n);
 for(int i=0;i<n;i++){
  double X=pts[3*i],Y=pts[3*i+1],Z=pts[3*i+2],d=X*s+Z*c;
  double u=(x-w*.5+m*(Z*s-X*c)),v=(y-Y)*m;
  pv[i]={float(w*.5+(a*u-b*v)*r/(r-d)-.5),float(h*.5+(b*u+a*v)*r/(r-d)-.5),float(1/(r-d))};
 }
 for(int i=0;i<nt;i++){
  Point p=pv[tri[3*i]],q=pv[tri[3*i+1]],t=pv[tri[3*i+2]];
  float dx=q.x-p.x,dy=q.y-p.y,ex=t.x-p.x,ey=t.y-p.y,det=dx*ey-dy*ex;
  if(det<1.e-8f)continue;
  int x0=std::max(0,int(ceil(std::min({p.x,q.x,t.x})))),x1=std::min(w-1,int(floor(std::max({p.x,q.x,t.x}))));
  int y0=std::max(0,int(ceil(std::min({p.y,q.y,t.y})))),y1=std::min(h-1,int(floor(std::max({p.y,q.y,t.y}))));
  for(int j=y0;j<=y1;j++)for(int k=x0;k<=x1;k++){
   float u=((k-p.x)*ey-(j-p.y)*ex)/det, v=((j-p.y)*dx-(k-p.x)*dy)/det;
   if(u<0||v<0||u+v>1)continue;
   float z=(1-u-v)*p.z+u*q.z+v*t.z;
   if(z>depth[j*w+k]){depth[j*w+k]=z;ids[j*w+k]=i;}
  }
 }
}
