// Independent exact replay of the grouped coefficients for 2.88-pixel taps.
// Read only point coordinates and the bounds reported by JavaScript.
// Requires C++17 with 128-bit integers. Each determinant is below 54e6.
// At most 16 products enter a sum and the comparison scales by 10,000.
#include <array>
#include <cstdio>
#include <cstdlib>
#include <iostream>
#include <string>
#include <algorithm>
#include <cstdint>

using Wide = __int128;
struct Point { int64_t x,y; };
using Box = std::array<Point,4>;
struct Pair { int first,second; };
using Pairs = std::array<Pair,10>;
static int64_t area(Point a, Point b, Point c) {
  return (b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
}
static int64_t magnitude(Point a,Point b,Point c) {
  return std::abs(area(a,b,c));
}
static Box box(Point p) {
  Box out{};
  for(int i=0;i<4;i++) out[i]={p.x*25+(i&1?72:-72),p.y*25+(i&2?72:-72)};
  return out;
}
static bool positive(const Box& a,const Box& b,const Box& c,int sign) {
  for(auto p:a)for(auto q:b)for(auto r:c)if(sign*area(p,q,r)<=0)return false;
  return true;
}
static bool check(std::array<Point,5> m,int low,int mark,int high){
  auto [a,b,d,c,p]=m;
  Box A=box(a),B=box(b),C=box(c),D=box(d),P=box(p);
  int s=area(a,b,c)>0?1:-1;
  bool ok=positive(A,B,D,s)&&positive(B,D,C,s)&&positive(D,C,A,s)&&positive(C,A,B,s)
    &&positive(A,B,P,s)&&positive(B,D,P,s)&&positive(D,C,P,s)&&positive(C,A,P,s);
  if(!ok)return low==-1&&mark==-1&&high==-1;
  if(low<0||low>mark||mark>high||high>10000)return false;
  Wide f=Wide(magnitude(a,b,p))*magnitude(d,c,a)*magnitude(d,c,b);
  Wide g=Wide(magnitude(d,c,p))*magnitude(a,b,c)*magnitude(a,b,d);
  if((f*20000+f+g)/(2*(f+g))!=mark)return false;
  Pairs choices{};
  int n=0;
  for(int i=0;i<4;i++)for(int j=i;j<4;j++)choices[n++]={i,j};
  bool seenLow=low==0,seenHigh=high==10000;
  // Enumerate unordered pairs first. Iterate possible exchanges inside
  // each pair. The two products can assign their copies independently.
  for(auto u:choices)for(auto v:choices)for(auto w:choices)for(auto z:choices){
    std::array<Wide,4> top{},bottom{};
    const int mask=(u.first!=u.second)+2*(v.first!=v.second)+
      4*(w.first!=w.second)+8*(z.first!=z.second);
    for(int flip=mask;;flip=(flip-1)&mask){
      Point a1=A[flip&1?u.first:u.second],a2=A[flip&1?u.second:u.first];
      Point b1=B[flip&2?v.first:v.second],b2=B[flip&2?v.second:v.first];
      Point c1=C[flip&4?w.first:w.second],c2=C[flip&4?w.second:w.first];
      Point d1=D[flip&8?z.first:z.second],d2=D[flip&8?z.second:z.first];
      int64_t k=magnitude(d1,c2,a1)*magnitude(d2,c1,b1);
      int64_t h=magnitude(a1,b2,c1)*magnitude(a2,b1,d1);
      for(int t=0;t<4;t++){
        top[t]+=Wide(k)*magnitude(a2,b2,P[t]);
        bottom[t]+=Wide(h)*magnitude(d2,c2,P[t]);
      }
      if(!flip)break;
    }
    for(int t=0;t<4;t++){
      Wide x=10000*top[t],y=top[t]+bottom[t];
      if(x<low*y||x>high*y)return false;
      // The implementation adds an outward guard before integer rounding.
      if(x*1000000<=(Wide(low+1)*1000000+1)*y)seenLow=true;
      if(x*1000000>=(Wide(high-1)*1000000-1)*y)seenHigh=true;
    }
  }
  return seenLow&&seenHigh;
}
int main(){
  std::array<Point,5> marks{};
  std::string name;
  int low,mid,high,total=0,inside=0;
  while(std::cin>>name){
    for(auto& p:marks){
      if(!(std::cin>>p.x>>p.y)||p.x<0||p.y<0||p.x>=288||p.y>=288)return 2;
    }
    if(!(std::cin>>low>>mid>>high))return 2;
    if(!check(marks,low,mid,high)){
      std::cerr<<"Check row "<<total+1<<" on "<<name<<'\n';
      return 1;
    }
    total++;
    if(mid>=0)inside++;
  }
  if(!total||!std::cin.eof())return 2;
  std::cout<<total<<" rows and "<<inside<<" valid boxes verified\n";
}
