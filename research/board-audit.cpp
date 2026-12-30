// Independent integer check of every two-edge ruling. Enumerates up to
// 4^6 data sets directly. No JavaScript or component from the app is used.
// Coordinates are in 1/25 pixel units. A radius of 72 units is 2.88 px.
// Determinants of differences are bounded by twice 7400^2. Products and
// differences of two such products fit in a signed 64-bit integer.
#include <array>
#include <cstdint>
#include <iostream>
#include <string>
using I = std::int64_t;
struct Point { I x, y; };
using Square = std::array<Point, 4>;
Square perturb(Point v) {
    const I x=v.x*25,y=v.y*25,r=72;
    return {{{x-r,y-r},{x-r,y+r},{x+r,y-r},{x+r,y+r}}};
}
I area(Point p, Point q, Point t) {
    return (q.x-p.x)*(t.y-p.y)-(q.y-p.y)*(t.x-p.x);
}
int orient(I a) { return (a>0)-(a<0); }
using Board = std::array<Point,54>;
struct Count { I correct=0, incorrect=0, open=0, levelCalls=0, levels=0; };
int decide(Point a,Point b,Point c,Point d,Point before,Point after) {
    Point delta{b.x-a.x,b.y-a.y}, other{d.x-c.x,d.y-c.y};
    auto tooShort=[](Point v){return 625*(v.x*v.x+v.y*v.y)<=864*864;};
    if (tooShort(delta)||tooShort(other)) return 0;
    auto A=perturb(a),B=perturb(b),C=perturb(c),D=perturb(d);
    auto P=perturb(before),Q=perturb(after);
    int order=0;
    const I s=orient(area(a,b,c)),t=orient(area(c,d,a));
    for(auto l:A)for(auto r:B)for(auto u:C)for(auto v:D){
        if(s*area(l,r,u)<=0||s*area(l,r,v)<=0||
           t*area(u,v,l)<=0||t*area(u,v,r)<=0)return 0;
        for(auto p:P){
            const I i=s*area(l,r,p),j=t*area(u,v,p);
            if(i<=0||j<=0)return 0;
            for(auto q:Q){
                const I k=s*area(l,r,q),h=t*area(u,v,q);
                if(k<=0||h<=0)return 0;
                const int verdict=orient(i*h-j*k);
                if(!verdict||(order&&verdict!=order))return 0;
                order=verdict;
            }
        }
    }
    return order;
}
int main(){
    int images=0;
    std::string name;
    while(std::cin>>name){
        Board points;
        for(auto& p:points)if(!(std::cin>>p.x>>p.y)||p.x<0||p.x>=288||p.y<0||p.y>=216)return 2;
        Count stats;
        for(int side=0;side<4;side++){
            const int h=side%2?8:5,w=side%2?5:8;
            auto coord=[&](int u,int v){
                if(side>1)v=h-v;
                return points[side%2?9*u+v:9*v+u];
            };
            for(int p=0;p<(w+1)*(h-1);p++)for(int q=0;q<p;q++){
                const int i=p/(w+1)+1,j=q/(w+1)+1;
                const int result=decide(coord(0,0),coord(w,0),coord(0,h),coord(w,h),
                    coord(p%(w+1),i),coord(q%(w+1),j));
                if(i==j){stats.levels++;stats.levelCalls+=(result!=0);}
                else if(result>0)stats.correct++;
                else if(result<0)stats.incorrect++;
                else stats.open++;
            }
        }
        std::cout<<name<<' '<<stats.correct<<' '<<stats.incorrect<<' '<<stats.open<<' '
            <<stats.levelCalls<<' '<<stats.levels<<'\n';
        ++images;
    }
    return images==26?0:3;
}
