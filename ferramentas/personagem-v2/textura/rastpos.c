#include <stdio.h>
#include <stdlib.h>
#include <math.h>
// lê N triângulos (15 floats) de stdin binário, escreve S*S*3 floats (x,y,z interpolados; NaN onde vazio)
int main(int c,char**v){int S=atoi(v[1]);int N=atoi(v[2]);float*T=malloc(N*15*4);fread(T,4,N*15,stdin);
 float*O=malloc((size_t)S*S*3*4);for(size_t i=0;i<(size_t)S*S*3;i++)O[i]=NAN;
 for(int t=0;t<N;t++){float*r=T+t*15;float px[3],py[3];int bad=0;
  for(int k=0;k<3;k++){px[k]=r[2*k]*S;py[k]=(1-r[2*k+1])*S;}
  for(int k=0;k<3;k++){float z=r[6+3*k+2],y=r[6+3*k+1];if(z<0||fabsf(y)>.4)bad=1;} if(bad)continue;
  int x0=floorf(fminf(px[0],fminf(px[1],px[2]))),x1=ceilf(fmaxf(px[0],fmaxf(px[1],px[2])));
  int y0=floorf(fminf(py[0],fminf(py[1],py[2]))),y1=ceilf(fmaxf(py[0],fmaxf(py[1],py[2])));
  float d=(py[1]-py[2])*(px[0]-px[2])+(px[2]-px[1])*(py[0]-py[2]);if(fabsf(d)<1e-9)continue;
  for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){if(x<0||y<0||x>=S||y>=S)continue;float X=x+.5,Y=y+.5;
   float a=((py[1]-py[2])*(X-px[2])+(px[2]-px[1])*(Y-py[2]))/d,b=((py[2]-py[0])*(X-px[2])+(px[0]-px[2])*(Y-py[2]))/d,g=1-a-b;
   if(a<-.02||b<-.02||g<-.02)continue;float*o=O+((size_t)y*S+x)*3;for(int k=0;k<3;k++)o[k]=a*r[6+k]+b*r[9+k]+g*r[12+k];}}
 fwrite(O,4,(size_t)S*S*3,stdout);return 0;}
